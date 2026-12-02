"""Train small classroom estimators of peers' Dove rate using simulated Beta posteriors.
Run with NumPy. The browser ships only fitted weights; no hosted inference.
"""
import json
from pathlib import Path
import numpy as np

rng = np.random.default_rng(41916)


def batch(size):
    n = rng.integers(0, 28, size)
    k = rng.binomial(n, rng.uniform(size=size))
    mean = (1 + k) / (2 + n)
    # Stabilize the range of the evidence feature for a small network.
    x = np.column_stack((mean, 1 / np.sqrt(3 + n), rng.uniform(size=size)))
    return x, rng.beta(k + 1, n - k + 1)


def train(quantile):
    width = 24
    w = rng.normal(0, .55, (3, width))
    b = rng.normal(.15, .15, width)
    v = rng.normal(0, .15, width)
    bias = np.array(.5)
    params = [w, b, v, bias]
    first = [np.zeros_like(p) for p in params]
    second = [np.zeros_like(p) for p in params]
    for step in range(1, 2201):
        x, target = batch(256)
        if not quantile:
            x[:, 2] = .5
        h = np.maximum(0, x @ w + b)
        pred = h @ v + bias
        err = ((pred > target) - x[:, 2]) if quantile else 2 * (pred - target)
        err = err / len(x)
        dh = (err[:, None] * v) * (h > 0)
        for p, m, s, grad in zip(params, first, second,
                                 [x.T @ dh, dh.sum(0), h.T @ err, err.sum()]):
            m *= .9
            m += .1 * grad
            s *= .999
            s += .001 * grad**2
            p -= .002 * (m / (1 - .9**step)) / (np.sqrt(s / (1 - .999**step)) + 1e-8)
    return dict(zip(['w', 'b', 'v', 'bias'], [p.round(8).tolist() for p in params]))


models = {name: train(name == 'gbc') for name in ['relu', 'gbc']}
out = Path(__file__).resolve().parents[2] / 'public/main/lobby-models.js'
out.write_text('const LobbyModels = ' + json.dumps(models, separators=(',', ':')) + ';\n')
