---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- 核对既有 `scripts/oxlint-plugin-dsh/index.mjs`：仅导入 46 个 `R-*.mjs` 规则模块并以条款编号作为 `rules` 键注册，默认导出 `{ meta: { name: 'dsh' }, rules }`；无内联规则实现、无文件/状态副作用，符合 PluginEntry 契约（需求 1.1、1.4、3.1、3.2；design PluginEntry / RuleModules）。
- 未发现需要修复的差异；未改动入口或规则文件，未暂存、未提交、未改 `tasks.md`（既有工作区改动保持原样）。
- 入口加载实测：规则文件数 46、入口导出键数 46、两侧集合一致（`sameSet: true`），无缺失模块（`missing: []`）、无孤立导出（`orphan: []`），46 条规则均为含 `meta` 与 `create` 的模块（`allRulesValid: true`）。
- 验证：`node scripts/check-standards.mjs` RC=0、`node scripts/check-repo.mjs` RC=0、`pnpm check:all` 9 项全过 RC=0。

## 证据明细

- 入口加载与 46 条集合核对：`task-back/impl-4.1.log` 的 `=== entry load & 46-key set check ===` 段（`ruleFileCount: 46`、`entryKeyCount: 46`、`sameSet: true`、`missing: []`、`orphan: []`、`allRulesValid: true`、`RC=0`）。
- 门禁结果：同文件 `=== node scripts/check-standards.mjs ===`（`RC=0`）、`=== node scripts/check-repo.mjs ===`（`RC=0`）、`=== pnpm check:all ===`（9 项 `lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build`，`RC=0`）。
