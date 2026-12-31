import argparse
import csv
import html
import json
import math
import os
import random
import re
import time
from collections import Counter, defaultdict

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, TensorDataset

# ==========================================
# CONFIGURATION & PATHS
# ==========================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(BASE_DIR, ".."))

JSON_PATH = os.path.join(ROOT_DIR, "train.json")
CSV_PATH = os.path.join(ROOT_DIR, "questions.csv")
MODEL_OUT = os.path.join(ROOT_DIR, "my_dup_ai.pt")
ONNX_OUT = os.path.join(BASE_DIR, "my_dup_ai.onnx")
VOCAB_OUT = os.path.join(BASE_DIR, "vocab.json")

CSV_MAX_ROWS = 100000
QUORA_MIN_FREQ = 3

MAX_LEN = 56
EMBED_DIM = 128
HIDDEN_DIM = 128
POS_BATCH = 64  # 28 school + 36 Quora
NEG_BATCH = 64  # 28 school + 36 Quora
SCHOOL_POS_PER_STEP = 28
SCHOOL_NEG_PER_STEP = 28
STEPS_PER_EPOCH = 200
EPOCHS = 12
LR = 0.0025
TEMPERATURE = 0.1  # InfoNCE scale = 10.0


# ==========================================
# 1. MULTILINGUAL + MATH-AWARE TOKENIZER
#    (Keep identical to what/app.py)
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
    return text


def tokenize(text):
    text = clean_markup(text)
    text = text.lower()
    text = text.replace("\xa0", " ")
    text = text.replace("−", "-")
    text = text.replace("%", " percent ")
    text = text.replace("×", " * ").replace("÷", " / ")
    text = text.replace("।", " ").replace("॥", " ")
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)\s*([a-z])", r"\1 \2", text)
    text = re.sub(r"[^a-z0-9\u0900-\u097f+\-*/^=()\s]", " ", text)
    return text.split()


# ==========================================
# 2. LOAD SCHOOL JSON + KAGGLE CSV
# ==========================================
def load_school_json(path):
    if not os.path.exists(path):
        print(f"[Warning] {path} not found, skipping.")
        return []
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return [
        (
            d["question_1"].strip(),
            d["question_2"].strip(),
            float(d["label"]),
            d.get("subject", "School"),
        )
        for d in data
        if d.get("question_1") and d.get("question_2")
    ]


def load_kaggle_csv(path, max_rows=None):
    if not os.path.exists(path):
        raise FileNotFoundError(f"Could not find CSV at '{path}'. Check CSV_PATH.")
    pairs = []
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for row in reader:
            q1 = (row.get("question1") or row.get("question_1") or "").strip()
            q2 = (row.get("question2") or row.get("question_2") or "").strip()
            raw_lbl = (row.get("is_duplicate") or row.get("label") or "").strip()
            if not q1 or not q2 or raw_lbl not in {"0", "1", "-1"}:
                continue
            label = 1.0 if raw_lbl == "1" else -1.0
            pairs.append((q1, q2, label, "General - Quora"))
            if max_rows is not None and len(pairs) >= max_rows:
                break
    return pairs


def norm_key(text):
    return " ".join(tokenize(text))


# ==========================================
# 3. EXPERT SIAMESE ARCHITECTURE
#    (Padding-invariant directional states, ONNX opset 14 safe)
# ==========================================
class ExpertDuplicateNet(nn.Module):
    def __init__(self, vocab_size, embed_dim=EMBED_DIM, hidden_dim=HIDDEN_DIM):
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
        seq_out, _ = self.encoder(emb)

        mask = (x != 0).unsqueeze(-1)
        mask_f = mask.float()
        lengths = mask_f.sum(dim=1).squeeze(-1)  # [B]
        has_tok = (lengths > 0).float().unsqueeze(-1)  # [B, 1]

        mean_pool = (seq_out * mask_f).sum(dim=1) / lengths.clamp(min=1.0).unsqueeze(-1)
        raw_max = seq_out.masked_fill(~mask, -1e9).max(dim=1).values
        max_pool = raw_max * has_tok

        # Gather forward state at actual last non-pad token; backward state at index 0.
        last_idx = (lengths.long() - 1).clamp(min=0)
        h_dim = seq_out.size(-1) // 2
        gather_idx = last_idx.view(-1, 1, 1).expand(-1, 1, h_dim)
        fwd_last = torch.gather(seq_out[:, :, :h_dim], dim=1, index=gather_idx).squeeze(1) * has_tok
        bwd_first = seq_out[:, 0, h_dim:] * has_tok
        final_state = torch.cat((fwd_last, bwd_first), dim=1)

        combined = torch.cat((mean_pool, max_pool, final_state), dim=1)
        out = self.proj(combined)
        return F.normalize(out, p=2, dim=1)

    def forward(self, q1, q2):
        return self.encode_question(q1), self.encode_question(q2)


