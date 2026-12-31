import difflib
import html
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
HTML_TAG_RE = re.compile(
    r"<!--.*?-->|"
    r"</[a-zA-Z][a-zA-Z0-9]*\s*>|"
    r"<[a-zA-Z][a-zA-Z0-9]*(?:\s+[a-zA-Z_:][\w:.-]*(?:\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s\"'=<>`]+))?)*\s*/?>",
    re.DOTALL,
)
TEX_WRAPPER_RE = re.compile(r"\{/?tex\}", re.IGNORECASE)


def clean_markup(text):
    text = HTML_TAG_RE.sub(" ", text)
    text = html.unescape(text)
    text = TEX_WRAPPER_RE.sub(" ", text)
    text = text.replace("\\(", " ").replace("\\)", " ").replace("\\[", " ").replace("\\]", " ")
    text = text.replace("$$", " ").replace("$", " ")
    text = text.replace("{", "").replace("}", "")
    text = text.replace("\xa0", " ").replace("−", "-")
    return text


def tokenize_cleaned(cleaned):
    text = cleaned.lower()
    text = text.replace("%", " percent ")
    text = text.replace("×", " * ").replace("÷", " / ")
    text = text.replace("।", " ").replace("॥", " ")
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)\s*([a-z])", r"\1 \2", text)
    text = re.sub(r"[^a-z0-9\u0900-\u097f+\-*/^=()\s]", " ", text)
    return text.split()


def tokenize(text):
    return tokenize_cleaned(clean_markup(text))


OPT_PAREN_RE = re.compile(r"(?:^|(?<=[\s,;:]))\(\s*([a-eA-E])\s*\)\s*")
OPT_LINE_RE = re.compile(r"(?:^|\n)\s*([a-eA-E])\s*[\)\.]\s+")


def _extract_ordered_options(text, pattern):
    """Find the last valid ascending option run starting at 'a' and containing at least 'a' and 'b'."""
    matches = list(pattern.finditer(text))
    if len(matches) < 2:
        return None
    best = None
    for idx, m in enumerate(matches):
        if m.group(1).lower() != "a":
            continue
        run = [m]
        expected = ord("b")
        for nxt in matches[idx + 1 :]:
            ch = nxt.group(1).lower()
            if ord(ch) == expected:
                run.append(nxt)
                expected += 1
        if len(run) >= 2:
            best = run
    if not best:
        return None
    stem = text[: best[0].start()].strip()
    options = {}
    for k, m in enumerate(best):
        start = m.end()
        end = best[k + 1].start() if k + 1 < len(best) else len(text)
        options[m.group(1).lower()] = text[start:end].strip()
    return {"stem": stem, "options": options}


def parse_mcq_sections(text):
    cleaned = clean_markup(text)
    parsed = _extract_ordered_options(cleaned, OPT_PAREN_RE)
    if parsed is None:
        parsed = _extract_ordered_options(cleaned, OPT_LINE_RE)
    if parsed is not None:
        return parsed
    return {"stem": cleaned.strip(), "options": {}}


IGNORED_DIFF_TOKENS = {"then", "the"}


def _meaningful_tokens(toks):
    return [t for t in toks if t not in IGNORED_DIFF_TOKENS]


def _is_equivalent_tokens(toks1, toks2):
    if toks1 == toks2:
        return True
    if not toks1 or not toks2:
        return False
    m1 = _meaningful_tokens(toks1)
    m2 = _meaningful_tokens(toks2)
    return bool(m1) and m1 == m2


def _append_equal(ops, toks):
    if not toks:
        return
    txt = " ".join(toks)
    if ops and ops[-1]["op"] == "equal":
        ops[-1]["t1"] = f"{ops[-1]['t1']} {txt}"
        ops[-1]["t2"] = ops[-1]["t1"]
    else:
        ops.append({"op": "equal", "t1": txt, "t2": txt})


