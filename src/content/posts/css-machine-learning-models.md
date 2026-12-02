---
title: "社会科学中的机器学习模型与应用：监督分类、无监督聚类与 SHAP 可解释性实战"
pubDate: 2025-07-24
category: "计算社会科学"
tags: ["机器学习", "Python", "社会科学建模"]
summary: "从线性/非线性决策边界出发，系统梳理 SVM、朴素贝叶斯、MLP、随机森林与五大无监督聚类算法，并以 CGSS 2021 调查数据（8,148 样本）开展多聚类优选、XGBoost 幸福感预测与 SHAP 非线性机制解释。"
cover: "/images/posts/nb-ml-cgss-shap-summary.png"
---

传统社会科学量化研究长期以广义线性模型（OLS、Logistic 回归）为主，擅长检验预设的线性因果假设，但在面对**高维交互特征、复杂非线性阈值效应、未知群体分型**时往往力不从心。机器学习为社会科学带来了全新的实证工具箱——不仅用于预测，更能借助**无监督聚类发现社会分群**，并通过 **SHAP 可解释性框架**从黑箱模型里重新提炼出理论洞见。

这篇实战笔记完整串联了三个由浅入深的模块：
1. **监督学习全景与决策边界直觉**：对比 SVM、朴素贝叶斯、多层感知机（MLP）、决策树与随机森林在 XOR 非线性问题上的表现与 10 折分层交叉验证；
2. **无监督聚类五大范式**：K-Means、K-Medoids、AGNES 层次聚类、DBSCAN 密度聚类与高斯混合模型（GMM）；
3. **CGSS 2021 社会调查全流程实战（*N* = 8,148）**：多算法自动聚类优选 → 随机森林特征重要性剖析 → XGBoost 幸福感回归调优与 SHAP 归因解释。

---

## 一、监督学习：模型直觉、决策边界与交叉验证

在比较算法优劣前，最直观的办法是观察它们在二维平面上如何“画分界线”。

### 1.1 支持向量机（SVM）：从最大间隔到 RBF 核映射

在线性可分数据中，SVM 寻找的是让两类样本之间**分类间隔（Margin）最大化**的超平面，决定这条边界的少数临界点称为**支持向量（Support Vectors）**：

```python
import warnings
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn import svm
from sklearn.datasets import make_blobs
from sklearn.inspection import DecisionBoundaryDisplay

warnings.filterwarnings("ignore")

# 生成 40 个线性可分二维样本点
X_lin, y_lin = make_blobs(n_samples=40, centers=2, random_state=6)

clf = svm.SVC(kernel="linear", C=1000)
clf.fit(X_lin, y_lin)

plt.figure(figsize=(8, 5))
plt.scatter(X_lin[:, 0], X_lin[:, 1], c=y_lin, s=30, cmap=plt.cm.Paired)
ax = plt.gca()

DecisionBoundaryDisplay.from_estimator(
    clf, X_lin, plot_method="contour", colors="k",
    levels=[-1, 0, 1], alpha=0.5, linestyles=["--", "-", "--"], ax=ax,
)
# 用黑色圆圈标出支持向量
ax.scatter(
    clf.support_vectors_[:, 0], clf.support_vectors_[:, 1],
    s=100, linewidth=1, facecolors="none", edgecolors="k",
)
plt.show()
```

![线性可分 SVM 最大间隔决策边界与支持向量示意](/images/posts/nb-ml-svm-linear.png)

然而现实中的社会科学数据（例如异或型交互关系 XOR：高学历低收入 vs 低学历高收入）往往**线性不可分**。此时线性 SVM 会束手无策，而引入 **RBF（径向基）核函数** 将特征隐式映射到高维空间后，模型即可在原平面划出平滑的非线性边界：

```python
np.random.seed(0)
X = np.random.randn(300, 2)
Y = np.logical_xor(X[:, 0] > 0, X[:, 1] > 0)

clf_rbf = svm.SVC(kernel="rbf", gamma=0.7, C=1.0)
clf_rbf.fit(X, Y)

xx, yy = np.meshgrid(np.linspace(-3, 3, 500), np.linspace(-3, 3, 500))
Z = clf_rbf.decision_function(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)

plt.imshow(
    Z, interpolation="nearest",
    extent=(xx.min(), xx.max(), yy.min(), yy.max()),
    aspect="auto", origin="lower", cmap=plt.cm.PuOr_r,
)
plt.contour(xx, yy, Z, levels=[0], linewidths=2, linestyles="dashed")
plt.scatter(X[:, 0], X[:, 1], s=30, c=Y, cmap=plt.cm.Paired, edgecolors="k")
plt.xticks(())
plt.yticks(())
plt.axis([-3, 3, -3, 3])
plt.show()
```

