export interface TimelineItem {
  period: string;
  org: string;
  role: string;
  summary: string;
  highlights: string[];
}

export interface GameGenre {
  genre: string;
  hoursTag: string;
  titles: string[];
  focus: string;
}

export const SITE = {
  brand: 'Daseinzc',
  owner: '甄城',
  handle: 'daseinzc-509',
  url: 'https://daseinzc-509.github.io',
  title: 'Daseinzc · 甄城 — 计算社会科学 · AI 协作工具 · 博客',
  description:
    '华中科技大学社会学本科生（已推免）。关注计算社会科学、AI 输出核验与人机协作工具开发、项目统筹与多品类游戏体验评测。',
  email: 'zhencheng0509@163.com',
  github: 'https://github.com/daseinzc-509',
  sraRepo: 'https://github.com/daseinzc-509/social-science-research-ide',
  location: '武汉 / 上海',
  avatar: '/images/avatar.webp',
  avatarFallback: '/images/avatar.jpg',
};

export const HERO = {
  badge: '开放 2026–2027 实习交流 · 上海可长期到岗',
  headlineTop: '用社会学的结构化视角，',
  headlineAccent: '做可核验的 AI 工具与产品。',
  intro:
    '我是甄城（Daseinzc），华中科技大学社会学 2027 届本科生（已获推免资格）。我在计算社会科学、桌面端 AI 协作工具开发、多方项目推进与多品类游戏评测之间反复横跳——这里记录我的开源作品、量化研究与学习笔记。',
  metrics: [
    { value: '6 / 58', label: '专业成绩排名 · Python 100 / 计算社科 98' },
    { value: 'v0.3.0', label: '开源桌面端 SRA 持续迭代（60+ Commits）' },
    { value: '46 院系', label: '校团委中心主任跨单位统筹经验' },
    { value: '132 款', label: 'Steam 游戏库与跨品类深度体验' },
  ],
};

export const SKILLS = [
  {
    group: '计算社会科学 & 数据分析',
    description: '将模糊的社会与行为现象转化为可复核的指标体系与统计检验。',
    items: [
      'Python 数据清洗与建模',
      'SentenceTransformer',
      'BERTopic 主题建模',
      '多项 Logit / 多层模型',
      'Stata 统计分析',
      '半结构访谈与田野调查',
    ],
  },
  {
    group: 'AI 协作与软件迭代',
    description: '以产品维护者视角拆解需求、设计 AI 输出核验红线并把关真机验收。',
    items: [
      'Codex / Claude Code',
      'Antigravity (Gemini)',
      '火山方舟等国产大模型对比',
      'FastAPI / SQLite WAL & FTS5',
      'Avalonia (.NET 8) 桌面端',
      'GitHub Actions 双端 CI/CD',
    ],
  },
  {
    group: '项目统筹 & 跨方协作',
    description: '把高频、多主体、易错漏的周期性事务做成清晰清单与自动化工具。',
    items: [
      '46 学院进度追踪与节点管理',
      '标准化模板与交接文档沉淀',
      '20+ 人团队分工与内建',
      '流程工具化提效（HSGUI）',
      '需求拆解与版本验收',
      '跨部门活动与评审排期',
    ],
  },
];

export const GAME_RADAR: GameGenre[] = [
  {
    genre: '开放世界与探索',
    hoursTag: '深度探索 · 132h+ 单作',
    titles: ['《艾尔登法环》132.1h', '《上古卷轴 5》', '《荒野大镖客 2》', '《塞尔达传说》'],
    focus: '拆解地标视线牵引、箱庭与大世界节奏切换、受苦后的正反馈延迟，以及拟真动作与操作摩擦之间的体验权衡。',
  },
  {
    genre: '二次元策略养成',
    hoursTag: '长线运营 · 475h+ 观察',
    titles: ['《明日方舟：终末地》475h', '《明日方舟》', '《重返未来：1999》', '《原神》'],
    focus: '关注开荒期之后的日常摩擦与养成回报率，拆解抽卡期望、体力资源循环、工业化基建收益递减与策略解空间。',
  },
  {
    genre: '沙盒建造与生存',
    hoursTag: '系统循环 · 152h+ 体验',
    titles: ['《幻兽帕鲁》152.6h'],
    focus: '聚焦从手工采集向自动化产线跃迁的爽感曲线、捕捉与建造的复合驱动，以及中后期资源溢出后的目标衰减拐点。',
  },
  {
    genre: 'FPS 竞技与战术',
    hoursTag: '手感与博弈 · 146h+ 对局',
    titles: ['《战地 2042》146.6h', '《三角洲行动》'],
    focus: '评估 TTK 与枪械后坐力反馈、命中声画提示（Game Feel）、地图交火动线，以及大战场协同与搜打撤的信息博弈。',
  },
  {
    genre: '休闲益智与解谜',
    hoursTag: '微循环与卡点 · 机制拆解',
    titles: ['数独网格逻辑', '《抓大鹅》', '颜色分类螺丝钉'],
    focus: '分析规则透明度与单局心流时长，拆解纯逻辑确定性（数独）与“前松后紧”槽位压力、广告复活/道具卡点的体验边界。',
  },
];

export const EXPERIENCE: TimelineItem[] = [
  {
    period: '2023.09 — 2027.06',
    org: '华中科技大学 · 社会学院',
    role: '社会学（本科） · 已获推免资格',
    summary: '专业排名 6/58，系统接受社会学理论、定量统计与计算社会科学训练。',
    highlights: [
      '核心课程：Python（100）、计算社会科学（98）、中级社会统计学（95）、中级社会统计软件（95）',
      '荣誉与证书：校级学习优秀奖学金、连续两年校级优秀学生干部、校级优秀共青团干部、师生服务中心优秀助管；CET-4（571）/ CET-6；计算机三级（网络技术）、四级（网络工程师）',
    ],
  },
  {
    period: '2023.10 — 2026.10',
    org: '华中科技大学校团委 · 组织部',
    role: '团务管理中心主任（历任基础团务项目组主任、营员）',
    summary: '带领 20 余人团队统筹全校 46 个学院及单位的周期性基础团务与大型评优组织工作。',
    highlights: [
      '建立统一模板、公邮核对清单与截止节点追踪机制，逐院跟进团费收缴、团员教育评议与毕业生团组织关系转接',
      '将高频团务沉淀为固定交接手册，并自主开发桌面小工具 HSGUI 解决 45+ 学院 Word 三联表批量生成与合并痛点',
      '统筹五四红旗团支部评优、流动评审、答辩与五四表彰大会的排期及现场衔接',
    ],
  },
  {
    period: '2023.10 — 2025.10',
    org: '社会学院团委学生会 · 文创部',
    role: '副部长（曾任部员）',
    summary: '负责院级视觉设计与跨部门文创落地交付。',
    highlights: [
      '主导院级活动视觉海报与连续两届新生文创大礼包设计制作及跨部门交付协同',
    ],
  },
];