def compute_diff(toks1, toks2):
    sm = difflib.SequenceMatcher(a=toks1, b=toks2, autojunk=False)
    ops = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        seg1 = toks1[i1:i2]
        seg2 = toks2[j1:j2]
        if tag == "equal":
            _append_equal(ops, seg1)
            continue
        if not _meaningful_tokens(seg1) and not _meaningful_tokens(seg2):
            _append_equal(ops, seg2 or seg1)
            continue

        # Move leading/trailing ignored filler tokens (e.g. "then"/"the") out of change hunks.
        lead = []
        trail = []
        while (seg1 and seg1[0] in IGNORED_DIFF_TOKENS) or (seg2 and seg2[0] in IGNORED_DIFF_TOKENS):
            tok1 = seg1.pop(0) if (seg1 and seg1[0] in IGNORED_DIFF_TOKENS) else None
            tok2 = seg2.pop(0) if (seg2 and seg2[0] in IGNORED_DIFF_TOKENS) else None
            lead.append(tok2 or tok1)
        while (seg1 and seg1[-1] in IGNORED_DIFF_TOKENS) or (seg2 and seg2[-1] in IGNORED_DIFF_TOKENS):
            tok1 = seg1.pop() if (seg1 and seg1[-1] in IGNORED_DIFF_TOKENS) else None
            tok2 = seg2.pop() if (seg2 and seg2[-1] in IGNORED_DIFF_TOKENS) else None
            trail.insert(0, tok2 or tok1)

        _append_equal(ops, lead)
        if seg1 and seg2:
            ops.append({"op": "replace", "t1": " ".join(seg1), "t2": " ".join(seg2)})
        elif seg1:
            ops.append({"op": "delete", "t1": " ".join(seg1), "t2": ""})
        elif seg2:
            ops.append({"op": "insert", "t1": "", "t2": " ".join(seg2)})
        _append_equal(ops, trail)
    return ops


def _chunk_tokens(toks, size):
    return [toks[i : i + size] for i in range(0, len(toks), size)]


def _score_token_lists_batched(pairs):
    """Score [(toks1, toks2), ...] across ALL tokens using chunking + one ONNX call."""
    results = [None] * len(pairs)
    chunk_jobs = []  # (pair_idx, enc_idx1, enc_idx2, weight)
    encode_queue = []

    for p_idx, (t1, t2) in enumerate(pairs):
        if _is_equivalent_tokens(t1, t2):
            results[p_idx] = 1.0 if t1 else 0.0
            continue
        if not t1 or not t2:
            results[p_idx] = 0.0
            continue
        c1 = _chunk_tokens(t1, max_len)
        c2 = _chunk_tokens(t2, max_len)
        n_chunks = max(len(c1), len(c2))
        if n_chunks == 1:
            i1 = len(encode_queue)
            encode_queue.append(encode_tokens(c1[0]))
            i2 = len(encode_queue)
            encode_queue.append(encode_tokens(c2[0]))
            chunk_jobs.append((p_idx, i1, i2, 1.0))
        else:
            for k in range(n_chunks):
                if k < len(c1) and k < len(c2):
                    w = float(max(len(c1[k]), len(c2[k])))
                    i1 = len(encode_queue)
                    encode_queue.append(encode_tokens(c1[k]))
                    i2 = len(encode_queue)
                    encode_queue.append(encode_tokens(c2[k]))
                    chunk_jobs.append((p_idx, i1, i2, w))
                else:
                    missing = c1[k] if k < len(c1) else c2[k]
                    chunk_jobs.append((p_idx, None, None, float(len(missing))))

    vecs = None
    if encode_queue:
        batch = np.stack(encode_queue)
        vecs = session.run(None, {input_name: batch})[0]

    num = [0.0] * len(pairs)
    den = [0.0] * len(pairs)
    for p_idx, i1, i2, w in chunk_jobs:
        sc = float(np.clip(np.dot(vecs[i1], vecs[i2]), -1.0, 1.0)) if i1 is not None else 0.0
        num[p_idx] += sc * w
        den[p_idx] += w

    for p_idx in range(len(pairs)):
        if results[p_idx] is None:
            results[p_idx] = (num[p_idx] / den[p_idx]) if den[p_idx] > 0 else 0.0
    return results


