"""A multilayer perceptron written from scratch in NumPy: forward pass,
backpropagation, inverted dropout and mini-batch SGD with momentum."""
import numpy as np


def softmax(z: np.ndarray) -> np.ndarray:
    e = np.exp(z - z.max(axis=1, keepdims=True))  # the shift avoids overflow
    return e / e.sum(axis=1, keepdims=True)


class MLP:
    def __init__(self, sizes: list[int], dropout: float = 0.0, seed: int = 0, dtype=np.float32):
        self.rng = np.random.default_rng(seed)
        self.dropout = dropout
        # He initialisation, suited to ReLU
        self.weights = [
            (self.rng.standard_normal((a, b)) * np.sqrt(2 / a)).astype(dtype)
            for a, b in zip(sizes, sizes[1:])
        ]
        self.biases = [np.zeros(b, dtype) for b in sizes[1:]]
        self.velocity = [np.zeros_like(p) for p in self.params]

    @property
    def params(self) -> list[np.ndarray]:
        return self.weights + self.biases

    def logits(self, x: np.ndarray) -> np.ndarray:
        for w, b in zip(self.weights[:-1], self.biases[:-1]):
            x = np.maximum(x @ w + b, 0)
        return x @ self.weights[-1] + self.biases[-1]

    def gradients(self, x: np.ndarray, y: np.ndarray) -> tuple[float, list[np.ndarray]]:
        """Mean cross-entropy loss and its gradient for every parameter."""
        inputs, masks = [x], []
        for w, b in zip(self.weights[:-1], self.biases[:-1]):
            z = inputs[-1] @ w + b
            mask = (z > 0).astype(x.dtype)  # derivative of ReLU
            if self.dropout:
                keep = 1 - self.dropout
                mask *= (self.rng.random(z.shape, np.float32) < keep) / x.dtype.type(keep)
            inputs.append(z * mask)
            masks.append(mask)
        p = softmax(inputs[-1] @ self.weights[-1] + self.biases[-1])

        rows = np.arange(len(y))
        loss = -np.log(p[rows, y] + 1e-12).mean()
        error = p
        error[rows, y] -= 1  # softmax + cross-entropy: dL/dz = p - onehot(y)
        error /= len(y)

        dw, db = [], []
        for i in reversed(range(len(self.weights))):
            dw.insert(0, inputs[i].T @ error)
            db.insert(0, error.sum(axis=0))
            if i:
                error = (error @ self.weights[i].T) * masks[i - 1]
        return float(loss), dw + db

    def step(self, x: np.ndarray, y: np.ndarray, lr: float, momentum: float = 0.9) -> float:
        loss, grads = self.gradients(x, y)
        for p, v, g in zip(self.params, self.velocity, grads):
            v *= momentum
            v -= lr * g
            p += v
        return loss
