---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 1
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts`（新增，179 行）：通知桥边界——`EventSourceLike`（只含 `addEventListener('notify')` 与 `close`）、`NotificationLike`（`onclick` + 可选 `close`）、`NotificationBridgeOptions`（`endpoint?` / `openSession?` / `notificationFactory?` / `eventSourceFactory?`）、`NotificationBridge`（`start` / `dispose`）与 `createNotificationBridge`。连接地址缺省由 `reminderEventsEndpoint(NOTIFICATION_ROLE)` 构造，`NOTIFICATION_ROLE` 取自共享 `SINK_ROLES[1]`，文件内无 `?role=notify` 裸字面量。
- 能力与权限只读不请求：每帧先解析、再去重、再取全局 `Notification`（`typeof !== 'function'` 即视为不支持 → 静默返回），权限非 `granted`（含 `default` / `denied`）静默返回；`notificationFactory` 构造抛错也只吞掉本帧，不影响后续帧。全程无 `Notification.requestPermission` 调用（主动请求归设置卡）。
- 点击：`notification.onclick` 调注入的 `openSession(sessionId)`；未注入、返回 `false`、同步抛错、返回拒绝的 Promise 均忽略不报错（thenable 挂空拒绝处理，避免未处理拒绝）。
- 去重与卸载：`occurrenceId` 在本次连接内去重（先记后展示）；`start` 幂等（已有连接不再建），建连异常静默；`dispose` 幂等，关连接并清空去重集合。不读会话树、不判定任何开关、不 import host 文件。
- `packages/dsh-session-notification/src/shared/reminder-types.ts`（修改，12 增 2 删：8 行常量 + 模块首部一句改写）：新增 `NOTIFICATION_TITLE` 与 `NOTIFICATION_BODIES`（标题 `DeepSeek Harness`，正文按事件种类取 3.2 的固定文案），模块首部补「通知文案」一句。落共享层的原因见「未覆盖与风险」第 1 条。
- `packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts`（新增，311 行，18 例）：假连接 + 假全局通知构造面覆盖任务六项可观察完成，另加端点覆写、`default` 权限、注入构造面优先、构造失败静默、畸形帧忽略、同步/异步打开失败、`dispose` 幂等与重连后可再次展示。
- 未改 `client/index.ts`（4.3 接线）、未改宿主 `system-notifier.ts`、未改 `tasks.md`；无提交。

## 证据明细

目录：TDD 29–47 ｜ 需求映射 48–55 ｜ 设计对应 56–64 ｜ 未覆盖与风险 65–。

### TDD：标准 RED → GREEN

本任务无既有 flag 承载点（通知桥尚未被任何装配引用，运行时唯一入口在 `client/index.ts`，归 4.3），按标准 RED → GREEN 执行，未使用 Feature Flag Protocol。

RED（`task-back/impl-4.2-red.log`，实现之前只写了 spec 文件）：

```
$ pnpm -C packages/dsh-session-notification test
 ❯ tests/client/behaviors/notification-bridge.spec.ts (0 test)
 FAIL  tests/client/behaviors/notification-bridge.spec.ts
Error: Cannot find module '.../src/client/behaviors/notification-bridge.ts'
 Test Files  2 failed | 26 passed (28)
      Tests  1 failed | 463 passed (464)
```

失败原因是「被测行为整体缺失」：`createNotificationBridge` 与桥的类型面尚不存在，suite 停在 import 解析；另一处 failed 文件是既有 `settings.spec.tsx` 旧红（与本次改动无关，见下）。断言口径先写（角色地址、权限门禁、点击、去重、卸载），实现后逐条转绿。

GREEN 与最终验证（`task-back/impl-4.2.log` / `impl-4.2-typecheck.log` / `impl-4.2-repo.log`）：

```
$ pnpm -C packages/dsh-session-notification test        → RC=1
 ✓ tests/client/behaviors/notification-bridge.spec.ts (18 tests) 13ms
 Test Files  1 failed | 27 passed (28)
      Tests  1 failed | 481 passed (482)
  唯一红点：settings.spec.tsx「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」（改动前即红，4.3/5.1 承接）

