---
STATUS: APPROVED
TASK: 2.5
RC: 0
EVIDENCE: task-back/review-2.5.md
---

## 变更摘要

- `NotifyFrame` 增可选 `reason?: TurnEndKind`；`parseNotifyFrame` 的 `type`/`occurrenceId`/`sessionId`/`kind` 必需校验逐行保留，只在末尾按 `TURN_END_KINDS` 白名单收窄原因，非法值回落为无原因对象、整帧不丢。
- `show()` 正文改由共享 `notificationBodyOf(frame.kind, frame.reason)` 解析；标题、权限检查、构造失败静默、点击 `openQuietly`、`occurrenceId` 去重、`dispose` 清空与连接语义均为未改动的原行。
- 单测新增 7 例（成功/出错/阻塞正文、旧形状帧无 `reason`、非法值不丢帧、`aborted`/`unknown` 回退、提问/授权不因原因改正文），既有 18 例一字未改。
- 改动面严格两文件，未越界、未提交、未动 tasks.md、未读宿主会话状态投影。

## 证据明细

- 机械检查：`TBD/TODO/FIXME/HACK/XXX` grep 无命中；密钥模式 grep 仅命中测试数据字面量 `"reason":"max-tokens"`（非法原因用例，非凭据）。
- 静态：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`；`TURN_END_KINDS` 为值导入、`TurnEndKind` 为 type 导入，无 type-only 当值用。
- 聚焦：`pnpm -C packages/dsh-session-notification exec vitest run tests/client/behaviors/notification-bridge.spec.ts --maxWorkers=1` → `FOCUS_RC=0`，`Tests 25 passed (25)`。日志 `task-back/review-2.5.log`。
- 全量证据复用：`task-back/impl-2.5.log` `Test Files 24 passed (24)` / `Tests 505 passed (505)`、`RC=0`；两改动文件 mtime 23:36 与证据同时刻，其后无改动，按「新鲜」判据有效，故不重跑全量。
- RED：`task-back/impl-2.5-red.log` → `2 failed | 23 passed (25)`，差异 `expected '会话已完成' to be '会话出错'` / `to be '会话被阻塞'`，与验收标准直接相关（正文映射缺失），非笔误型失败。
- 需求对照：2.2 / 2.3（出错「会话出错」、阻塞「会话被阻塞」，成功沿用「会话已完成」）、4.1（客户端通道走同一共享函数；原生通道 `system-notifier.ts:191` 亦走 `notificationBodyOf`，两路同源）、4.3（标题仍取 `NOTIFICATION_TITLE`，正文仅固定文案）、4.5（缺原因与 `reason:42` 非字符串均降级且两帧都展示）、4.6（内存旧形状帧 `{"type":"notify",...}` 无 `reason` 仍显示完成文案）、4.7（权限/点击/构造失败静默用例未改且绿）、5.2（`isTurnEndKind` 对非字符串只返回 false，不抛错、不影响后续帧）。
- 设计对照：`NotifyFrame` 契约与 `parseNotifyFrame` 断言与 design.md:406/417-423/460 逐条一致；`notificationBodyOf` 语义与 Data Models 正文映射表（design.md:443-448）一致；未新增状态字段、去重仍只按 `occurrenceId`。
- 边界审计：`git diff HEAD --stat` 仅 `src/client/behaviors/notification-bridge.ts`、`tests/client/behaviors/notification-bridge.spec.ts`；新增依赖只有共享模块（Allowed Dependencies），client 侧 `completionUnread|completionFailed|sessionStatus` grep 无命中，无隐藏宿主耦合、无跨边界协作。
- 发现（均不阻塞）：
  - FYI — 7 例新增单测中 5 例（旧帧、非法值、`aborted`/`unknown` 回退、提问/授权）在实现前即通过：旧解析器本就把未知额外字段忽略，故它们是 4.5/4.6「行为不变」的回归护栏，判别力集中在出错/阻塞两例。与实现者 CONCERNS 一致，符合 design.md:426 把回退钉为不变行为的口径。
  - FYI — `isTurnEndKind` 与 `isEventKind` 形状重复；design.md:430 明确要求「在 `parseNotifyFrame` 末尾按白名单收窄」，不提取通用守卫符合最小改动，不构成偏离。
- 结论：机械检查全通过，方案落在已批准边界内，验收标准逐条有可观察行为与断言支撑。
