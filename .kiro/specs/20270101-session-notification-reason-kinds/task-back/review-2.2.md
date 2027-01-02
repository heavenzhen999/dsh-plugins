---
STATUS: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.md
---

## 变更摘要

- `reminder-engine.ts`（+39/−16）：`SessionRecord` 增可选 `lastTurnKind`；`ingestTurnEnd` 先写该会话自身记录，再对 `aborted`/`error`/`blocked` 收敛其挂起，`completed`/`unknown` 不清。
- `takeTurnKind` 读根记录并清除、缺省 `unknown`；`emitCompleted` 在 `aborted` 只置 `done`/`armed=false` 且不调用 `emitDecision`，其余原因带 `reason` 发 `completed`。
- `emitDecision` 增可选 `reason`，仅非 `undefined` 时附带；提问/授权决定形状不变；门禁与重复规则未动。
- `applyRootActivity(rootId, true)` 清该根上一段原因；稳定窗口、等待子 Agent、后台任务归零、30 秒超时四条路径共用同一判定。
- `reminder-engine.spec.ts`（+267/−16）：新增「回合结束原因」分组 20 例；既有 9 处完成断言补 `reason:'unknown'`，`turnEnd` 辅助函数联合补 `blocked`。
- 未触碰 `signal-source.ts`、`dispatcher.ts`、`system-notifier.ts`、`notification-bridge.ts`、`scaffold.spec.ts`、`host-playback-notification.spec.ts`；无新增配置项/事件种类/等待参数，未读写 `sessionStatus` 投影。

## 证据明细

- 边界：`git status --porcelain` 仅 `reminder-engine.ts`、`reminder-engine.spec.ts`（另有本回执 `impl-2.2.md` 未跟踪），与 `_Boundary: ReminderEngine_` 一致，无越界。
- 回归（复用落盘证据，代码在证据之后未改动：src mtime 23:16:53 ≤ 全量日志 mtime 23:16:57）：`task-back/impl-2.2.log` = `Test Files 24 passed` / `Tests 490 passed`，RC=0；聚焦 `impl-2.2-focused.log` = `83 passed`。
- RED：`task-back/impl-2.2-red.log`（tests mtime 23:16:23 < 日志 23:16:28）`Tests 22 failed | 61 passed (83)`，失败集合含五类原因、最近覆盖、根重入、等待/超时路径与既有补 `reason` 用例。
- 独立复核（本轮）：`task-back/review-2.2.log` — `pnpm -C packages/dsh-session-notification typecheck` RC=0；`oxfmt --check` 两文件 RC=0。
- 占位标记：改动文件 `TBD|TODO|FIXME|HACK|XXX` 0 匹配；凭据模式 0 匹配。
- 需求核对：1.6（多次 turnEnd 覆盖 → 测试「按最近一次归类」）、1.7（子会话记录不参与 → 「子 Agent 的结束原因不作为主会话根的归类」+「终态原因不清理主会话挂起」）、2.1–2.3（带 reason 的 completed 各一次）、2.4/4.2（中止 0 决定、1 小时后 tick 仍 0）、2.5（unknown 仍发 completed）、2.6（完成开关关闭/静音时段/系统开关关闭三例，静音后不补发）、2.7（diff 无新配置/事件）、3.1（三类终态 retire + 停重复）、3.2（completed/unknown 保留）、3.3（unknown 不清不恢复）、5.1/5.2（unknown 不抛错、引擎 try/catch 未改）、5.3（无 `sessionStatus`/`completionUnread`/`completionFailed` 读取）。
- 设计核对：与 design.md §Components/ReminderEngine（含 Implementation Notes）逐条一致——原因写在 `signal.sessionId` 记录、`retirePending` 按该会话、`applyRootActivity(true)` 清段、`emitCompleted` 为唯一新判定点且 `aborted` 进门前静默、`emitDecision` 只增可选参数；未引入新组件或依赖方向变化。
- 测试质量：`toMatchObject` 断言含 `kind`/`sessionId`/`reason`，`aborted` 断言用 `toHaveLength(0)`；`not.toHaveProperty('reason')` 覆盖提问/授权决定；删除行仅为旧完成断言与 `turnEnd` 辅助函数签名，无期望放宽。
- FYI（非阻塞，不要求整改）：`ingestSnapshot` 只同步 `rootRunning`，纯快照由运行转闲的极端路径不会清 `lastTurnKind`；design 已把清理点定为 `applyRootActivity` 并在 §Implementation Notes 风险里接受晚到原因，故按设计实现处理。
- Suggestion（非阻塞）：测试辅助 `turnEnd` 内联了原因联合字面量，可改用 `shared/reminder-types.ts` 的 `TurnEndKind` 以免值域漂移。
