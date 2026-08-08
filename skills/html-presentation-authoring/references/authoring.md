# 作者包与审阅规则

## 作者包

用下面的命令创建作者包：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File "<skill-dir>\scripts\prepare-author-package.ps1" -Destination "<author-root>" -Title "汇报标题"
```

作者只编辑：

- `pages/*.html`
- `styles/*.css`
- `assets/` 或稳定可访问的原素材路径
- `deck.config.json`

重新组装：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File "<skill-dir>\scripts\prepare-author-package.ps1" -Package "<author-root>\deck.config.json"
```

通用核查：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File "<skill-dir>\scripts\test-author-package.ps1" -Package "<author-root>\deck.config.json" -Report "<author-root>\html-check.json"
```

## 页面、图幅与裁切

- 在版式开始前记录页面宽高和比例，如 `1600×900 / 16:9`；不要只写“横版”。
- 图片同时记录原始宽高比和版面图框比例，两者不同不等于默认允许裁切。
- `preserve` 使用 `contain`，保持完整图幅；`allow` 可使用 `cover`，但要保留核心内容；`confirm` 在产生实质裁切前让用户确认。
- 总图、平面、剖面、立面、带标注分析图默认优先完整显示；摄影、效果图和气氛图可依据页面任务适度裁切。
- GIF 在固定文稿中必须记录所选静帧；若叙事依赖过程，则拆为连续步骤页或连续对象。

## HTML 结构

- 每个 `pages/*.html` 只含一个 `<section class="page">`。
- 每页声明 `data-page`、`data-id-layout`、`data-id-margin`、`data-id-grid`。
- `.grid-item` 声明 `--grid-col`、`--grid-span`、`--grid-row`、`--grid-row-span`。
- 标题、段落、列表、`figure + img + figcaption`、原生表格和基础内联 SVG 优先使用语义 HTML。
- 图片使用真实 `img[src]`；PDF/AI 等资源使用 `object[data]`。
- 关键对象提供唯一稳定 ID；批注定位使用页 ID 和对象 ID。
- 页面静态可见；不得依赖脚本、远程样式、动画或异步数据才能显示内容。
- 使用 CSS Grid、Flex、padding、普通流和 `object-fit`；伪元素、复杂滤镜、mask、clip-path、多色渐变或复杂 SVG 在进入下游前改为真实元素或外部资源。

## 人工审阅回环

初稿交付时说明：使用场景、比例、页数、语言、网格、页边距、标题层级、图文比例、字体、色彩、留白、裁切策略、章节节奏、编辑决策和已知限制。这份说明是当前“风格基线”。

批注范围：

- `global`：整体风格、字体、色彩、语言、节奏；
- `batch`：多页或同类对象统一调整；
- `page`：单页叙事、构图、信息密度；
- `element`：标题、段落、图片、图纸、表格或局部区域。

批注至少记录 `id`、`scope`、`page`、`target`、`instruction`、`status`。状态使用 `open`、`applied`、`verified`、`deferred`、`rejected`。

处理顺序固定为 `global → batch → page → element`。修改后重新组装，回看受影响页面和相邻页面；已实施标记为 `applied`，视觉回看无误后才标记为 `verified`。机器核查不能代替人工确认。

## 最终确认

计划纳入本轮的批注处理后：

1. 重新组装作者包；
2. 运行通用核查和全部目标分支核查；
3. 修复资源丢失、尺寸不一致、重复 ID、溢出、裁切或目标兼容问题；
4. 浏览器回看关键页面；
5. 交付风格说明、批注摘要、未解决事项和技术报告；
6. 明确询问用户是否确认 HTML。

只有用户明确确认后才能构建 INDD 或 PPTX。
