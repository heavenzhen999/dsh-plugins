---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.md
---

## 变更摘要

- 新增 `scripts/check/r-gov/r-gov-retired-annotation.mjs`：扫描 `docs/standards/*.md`（排除 README）的顶层非条款二级标题，识别标题行内或紧邻上一行的完整 `**状态：已作废**` 标注并报出文件、标注行与标题；不修改条款块解析与退休语义。
- 在 `scripts/check/r-gov/index.mjs` 注册新检查；新增 `scripts/rule-cases/r-gov-retired-annotation.cases.mjs`，分别覆盖标题行内与紧邻上方两种无主标注。
- 在 `docs/standards/10-规则治理与提交.md` 按名称排序新增 `R-GOV-RETIRED-ANNOTATION` 条款；在 `docs/规范维护.md` §2.6 补充非条款二级标题行内/紧邻上方的非法位置并指向该规则。

## 证据明细

- `pnpm check:gov`：RC=0（152 条规则；新增检查注册成功且规则头/条款/细则一致）
- `pnpm check:docs`：RC=0（扫描 12 项）
- `pnpm check:rule-cases`：RC=0（规则负例 111 个文件；两种位置各命中）
- `pnpm fmt:check`：RC=0（All matched files use the correct format）
- 现有标准无无主作废标注（`## 降级点登记` 等非条款标题零误报）；条款条目内作废语义未改动。