![RBF 核支持向量机在 XOR 非线性数据上的平滑决策边界](/images/posts/nb-ml-svm-rbf.png)

### 1.2 朴素贝叶斯、MLP 与随机森林的横向对比

同样在上面这份 XOR 非线性数据上，我们继续训练**高斯朴素贝叶斯（GaussianNB）**、**多层感知机（MLPClassifier）**与**随机森林（RandomForestClassifier）**，并用 **10 折分层交叉验证（`StratifiedKFold`）** 客观对比四类模型的泛化表现。

与 RBF 核平滑弯曲的边界不同，树模型通过对每个特征做正交阈值切分来逼近非线性区域，因此随机森林在 XOR 象限交界处画出了极其利落的十字网格边界：

![随机森林在 XOR 非线性数据上的轴平行决策边界](/images/posts/nb-ml-rf-boundary.png)

完整的 10 折分层交叉验证与多指标评估代码如下：

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neural_network import MLPClassifier

models = [
    ("SVC (RBF)", svm.SVC(kernel="rbf", gamma=0.7, C=1.0, probability=True)),
    ("GaussianNB", GaussianNB()),
    ("MLP", MLPClassifier(hidden_layer_sizes=(40,), max_iter=8, alpha=1e-4,
                          solver="sgd", learning_rate_init=0.2, random_state=1)),
    ("RandomForest", RandomForestClassifier(n_estimators=10, random_state=0)),
]

cv = StratifiedKFold(n_splits=10, shuffle=True, random_state=42)
scoring = {
    "accuracy": "accuracy",
    "precision": "precision_macro",
    "recall": "recall_macro",
    "f1": "f1_macro",
}

rows = []
for name, model in models:
    res = cross_validate(model, X, Y, cv=cv, scoring=scoring, n_jobs=-1)
    rows.append({
        "Model": name,
        "Accuracy": res["test_accuracy"].mean(),
        "Precision": res["test_precision"].mean(),
        "Recall": res["test_recall"].mean(),
        "F1-Score": res["test_f1"].mean(),
    })

print(pd.DataFrame(rows).to_string(index=False, float_format="%.3f"))
```

10 折交叉验证实测对比：

| 模型 | Accuracy | Precision (Macro) | Recall (Macro) | F1-Score (Macro) | 表现解析 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **RandomForest** | **0.990** | **0.992** | **0.989** | **0.990** | 轴平行切分天然契合象限交互规则，误差最小 |
| **SVC (RBF)** | 0.963 | 0.966 | 0.962 | 0.963 | 核函数平滑拟合非线性边界，稳健性极高 |
| **MLP** | 0.903 | 0.914 | 0.900 | 0.902 | 仅迭代 8 轮即突破线性瓶颈，继续增大 `max_iter` 还能提升 |
| **GaussianNB** | 0.563 | 0.564 | 0.552 | 0.536 | 依赖特征条件独立假设，无法捕捉特征间的交互项 |

> **社科建模启示**：朴素贝叶斯在文本词袋分类中非常快，但在存在强交互作用（如“性别 × 婚姻状态”对劳动参与的影响）的结构化调查数据上，性能会大幅落后于树模型与核方法。

---

## 二、无监督学习：五大聚类范式与适用边界

在没有预先给定标签时，社会学研究常用聚类探索“潜在社会分群”（例如消费阶层类型、生活节奏模式）。不同聚类算法的底层几何假设截然不同：

### 2.1 划分式聚类：K-Means vs K-Medoids

- **K-Means** 通过最小化簇内平方误差和（WCSS / Inertia）迭代更新质心（均值点），速度快但容易被极端高收入等离群点拉偏；
- **K-Medoids（PAM）** 要求簇中心必须是**真实存在的样本点（Medoid）**，对极端异常值更鲁棒，且中心点本身可以直接作为典型个案（Ideal Type）解读。

```python
from sklearn.cluster import KMeans

X_blob, _ = make_blobs(n_samples=300, centers=3, cluster_std=0.80, random_state=42)

