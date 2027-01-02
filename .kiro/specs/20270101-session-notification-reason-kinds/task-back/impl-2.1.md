---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- `turnEndReasonOf` 返回类型改为共享 `TurnEndKind`，新增 `blocked` 原样归一分支；调用点（`onSessionEvent` 的 `turn/end`）保持不变。
- 只读 `reason.kind` 字符串；`completed`/`error`/`aborted`/`blocked` 原样返回，其余一律 `unknown`，不读取 `reason.reason`、`reason.error` 或其他载荷。
- 单测补齐：四类原样归一、`blocked` 新增、`max-tokens`/`interrupted`/`forked`/扩展值归 `unknown`、缺失与非对象/非字符串/空串归 `unknown` 不抛错、未知原因不阻断后续信号与其他会话。
- 既有载荷异常降级（缺失会话、缺 `data` 等）用例原样保留并通过。

## 证据明细

- RED：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1`，RC=1，`Tests 3 failed | 19 passed (22)`，失败均为 `blocked` 被归为 `unknown`（日志 `task-back/impl-2.1-red.log`）。
- 聚焦：同命令，RC=0，`Tests 22 passed (22)`（`task-back/impl-2.1-focused.log`）。
- 包全量：`pnpm -C packages/dsh-session-notification test`，RC=0，24 文件 / 470 用例全绿（`task-back/impl-2.1.log`）。
- 类型：`pnpm -C packages/dsh-session-notification typecheck`，RC=0（`task-back/impl-2.1-typecheck.log`）。
- 格式：`pnpm exec oxfmt --check` 两个改动文件，RC=0（All matched files use the correct format）。
