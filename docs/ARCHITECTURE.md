# 工作流架构

## 设计目标

这套工作流把“内容判断”和“格式转换”分离，避免 InDesign 与 PowerPoint 分别重新理解项目、重新选择图片或重新组织文字。

```text
raw assets + project narrative
              ↓
discussion draft and page briefs
              ↓ approved
fixed-page HTML author package
              ↓ approved and frozen
      ┌───────┴────────┐
      ↓                ↓
InDesign target   PowerPoint target
validation         validation
```

## 阶段契约

### 1. `architecture-report-planner`

输入：项目描述、素材、粗稿、文章、图片与图纸。

输出：

- `project-logic.md`
- `report-outline.md`
- `page-briefs.md`
- `asset-links.json`

退出条件：用户明确确认叙事大纲。该阶段不锁定最终视觉版式。

### 2. `html-presentation-authoring`

输入：已确认的页面任务书和图文关系。

输出：固定分页 HTML 作者包、风格基线、批注状态和技术核查报告。

退出条件：通用核查通过、目标分支预检完成、用户明确确认 HTML。

作者包是两个下游分支的单一事实来源。页面比例、页序、文字、图片引用、裁切约束和稳定对象 ID 必须在这里冻结。

### 3. `indesign-cli`

输入：已确认的作者包。

输出：INDD、IDML、PDF 和 InDesign 构建报告。

专属检查：HTML/InDesign 兼容性、文档对象核对、字体、资源链接、文字溢出和导出结果。

### 4. `powerpoint-cli`

输入：已确认的作者包。

输出：PPTX、PDF 和 PowerPoint 构建报告。

专属检查：HTML/PowerPoint 映射、对象可编辑性、PowerPoint 桌面端回读、页数、比例和 PDF 导出。

## 可编辑性模型

- 文本：PowerPoint 文本框；
- 实色背景、边框、圆角块：PowerPoint 形状；
- 摄影、效果图和位图：独立图片对象；
- 基础 SVG：独立 SVG 矢量对象；
- 复杂 SVG、PDF、AI 和浏览器特效：允许目标相关降级，但必须报告；
- 整页截图：仅可用于对照预览，不得作为正式可编辑页面。

## 变更策略

- 内容、页序、公共视觉系统和共同裁切规则：修改 HTML 上游；
- 仅某个输出格式的兼容问题：修改对应下游 skill；
- 修改影响已确认页面时：重新执行受影响页面审阅；
- 不允许下游悄悄改变项目叙事、配图关系或用户已确认的设计意图。