def analyze_pairs(pair_texts, dup_t, sim_t):
    """Parse stem + all options for each (q1, q2), batch-score via ONNX, and build full diffs."""
    parsed = [(parse_mcq_sections(q1), parse_mcq_sections(q2)) for q1, q2 in pair_texts]
    score_jobs = []
    job_meta = []  # per pair: (stem_job_idx, [(label, opt_job_idx, t1, t2, in1, in2), ...], stem_t1, stem_t2)

    for s1, s2 in parsed:
        st1 = tokenize_cleaned(s1["stem"])
        st2 = tokenize_cleaned(s2["stem"])
        stem_job_idx = len(score_jobs)
        score_jobs.append((st1, st2))

        opt_labels = sorted(set(s1["options"].keys()) | set(s2["options"].keys()))
        opt_meta = []
        for lbl in opt_labels:
            in1 = lbl in s1["options"]
            in2 = lbl in s2["options"]
            ot1 = tokenize_cleaned(s1["options"][lbl]) if in1 else []
            ot2 = tokenize_cleaned(s2["options"][lbl]) if in2 else []
            opt_job_idx = len(score_jobs)
            score_jobs.append((ot1, ot2))
            opt_meta.append((lbl, opt_job_idx, ot1, ot2, in1, in2))

        job_meta.append((stem_job_idx, opt_meta, st1, st2))

    all_scores = _score_token_lists_batched(score_jobs)

    analyses = []
    for stem_job_idx, opt_meta, st1, st2 in job_meta:
        stem_score = float(all_scores[stem_job_idx])
        stem_exact = _is_equivalent_tokens(st1, st2)
        stem_diff = {
            "exact_match": stem_exact,
            "score": round(stem_score, 4),
            "status": classify(stem_score, dup_t, sim_t),
            "diff": compute_diff(st1, st2),
        }

        option_diffs = []
        opt_scores = []
        opt_diff_count = 0
        for lbl, opt_job_idx, ot1, ot2, in1, in2 in opt_meta:
            osc = float(all_scores[opt_job_idx]) if (in1 and in2) else 0.0
            exact = in1 and in2 and _is_equivalent_tokens(ot1, ot2)
            if not exact:
                opt_diff_count += 1
            opt_scores.append(osc)
            option_diffs.append({
                "label": lbl,
                "present_in_q1": in1,
                "present_in_q2": in2,
                "exact_match": exact,
                "score": round(osc, 4),
                "status": classify(osc, dup_t, sim_t),
                "diff": compute_diff(ot1, ot2),
            })

        if opt_scores:
            overall = 0.60 * stem_score + 0.40 * (sum(opt_scores) / len(opt_scores))
        else:
            overall = stem_score
        overall = float(np.clip(overall, -1.0, 1.0))

        analyses.append({
            "score": round(overall, 4),
            "status": classify(overall, dup_t, sim_t),
            "stem_diff": stem_diff,
            "option_diffs": option_diffs,
            "option_diff_count": opt_diff_count,
            "has_any_diff": (not stem_exact) or (opt_diff_count > 0),
        })
    return analyses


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
    analysis = analyze_pairs([(q1, q2)], dup_t, sim_t)[0]

    return jsonify({
        "score": analysis["score"],
        "status": analysis["status"],
        "stem_diff": analysis["stem_diff"],
        "option_diffs": analysis["option_diffs"],
        "option_diff_count": analysis["option_diff_count"],
        "has_any_diff": analysis["has_any_diff"],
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

    if mode == "paired":
        total_pairs_checked = n // 2
        if n % 2 == 1:
            unpaired_question = {"i": n, "q": questions[-1]}

        pair_list = [(i, i + 1) for i in range(0, n - 1, 2)]
        analyses = analyze_pairs([(questions[i], questions[j]) for i, j in pair_list], dup_t, sim_t)

        for (i, j), analysis in zip(pair_list, analyses):
            st = analysis["status"]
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
                    "score": analysis["score"],
                    "status": st,
                    "stem_diff": analysis["stem_diff"],
                    "option_diffs": analysis["option_diffs"],
                    "option_diff_count": analysis["option_diff_count"],
                    "has_any_diff": analysis["has_any_diff"],
                })
    else:
        total_pairs_checked = len(valid_indices) * (len(valid_indices) - 1) // 2
        pair_list = []
        m_len = len(valid_indices)
        for a in range(m_len):
            i = valid_indices[a]
            for b in range(a + 1, m_len):
                j = valid_indices[b]
                pair_list.append((i, j))

        # Keep response compact in all-pairs mode; run full option diff only on returned top pairs.
        vec_map = {}
        if valid_indices:
            batch = np.stack([encode_tokens(tokenized[idx]) for idx in valid_indices])
            vecs = session.run(None, {input_name: batch})[0]
            for pos, idx in enumerate(valid_indices):
                vec_map[idx] = vecs[pos]

        for i, j in pair_list:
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
        top_matches = matches[:MAX_BATCH_MATCHES]
        if top_matches:
            top_analyses = analyze_pairs([(m["q1"], m["q2"]) for m in top_matches], dup_t, sim_t)
            for m, analysis in zip(top_matches, top_analyses):
                m["stem_diff"] = analysis["stem_diff"]
                m["option_diffs"] = analysis["option_diffs"]
                m["option_diff_count"] = analysis["option_diff_count"]
                m["has_any_diff"] = analysis["has_any_diff"]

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
    app.run(debug=True, port=int(os.environ.get("PORT", 5001)))
