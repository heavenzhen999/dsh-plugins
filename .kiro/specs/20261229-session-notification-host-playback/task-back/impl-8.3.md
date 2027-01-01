---
STATUS: READY_FOR_REVIEW
TASK: 8.3
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.3.log
---

# 任务 8.3 实现报告：等待解除后重开稳定期并按任务排除超时

## 变更摘要

- `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`：
  - 候选状态新增 `settleOrigin: 'initial' | 'postWait'` 与 `timedOutJobIds: Set<string>`（`:64,72`），内部后台任务状态由计数改为按会话保存活跃 `jobId` 集合 `activeJobs`（`:102`）。
  - `waiting` 中最后一个等待条件清空（后代结束、后台任务清空、配置关闭等待、后台超时）时改由 `armPostWaitSettle` 进入固定 `POST_WAIT_SETTLE_MS=1200ms` 的后稳定期（`:396`）；入口只清稳定窗口与后台计时，保留 `timedOutJobIds`，不复用会清空集合的 `resetCandidate` / `armSettle`。
  - `expirePostWait` 到期校验阶段与根运行态，按当前配置与当前活跃 jobId 集重判：有运行中子 Agent 或存在不在 `timedOutJobIds` 中的后台任务则回 `waiting`，必要时重新布防后台计时；都不成立才 `emitCompleted` 一次（`:412-433`）。
  - 后台 30 秒超时 `expireBackground` 把当时该根全部活跃 jobId 记入 `timedOutJobIds`；已超时 ID 经 `hasUntimedOutJobs` 过滤后不再触发等待，超时后新 jobId 仍构成等待条件；超时时仍有子 Agent 运行则保持 `waiting`，待其结束后再进入后稳定期（`:322-330,361-368`）。
  - 初始 250/1200ms 稳定窗口保持原口径；`emitCompleted` 经 `resetCandidate` 清空超时集合，下一次主会话运行开启新候选；根在 `waiting` 或后稳定期重新运行均取消本轮。
  - `ingestJobs` 改为消费 `jobIds` 完整集合与 `{ available: false }` 形状（`:536-546`），不再引用 `activeCount`；不可用时清空活跃集合、按无后台任务处理。
- `packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`：
  - jobs 工厂同步为 `jobs(owner, jobIds)` 与 `jobsUnavailable()`；改写旧「等待清空立即发出」断言为 1200ms 后稳定期断言。
  - 新增 11 例（63 → 74）：1199/1200ms 边界、后稳定期主会话唤醒取消、后代/新后台任务不重置倒计时而到期回 `waiting`、后稳定期配置变更不重启计时且到期按新配置重判、后台超时只发一次且已超时任务不重入等待、超时有子 Agent 时保持等待、超时后新 jobId 触发再次等待（结束与再次超时两条路径）、jobs 转不可用进入后稳定期、完成后新候选清空超时集合。
- 仅修改上述两个文件；未改动 shared、signal-source、host/index、dispatcher、system-notifier、客户端与 `tasks.md`；无临时开关、无提交。

## 证据明细

### 1. TDD（标准 RED → GREEN，无临时 flag）

- RED 日志：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.3-red.log`
  - 命令：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1`
  - 结果：`RED_VITEST_RC=1`，`Test Files 1 failed (1)`、`Tests 21 failed | 53 passed (74)`。失败为旧实现等待清空立即发声、`tick`/配置变更直接发出、忽略新 `jobIds` 形状导致等待与计时缺失，均属预期功能缺失，非笔误或语法错误。
  - RED 之后才修改 `reminder-engine.ts`；单文件复跑转为 74/74 通过。

### 2. 验证结果（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.3.log`）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` | `REMINDER_ENGINE_SPEC_RC=0`；`Test Files 1 passed (1)`、`Tests 74 passed (74)` |
| `pnpm -C packages/dsh-session-notification test` | `PKG_TEST_RC=0`；`Test Files 24 passed (24)`、`Tests 481 passed (481)` |
| `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=0`（8.2 记录的 2 条旧 `activeCount` 类型错误已随本任务消除） |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts` | `OXLINT_RC=0`；`Found 0 warnings and 0 errors.`（2 files / 140 rules） |

### 3. 需求 → 实现 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 3.3 等待后台任务全部结束 | `reminder-engine.ts:322-330,435-450,536-546` 活跃集合与未超时过滤；等待清空进入后稳定期 | 「等待开关开启时后台任务未结束不发，任务清空后经后稳定期发出」「后台任务信息转为不可用时按无后台任务处理并进入后稳定期」 |
| 3.4 后台等待 30 秒超时 | `reminder-engine.ts:361-368` 超时记入集合并进入后稳定期（或保持等待子 Agent） | 「后台任务超过 30 秒未结束时超时后经后稳定期提醒一次」「后台超时时有子 Agent 仍在运行保持 waiting，结束后再经 1200ms 发出一次」 |
| 3.7 等待条件解除后先等 1200ms | `reminder-engine.ts:396-409` `armPostWaitSettle` / `POST_WAIT_SETTLE_MS` | 「等待条件清空后 1199ms 不发、满 1200ms 只发一次」「等待子 Agent 时关闭等待开关经后稳定期发出完成提醒且同一段空闲只发一次」 |
| 3.8 稳定期满仍空闲无新等待才发出 | `reminder-engine.ts:412-433` 到期按当前配置与活跃集重判 | 「后稳定期内后代重新开始运行不重置倒计时，到期回 waiting 不发提醒」「后稳定期内新后台任务不重置倒计时，到期回 waiting 并按新任务重新布防」 |
| 3.9 后稳定期主会话重新运行取消 | `reminder-engine.ts:435-443,483-500` 根运行走 `resetCandidate`；后代/任务信号不动后稳定期计时 | 「后稳定期内主会话重新运行取消本轮，再次空闲走初始稳定窗口只提醒一次」及既有取消用例 |
| 3.10 超时按 jobId 排除、新 jobId 仍等待 | `reminder-engine.ts:125-136,329-330,361-368,412-433,536-546` `timedOutJobIds` 仅在候选重置时清空 | 「后台超时经后稳定期只发一次，已超时任务仍活跃或反复上报不重入等待」「后台超时后新出现的 jobId 仍算等待条件，结束后再经 1200ms 只发一次」「后台超时后新 jobId 也会按 30 秒超时，之后仅再发一次」「完成提醒后主会话再次运行开启新候选并清空超时任务集合」 |

### 4. 边界与自审

- 仅改 `src/host/behaviors/reminder-engine.ts` 与 `tests/host/behaviors/reminder-engine.spec.ts`；报告与日志位于 `task-back/impl-8.3.md`、`task-back/impl-8.3-red.log`、`task-back/impl-8.3.log`。
- 后稳定期入口不清空 `timedOutJobIds`，到期回调校验状态身份、阶段与 `settleOrigin`；`tick` 与计时器回调均按 `settleOrigin` 分流。
- 无临时 feature flag，无提交。

## CONCERNS

- 无。`typecheck`、单文件测试、全包测试与 oxlint 均以退出码 0 通过；未执行全仓 `pnpm check:all`（任务未要求，留待 10.1）。
