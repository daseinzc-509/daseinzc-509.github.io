# Daseinzc · 个人作品集与博客

基于 **Astro 5** 构建的个人主页、作品集与博客双核静态站点，部署于 GitHub Pages（`https://daseinzc-509.github.io`）。

## 站点结构

- `src/data/profile.ts` — 个人信息、技能栈、教育与组织经历、多品类游戏体验雷达
- `src/data/projects.ts` — 精选作品集与研究项目（SRA、小红书量化研究、HSGUI、恩施田野调查）
- `src/content/posts/*.md` — 全部博客文章（已完整迁移原 Hexo 博客的 24 篇历史博文）
- `public/images/` — 本地静态图片与优化后的头像资源（零外部不稳定图床依赖）
- `.github/workflows/deploy.yml` — GitHub Actions 自动构建并发布到 GitHub Pages

## 本地开发与构建

```bash
npm install
npm run dev      # 启动本地开发预览（默认 http://localhost:4321）
npm run build    # 生成静态站点产物至 dist/
npm run preview  # 预览生产构建结果
```

## 新增一篇博客文章

在 `src/content/posts/` 下新建一个 `.md` 文件（如 `2026-my-new-post.md`），顶部添加 Frontmatter 即可：

```markdown
---
title: "文章标题"
pubDate: 2026-12-03
category: "开源项目"
tags: ["AI", "评测"]
summary: "一句话摘要，将显示在列表卡片与 SEO 描述中。"
---

正文内容……
```

推送到 `main` 分支后，GitHub Actions 会自动重新构建并更新线上站点。