class EncodeOnlyWrapper(nn.Module):
    def __init__(self, net):
        super().__init__()
        self.net = net

    def forward(self, x):
        return self.net.encode_question(x)


# ==========================================
# 4. BALANCED SUBJECT-AWARE SAMPLING
# ==========================================
def build_encoded_pool(rows, encode_fn, qid_map, pos_neighbors):
    if not rows:
        return None
    q1_t = torch.stack([encode_fn(q1) for q1, _, _, _ in rows])
    q2_t = torch.stack([encode_fn(q2) for _, q2, _, _ in rows])
    y_t = torch.tensor([lbl for _, _, lbl, _ in rows], dtype=torch.float)
    id1_t = torch.tensor([qid_map[norm_key(q1)] for q1, _, _, _ in rows], dtype=torch.long)
    id2_t = torch.tensor([qid_map[norm_key(q2)] for _, q2, _, _ in rows], dtype=torch.long)

    subjects = [s for _, _, _, s in rows]
    counts = Counter(subjects)
    weights = torch.tensor([1.0 / counts[s] for s in subjects], dtype=torch.double)
    weights = weights / weights.sum()

    # Keep numpy-compatible python neighbor check via fixed-size or sparse set in train loop
    return {
        "q1": q1_t,
        "q2": q2_t,
        "y": y_t,
        "id1": id1_t,
        "id2": id2_t,
        "weights": weights,
        "size": len(rows),
    }


def sample_from_pool(pool, n, balanced=False):
    if balanced:
        idx = torch.multinomial(pool["weights"], num_samples=n, replacement=True)
    else:
        idx = torch.randint(0, pool["size"], (n,))
    return (
        pool["q1"][idx],
        pool["q2"][idx],
        pool["id1"][idx],
        pool["id2"][idx],
    )


def build_false_neg_mask(anchor_ids, cand_ids, target_idx, pos_neighbors):
    """True where (i, j) is NOT the intended target and refers to the same/known-duplicate question."""
    a_list = anchor_ids.tolist()
    c_list = cand_ids.tolist()
    mask = torch.zeros((len(a_list), len(c_list)), dtype=torch.bool)
    # Exact same normalized question ID
    same = anchor_ids.unsqueeze(1) == cand_ids.unsqueeze(0)
    mask |= same
    # Direct 1-hop positive neighbor (handles repeated questions with different paraphrases)
    for i, a in enumerate(a_list):
        nbrs = pos_neighbors.get(a)
        if nbrs:
            for j, c in enumerate(c_list):
                if c in nbrs:
                    mask[i, j] = True
    # Never mask out the intended positive diagonal target
    rows = torch.arange(len(a_list))
    mask[rows, target_idx] = False
    return mask


