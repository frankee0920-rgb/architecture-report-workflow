# Repository guidance for Codex

- Treat the four folders under `skills/` as independent, composable skills sharing one workflow contract.
- Keep upstream narrative decisions in `architecture-report-planner` and shared fixed-page HTML rules in `html-presentation-authoring`.
- Keep InDesign-only behavior in `indesign-cli` and PowerPoint-only behavior in `powerpoint-cli`.
- Do not rasterize an entire slide as the implementation of editable PowerPoint output.
- When changing a `SKILL.md`, keep YAML frontmatter limited to `name` and `description`.
- Use `apply_patch` for text edits. Preserve user changes and avoid broad destructive commands.
- Run `scripts/validate.ps1` before committing. Run representative end-to-end target tests when changing conversion scripts.
- Do not commit generated presentations, PDFs, user assets, credentials, commercial fonts, or machine-specific runtime folders.
- Keep public documentation bilingual where practical; Chinese is the primary project language.
