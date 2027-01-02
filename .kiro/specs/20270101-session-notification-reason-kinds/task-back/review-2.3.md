---
STATUS: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.md
---

## 变更摘要

- `dispatcher.ts`：`dispatch` 构造 `notify` 帧时按 `decision.reason !== undefined` 条件展开附带 `reason`，与 `reminder-engine.ts:165` 已提交写法一致；`play` 帧载荷/音量/声音分支未改。
- `dispatcher.spec.ts`：新增 2 例——带原因完成决定（`notify` 帧含 `reason:'error'`、`play` 帧精确等值且无 `reason`）、无原因决定（`kind:'question'` 帧保持旧形状、无 `reason` 键）。
- 既有 19 例未改：通道隔离、独立吞错、按 `occurrenceId` 有界去重、释放清空、音量降级均不回归。
- 未改 `system-notifier.ts`（原生端口透传属 2.4，`tasks.md:47-55` 的 `_Boundary: SystemNotifier_`），边界内完成。
- 无新增依赖、无新增配置/事件种类，未触碰 tasks.md 与 spec 其他文件，未提交。

## 证据明细

- 机械检查
  - 回归：复用 `task-back/impl-2.3.log`（`pnpm -C packages/dsh-session-notification test`，24 文件 / 492 用例全绿，起跑 23:22:55）。新鲜性：`dispatcher.ts` 末改 23:22:46、`dispatcher.spec.ts` 23:22:40，均早于证据产生，代码在证据之后无改动，故不重跑全量。
  - 自跑聚焦：`vitest run tests/host/behaviors/dispatcher.spec.ts --maxWorkers=1` → 21 passed，RC=0（`task-back/review-2.3.log`）。
  - 类型：`pnpm -C packages/dsh-session-notification typecheck` RC=0；`oxfmt --check` 两文件 RC=0。
  - 占位符：`TBD|TODO|FIXME|HACK|XXX` 改动两文件 0 命中。密钥：`api[_-]?key|secret|token|password` 0 命中。
  - 边界：`git status --porcelain` 仅 `dispatcher.ts`、`dispatcher.spec.ts`（+ 未跟踪 `task-back/impl-2.3.md`），WITHIN。
  - RED：`task-back/impl-2.3-red.log` RC=1，`21 tests | 1 failed`，失败项正是「带原因的完成决定」用例，断言缺 `reason`；时间序（RED 23:22:43 → 改码 23:22:46 → GREEN 23:22:55）自洽。
- 判断检查
  - 验收标准覆盖：带原因决定产出的 `notify` 帧含 `reason`，`play` 帧无 `reason` 字段（`toEqual` 精确等值同时锁住载荷与音量 55），无原因决定无 `reason` 键——三条可观察完成项全部有独立用例。
  - requirements 2.2 / 2.3 / 4.1 / 5.2：原因随既有 `notify` 帧下发（后续客户端桥与原生通道据此取正文）；5.2 的两路独立吞错仍由未改动的两处 `try/catch` 承担，对应用例仍在且绿。
  - design 一致性：与 `design.md` ReminderDispatcher「仅在 `decision.reason !== undefined` 附带」逐字对应；`play` 帧形状未动，`REMINDER_FRAME_VERSION`/端点/角色未变；`SystemNotifier.notify` 入参本就是完整帧，无需该文件改动即可把原因送到通知通道。
  - 测试真实性：移除该行改动即重新变红（RED 证据），非搭架子。
  - 错误处理：无新增失败路径；原因缺省时帧形状与旧版一致，旧客户端仍可解析。
- 非阻塞建议
  1. `expect(play.frames).toEqual([...])` 已包含键集比较，紧随其后的 `not.toHaveProperty('reason')` 冗余，可留作可读性说明。
  2. 「无原因决定」只取 `kind:'question'` 一例，`approval` 走同一代码路径未单独取例；如需穷举可补一例。
  3. `impl-2.3.log` 内未落 `RC=` 行，退出码结论来自回执正文；后续证据按命令输出门形态带 RC 更利于复核。
