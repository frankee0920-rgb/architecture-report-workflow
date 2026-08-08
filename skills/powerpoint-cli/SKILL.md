---
name: powerpoint-cli
description: 当用户需要把已经确认的固定分页 HTML 演示文稿、建筑汇报册或页面任务转换为可编辑 PowerPoint（PPTX），检查 HTML 与 PowerPoint 兼容性，使用 PowerPoint 桌面端回读核查，或导出对应 PDF 时使用。
---

# HTML 到可编辑 PowerPoint

## 边界

- 项目逻辑或页面大纲未确认：先使用 `architecture-report-planner`。
- HTML 尚未生成、仍在批注修改或未被用户确认：使用 `html-presentation-authoring`，不要提前构建 PPTX。
- 本 Skill 接收被冻结的 HTML 作者包，生成可编辑 PPTX；不要用整页截图充当正文页面。
- v1 面向静态汇报：不承诺动画、视频、SmartArt、复杂图表数据绑定或母版级高级行为。

## 构建流程

1. 读取作者包的 `deck.config.json`、`deck.html` 和 HTML 确认记录，核对版本、页面比例、页数与目标文件名。
2. 读取 [PowerPoint 映射与核查](references/mapping-and-verification.md)。
3. 先运行预检；远程资源、脚本依赖、复杂 CSS/SVG、文字溢出或尺寸不一致必须在构建前处理或明确记录。
4. 调用 `scripts/build-powerpoint.ps1`。它将 HTML 文字转为 PowerPoint 文本框、图片转为独立图片对象、背景和边框转为形状，并输出兼容性报告。
5. 用 Microsoft PowerPoint 桌面端打开 PPTX、读取页数和页面尺寸，并另存 PDF；只有回读和 PDF 导出成功才标记为 `verified`。
6. 对比 HTML 与 PPTX/PDF 的页数、比例、文字、图片、裁切和关键页面。发现偏差时优先修正共用 HTML 源码或映射脚本，不用截图覆盖问题。
7. 交付 PPTX、PDF、构建报告和已知降级项。说明哪些对象可原生编辑，哪些以独立 SVG/图片对象保留。

## 命令

在运行前通过 `codex_app__load_workspace_dependencies` 获取 Node.js 和模块目录：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File "<skill-dir>\scripts\build-powerpoint.ps1" `
  -Package "<author-root>\deck.config.json" `
  -OutDir "<output-dir>" `
  -BaseName "presentation" `
  -Node "<bundled-node>" `
  -NodeModules "<bundled-node-modules>" `
  -VerifyWithPowerPoint
```

返回码非零、报告 `ok` 为 false、PowerPoint 回读失败或 PDF 未生成，都不能宣称完成。

## 可编辑性底线

- 正文文字必须是文本框；不得栅格化整页。
- 普通背景、色块、边框和分隔线优先为 PowerPoint 形状。
- 图片、摄影、效果图保持独立图片对象并保留 `contain/cover` 意图。
- 基础 SVG 优先作为独立 SVG 对象；复杂 SVG、PDF、AI 或浏览器特效允许降级为独立矢量/图片对象，但必须在报告中列明。
- 页面之外的审阅批注层不得进入 PPTX。
- 每页备注写入源页面 ID 和构建来源，便于回溯。
