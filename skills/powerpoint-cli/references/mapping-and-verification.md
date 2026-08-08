# PowerPoint 映射与核查

## 映射原则

| HTML | PowerPoint | 要求 |
| --- | --- | --- |
| 页面背景 | 幻灯片背景 | 保持颜色和比例 |
| `h1-h6`、`p`、`li`、`figcaption` | 文本框 | 保持文本可编辑，映射字体、字号、颜色、粗细、对齐 |
| `img` | 图片对象 | 保留独立对象与 `contain/cover` 意图 |
| 基础内联 `svg` | SVG 图片对象 | 保持矢量与独立选择；不宣称全部节点为原生形状 |
| 实色背景、边框、圆角块 | PowerPoint 形状 | 位于文字和图片下方 |
| 复杂 CSS、滤镜、mask、伪元素 | 修正源码或降级 | 必须写入兼容性报告 |

整页截图只允许作为人工对照预览，不能写入正式 PPTX 页面。

## 构建前检查

- `deck.html` 已由确认版本重新组装；
- 页面数量、ID、宽高和比例一致；
- 图片全部可访问且不是远程临时 URL；
- 页面没有可见溢出；
- 字体在目标机器可用，或已同意替代字体；
- `preserve/confirm` 图片没有未经确认的实质裁切；
- 动画 GIF 已选择静帧或拆成步骤；
- HTML 不依赖 JavaScript、远程 CSS 或异步数据。

## PowerPoint 桌面端核查

构建后必须用 PowerPoint 打开：

1. 读取 `Slides.Count`、`PageSetup.SlideWidth`、`SlideHeight`；
2. 检查是否出现修复提示或打开错误；
3. 导出 PDF；
4. 核对 PPTX/PDF 页数和比例；
5. 抽查封面、典型图文页、图纸页、最密文字页和末页；
6. 记录替代字体、溢出、对象降级和裁切差异。

验证报告使用 `verified: true/false`，并列出 `warnings`、`unsupported` 和产物路径。没有桌面端时可以生成未验证草稿，但必须明确标记为 draft，不能当作正式成品。
