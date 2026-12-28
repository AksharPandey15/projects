import csv
import json
import os
import random
import re
from collections import Counter

import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, TensorDataset, WeightedRandomSampler

random.seed(42)
torch.manual_seed(42)

# ==========================================
# CONFIGURATION
# ==========================================
JSON_PATH = "train.json"  
CSV_PATH = "questions.csv"                          
CSV_MAX_ROWS = 50000                                
MODEL_OUT = "my_dup_ai.pt"

MAX_LEN = 56
EMBED_DIM = 128
HIDDEN_DIM = 128
BATCH_SIZE = 128
EPOCHS = 15
LR = 0.002


# ==========================================
# 0. AUTO-SELECT GPU (MPS / CUDA / CPU)
# ==========================================
if torch.backends.mps.is_available():
    device = torch.device("mps")
elif torch.cuda.is_available():
    device = torch.device("cuda")
else:
    device = torch.device("cpu")

print(f"Using device: {device}")


# ==========================================
# 1. MULTILINGUAL + MATH-AWARE TOKENIZER
# ==========================================
def tokenize(text):
    text = text.lower()
    text = text.replace("%", " percent ")
    text = text.replace("×", " * ").replace("÷", " / ")
    text = re.sub(r"([+\-*/^=()])", r" \1 ", text)
    text = re.sub(r"(\d)([a-z])", r"\1 \2", text)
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
        (d["question_1"].strip(), d["question_2"].strip(), float(d["label"]), d.get("subject", "School"))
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


school_data = load_school_json(JSON_PATH)
csv_data = load_kaggle_csv(CSV_PATH, max_rows=CSV_MAX_ROWS)

all_data = school_data + csv_data
random.shuffle(all_data)

split_idx = int(len(all_data) * 0.90)
train_data = all_data[:split_idx]
val_data = all_data[split_idx:]

print(f"Loaded School JSON: {len(school_data)} | Kaggle CSV: {len(csv_data)}")
print(f"Total: {len(all_data)} -> Train: {len(train_data)} | Val: {len(val_data)}")

# Balance subjects so 50k Quora pairs don't drown out NCERT/Math/Hindi/Sanskrit
train_subjects = [x[3] for x in train_data]
subject_counts = Counter(train_subjects)
sample_weights = [1.0 / subject_counts[s] for s in train_subjects]
train_sampler = WeightedRandomSampler(
    weights=sample_weights,
    num_samples=len(train_data),
    replacement=True,
)


# ==========================================
# 3. BUILD COMPACT VOCAB & ENCODER
#    (Keep all school words + Quora words appearing >= 2 times)
# ==========================================
school_words = set()
quora_counter = Counter()

for q1, q2, _, subj in train_data:
    toks = tokenize(q1) + tokenize(q2)
    if subj == "General - Quora":
        quora_counter.update(toks)
    else:
        school_words.update(toks)

vocab = {"<PAD>": 0, "<UNK>": 1}
for w in sorted(school_words):
    if w not in vocab:
        vocab[w] = len(vocab)
for w, count in quora_counter.items():
    if count >= 2 and w not in vocab:
        vocab[w] = len(vocab)

print(f"Vocabulary size: {len(vocab)} tokens")


def encode(text, vocab_dict=vocab, max_len=MAX_LEN):
    tokens = [vocab_dict.get(w, vocab_dict["<UNK>"]) for w in tokenize(text)]
    if len(tokens) < max_len:
        tokens += [vocab_dict["<PAD>"]] * (max_len - len(tokens))
    return torch.tensor(tokens[:max_len], dtype=torch.long)


