---
title: "文本分析及其在社会科学中的应用：从计算扎根理论到词嵌入聚类"
pubDate: 2025-05-18
category: "计算社会科学"
tags: ["文本分析", "NLP", "Python", "计算社会科学"]
summary: "以 Python 实战拆解社会科学文本分析的两大核心范式：一是以词频差异、LDA 主题模型与 WordNet 语义深度复现计算扎根理论三步法；二是从 jieba 分词、TF-IDF、Word2Vec 到 PCA+KMeans 降维聚类的中文社媒文本表示流水线。"
cover: "/images/posts/nb-text-pca-kmeans-doc.png"
---

在社会科学研究中，访谈纪要、历史档案、政策公文与社交媒体发言构成了海量的非结构化文本资料。传统质性编码细腻深刻但难以扩展到数万篇语料，而纯自动化的词袋统计又容易脱离语境流于表面。如何让“计算”与“理论阐释”协同工作，正是计算社会科学文本分析的核心命题。

这篇实战笔记围绕两条主线展开，覆盖完整的 Python 代码实现与方法论反思：
1. **基于主题模型与语义层级的计算扎根理论（Computational Grounded Theory）**：参照 Laura Nelson (2020) 的经典框架，走完“模式检测 → 计算引导的深度阅读 → 模式确认”三步闭环；
2. **中文社交媒体文本表示与词嵌入聚类**：从 `jieba` 分词、词袋与 TF-IDF，到 `Word2Vec` 词向量训练，再到 `PCA + KMeans` 降维聚类与可视化诊断。

---

## 一、环境准备与核心依赖

```python
import re
import warnings
from collections import Counter

import matplotlib.pyplot as plt
import nltk
import numpy as np
import pandas as pd
from nltk.corpus import stopwords, wordnet as wn
from scipy import stats
from sklearn.cluster import KMeans
from sklearn.decomposition import LatentDirichletAllocation, PCA
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings("ignore")

# 首次运行如缺少语料库，可按需下载：
# nltk.download("punkt")
# nltk.download("stopwords")
# nltk.download("wordnet")
```

---

## 二、范式一：计算扎根理论（Computational Grounded Theory）

社会学家 Laura Nelson 在 *Sociological Methods & Research* 提出的计算扎根理论，将自动化文本挖掘与质性深度阅读拆解为三个递进步骤：
1. **模式检测（Pattern Detection）**：通过区分性词汇与无监督主题模型，从宏观上发现语料中的潜在话语结构；
2. **模式提炼（Pattern Refinement / Deep Reading）**：按主题权重抽取最具代表性的原始文档，回到上下文做质性精读；
3. **模式确认（Pattern Confirmation）**：构造客观可复现的量化指标，对前两步归纳出的理论假设做统计显著性检验。

### 2.1 构造对比语料与文本清洗

沿用经典研究案例——对比美国芝加哥（Hull House、CWLU）与纽约（Heterodoxy、Redstockings）两座城市女权组织的历史文献：芝加哥组织倾向于社区诊所、公共浴室、学校等**具体务实服务**，而纽约组织更聚焦父权结构、历史与意识提升等**抽象理论探讨**。

```python
texts = [
    # 芝加哥（第一波）：具体服务、机构名称
    "Hull House maintained three shower baths in the basement for neighborhood use. "
    "The public bath house was attached to the Board of Health. "
    "The playground has been incorporated in a city playground. "
    "Classes in wood work are carried on in vacation school maintained in the Dante Public School.",

    # 芝加哥（第二波）：具体服务、医疗项目
    "The Chicago Women's Liberation Union offers pregnancy testing at cost. "
    "We plan to expand services to include VD testing, pap smears, and medical referrals. "
    "We hope to organize a political action project to win better services from medical professionals.",

    # 纽约（第一波）：抽象、理论
    "The power of history is all about understanding the theoretical foundations of feminism. "
    "We must analyze the social structures that oppress women through abstract consciousness raising. "
    "The movement theory requires understanding the liberation of women through radical feminist ideology.",

    # 纽约（第二波）：抽象、意识提升
    "History and theory are essential to our movement. "
    "We discuss the oppression of women through patriarchal structures and consciousness raising groups. "
    "The feminist revolution requires understanding male supremacy and radical political theory.",
]

# 构建教学演示语料（每类 25 篇，共 100 篇文档）
n_samples = 25
data = []
for i, text in enumerate(texts):
    for _ in range(n_samples):
        data.append({
            "text": text,
            "organization": ["Hull_House", "CWLU", "Heterodoxy", "Redstockings"][i],
            "city": ["Chicago", "Chicago", "NYC", "NYC"][i],
            "wave": ["First", "Second", "First", "Second"][i],
        })

df = pd.DataFrame(data)
stop_words = set(stopwords.words("english"))


def clean_en_text(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^\w\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def tokenize_en(text: str) -> list[str]:
    return [w for w in text.split() if w not in stop_words and len(w) > 2]


df["processed_text"] = df["text"].apply(clean_en_text)
df["tokens"] = df["processed_text"].apply(tokenize_en)
print(f"语料规模：{len(df)} 篇，平均有效词元数：{df['tokens'].apply(len).mean():.2f}")
```

