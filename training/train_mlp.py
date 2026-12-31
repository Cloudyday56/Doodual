"""Train the NumPy MLP on the CPU. Keeps the epoch with the best validation accuracy."""
import os
import time

# These matrices are small: past a few threads, coordination costs more than it saves.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "4")

import numpy as np

from classes import CLASSES
from data import DATA, load
from mlp import MLP

EPOCHS, BATCH, LR = 12, 512, 0.1


def accuracy(model: MLP, x: np.ndarray, y: np.ndarray) -> float:
    hits = [(model.logits(x[i:i + 5000] / np.float32(255)).argmax(1) == y[i:i + 5000]).sum()
            for i in range(0, len(x), 5000)]
    return float(sum(hits) / len(x))


if __name__ == "__main__":
    (x, y), (xv, yv) = load("train"), load("val")
    model = MLP([784, 512, 256, len(CLASSES)], dropout=0.1)
    rng = np.random.default_rng(0)
    steps, step, best, start = EPOCHS * (len(x) // BATCH), 0, 0.0, time.time()
    for epoch in range(EPOCHS):
        order, losses = rng.permutation(len(x)), []
        for i in range(0, len(x) - BATCH + 1, BATCH):
            batch = order[i:i + BATCH]
            lr = LR * 0.5 * (1 + np.cos(np.pi * step / steps))  # cosine decay
            losses.append(model.step(x[batch] / np.float32(255), y[batch], lr))
            step += 1
        val = accuracy(model, xv, yv)
        print(f"mlp epoch {epoch + 1:2d}  loss {np.mean(losses):.3f}  val {val:.4f}  {time.time() - start:.0f}s", flush=True)
        if val > best:
            best = val
            np.savez(DATA / "mlp.npz", *model.params)
