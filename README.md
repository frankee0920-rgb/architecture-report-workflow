# Architecture Report Workflow

一套面向建筑项目汇报的可组合 Codex Skills 工作流：从方案讨论、叙事大纲和图文关系开始，生成可审阅的固定分页 HTML，再分流为 InDesign 或可编辑 PowerPoint。

An interoperable Codex skill bundle for architectural presentations: plan the narrative, author and review fixed-page HTML, then publish to InDesign or editable PowerPoint.

## Workflow

```text
architecture-report-planner
        ↓ outline approved
html-presentation-authoring
        ↓ HTML approved
        ├── indesign-cli   → INDD / IDML / PDF
        └── powerpoint-cli → editable PPTX / PDF
```

## Included skills

| Skill | Responsibility |
| --- | --- |
| `architecture-report-planner` | 理解建筑方案，组织叙事，建立概念—文字—图片关系，形成可确认的页面任务书 |
| `html-presentation-authoring` | 生成固定分页 HTML，管理页面比例、图片图幅、人工批注回环和共用技术核查 |
| `indesign-cli` | 将已确认 HTML 构建为 InDesign，并核查 INDD、IDML 和 PDF |
| `powerpoint-cli` | 将已确认 HTML 映射为可编辑文本框、图片和形状，并通过 PowerPoint 回读与 PDF 导出核查 |

这些 skill 可以独立调用，也可以由 Codex 根据自然语言目标自动串联。它们不是一个巨型 skill 的内部子程序；每一阶段都有明确输入、确认点和输出契约。

## Quick start

安装全部 skill：

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -Destination "$env:USERPROFILE\.codex\skills"
```

目标目录中已有同名 skill，需要以仓库版本更新时增加 `-Force`。安装脚本不会删除其他 skill。

自然语言调用示例：

```text
用建筑汇报流程梳理这个项目。先讨论大纲，确认后生成 HTML，最后输出可编辑 PowerPoint。
```

```text
先完成讨论稿和 HTML。HTML 确认后，同时生成 InDesign 和 PowerPoint。
```

显式调用示例：

```text
$architecture-report-planner
$html-presentation-authoring
$indesign-cli
$powerpoint-cli
```

更完整的调用和交接方式见 [使用指南](docs/USAGE.md)，阶段边界见 [架构说明](docs/ARCHITECTURE.md)。

## Requirements

- Codex 或兼容 `SKILL.md` 结构的 agent 环境；
- PowerPoint 分支：Windows、Node.js、`pptxgenjs`、`playwright`，正式核查需要 Microsoft PowerPoint 桌面版；
- InDesign 分支：`indesign-cli-agent` 及其 HTML/InDesign runtime。该 runtime 不包含在本仓库中；
- 浏览器核查优先使用本机 Chrome 或 Edge。

没有 PowerPoint 桌面端时可以生成未验证 PPTX 草稿，但不能标记为正式 `verified` 成品。没有 `indesign-cli-agent` 时仍可使用讨论稿、HTML 和 PowerPoint 三个阶段。

## Development

仓库适合通过普通 Git 工作流维护：

```bash
git pull
git switch -c agent/describe-the-change
# edit files
pwsh ./scripts/validate.ps1
git add <intended-files>
git commit -m "describe the change"
git push -u origin agent/describe-the-change
```

然后在 GitHub 创建 Pull Request。具体规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## Repository status

当前为早期可用版本，重点支持静态建筑汇报。动画、视频、SmartArt、复杂数据图表和所有浏览器特效的完全等价转换不在当前保证范围内。

## Upstream and attribution

InDesign 集成及固定分页 HTML starter 的部分内容来源于并改写自 [zhanglongxiao111/indesign-cli](https://github.com/zhanglongxiao111/indesign-cli)，其上游许可证为 MIT，版权声明为 `Copyright (c) 2025 lucdesign`。

完整来源映射、直接复制文件、派生范围和保留的 MIT 文本见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## License

仓库所有者尚未为本项目的原创新增部分选择项目级许可证。在许可证加入前，这些新增内容可供查看、测试和提交改进，但再分发与商用权限尚未被明确授予。

第三方或派生内容继续适用其原始许可证；InDesign CLI 上游的 MIT 许可和归属已经保存在 [第三方声明](THIRD_PARTY_NOTICES.md) 与 [许可证副本](LICENSES/indesign-cli-MIT.txt) 中。
