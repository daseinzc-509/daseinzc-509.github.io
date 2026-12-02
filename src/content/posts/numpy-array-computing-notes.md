---
title: "NumPy 与 Python 面向数组计算笔记"
pubDate: 2025-04-12
category: "数据与编程"
tags: ["NumPy", "Python", "科学计算"]
summary: "系统整理 NumPy 核心数据结构 ndarray 的内存模型、数组创建、dtype 类型体系、矢量化算术运算，以及容易踩坑的切片视图与布尔索引机制。"
---

在 Python 数据科学工具链（Pandas、SciPy、Scikit-learn、PyTorch）中，`NumPy` 是最底层的数值计算底座。做社会科学量化分析或机器学习实验时，很多让人困惑的“为什么改了一个切片原数据也变了”“为什么矩阵计算比 `for` 循环快几十倍”的问题，根源都在 `NumPy` 的底层设计里。

这篇笔记系统梳理了 `ndarray` 的创建、数据类型、矢量化运算、视图机制与索引技巧。

---

## 一、为什么数值计算离不开 NumPy？

Python 原生列表（`list`）非常灵活，可以在同一个列表里混装整数、字符串和字典，但这种灵活性是以牺牲内存与计算效率为代价的。`NumPy` 之所以成为科学计算标准，核心来自两点设计：

1. **连续内存存储与同构类型**：`ndarray` 在底层申请一整块连续内存，要求内部所有元素必须是**相同数据类型**（如全是 `float64`）。C 语言编写的底层算子可以直接按固定步长遍历内存，无需像 Python 列表那样逐个解引用并做动态类型检查。
2. **矢量化运算（Vectorization）**：允许直接对整块数组执行算术、比较与线性代数运算，把循环下沉到编译好的 C/C++/Fortran 代码中执行，代码更简洁，速度往往比纯 Python `for` 循环高出 1 到 2 个数量级。

在 Jupyter Notebook 中学习 NumPy 时，可以先开启多输出显示，方便在一个代码块里同时观察多个表达式的结果：

```python
from IPython.core.interactiveshell import InteractiveShell
InteractiveShell.ast_node_interactivity = "all"
```

---

## 二、核心对象 `ndarray` 与创建方式

每个 `ndarray` 都有两个最核心的元属性：
- `shape`：描述各维度大小的元组，例如 `(2, 3)` 表示 2 行 3 列的二维数组；
- `dtype`：描述数组元素的数据类型，例如 `int64`、`float64`。

### 2.1 从随机分布或 Python 序列创建

```python
import numpy as np

# 生成 2 行 3 列的标准正态分布随机数
data = np.random.randn(2, 3)
print(data)
print("形状:", data.shape, "类型:", data.dtype)

# 从一维列表创建（包含小数时自动推断为 float64）
arr1 = np.array([6, 7.5, 8, 0, 1])

# 从等长嵌套列表创建二维数组（自动推断为 int64）
arr2 = np.array([[1, 2, 3, 4], [5, 6, 7, 8]])

print(arr1.dtype, arr2.dtype)  # float64 int64
```

### 2.2 常用数组初始化函数

在初始化权重矩阵、占位容器或序列索引时，通常使用专门的构造函数，传入表示形状的元组即可：

```python
np.zeros(10)          # 长度为 10 的全 0 一维数组
np.zeros((3, 6))      # 3 行 6 列的全 0 二维数组
np.empty((2, 3, 2))   # 仅分配内存，不初始化值（包含内存残留的未初始化垃圾值！）
np.arange(15)         # 类似内置 range，返回 [0, 1, ..., 14] 的 ndarray
```

> **踩坑提醒**：绝对不要假设 `np.empty()` 会返回全 0 数组！它只是跳过清零步骤直接划出一块内存，里面的数值是该内存地址之前的残留数据，只适合在紧接着就会被全部覆写的场景下用来省去一次初始化开销。

常用创建函数速查表：