# ==========================================
# 5. EVALUATION (PAIR + ALL-PAIRS BATCH + SVD RANK)
# ==========================================
def evaluate_pairs(model, loader, device, pos_t=0.75, neg_t=0.45):
    model.eval()
    pos_correct = 0
    pos_total = 0
    neg_correct = 0
    neg_total = 0
    pos_scores = []
    neg_scores = []

    with torch.no_grad():
        for q1_b, q2_b, y_b in loader:
            q1_b, q2_b = q1_b.to(device), q2_b.to(device)
            v1, v2 = model(q1_b, q2_b)
            scores = (v1 * v2).sum(dim=1).cpu()
            pos_m = y_b > 0
            neg_m = y_b < 0
            if pos_m.any():
                ps = scores[pos_m]
                pos_scores.append(ps)
                pos_correct += (ps >= pos_t).sum().item()
                pos_total += pos_m.sum().item()
            if neg_m.any():
                ns = scores[neg_m]
                neg_scores.append(ns)
                neg_correct += (ns < neg_t).sum().item()
                neg_total += neg_m.sum().item()

    pos_acc = 100.0 * pos_correct / max(1, pos_total)
    neg_acc = 100.0 * neg_correct / max(1, neg_total)
    bal_acc = 0.5 * (pos_acc + neg_acc)
    pos_mean = torch.cat(pos_scores).mean().item() if pos_scores else 0.0
    neg_mean = torch.cat(neg_scores).mean().item() if neg_scores else 0.0
    return {
        "pos_acc": pos_acc,
        "neg_acc": neg_acc,
        "bal_acc": bal_acc,
        "pos_mean": pos_mean,
        "neg_mean": neg_mean,
    }


def evaluate_batch_spread(model, q_tensor, device):
    """Measure all-pairs false-positive rate and SVD effective rank on random questions."""
    model.eval()
    with torch.no_grad():
        vecs = model.encode_question(q_tensor.to(device)).cpu().numpy()
    sim = vecs @ vecs.T
    iu = np.triu_indices(len(vecs), k=1)
    scores = sim[iu]

    s = np.linalg.svd(vecs, compute_uv=False)
    var = s ** 2
    var_ratio = var / max(var.sum(), 1e-12)
    eff_rank = float((var.sum() ** 2) / max((var ** 2).sum(), 1e-12))

    return {
        "fp_dup_pct": float((scores >= 0.75).mean() * 100.0),
        "fp_sim_pct": float((scores >= 0.45).mean() * 100.0),
        "mean": float(scores.mean()),
        "std": float(scores.std()),
        "top7_var": float(var_ratio[:7].sum() * 100.0),
        "eff_rank": eff_rank,
    }


