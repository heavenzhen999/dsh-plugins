## Review Verdict
- VERDICT: APPROVED
- TASK: 1.2
- MECHANICAL_RESULTS:
  - Tests: PASS — 聚焦 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/event-source.spec.ts --maxWorkers=1` RC=0，19 passed (19)；包级 suite 失败仅来自旧 `usage-index.ts`/旧 spec 对已移除辅助与 `snapshotEvents` 的引用，属任务说明认可的中间态
  - TBD/TODO grep: CLEAN（event-source.ts、event-source.spec.ts）
  - Secrets grep: CLEAN
  - Static checks: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=2，11 errors 全部在未改的旧消费方（usage-index.ts、usage-index.spec.ts、usage.spec.ts）；event-source.ts 与 event-source.spec.ts 无类型错误
  - Boundary: WITHIN — 仅 `packages/dsh-cost-panel/src/host/behaviors/event-source.ts`、新增 `packages/dsh-cost-panel/tests/host/behaviors/event-source.spec.ts`、`task-back/impl-1.2.md`；未改 tasks.md、未改其它源码、未提交
  - Boundary audit: CLEAN — 不 import 宿主 d.ts；`SessionLike` 已去掉 `snapshotEvents`；旧辅助 `usageOf`/`zeroBuckets`/`bucketsEqual`/`addBuckets`/`subtractBuckets`/`sourceOf` 已移除
  - RED phase: VERIFIED — impl-1.2.log 记录 RED 16 failed / 3 passed（`rawUsageOf is not a function` 等），GREEN 19 passed，RC=0
- FINDINGS:
  1. [FYI] `event-source.ts` 保留 `BucketTotals` / `SessionMessageLike` / `SessionSourceLike`；后两者供 `turn-usage` 的 routes 归因与事件形状复用，属宽松结构类型而非旧辅助。
  2. [FYI] `rawUsageOf` / `hasFinishChunk` 与宿主 `@deepseek-ai/dsh-token-meter@0.4.0-rc.2` 的 `usageOf` / `lastAssistantStreamChunk` 语义一致（`data.usage` 已给出含 null 时不回落 stream；`assistant/attempt` 取尾部 usage chunk；`llm/retry-started` 不产出样本）；`usageCountsOf` 必填/非法计数返回 `undefined`、cache 缺省或 null 归 0、reasoning 仅有限时出现，符合 design UsageEventFold 的样本校验规则。
  3. [FYI] 新增 `event-source.spec.ts` 未列于 design File Structure Plan 的测试清单，但属本模块自身单元测试且在 1.2 边界内，不构成越界。
- REMEDIATION: 无
- SUMMARY: 事件形状类型、v1/v2 统一样本抽取、finish chunk 判定与原始计数字段读取均按规格实现且测试真实覆盖，旧辅助与 snapshotEvents 依赖按任务移除，边界内无越界，批准通过。
