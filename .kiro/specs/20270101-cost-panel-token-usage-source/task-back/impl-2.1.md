---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要
- 新增 `packages/dsh-cost-panel/src/host/behaviors/usage-fold.ts`：按宿主 `tokenUsage` `stateVersion: 3` 语义实现 O(1) 四桶折叠（只保留最近 `(turn, step)` 槽；同键同值跳过、同键不同桶替换、不同键追加；`llm/retry-started` 与带 finish chunk 的 `assistant/attempt` 关槽）。
- 同模块新增 `summarizeUsageSamples`：窗口 `(minSeqExclusive, maxSeqInclusive]` 内统计 `usageReports`、可信 `reasoningReports`（有限且 `<= outputTokens`）、去重 `turns` 与 `steps`；缺 `seq` 或非有限时用数组下标兜底。
- 状态仅为常数个标量/最近槽变量，不保留按轮次/步骤的 Map 或事件副本；畸形/缺字段样本跳过不抛错；纯函数重复调用结果一致且不修改入参。
- 复用 `event-source.ts` 的宽松类型与 `rawUsageOf` / `hasFinishChunk` / `usageCountsOf` / `turnStepOf`，未重复定义事件形状，未 import 宿主 d.ts。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/usage-fold.spec.ts`（18 条）：覆盖 v1/v2 形状、同键同值/替换、retry 与 finish 两种关槽、宿主 `tokenUsage` wire view fixture、窗口样本统计与缺 seq 兜底、畸形事件、幂等、单槽状态。
- 未改旧 `usage-index` / `rollup` / `install` / `tools`、`tasks.md`、其它包与规格；未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-fold.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed suite，0 tests collected（`usage-fold.ts` 尚未创建，模块解析失败）｜ 日志 `task-back/impl-2.1.log`。
- GREEN：同一聚焦命令 ｜ RC=0 ｜ 1 passed file，18 passed（18）｜ 日志 `task-back/impl-2.1.log`。
- 包级 typecheck：`pnpm -C packages/dsh-cost-panel typecheck` ｜ RC=2 ｜ 11 errors，全部位于既有中间态文件：`src/host/behaviors/usage-index.ts`（8）、`tests/host/behaviors/usage-index.spec.ts`（2）、`tests/host/behaviors/usage.spec.ts`（1）；新模块与新测试 0 个类型错误。
- 包级全量测试（附加取证）：`pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` ｜ RC=1 ｜ 3 failed files / 89 passed（92），32 failed / 2147 passed（2179）；失败文件为 `tests/host/behaviors/usage-index.spec.ts`、`tests/host/behaviors/usage.spec.ts`、`tests/host/behaviors/rollup.spec.ts`，均为 1.2 已记录的旧中间态，`usage-fold.spec.ts` 在全量套件中通过；日志 `task-back/impl-2.1.log`。
