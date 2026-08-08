# HTML 到 InDesign

## 前提

固定分页 HTML 的创作、页面比例、图片裁切、人工批注、通用核查和用户确认由相邻 Skill `html-presentation-authoring` 负责。只有用户明确确认的作者包才能进入本流程。

## 专属预检

把参数写入 UTF-8 `lint.args.json`：

```json
{"package":"<author-root>/deck.config.json","strict":true}
```

```powershell
indesign-cli-agent tool schema html.authoring_lint
indesign-cli-agent tool call html.authoring_lint --args-file lint.args.json
```

读取全部错误、警告、`compatibility.summary` 和 `compatibility.messages`：

- `normalized`：本次转换可安全理解；长期维护时可把 `suggestedFix` 回写作者源码。
- `blocked > 0` 或 lint error：按页面、对象、`suggestedFix` 和 `ruleRef` 修改作者源码，重新组装并确认受影响页面。
- 伪元素、复杂 SVG、clip/mask/filter、多色渐变、透明边框图形和不明确的多资源 wrapper 不得让转换器猜测。

## 正式构建

把参数写入 UTF-8 `build.args.json`：

```json
{"package":"<author-root>/deck.config.json","outDir":"<output-dir>","outputBaseName":"presentation","mode":"final"}
```

```powershell
indesign-cli-agent tool schema html.build_indesign
indesign-cli-agent tool call html.build_indesign --args-file build.args.json --timeout-ms 900000
```

正式构建会再次严格检查作者包，生成真实 InDesign 文档，并核对页面、对象、文字、资源和协议事实。只有返回 `verified: true` 才交付 INDD/PDF/IDML。

`mode: "draft"` 跳过真实文档核对，只能作为未验证草稿。

## 反向导出

```json
{"indd":"<input.indd>","outDir":"<reverse-dir>","mode":"structured","assetPolicy":"reference"}
```

```powershell
indesign-cli-agent tool schema html.reverse_export
indesign-cli-agent tool call html.reverse_export --args-file reverse.args.json --timeout-ms 900000
```

反向作者包需要交给 `html-presentation-authoring` 审阅、修改和重新确认。只报告工具实际返回的结果，不自行宣称无损。
