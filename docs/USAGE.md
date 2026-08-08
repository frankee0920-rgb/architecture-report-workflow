# 使用指南 / Usage

## 1. 从原始项目开始

把项目说明、粗稿、文章、图片文件夹、图纸和汇报目的交给 Codex：

```text
使用建筑汇报流程理解这个项目。先整理素材和方案逻辑，跟我讨论叙事大纲，不要直接排版。
```

这一阶段调用 `architecture-report-planner`，输出项目逻辑、章节大纲、页面任务书和图文关系。用户明确确认大纲后才能进入 HTML。

## 2. 生成和审阅 HTML

```text
大纲确认。生成 16:9、中英文、简约建筑汇报风格的 HTML 初稿。
```

`html-presentation-authoring` 会先声明比例、网格、字体、色彩、图片裁切策略和页面节奏，然后生成固定分页作者包。初稿不是定稿，应继续通过以下批注范围修改：

- `global`：整体风格、字体、色彩、语言、节奏；
- `batch`：多页或同类对象统一修改；
- `page`：指定页面的叙事和构图；
- `element`：指定标题、段落、图片、图纸或表格。

例如：

```text
全局：减少深色页面，所有英文说明缩小一级。
第 8 页：主图保持完整图幅，不要裁切。
第 12 页 p12-diagram-03：放大，并减少四张生成图之间的间距。
```

只有在批注处理、通用核查和目标分支预检完成后，用户明确说“HTML 确认”，才能进入下游。

## 3A. 输出 InDesign

```text
HTML 已确认，生成 InDesign，并导出 INDD、IDML 和 PDF。
```

`indesign-cli` 会执行 InDesign 专属严格 lint、正式构建和真实文档核对。只有构建结果 `verified: true` 才能作为正式成品。

## 3B. 输出 PowerPoint

```text
HTML 已确认，生成可编辑 PowerPoint，并用 PowerPoint 桌面端回读核查和导出 PDF。
```

`powerpoint-cli` 将正文映射为文本框，图片映射为独立图片对象，普通背景和边框映射为形状，基础 SVG 作为独立矢量对象保留。整页截图不能作为正式页面正文。

## 3C. 同时输出

```text
锁定同一个 HTML 版本，同时输出 InDesign 和 PowerPoint。
```

两个分支各自执行目标专属核查。若兼容修正影响共同版式，应回写 HTML 作者源码并重新确认受影响页面。

## 从中间阶段开始

- 已有讨论稿但没有 HTML：调用 `html-presentation-authoring`；
- 已有经过用户确认的作者包：直接调用 `indesign-cli` 或 `powerpoint-cli`；
- 已有 INDD 需要大改：先用 `indesign-cli` 反向导出，再返回 HTML 审阅阶段；
- 只需要 HTML：通用核查通过后直接交付完整作者包。

## English examples

```text
Use the architecture report workflow. Discuss and approve the narrative outline first, author a fixed-page HTML deck, then export an editable PowerPoint.
```

```text
The HTML package is approved. Build both InDesign and PowerPoint outputs from the same frozen version.
```