# ==========================================
# 4. EXPERT SIAMESE ARCHITECTURE
#    (Matches app.py & main.py)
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
# 5. TRAINING & VALIDATION LOOP
# ==========================================
def evaluate(model, loader, criterion, threshold=0.65):
    model.eval()
    total_loss = 0.0
    correct = 0
    total = 0

    with torch.no_grad():
        for q1_b, q2_b, y_b in loader:
            q1_b, q2_b, y_b = q1_b.to(device), q2_b.to(device), y_b.to(device)
            v1, v2 = model(q1_b, q2_b)
            loss = criterion(v1, v2, y_b)
            total_loss += loss.item()

            scores = F.cosine_similarity(v1, v2)
            preds = torch.where(scores >= threshold, 1.0, -1.0)
            correct += (preds == y_b).sum().item()
            total += y_b.size(0)

    return total_loss / len(loader), (correct / total) * 100.0


if __name__ == "__main__":
    print("Encoding dataset...")
    train_ds = TensorDataset(
        torch.stack([encode(q1) for q1, _, _, _ in train_data]),
        torch.stack([encode(q2) for _, q2, _, _ in train_data]),
        torch.tensor([lbl for _, _, lbl, _ in train_data], dtype=torch.float),
    )
    val_ds = TensorDataset(
        torch.stack([encode(q1) for q1, _, _, _ in val_data]),
        torch.stack([encode(q2) for _, q2, _, _ in val_data]),
        torch.tensor([lbl for _, _, lbl, _ in val_data], dtype=torch.float),
    )

    train_loader = DataLoader(train_ds, batch_size=BATCH_SIZE, sampler=train_sampler)
    val_loader = DataLoader(val_ds, batch_size=BATCH_SIZE, shuffle=False)

    model = ExpertDuplicateNet(
        vocab_size=len(vocab), embed_dim=EMBED_DIM, hidden_dim=HIDDEN_DIM
    ).to(device)
    criterion = nn.CosineEmbeddingLoss(margin=0.25)
    optimizer = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS)

    best_val_acc = 0.0
    best_state = None

    print("\n--- Starting Training ---")
    for epoch in range(1, EPOCHS + 1):
        model.train()
        total_loss = 0.0

        for q1_b, q2_b, y_b in train_loader:
            q1_b, q2_b, y_b = q1_b.to(device), q2_b.to(device), y_b.to(device)
            optimizer.zero_grad()
            v1, v2 = model(q1_b, q2_b)
            loss = criterion(v1, v2, y_b)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += loss.item()

        scheduler.step()
        train_loss = total_loss / len(train_loader)
        val_loss, val_acc = evaluate(model, val_loader, criterion)

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}

        print(
            f"Epoch {epoch:2d}/{EPOCHS} | "
            f"Train Loss: {train_loss:.4f} | "
            f"Val Loss: {val_loss:.4f} | "
            f"Val Acc: {val_acc:.2f}%"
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
    print(f"\nSaved best model (Val Acc: {best_val_acc:.2f}%) to {MODEL_OUT}")

    # Quick sanity check across School + General English
    model.load_state_dict({k: v.to(device) for k, v in best_state.items()})
    model.eval()

    def check(q1, q2):
        with torch.no_grad():
            v1, v2 = model(
                encode(q1).unsqueeze(0).to(device),
                encode(q2).unsqueeze(0).to(device),
            )
            score = F.cosine_similarity(v1, v2).item()
        status = "DUPLICATE" if score >= 0.75 else ("SIMILAR" if score >= 0.45 else "DIFFERENT")
        print(f"[{status:9s} | {score:+.2f}] {q1}  <-->  {q2}")

    print("\n--- Sanity Check ---")
    check("What is Mitosis?", "What is Meiosis?")
    check("What is Mitosis?", "Define Mitosis.")
    check("Solve for x: 3x + 7 = 22", "Solve for x: 3x - 7 = 22")
    check("संज्ञा किसे कहते हैं?", "संज्ञा की परिभाषा लिखिए।")
    check("How do I learn Python fast?", "What is the best way to learn Python quickly?")
    check("How do I learn Python fast?", "How do I cook pasta fast?")
