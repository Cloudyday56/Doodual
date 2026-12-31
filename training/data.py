"""Download part of Quick, Draw! and build fixed train / validation / test splits.

Each class file is a ~100 MB uint8 array of 28x28 bitmaps. Only the first
PER_CLASS drawings are needed, so they are fetched with an HTTP range request.

    python training/data.py
"""
import io
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

from classes import CLASSES

URL = "https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/"
DATA = Path(__file__).resolve().parent.parent / "data"
TRAIN, VAL, TEST = 10_000, 1_000, 1_000
PER_CLASS = TRAIN + VAL + TEST
PIXELS = 28 * 28


def fetch(name: str) -> np.ndarray:
    """First PER_CLASS drawings of one class, shape (PER_CLASS, 784)."""
    request = urllib.request.Request(
        URL + urllib.parse.quote(name) + ".npy",
        headers={"Range": f"bytes=0-{PER_CLASS * PIXELS + 1023}"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        buffer = io.BytesIO(response.read())
    version = np.lib.format.read_magic(buffer)
    read_header = getattr(np.lib.format, f"read_array_header_{version[0]}_{version[1]}")
    shape, fortran, dtype = read_header(buffer)
    assert not fortran and dtype == np.uint8 and shape[1] == PIXELS and shape[0] >= PER_CLASS, name
    return np.frombuffer(buffer.read(PER_CLASS * PIXELS), np.uint8).reshape(PER_CLASS, PIXELS)


def download() -> None:
    DATA.mkdir(exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        drawings = np.stack(list(pool.map(fetch, CLASSES)))  # (classes, PER_CLASS, 784)
    ends = {"train": (0, TRAIN), "val": (TRAIN, TRAIN + VAL), "test": (TRAIN + VAL, PER_CLASS)}
    for split, (start, end) in ends.items():
        x = drawings[:, start:end].reshape(-1, PIXELS)
        y = np.repeat(np.arange(len(CLASSES)), end - start)
        np.savez(DATA / f"{split}.npz", x=x, y=y)
        print(split, x.shape)


def load(split: str) -> tuple[np.ndarray, np.ndarray]:
    """Images as uint8 (N, 784) and integer labels (N,)."""
    with np.load(DATA / f"{split}.npz") as f:
        return f["x"], f["y"]


if __name__ == "__main__":
    download()
