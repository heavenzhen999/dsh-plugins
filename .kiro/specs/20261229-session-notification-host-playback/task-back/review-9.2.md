---
STATUS: APPROVED
TASK: 9.2
RC: 0
EVIDENCE: task-back/review-9.2.log
---

## 审查依据

对照 `requirements.md` 5.4、5.5、5.6、5.8、5.9、5.11、8.4；`design.md` 的 `NotificationBridge`、`ReminderProtocol`（`NOTIFICATION_TITLE` / `notificationBody`）、Data Models（`ReminderFrame` / `NotificationTitle`）、Error Handling、Testing Strategy（`notification-bridge.spec.ts`）；`tasks.md` 任务 9.2 与 `_Boundary: NotificationBridge_`。实测：

- 真实 `git diff`：仅 `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts`（+10/-5）与 `tests/client/behaviors/notification-bridge.spec.ts`（+63/-2）改动；另有未跟踪的 `task-back/impl-9.2.md`。shared、host、PlaybackBridge、tests 其他文件、`tasks.md` 均未改动。边界内。
- 源码：`NotifyFrame` 增可选 `sessionTitle?`；`parseNotifyFrame` 仅在 `frame.sessionTitle` 为字符串时保留，否则按 `undefined` 处理且不丢帧（旧帧、缺失、非字符串均不跳过通知）；`show` 用 `createNotification(NOTIFICATION_TITLE, { body: notificationBody(frame.kind, frame.sessionTitle) })`，标题位固定、正文唯一来源为共享 `notificationBody`，文件内无任何模板字符串、不读取/不推导标题、不 import host。空串与缺失由共享 `notificationBody` 回落 `NOTIFICATION_BODIES[kind]`。权限只读（`permission !== 'granted'` 静默返回）、构造失败 catch 静默、点击回调 `openQuietly(frame.sessionId)` 吞同步/异步/false 失败、occurrence 去重、`dispose` 关连接并清空去重，均未改动。
- 测试（18 → 25 例）：新增「通知标题与正文」组，覆盖 completed/question/approval 三类带标题帧的固定标题与 `notificationBody(kind, title)` 正文（并断言不等于固定文案，可捕获标题未透传）、三类无标题旧帧回落固定文案、空标题帧仍展示并回落；既有权限 granted/denied/default、无能力、注入工厂优先、工厂构造失败后续帧不回归、非通知/畸形帧/未知 kind/空 sessionId 忽略、点击成功/false/同步抛错/拒绝 Promise/无回调、occurrence 去重、卸载清理与重连去重用例全部保留并通过。**未发现阻塞问题。**
- 机械验证（均 RC=0）：单文件 25/25 通过；全包 25 files / 523 tests 通过；typecheck 通过；oxlint 0 warnings / 0 errors；`node scripts/check/r-client/index.mjs` 通过（8 项）。占位标记与密钥 grep 均为 CLEAN。
- RED 证据：`task-back/impl-9.2-red.log` 显示实现前 3 failed / 22 passed（三类带标题用例失败：期望带标题文案、实得固定文案），失败与功能缺失直接对应；实现后单文件 25/25 通过。RED 有效。

## 发现

- 无 Critical / Important 阻塞项。
- Suggestion（非阻塞）：`parseNotifyFrame` 对 `sessionTitle` 为非字符串（如 `null`/数字）按 `undefined` 回落且不丢帧，该分支未被显式用例覆盖；行为与「标题缺失不跳过通知」一致，可不改。
- FYI：标题规范化（控制字符、空白、限长）属 `SessionTitleLookup`（9.1）职责，桥按设计不做读取/推导/规范化；端到端标题回流由 9.4 覆盖。

## 总结

任务 9.2 在 NotificationBridge 边界内按 design 用共享 `notificationBody` 与固定 `NOTIFICATION_TITLE` 生成通知正文，兼容旧帧/无标题/空标题回落且不跳过通知，权限、点击、去重、生命周期不变，测试与全部门禁通过。