### 2.2 模式检测 A：区分性词汇（Difference of Proportions）

比较两组文本最直观的方法是计算每个词在两类语料中的相对词频之差 *p*₁ − *p*₂（实际研究中也可进一步使用 Monroe et al. 的 Fightin' Words 对数几率比加先验平滑）：

```python
def get_word_freq(tokens_series):
    all_words = [word for tokens in tokens_series for word in tokens]
    total = len(all_words)
    freq = Counter(all_words)
    return {word: count / total for word, count in freq.items()}, total


freq_chi, total_chi = get_word_freq(df[df["city"] == "Chicago"]["tokens"])
freq_nyc, total_nyc = get_word_freq(df[df["city"] == "NYC"]["tokens"])

diff_scores = []
for word in set(freq_chi) | set(freq_nyc):
    p1 = freq_chi.get(word, 0.0)
    p2 = freq_nyc.get(word, 0.0)
    if p1 * total_chi > 5 or p2 * total_nyc > 5:
        diff_scores.append((word, p1 - p2, p1, p2))

diff_scores.sort(key=lambda x: x[1], reverse=True)

print("=== Chicago 区分性词汇 Top 8 ===")
for w, diff, p1, p2 in diff_scores[:8]:
    print(f"{w:15s} diff={diff:+.4f} ({p1:.4f} vs {p2:.4f})")

print("\n=== NYC 区分性词汇 Top 8 ===")
for w, diff, p1, p2 in diff_scores[-8:]:
    print(f"{w:15s} diff={diff:+.4f} ({p1:.4f} vs {p2:.4f})")
```

输出清晰地呈现了话语分化：
- **Chicago Top 词**：`school`、`services`、`public`、`testing`、`house`、`playground`、`medical`（全部指向具体物理场所与公共服务）；
- **NYC Top 词**：`theory`、`understanding`、`consciousness`、`structures`、`radical`、`feminist`、`movement`（高度集中在抽象概念与社会结构批判）。

### 2.3 模式检测 B：LDA 无监督主题建模

使用 `CountVectorizer` 构造包含 1-gram 与 2-gram 的文档-词矩阵，再拟合隐含狄利克雷分布（LDA）模型，提取每个主题的高权重关键词并格式化展示概率分布：

```python
n_topics = 10

vectorizer = CountVectorizer(
    max_features=1000,
    stop_words="english",
    ngram_range=(1, 2),
    min_df=2,
)
doc_term_matrix = vectorizer.fit_transform(df["processed_text"])
feature_names = vectorizer.get_feature_names_out()

lda = LatentDirichletAllocation(
    n_components=n_topics,
    random_state=42,
    max_iter=20,
    learning_method="online",
)
doc_topic_dist = lda.fit_transform(doc_term_matrix)

for i in range(n_topics):
    df[f"topic_{i}"] = doc_topic_dist[:, i]

# 归一化输出各主题 Top 10 关键词及权重
for idx, topic in enumerate(lda.components_):
    top_idx = topic.argsort()[-10:][::-1]
    top_words = [feature_names[i] for i in top_idx]
    weights = topic[top_idx] / topic[top_idx].sum()
    formatted = " + ".join(f"{w:.3f}*{word}" for w, word in zip(weights, top_words))
    print(f"主题 {idx:2d}: {formatted}")
```

在中文社会学研究中，LDA 输出的“权重 × 词项”经过研究者的质性命名后，常直接作为概念维度呈现。例如在人机情感互动语料中，三个典型主题可被归纳为：
- **情感平等性**：`0.006*平等 + 0.006*人工智能 + 0.005*完美 + 0.005*机器人 + 0.005*创作 + 0.004*虚拟人`
- **情感积极性**：`0.006*有趣 + 0.005*搞笑 + 0.004*反应 + 0.004*乐子 + 0.004*陪伴 + 0.003*快乐`
- **情感支持性**：`0.025*程序 + 0.017*机器人 + 0.011*对话 + 0.007*话题 + 0.004*沉浸 + 0.004*安慰`

