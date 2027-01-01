"""训练网页第四章用到的迷你 Transformer（只有两层注意力，没有 MLP）。

任务：给一串不断重复的汉字，预测下一个字，例如 “山水火 山水火 山水 → 火”。
运行：pip install "jax[cpu]" numpy && python tools/train_induction.py
输出：data/induction.json（每行一个训练存档，权重存成 int16 + base64）
"""
import base64
import json
import pathlib

import jax
import jax.numpy as jnp
import numpy as np

VOCAB = "天地人山水火木金日月星风云雨花鸟"
V, T, D = len(VOCAB), 20, 24
STEPS, BATCH, LR = 3000, 128, 3e-3
SHAPES = [("tok", (V, D)), ("pos", (T, D))]
for l in (1, 2):
    SHAPES += [(f"{n}{l}", (D, D)) for n in ("q", "k", "v", "o")]
SHAPES += [("out", (D, V))]


def init(key):
    p = {}
    for name, shape in SHAPES:
        key, sub = jax.random.split(key)
        scale = 0.1 if name in ("tok", "pos", "out") else 1 / np.sqrt(D)
        p[name] = jax.random.normal(sub, shape) * scale
    return p


def attention(p, x, l):
    q, k, v = x @ p[f"q{l}"], x @ p[f"k{l}"], x @ p[f"v{l}"]
    n = x.shape[-2]
    score = q @ jnp.swapaxes(k, -1, -2) / np.sqrt(D)
    score = jnp.where(jnp.tril(jnp.ones((n, n), bool)), score, -1e9)
    a = jax.nn.softmax(score, -1)
    return x + a @ v @ p[f"o{l}"], a


def forward(p, ids):
    x = p["tok"][ids] + p["pos"][: ids.shape[-1]]
    x, a1 = attention(p, x, 1)
    x, a2 = attention(p, x, 2)
    return x @ p["out"], (a1, a2)


def batch(rng, n):
    """每条样本：先放 0~7 个不相干的字，再把一段 3~9 个字的片段循环写满 T+1 个位置。

    前面那段不相干的字让“规律从哪里开始”变得不固定，模型就没法靠背位置蒙混过关。
    """
    period, lead = rng.integers(3, 10, n)[:, None], rng.integers(0, 8, n)[:, None]
    base = rng.permuted(np.tile(np.arange(V), (n, 1)), axis=1)  # 每条样本一个随机排列
    t = np.arange(T + 1)[None]
    idx = np.where(t < lead, t, lead + (t - lead) % period)     # 片段和前缀里的字互不重复
    seq = np.take_along_axis(base, idx, 1)
    known = t[:, :T] >= lead + period                           # 从第二遍开始才有规律可循
    return seq[:, :-1], seq[:, 1:], known


def losses(p, x, y):
    logits, _ = forward(p, x)
    return -jnp.take_along_axis(jax.nn.log_softmax(logits), y[..., None], -1)[..., 0], logits


@jax.jit
def step(p, m, s, t, x, y):
    loss, g = jax.value_and_grad(lambda p: losses(p, x, y)[0].mean())(p)
    lr = LR * jnp.minimum(1, t / 100)
    m = jax.tree.map(lambda a, b: 0.9 * a + 0.1 * b, m, g)
    s = jax.tree.map(lambda a, b: 0.999 * a + 0.001 * b * b, s, g)
    p = jax.tree.map(
        lambda w, a, b: w * (1 - 1e-5) - lr * (a / (1 - 0.9**t)) / (jnp.sqrt(b / (1 - 0.999**t)) + 1e-8), p, m, s
    )
    return p, m, s, loss


def evaluate(p, data):
    x, y, known = data
    l, logits = losses(p, x, y)
    hit = np.asarray(logits.argmax(-1) == y)
    return float(np.asarray(l)[known].mean()), float(hit[known].mean())


def pack(p):
    flat = np.concatenate([np.asarray(p[n]).ravel() for n, _ in SHAPES])
    scale = float(np.abs(flat).max() / 32767)
    return scale, base64.b64encode(np.round(flat / scale).astype("<i2").tobytes()).decode()


def main():
    rng = np.random.default_rng(0)
    test = batch(np.random.default_rng(999), 2048)
    p = init(jax.random.PRNGKey(1))
    m = s = jax.tree.map(jnp.zeros_like, p)
    saved = {0, 100, 200, 250, 300, 350, 400, 450, 500, 600, 800, 1200, 2000, STEPS}
    rows = []
    for t in range(STEPS + 1):
        if t in saved or t % 25 == 0 and t <= 1000 or t % 200 == 0:
            loss, acc = evaluate(p, test)
            row = {"step": t, "loss": round(loss, 4), "acc": round(acc, 4)}
            if t % 100 == 0:
                print(row)
            if t in saved:
                row["scale"], row["w"] = pack(p)
            rows.append(row)
        x, y, _ = batch(rng, BATCH)
        p, m, s, _ = step(p, m, s, t + 1.0, x, y)
    out = pathlib.Path(__file__).parent.parent / "data" / "induction.json"
    out.write_text("[\n" + ",\n".join(json.dumps(r) for r in rows) + "\n]\n")
    print(out, out.stat().st_size // 1024, "KB")
    # 两层各自学会了什么：第 1 层看前一个字的平均比重，第 2 层看“上次出现这个字的后一格”的平均比重
    x, _, known = test
    _, (a1, a2) = forward(p, x)
    i = np.arange(1, T)
    same = np.pad(x[:, None, :-1] == x[:, :, None], ((0, 0), (0, 0), (1, 0))) & np.tri(T, dtype=bool)
    print("第 1 层看前一个字:", np.asarray(a1)[:, i, i - 1].mean(), " 第 2 层归纳头:", (np.asarray(a2) * same).sum(-1)[known].mean())
    ids = np.array([[VOCAB.index(c) for c in "山水火花山水火花山水"]])
    logits, (a1, a2) = forward(p, ids)
    print(np.round(np.asarray(a1[0]), 2), np.round(np.asarray(a2[0]), 2), sep="\n")
    print("".join(VOCAB[i] for i in np.asarray(logits[0].argmax(-1))))
    print("最后一个位置的 logits:", np.round(np.asarray(logits[0, -1]), 3).tolist())


if __name__ == "__main__":
    main()
