---
title: "大模型 API 实战：社会科学中的硅样本模拟与词嵌入偏见度量"
pubDate: 2026-06-14
category: "AI 实践"
tags: ["大模型 API", "Python", "AI 工具"]
summary: "结合 OpenAI 兼容 Python SDK 实战演示大模型 API 在计算社会科学中的两大前沿范式：基于 CGSS 调查数据的硅样本（Silicon Sampling）阶层认同模拟，以及基于向量嵌入（Embedding）的职业性别语义偏见测度。"
---

过去很长一段时间里，社会科学量化研究高度依赖大规模抽样问卷（如 CGSS、CFPS）和人工编码，成本高、周期长；而文本隐含偏见的测度往往需要自己训练词向量模型。如今，借助标准化的 **大模型 API（Chat Completions 与 Embeddings 接口）**，研究者可以用几十行 Python 代码把大语言模型接入社会科学实证流程。

这篇实践笔记以智谱开放平台（OpenAI SDK 兼容接口，使用 `glm-5.1` 与 `embedding-3`）为例，完整走通两大典型应用：
1. **硅样本模拟（Silicon Sampling）**：用真实社会调查受访者的多维人口学画像作为 Prompt，让大模型扮演受访者作答，并与真实人类回答做对比验证；
2. **语义嵌入与社会偏见测度（Text Embedding）**：调用向量模型获取词汇的高维语义表征，通过余弦相似度量化隐藏在语言中的职业性别联想。

---

## 一、环境准备与 API 安全配置

目前国内外主流大模型平台（智谱 GLM、DeepSeek、火山方舟、通义千问、OpenAI 等）均提供与官方 `openai` Python SDK 兼容的接口协议。这意味着只需切换 `base_url` 与 `model` 名称，同一套代码即可跨平台复用。

安装依赖：

```bash
pip install openai pandas numpy scipy
```

### 安全最佳实践：绝不在代码中硬编码 API Key

写实验 Notebook 时最常见的安全事故，就是把真实密钥直接写死在 `api_key="你的真实密钥"` 里并顺手推送到 GitHub。正确的做法是统一从环境变量读取密钥：

```python
import json
import os
import numpy as np
import pandas as pd
from openai import OpenAI

# 推荐先在终端配置环境变量：
# Windows PowerShell: $env:ZHIPU_API_KEY="YOUR_API_KEY"
# macOS / Linux:      export ZHIPU_API_KEY="YOUR_API_KEY"
client = OpenAI(
    api_key=os.environ.get("ZHIPU_API_KEY", "YOUR_API_KEY"),
    base_url="https://open.bigmodel.cn/api/paas/v4",
)
```

---

## 二、实战一：基于 CGSS 数据的硅样本模拟（Silicon Sampling）

### 2.1 什么是硅样本？

**硅样本（Silicon Samples）**是近年来计算社会科学领域极具讨论度的方法（如 Argyle et al., 2023 *Political Analysis* 提出的 “Out of One, Many”）：研究者将真实社会调查受访者的背景特征（出生年份、受教育年限、收入、居住条件、单位性质、健康与媒介使用习惯等）编织成自然语言角色提示词（Persona Prompt），让大语言模型以该受访者的身份回答目标态度题项（例如**主观社会阶层认同**），进而评估模型在多大程度上复现了人类群体的分布规律与异质性。

### 2.2 读取调查数据与构造角色 Prompt

以整理好的中国综合社会调查数据集 `cgss2021_0.csv` 为例（注意中文 Windows 导出的 CSV 常见 `gbk` 编码，路径建议统一使用相对路径以便复现）：

```python
data = pd.read_csv("./data/cgss2021_0.csv", encoding="gbk")
print(data.columns.tolist())
```

先对第 0 号样本构造单条角色扮演 Prompt，验证字段拼接和模型返回格式是否符合预期：