### 2.4 计算引导的深度阅读（Deep Reading）

主题词表只是路标，绝不能只看关键词就草率下结论。借助 `df.nlargest(n_docs, f"topic_{topic_id}")` 抽取出在某个主题上概率最高的代表性原文，回到语境中核实模型归类是否与研究者的理论理解一致：

```python
topic_id = 3  # 例如查看医疗服务相关主题
topic_col = f"topic_{topic_id}"
representative_docs = df.nlargest(3, topic_col)

for idx, row in representative_docs.iterrows():
    excerpt = row["text"][:220] + ("..." if len(row["text"]) > 220 else "")
    print(f"\n--- 文档 {idx} (主题权重: {row[topic_col]:.3f}) [{row['organization']}, {row['city']}] ---")
    print(excerpt)
```

### 2.5 模式确认：基于 WordNet 超义词路径的语义具体性检验

前面通过探索发现“芝加哥更具体、纽约更抽象”，如何用可复现的客观指标做统计验证？我们可以利用 **WordNet 语义层级树（Hypernym Tree）**：一个名词到最抽象根节点 `entity` 的路径越长，说明其语义越具体。

例如对比 `chair` 与 `theory` 的层级路径：
- `chair`（路径长度 **10**）：`entity → physical_entity → object → whole → artifact → instrumentality → furnishing → furniture → seat → chair`
- `theory`（路径长度 **9**）：`entity → abstraction → psychological_feature → cognition → process → higher_cognitive_process → thinking → explanation → theory`
- `freedom`（路径长度 **5**）：更靠近抽象根节点。

基于此，我们构建文档级语义深度指标并执行独立样本 *t* 检验与效应量（Cohen's *d*）计算：

```python
def get_word_depth(word: str):
    """查询 WordNet 获取名词的平均超义词路径深度（越大越具体）"""
    synsets = wn.synsets(word, pos=wn.NOUN)
    if not synsets:
        return None
    paths = synsets[0].hypernym_paths()
    if not paths:
        return None
    return float(np.mean([len(p) for p in paths]))


def doc_concreteness_wordnet(tokens: list[str]) -> float:
    depths = [d for w in tokens if (d := get_word_depth(w)) is not None]
    return float(np.mean(depths)) if depths else 0.0


def concreteness_ratio(tokens_series, concrete_th=8, abstract_th=5):
    """按阈值统计具体词（深度>=8）与抽象词（深度<=5）的相对比例"""
    c_cnt, a_cnt = 0, 0
    for tokens in tokens_series:
        for w in tokens:
            synsets = wn.synsets(w, pos=wn.NOUN)
            if synsets and (paths := synsets[0].hypernym_paths()):
                depth = len(paths[0])
                if depth >= concrete_th:
                    c_cnt += 1
                elif depth <= abstract_th:
                    a_cnt += 1
    total = c_cnt + a_cnt
    return (c_cnt / total, a_cnt / total) if total else (0.0, 0.0)


df["concreteness_score"] = df["tokens"].apply(doc_concreteness_wordnet)

chicago_scores = df[df["city"] == "Chicago"]["concreteness_score"]
nyc_scores = df[df["city"] == "NYC"]["concreteness_score"]

t_stat, p_val = stats.ttest_ind(chicago_scores, nyc_scores)
pooled_std = np.sqrt(
    ((len(chicago_scores) - 1) * chicago_scores.var() + (len(nyc_scores) - 1) * nyc_scores.var())
    / (len(chicago_scores) + len(nyc_scores) - 2)
)
cohens_d = (chicago_scores.mean() - nyc_scores.mean()) / pooled_std

print(f"Chicago 平均语义深度: {chicago_scores.mean():.4f} (SD={chicago_scores.std():.4f})")
print(f"NYC     平均语义深度: {nyc_scores.mean():.4f} (SD={nyc_scores.std():.4f})")
print(f"t = {t_stat:.4f}, p = {p_val:.4f}, Cohen's d = {cohens_d:.4f}")
```

实测结果汇总：

| 对比维度 | Chicago（芝加哥） | NYC（纽约） | 差异与统计检验 |
| :--- | :---: | :---: | :--- |
| 具体词占比（深度 ≥ 8） | 90.62% | 73.08% | +17.54 个百分点 |
| 抽象词占比（深度 ≤ 5） | 9.38% | 26.92% | -17.54 个百分点 |
| 文档平均语义深度 | 7.9565 (SD=0.1244) | 7.2819 (SD=0.1080) | 差值 +0.6746 层，*t* = 28.95, *p* < 0.0001，*d* = 5.79 |