kmeans = KMeans(n_clusters=3, n_init="auto", random_state=42)
y_km = kmeans.fit_predict(X_blob)
print(f"K-Means Inertia (WCSS): {kmeans.inertia_:.2f}")  # 362.79
```

### 2.2 凝聚式层次聚类（AGNES）与树状图（Dendrogram）

层次聚类无需预先指定 *K*，而是自底向上不断合并最相近的两个簇，生成一棵完整的**树状图（Dendrogram）**，研究者可以根据纵轴的距离跃升幅度自主决定在何处“横切”分群：

```python
from scipy.cluster.hierarchy import dendrogram, fcluster, linkage

Z = linkage(X_blob, method="complete", metric="euclidean")

plt.figure(figsize=(12, 6))
dendrogram(Z, truncate_mode="lastp", p=15, show_leaf_counts=True, leaf_rotation=45)
max_d = 10
plt.axhline(y=max_d, c="k", linestyle="--", label=f"Cut-off at Distance {max_d}")
plt.title("Hierarchical Clustering Dendrogram (Complete Linkage)")
plt.ylabel("Distance (Linkage Dissimilarity)")
plt.legend()
plt.show()

# 按切割阈值提取最终类别（K=3）
cluster_labels = fcluster(Z, max_d, criterion="distance")
```

![AGNES 层次聚类树状图与距离切割阈值](/images/posts/nb-ml-hierarchical-dendrogram.png)

### 2.3 密度聚类（DBSCAN）与高斯混合模型（GMM）

当数据簇呈现非球形（如双月牙、环状）或混杂离群噪声点时，K-Means 会强行按直线切分而失效。**DBSCAN** 基于邻域半径 `eps` 与最小核心点数 `min_samples` 按密度连通性生长簇群，并自动将低密度孤立点标为噪声 `-1`：

```python
from sklearn.cluster import DBSCAN
from sklearn.datasets import make_moons
from sklearn.mixture import GaussianMixture

X_moon, _ = make_moons(n_samples=200, noise=0.05, random_state=42)
db = DBSCAN(eps=0.2, min_samples=5)
y_db = db.fit_predict(X_moon)
print("DBSCAN 发现簇数:", len(set(y_db)) - (1 if -1 in y_db else 0), "噪声点数:", list(y_db).count(-1))

# 概率模型聚类：GMM 不仅能给硬标签，还能通过 predict_proba() 输出个体归属每个簇的后验概率
gmm = GaussianMixture(n_components=3, covariance_type="diag", random_state=42, n_init=10)
gmm.fit(X_blob)
print("GMM 平均对数似然:", round(gmm.score(X_blob), 2))
```

![DBSCAN 在双月牙非球形数据集上的密度聚类效果](/images/posts/nb-ml-dbscan-moons.png)

五大聚类范式选型速查：

| 算法 | 核心思想 | 是否需预设 *K* | 对离群值敏感度 | 典型社科适用场景 |
| :--- | :--- | :---: | :---: | :--- |
| **K-Means** | 最小化欧氏距离平方和 | 是 | 较敏感 | 大样本连续标准化指标快速分群 |
| **K-Medoids** | 真实样本作为中心点 | 是 | 鲁棒 | 含极端收入/资产偏态样本，需找典型代表个案 |
| **AGNES 层次聚类** | 自底向上合并与树状图切割 | 否（事后切割） | 视 linkage 而定 | 中小样本探索群体嵌套层级结构 |
| **DBSCAN** | 局部密度连通 | 否（设 `eps`） | 极鲁棒（自动识别噪声） | 地理空间热点聚集、异常账号识别 |
| **GMM 高斯混合** | 混合正态分布 + EM 估计 | 是 | 中等 | 需要“软分类”后验概率（类似潜在剖面分析 LPA） |

---

## 三、CGSS 2021 实证全流程：聚类优选 → 随机森林 → XGBoost + SHAP

接下来，我们将上述方法落地到真实社会调查数据 **CGSS 2021**（`./data/cgss2021_1.csv`，共 **8,148 名受访者、21 个特征**，涵盖受教育年限、住房建筑面积、健康状况、媒介与休闲频率、社会公平感、幸福感、主观阶层、外语能力、体制内外、个人收入、配偶收入与人际信任等）。

### 3.1 多算法无监督聚类自动优选（三指标综合打分）

与其凭感觉挑一个聚类算法和簇数，更稳健的做法是对**层次聚类（多距离测度 × 多连接方式）**、**K-Means**、**GMM 高斯混合聚类**在不同 *K* 值下做系统遍历，同时记录三项内部效度指标：
- **轮廓系数（Silhouette Score）**：越接近 1 越好（簇内紧密且簇间分离）；
- **Calinski-Harabasz 得分（CH-score）**：越大越好；
- **Davies-Bouldin 指数（DBI）**：越小越好（标准化后取负号）。

将三项指标各自做 Z-score 标准化后相加，得到综合评分 `n4`，自动选出最优聚类方案：

```python
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import scale

