import re
import torch
import torch.nn as nn
import torch.nn.functional as F
from flask import Flask, jsonify, render_template, request

MODEL_PATH = "my_dup_ai.pt"

# ==========================================
# 1. AUTO-SELECT DEVICE (MPS / CUDA / CPU)
# ==========================================
if torch.backends.mps.is_available():
    device = torch.device("mps")
elif torch.cuda.is_available():
    device = torch.device("cuda")
else:
    device = torch.device("cpu")


# ==========================================
# 2. SAME TOKENIZER & MODEL AS train.py
# ==========================================
def tokenize(text):
    text = text.lower()
    text = text.replace("%", " percent ")
    text = text.replace("×", " * ").replace("÷", " / ")
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)([a-z])", r"\1 \2", text)
    text = re.sub(r"[^a-z0-9\u0900-\u097f+\-*/^=()\s]", " ", text)
    return text.split()


def encode(text, vocab, max_len):
    tokens = [vocab.get(w, vocab["<UNK>"]) for w in tokenize(text)]
    if len(tokens) < max_len:
        tokens += [vocab["<PAD>"]] * (max_len - len(tokens))
    return torch.tensor(tokens[:max_len], dtype=torch.long)


class ExpertDuplicateNet(nn.Module):
    def __init__(self, vocab_size, embed_dim=128, hidden_dim=128):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
        self.encoder = nn.GRU(
            embed_dim,
            hidden_dim,
            num_layers=2,
            batch_first=True,
            bidirectional=True,
            dropout=0.15,
        )
        self.proj = nn.Sequential(
            nn.Linear(hidden_dim * 6, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(0.15),
            nn.Linear(256, 128),
        )

    def encode_question(self, x):
        emb = self.embedding(x)
        seq_out, hidden = self.encoder(emb)

        mask = (x != 0).unsqueeze(-1)
        mask_f = mask.float()

        mean_pool = (seq_out * mask_f).sum(dim=1) / mask_f.sum(dim=1).clamp(min=1.0)
        max_pool = seq_out.masked_fill(~mask, -1e9).max(dim=1).values
        final_state = torch.cat((hidden[-2], hidden[-1]), dim=1)

        combined = torch.cat((mean_pool, max_pool, final_state), dim=1)
        out = self.proj(combined)
        return F.normalize(out, p=2, dim=1)

    def forward(self, q1, q2):
        return self.encode_question(q1), self.encode_question(q2)


# ==========================================
# 3. LOAD TRAINED PYTORCH MODEL
# ==========================================
checkpoint = torch.load(MODEL_PATH, map_location=device)
vocab = checkpoint["vocab"]
max_len = checkpoint.get("max_len", 56)
embed_dim = checkpoint.get("embed_dim", 128)
hidden_dim = checkpoint.get("hidden_dim", 128)

model = ExpertDuplicateNet(
    vocab_size=len(vocab), embed_dim=embed_dim, hidden_dim=hidden_dim
).to(device)
model.load_state_dict(checkpoint["model"])
model.eval()
print(f"Loaded {MODEL_PATH} on {device} (Vocab: {len(vocab)} tokens)")


def classify(score, dup_t=0.75, sim_t=0.45):
    if score >= dup_t:
        return "DUPLICATE"
    if score >= sim_t:
        return "SIMILAR"
    return "DIFFERENT"


# ==========================================
# 4. FLASK ROUTES
# ==========================================
app = Flask(__name__, template_folder="../templates")



@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "model": MODEL_PATH,
        "device": str(device).upper(),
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

    with torch.no_grad():
        t1 = encode(q1, vocab, max_len).unsqueeze(0).to(device)
        t2 = encode(q2, vocab, max_len).unsqueeze(0).to(device)
        v1, v2 = model(t1, t2)
        score = F.cosine_similarity(v1, v2).item()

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

    batch = torch.stack([encode(q, vocab, max_len) for q in questions]).to(device)
    with torch.no_grad():
        vecs = model.encode_question(batch)
        sim_matrix = torch.matmul(vecs, vecs.T).cpu()

    matches = []
    dup_count = 0
    sim_count = 0
    n = len(questions)

    for i in range(n):
        for j in range(i + 1, n):
            score = sim_matrix[i, j].item()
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