$ pnpm -C packages/dsh-session-notification typecheck   → RC=0
$ node scripts/check/r-client/index.mjs                 → RC=0（扫描 8 项，check:client 通过）
```

包内除既有 settings 旧红外全绿：463 → 481 通过（+18 为本任务新增用例）。

### 需求映射

- 5.4（Web 端浏览器通知）：`show` 用全局 `Notification` 构造，标题/正文固定，点击回会话——`notification-bridge.ts:133-147`，用例「有权限时按事件种类展示通知」。
- 5.5（权限未授予或发送失败不阻断、不抛错）：权限非 `granted`、无能力、构造失败三条静默路径——`:135`、`:136-141`，用例「权限被拒绝时静默跳过且不报错」「权限尚未授予时静默跳过」「浏览器没有通知能力时静默跳过」「通知构造失败静默，不影响后续帧」。
- 5.6（点击跳转，会话不存在忽略）：`openQuietly` 吞同步异常并挂 Promise 拒绝处理——`:124-131`，用例「点击通知调用注入的会话打开能力」「会话打开返回 false 时忽略且不报错」「会话打开抛出同步错误时忽略且不报错」「会话打开返回拒绝的 Promise 时不产生未处理拒绝」「没有注入会话打开能力时点击不报错」。
- 8.4（无系统通知能力时静默跳过、不报错）：`resolveNotificationConstructor` 返回 null 即返回——`:91-94`，用例「浏览器没有通知能力时静默跳过」。
- 1.4（首帧基线不补发）：建连不触发任何通知，只处理连接后收到的帧，用例「用共享常量构造 role=notify 地址并只建一条连接」。

### 设计对应

- `NotificationBridgeOptions` / `NotificationBridge` 按 design「NotificationBridge」契约实现；`eventSourceFactory` 为与 4.1 对齐的测试注入项（design 未列，属同形态补充）。
- 端点：`reminderEventsEndpoint(SINK_ROLES[1])`，与 4.1 的 `SINK_ROLES[0]` 同源；角色顺序由 `shared/reminder-types.spec.ts` 的 `SINK_ROLES` 断言锁定。
- 帧形状按 `ReminderFrame` 的 `notify` 分支（`occurrenceId` / `sessionId` / `kind`），坏 JSON、非 `notify`、空 `sessionId`、越界 `kind` 一律丢弃。
- 不判断开关与静音：桥只消费宿主写来的帧，符合设计「不读会话树、不判定开关」。
- 文案不拼会话内容，只按 `kind` 取共享常量（对应 SystemNotifier 的「不包含消息正文与凭据」约束）。

## 未覆盖与风险

1. **共享层新增 2 个文案常量（越出 `NotificationBridge` 字面边界）**：`src/client/**` 受 `tests/client/i18n/copy-audit.spec.ts` 硬约束——client 源码中文字面量必须为 0 条、且分母硬钉 21，通知正文无法写进桥文件或字典（新增字典键会改分母）。design 的 SystemNotifier 条也写明「标题/正文由共享固定常量或宿主 locale 生成」，故落在 `shared/reminder-types.ts`（该文件在 copy-audit 扫描面之外，`src/shared/**` 属数据面）。若评审要求严格不越界，替代方案是把这两条常量挪进宿主侧再由 client 引用（会跨半区 import，不可行）或改 copy-audit 判面（属规则面改动），需上级裁决。
2. **文案与 3.2 宿主原生通知重复**：`system-notifier.ts:96-101` 有同值字面量；本任务边界内未改宿主文件，两份声明尚未收敛（收敛需改 3.2 已完成文件）。
3. **权限主动请求不在本桥**：桥只读 `Notification.permission`，`requestPermission` 归设置卡（5.x），本次未触碰。
4. **`dispose` 不关闭已展示通知**：按 design/任务口径只关连接与清去重（与 4.1 一致）。已展示通知在插件卸载后仍留在通知中心，点击仍走注入的打开能力。
5. **`default` 权限的取舍**：`permission === 'default'` 按「未授予」静默跳过（不弹权限框），已在用例中固化；若后续要「首帧触发权限请求」需改设置卡而非本桥。
6. **既有旧红**：`settings.spec.tsx` 的「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」在本任务改动前即失败（RED 日志同样出现），由 4.3 入口切换与 5.1 字段落地承接，本任务未修。