| 函数 | 说明 |
| :--- | :--- |
| `array` | 将列表、元组或其他序列转为 `ndarray`，默认复制输入数据 |
| `asarray` | 将输入转为 `ndarray`；若输入本身已是同类型 `ndarray`，则**不复制** |
| `arange` | 类似内置 `range`，返回一维 `ndarray` |
| `ones` / `ones_like` | 按指定形状（或参照另一数组的形状与 `dtype`）创建全 1 数组 |
| `zeros` / `zeros_like` | 按指定形状（或参照另一数组）创建全 0 数组 |
| `empty` / `empty_like` | 只分配内存空间、不填充具体值 |
| `full` / `full_like` | 用指定常数值填充整个数组 |
| `eye` / `identity` | 创建 *N* × *N* 单位矩阵（主对角线为 1，其余为 0） |

### 2.3 `np.array` 与 `np.asarray` 的关键区别

当输入是普通 Python 列表或元组时，两者行为一致；但当输入**本身已经是 `ndarray`** 时，两者差异巨大：

- `np.array(arr)`：默认 `copy=True`，会“另存为”一份独立副本。占用双倍内存，但修改原数组不会影响新数组。
- `np.asarray(arr)`：默认不复制，直接与原数组共享同一块内存。非常省内存、速度快，但修改原数组时新数组也会同步变化。

---

## 三、`dtype` 数据类型与 `astype` 转换

### 3.1 显式指定与强制类型转换

创建数组时可以通过 `dtype` 参数精确控制存储精度；对已有数组则使用 `.astype()` 进行转换（注意：`.astype()` **总是返回一个新数组副本**，即使目标类型与原类型相同）：

```python
arr1 = np.array([1, 2, 3], dtype=np.float64)
arr2 = np.array([1, 2, 3], dtype=np.int32)

# 整数转浮点数
arr = np.array([1, 2, 3, 4, 5])
float_arr = arr.astype(np.float64)

# 浮点数转整数：小数部分会被直接截断（向零取整），而非四舍五入
dec_arr = np.array([3.7, -1.2, -2.6, 0.5, 12.9, 10.1])
print(dec_arr.astype(np.int32))
# 输出：[ 3 -1 -2  0 12 10]

# 纯数字字符串数组转为数值型
numeric_strings = np.array(["1.25", "-9.6", "42"], dtype=np.bytes_)
print(numeric_strings.astype(float))
# 输出：[ 1.25 -9.6  42.  ]
```

### 3.2 常用 `dtype` 选型指南

| 大类 | 代表类型 | 类型代码 | 通俗解释与典型用途 |
| :--- | :--- | :--- | :--- |
| **整数** | `int8` ~ `int64`、`uint8` ~ `uint64` | `i1`~`i8`、`u1`~`u8` | `int` 存正负整数，`uint` 仅存非负整数。常规计数用 `int64`；图像像素（0~255）常用 `uint8` |
| **浮点数** | `float16`、`float32`、`float64` | `f2`、`f4`、`f8` | 统计分析默认用双精度 `float64`；深度学习模型为节省显存常降为 `float32` 或 `float16` |
| **复数** | `complex64`、`complex128` | `c8`、`c16` | 实部 + 虚部，主要用于信号处理与傅里叶变换 |
| **布尔** | `bool` | `?` | 仅存 `True` / `False`，用于向量化条件筛选（如筛选收入高于中位数的样本） |
| **文本与对象** | `unicode_`、`string_`、`object` | `U`、`S`、`O` | 中文定长文本用 `U`；纯 ASCII 用 `S`；混合类型会退化为 `object`，但会丧失 C 级矢量化速度 |

---

## 四、矢量化算术运算与比较

大小相同的数组之间做算术运算会自动按**元素级（Element-wise）**执行；数组与标量运算则会将标量自动传播到每一个元素（不同形状数组间的扩展机制称为**广播 Broadcasting**）：

```python
arr = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])

print(arr * arr)   # 对应位置相乘，而非矩阵乘法（矩阵乘法用 @ 或 np.dot）
print(arr - arr)   # 全 0 矩阵
print(1 / arr)     # 元素级倒数
print(arr ** 0.5)  # 元素级开平方

# 同形状数组比较会直接返回布尔数组
arr2 = np.array([[0.0, 4.0, 1.0], [7.0, 2.0, 12.0]])
print(arr2 > arr)
# [[False  True False]
#  [ True False  True]]
```

---

## 五、基本索引、切片视图与布尔索引

### 5.1 切片是“视图”而非副本（核心坑点）