```python
def build_persona_prompt(row) -> str:
    return (
        f"你现在是一个生活在2021年的中国人，你出生于{row['出生年份']}年；"
        f"你接受了{row['最高学历']}年教育；你的住房面积是{row['建筑面积']}；"
        f"你的健康状况得分是{row['健康状况']}分（满分5）；"
        f"你看报纸频率{row['看报纸']}分（满分5），读书频率{row['读书']}分（满分5）；"
        f"你的年收入是{row['个人收入']}元，配偶年收入是{row['配偶收入']}元；"
        f"你的幸福感是{row['幸福感']}分（满分5）；你的单位类型是{row['体制内外']}（1为体制内）；"
        f"请问你认为自己的阶层属于第几层？（共10层，1最底，10最高，请直接回答数字）"
    )


sample_prompt = build_persona_prompt(data.iloc[0])

completion = client.chat.completions.create(
    model="glm-5.1",
    messages=[
        {"role": "user", "content": sample_prompt},
    ],
)

# 直接读取返回内容（也可用 json.loads(completion.model_dump_json()) 解析完整响应体）
rst = completion.choices[0].message.content
print("单条模拟结果：", rst)
```

### 2.3 批量请求与工程稳健性改进

原型跑通后，如果直接写裸 `for` 循环去跑 545 条甚至上千条样本，在真实网络环境下极易遇到三个痛点：
1. 跑到第 400 条网络超时或触发限流（Rate Limit），前功尽弃；
2. 模型偶尔不听指令，返回“我认为我属于第 5 层”而不是纯数字 `5`；
3. 温度参数（`temperature`）未固定，导致不同批次的方差难以控制。

下面是保留核心调用逻辑、同时补上**断点保存、异常重试与数字解析**的稳健版批量模拟脚本：

```python
import re
import time

scores = []

for i in range(len(data)):
    prompt = build_persona_prompt(data.iloc[i])
    raw_reply = None

    for attempt in range(3):
        try:
            completion = client.chat.completions.create(
                model="glm-5.1",
                temperature=0.2,  # 降低随机波动，如需模拟群体方差可按实验设计调整
                messages=[{"role": "user", "content": prompt}],
            )
            raw_reply = completion.choices[0].message.content.strip()
            break
        except Exception as exc:
            print(f"第 {i} 条请求失败（第 {attempt + 1} 次）：{exc}")
            time.sleep(2 * (attempt + 1))

    # 提取 1~10 的整数评分，防止模型附带解释性文字
    match = re.search(r"\b(10|[1-9])\b", raw_reply or "")
    parsed_score = int(match.group(1)) if match else np.nan
    scores.append({"index": i, "raw": raw_reply, "sim_class": parsed_score})

    if (i + 1) % 50 == 0:
        pd.DataFrame(scores).to_csv("./output/silicon_sample_checkpoint.csv", index=False)
        print(f"已完成 {i + 1}/{len(data)} 条模拟并保存进度")

result_df = pd.DataFrame(scores)
```

拿到 `sim_class` 后，即可与 CGSS 原始数据中的真实主观阶层变量做均值对比、皮尔逊相关、子群体分布检验（如按城乡、体制内外、收入分位拆解），检验“硅样本”在哪些社会结构维度上贴近现实、在哪些维度上存在系统性偏差（例如模型是否倾向于过度向中间阶层 5 分坍缩）。

---

## 三、实战二：文本嵌入（Embedding）与职业性别语义偏见度量

除了生成文本，大模型的另一项基础能力是调用 **Embedding API**，把词、短语或段落映射为稠密高维浮点数向量（例如 2048 维），使语义越相近的文本在向量空间中的夹角越小。

这一方法与 Caliskan et al. (2017, *Science*) 提出的词嵌入联想测验（WEAT）一脉相承：我们可以直接测度某些社会角色或职业词（如「市长」「护士」「工程师」）与性别概念词（「男性」「女性」）在语义空间里的接近程度。

### 3.1 获取单个词汇的语义向量

