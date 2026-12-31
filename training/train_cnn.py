"""Train the PyTorch CNN. Keeps the epoch with the best validation accuracy."""
import time

import torch
from torch.nn.functional import cross_entropy

from classes import CLASSES
from cnn import make_cnn
from data import DATA, load

EPOCHS, BATCH, LR = 12, 512, 3e-3

if __name__ == "__main__":
    torch.manual_seed(0)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    # The whole dataset fits in GPU memory as uint8, so no DataLoader is needed.
    (x, y), (xv, yv) = [[torch.tensor(a, device=device) for a in load(s)] for s in ("train", "val")]
    y, yv = y.long(), yv.long()
    model = make_cnn(len(CLASSES)).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), weight_decay=0.01)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, LR, total_steps=EPOCHS * (len(x) // BATCH))
    best, start = 0.0, time.time()
    for epoch in range(EPOCHS):
        model.train()
        total = 0.0
        for batch in torch.randperm(len(x), device=device).split(BATCH):
            if len(batch) < BATCH:
                break
            loss = cross_entropy(model(x[batch] / 255), y[batch])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            schedule.step()
            total += loss.detach()
        model.eval()
        with torch.no_grad():
            hits = sum((model(a / 255).argmax(1) == b).sum() for a, b in zip(xv.split(5000), yv.split(5000)))
        val = hits.item() / len(xv)
        print(f"cnn epoch {epoch + 1:2d}  loss {total.item() / (len(x) // BATCH):.3f}  val {val:.4f}  {time.time() - start:.0f}s", flush=True)
        if val > best:
            best = val
            torch.save(model.state_dict(), DATA / "cnn.pt")