data = pd.read_csv("./data/cgss2021_1.csv", index_col=0, encoding="gbk")
X_mat = data.values

records = []

# 1. 层次聚类网格遍历
for l in ["single", "average", "complete"]:
    for d in ["euclidean", "manhattan", "cosine"]:
        for k in range(2, 6):
            labels = AgglomerativeClustering(n_clusters=k, metric=d, linkage=l).fit_predict(X_mat)
            records.append({
                "method": "层次聚类", "k": k, "metric": d, "linkage": l,
                "silhouette": silhouette_score(X_mat, labels),
                "ch": calinski_harabasz_score(X_mat, labels),
                "dbi": davies_bouldin_score(X_mat, labels),
            })

# 2. K-Means 遍历
for k in range(2, 8):
    labels = KMeans(n_clusters=k, random_state=250, max_iter=3000).fit_predict(X_mat)
    records.append({
        "method": "kmeans", "k": k, "metric": "无", "linkage": "无",
        "silhouette": silhouette_score(X_mat, labels),
        "ch": calinski_harabasz_score(X_mat, labels),
        "dbi": davies_bouldin_score(X_mat, labels),
    })

# 3. GMM 遍历
for k in range(2, 6):
    labels = GaussianMixture(n_components=k, random_state=0).fit_predict(X_mat)
    records.append({
        "method": "高斯聚类", "k": k, "metric": "无", "linkage": "无",
        "silhouette": silhouette_score(X_mat, labels),
        "ch": calinski_harabasz_score(X_mat, labels),
        "dbi": davies_bouldin_score(X_mat, labels),
    })

allmode = pd.DataFrame(records)
allmode["score"] = scale(allmode["silhouette"]) + scale(allmode["ch"]) - scale(allmode["dbi"])
print(allmode.sort_values("score", ascending=False).head(5).to_string(index=False))
```

### 3.2 关键踩坑揭秘：用随机森林特征重要性“照出”未标准化的陷阱！

按上面的原始数值直接聚类，综合得分最高的是 `K-Means (K=7)`，且类别极度不平衡（类别 0 有 5,849 人，类别 3 和 6 各仅 4 人）。为了看清**究竟是哪些变量主导了这个 7 分类结果**，我们用随机森林（`RandomizedSearchCV` + `class_weight="balanced"`，5 折 CV `F1-macro = 0.9513`）去拟合这组聚类标签，并绘制**基尼特征重要性（Gini Importance）**：

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import RandomizedSearchCV
from sklearn.preprocessing import StandardScaler

# 假设 data["type"] 为最优聚类标签
X_cls = data.drop("type", axis=1)
y_cls = data["type"]
X_tr, X_te, y_tr, y_te = train_test_split(X_cls, y_cls, test_size=0.2, random_state=42, stratify=y_cls)

param_dist = {
    "n_estimators": [100, 200, 300],
    "max_depth": [5, 10, 15, None],
    "min_samples_split": [2, 5, 10],
    "min_samples_leaf": [1, 2, 4],
    "max_features": ["sqrt", "log2", None],
    "class_weight": [None, "balanced"],
}

rf_search = RandomizedSearchCV(
    RandomForestClassifier(random_state=42, n_jobs=-1),
    param_distributions=param_dist, n_iter=30, cv=5,
    scoring="f1_macro", random_state=42, n_jobs=-1,
)
rf_search.fit(X_tr, y_tr)
best_rf = rf_search.best_estimator_
```

![CGSS 2021 聚类标签的随机森林基尼特征重要性柱状图](/images/posts/nb-ml-cgss-rf-gini.png)

结果令人警醒：**仅「个人收入」（0.7650）和「配偶收入」（0.1893）两个特征就解释了超过 95.4% 的聚类划分权重**，其余态度与生活方式变量几乎全被淹没！

原因一针见血：**因为直接把未标准化的 `dist_matrix.values` 喂给了基于欧氏距离的聚类算法！** 个人收入动辄几十万元（量级 10⁵），而幸福感、学历、读书频率只有 1～10 分（量级 10⁰），在欧氏距离公式里，收入的平方差彻底碾压了其他 19 个变量。这正是社会科学做多维度聚类时的头号铁律：**只要特征量纲不同，聚类前务必执行 `StandardScaler` 标准化（收入等右偏变量还应先做 `log1p` 对数变换）**！

