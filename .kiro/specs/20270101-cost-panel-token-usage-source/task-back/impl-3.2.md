---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要
- 修改 `packages/dsh-cost-panel/src/host/behaviors/usage-reader.ts`：delta 每次先算完整当前累计读数，再与上限 256 的 Map LRU 快照差分；快照仅存 `seqTo`、四桶、`reasoningState`、可选 `reasoningTokens`，读取刷新顺序、超限淘汰最久未使用项。
- 首次/基线缺失以 0 为基线（`seqFrom:0`、全日志窗口、reasoning 基线 `none`）；后续 `seqFrom=prev.seqTo+1`、`seqTo=当前 seqTo`，四桶取差；空窗口四桶与计数 0、`seqFrom>seqTo`、省略 reasoning。
- reasoning 差值仅在基线 `none`（含首次）且当前 `reported`、或当前与基线均 `reported` 时给出；当前未上报、基线 `unreported`、空窗口均省略，绝不填 0。
- 窗口内 `turns`/`steps`/`usageReports`/`reasoningReports` 对 `(prev.seqTo, 当前 seqTo]` 重新扫描（缺 seq 下标兜底）；`complete`/`gaps`/`completeTurns`/`excludedTurns` 沿用当前累计判据；delta 省略 `routes` 与 `reasoningRatio`。
- `read(id,{delta:false})` 与默认累计读取不写/不刷新/不消耗游标；每次 delta 写入或更新目标会话快照；后代/其他会话读取不推进目标游标；事件/采样异常不抛错。
- 修改 `packages/dsh-cost-panel/tests/host/behaviors/usage-reader.spec.ts`：保留既有 29 条，新增 15 条覆盖首次/后续/空窗口/基线缺失/空日志基线 none/reasoning 三态及省略/路由与比例省略/重复查询幂等/后代与其他会话不推进游标/异常不抛/>256 淘汰重置与 LRU 刷新/累计读不刷新 LRU。
- CONCERNS：包级 typecheck RC=2、11 errors 全部位于既知中间态旧文件（`src/host/behaviors/usage-index.ts` 8、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 1）；新模块与新测试 0 类型错误；未改 `tasks.md`、旧文件或其它包，未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-reader.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed file / 14 failed | 30 passed (44)（既有 29 条通过，新增 delta 行为失败；另 1 条「累计读不刷新 LRU」在实现前无 LRU 时平凡通过）｜ 日志 `task-back/impl-3.2.log`。
- GREEN：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 44 passed (44)。
- FINAL GREEN（oxfmt 格式化后）：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 44 passed (44)。
- 包级 typecheck：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 11 errors，全部位于既知中间态旧文件（`usage-index.ts` 8、`usage-index.spec.ts` 2、`usage.spec.ts` 1）；新模块与新测试 0 类型错误。
- lint/format：`pnpm exec oxfmt --write`（两文件）｜ RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（两文件）｜ RC=0。
- 原始输出日志：`task-back/impl-3.2.log`（相对 spec 目录；含 RED、GREEN、FINAL GREEN、TYPECHECK、FORMAT、LINT）。
