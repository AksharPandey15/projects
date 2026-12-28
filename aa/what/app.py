import json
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
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)([a-z])", r"\1 \2", text)
    text = re.sub(r"[^a-z0-9\u0900-\u097f+\-*/^=()\s]", " ", text)
    return text.split()


def encode(text):
    tokens = [vocab.get(w, vocab["<UNK>"]) for w in tokenize(text)]
    if len(tokens) < max_len:
        tokens += [vocab["<PAD>"]] * (max_len - len(tokens))
    return np.array(tokens[:max_len], dtype=np.int64)


def classify(score, dup_t=0.75, sim_t=0.45):
    if score >= dup_t:
        return "DUPLICATE"
    if score >= sim_t:
        return "SIMILAR"
    return "DIFFERENT"


# ==========================================
# 4. FLASK ROUTES
# ==========================================
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "model": "my_dup_ai.onnx",
        "device": "ONNX CPU",
        "vocab_size": len(vocab),
        "max_len": max_len,
    })


@app.route("/api/compare", methods=["POST"])
def api_compare():
    data = request.get_json(force=True)
    q1 = (data.get("q1") or "").strip()
    q2 = (data.get("q2") or "").strip()
    dup_t = float(data.get("dup_threshold", 0.75))
    sim_t = float(data.get("sim_threshold", 0.45))

    if not q1 or not q2:
        return jsonify({"error": "Both questions are required."}), 400

    batch = np.stack([encode(q1), encode(q2)])
    vecs = session.run(None, {input_name: batch})[0]
    score = float(np.dot(vecs[0], vecs[1]))  # Already L2-normalized

    toks1 = tokenize(q1)
    toks2 = tokenize(q2)

    return jsonify({
        "score": round(score, 4),
        "status": classify(score, dup_t, sim_t),
        "tokens_1": [{"t": t, "in_vocab": t in vocab} for t in toks1],
        "tokens_2": [{"t": t, "in_vocab": t in vocab} for t in toks2],
    })


@app.route("/api/batch", methods=["POST"])
def api_batch():
    data = request.get_json(force=True)
    questions = [q.strip() for q in data.get("questions", []) if q.strip()]
    dup_t = float(data.get("dup_threshold", 0.75))
    sim_t = float(data.get("sim_threshold", 0.45))

    if len(questions) < 2:
        return jsonify({"error": "Enter at least 2 questions."}), 400

    batch = np.stack([encode(q) for q in questions])
    vecs = session.run(None, {input_name: batch})[0]
    sim_matrix = np.matmul(vecs, vecs.T)

    matches = []
    dup_count = 0
    sim_count = 0
    n = len(questions)

    for i in range(n):
        for j in range(i + 1, n):
            score = float(sim_matrix[i, j])
            if score >= sim_t:
                st = classify(score, dup_t, sim_t)
                if st == "DUPLICATE":
                    dup_count += 1
                else:
                    sim_count += 1
                matches.append({
                    "i": i + 1,
                    "j": j + 1,
                    "q1": questions[i],
                    "q2": questions[j],
                    "score": round(score, 4),
                    "status": st,
                })

    matches.sort(key=lambda x: x["score"], reverse=True)

    return jsonify({
        "total_questions": n,
        "total_pairs_checked": n * (n - 1) // 2,
        "duplicates": dup_count,
        "similar": sim_count,
        "matches": matches,
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