---

### 3.3 XGBoost 幸福感预测与超参数调优

接下来，我们转向监督回归任务：用其余 20 个社会人口学、生活习惯与社会态度变量预测受访者的**主观幸福感（`幸福感`）**。先清洗数值列并划分 8:2 训练测试集（6,518 训练 / 1,630 测试），再通过 `RandomizedSearchCV` 对 `XGBRegressor` 进行 5 折交叉验证调优：

```python
import xgboost as xgb
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

df_reg = pd.read_csv("./data/cgss2021_1.csv", index_col=0, encoding="gbk")
for col in df_reg.columns:
    df_reg[col] = pd.to_numeric(df_reg[col].astype(str).str.strip("[]'\""), errors="coerce")

X_reg = df_reg.drop("幸福感", axis=1)
feature_names = X_reg.columns.tolist()
X_reg = X_reg.fillna(X_reg.mean()).to_numpy(dtype=np.float64)
y_reg = df_reg["幸福感"].to_numpy(dtype=np.float64)

mask = ~np.isnan(y_reg)
X_reg, y_reg = X_reg[mask], y_reg[mask]

X_train, X_test, y_train, y_test = train_test_split(X_reg, y_reg, test_size=0.2, random_state=42)

# 基线模型
base_xgb = xgb.XGBRegressor(n_estimators=100, max_depth=6, learning_rate=0.1, random_state=42, n_jobs=-1)
base_xgb.fit(X_train, y_train)
pred_base = base_xgb.predict(X_test)

# 5 折随机搜索超参数调优
param_distributions = {
    "n_estimators": [100, 200, 300, 500],
    "max_depth": [3, 5, 6, 8, 10],
    "learning_rate": [0.01, 0.05, 0.1, 0.15],
    "subsample": [0.6, 0.8, 1.0],
    "colsample_bytree": [0.6, 0.8, 1.0],
    "reg_alpha": [0, 0.1, 0.5, 1],
    "reg_lambda": [1, 1.5, 2, 3],
    "min_child_weight": [1, 3, 5],
}

xgb_search = RandomizedSearchCV(
    estimator=xgb.XGBRegressor(random_state=42, n_jobs=-1),
    param_distributions=param_distributions,
    n_iter=30, cv=5, scoring="neg_mean_squared_error",
    random_state=42, n_jobs=-1,
)
xgb_search.fit(X_train, y_train)
best_xgb = xgb_search.best_estimator_
pred_best = best_xgb.predict(X_test)

print(f"基线 XGBoost -> R2: {r2_score(y_test, pred_base):.4f}, RMSE: {np.sqrt(mean_squared_error(y_test, pred_base)):.4f}")
print(f"调优 XGBoost -> R2: {r2_score(y_test, pred_best):.4f}, RMSE: {np.sqrt(mean_squared_error(y_test, pred_best)):.4f}")
```

调优前后性能对比（最优组合：`max_depth=3, learning_rate=0.01, n_estimators=500, subsample=0.6, colsample_bytree=0.6, reg_alpha=1, reg_lambda=3`）：

| 模型版本 | 测试集 *R*² | 测试集 RMSE | 测试集 MAE | 关键观察 |
| :--- | :---: | :---: | :---: | :--- |
| 默认基线 XGBoost | 0.2009 | 1.7649 | 1.5093 | 树深过大（`max_depth=6`）在噪声较高的社科问卷中易过拟合 |
| 调优后 XGBoost | **0.2289 (+13.9%)** | **1.7338 (-1.8%)** | **1.5030** | 浅树 + 低学习率 + 强 L1/L2 正则化 + 行列采样显著提升泛化能力 |

### 3.4 打开黑箱：SHAP 全局归因与非线性效应机制

传统的树模型特征重要性只能告诉你“谁重要”，却无法回答“是正向还是负向影响？是否存在边际递减或倒 U 型拐点？”。借助源于合作博弈论的 **SHAP（SHapley Additive exPlanations）**，我们可以把每个样本的预测值精确拆解为基准值与各特征的边际贡献之和：

