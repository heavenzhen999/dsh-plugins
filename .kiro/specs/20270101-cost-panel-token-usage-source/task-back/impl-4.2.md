---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要
- 重写 `packages/dsh-cost-panel/src/host/behaviors/rollup.ts`：依赖改为异步 `UsageReader`；`Rollup.read` 始终 resolve；`scope='session'` 直通 base 并剥离内部 `reasoningState`、不带 `subagents`。
- `scope='session-with-subagents'` 经枚举器 fail-open（抛错/畸形结果 → 空 ids + `complete:false` + warn 一次）；后代去重、跳过目标自身、一律以 `{delta:false}` 累计读取，不消耗游标。
- 可读后代按 `coverage.sources` 含 `projection`/`projection-cache`/`events` 判定；不可读后代不计入 `count`/桶/计数，向顶层与 `subagents.coverage.gaps` 加 `unreadable-descendant` 且 `complete:false`。
- 桶合并：四桶求和；`reasoningTokens` 仅当无参与者 `unreported` 且至少一个 `reported` 时求和（`none` 不阻塞）；顶层 `seqFrom`/`seqTo`/`turns`/`steps`/`routes` 只来自目标，`reasoningRatio` 按合并后条件重算。
- 覆盖合并：计数求和、`sources` 按固定枚举顺序去重并集、`gaps` 去重并集、`complete` 取与；`subagents.coverage.complete` 另要求枚举完整且全部后代可读完整并透传 `unresolvedParentId`；空后代 sources=[]、四桶 0 且无 reasoning。
- 重写 `packages/dsh-cost-panel/tests/host/behaviors/rollup.spec.ts`（23 条）：覆盖 scope 直通、冷/不可读后代、reasoning 三态、coverage 计数/sources/gaps/complete、枚举 complete:false/抛错/畸形 fail-open 与 `unresolvedParentId`、delta 只作用目标、顶层字段只来自目标、空后代与去重、输出无 `reasoningState`。
- CONCERNS：包级 typecheck 仍为既知中间态（20 errors，全部在未改旧文件：`usage-index.ts`、`host/index.ts`、`tools/session-usage.ts` 及相应旧 spec，由后续任务 4.3/4.4 承接）；本任务新 `rollup.ts`/`rollup.spec.ts` 0 类型错误；未改 `tasks.md`、未越界改其它文件、未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/rollup.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed file，23 failed（23）；失败原因为旧 `rollup.ts` 契约不满足新测试（异步读取器、覆盖度/枚举/reasoning 新语义）。
- GREEN（最终）：同一聚焦命令（实现及最终测试修正后）｜ RC=0 ｜ 1 passed file，23 passed（23）。中间两轮仅修正测试期望的桶算术错误并补齐测试替身类型，实现未改；历次输出保留在日志。
- TYPECHECK：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 20 errors，全部位于未改的既知中间态旧文件：`src/host/behaviors/usage-index.ts` 8、`src/host/index.ts` 4、`src/host/tools/session-usage.ts` 1、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2、`tests/host/tools/session-usage.spec.ts` 3；`src/host/behaviors/rollup.ts` 与 `tests/host/behaviors/rollup.spec.ts` 0 errors。
- FORMAT/LINT：`pnpm exec oxfmt --check packages/dsh-cost-panel/src/host/behaviors/rollup.ts packages/dsh-cost-panel/tests/host/behaviors/rollup.spec.ts` ｜ RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-cost-panel/src/host/behaviors/rollup.ts packages/dsh-cost-panel/tests/host/behaviors/rollup.spec.ts` ｜ RC=0。
- 原始输出日志：`task-back/impl-4.2.log`（相对 spec 目录；含 RED、GREEN 历次、TYPECHECK、FORMAT/LINT）。
