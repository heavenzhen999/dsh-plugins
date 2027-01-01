---
STATUS: READY_FOR_REVIEW
TASK: 9.1
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.1.log
---

# 任务 9.1 实现报告：系统通知按会话标题生成正文并保留回落

## 变更摘要

- `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`：
  - `SystemNotifierOptions` 增加可选 `resolveSessionTitle`，新增 `SessionTitleResolver` 类型；`NativeNotifierPort.notify` 与原生适配输入增加可选 `sessionTitle?: string`。
  - `createSystemNotifier.notify(frame)` 在入口按 `frame.sessionId` 调用 `resolveSessionTitle` 一次；上游帧自带的 `sessionTitle` 不进入出站帧或原生输入，出站只用本次解析结果；解析抛错、非字符串、空串、仅空白按 `undefined`（无标题）处理，不阻断通知。
  - 解析结果经共享 `normalizeNotificationTitle` 规范化；有标题时向客户端发送带 `sessionTitle` 的 notify 帧，客户端写入失败/无连接时把同一 `sessionTitle` 传入原生端口一次；无标题时 notify 帧与原生输入都不带该键。既有点击导航、权限/可用性判断、失败静默与释放行为保持不变。
  - `createNativeNotifier` 接收并规范化 `sessionTitle`，`defaultText` 改为 `NOTIFICATION_TITLE` + 共享 `notificationBody(kind, sessionTitle)`；三类事件有标题时正文为共享模板，无标题/空标题回落 `NOTIFICATION_BODIES[kind]`。
  - 原生平台命令安全：osascript 沿用 `\` → `\\`、`"` → `\"` 转义；PowerShell 新增 `powershellQuoted`，先把 U+2018/U+2019/U+201A/U+201B 四类弯单引号归一为 ASCII `'` 再双写（`''`），避免 PowerShell 以弯单引号截断 `CreateTextNode('...')` 注入；命令参数仍由固定模板、规范化文案与参数数组构成。
  - `NativeNotifierOverrides.text` 扩展为接收事件种类与规范化标题（旧单参实现仍兼容）。
- `packages/dsh-session-notification/tests/host/behaviors/system-notifier.spec.ts`（31 → 46 例）：
  - 标题注入：有标题帧带本次解析结果且解析一次；忽略上游帧同名标题；无标题/空串/仅空白不带标题且不沿用上游标题；解析抛错按无标题投递且不外抛；解析结果规范化；客户端失败回退原生携带同一标题；无客户端且解析抛错时原生按无标题投递。
  - 标题解析失败与声音隔离：用真实 `createReminderDispatcher` + `PlaybackHub` 断言解析抛错时 play 帧字段与分派结果不变，通知仍按无标题投递。
  - 原生平台：Electron 三类事件分别覆盖有标题与无标题固定正文/固定标题位；命令桥三类事件有标题正文与固定标题位；terminal-notifier 参数完整断言；osascript 引号/反斜杠转义期望并显式断言原始标题与未转义正文未原样进入命令；PowerShell 覆盖 ASCII 单引号双写与四类弯单引号（U+2018/U+2019/U+201A/U+201B）归一后双写、原始标题与弯引号不进入命令；notify-send 独立参数；标题换行/控制字符先折叠。
- 边界：仅修改上述 2 个文件；未改 `shared`、`session-title.ts`、`signal-source`、`reminder-engine`、`host/index.ts`、`dispatcher`、客户端与 `tasks.md`；未提交、未创建无关文件。`host/index.ts` 的注入接线由 9.3 承接。

## 证据明细

- 初次 RED（实现前）：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.1-red.log`，`Tests 13 failed | 31 passed (44)`，`RED_VITEST_RC=1`；失败均为标题未解析/未传入、原生正文回退固定文案、转义期望未命中，非笔误。
- 整改 RED（PowerShell 弯单引号修复前）：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.1-remediation-red.log`，新增 `PowerShell 把四类弯单引号归一为 ASCII 单引号并双写` 用例失败，`Tests 1 failed | 45 passed (46)`，`REMEDIATION_RED_VITEST_RC=1`；用例按 `.toContain("CreateTextNode('...''...')")` 断言拒绝原始弯引号命令。
- 单文件验证（整改后）：`Tests 46 passed (46)`，`SINGLE_SPEC_RC=0`。
- 全包测试：`pnpm -C packages/dsh-session-notification test` → `Test Files 25 passed (25)`，`Tests 516 passed (516)`，`FULL_TEST_RC=0`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`。
- oxlint：`pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/host/behaviors/system-notifier.ts packages/dsh-session-notification/tests/host/behaviors/system-notifier.spec.ts` → `Found 0 warnings and 0 errors.`，`OXLINT_RC=0`。
- 需求对照：5.1/5.4/5.5/5.7/8.4 既有无页面/失败静默/客户端优先→原生回退行为保留；5.8 notify 帧与原生输入携带会话标题、三类事件正文展示标题；5.9 无标题/解析失败回落固定文案仍投递；5.10 标题解析只在通知路径，真实分派测试断言 play 帧不变；5.11 只有规范化标题进入通知内容，正文只由共享模板与标题构成，不读取消息正文/凭据/日志。
- 设计对照：`SystemNotifier` 契约（`SessionTitleResolver`、`SystemNotifierOptions.resolveSessionTitle`、`NativeNotifierPort.notify` 可选 `sessionTitle`）、Responsibilities 的解析时机/文案回落/通道兼容、Implementation Notes 的规范化与转义均落实；解析入口只调用一次、不缓存、不写回判定状态。PowerShell 弯引号归一在 `powershellQuoted` 内完成，仍在 SystemNotifier 文件边界。
- 完整日志与退出码见交付日志 `.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.1.log`（含初次 RED、整改 RED、单文件、全包、typecheck、oxlint 全部输出）。
- 整改复核点：原评审阻断项 PowerShell 仅双写 ASCII `'` 的弯单引号注入已修复；四类弯单引号归一为 ASCII `'` 后双写，测试负例断言归一后转义正文进入命令、原始标题不进入命令且命令不含 U+2018–U+201B；osascript 用例新增原始标题/正文不入命令断言；Electron 无标题路径补齐三类事件循环。
- CONCERNS：完整端到端（真实宿主 `sessions`/`sessionTitle` fake ctx、播放与通知同时到达的 9.4 集成）仍由 9.4 承接；本边界内已用真实分派器与集线器证明标题解析失败不改变 play 帧与分派，且通知失败不外抛、不阻碍调用方。`host/index.ts` 尚未创建 `SessionTitleLookup` 并注入，属 9.3。
