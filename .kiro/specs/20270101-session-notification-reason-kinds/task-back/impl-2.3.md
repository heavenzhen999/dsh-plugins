---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- `dispatcher.ts`：`dispatch` 构造 `notify` 帧时仅在 `decision.reason !== undefined` 附带 `reason`（沿用引擎 `emitDecision` 的条件展开写法）；`play` 帧载荷、音量、顺序不变。
- `SystemNotifier.notify` 入参本就是完整 `notify` 帧，故直接整帧透传，未改 `system-notifier.ts`（原生端口透传由 2.4 承接）。
- 新增 2 个分派器单测：带原因决定（通知帧含 `reason`、播放帧无 `reason`）、无原因决定（提问帧保持旧形状、无 `reason` 键）。
- 既有 19 个分派器/集线器用例未改且全绿：通道隔离、独立吞错、有界去重、释放清空均不回归。

## 证据明细

- RED：`task-back/impl-2.3-red.log`，RC=1，`Tests 1 failed | 20 passed (21)`；失败断言 `expected [ { type: 'notify', …(3) } ] to deeply equal [ { type: 'notify', …(4) } ]`（缺 `reason`）。
- GREEN 聚焦：`task-back/impl-2.3-focused.log`，RC=0，`tests/host/behaviors/dispatcher.spec.ts (21 tests)` 全绿。
- 包全量：`task-back/impl-2.3.log`，`pnpm -C packages/dsh-session-notification test` RC=0，24 文件 / 492 用例全绿。
- 类型检查：同上日志追加，`pnpm -C packages/dsh-session-notification typecheck` RC=0。
- 格式：`pnpm exec oxfmt --check` 两处改动文件 RC=0。
- 工作区：`git status --porcelain` 仅 2 个允许文件（dispatcher.ts / dispatcher.spec.ts），未 commit。
