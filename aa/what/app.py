import json
import math
import os
import re

import numpy as np
import onnxruntime as ort
from flask import Flask, jsonify, render_template, request

# ==========================================
# 1. PATHS (VERCEL + LOCAL SAFE)
# ==========================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# If templates/ is inside the same folder as app.py, use "templates".
# If templates/ is one folder above app.py (like aa/templates vs aa/what/app.py),
# it automatically falls back to "../templates".
TEMPLATE_DIR = os.path.join(BASE_DIR, "templates")
if not os.path.isdir(TEMPLATE_DIR):
    TEMPLATE_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "templates"))

VOCAB_PATH = os.path.join(BASE_DIR, "vocab.json")
MODEL_PATH = os.path.join(BASE_DIR, "my_dup_ai.onnx")

MAX_BATCH_QUESTIONS = 500
MAX_BATCH_MATCHES = 300

app = Flask(__name__, template_folder=TEMPLATE_DIR)


# ==========================================
# 2. LOAD VOCAB & ONNX MODEL
# ==========================================
with open(VOCAB_PATH, "r", encoding="utf-8") as f:
    meta = json.load(f)

vocab = meta["vocab"]
max_len = meta.get("max_len", 56)

session = ort.InferenceSession(MODEL_PATH, providers=["CPUExecutionProvider"])
input_name = session.get_inputs()[0].name


# ==========================================
# 3. SAME TOKENIZER AS train.py
# ==========================================
def tokenize(text):
    text = text.lower()
    text = text.replace("%", " percent ")
    text = text.replace("×", " * ").replace("÷", " / ")
    text = text.replace("।", " ").replace("॥", " ")
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)([a-z])", r"\1 \2", text)
    text = re.sub(r"[^a-z0-9\u0900-\u097f+\-*/^=()\s]", " ", text)
    return text.split()


def encode_tokens(tokens):
    ids = [vocab.get(w, vocab["<UNK>"]) for w in tokens]
    if len(ids) < max_len:
        ids += [vocab["<PAD>"]] * (max_len - len(ids))
    return np.array(ids[:max_len], dtype=np.int64)


def classify(score, dup_t=0.75, sim_t=0.45):
    if score >= dup_t:
        return "DUPLICATE"
    if score >= sim_t:
        return "SIMILAR"
    return "DIFFERENT"


def parse_thresholds(data):
    def _parse(name, default):
        raw = data.get(name, default)
        if raw is None or isinstance(raw, bool):
            raise ValueError(f"{name} must be a number between 0 and 1.")
        val = float(raw)
        if not math.isfinite(val) or val < 0.0 or val > 1.0:
            raise ValueError(f"{name} must be between 0 and 1.")
        return val

    dup_t = _parse("dup_threshold", 0.75)
    sim_t = _parse("sim_threshold", 0.45)
    if sim_t > dup_t:
        raise ValueError("sim_threshold must be less than or equal to dup_threshold.")
    return dup_t, sim_t


# ==========================================
# 4. FLASK ROUTES
# ==========================================
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "model": os.path.basename(MODEL_PATH),
        "device": "ONNX CPU",
        "vocab_size": len(vocab),
        "max_len": max_len,
    })


