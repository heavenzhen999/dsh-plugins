---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

## 变更摘要

- `scripts/rule-cases/r-docs-comment-references.cases.mjs` 与 `scripts/rule-cases/r-docs-comment-references-style.cases.mjs` 各新增一条 `dsh-cost-panel/src/shared/config.ts` 跨包短名注释负例，仅制造 `package-path` 目标违规。
- `docs/standards/04-文档与注释.md` 的 `R-DOCS-COMMENT-REFERENCES` 格式细则补充跨包路径须写 `packages/<包>/...`、短名 `dsh-<包>/...` 属非全路径；同步 `scripts/oxlint-plugin-dsh/r-docs-comment-references.mjs` 规则头条款文字，不改既有判据实现。

## 证据明细

- `pnpm lint`：RC=0（TS 注释短名负例命中 `R-DOCS-COMMENT-REFERENCES`）
- `pnpm check:docs`：RC=0（样式注释短名负例命中 `R-DOCS-COMMENT-REFERENCES-STYLE`）
- `pnpm check:rule-cases`：RC=0（规则负例 111 个文件；新增跨包短名 fixture 命中）
- `pnpm check:gov`：RC=0（152 条规则；规则头与条款逐字一致）
- `pnpm fmt:check`：RC=0
