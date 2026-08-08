# PowerPoint 映射与核查

## 映射原则

| HTML | PowerPoint | 要求 |
| --- | --- | --- |
| 页面背景 | 幻灯片背景 | 保持颜色和比例 |
| `h1-h6`、`p`、`li`、`figcaption` | 文本框 | 保持文字可编辑，映射字体、字号、颜色、粗细、对齐 |
| `img` + `contain` | 无裁切图片对象 | 读取自然尺寸，按原始比例居中放入框内 |
| `img` + `cover` | 带裁切图片对象 | 读取自然尺寸，按原始比例裁切填满框 |
| `img` + `fill` | 拉伸图片对象 | 仅在 HTML 明确要求时使用，并在映射记录中标记 |
| 基础内联 `svg` | SVG 图片对象 | 保持矢量与独立选择，不宣称全部节点为原生形状 |
| 实色背景、各边边框、圆角块 | PowerPoint 形状 | 单边框只生成相应线段，不扩展为四边矩形 |
| 复杂 CSS、滤镜、mask、伪元素 | 修正源码或降级 | 必须写入兼容性报告 |

整页截图只允许作为人工对照预览，不能写入正式 PPTX 页面。

## 构建前检查

- `deck.html` 已由确认版本重新组装；
- 页面数量、ID、宽高和比例一致；
- 图片全部可访问，不使用远程临时 URL；
- 每张图片已加载且 `naturalWidth`、`naturalHeight` 大于零；
- 页面没有可见溢出；
- 字体在目标机器可用，或已同意替代字体；
- `preserve/confirm` 图片没有未经确认的实质裁切；
- 动画 GIF 已选择静帧或拆成步骤；
- HTML 不依赖 JavaScript、远程 CSS 或异步数据。

## 图片几何契约

- `contain`：PowerPoint 图片对象的宽高比必须等于原图自然宽高比，四项裁切值必须为零。
- `cover`：图片对象边界必须等于 HTML 图片框；当源图与框比例不同，PowerPoint 内部必须存在裁切值。
- `fill`：图片对象边界等于 HTML 图片框，属于明确的有意拉伸；报告写入 `intentionalStretch: true`。
- 比例相对误差默认不得超过 1%。缺少自然尺寸、找不到对应图片对象、比例不符或裁切语义不符，均为验证失败。

## PowerPoint 桌面端核查

构建后必须用 PowerPoint 打开：

1. 读取 `Slides.Count`、`PageSetup.SlideWidth`、`SlideHeight`；
2. 检查是否出现修复提示或打开错误；
3. 依据构建报告的 `imageMappings`，按页码和对象名找到每张图片；
4. 回读图片对象的 `Width/Height` 与 `PictureFormat.CropLeft/Right/Top/Bottom`；
5. 按图片几何契约逐项判断，结果写入 `aspectValidation`；
6. 逐图核查通过后导出 PDF；
7. 核对 PPTX/PDF 页数和比例，并抽查封面、典型图文页、图纸页、最密文字页和末页；
8. 记录替代字体、溢出、对象降级和裁切差异。

`verified: true` 只表示以下条件全部满足：PPTX 可由 PowerPoint 正常打开、页数一致、逐图比例与裁切核查通过、PDF 成功导出。没有桌面端时可以生成未验证草稿，但必须标记为 draft，不能当作正式成品。
