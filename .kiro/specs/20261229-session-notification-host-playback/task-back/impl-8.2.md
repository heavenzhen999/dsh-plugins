---
STATUS: READY_FOR_REVIEW
TASK: 8.2
RC: 2
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.2.log
---

# 任务 8.2 实现报告：发布后台任务的活跃标识集合

## 变更摘要

- `packages/dsh-session-notification/src/host/behaviors/signal-source.ts`：
  - 内部 jobs 状态由 `Map<string, number>` 计数改为 `activeJobs: Map<string, Set<string>>`（`:131`），每个会话保存完整活跃 `jobId` 集合（`ActiveJobSet`）。
  - `job/registered` / `job/settled` 统一经 `data.jobId` 增删（`:222-229`）；`jobId` 缺失、空串或非字符串的事件直接忽略，不发布信号、不伪造任务标识。
  - 归属会话取 `data.owner`，缺失或为空时回退到 `session/event` 的事件所属会话（`:226`）。
  - 每次有效任务事件都发布该归属会话的完整 `jobIds`（`available: true`，顺序按首次注册顺序）；结算未登记任务时发布当前完整集合（仍保留其余活跃任务，不出现负数或凭空清空）；集合清空后移除该会话表项（`:167-183`）。
  - 任务事件订阅（`session/event`）不可用时 `jobsAvailable=false`（`:128,251`），快照返回 `jobsAvailable: false`（`:264`），新订阅方立即收到 `{ type: 'jobs', available: false }`（`:257`）以清空下游活跃集合，不抛错；`dispose()` 清空 `activeJobs`（`:270`）。
  - 监听器异常仍逐个捕获，`publish` 经 `deliver` 复用同一容错路径，不影响同批其余监听器。
- `packages/dsh-session-notification/tests/host/behaviors/signal-source.spec.ts`：
  - 同步旧计数用例到 `jobIds` 集合形状，并新增/重写为 7 例后台任务用例（总数 24）：注册/结算后的完整集合与同会话多任务、跨会话隔离、缺失/空/非字符串 `jobId` 忽略、缺失 owner 回退事件会话、显式 owner 覆盖事件会话、结算未知任务保留其余集合、会话事件不可用时不可用信号与空集合不抛错；能力可用性用例同步断言不可用信号先于 `activity` 到达。
  - 既有订阅清理、单监听器取消、单监听器抛错隔离、`dispose` 释放全部订阅与停止通知用例保持通过。
- 仅修改上述两个文件；未修改 `shared/reminder-types.ts`、`reminder-engine`、`host/index.ts`、客户端文件或 `tasks.md`，未提交。

## 证据明细

### 1. TDD（RED → GREEN）

- RED 日志：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.2-red.log`
  - 命令：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1`
  - 结果：`RED_VITEST_RC=1`，`Tests 8 failed | 16 passed (24)`；失败项为旧 `activeCount` 形状与新 `jobIds` 断言不符，以及不可用订阅方尚未收到 `{ type: 'jobs', available: false }`，均属预期功能缺失。
  - 修复测试中一处笔误（回退用例的结算事件误用其它会话）后重跑单文件转绿；实现代码在 RED 之后才修改。

### 2. 验证结果（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.2.log`）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1` | `SIGNAL_SPEC_RC=0`；`Test Files 1 passed (1)`、`Tests 24 passed (24)` |
| `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` | `REMINDER_ENGINE_SPEC_RC=0`；`Test Files 1 passed (1)`、`Tests 63 passed (63)` |
| `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=2`；仅 2 条错误，均为 8.3 承接的旧 `activeCount` 引用（见 CONCERNS） |
| `pnpm -C packages/dsh-session-notification test` | `FULL_TEST_RC=0`；`Test Files 24 passed (24)`、`Tests 470 passed (470)` |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/host/behaviors/signal-source.ts packages/dsh-session-notification/tests/host/behaviors/signal-source.spec.ts` | `OXLINT_RC=0`；`Found 0 warnings and 0 errors.`（2 files / 140 rules） |

### 3. 需求 → 实现 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 3.3 等待后台任务全部结束 | `signal-source.ts:131,167-183,222-229` 完整活跃 `jobIds` | 「任务注册与结算按会话发布完整活跃标识集合」「不同会话的活跃任务集合相互隔离」 |
| 3.10 后台超时按任务标识排除 | 完整集合保留其余 `jobId`、结算未知任务不清空他项 | 「结算未登记任务时发布该会话当前完整集合而不影响其他任务」「缺少有效任务标识的注册与结算事件被忽略且不改变活跃集合」 |
| 8.2 信息缺失不额外等待 | 不可用标记与清空集合、不抛错（`signal-source.ts:128,251,257,264,270`） | 「会话事件不可用时订阅方收到不可用信号，活跃集合为空且不抛错」「全部订阅被拒时后台能力标记不可用，仍可启动、取快照与释放」 |

### 4. CONCERNS

- `typecheck` `RC=2` 仅剩下游 8.3 的两条旧 `activeCount` 引用，本任务按边界未修改：
  - `src/host/behaviors/reminder-engine.ts(486,58)`：`ingestJobs` 仍读取 `signal.activeCount`。
  - `tests/host/behaviors/reminder-engine.spec.ts(146,44)`：测试内 jobs 工厂仍构造 `activeCount`。
- `signal-source.ts` 此前的 `typecheck` 报错（旧 `activeCount` 发布）已消除，两个改动文件无类型错误、无 lint 告警。
- `reminder-engine.spec.ts` 在运行时全绿（63 例），但类型层仍依赖旧形状，由 8.3 统一迁移。
