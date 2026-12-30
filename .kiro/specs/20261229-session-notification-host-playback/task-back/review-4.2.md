---
STATUS: APPROVED
TASK: 4.2
RC: 1
EVIDENCE: task-back/review-4.2.log
---

## 变更摘要

- 三处改动：新增 `src/client/behaviors/notification-bridge.ts`（179 行）、新增 `tests/client/behaviors/notification-bridge.spec.ts`（311 行 / 18 例）、修改 `src/shared/reminder-types.ts`（+10 −2）。
- 桥按 4.1 同形态：`SINK_ROLES[1]` 取 role、`reminderEventsEndpoint` 拼地址（无裸 `?role=notify`），`start`/`dispose` 幂等，帧逐字段收窄后按 `occurrenceId` 去重。
- 验收六项全部落到用例：role=notify 单连接、有权限按 kind 展示、denied/default/无能力/构造抛错四条静默、点击调 `openSession(sessionId)`（false / 同步抛错 / Promise 拒绝 / 未注入均不抛）、重复帧只处理一次、卸载关连接并清去重。
- 判定：六项可观察完成均满足；共享文案落点属边界溢出但为 design 许可口径（见下第 2 条），不构成阻塞。
- 越界与风险（逐条核对实现者 CONCERNS 后的结论）：
  1. **共享层新增文案常量：越界成立，不阻塞**。`src/shared/reminder-types.ts` 不在 `_Boundary: NotificationBridge` 的文件面内；但改动是 10 行纯声明（2 个常量 + 模块首部一句），无逻辑、无跨半区 import、无隐藏依赖，且 design L494 明写「标题/正文由共享固定常量或宿主 locale 生成」，属已批准的可选落点。
  2. **实现者给出的理由不成立（需更正，非阻塞）**：报告称「新增字典键会改分母 → 无法写进字典」。事实是 `copy-audit.spec.ts` 的 `collectSources()` 显式跳过 `src/client/i18n/`，且分母用例注释原文为「新增文案键会让分母变大：同步改这里的期望值」，即门户允许加键。真实约束是 i18n 模块没有面向非组件代码的 `t`、design 的 `NotificationBridgeOptions` 不含 locale——这是 design 自身两处口径并存（File Structure L136「i18n 通知文案键」 vs L494「共享固定常量」）造成的取舍，不是门禁阻塞。
  3. **文案两份未收敛**：`shared/reminder-types.ts:79-87` 与 `host/behaviors/system-notifier.ts:95-101` 同值双份、无一致性用例；3.2 面不在本任务边界，收敛须另立任务登记，本任务不应擅自改宿主。
  4. **英文化缺口**：共享常量只有中文，en locale 用户见到中文系统通知；design L161 期望 i18n 键中英齐备。宿主原生通道（3.2，已批准）同为中文，故本次口径一致，作后续项。
  5. **测试自证式**：spec 从实现同一模块 import `NOTIFICATION_BODIES` / `NOTIFICATION_TITLE` 再断言，改文案测试仍绿，「固定文案」未被守住；`completed` 正文也只经此间接覆盖。
  6. **两条已声明未测路径**：`start()` 建连抛错、`dispose()` 早于 `start()`；点击后陈旧回调亦未覆盖。均属补充用例级别。
- 跨边界契约已核对通过：`host/behaviors/event-stream.ts:58` 写 `event: ${frame.type}`，故客户端 `addEventListener('notify')` 能收到；帧字段（occurrenceId/sessionId/kind）与 spec 的 `ReminderFrame` notify 分支一致；`event: ping` 心跳不进本桥。`src/client/**` 未 import host 文件。

## 证据明细

机械检查（本评审自行执行，命令原文见 `task-back/review-4.2.log`）：

- 测试：FAIL `pnpm -C packages/dsh-session-notification test` → RC=1，`Test Files 1 failed | 27 passed`，`Tests 1 failed | 481 passed`。唯一红点 `settings.spec.tsx:734`「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」：实际 `getConfig()` 缺 `quietHours` / `repeatIntervalMinutes` / `systemNotification` / `waitForBackground` / `waitForSubagents` 五键，`CONFIG_DEFAULTS` 已含。本任务 diff 未触及 `client/index.ts` 与 config（`git status` 仅 3 个文件），实现前 `impl-4.2-red.log` 已有同一条红 → 判定既有红，4.3 / 5.1 承接；本任务 18 例全绿（463 → 481）。
- 占位标记：CLEAN（三个改动文件 grep `TBD|TODO|FIXME|HACK|XXX` 0 条）。
- 密钥：CLEAN（`api key|token|secret|password` 0 条）。
- 静态检查：PASS（`pnpm typecheck` RC=0；`node scripts/check/r-client/index.mjs` RC=0，8 项通过）。
- 边界：WITHIN（新文件与用例在 `_Boundary: NotificationBridge` 面内）/ 溢出 1 处：`src/shared/reminder-types.ts`（+10 −2，纯常量，理由见摘要第 1、2 条）。
- 边界审计：无跨相邻边界的新隐藏依赖；客户端未 import host；宿主侧文件零改动（3.2 文案未被收敛属已知债务）。
- RED 阶段：VERIFIED（`task-back/impl-4.2-red.log`：`Cannot find module '.../src/client/behaviors/notification-bridge.ts'`，实现前 suite 停在 import 解析；同日志可见 settings 旧红）。
- 需求一致性：5.4 → `show()` 经全局 `Notification` 展示（`:133-147`）；5.5 → 权限非 `granted` / 无能力 / 构造抛错三条静默（`:135`、`:136-141`）；5.6 → `openQuietly` 吞同步异常并挂 Promise 拒绝（`:124-131`）；8.4 → `resolveNotificationConstructor` 为 null 即返回（`:91-94`）；1.4 → 建连不弹历史帧（用例 `:98-108`）。
- design 一致性：`NotificationBridgeOptions` / `NotificationBridge` 契约落在 design 描述面；`endpoint?` 可选与 `eventSourceFactory` 注入是 4.1 已确立的同形态补充（4.1 `playback-bridge.ts` 同写法），非静默替换。

未通过项：无（唯一红为既有、且不属本任务承接）。
