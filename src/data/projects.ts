export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  category: 'AI 工具' | '量化研究' | '效率软件' | '田野调查';
  status: string;
  featured: boolean;
  summary: string;
  problem: string;
  approach: string[];
  outcomes: string[];
  stack: string[];
  image?: string;
  logo?: string;
  links: { label: string; href: string; external?: boolean }[];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'sra',
    title: 'Social Science Research IDE (SRA)',
    subtitle: '面向社会科学的可审计 AI 文献精读与证据管理桌面端',
    period: '2026.10 — 至今',
    category: 'AI 工具',
    status: '开源持续迭代 · v0.3.0 测试版',
    featured: true,
    summary:
      '针对大模型读论文常编造引文与幻觉总结的痛点，打造“出处可跳转、原文/AI/人工三层分表、外发必预览”的本地研究工作台。',
    problem:
      '通用 AI 聊天工具在长篇学术 PDF 阅读中容易混用段落、虚构页码且重跑即覆盖人工批注，研究者难以信任和复核 AI 结论。',
    approach: [
      '建立本地 Docling 解析与原文锚点机制：每条提取主张绑定原 PDF 页码，支持点击一键跳转原页核查',
      '设计原文、AI 审读与人工审定（确认 / 修改 / 驳回）三层分表存储，重跑模型绝不覆盖人工审定记录；外发付费 API 前强制预览脱敏内容并人工确认',
      '推进两位数 MB 瘦壳架构：将重型 CPU-only Docling 解析依赖解耦为按需安装的独立隔离环境，把 Windows 安装包压至约 65 MB',
    ],
    outcomes: [
      '2 个月内完成 60+ 次迭代提交，配置 GitHub Actions 自动构建 Windows x64 与 macOS Apple Silicon 双端安装包',
      '真机实测推动修复模型配置页表单阻塞、下载关窗丢状态、上游 OCR 依赖 ABI 升级与中文日志乱码等关键缺陷',
      '已发布 v0.2.2 稳定版，现演进至支持多文献专题 Evidence Matrix 与文献综合的 v0.3.0 测试版',
    ],
    stack: ['Python', 'FastAPI', 'SQLite WAL / FTS5', 'Avalonia (.NET 8)', 'Docling', 'GitHub Actions'],
    logo: '/images/sra-logo.png',
    links: [
      {
        label: 'GitHub 仓库',
        href: 'https://github.com/daseinzc-509/social-science-research-ide',
        external: true,
      },
      {
        label: '查看 Releases',
        href: 'https://github.com/daseinzc-509/social-science-research-ide/releases',
        external: true,
      },
    ],
  },
  {
    id: 'xiaohongshu-research',
    title: '小红书创作者行为与平台内容生态研究',
    subtitle: '计算社会科学独立量化研究项目',
    period: '2026.04',
    category: '量化研究',
    status: '独立完成研究报告',
    featured: true,
    summary:
      '围绕“创作者粉丝规模与内容选择有何关联”，独立搭建博主—笔记双层样本库，结合语义主题聚类与统计模型检验群体内容策略差异。',
    problem:
      '平台内容生态观察常停留在直觉或零散案例层面，缺乏跨粉丝量级、跨内容主题的系统量化刻画与稳健性校验。',
    approach: [
      '构建“博主特征—笔记内容”双层分析框架与文本表达指标体系，完成公开数据采集、去噪清洗与结构化建库',
      '使用 SentenceTransformer 语义嵌入与 BERTopic 识别 9 类核心内容主题，避免纯关键词切分导致的语义漂移',
      '结合多项 Logit、逐主题稳健性检验与多层模型（Multilevel Model）交叉验证不同量级创作者的内容分布差异',
    ],
    outcomes: [
      '形成 539 名创作者、约 1.02 万条笔记的干净研究样本库',
      '独立完成完整实证研究报告，并以补充模型核对统计结论边界',
    ],
    stack: ['Python', 'SentenceTransformer', 'BERTopic', 'Multinomial Logit', 'Multilevel Model'],
    links: [
      {
        label: '阅读完整实证论文',
        href: '/blog/xiaohongshu-algorithmic-visibility-differentiation/',
      },
    ],
  },
  {
    id: 'hsgui',
    title: 'HSGUI 基团团费整理系统',
    subtitle: '面向高校 46 院系团务场景的插件化桌面批处理工具',
    period: '2024.12 — 2025.02',
    category: '效率软件',
    status: '已发布 v1.2.0',
    featured: true,
    summary:
      '在校团委统筹全校 46 个学院月度团费收缴单时，为解决手工核对与批量合并 Word 三联表耗时易错的问题，自主开发的 Python 图形化工具。',
    problem:
      '每月需处理 45+ 学院的 Excel 数据并逐一生成、合并 Word 团费三联表，人工复制粘贴不仅效率低，还容易漏院、错行。',
    approach: [
      '用 Python 编写零命令行门槛的桌面 GUI，支持数据增删、排序、本地 JSON 进度存档与一键导出标准 Excel',
      '采用插件化架构（combine_docx.exe），实现读取 Excel 自动生成各学院单份 Word 并批量合成为最终三联表文档',
      '配套打包 Windows 安装向导（Setup），方便非技术背景的同学直接上手交接',
    ],
    outcomes: [
      '成功应用于实际团务流程，单次批量合并 45 个学院文档仅需数秒并输出完整运行日志',
      '迭代发布 v1.0.0 与 v1.2.0 两个开源版本并撰写使用文档',
    ],
    stack: ['Python', 'GUI Desktop', 'python-docx', 'Excel 自动化', '插件机制'],
    image: '/images/HSGUI1.2.png',
    links: [
      { label: '阅读 v1.2 发布日志', href: '/blog/hsgui-v1-2-release/' },
      { label: '阅读 v1.0 发布日志', href: '/blog/hsgui-v1-0-release/' },
    ],
  },
  {
    id: 'enshi-fieldwork',
    title: '恩施茶农家庭经营与劳动力流动调查',
    subtitle: '社会学乡村田野实证调研（团队项目）',
    period: '2024.07',
    category: '田野调查',
    status: '调研报告与田野笔记沉淀',
    featured: true,
    summary:
      '深入湖北恩施产茶村落开展一周驻点田野，通过一手半结构访谈与参与观察，理解茶农家庭经营决策与代际劳动力流动机制。',
    problem:
      '宏观统计口径之外，农户如何权衡务农收益、外出打工与产业链议价关系，需要回到真实生活场域中拆解。',
    approach: [
      '采用半结构访谈与参与观察，覆盖生产端（茶农）、流通端（收茶中间人）与加工端（茶厂经营者）多方视角',
      '每日复盘田野日志，将零散口述材料归类为家庭分工、收茶定价与返乡决策等结构化主题',
    ],
    outcomes: [
      '累计走访 27 户茶农家庭、3 位收茶中间人及 1 家茶厂经营者',
      '形成系统访谈纪要与主题归纳笔记，同步沉淀相关乡土社会读书札记',
    ],
    stack: ['半结构访谈', '参与观察', '质性编码', '经验归纳'],
    links: [{ label: '阅读乡土社会梳理笔记', href: '/blog/rural-society-and-industry-notes/' }],
  },
];
