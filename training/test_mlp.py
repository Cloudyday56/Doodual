"""Check the hand-written backpropagation. Run with: pytest training"""
import numpy as np

from mlp import MLP


def test_gradients_match_finite_differences():
    rng = np.random.default_rng(1)
    model = MLP([8, 6, 5, 4], dtype=np.float64)
    model.biases = [b + 0.1 for b in model.biases]  # keep units off the kink of ReLU at 0
    x, y, h = rng.standard_normal((7, 8)), rng.integers(0, 4, 7), 1e-6
    _, grads = model.gradients(x, y)
    for p, g in zip(model.params, grads):
        for i in range(p.size):
            old = p.flat[i]
            p.flat[i] = old + h
            up, _ = model.gradients(x, y)
            p.flat[i] = old - h
            down, _ = model.gradients(x, y)
            p.flat[i] = old
            assert abs((up - down) / (2 * h) - g.flat[i]) < 1e-6


def test_learns_a_small_problem():
    rng = np.random.default_rng(2)
    x = rng.standard_normal((300, 5)).astype(np.float32)
    y = (x[:, 0] * x[:, 1] > 0).astype(int)  # not linearly separable
    model = MLP([5, 32, 2], dropout=0.1)
    for _ in range(500):
        model.step(x, y, lr=0.1)
    assert (model.logits(x).argmax(1) == y).mean() > 0.95
