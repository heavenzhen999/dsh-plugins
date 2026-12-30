---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.2.log
---

# 任务 2.2 实现报告：完成候选与等待状态机

## 变更摘要

- **新增 `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`**（371 行）：按 design 的 `ReminderEngine` 契约导出 `TimerPort` / `ReminderEngineOptions` / `ReminderEngine` 与工厂 `createReminderEngine(options)`，复用 2.1 的 `HostSignal` / `HostSessionMeta` 与 1.4 的 `SETTLE_MS` / `TREE_SETTLE_MS` / `BACKGROUND_WAIT_TIMEOUT_MS` / `createOccurrenceId`（`shared/reminder-types.ts`、`signal-source.ts`、`host/index.ts` 均未改）。
  - 状态机：每个 `origin === 'main'` 的会话为一个根，`RootState.phase` 取 `idle | settling | waiting | done`。根由忙转闲（且本段空闲里**根自身**跑过，`armed`）才开稳定窗口：`hasDescendant && waitForSubagents ? TREE_SETTLE_MS : SETTLE_MS`；窗口到期重查仍空闲才进入等待或发出一次 `ReminderDecision{kind:'completed', sessionId:根}`。子 Agent 自身忙闲不建立候选（`armed` 不置位），对应「子 Agent 自身状态静默」。
  - 等待：`waitingSubagents` = 开关开且有后代仍运行；`waitingJobs` = 开关开且该根自身后台计数 > 0；两者并行检查，任一仍成立就留在 `waiting`，都不成立即发出。后台等待从窗口到期起算 30 秒，超时只丢后台条件（`jobsTimedOut`）并在无子 Agent 等待时强制发出，不缩短子 Agent 等待。
  - 取消与去重：根重新运行即清两个计时并把候选退回 `idle`（`armed` 保留，下次空闲重开窗口）；发出后进 `done` 且 `armed=false`，同一段空闲不再发。
  - 降级：`jobsAvailable=false` 或计数缺失读作 0（不额外等待）；子会话缺父归属不并入本树；父链成环按已访问集合收敛；`readConfig()` 与 `emit()` 抛错都在引擎内吞掉。
  - 计时：稳定窗口、后台截止全部走注入的 `TimerPort`（`now/setTimer/clearTimer`），`tick()` 按 `now()` 推进已到期判定，`dispose()` 清空全部计时并幂等。`handleConfigChange()` 为最小骨架：配置每次判定现取、不持副本，故只留空实现与说明（重算/重排由 2.4 接入）。
- **新增 `tests/host/behaviors/reminder-engine.spec.ts`**（22 条用例 + 伪计时器/伪宿主装配）：稳定窗口（250 / 1200、窗口内子 Agent 结束、窗口内重新忙）、同一空闲段只发一次、两种等待开关、后台超时（含「超时不缩短子 Agent 等待」「tick 驱动超时」）、等待期重新运行取消与计时器清理、首帧基线（快照空闲不补发、仅子 Agent 变动静默）、信息缺失（无后代不延长、缺父归属不并入、后台不可用不等待）、`dispose` 清理、配置变更通知不打断窗口。
- **无 Feature Flag**：本任务无对应的既有开关承载点——引擎判定是行为逻辑，配置面五项 volatile 字段已在 1.5 落地且任务卡未要求开关；`host/index.ts` 装配属后续任务，当前引擎对宿主不可见。故按标准 RED→GREEN 落地，不加临时 flag。

## 证据明细

### RED（实现之前，同为 22 条用例）

`impl-2.2-red.log`：`npx vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` → RC=1，
`Error: Cannot find module '../../../src/host/behaviors/reminder-engine.ts' imported from .../reminder-engine.spec.ts`，
`Test Files 1 failed (1)` / `Tests no tests`（实现文件尚不存在，符合「功能缺失」的预期失败）。

说明：首轮 RED 于 21:19:25 跑出同一失败，但随后 GREEN 复跑同一文件时覆盖了该日志；为留下可核对的文件证据，把实现临时移出后以同一 spec 复现该失败（21:20:25，`impl-2.2-red.log`），随即还原实现（仍为 371 行）。GREEN 单文件日志见 `impl-2.2-green-single.log`（`Tests 22 passed (22)`）。

