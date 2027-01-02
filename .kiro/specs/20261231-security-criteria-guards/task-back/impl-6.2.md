---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- `scripts/rule-cases/r-pkg-entry-index-file.cases.mjs` 为 `PACKAGE` 补充合法根入口 `src/index.ts`，并新增一行多声明符负例 `export const inject = [], extra = 2`，同时提供合法的 `inject`、`apply`、`Config`，使第二声明符 `extra` 成为唯一目标违规。
- `docs/todo/20261206-S1范围重算.md` 更新 A15① 与 A17：A15① 改记已覆盖（`package-path` 分支），A17 改记已核实覆盖（`exportedValueDeclarations()` 逐声明符读取），落点改为现行脚本与负例路径；删除已不存在的 `check-repo.mjs` / `facadeValueExports()` 依据。

## 证据明细

- `pnpm check:pkg`：RC=0（扫描 25 项）
- `pnpm check:docs`：RC=0（扫描 12 项）
- `pnpm check:rule-cases`：RC=0（规则负例 111 个文件；多声明符 fixture 命中）
- `pnpm fmt:check`：RC=0
- `pnpm lint`：RC=0（作为同批前序门禁结果）
