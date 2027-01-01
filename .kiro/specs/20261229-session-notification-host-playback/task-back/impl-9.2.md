---
STATUS: READY_FOR_REVIEW
TASK: 9.2
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.2.log
---

# 任务 9.2 实现报告：客户端通知桥按标题正文展示并兼容旧帧

## 变更摘要

- `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts`：
  - 正文来源从直接取 `NOTIFICATION_BODIES[kind]` 改为调用共享 `notificationBody(frame.kind, frame.sessionTitle)`；通知标题位仍固定为共享 `NOTIFICATION_TITLE`；本文件不再持有或拼接任何正文模板字符串。
  - `NotifyFrame` 增加可选 `sessionTitle?: string`；`parseNotifyFrame` 仅在字段为字符串时保留标题，字段缺失或非字符串一律按 `undefined` 处理且不丢弃整帧（旧宿主无该字段的帧照常展示固定文案）。
  - `show` 仍先检查全局 `Notification` 能力与 `permission === 'granted'`，构造失败静默返回；空标题由共享 `notificationBody` 回落 `NOTIFICATION_BODIES[kind]`，桥不读取、不推导、不规范化会话标题，标题缺失不跳过通知。
  - 权限请求时机、点击回调 `openSession(sessionId)` 及同步异常/false/拒绝 Promise 忽略、occurrence 去重、连接关闭与去重清空、启动/卸载幂等行为保持不变；模块头 JSDoc 同步说明标题与共享正文来源。
- `packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts`（18 → 25 例）：
  - 新增「通知标题与正文」用例组：带标题的 completed / question / approval 三类帧断言固定标题与共享 `notificationBody(kind, title)` 正文且不等于固定文案；无标题的旧三类帧断言回落共享固定文案；空标题帧断言仍展示通知并回落固定文案。
  - `notifyFrame` 测试辅助函数增加可选 `sessionTitle` 参数（未传时不写该键，模拟旧帧）。
  - 既有权限 `granted`/`denied`/`default`、无通知能力、注入工厂优先、工厂构造失败静默且不影响后续帧、畸形/非通知帧忽略、点击回会话（成功/false/同步抛错/拒绝 Promise/无回调）、occurrence 去重、卸载清理用例全部保留并通过。
- 边界：仅修改上述 2 个文件；未改 shared、host、PlaybackBridge 或客户端其他文件，未改 tasks.md，未提交，未创建无关文件。

## 证据明细

- 初次 RED（实现前）：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.2-red.log`，`Tests 3 failed | 22 passed (25)`，`RED_VITEST_RC=1`；失败用例均为三类事件「带标题正文」：期望 `notificationBody(kind, '修复登录流程')`，实际仍为固定文案 `会话正在等待你的回答` 等，失败原因与功能缺失一致。
- 单文件验证（实现后）：`pnpm -C packages/dsh-session-notification exec vitest run tests/client/behaviors/notification-bridge.spec.ts --maxWorkers=1` → `Test Files 1 passed (1)`，`Tests 25 passed (25)`，`SINGLE_SPEC_RC=0`。
- 全包测试：`pnpm -C packages/dsh-session-notification test` → `Test Files 25 passed (25)`，`Tests 523 passed (523)`，`FULL_TEST_RC=0`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`。
- oxlint：`pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts` → `Found 0 warnings and 0 errors.`，`OXLINT_RC=0`。
- 需求对照：5.4 浏览器/Electron 通知展示不变；5.5 权限/构造失败静默不抛；5.6 点击调用 `openSession(sessionId)`、失败忽略；5.8 三类事件带标题时正文来自共享模板、标题位固定；5.9 无标题/旧帧/空标题仍展示且回落固定文案；5.11 正文只由共享 `notificationBody` 与帧内可选标题构成，不读取消息正文或凭据；8.4 无通知能力时静默跳过不抛错且不影响其他通道（通知桥不参与声音路径）。
- 设计对照：`NotificationBridge` 契约的 `notify` 帧可选 `sessionTitle`、标题固定 `NOTIFICATION_TITLE`、正文调用 `notificationBody(frame.kind, frame.sessionTitle)`、旧帧回落后显示固定文案、桥不读取或推导标题、不因标题缺失跳过通知，均按 design.md 落实；共享 `notificationBody` 为唯一文案源，源码与测试均未复制模板字符串。
- 完整日志与退出码见交付日志 `.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.2.log`（含初次 RED、单文件、全包、typecheck、oxlint 全部输出）。
- CONCERNS：无。标题解析与 notify 帧 `sessionTitle` 的宿主侧注入属 9.1/9.3，端到端标题回流与播放/通知并行由 9.4 集成覆盖；本任务边界内通过注入带标题帧验证客户端展示契约。