### GREEN（实现之后）

- 单文件：`npx vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` → `Tests 22 passed (22)`（`impl-2.2-green-single.log`）。
- 包内全量（`impl-2.2.log`）：`Tests 1 failed | 366 passed (367)`。唯一失败是既有 1.2 旧红 `tests/client/components/settings/settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5） > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`（由 4.3/5.1 承接）；新增 22 条全绿。

### 门禁（`impl-2.2.log`）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test` | 1 | `Test Files 1 failed \| 22 passed (23)`；`Tests 1 failed \| 366 passed (367)`，唯一失败为上述既有旧红 |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 无输出 |
| `node scripts/check/r-host/index.mjs` | 0 | `check:host通过（扫描 6 项）` |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <本次两文件>` | 0 | `Found 0 warnings and 0 errors.`（额外自查，非任务卡命令） |

### 需求与设计对照

| 验收点 | 用例 | 实现点 |
| --- | --- | --- |
| 稳定窗口 250ms / 1200ms，到期重查仍空闲才继续 | 稳定窗口 5 条 | `armSettle` → `expireSettle` 重查 `rootRunning` |
| 等待子 Agent 开关两种行为、全部结束后发一次 | 等待子 Agent 2 条 | `descendantRunning` + `reconcileWaiting` |
| 等待后台任务、30 秒超时、关闭即不等 | 等待后台任务 5 条 | `rootJobs` + `armBackground` / `expireBackground` |
| 等待期重新运行取消、同一空闲只提醒一次 | 取消与重算 2 条、稳定窗口末条 | `resetCandidate`、`phase='done'`、`armed` |
| 首帧基线不补发历史 | 首帧基线 2 条 | `ingestSnapshot` 只登记基线，不开窗口 |
| 后台/子 Agent 信息缺失不额外等待 | 信息缺失 2 条、后台任务 1 条 | `jobsAvailable`、`withinRoot` 归属不明读作无后代 |
| 计时器可注入、`dispose` 清理 | 计时驱动与释放 4 条 | 全部计时经 `TimerPort`；`dispose` 清两个计时 |

### 设计读法（评审请关注）

1. **后代运行不取消候选，而是进入等待**：`System Flows` 的 `Settling --> Waiting: settle window elapsed with child or jobs pending` 与 `Waiting --> Emit: child done ...` 决定了「子 Agent 在稳定窗口到期时仍运行」要落到 `waiting` 而不是取消；取消只按需求 3.6 的字面口径——**主会话自身**重新运行。若按「后代计入树忙即取消」实现，`Settling --> Waiting` 将不可达，需求 3.1「子 Agent 全部结束后发一次」也只能靠重开窗口实现（会多等一个窗口）。
2. **`sound` / `system` 本任务恒为 `true`（未过门禁）**：事件开关、系统提醒开关与静音时段属输出收敛点的门禁，落在后续的重复提醒/静音任务里；本任务只负责完成路径的候选与等待，`host/index.ts` 也尚未装配，故两路按待发状态输出。若评审要求本任务内先接 `completed.enabled`，可加一行读取（但那会把该开关的判定提前到本任务）。
3. **`handleConfigChange()` 为最小骨架**：配置在每次判定时现取（`readConfig()`），不持副本，因此本任务内无需缓存失效动作；「已有候选按新等待策略重判、挂起请求按新间隔重排」按任务卡留给 2.4。用例只断言调用它不打断进行中的稳定窗口、不提前提醒。

### 关注点

- `armed`（根自身在段内运行过）是「子 Agent 自身状态静默」与「子会话完成也归到根」两类口径的交点：本实现选择只有根自身跑过才建立候选，子会话单独忙闲不提醒。
- 后台任务只按 `jobs.sessionId === 根 id` 归属；`sessionId` 缺省（不可归属）的信号只更新可用性、不并入等待，与「信息缺失不额外等待」一致。
- `sessions` 表随信号增长且无淘汰上限（design 未要求容量策略）；宿主长驻期间的体积增长需后续按需处理。
- 派发路由：provider `open-design` / model `deepseek-v4.1-flash` / reasoning_effort `high`。