```python
import seaborn as sns
import shap

plt.rcParams["font.sans-serif"] = ["SimHei"]
plt.rcParams["axes.unicode_minus"] = False

X_sample_df = pd.DataFrame(X_test, columns=feature_names)
explainer = shap.KernelExplainer(best_xgb.predict, shap.sample(X_train, 100))
shap_values = explainer(X_sample_df)

# 1. 全局摘要蜂群图
plt.figure(figsize=(10, 8))
shap.summary_plot(shap_values, X_sample_df, show=False)
plt.title("SHAP Summary Plot")
plt.tight_layout()
plt.show()

# 2. 单特征非线性依赖曲线（叠加 LOWESS 平滑）
def plot_shap_dependence(col_idx: int):
    fig, ax = plt.subplots(figsize=(8, 6))
    fv = X_test[:, col_idx]
    sv = shap_values.values[:, col_idx]
    ax.scatter(fv, sv, alpha=0.3, s=10, color="gray", edgecolors="none")
    sns.regplot(x=fv, y=sv, scatter=False, lowess=True, color="black", line_kws={"linewidth": 2}, ax=ax)
    ax.set_xlabel(feature_names[col_idx], fontsize=12)
    ax.set_ylabel("沙普利值", fontsize=12)
    ax.axhline(y=0, color="red", linestyle="--", alpha=0.3)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()
```

#### 全局视角：什么最能预测中国居民的幸福感？

![XGBoost 预测居民幸福感的 SHAP Summary Plot 全局摘要蜂群图](/images/posts/nb-ml-cgss-shap-summary.png)

SHAP 摘要图揭示了非常有意思的社会学排序：排名前三的预测因子并非绝对经济收入，而是**人际信任**（绝对主导，XGBoost 内置权重高达 `0.5899`）、**社会公平感**（`0.0311`）与**健康状况**（`0.0286`），其后依次是**主观社会经济地位**与**主观阶层**；个人收入和配偶收入的边际解释力反而排在中后段。这与社会学关于“社会资本与相对剥夺感比绝对收入更强烈作用于主观福祉（Easterlin Paradox）”的经典命题高度呼应。

#### 局部机制：非线性阈值与倒 U 型拐点

进一步观察单特征的 SHAP 散点 + LOWESS 平滑曲线，传统线性回归极易忽略的**非线性结构**跃然纸上：

![人际信任对主观幸福感的 SHAP 阈值跃升效应](/images/posts/nb-ml-shap-trust.png)

- **人际信任呈“台阶式阈值效应”**：从完全不信任（`0`）跨越到基本信任（`1`），对幸福感的 SHAP 正向贡献发生剧烈跃升（从约 `-0.48` 骤增至 `+1.28`），此后信任度继续升高（`1 → 4`）仍呈正向递增但斜率显著放缓——“有没有基本社会信任”是最关键的分水岭。

![住房建筑面积对主观幸福感的 SHAP 倒 U 型非线性效应](/images/posts/nb-ml-shap-housing.png)

- **住房建筑面积呈“先升后降的非线性关系”**：在常规居住区间（约 100–300 m²），居住空间改善持续带来正向幸福感贡献；而超过一定阈值后的极端大面积样本（往往伴随农村自建大宅、空巢或高额负债压力等异质群体特征）则出现明显的反向拉低。这类非单调关系在普通 OLS 线性回归里会被正负抵消成“不显著”，却被树模型 + SHAP 敏锐地捕捉了出来。

---

## 四、社会科学机器学习实战避坑清单

1. **防数据泄漏（Data Leakage）**：`StandardScaler` 和缺失值均值填充只能在 `X_train` 上 `fit`，再 `transform` 到 `X_test`，切忌先在全量数据标准化再切分。
2. **聚类前必须对齐量纲**：如上文 CGSS 案例所示，未标准化时万元级的收入变量会以 95%+ 的权重彻底支配聚类结果，导致生活态度与社会资本变量形同虚设。
3. **树模型在社科问卷上的调优方向**：社会调查数据的信噪比通常低于工业传感器数据，因此 XGBoost/LightGBM 调优往往偏向**更浅的树（`max_depth=3~4`）、更小的学习率（`0.01~0.05`）和更强的行列子采样与正则化**。
4. **SHAP 解释的是“预测归因”而非“因果效应”**：SHAP 值严格忠实于拟合好的预测模型，受共线性与混杂变量影响（例如上文超高建筑面积背后的城乡混杂）。在社会科学论文中，最漂亮的写法是用**机器学习 + SHAP 发现强预测因子与非线性拐点假设**，再结合**因果推断或理论机制检验**完成闭环论证。
