---
name: indesign-cli
description: 当用户需要把已经确认的固定分页 HTML 转换为 InDesign，构建或核查 INDD/IDML/PDF，编辑现有 INDD，填充既有 InDesign 模板，或从 InDesign 反向导出作者包时使用。
---

# InDesign 出版与演示文稿

## 选择路线

- 建筑方案仍在素材、逻辑或大纲讨论阶段：先使用 `architecture-report-planner`。
- HTML 尚未生成、仍在审阅批注或未确认：使用 `html-presentation-authoring`；用户确认 HTML 后再返回本 Skill。
- 把已确认 HTML 构建为 INDD/IDML/PDF：读取 [HTML 到 InDesign](references/html-authoring.md)。
- 编辑现有 INDD：读取 [直接编辑 InDesign](references/direct-indesign-editing.md)。小型单一修改使用原子工具，稍长的编辑使用脚本。
- 使用现成 INDD 模板填充文字和图片：读取 [填充 InDesign 模板](references/template-filling.md)。
- 现有 INDD 需要大幅重构：先反向导出作者包，交给 `html-presentation-authoring` 修改和确认，再重新构建。
- 命令不存在、版本过旧或环境异常：读取 [安装与更新](references/installation-and-update.md)。

## 通用规则

- 公司成品统一使用 `indesign-cli-agent`。
- 调用工具前先运行 `tool schema <tool_id>`；复杂参数写入 UTF-8 JSON，再用 `--args-file` 传入。
- 不关闭或覆盖用户已经打开的文档；需要改原文件时先确认，默认另存新文件。
- NAS 素材使用主机名 UNC 原位引用；只有用户要求可移动交付包或工具明确需要时才复制。
- HTML 构建前必须重新运行 InDesign 专属严格 lint；共用 HTML 核查不能替代目标核查。
- 只有工具结果 `ok: true` 且 `verified: true` 才能把 INDD/PDF/IDML 作为正式成品交付。
- 失败时按错误中的页面、对象、字段或文件修改作者源码；不把“命令执行过”当作完成，不对未修改输入机械重试。
