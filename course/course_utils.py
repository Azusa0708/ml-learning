"""课程里反复用到的小工具。每个函数都很短，想知道它做了什么，直接往下读就行。"""
import logging
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import font_manager

DATA = Path(__file__).resolve().parent / "data"

# 全课程统一用这几种颜色画图
BLUE, ORANGE, GREEN, YELLOW = "#257de0", "#f47230", "#00b894", "#f2a600"
GRAY = "#9a9a9a"


def setup():
    """设置画图风格，并挑一个电脑上已有的中文字体，避免中文变成方框。"""
    logging.getLogger("matplotlib.font_manager").setLevel(logging.ERROR)   # 不显示字体粗细的提示
    installed = {f.name for f in font_manager.fontManager.ttflist}
    wanted = ["Microsoft YaHei", "SimHei", "PingFang SC", "Hiragino Sans GB",
              "Noto Sans CJK SC", "Noto Sans CJK JP", "Source Han Sans SC", "WenQuanYi Zen Hei"]
    plt.rcParams.update({
        # 数字和字母用 DejaVu Sans，它没有的字（中文）再用后面的中文字体
        "font.family": ["DejaVu Sans"] + [f for f in wanted if f in installed],
        "figure.figsize": (6, 3.8),
        "figure.dpi": 100,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "axes.axisbelow": True,
        "grid.color": "#e6e6e6",
        "axes.prop_cycle": plt.cycler(color=[BLUE, ORANGE, GREEN, YELLOW, "#ee7fac", "#008a17"]),
        "lines.linewidth": 2,
        "image.cmap": "Blues",
    })


def check(name, test):
    """检查练习答案。test 是一个返回 True / False 的函数。"""
    try:
        ok = bool(test())
    except Exception as e:
        print(f"⬜ {name}：还没写完，或者运行出错（{type(e).__name__}: {e}）")
        return
    print(f"✅ {name}：正确" if ok else f"❌ {name}：结果不对（或者 ... 还没填）")


FASHION_NAMES = ["T恤", "裤子", "套头衫", "连衣裙", "外套", "凉鞋", "衬衫", "运动鞋", "包", "短靴"]


def load_fashion():
    """读取 Fashion-MNIST 的一个子集：20000 张训练图，4000 张测试图。

    返回 (x_train, y_train, x_test, y_test)。图片是 0 到 1 之间的 float32，形状 (N, 28, 28)。
    """
    with np.load(DATA / "fashion_mnist_small.npz") as d:
        return (d["x_train"].astype("float32") / 255, d["y_train"].astype("int64"),
                d["x_test"].astype("float32") / 255, d["y_test"].astype("int64"))


def load_poems():
    """读取 8625 首唐人绝句，返回字符串列表，每个字符串是一首诗。"""
    return (DATA / "tang_quatrains.txt").read_text(encoding="utf-8").split()


def show_images(images, titles=None, cols=8, size=1.2):
    """把若干张灰度图排成网格。"""
    rows = -(-len(images) // cols)
    fig, axes = plt.subplots(rows, cols, figsize=(cols * size, rows * size * (1.25 if titles is not None else 1)))
    for k, ax in enumerate(np.ravel(axes)):
        ax.axis("off")
        if k < len(images):
            ax.imshow(images[k], cmap="gray_r")
            if titles is not None:
                ax.set_title(titles[k], fontsize=9)
    plt.tight_layout()
    plt.show()


def load_poem_tokens():
    """把诗变成整数序列（第 13 章第 1 节一步步写过同样的代码）。

    返回 (train, val, stoi, itos)。train 和 val 是形状 (诗的数量, 34) 的整数张量，
    每行是：边界符 1，诗的内容，边界符 1，再用 0 补齐。
    """
    import torch
    poems = load_poems()
    itos = ["<补>", "<界>"] + sorted(set("".join(poems)))
    stoi = {c: i for i, c in enumerate(itos)}
    data = torch.zeros(len(poems), 34, dtype=torch.long)
    for n, p in enumerate(poems):
        ids = [1] + [stoi[c] for c in p] + [1]
        data[n, :len(ids)] = torch.tensor(ids)
    data = data[torch.randperm(len(data), generator=torch.Generator().manual_seed(0))]
    return data[:-800], data[-800:], stoi, itos
