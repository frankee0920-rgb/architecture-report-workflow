# Contributing

欢迎通过 issue、branch 和 Pull Request 改进这套工作流。

## 修改前

1. `git pull` 获取最新默认分支；
2. 创建描述明确的分支，例如 `agent/improve-image-cropping`；
3. 确认问题属于共同 HTML 阶段，还是 InDesign/PowerPoint 专属阶段；
4. 不要把测试生成的 INDD、PPTX、PDF、图片缓存或本机绝对路径提交到仓库。

## 修改原则

- 保持四个 skill 的职责边界；
- `SKILL.md` 保持简洁，详细技术规则放进 `references/`；
- 重复执行且容易出错的步骤实现为 `scripts/`；
- 不在下游 skill 重复维护共同 HTML 规则；
- 新脚本必须实际运行至少一个代表性测试；
- 不提交密钥、token、用户项目素材、商业字体或无权再分发的模板。

## 验证

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File .\scripts\validate.ps1
```

涉及 PowerPoint 转换时，还应验证：

- PPTX 可被 Microsoft PowerPoint 打开；
- 页数和比例正确；
- 正文仍是文本框；
- 图片和 SVG 是独立对象；
- PDF 可以导出；
- 构建报告列出所有降级项。

涉及 InDesign 时，需要在安装了 `indesign-cli-agent` 的环境执行对应严格 lint 和正式构建。

## Pull Request

PR 描述至少说明：

- 改了什么；
- 为什么修改；
- 影响哪一个阶段；
- 如何验证；
- 是否改变兼容性或已有调用方式。

一次 PR 尽量只解决一个清晰问题。不要用 `git add -A` 无差别提交与本次修改无关的文件。