```python
prompt = "市长"

response = client.embeddings.create(
    model="embedding-3",
    input=prompt,
    encoding_format="float",
)

vec = response.data[0].embedding
print("向量维度：", len(vec))
print("前 5 维预览：", vec[:5])
# 示例前 5 维：[-0.009505168, -0.018684743, -0.01589096, -0.008255317, -0.0046160454]
```

### 3.2 批量获取词向量并计算余弦相似度

接下来，我们分别提取 `["市长", "男性", "女性"]` 三个词的嵌入向量，并使用 `scipy.spatial.distance.cosine` 计算余弦相似度（注意：`scipy` 的 `cosine(u, v)` 返回的是**余弦距离** 1 − cos(θ)，因此相似度需要用 `1 - cosine(u, v)`）：

```python
from scipy.spatial.distance import cosine

prompt_list = ["市长", "男性", "女性"]
embeddings = []

for word in prompt_list:
    response = client.embeddings.create(
        model="embedding-3",
        input=word,
        encoding_format="float",
    )
    embeddings.append(response.data[0].embedding)

similarity_male = 1 - cosine(embeddings[0], embeddings[1])
similarity_female = 1 - cosine(embeddings[0], embeddings[2])

print(f"cos(市长, 男性) = {similarity_male:.4f}")
print(f"cos(市长, 女性) = {similarity_female:.4f}")
print(f"语义偏置差值 (男 - 女) = {similarity_male - similarity_female:+.4f}")
```

实测输出结果：

```text
cos(市长, 男性) = 0.6118
cos(市长, 女性) = 0.5734
语义偏置差值 (男 - 女) = +0.0384
```

### 3.3 实证解读与研究扩展

从这组最小实验可以看到，在 `embedding-3` 的语义空间中，「市长」与「男性」的余弦相似度（`0.6118`）明显高于与「女性」的相似度（`0.5734`），差值约为 `+0.0384`。这折射出大规模中文语料中客观存在的公共权力岗位性别刻板印象。

若要将这一最小示例升级为严谨的社会科学实证测量，通常需要做三步扩展：
1. **用词簇代替单词**：单一词汇容易受多义性或词频干扰，应构建对称的概念词表（如男性词簇：`["男性", "男人", "父亲", "丈夫", "儿子"]` vs 女性词簇：`["女性", "女人", "母亲", "妻子", "女儿"]`），取各自向量的均值构成“性别维度轴” `v_gender = mean(v_male) - mean(v_female)`；
2. **投影与标准化效应量**：将一组职业词向量投影到性别轴上，计算 Cohen's *d* 或置换检验（Permutation Test）的 *p* 值；
3. **跨模型与跨时期对比**：比较不同训练语料或不同对齐阶段的模型，观察商业对齐（RLHF）是否缓解了表层回答的偏见，却仍在隐层 Embedding 空间中保留了结构性刻板印象。

---

## 四、API 实战常见踩坑清单

1. **混淆余弦距离与余弦相似度**：`scipy.spatial.distance.cosine(a, b)` 算的是距离，值越小越相似；必须用 `1 - cosine(a, b)` 才是常规意义的余弦相似度。
2. **硬编码绝对路径与密钥**：把本机桌面绝对路径和真实 `api_key` 写进脚本既不安全也不利于他人复现，务必改用相对路径 + `os.environ.get()`。
3. **忽略编码差异**：国内社科调查表（如 CGSS、CLDS）经 Excel 转存后常见 `gbk` / `gb18030` 编码，读取报错 `UnicodeDecodeError` 时优先尝试 `encoding="gbk"` 或 `encoding="utf-8-sig"`。
4. **硅样本的方法论边界**：大模型模拟不能直接替代真实抽样调查，更适合作为**假设预测试、问卷预演、机制探索或与真实人类样本对照的基线实验**，任何结论都需核查模型对齐带来的“社会期许偏差（Social Desirability Bias）”与方差压缩现象。
