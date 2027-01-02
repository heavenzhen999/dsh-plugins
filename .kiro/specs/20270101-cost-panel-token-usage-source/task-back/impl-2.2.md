---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要
- 新增 `packages/dsh-cost-panel/src/host/behaviors/usage-projection.ts`：`createProjectionReader(service)` 返回 `live(session)` / `cached(header)`，每次读取时惰性求值服务（启动后挂载可读）。
- 复用 `usage-fold.ts` 的 `FourBucketTotals` 作为 `TokenUsageView`（恰好四字段，不含 `reasoningTokens`），并导出 `ProjectionReading` / `ProjectionReader` / `ProjectionSnapshotLike` / `SessionProjectionsLike`；不重复定义四桶、不 import 宿主 d.ts。
- live 仅调用 `getProjections(session, ['tokenUsage'])`；缓存仅调用 `getProjectionsFromCache(header, ['tokenUsage'])`，不传 `acceptLowerFormatVersion`；不调用 `readSession` 或打开日志，不修改宿主快照（返回新建四桶对象）。
- 服务缺失/访问器返回 `undefined` 或 `null`/访问器抛错/方法缺失/方法抛错、`values.tokenUsage` 缺失或非对象、`meta.tokenUsage.error === true`、四桶任一缺失/非数字/负数/NaN/±Infinity、`asOfSeq` 缺失或非有限数一律返回 `undefined`，不向调用方抛错。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/usage-projection.spec.ts`（85 条）：覆盖正常 live/缓存读数、惰性求值、只读与零日志读取、全部降级分支、访问器返回 `null` 与 `TokenUsageView` 类型断言（无 `reasoningTokens`）。
- CONCERNS：包级 typecheck RC=2 的 11 个错误与全包测试 3 failed files / 32 failed 均为既知中间态旧文件（`usage-index.ts`、`usage-index.spec.ts`、`usage.spec.ts`、`rollup.spec.ts`），新模块与新测试 0 类型错误、聚焦 85/85 通过；未改 `tasks.md`、旧模块、其它包与规格，未 git commit。

## 证据明细
- 首轮 RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-projection.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed suite / 0 tests（`usage-projection.ts` 尚未创建，模块解析失败）｜ 日志 `task-back/impl-2.2.log`。
- 首轮 GREEN：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 83 passed（83）｜ 日志 `task-back/impl-2.2.log`。
- 评审整改 RED（类型断言先行）：`pnpm -C packages/dsh-cost-panel typecheck` ｜ RC=2 ｜ 新增测试在旧 `BucketTotals` 别名下报 2 个类型错误（`usage-projection.spec.ts` 的 `toEqualTypeOf` 约束含 `reasoningTokens` 与 `toHaveProperty` 失配），另 11 个为既知旧文件错误。
- 评审整改 GREEN：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 85 passed（85）；`pnpm exec oxlint --deny-warnings`（两新文件）｜ RC=0 ｜ 0 warnings / 0 errors。
- 包级 typecheck（整改后）：RC=2 ｜ 11 errors，全部位于既知中间态旧文件：`src/host/behaviors/usage-index.ts`（8）、`tests/host/behaviors/usage-index.spec.ts`（2）、`tests/host/behaviors/usage.spec.ts`（1）；输出中无 `usage-projection`，新模块与新测试 0 类型错误。
- 包级全量测试（整改后附加取证）：`pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` ｜ RC=1 ｜ 3 failed files / 90 passed（93），32 failed / 2232 passed（2264）；失败文件为 `tests/host/behaviors/usage-index.spec.ts`、`tests/host/behaviors/usage.spec.ts`、`tests/host/behaviors/rollup.spec.ts`，均为既知中间态，`usage-projection.spec.ts`（85 passed）包含在通过项内。
- 原始输出日志：`task-back/impl-2.2.log`（相对 spec 目录）。