> **方法论提示**：教学演示中为了跑通统计检验，将 4 段代表性历史文本各自重复采样构建了 100 篇模拟语料，因此 *t* 值与 Cohen's *d* 偏大；在真实档案研究中，每篇文档独立采样后，同样适用这套“描述统计 + *t* 检验 + 效应量”的确认流程。

---

## 三、范式二：中文社媒文本表示与词嵌入聚类

当语料切换到中文社交媒体（如抖音短视频文案 `./data/douyin.csv`）时，流程会多出**中文正则噪声清洗**与**分词**两道关键工序，随后可以沿着 `词袋 (BoW) → TF-IDF → Word2Vec → 降维聚类` 逐步提升语义表示能力。

### 3.1 中文文本清洗、`jieba` 分词与停用词过滤

```python
import jieba
from gensim import corpora
from gensim.models import TfidfModel, word2vec

douyin = pd.read_csv("./data/douyin.csv", encoding="utf-8", index_col=0)


def clean_zh_text(text: str) -> str:
    text = str(text).replace("\n", " ")
    text = re.sub(r"-", " ", text)
    text = re.sub(r"\s+", "", text)
    text = re.sub(r"\d+/\d+/\d+", "", text)               # 剔除日期
    text = re.sub(r"[0-2]?[0-9]:[0-6][0-9]", "", text)    # 剔除时间
    text = re.sub(r"[\w]+@[\.\w]+", "", text)             # 剔除邮箱
    text = re.sub(r"https?://\S+|www\.\S+", "", text)     # 剔除网址
    pure_text = "".join(ch for ch in text if ch.isalpha() or ch == " ")
    return " ".join(w for w in pure_text.split() if len(w) > 1)


docs = douyin["script"].apply(clean_zh_text)
zh_stopwords = set(stopwords.words("chinese"))

texts = []
for doc in docs:
    tokens = [w for w in jieba.lcut(doc) if w not in zh_stopwords]
    texts.append(tokens)

print("清洗后示例：", docs.iloc[0])
print("分词后示例：", texts[0])
# 示例输出：['中国', '点赞', '医务', '工作者', '点赞', '抗疫', '抖音', '小', '助手', '穿越时空', '只', '想见']
```

### 3.2 词袋化（BoW）与 TF-IDF 加权

利用 `gensim.corpora.Dictionary` 建立词典，将每条文档转换为 `(word_id, freq)` 稀疏向量，再用 TF-IDF 压制在全语料中泛滥的高频背景词（例如抗疫合集里的“抗疫”一词 IDF 极低，权值仅 `0.1486`），突出真正区分内容的关键词（如“点赞” `10.065`、“穿越时空” `11.975`）：

```python
dictionary = corpora.Dictionary(texts)
corpus = [dictionary.doc2bow(text) for text in texts]

# 注意：doc2bow 会合并同一文档中的重复词，因此 len(corpus[0]) <= len(texts[0])
print("词元数 vs 去重词数：", len(texts[0]), len(corpus[0]))

tfidf_model = TfidfModel(corpus, normalize=False)
corpus_tfidf = list(tfidf_model[corpus])

print("第一条文档 BoW：", corpus[0])
print("第一条文档 TF-IDF：", corpus_tfidf[0])
```

### 3.3 Word2Vec 分布式词向量与余弦相似度

相比稀疏的词袋表示，**Word2Vec** 根据“上下文分布假说”（在相似语境中出现的词含义相近）将每个词映射为固定维度的稠密向量：

```python
# 在分词后的抖音语料上训练 100 维词向量（去重词表共 10,683 词）
w2v_model = word2vec.Word2Vec(
    sentences=texts,
    vector_size=100,
    window=5,
    min_count=1,
    seed=1995,
)


def cosine_sim(v1: np.ndarray, v2: np.ndarray) -> float:
    return float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2)))


v_happy = w2v_model.wv["开心"]
v_sad = w2v_model.wv["伤心"]
v_cheer = w2v_model.wv["加油"]

print("cos(开心, 伤心) =", round(cosine_sim(v_happy, v_sad), 4))    # 0.1700
print("cos(开心, 加油) =", round(cosine_sim(v_happy, v_cheer), 4))  # 0.9964
```

在这个以正能量与抗疫为主题的抖音语料中，「开心」与「加油」的上下文高度重合（余弦相似度高达 `0.9964`），而与「伤心」的语义距离明显拉开（`0.1700`）。

### 3.4 高维文本嵌入的 PCA 降维与 K-Means 聚类可视化

