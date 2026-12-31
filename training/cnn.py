"""The convolutional network. Takes flat (N, 784) images scaled to [0, 1]."""
from torch import nn


def block(a: int, b: int) -> list[nn.Module]:
    return [nn.Conv2d(a, b, 3, padding=1, bias=False), nn.BatchNorm2d(b), nn.ReLU(), nn.MaxPool2d(2)]


def make_cnn(classes: int) -> nn.Sequential:
    return nn.Sequential(
        nn.Unflatten(1, (1, 28, 28)),
        *block(1, 32),    # 14x14
        *block(32, 64),   # 7x7
        *block(64, 128),  # 3x3
        nn.Flatten(),
        nn.Linear(128 * 3 * 3, 256), nn.ReLU(), nn.Dropout(0.3),
        nn.Linear(256, classes),
    )
