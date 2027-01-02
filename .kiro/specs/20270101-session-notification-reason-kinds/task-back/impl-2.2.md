---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `SessionRecord` 增加可选 `lastTurnKind`；`ingestTurnEnd` 先写该会话记录，再对 `aborted` / `error` / `blocked` 收敛其挂起请求，`completed` / `unknown` 不清。
- `emitCompleted` 先经 `takeTurnKind` 取走根最近原因（读取即清除，未读到按 `unknown`），`aborted` 只把候选置 `done` 且不调用 `emitDecision`，其余原因带 `reason` 发出完成决定。
- `emitDecision` 追加可选 `reason`，仅在非 `undefined` 时附带；事件开关、静音时段、系统提醒开关与重复规则不变，提问/授权决定形状不变。
- `applyRootActivity(rootId, true)` 清掉该根上一段原因，新一段不继承。
- 稳定窗口、等待子 Agent 结束、等待后台任务归零、30 秒超时四条路径共用同一判定。
- 单测新增「回合结束原因」分组 20 例（五类原因、最近覆盖、根重入清空、子会话不影响根、四类原因下挂起清/不清、等待与超时路径、三类门禁），既有 9 处完成决定断言补齐 `reason: 'unknown'`，并断言提问/授权决定不带 `reason`。

## 证据明细

- 改动文件：`packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`、`packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`（`git status --porcelain` 仅此两项）。
- RED：`task-back/impl-2.2-red.log` — `Tests 22 failed | 61 passed (83)`，RC=1；失败含五类原因、最近覆盖、根重入、等待/超时路径与既有补 `reason` 用例。
- GREEN（聚焦单文件）：`task-back/impl-2.2-focused.log` — `Tests 83 passed (83)`，RC=0。
- 包全量：`task-back/impl-2.2.log` — `Test Files 24 passed (24)` / `Tests 490 passed (490)`，RC=0。
- 包类型检查同批追加进 `task-back/impl-2.2.log`，`pnpm -C packages/dsh-session-notification typecheck` RC=0。
- 格式：`pnpm exec oxfmt --check` 两个改动文件 RC=0（All matched files use the correct format）。
