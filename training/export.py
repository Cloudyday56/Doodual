"""Evaluate both models on the test set and write everything the web page needs.

    web/public/models/cnn.onnx      the CNN, weights included
    web/public/models/mlp.bin       the MLP weights, then biases, as little-endian float32
    web/public/models/models.json   class names, MLP layer sizes and test metrics
"""
import json

import numpy as np
import onnxruntime
import torch

from classes import CLASSES
from cnn import make_cnn
from data import DATA, load
from mlp import MLP

OUT = DATA.parent / "web" / "public" / "models"
SHIFTS = range(0, 9)


def shift_right(x: np.ndarray, pixels: int) -> np.ndarray:
    """Move every drawing right; ink that leaves the image is lost."""
    images = x.reshape(-1, 28, 28)
    moved = np.zeros_like(images)
    moved[:, :, pixels:] = images[:, :, : 28 - pixels]
    return moved.reshape(-1, 784)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    x, y = load("test")

    with np.load(DATA / "mlp.npz") as f:
        params = [f[k] for k in f.files]
    layers = len(params) // 2
    sizes = [w.shape[0] for w in params[:layers]] + [len(CLASSES)]
    mlp = MLP(sizes)
    mlp.weights, mlp.biases = params[:layers], params[layers:]
    (OUT / "mlp.bin").write_bytes(b"".join(p.astype("<f4").tobytes() for p in params))

    cnn = make_cnn(len(CLASSES))
    cnn.load_state_dict(torch.load(DATA / "cnn.pt", map_location="cpu"))
    cnn.eval()
    torch.onnx.export(cnn, torch.zeros(1, 784), OUT / "cnn.onnx", dynamo=False, opset_version=17,
                      input_names=["image"], output_names=["logits"],
                      dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}})
    session = onnxruntime.InferenceSession(OUT / "cnn.onnx", providers=["CPUExecutionProvider"])

    def run_cnn(a: np.ndarray) -> np.ndarray:
        return session.run(None, {"image": a})[0]

    # The exported file must behave like the PyTorch model.
    sample = x[::500] / np.float32(255)
    with torch.no_grad():
        assert np.allclose(run_cnn(sample), cnn(torch.tensor(sample)).numpy(), atol=1e-3)

    def logits(run, images: np.ndarray) -> np.ndarray:
        return np.concatenate([run(images[i:i + 2000] / np.float32(255)) for i in range(0, len(images), 2000)])

    metrics = {}
    for name, run, size, count in [
        ("mlp", mlp.logits, (OUT / "mlp.bin").stat().st_size, sum(p.size for p in params)),
        ("cnn", run_cnn, (OUT / "cnn.onnx").stat().st_size, sum(p.numel() for p in cnn.parameters())),
    ]:
        z = logits(run, x)
        top5 = np.argpartition(-z, 5, axis=1)[:, :5]
        right = z.argmax(1) == y
        per_class = right.reshape(len(CLASSES), -1).mean(1)
        worst = per_class.argsort()[:5]
        metrics[name] = {
            "params": int(count),
            "bytes": size,
            "top1": round(float(right.mean()), 4),
            "top5": round(float((top5 == y[:, None]).any(1).mean()), 4),
            "shifted": [round(float((logits(run, shift_right(x, s)).argmax(1) == y).mean()), 4) for s in SHIFTS],
        }
        print(name, metrics[name], "worst:", [(CLASSES[i], round(float(per_class[i]), 3)) for i in worst])

    (OUT / "models.json").write_text(
        json.dumps({"classes": CLASSES, "mlpSizes": sizes, "metrics": metrics}, indent=1) + "\n", newline="\n")


if __name__ == "__main__":
    main()
