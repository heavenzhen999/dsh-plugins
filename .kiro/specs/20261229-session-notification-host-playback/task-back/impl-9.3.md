---
STATUS: READY_FOR_REVIEW
TASK: 9.3
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.3.log
---

# 任务 9.3 实现报告：宿主组合根接入标题读取

## 变更摘要

- `packages/dsh-session-notification/src/host/index.ts`：
  - 在 `ctx.effect` 内创建 `createSessionTitleLookup(ctx as unknown as SessionTitleLookupContext)`，并把 `resolveSessionTitle: (sessionId) => titleLookup.resolve(sessionId)` 注入 `createSystemNotifier`，与 `createNativeNotifier`、`createSessionNavigation` 处于同一 effect 生命周期。
  - 标题查询不新增订阅、定时器或依赖注入项（`inject` 仍为 `['webServer']`）；effect disposer 中既有的 `notifier.dispose()` 先于 `hub.dispose()` 执行，释放后通知通道不再调用标题解析，查询实例随闭包一起释放。
  - 标题服务缺席或读取失败由 `SessionTitleLookup.resolve` 返回 `undefined`，`SystemNotifier` 按无标题继续投递并回落固定文案；无标题路径不阻断通知、不抛错。上游其余组件与共享类型未改。
- `packages/dsh-session-notification/tests/host/routes/host-entry.spec.ts`（12 → 26 例）：
  - `makeHost` 支持可选 `sessions` / `sessionTitle` 服务，经 fake `ctx.get(name)` 暴露，便于在组合根层观测标题读取；新增 `makeTitleServices` 记录按会话与快照读取次数并可模拟抛错，新增 `applyHost` 装配辅助与 `EVENT_TRIGGERS` 三类事件（completed / question / approval）触发序列。
  - 新增「宿主组合根：会话标题注入」用例组（14 例）：三类事件的通知帧带经规范化后的当前会话标题且仅在投递时各读取一次；标题服务缺席时三类事件仍发送且无 `sessionTitle`（由共享 `notificationBody` 回落固定文案）；`sessions.get` 与 `sessionTitle.get` 抛错时三类事件仍发送并回落固定文案；卸载后推进事件与时钟不再读取标题、不再产出通知；卸载后二次装配只有一套路由与订阅，一次通知只读取一次标题。
  - 既有路由注册、单播、配置热更新、重入与卸载清理用例全部保留并通过；未改动 9.1/8.4 的单元测试文件（`system-notifier.spec.ts`、`session-title.spec.ts`、`reminder-types.spec.ts`），未越界改 `host-playback-notification.spec.ts`（属 9.4 集成测试）。
- 边界：仅修改上述 2 个源码/测试文件及本任务 `task-back/impl-9.3*.{md,log}`；未改 shared、signal-source、reminder-engine、session-title、system-notifier、dispatcher、routes、客户端，未改 tasks.md，未提交，未创建无关文件。

## 证据明细

- 初次 RED（实现前）：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.3-red.log`，`Tests 5 failed | 21 passed (26)`，`RED_VITEST_RC=1`；失败用例为三类事件「有标题时通知帧携带规范化后的当前会话标题」、卸载后不再读取标题、二次装配只读取一次标题，失败原因为通知帧缺 `sessionTitle` / 标题服务未被调用，与功能缺失一致（缺失与抛错回落用例因仅断言无标题行为而通过）。
- 单文件验证（实现后）：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/routes/host-entry.spec.ts --maxWorkers=1` → `Test Files 1 passed (1)`，`Tests 26 passed (26)`，`SINGLE_SPEC_RC=0`。
- 全包测试：`pnpm -C packages/dsh-session-notification test` → `Test Files 25 passed (25)`，`Tests 537 passed (537)`，`FULL_TEST_RC=0`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`。
- oxlint：`pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/host/index.ts packages/dsh-session-notification/tests/host/routes/host-entry.spec.ts` → `Found 0 warnings and 0 errors.`，`OXLINT_RC=0`。
- 需求对照：5.8 组合根把标题查询注入通知通道，三类事件通知带当前会话标题且规范化后单行输出；5.9 标题服务缺席或读取抛错时仍发送通知并按共享 `notificationBody` 回落固定文案，不抛错不阻断；5.11 组合根只传递规范化标题，不读取消息正文或凭据（读取面仍限定为 `sessions.get` 与 `sessionTitle.get().title`）；8.4 无标题能力时通知通道照常工作，且标题接线未触及声音路径。
- 设计对照：`host/index.ts` 在 `ctx.effect` 内创建 `SessionTitleLookup` 并注入 `createSystemNotifier({ resolveSessionTitle })`，effect 释放后不再调用，与 design.md `SessionTitleLookup` / `SystemNotifier` Implementation Notes 及 `File Structure Plan` 一致；测试覆盖 Testing Strategy 的宿主装配条目与标题端到端中的缺失/读取失败分支。
- 完整日志与退出码见交付日志 `.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.3.log`（含初次 RED、单文件、全包、typecheck、oxlint 全部输出）。
- CONCERNS：无。端到端标题回流与声音并行的集成断言由 9.4 承接。
