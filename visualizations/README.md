# 深度学习可视化实验

四章、十四个可以动手的实验，适合会一点 Python、数学一般的初学者。每章最后有一段能直接运行的 NumPy 代码和三道小题。

| 章节 | 实验 |
|---|---|
| 梯度下降 | 一条曲线上的小球；二维地形上的 SGD、动量和 Adam；用数据拟合直线（批大小） |
| 过拟合 | 多项式拟合与正则化；偏差与方差；神经网络的早停 |
| 反向传播 | 单个神经元的计算图；多层网络的路径相加；可训练的分类网络；梯度消失与残差连接 |
| 注意力 | 模糊查询；“它”指的是谁（两层、多头、因果遮罩）；为什么除以 √d；一个训练出来的迷你 Transformer |

## 在本地打开

```bash
cd visualizations
python -m http.server 8000
```

然后在浏览器打开 <http://localhost:8000>。不需要安装任何东西。直接双击 `index.html` 也能用，只有最后一个实验（迷你 Transformer）需要本地服务器才能读取模型文件。

## 文件

- `index.html`：全部文字和控件
- `css/style.css`：样式
- `js/core.js`：公共工具（坐标轴、滑块、播放器）
- `js/gradient.js`、`js/overfit.js`、`js/backprop.js`、`js/attention.js`：每章一个文件
- `data/induction.json`：迷你 Transformer 在 14 个训练时刻的权重
- `tools/train_induction.py`：训练这个模型的脚本，CPU 上不到一分钟

重新训练模型：

```bash
pip install "jax[cpu]" numpy
python tools/train_induction.py
```

## 哪些是真的，哪些是编的

- 网络训练、拟合、梯度都在浏览器里实时计算，没有预先录好的动画。
- 迷你 Transformer 是真的训练出来的，约 5900 个参数，在测试数据上准确率约 99.8%。
- “它”指的是谁那个实验，矩阵是手工设计的，为了每个数字都能看懂。
- 水果的口味和价格是编的例子。
