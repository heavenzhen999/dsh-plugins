---
STATUS: DONE
TASK: 3.2
RC: 1
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 逐一核五套方案（deepseek / opencode-go / openrouter / command-code / open-design）：成功视图走 `okView(ctx.channelId, …)`，失败视图走 `failureView(ctx.channelId, …)` / `toFailure(ctx.channelId, …)`，`ctx.channelId` 由 registry 从 `binding.channelId` 注入——源码侧已无「以方案名署名」的缺口，本任务未改源码。
- 落点全在测试面：`tests/behaviors/balance/balance.spec.ts` 新增 describe「视图署名 = 绑定的通道（成功视图与失败视图）」，11 例。
- 判别通道取与方案名不同的 `<scheme>-2`（含需求点名的 `opencode-go-2`），方案同名通道会掩盖「取方案名」的回归。
- 五家各两例（200 成功 / 500 失败）：断言 `providerId === channelId` 且 `!== scheme`；open-design 走真实两跳（工作区识别 → 计费窗口）。
- 另 1 例钉 registry 自产的两类失败视图（`no-endpoint` / `no-credentials`）对五家同样以通道署名。
- 变异证据：registry.ts 四处把署名来源改回 `binding.scheme` → 新增 11 例全红，还原后全绿（`task-back/impl-3.2.mutation.log`）。
- 未触碰调度层（3.3）、候选（4.1）、client 文案（5.x）。

## 证据明细

- `pnpm -C packages/dsh-cost-panel test` → RC=1；`Test Files 24 failed | 49 passed (73)`、`Tests 157 failed | 1702 passed (1859)`；与派发基线逐项比对：new=0、gone=0（157 条红点全在调度层与路由面，3.3 / 4.x 承接）。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=2；`error TS` 77 条，与基线同数同源（`balance-scheduler.ts` 等 3.3 承接面）。
- `pnpm fmt` + `pnpm fmt:check` → RC=0。
- 新增用例全绿：`✓ <scheme>：成功视图的标识是通道 <scheme>-2，不是方案名` × 5、`✓ <scheme>：失败视图的标识同样是通道 *` × 5、registry 两类失败视图 1 例。
- 日志：`task-back/impl-3.2.log`（三道门全量）、`task-back/impl-3.2.mutation.log`（变异 diff + 变红输出 + 还原核验）。