拿到高维文档嵌入特征（例如 4094 维预训练大模型文档向量 `./data/test2.csv`）后，标准做法是先执行 **Z-score 标准化（`StandardScaler`）**，再用 **主成分分析（`PCA`）** 压缩至二维平面，最后使用 **K-Means** 划分簇群并绘图检视语义聚类结构：

```python
doc_embed = pd.read_csv("./data/test2.csv", encoding="utf-8", index_col=0).iloc[:, :4094]

X_scaled = StandardScaler().fit_transform(doc_embed)

pca = PCA(n_components=2)
X_pca = pca.fit_transform(X_scaled)
pca_df = pd.DataFrame(X_pca, columns=["PC1", "PC2"])

kmeans = KMeans(n_clusters=3, random_state=42)
pca_df["group"] = kmeans.fit_predict(pca_df[["PC1", "PC2"]])

color_map = {0: "#D3D3D3", 1: "#696969", 2: "#000000"}
colors = [color_map[g] for g in pca_df["group"]]

plt.figure(figsize=(5, 4))
plt.scatter(pca_df["PC1"], pca_df["PC2"], c=colors, s=50, alpha=0.5)
plt.xlim(-80, 80)
plt.ylim(-80, 80)
plt.axhline(0, color="gray", linewidth=2, linestyle="--")
plt.axvline(0, color="gray", linewidth=2, linestyle="--")
plt.gca().set_facecolor("white")
plt.box(False)
plt.tight_layout()
plt.show()
```

![高维文档嵌入经 PCA 降维与 KMeans 三聚类后的二维分布图](/images/posts/nb-text-pca-kmeans-doc.png)

从上图可以看到，高维文档向量在 `PC1-PC2` 平面上清晰分化为左侧、右上方和右下方三个空间簇群，说明文档集合内部存在显著的话语或主题结构分化。

### 3.5 踩坑诊断：为什么自训练 Word2Vec 直接 PCA 会“压成一条直线”？

对比之下，如果我们直接把前面在小语料上自训练的 Word2Vec 词向量（未去重且未做标准化/L2 归一化）送入 `PCA(n_components=2)` 和 `KMeans(n_clusters=2)`：

```python
words = [w for sent in texts for w in sent]
vlist = [w2v_model.wv[w] for w in words]

V_pca = PCA(n_components=2).fit_transform(vlist)
w2v_pca_df = pd.DataFrame(V_pca, columns=["PC1", "PC2"])
w2v_pca_df["group"] = KMeans(n_clusters=2, random_state=42).fit_predict(w2v_pca_df)
```

![自训练 Word2Vec 词向量直接 PCA 降维后的方差坍缩现象](/images/posts/nb-text-pca-kmeans-w2v.png)

你会发现散点几乎全部挤在水平轴（`PC2 ≈ 0`）附近，查看累计方差贡献率 `np.cumsum(pca.explained_variance_ratio_)` 竟高达 `[0.9980, 0.9988]`——**第一主成分独占了 99.8% 的方差**！

这个反面案例在社科文本可视化里非常典型，背后有三个原因：
1. **未对词表去重**：把包含重复出现 47,210 次的词元全塞进 PCA，极少数高频词主导了协方差矩阵的主方向；
2. **未做单位向量归一化（L2 Normalize）**：Word2Vec 词向量的模长受词频影响很大，直接做欧氏距离的 PCA 会退化成按“词频大小”排序，而非语义方向；
3. **线性降维的局限**：高维语义流形往往是非线性的，可视化词向量空间时，先对去重词表做 L2 归一化，再配合 **UMAP** 或 **t-SNE**（以余弦距离为度量），通常能呈现出远比线性 PCA 清晰的语义星团。

---

## 四、社科文本分析实战总结

| 分析目标 | 推荐工具链 | 关键注意事项 |
| :--- | :--- | :--- |
| 两组文本话语差异对比 | 词频差 / Fightin' Words + WordNet / 词典 | 结合代表性原文回读，防止高频停用词或模板词干扰 |
| 大规模开放语料探索 | LDA / STM / BERTopic | 主题数 *K* 需结合语义连贯度（Coherence）与人工精读共同确定 |
| 中文社媒清洗与向量化 | 正则 + `jieba`（加自定义词典）+ TF-IDF | 平台模板话术（如“抖音小助手”“一键三连”）需加入自定义停用词表 |
| 语义空间聚类与可视化 | 预训练文档嵌入 + 归一化 + PCA/UMAP + KMeans | 聚类前确认是否去重与标准化；避免仅凭散点图做过度因果推论 |