这是 NumPy 与 Python 原生列表之间**最容易引发隐蔽 Bug 的区别**：Python 列表切片会拷贝出一份新列表，而 **NumPy 数组切片默认返回原数组的视图（View）**。修改视图里的任何数值，都会直接篡改原始数组！

```python
arr = np.arange(10)
arr[5:8] = 12
print(arr)
# [ 0  1  2  3  4 12 12 12  8  9]

# 切片是视图：修改 arr_slice 会直接反映到 arr
arr_slice = arr[5:8]
arr_slice[1] = 12345
print(arr)
# [    0     1     2     3     4    12 12345    12     8     9]
```

如果确实需要一份独立拷贝，必须显式调用 `.copy()`：

```python
safe_slice = arr[5:8].copy()
safe_slice[:] = 0  # 此时不会影响原数组 arr
```

### 5.2 多维数组索引与切片

在二维数组中，单个索引返回的是整行一维数组；使用逗号分隔各轴索引（`arr2d[row, col]`）比链式括号（`arr2d[row][col]`）更符合 NumPy 习惯且效率更高：

```python
arr2d = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
print(arr2d[2])       # 第三行：[7 8 9]
print(arr2d[0, 2])    # 第一行第三列：3

# 切片选取前两行、第 2 列及之后
print(arr2d[:2, 1:])
# [[2 3]
#  [5 6]]

# 选取第二行的前两列（整数索引与切片混用会降维）
print(arr2d[1, :2])   # [4 5]

# 对二维切片赋值同样会广播到整个选区
arr2d[:2, 1:] = 0
print(arr2d)
# [[1 0 0]
#  [4 0 0]
#  [7 8 9]]
```

对于三维数组，省略后面的轴索引会返回一个降维的子数组。先 `.copy()` 备份再修改是实验调试中的稳妥习惯：

```python
arr3d = np.array([[[1, 2, 3], [4, 5, 6]], [[7, 8, 9], [10, 11, 12]]])
old_values = arr3d[0].copy()

arr3d[0] = 42          # 将第一个 2x3 切片全部置为 42
arr3d[0] = old_values  # 恢复原值
print(arr3d[1, 0])     # [7 8 9]
```

### 5.3 布尔型索引（条件筛选）

在量化数据分析中，最常用的切片方式是**布尔型索引**：先通过比较表达式生成与目标轴等长的布尔掩码（Boolean Mask），再用它过滤数据。与普通切片不同，**布尔型索引总是返回数据的副本**，而不是视图。

```python
names = np.array(["Alice", "Bob", "Charlie", "Bob", "Alice"])
scores = np.array([
    [82, 75, 90],
    [60, 68, 72],
    [91, 88, 95],
    [55, 62, 58],
    [86, 79, 88],
])

# 筛选出所有名为 "Bob" 对应的成绩行
mask = names == "Bob"
print(scores[mask])
# [[60 68 72]
#  [55 62 58]]

# 组合条件必须使用按位运算符 &（且）、|（或）、~（非），并给每个条件加括号
print(scores[(names == "Alice") | (names == "Charlie")])

# 利用布尔索引批量清洗异常值（例如把低于 60 分的统一替换为 60）
cleaned = scores.copy()
cleaned[cleaned < 60] = 60
print(cleaned)
```

> **踩坑提醒**：在布尔数组组合条件时，Python 关键字 `and` / `or` 会抛出 `ValueError: The truth value of an array with more than one element is ambiguous`，必须改用 `&` 和 `|`，并且因为位运算符优先级高于比较运算符，**每个条件两侧都必须加上小括号**。

---

## 六、小结

学习 NumPy 最核心的思维转变，是从“逐个元素写 `for` 循环”切换到“站在整块数组与维度（`shape`）的视角思考问题”。记住三条实战铁律就能避开绝大多数初学者坑点：

1. **分清视图与副本**：切片与 `asarray` 共享内存，修改前拿不准就加 `.copy()`；
2. **慎用 `empty` 与类型截断**：`np.empty` 含垃圾值，`float -> int` 转换会直接砍掉小数；
3. **善用布尔掩码做清洗**：缺失值填充、异常值截断和分组筛选都可以用一行布尔索引完成，既快又直观。
