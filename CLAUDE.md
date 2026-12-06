# 项目约定

江月UI设计：短视频系列 + 开源图鉴网站 + 开源组件库。给 Claude 的长期要求：

- **技术选型自己决定**，不用问作者。作者是计算机科班但不熟前端框架，解释时用大白话
- **开源，注意版权**：代码和文案原创，不复制其他库源码；引用第三方只收宽松许可证并写明出处（规则见 `组件库/README.md`）
- **可持续**：每次做事都想一下怎么让项目好维护、好扩展，规模变大时是否需要重构，并在回复里说明
- **省 token、省开支**：保持零依赖、纯静态，能复用现有脚本和样式就复用

## 目录速览

- `图鉴网站（开源）/`：术语图鉴。数据直接读根目录各期 `EPxx 主题/` 的动画网页和发布文案（唯一来源，不要再复制副本），期数登记在 `episodes.json`。每个词的「看代码」直接取自 `组件库/components/`（构建时按英文名映射，缺组件会报错），所以视频新增词条时要先在组件库补上对应组件
- `组件库/`：「江月 UI」词典 + 组件库（发布在 `/ui/`）；`组件库/prompts.html` 是提示词调配台（视频 / 图片 / 网站风格，词条在 `组件库/prompts/`，登记在 `data/prompt-groups.json`）。每个术语一个文件 `组件库/components/*.html`，在 `data/categories.json` 登记主题，`npm run build:ui` 生成 `data/components.js`
- 管理后台整页案例（页面 × 风格，目前 6 × 14 = 84 个）由 `组件库/admin/` 的「页面模板 × 风格」在构建时生成，不是 `components/` 里的文件；加风格改 `styles.mjs`，加页面改 `pages.mjs`
- 「个人网站」栏目（`/ui/#sites`，目前 9 种页面 × 39 种风格 = 117 版）同样是生成的：`组件库/sites/` 的 `pages.mjs`（页面）× `styles.mjs`（风格，每种风格用 `pages` 挑 3 种最合适的页面）；栏目主题在 `categories.json` 写 `"section": "site"`，不进词典列表、但能搜到
- 「简历模板」栏目（`/ui/#resumes`，10 套程序员简历）+ 在线填写页 `组件库/resume.html`：核心是 `组件库/assets/resume-core.js`（Markdown → A4 简历），填写页直接用、构建时 `组件库/resume/cases.mjs` 也用它生成案例；加风格只改 `assets/resume-styles.js`
- 品牌与界面：站点使用暖白底色、无衬线标题、深色主操作、浅色预览框与响应式目录卡片。共用设计变量在 `组件库/assets/catalog.css`，图鉴构建时同步一份。浏览器外层遵循这套风格，组件演示、网站案例及打印简历保留各自的原创设计。组件库默认进入词典，`#home` 进入感觉翻译。
- `.claude/skills/jiangyue-ui-video/`：做视频的 skill
- `npm run build` 生成两个站点的数据，最后检查各页面脚本有没有语法错误（`组件库/scripts/check-scripts.mjs`）。生成物（`组件库/data/` 下的 .js 和 code/、text/、prompt-code/、prompt-text/，图鉴的 `data/` `demos/` `episodes/`）已 gitignore，不要提交；PR 时 Actions 会自动跑构建检查
- 工作方式：一件事一个线程、一个 PR，别在一个线程里连续追加不相关的需求
- 合并到 `main` 后 `.github/workflows/pages.yml` 自动发布：图鉴在根目录，组件库在 `/ui/`
