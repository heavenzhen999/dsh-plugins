---
STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.log
---

## 变更摘要
- `packages/dsh-cost-panel/src/host/index.ts`：`sessionQuery` 本地结构面扩展可选 `readSession` / `filterSessions`；新增 `projectionsSeam()`（`ctx.get('sessionProjections')` 每次惰性现取）、live 会话查找、`resolveHeader`（live header 优先，其次 `filterSessions` 按 id 取首个 header）、`readLog`（`readSession` 返回归一为 `{header, events}`，失败/缺失降级 undefined）seams。
- `traceSession` 后代枚举包装保留并 fail-open：抛错/畸形 → `{ids:[], complete:false}` 且 `warn` 一次，不抛出；`complete:false` 时透传 `unresolvedParentId`。
- 用 `installActiveSessionTracker({ on: hostOn })` 替换 `installUsageIndex`；`resolveCurrentSessionId` 保持「活跃会话 id → live 列表末尾 id → ''」。
- 用 `createUsageReader(seams)` 与 `createRollup({index: reader, enumerator: descendantEnumerator, logger})` 接入工具 `read` 依赖；`inject` 仍为 `['webServer','tools','sessionQuery']`，注册顺序仍 `session_usage` → `cost_route_pick`，`cost_route_pick` 与路由/调度器装配未改。
- 组合根与生产 `src`（旧 `usage-index.ts` 除外，其删除归 5.2）不再引用 `installUsageIndex` / `createUsageIndex` / `UsageIndexContext` / `snapshotEvents`；旧 `usage-index.ts` 导入移除。
- `tests/host/behaviors/apply.spec.ts`：更新生产接线断言并新增装配级测试（活跃会话优先于 live 列表末尾、`sessionProjections` 惰性现取、`filterSessions` header + 缓存投影、`readSession` 事件流路径经真实 `validateJsonSchemaValue` 新 schema、`traceSession` 抛错/畸形 fail-open 与 `unresolvedParentId` 透传、`readSession`/`filterSessions` 缺失或抛错降级不抛）；M2 用例改为新 schema 的读数替身并修正类型。
- 未改 tasks.md、未 git commit、未改其它包/规格/生产模块。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/apply.spec.ts --maxWorkers=1` ｜ RC=1 ｜ `Test Files 1 failed (1)`，`Tests 38 failed | 2 passed (40)`（旧组合根仍调用已移除的 `installUsageIndex`，新接线缺失）；原始输出见 `task-back/impl-4.4.log` 的 `=== RED ===` 段。
- GREEN（最终）：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/apply.spec.ts tests/host/tools/session-usage.spec.ts tests/host/behaviors/install.spec.ts tests/host/behaviors/rollup.spec.ts --maxWorkers=1` ｜ RC=0 ｜ `Test Files 4 passed (4)`，`Tests 94 passed (94)`（其中 apply.spec 40 条）。
- TYPECHECK（最终）：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 仅剩既知旧文件中间态错误 12 条：`src/host/behaviors/usage-index.ts` 8、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2；`src/host/index.ts` 与 `tests/host/behaviors/apply.spec.ts` 0 errors。
- FORMAT：`pnpm exec oxfmt --check packages/dsh-cost-panel/src/host/index.ts packages/dsh-cost-panel/tests/host/behaviors/apply.spec.ts` ｜ RC=0。
- LINT：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-cost-panel/src/host/index.ts packages/dsh-cost-panel/tests/host/behaviors/apply.spec.ts` ｜ RC=0。
- 旧引用扫描：`packages/dsh-cost-panel/src` 除 `usage-index.ts` 自身外无 `installUsageIndex` / `createUsageIndex` / `UsageIndexContext` / `snapshotEvents`。
- 原始输出日志：`task-back/impl-4.4.log`（相对 spec 目录；含 RED、GREEN、FINAL/FINAL2 各段与 RC）。
