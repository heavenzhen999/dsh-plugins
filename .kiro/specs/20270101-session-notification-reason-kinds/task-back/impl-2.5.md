---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.md
---

## 变更摘要

- `NotifyFrame` 增加可选 `reason: TurnEndKind`；`parseNotifyFrame` 保留既有必需字段校验，原因只按 `TURN_END_KINDS` 白名单收窄。
- 非法或非字符串原因只忽略该字段，整帧照常展示；缺原因、`unknown`、`aborted` 与非法值回退「会话已完成」。
- `show()` 正文改由共享 `notificationBodyOf(frame.kind, frame.reason)` 解析，标题仍为 `NOTIFICATION_TITLE`。
- 未删改权限检查、构造失败静默、点击 `openQuietly`、`occurrenceId` 去重与 `dispose` 清空；不新增状态字段、不读宿主会话状态投影。
- 单测新增 7 例（三原因正文、旧帧形状、非法原因不丢帧、中止/unknown 回退、提问/授权不因原因改正文），既有 18 例未改且全绿。

## 证据明细

- RED（先失败）：`pnpm -C packages/dsh-session-notification exec vitest run tests/client/behaviors/notification-bridge.spec.ts --maxWorkers=1` → RC=1，`Tests 2 failed | 23 passed (25)`；断言差异 `expected '会话已完成' to be '会话出错'` / `to be '会话被阻塞'`，属正文映射缺失而非笔误。日志 `task-back/impl-2.5-red.log`。
- GREEN（聚焦）：同命令 → RC=0，`Test Files 1 passed (1)`，`Tests 25 passed (25)`。日志 `task-back/impl-2.5-focused.log`。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，`Test Files 24 passed (24)`，`Tests 505 passed (505)`。日志 `task-back/impl-2.5.log`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → RC=0，输出追加至 `task-back/impl-2.5.log`。
- 格式：`pnpm exec oxfmt --check <两个改动文件>` → RC=0（首次检查命中一处折行差异，`oxfmt` 就地格式化后复检通过）。
- 改动面：`packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts`、`packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts`；`git status --porcelain` 仅这两个文件（`task-back/*.log` 被 `.gitignore` 的 `*.log` 忽略）。
- 需求对照：2.2 / 2.3（出错、阻塞正文分别表明结果，成功沿用完成文案）、4.1（客户端通道按归类取文案）、4.3（标题固定、正文只取固定文案，断言精确等值故不含会话内容）、4.5（缺原因与非法原因均按完成文案降级且不丢帧）、4.6（内存旧形状帧无 `reason` 仍按既有完成文案展示）、4.7（权限、点击跳转与失败静默用例未改且全绿）、5.2（原因解析不抛错，不阻断其他帧）、5.3（不读 `completionUnread` / `completionFailed` 投影，桥内无任何会话状态读取）。
- 设计对照：design.md `Overview`、`Boundary Commitments`、`Components and Interfaces · NotificationBridge`（含 `NotifyFrame` 契约与 Implementation Notes）、`SharedReminderTypes`（`TURN_END_KINDS` / `notificationBodyOf`）、`Data Models`（`NotifyFrame` 校验与事件流帧兼容规则）、`Error Handling`、`Testing Strategy · NotificationBridge`。
- 边界遵守：未改 tasks.md、未提交、未改 shared 类型 / host 侧 / 其他 client 文件与文档。
