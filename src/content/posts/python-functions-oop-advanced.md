---
title: "Python 面向对象、函数进阶与生成器笔记"
pubDate: 2025-03-16
category: "数据与编程"
tags: ["Python", "面向对象", "函数进阶"]
summary: "梳理 Python 面向对象类设计、lambda 匿名函数、functools.partial 柯里化、yield 生成器惰性求值与 itertools.groupby 分组等核心语法，结合数据处理场景拆解常见踩坑点。"
---

写完基础语法和流程控制之后，真正把 Python 用顺手往往卡在两道坎上：一道是用**面向对象（OOP）**把零散的变量和函数封装成清晰的数据模型，另一道是用**高阶函数与生成器**写出既简洁又省内存的数据处理流水线。这篇笔记整理了类与实例、匿名函数、柯里化、生成器与 `itertools` 分组的核心用法与实战注意点。

---

## 一、面向对象编程：用类封装状态与行为

面向对象编程的核心思想是把**数据（属性）**和**操作数据的动作（方法）**打包在一起。当我们需要管理大量结构相似的对象（例如调研受访者、学生档案或实验样本）时，定义类（`class`）比维护一堆并行字典或列表要可靠得多。

### 1.1 类的定义与初始化

通过 `__init__` 方法在创建实例时完成属性绑定，所有实例方法的第一个参数约定为 `self`，指向当前对象本身：

```python
class CuteCat:
    def __init__(self, cat_name, cat_age, cat_color):
        self.name = cat_name
        self.age = cat_age
        self.color = cat_color

    def meow(self):
        print(f"{self.name} says: 喵喵~")

    def think(self, content):
        print(f"{self.name} is thinking: {content}...")


cat1 = CuteCat("Jojo", 2, "橘色")
print(f"小猫 {cat1.name} 的年龄是 {cat1.age} 岁，花色是 {cat1.color}")

cat1.meow()
cat1.think("今天天气真好！")
```

### 1.2 实战练习：设计一个学生成绩管理类

在更贴近日常需求的场景中，往往需要在类内部维护复合数据结构（如字典），并提供受控的读写方法。下面是一个包含姓名、学号与语数英成绩的学生类：

- 属性包含姓名 `name`、学号 `student_id` 以及成绩字典 `grades`；
- 提供 `set_grade()` 方法按科目更新成绩，并校验科目是否存在；
- 提供 `print_grades()` 方法格式化输出该学生的全部成绩。

```python
class Student:
    def __init__(self, name, student_id):
        self.name = name
        self.student_id = student_id
        self.grades = {"语文": 0, "数学": 0, "英语": 0}

    def set_grade(self, course, grade):
        if course in self.grades:
            self.grades[course] = grade
        else:
            print(f"未找到科目：{course}")

    def print_grades(self):
        detail = " | ".join(f"{k}: {v}" for k, v in self.grades.items())
        print(f"{self.name} ({self.student_id}) -> {detail}")


stu1 = Student("林远", "2023001")
stu2 = Student("陈默", "2023002")
stu3 = Student("周明", "2023003")

stu1.set_grade("语文", 90)
stu1.set_grade("数学", 95)
stu1.print_grades()
# 输出：林远 (2023001) -> 语文: 90 | 数学: 95 | 英语: 0
```

> **设计提示**：在 `__init__` 里为每个实例单独创建 `self.grades = {...}` 是安全的；切忌把可变对象（如列表或字典）直接写成类属性或函数默认参数，否则所有实例会共享同一块内存导致串改。

---

## 二、匿名函数（`lambda`）与高阶函数

在 Python 中，函数本身也是一等对象（First-Class Object），可以像普通变量一样作为参数传递给另一个函数。当回调逻辑非常简单、只需一行表达式时，使用 `lambda` 可以省去单独 `def` 的样板代码。

### 2.1 把函数当作参数传入

```python
def apply_to_list(some_list, func):
    return [func(x) for x in some_list]


nums = [1, 2, 3, 4, 5]
print(apply_to_list(nums, lambda x: x * 2))
# 输出：[2, 4, 6, 8, 10]
```

### 2.2 按自定义规则排序

在文本清洗或特征工程中，经常需要按照某种派生指标对字符串列表排序。例如，按照每个字符串中包含的**不同字符个数**升序排列：

```python
words = ["foo", "card", "bar", "aaaa", "abab"]
words.sort(key=lambda x: len(set(x)))
print(words)
# 输出：['aaaa', 'foo', 'abab', 'bar', 'card']
```

> **踩坑提醒**：写练习代码时很容易顺手把变量命名为 `str = [...]` 或 `list = [...]`，这会覆盖 Python 内置的 `str()` / `list()` 构造函数，导致后续类型转换莫名报错。给字符串列表命名时建议用 `words`、`texts` 或 `items`。

---

## 三、柯里化（Currying）：部分参数应用

**柯里化（部分参数应用）**指的是：基于一个已有的多参数函数，预先固定其中一部分参数，派生出一个新的、参数更少的函数。它在数据管道回调、批量参数配置和 GUI 事件绑定中十分好用。

```python
from functools import partial


def add_number(x, y):
    return x + y


# 方式一：用 lambda 固定第二个参数
add_five_lambda = lambda x: add_number(x, 5)

# 方式二：使用标准库 functools.partial（更推荐，语义清晰且可读性好）
add_five = partial(add_number, y=5)

print(add_five_lambda(10))  # 15
print(add_five(10))         # 15
```

