---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要

- `NativeNotifierPort.notify` 入参扩为 `{ sessionId; kind; reason? }`，`NativeNotifierOverrides.text` 扩为 `(kind, reason?) => NotificationText`。
- 缺省文案函数改为 `notificationBodyOf(kind, reason)`，标题恒取 `NOTIFICATION_TITLE`；Electron 与平台命令桥仍共用同一 `NotificationText`。
- `createSystemNotifier.notify(frame)` 把 `frame.reason` 透传给原生端口（缺省为 `undefined`，由共享解析回退完成文案）。
- 能力探测、Electron 优先、命令桥、点击导航、失败静默与权限语义未改；未新增依赖或配置。
- 单测新增 4 例（帧原因透传、三原因正文与固定标题、缺省/unknown/aborted 回退、覆盖函数收到原因、无客户端时原生回退一致），既有 30 例全绿。

## 证据明细

- RED（先失败）：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/system-notifier.spec.ts --maxWorkers=1` → RC=1，`Tests 4 failed | 30 passed (34)`；失败为断言差异 `- "reason": "error"` 缺失与正文仍为完成文案，属功能缺失而非笔误。日志 `task-back/impl-2.4-red.log`。
- GREEN（聚焦）：同命令 → RC=0，`Test Files 1 passed (1)`，`Tests 34 passed (34)`。日志 `task-back/impl-2.4-focused.log`。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，`Test Files 24 passed (24)`，`Tests 498 passed (498)`。日志 `task-back/impl-2.4.log`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck`（`tsc --noEmit`）→ RC=0，输出已追加至 `task-back/impl-2.4.log`。
- 格式：`pnpm exec oxfmt --check <两个改动文件>` → RC=0（All matched files use the correct format）。
- 改动面：`packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`、`packages/dsh-session-notification/tests/host/behaviors/system-notifier.spec.ts`；`git status --porcelain` 仅这两个文件。
- 需求对照：2.2 / 2.3（出错、阻塞各自固定文案，成功沿用完成文案）、4.1（原生通道按归类取文案）、4.3（标题固定、正文仅固定文案，断言精确等值故不含会话内容）、4.4（原生回退与共享解析一致：用例直接与 `notificationBodyOf` 比对）、4.7（点击导航、权限与失败静默用例未改且全绿）、5.2（异常仍静默吞掉，两路互不影响）。
- 设计对照：design.md `Components and Interfaces · SystemNotifier`（含 Implementation Notes 与 `NativeNotifierPort` 契约）、`SharedReminderTypes`（`notificationBodyOf` / 固定正文与标题）、`Data Models`（通知正文映射表）、`Error Handling`、`Testing Strategy · SystemNotifier`。
- 上游确认：`ReminderDispatcher` 侧未改动，仅确认 `notify` 帧可携带可选 `reason`；未触碰 shared 类型、signal-source、reminder-engine、dispatcher、notification-bridge 与文档。