@app.route("/api/compare", methods=["POST"])
def api_compare():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON body."}), 400

    raw_q1 = data.get("q1")
    raw_q2 = data.get("q2")
    if not isinstance(raw_q1, str) or not isinstance(raw_q2, str):
        return jsonify({"error": "Both questions must be strings."}), 400

    q1 = raw_q1.strip()
    q2 = raw_q2.strip()
    if not q1 or not q2:
        return jsonify({"error": "Both questions are required."}), 400

    try:
        dup_t, sim_t = parse_thresholds(data)
    except (TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400

    toks1 = tokenize(q1)
    toks2 = tokenize(q2)

    if not toks1 or not toks2:
        score = 0.0
    else:
        batch = np.stack([encode_tokens(toks1), encode_tokens(toks2)])
        vecs = session.run(None, {input_name: batch})[0]
        score = float(np.clip(np.dot(vecs[0], vecs[1]), -1.0, 1.0))

    return jsonify({
        "score": round(score, 4),
        "status": classify(score, dup_t, sim_t),
        "tokens_1": [{"t": t, "in_vocab": t in vocab} for t in toks1],
        "tokens_2": [{"t": t, "in_vocab": t in vocab} for t in toks2],
    })


@app.route("/api/batch", methods=["POST"])
def api_batch():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON body."}), 400

    raw_questions = data.get("questions", [])
    if not isinstance(raw_questions, list):
        return jsonify({"error": "questions must be a list of strings."}), 400

    questions = []
    for item in raw_questions:
        if not isinstance(item, str):
            return jsonify({"error": "Each question must be a string."}), 400
        cleaned = item.strip()
        if cleaned:
            questions.append(cleaned)

    if len(questions) < 2:
        return jsonify({"error": "Enter at least 2 questions."}), 400
    if len(questions) > MAX_BATCH_QUESTIONS:
        return jsonify({
            "error": f"Too many questions ({len(questions)}). Maximum is {MAX_BATCH_QUESTIONS}."
        }), 400

    try:
        dup_t, sim_t = parse_thresholds(data)
    except (TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400

    mode = data.get("mode", "paired")
    if mode not in {"paired", "all"}:
        return jsonify({"error": "mode must be 'paired' or 'all'."}), 400

    raw_inc_diff = data.get("include_different", True)
    if not isinstance(raw_inc_diff, bool):
        return jsonify({"error": "include_different must be a boolean."}), 400
    include_different = raw_inc_diff

    tokenized = [tokenize(q) for q in questions]
    valid_indices = [idx for idx, toks in enumerate(tokenized) if toks]
    skipped_blank = len(questions) - len(valid_indices)

    matches = []
    dup_count = 0
    sim_count = 0
    diff_count = 0
    n = len(questions)
    unpaired_question = None

    vec_map = {}
    if valid_indices:
        batch = np.stack([encode_tokens(tokenized[idx]) for idx in valid_indices])
        vecs = session.run(None, {input_name: batch})[0]
        for pos, idx in enumerate(valid_indices):
            vec_map[idx] = vecs[pos]

    if mode == "paired":
        total_pairs_checked = n // 2
        if n % 2 == 1:
            unpaired_question = {"i": n, "q": questions[-1]}

        for i in range(0, n - 1, 2):
            j = i + 1
            if i in vec_map and j in vec_map:
                score = float(np.clip(np.dot(vec_map[i], vec_map[j]), -1.0, 1.0))
            else:
                score = 0.0
            st = classify(score, dup_t, sim_t)
            if st == "DUPLICATE":
                dup_count += 1
            elif st == "SIMILAR":
                sim_count += 1
            else:
                diff_count += 1
            if include_different or st != "DIFFERENT":
                matches.append({
                    "i": i + 1,
                    "j": j + 1,
                    "q1": questions[i],
                    "q2": questions[j],
                    "score": round(score, 4),
                    "status": st,
                })
    else:
        total_pairs_checked = len(valid_indices) * (len(valid_indices) - 1) // 2
        m_len = len(valid_indices)
        for a in range(m_len):
            i = valid_indices[a]
            for b in range(a + 1, m_len):
                j = valid_indices[b]
                score = float(np.clip(np.dot(vec_map[i], vec_map[j]), -1.0, 1.0))
                st = classify(score, dup_t, sim_t)
                if st == "DUPLICATE":
                    dup_count += 1
                elif st == "SIMILAR":
                    sim_count += 1
                else:
                    diff_count += 1
                if include_different or st != "DIFFERENT":
                    matches.append({
                        "i": i + 1,
                        "j": j + 1,
                        "q1": questions[i],
                        "q2": questions[j],
                        "score": round(score, 4),
                        "status": st,
                    })
        matches.sort(key=lambda x: x["score"], reverse=True)

    total_matches = len(matches)
    truncated = total_matches > MAX_BATCH_MATCHES

    return jsonify({
        "mode": mode,
        "total_questions": n,
        "total_pairs_checked": total_pairs_checked,
        "unpaired_question": unpaired_question,
        "skipped_blank": skipped_blank,
        "duplicates": dup_count,
        "similar": sim_count,
        "different": diff_count,
        "total_matches": total_matches,
        "matches_truncated": truncated,
        "matches": matches[:MAX_BATCH_MATCHES],
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