def export_onnx(model, vocab, max_len, onnx_path, vocab_path):
    model.eval()
    cpu_model = EncodeOnlyWrapper(model).cpu().eval()
    dummy = torch.randint(1, len(vocab), (1, max_len), dtype=torch.long)

    torch.onnx.export(
        cpu_model,
        dummy,
        onnx_path,
        input_names=["input"],
        output_names=["embedding"],
        dynamic_axes={"input": {0: "batch"}, "embedding": {0: "batch"}},
        opset_version=14,
        dynamo=False,
    )

    with open(vocab_path, "w", encoding="utf-8") as f:
        json.dump({"vocab": vocab, "max_len": max_len}, f, ensure_ascii=False)

    # Verify ONNX matches PyTorch output
    import onnxruntime as ort

    sess = ort.InferenceSession(onnx_path, providers=["CPUExecutionProvider"])
    in_name = sess.get_inputs()[0].name
    test_np = np.random.randint(0, len(vocab), (11, max_len), dtype=np.int64)
    with torch.no_grad():
        pt_out = cpu_model(torch.from_numpy(test_np)).numpy()
    on_out = sess.run(None, {in_name: test_np})[0]
    max_diff = float(np.max(np.abs(pt_out - on_out)))
    print(f"Exported {onnx_path} ({os.path.getsize(onnx_path) / 1e6:.2f} MB) | Max PT vs ONNX diff: {max_diff:.2e}")
    if max_diff > 1e-4:
        raise RuntimeError(f"ONNX export mismatch too large: {max_diff}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=EPOCHS)
    parser.add_argument("--steps", type=int, default=STEPS_PER_EPOCH)
    parser.add_argument("--csv-rows", type=int, default=CSV_MAX_ROWS)
    parser.add_argument("--no-export", action="store_true")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    if torch.backends.mps.is_available():
        device = torch.device("mps")
    elif torch.cuda.is_available():
        device = torch.device("cuda")
    else:
        device = torch.device("cpu")
    print(f"Using device: {device}")

    # Load data
    school_all = load_school_json(JSON_PATH)
    quora_all = load_kaggle_csv(CSV_PATH, max_rows=args.csv_rows)
    random.shuffle(school_all)
    random.shuffle(quora_all)

    s_split = int(len(school_all) * 0.90)
    school_train, school_val = school_all[:s_split], school_all[s_split:]

    q_split = int(len(quora_all) * 0.95)
    quora_train, quora_val = quora_all[:q_split], quora_all[q_split:]

    print(
        f"School: {len(school_train)} train / {len(school_val)} val | "
        f"Quora: {len(quora_train)} train / {len(quora_val)} val"
    )

    # Build vocab from training splits only
    school_words = set()
    quora_counter = Counter()
    for q1, q2, _, _ in school_train:
        school_words.update(tokenize(q1))
        school_words.update(tokenize(q2))
    for q1, q2, _, _ in quora_train:
        quora_counter.update(tokenize(q1))
        quora_counter.update(tokenize(q2))

    vocab = {"<PAD>": 0, "<UNK>": 1}
    for w in sorted(school_words):
        if w not in vocab:
            vocab[w] = len(vocab)
    for w, count in quora_counter.items():
        if count >= QUORA_MIN_FREQ and w not in vocab:
            vocab[w] = len(vocab)

    print(f"Vocabulary size: {len(vocab)} tokens")

    def encode(text):
        tokens = [vocab.get(w, vocab["<UNK>"]) for w in tokenize(text)]
        if len(tokens) < MAX_LEN:
            tokens += [vocab["<PAD>"]] * (MAX_LEN - len(tokens))
        return torch.tensor(tokens[:MAX_LEN], dtype=torch.long)

    # Assign stable integer IDs per normalized question & 1-hop positive neighbors
    qid_map = {}
    pos_neighbors = defaultdict(set)

    def get_qid(text):
        k = norm_key(text)
        if k not in qid_map:
            qid_map[k] = len(qid_map)
        return qid_map[k]

    for rows in (school_train, quora_train):
        for q1, q2, lbl, _ in rows:
            i1, i2 = get_qid(q1), get_qid(q2)
            if lbl > 0 and i1 != i2:
                pos_neighbors[i1].add(i2)
                pos_neighbors[i2].add(i1)

    print("Encoding training & validation pools...")
    school_pos_rows = [r for r in school_train if r[2] > 0]
    school_neg_rows = [r for r in school_train if r[2] < 0]
    quora_pos_rows = [r for r in quora_train if r[2] > 0]
    quora_neg_rows = [r for r in quora_train if r[2] < 0]

    sp_pool = build_encoded_pool(school_pos_rows, encode, qid_map, pos_neighbors)
    sn_pool = build_encoded_pool(school_neg_rows, encode, qid_map, pos_neighbors)
    qp_pool = build_encoded_pool(quora_pos_rows, encode, qid_map, pos_neighbors)
    qn_pool = build_encoded_pool(quora_neg_rows, encode, qid_map, pos_neighbors)

    school_val_loader = DataLoader(
        TensorDataset(
            torch.stack([encode(q1) for q1, _, _, _ in school_val]),
            torch.stack([encode(q2) for _, q2, _, _ in school_val]),
            torch.tensor([lbl for _, _, lbl, _ in school_val], dtype=torch.float),
        ),
        batch_size=256,
        shuffle=False,
    )
    quora_val_loader = DataLoader(
        TensorDataset(
            torch.stack([encode(q1) for q1, _, _, _ in quora_val]),
            torch.stack([encode(q2) for _, q2, _, _ in quora_val]),
            torch.tensor([lbl for _, _, lbl, _ in quora_val], dtype=torch.float),
        ),
        batch_size=256,
        shuffle=False,
    )

    # Fixed random unique question subsets for batch false-positive & SVD rank checks
    rng = random.Random(123)
    school_unique_val = list({q for q1, q2, _, _ in school_val for q in (q1, q2)})
    quora_unique_val = list({q for q1, q2, _, _ in quora_val for q in (q1, q2)})
    school_spread_qs = rng.sample(school_unique_val, min(200, len(school_unique_val)))
    quora_spread_qs = rng.sample(quora_unique_val, min(200, len(quora_unique_val)))
    school_spread_t = torch.stack([encode(q) for q in school_spread_qs])
    quora_spread_t = torch.stack([encode(q) for q in quora_spread_qs])

    # Model & optimizer
    model = ExpertDuplicateNet(
        vocab_size=len(vocab), embed_dim=EMBED_DIM, hidden_dim=HIDDEN_DIM
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=1e-4)
    total_steps = args.epochs * args.steps
    warmup_steps = min(100, max(10, total_steps // 15))

    def lr_lambda(step):
        if step < warmup_steps:
            return float(step + 1) / float(warmup_steps)
        progress = float(step - warmup_steps) / max(1, total_steps - warmup_steps)
        return 0.05 + 0.95 * 0.5 * (1.0 + math.cos(math.pi * progress))

    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)
    scale = 1.0 / TEMPERATURE
    quora_pos_per_step = POS_BATCH - SCHOOL_POS_PER_STEP
    quora_neg_per_step = NEG_BATCH - SCHOOL_NEG_PER_STEP

    best_score = -1e9
    best_state = None
    best_metrics = None

    print("\n--- Starting Contrastive Training ---")
    for epoch in range(1, args.epochs + 1):
        t0 = time.time()
        model.train()
        loss_sums = {"tot": 0.0, "nce": 0.0, "pos": 0.0, "neg": 0.0, "orth": 0.0}

        for _ in range(args.steps):
            sp_q1, sp_q2, sp_i1, sp_i2 = sample_from_pool(sp_pool, SCHOOL_POS_PER_STEP, balanced=True)
            qp_q1, qp_q2, qp_i1, qp_i2 = sample_from_pool(qp_pool, quora_pos_per_step, balanced=False)
            sn_q1, sn_q2, sn_i1, sn_i2 = sample_from_pool(sn_pool, SCHOOL_NEG_PER_STEP, balanced=True)
            qn_q1, qn_q2, qn_i1, qn_i2 = sample_from_pool(qn_pool, quora_neg_per_step, balanced=False)

            p_q1 = torch.cat((sp_q1, qp_q1), dim=0)
            p_q2 = torch.cat((sp_q2, qp_q2), dim=0)
            p_i1 = torch.cat((sp_i1, qp_i1), dim=0)
            p_i2 = torch.cat((sp_i2, qp_i2), dim=0)

            n_q1 = torch.cat((sn_q1, qn_q1), dim=0)
            n_q2 = torch.cat((sn_q2, qn_q2), dim=0)
            n_i1 = torch.cat((sn_i1, qn_i1), dim=0)
            n_i2 = torch.cat((sn_i2, qn_i2), dim=0)

            all_q = torch.cat((p_q1, p_q2, n_q1, n_q2), dim=0).to(device)
            all_v = model.encode_question(all_q)

            bp = p_q1.size(0)
            bn = n_q1.size(0)
            u = all_v[:bp]
            v = all_v[bp : 2 * bp]
            p = all_v[2 * bp : 2 * bp + bn]
            q = all_v[2 * bp + bn :]

            # 1) Symmetric InfoNCE over all candidates [V, P, Q] and [U, P, Q]
            #    Mask out false negatives (same question or 1-hop positive neighbor).
            targets = torch.arange(bp, device=device)
            cand_v = torch.cat((v, p, q), dim=0)
            cand_v_ids = torch.cat((p_i2, n_i1, n_i2), dim=0)
            logits_uv = scale * (u @ cand_v.T)
            fn_uv = build_false_neg_mask(p_i1, cand_v_ids, torch.arange(bp), pos_neighbors).to(device)
            logits_uv = logits_uv.masked_fill(fn_uv, -1e4)

            cand_u = torch.cat((u, p, q), dim=0)
            cand_u_ids = torch.cat((p_i1, n_i1, n_i2), dim=0)
            logits_vu = scale * (v @ cand_u.T)
            fn_vu = build_false_neg_mask(p_i2, cand_u_ids, torch.arange(bp), pos_neighbors).to(device)
            logits_vu = logits_vu.masked_fill(fn_vu, -1e4)

            loss_nce = 0.5 * (
                F.cross_entropy(logits_uv, targets, label_smoothing=0.03)
                + F.cross_entropy(logits_vu, targets, label_smoothing=0.03)
            )

            # 2) Positive alignment (keeps true duplicates high, cleanly above 0.75)
            pos_cos = (u * v).sum(dim=1)
            loss_pos = F.relu(0.92 - pos_cos).mean() + 0.5 * (1.0 - pos_cos).mean()

            # 3) Hard-negative orthogonal hinge (aims for <= 0.05 instead of collapsing to -1)
            neg_cos = (p * q).sum(dim=1)
            loss_neg = F.relu(neg_cos - 0.05).mean() + F.relu(neg_cos - 0.20).pow(2).mean()

            # 4) Global orthogonality/spread across all non-matching pairs in the batch
            all_ids = torch.cat((p_i1, p_i2, n_i1, n_i2), dim=0)
            sim = all_v @ all_v.T
            m_total = all_v.size(0)
            ignore = torch.eye(m_total, dtype=torch.bool)
            pos_idx = torch.arange(bp)
            ignore[pos_idx, pos_idx + bp] = True
            ignore[pos_idx + bp, pos_idx] = True
            ignore |= all_ids.unsqueeze(1) == all_ids.unsqueeze(0)
            # Exclude 1-hop positive neighbors from orthogonality penalty
            id_list = all_ids.tolist()
            for ii, aid in enumerate(id_list):
                nbrs = pos_neighbors.get(aid)
                if nbrs:
                    for jj, bid in enumerate(id_list):
                        if bid in nbrs:
                            ignore[ii, jj] = True
            off_sim = sim[~ignore.to(device)]
            loss_orth = F.relu(off_sim - 0.15).pow(2).mean() + 0.15 * off_sim.pow(2).mean()

            loss = 0.8 * loss_nce + 1.5 * loss_pos + 2.5 * loss_neg + 4.0 * loss_orth

            optimizer.zero_grad()
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()

            loss_sums["tot"] += loss.item()
            loss_sums["nce"] += loss_nce.item()
            loss_sums["pos"] += loss_pos.item()
            loss_sums["neg"] += loss_neg.item()
            loss_sums["orth"] += loss_orth.item()

        dt = time.time() - t0
        sv = evaluate_pairs(model, school_val_loader, device)
        qv = evaluate_pairs(model, quora_val_loader, device)
        ss = evaluate_batch_spread(model, school_spread_t, device)
        qs = evaluate_batch_spread(model, quora_spread_t, device)

        # Prefer high balanced pair accuracy AND ultra-low batch false-positive rate
        selection_score = (
            0.55 * sv["bal_acc"]
            + 0.45 * qv["bal_acc"]
            - 2.0 * ss["fp_dup_pct"]
            - 2.0 * qs["fp_dup_pct"]
            - 0.5 * ss["fp_sim_pct"]
            - 0.5 * qs["fp_sim_pct"]
        )

        if selection_score > best_score:
            best_score = selection_score
            best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
            best_metrics = (sv, qv, ss, qs, selection_score)
            mark = " *"
        else:
            mark = ""

        print(
            f"Ep {epoch:2d}/{args.epochs} ({dt:.1f}s) | "
            f"L:{loss_sums['tot']/args.steps:.3f} (nce:{loss_sums['nce']/args.steps:.2f} neg:{loss_sums['neg']/args.steps:.2f} orth:{loss_sums['orth']/args.steps:.3f}) | "
            f"Sch {sv['bal_acc']:.1f}% (p:{sv['pos_acc']:.1f} n:{sv['neg_acc']:.1f}) | "
            f"Quo {qv['bal_acc']:.1f}% (p:{qv['pos_acc']:.1f} n:{qv['neg_acc']:.1f}) | "
            f"BatchFP>=.75 Sch:{ss['fp_dup_pct']:.2f}% Quo:{qs['fp_dup_pct']:.2f}% | "
            f"Rank Sch:{ss['eff_rank']:.1f} Quo:{qs['eff_rank']:.1f} top7:{ss['top7_var']:.1f}%{mark}",
            flush=True,
        )

    torch.save(
        {
            "model": best_state,
            "vocab": vocab,
            "max_len": MAX_LEN,
            "embed_dim": EMBED_DIM,
            "hidden_dim": HIDDEN_DIM,
            "arch": "ExpertDuplicateNet",
        },
        MODEL_OUT,
    )
    sv, qv, ss, qs, bsc = best_metrics
    print(
        f"\nSaved best model (score={bsc:.2f} | School bal={sv['bal_acc']:.2f}%, "
        f"Quora bal={qv['bal_acc']:.2f}%, BatchFP>=.75 Sch={ss['fp_dup_pct']:.2f}% Quo={qs['fp_dup_pct']:.2f}%, "
        f"EffRank Sch={ss['eff_rank']:.1f} Quo={qs['eff_rank']:.1f}) to {MODEL_OUT}"
    )

    model.load_state_dict({k: v.to(device) for k, v in best_state.items()})
    model.eval()

    if not args.no_export:
        export_onnx(model, vocab, MAX_LEN, ONNX_OUT, VOCAB_OUT)

    # Sanity check: Sample Paper all-pairs batch scan
    sample = [
        "What is Mitosis?",
        "Define Mitosis.",
        "What is Meiosis?",
        "Solve for x: 3x + 7 = 22",
        "Solve for x: 3x - 7 = 22",
        "What is the SI unit of pressure?",
        "Name the standard SI unit used to measure pressure.",
        "What is the SI unit of force?",
        "संज्ञा किसे कहते हैं?",
        "संज्ञा की परिभाषा लिखिए।",
        "सर्वनाम किसे कहते हैं?",
    ]
    with torch.no_grad():
        vecs = model.encode_question(torch.stack([encode(q) for q in sample]).to(device)).cpu().numpy()
    sim = vecs @ vecs.T
    print("\n--- Sample Paper Batch Scan (>= 0.45) ---")
    found = []
    for i in range(len(sample)):
        for j in range(i + 1, len(sample)):
            sc = float(sim[i, j])
            if sc >= 0.45:
                st = "DUPLICATE" if sc >= 0.75 else "SIMILAR"
                found.append((sc, st, i + 1, j + 1, sample[i], sample[j]))
    found.sort(reverse=True)
    for sc, st, i, j, a, b in found:
        print(f"[{st:9s} | {sc:+.3f}] Q{i}: {a}  <-->  Q{j}: {b}")
    if not found:
        print("(none)")

    # Sanity check: Unseen general questions all-pairs
    unseen = [
        "How do I learn Python fast?",
        "What is the best way to learn Python quickly?",
        "How do I cook pasta fast?",
        "What is the capital of France?",
        "Who invented the light bulb?",
        "Calculate the area of a circle of radius 5 cm.",
        "Find the derivative of sin(x).",
        "Explain Newtons second law of motion.",
    ]
    with torch.no_grad():
        uv = model.encode_question(torch.stack([encode(q) for q in unseen]).to(device)).cpu().numpy()
    usim = uv @ uv.T
    print("\n--- Unseen Batch Scan (>= 0.45) ---")
    ufound = []
    for i in range(len(unseen)):
        for j in range(i + 1, len(unseen)):
            sc = float(usim[i, j])
            if sc >= 0.45:
                st = "DUPLICATE" if sc >= 0.75 else "SIMILAR"
                ufound.append((sc, st, i + 1, j + 1, unseen[i], unseen[j]))
    ufound.sort(reverse=True)
    for sc, st, i, j, a, b in ufound:
        print(f"[{st:9s} | {sc:+.3f}] Q{i}: {a}  <-->  Q{j}: {b}")
    if not ufound:
        print("(none)")


if __name__ == "__main__":
    main()
