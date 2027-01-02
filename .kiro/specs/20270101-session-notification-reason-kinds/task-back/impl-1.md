---
STATUS: READY_FOR_REVIEW
TASK: 1
RC: 0
EVIDENCE: task-back/impl-1.md
---
## 变更摘要
- 新增 `TURN_END_KINDS` / `TurnEndKind` 五值域；`HostSignal.turnEnd.reason` 改用它，`ReminderDecision.reason?` 与 `notify` 帧 `reason?` 为可选，`play` 帧不变。
- 新增 `NOTIFICATION_OUTCOME_BODIES` 与 `notificationBodyOf`；`NOTIFICATION_BODIES.completed` 复用同一常量，标题/端点/角色/事件名/帧版本不变。
- 单测补齐五值域、原因字段类型面、成功/出错/阻塞/缺省/未知正文与既有正文不回归。

## 证据明细
- RED_PHASE_OUTPUT: task-back/impl-1-red.log RC=1，8 failed | 16 passed，失败全来自新用例（缺 `TURN_END_KINDS` / `NOTIFICATION_OUTCOME_BODIES` / `notificationBodyOf`）。
- TESTS_RUN: 聚焦 task-back/impl-1-focused.log RC=0 24/24；包全量 task-back/impl-1.log RC=0 24 文件 467 测试全绿；类型检查 task-back/impl-1-typecheck.log RC=0。
