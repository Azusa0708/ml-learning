# 机器学习入门课：从零到迷你 GPT

16 章中文 notebook，从 NumPy 讲到 Transformer，最后在自己的电脑上训练一个会写绝句的迷你 GPT。会基础 Python 就能开始，数学边学边讲。

- 每章都有讲解、能直接运行的代码和图，做完练习会自动检查对错。参考答案在 [`answers`](answers) 文件夹。
- 所有数据都在 [`data`](data) 文件夹里，不需要另外下载。
- 不需要显卡。大部分章节一两分钟内跑完，最久的第 15 章在普通笔记本上大约 3 到 8 分钟。
- notebook 里保存了运行结果，**不安装任何东西也可以先在 GitHub 上点开阅读**。

## 目录

| 章 | 内容 | 练习答案 |
|---|---|---|
| 0 | [从这里开始：机器学习在干什么，检查环境，学习路线](00_start_here.ipynb) | |
| **一** | **打基础** | |
| 1 | [NumPy 和画图](01_numpy_and_plots.ipynb) | [答案](answers/01_numpy_and_plots.ipynb) |
| 2 | [用得到的数学：线性代数、微积分、概率](02_math.ipynb) | [答案](answers/02_math.ipynb) |
| 3 | [线性回归与梯度下降](03_linear_regression.ipynb) | [答案](answers/03_linear_regression.ipynb) |
| 4 | [分类：逻辑回归与评估指标](04_classification.ipynb) | [答案](answers/04_classification.ipynb) |
| 5 | [过拟合、正则化与模型评估](05_overfitting.ipynb) | [答案](answers/05_overfitting.ipynb) |
| 6 | [经典算法：KNN、决策树、随机森林、聚类、降维](06_classic_models.ipynb) | [答案](answers/06_classic_models.ipynb) |
| 7 | [完整项目：预测加州房价](07_project_housing.ipynb) | [答案](answers/07_project_housing.ipynb) |
| **二** | **神经网络** | |
| 8 | [用 NumPy 手写神经网络](08_nn_from_scratch.ipynb) | [答案](answers/08_nn_from_scratch.ipynb) |
| 9 | [PyTorch 入门](09_pytorch.ipynb) | [答案](answers/09_pytorch.ipynb) |
| 10 | [训练技巧](10_training_tricks.ipynb) | [答案](answers/10_training_tricks.ipynb) |
| **三** | **深度学习** | |
| 11 | [卷积神经网络 CNN](11_cnn.ipynb) | [答案](answers/11_cnn.ipynb) |
| 12 | [残差网络、数据增强与迁移学习](12_resnet_transfer.ipynb) | [答案](answers/12_resnet_transfer.ipynb) |
| 13 | [序列模型：从二元模型到 LSTM](13_sequence_models.ipynb) | [答案](answers/13_sequence_models.ipynb) |
| 14 | [注意力机制与 Transformer](14_attention_transformer.ipynb) | [答案](answers/14_attention_transformer.ipynb) |
| 15 | [训练你自己的迷你 GPT](15_mini_gpt.ipynb) | [答案](answers/15_mini_gpt.ipynb) |
| **四** | **收尾** | |
| 16 | [40 道复习题、中英德术语表、接下来学什么](16_review_and_next.ipynb) | 点开题目即可看到 |

## 在 Windows 上安装

**1. 安装 Python 3.13。** 打开 [Python 3.13.17 下载页](https://www.python.org/downloads/release/python-31317/)，下载 “Windows installer (64-bit)”，安装时勾选 “Add python.exe to PATH”。

**2. 下载课程。** 在仓库首页点绿色的 “Code” 按钮，选 “Download ZIP”，解压到路径短、没有空格的位置，比如 `C:\ml-learning`（路径太长可能导致安装失败）。会用 Git 的话直接 `git clone` 也可以。

**3. 安装依赖。** 在 `course` 文件夹的空白处点右键，选“在终端中打开”，依次运行下面两行。第二行要下载几百 MB，需要等几分钟：

```powershell
py -3.13 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

**4. 启动。** 浏览器会自动打开，双击左侧的 `00_start_here.ipynb` 开始：

```powershell
.venv\Scripts\python -m jupyter lab
```

以后每次学习，只需要在 `course` 文件夹里重复第 4 步。想要中文界面，在菜单 Settings → Language 里选择中文。

<details>
<summary>安装遇到问题</summary>

| 现象 | 办法 |
|---|---|
| 提示找不到 `py` | 关掉终端重新打开；还不行就把 `py -3.13` 换成 `python` |
| `No suitable Python runtime found` | 装的不是 3.13，用 `py --list` 查看已有的版本。3.11 及以上都可以，把 `-3.13` 改成对应的版本号 |
| 导入 torch 时报 `WinError 126` 或找不到 `c10.dll` | 安装 [Microsoft Visual C++ 运行库](https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist)（X64 版），然后重启电脑 |
| 安装时提示路径太长 | 把课程文件夹移到 `C:\ml-learning`，删掉 `.venv` 后重新安装 |
| `ModuleNotFoundError: course_utils` | notebook 必须放在 `course` 文件夹里运行 |

</details>

**macOS 或 Linux：** 把命令换成 `python3 -m venv .venv`、`.venv/bin/python -m pip install -r requirements.txt` 和 `.venv/bin/python -m jupyter lab`。

## 学习建议

- **先复制一份再动手。** 做练习前把 notebook 复制成 `01_my.ipynb` 这样的文件（放在同一个文件夹），以后课程更新时不会冲突。
- 先自己敲代码，再看答案。每道题至少想 15 分钟。
- 多改参数，先猜结果再运行，猜错的地方就是要学的地方。
- 一章没完全懂也可以往后走，很多概念会在后面反复出现。

课程在 Python 3.13、scikit-learn 1.10、PyTorch 2.16 上完整运行过。换成别的版本，数字可能会有细微差别。
