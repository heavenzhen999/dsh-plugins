---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要
- `packages/dsh-cost-panel/src/host/behaviors/event-source.ts`：保留并整理 `SessionEventLike` / `SessionEventDataLike` / `StreamRecordLike` / `StreamChunkLike` / `UsageSampleLike` / `SessionSourceLike` / `SessionMessageLike` / `BucketTotals` 等宽松类型；`SessionLike` 去掉 `snapshotEvents`。
- 新增 `rawUsageOf`（`assistant/message` 的 `data.usage` 优先，否则与 `assistant/attempt` 一样取 `data.stream` 尾部 usage chunk）、`hasFinishChunk`（流内 finish chunk 判定）、`usageCountsOf`（原始 usage 计数字段读取与合法性校验）；保留 `turnStepOf`。
- 移除仅供旧逐槽累积/旧归因使用的 `usageOf`、`zeroBuckets`、`bucketsEqual`、`addBuckets`、`subtractBuckets`、`sourceOf`；未 import 宿主 d.ts。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/event-source.spec.ts`（19 条），覆盖 v1/v2/retry 事件形状、尾 chunk、finish 判定、原始计数与畸形输入。
- 未改 `usage-index.ts` / `rollup.ts` / `install.ts` / `tasks.md` / 其它包与规格，未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/event-source.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed file，16 failed / 3 passed（19），失败原因为新辅助尚未导出（`rawUsageOf is not a function` 等）。
- GREEN：同一聚焦命令 ｜ RC=0 ｜ 1 passed file，19 passed（19）。
- 包级类型检查：`pnpm -C packages/dsh-cost-panel typecheck` ｜ RC=2 ｜ 11 errors，全部位于未改的旧消费方：`src/host/behaviors/usage-index.ts`（引用已移除旧辅助 6 处 + `snapshotEvents` 2 处）、`tests/host/behaviors/usage-index.spec.ts`（2 处 `snapshotEvents`）、`tests/host/behaviors/usage.spec.ts`（1 处 `snapshotEvents`）；新模块与新测试无类型错误。
- 包级测试：`pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` ｜ RC=1 ｜ 3 failed files / 88 passed（91），32 failed / 2129 passed（2161）；失败文件为 `tests/host/behaviors/usage-index.spec.ts`、`tests/host/behaviors/usage.spec.ts`、`tests/host/behaviors/rollup.spec.ts`，均因旧 `usage-index.ts` 仍调用已移除辅助（异常被事件回调吞掉致读数缺失），属多任务规格已知中间态，由后续任务（2.1/4.1/5.2 等）承接；`event-source.spec.ts` 含在通过项内。
- 原始输出日志：`task-back/impl-1.2.log`（相对 spec 目录）。