相比 `lambda`，`functools.partial` 保留了原函数的元信息引用，且在循环中批量生成回调函数时不容易踩中闭包延迟绑定的坑。

---

## 四、生成器（Generator）：惰性求值与内存控制

能够以一致的方式迭代序列（列表、文件行、数据库游标等）是 Python 的一大优势。而**生成器（Generator）**的核心价值只有一个：**按需计算，极度省内存**。

打个直观的比方，假设需要处理 100 万条文本记录：

- **普通列表（`list`）**：先把 100 万条结果全部算完并塞进内存，再逐条读取——如果面对的是 10GB 级别的原始日志或社交媒体语料，内存会瞬间爆掉。
- **生成器（`generator`）**：只记住“下一条怎么算”的状态。外部每要一条，它才现场算出一条并交出去，内存中始终只保留当前这一条数据的开销。

### 4.1 用 `yield` 定义生成器函数

只需把普通函数里的 `return` 换成 `yield`，它就变成了生成器函数。**调用它时函数体并不会立刻执行**，而是返回一个生成器对象；直到用 `for` 循环或 `next()` 请求元素时，代码才逐步运行到下一个 `yield` 并挂起状态：

```python
def square(n=10):
    print(f"正在生成 1 到 {n} 的平方数")
    for i in range(1, n + 1):
        yield i ** 2


gen = square(5)  # 此时不会打印任何内容，仅创建生成器对象

for val in gen:
    print(val, end=" ")
# 输出：
# 正在生成 1 到 5 的平方数
# 1 4 9 16 25
```

### 4.2 生成器表达式

如果生成逻辑足够简单，可以把列表推导式外层的方括号 `[]` 换成圆括号 `()`，即可得到等价的**生成器表达式**：

```python
# 生成器表达式（惰性求值，不立刻占满内存）
gen_expr = (x ** 2 for x in range(100))

# 与下面的生成器函数完全等价
def _make_gen():
    for x in range(100):
        yield x ** 2


gen_func = _make_gen()
print(sum(gen_expr))  # 直接传给 sum() 等聚合函数，边生成边求和
```

> **注意**：生成器是一次性消耗品。遍历完一遍后它就到达末尾，再次遍历不会输出任何内容；若需反复遍历，应重新调用生成函数或在数据量可控时转为 `list`。

---

## 五、标准库 `itertools.groupby` 分组机制与常见误区

Python 标准库 `itertools` 内置了大量高效的惰性迭代工具，其中 `groupby(iterable, key=...)` 可以按指定规则对序列进行分组。

但是，`groupby` 有一个初学者几乎必踩的坑：**它只会把“相邻且连续相同”的元素合并为一组**，并不会像 SQL 的 `GROUP BY` 或 Pandas 的 `groupby` 那样自动扫描全局合并。

```python
import itertools

first_letter = lambda x: x[0]
names = ["Alan", "Adam", "Wes", "Will", "Albert", "Steven"]

# 未排序直接分组：'Albert' 与前面的 'Alan'、'Adam' 不相邻，会被拆成两个 A 组
print("=== 未排序直接分组 ===")
for letter, group in itertools.groupby(names, key=first_letter):
    print(letter, list(group))
```

输出结果：

```text
=== 未排序直接分组 ===
A ['Alan', 'Adam']
W ['Wes', 'Will']
A ['Albert']
S ['Steven']
```

要让所有同首字母的名字真正聚到同一组，**必须先按同一个 `key` 排序**，再交给 `itertools.groupby`：

```python
print("=== 先排序再分组 ===")
for letter, group in itertools.groupby(sorted(names, key=first_letter), key=first_letter):
    print(letter, list(group))
```

输出结果：

```text
=== 先排序再分组 ===
A ['Alan', 'Adam', 'Albert']
S ['Steven']
W ['Wes', 'Will']
```

另外需要注意，传入 `key=first_letter` 时**不要加括号**——我们传递的是函数对象本身，由 `groupby` 在迭代内部逐个自动调用；而产出的 `group` 同样是一个惰性子迭代器，若要查看或保留其内容，需及时调用 `list(group)` 消费掉。

---

## 六、社科与数据处理场景中的串联思路

把上面五个知识点放到社会科学数据采集与清洗的真实流程里，各自对应着清晰的分工：

| 特性 | 典型数据/社科研究场景 | 核心收益 |
| :--- | :--- | :--- |
| `class` 面向对象 | 封装受访者样本、爬虫会话或实验配置对象 | 状态与校验逻辑集中，减少全局变量污染 |
| `lambda` 匿名函数 | Pandas `apply`、`sorted` 自定义指标排序 | 逻辑紧凑，适合一次性规则映射 |
| `functools.partial` | 固定文本清洗或模型评估的公共超参数 | 避免重复传参，方便复用流水线 |
| `yield` / 生成器表达式 | 逐行读取 GB 级微博/评论 JSONL 语料 | 恒定内存占用，避免 OOM 崩溃 |
| `itertools.groupby` | 按日期、用户或话题对有序日志做流式分块 | 无需一次性载入整张 DataFrame 即可分组聚合 |

掌握了面向对象的抽象能力与生成器的内存意识后，下一步便可以顺畅过渡到基于连续内存块与矢量化运算的 `NumPy` 科学计算体系。
