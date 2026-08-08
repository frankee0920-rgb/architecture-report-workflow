---
name: html-presentation-authoring
description: 当用户需要依据已确认的大纲制作、审阅批注、修改或确认固定分页 HTML 演示文稿、建筑汇报册、PPT 前稿或 InDesign 前稿时使用；负责共用 HTML 作者包、页面比例与图幅规则、审阅回环和目标分支前的技术核查。
---

# 固定分页 HTML 演示文稿创作

## 边界

- 建筑方案逻辑、章节结构或图文关系尚未确认：先使用 `architecture-report-planner`。
- 本 Skill 只负责从已确认的页面任务书生成并确认 HTML，不直接生成 INDD 或 PPTX。
- HTML 确认后，按目标调用 `indesign-cli`、`powerpoint-cli`，或同时调用两者。
- 用户未明确确认 HTML 时，不进入下游格式转换。

## 工作流

1. 读取已确认的 `project-logic.md`、`report-outline.md`、`page-briefs.md` 和 `asset-links.json`；缺少其中部分时，以用户明确确认的等价材料为准。
2. 读取 [作者包与审阅规则](references/authoring.md)。
3. 用 `scripts/prepare-author-package.ps1` 创建或重新组装作者包；只修改 `pages/*.html`、`styles/*.css`、`deck.config.json` 和素材，不手改 `deck.html`。
4. 在制作前确认或沿用已确认的使用场景、页面比例、语言、视觉风格、页数范围和关键图片裁切规则。不要把目标格式的默认值冒充用户选择。
5. 形成 HTML 初稿，说明整体风格基线，然后进入 `global`、`batch`、`page`、`element` 四级批注回环。
6. 每轮修改后重新组装并回看受影响页面及相邻页面；用 `scripts/test-author-package.ps1` 做共用技术核查。
7. 同时运行目标分支核查：InDesign 用其 `html.authoring_lint`；PowerPoint 用 `powerpoint-cli` 的预检。两种输出都需要时，两套核查都执行。
8. 交付 HTML、风格说明、批注状态、技术报告和未解决事项，并明确询问用户是否确认 HTML。
9. 用户确认后冻结版本，把完整作者包交给下游 Skill；下游不得重新发明章节顺序、配图关系或风格基线。

## 必须保留的作者事实

- 每页唯一稳定页 ID、页面顺序、页面宽高和比例；同一演示文稿原则上使用统一页面尺寸。
- 每个重要对象的稳定 `data-id` 或可稳定推导的 ID。
- 图片原始路径、图名、图幅、`preserve/allow/confirm` 裁切约束和 `contain/cover` 适配方式。
- 中英文层级、字体意图、段落角色、颜色和公共样式 token。
- 批注记录不得混入正式页面；正式输出必须静态可见，不依赖远程运行时、动画或异步数据。

## 交接规则

- 只需 HTML：共用技术核查通过后交付完整作者包。
- 需要 InDesign：HTML 确认后调用 `indesign-cli`。
- 需要 PowerPoint：HTML 确认后调用 `powerpoint-cli`。
- 需要两者：锁定同一 HTML 版本，分别构建；任何下游兼容修正都应尽量回写共用作者源码并重新确认受影响页面。
