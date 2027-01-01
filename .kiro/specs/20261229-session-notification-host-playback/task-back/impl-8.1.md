---
STATUS: READY_FOR_REVIEW
TASK: 8.1
RC: 2
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.1.log
---

# 任务 8.1 实现报告：补齐共享提醒协议与通知文案

## 变更摘要

- `packages/dsh-session-notification/src/shared/reminder-types.ts`：
  - 新增 `POST_WAIT_SETTLE_MS = 1200`，与 `SETTLE_MS` / `TREE_SETTLE_MS` 分开导出（`:64`）。
  - `HostSignal` 的 jobs 信号改为两种形状：可用时 `{ type: 'jobs'; sessionId: string; jobIds: readonly string[]; available: true }`，不可用时 `{ type: 'jobs'; available: false }`，移除旧 `activeCount` 形状（`:28-29`）。
  - `ReminderFrame` 的 notify 帧新增可选 `sessionTitle?: string`；play 帧与 `ReminderDecision` 保持不变（`:51`）。
  - 新增 `notificationBody(kind, sessionTitle?)`：有标题按三类事件模板生成（`会话「<title>」已完成` / `会话「<title>」正在等待你的回答` / `会话「<title>」正在等待你的授权`），标题为 `undefined` 或空串时返回 `NOTIFICATION_BODIES[kind]`；`NOTIFICATION_TITLE` 与 `NOTIFICATION_BODIES` 保留为固定标题 / 回落文案（`:93-103`）。
- `packages/dsh-session-notification/tests/shared/reminder-types.spec.ts`：更新既有 jobs 形状用例并新增 8 例（14 → 22），覆盖 `POST_WAIT_SETTLE_MS`、jobs 两种形状与旧形状拒绝、notify 可选标题与缺省字段、`ReminderDecision` 无标题字段、play 帧形状不变、三类事件有/无标题与空串回落、固定标题与回落文案保留。
- 未修改 host/client 接线文件、`tasks.md` 或其它文件；无提交。

## 证据明细

### 1. TDD（标准 RED → GREEN，无临时 flag）

RED 日志：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.1-red.log`
- `pnpm exec vitest run tests/shared/reminder-types.spec.ts --maxWorkers=1` → `RED_VITEST_RC=1`，3 例失败：`POST_WAIT_SETTLE_MS` 为 `undefined`、`notificationBody` 不是函数。失败均因功能缺失，非笔误。
- `pnpm run typecheck` → `RED_TYPECHECK_RC=2`：新测试引用的 `POST_WAIT_SETTLE_MS` / `notificationBody` 未导出，notify 帧 `sessionTitle` 与 jobs `jobIds` 尚不存在，旧 `activeCount` 的 `@ts-expect-error` 尚未生效。

### 2. 验证结果（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.1.log`）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification exec vitest run tests/shared/reminder-types.spec.ts --maxWorkers=1` | `SHARED_SPEC_RC=0`；`Test Files 1 passed (1)`、`Tests 22 passed (22)` |
| `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=2`（见 CONCERNS） |
| `pnpm -C packages/dsh-session-notification test` | `FULL_TEST_RC=0`；`Test Files 24 passed (24)`、`Tests 465 passed (465)` |

### 3. 需求 → 实现 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 3.7 等待条件解除后先等 1200 ms | `reminder-types.ts:64` `POST_WAIT_SETTLE_MS` | 「等待条件清空后的后稳定窗口固定 1200ms，独立于初始稳定窗口」 |
| 3.10 后台超时按任务标识排除 | `reminder-types.ts:28-29` jobs 信号 `jobIds` / `available:false` | 「后台任务可用时携带完整活跃任务标识集合，不可用时仅声明不可用」「后台任务信号不再接受旧的数量形状 activeCount」 |
| 5.8 系统通知显示会话标题 | `reminder-types.ts:51` notify `sessionTitle?`；`:93-103` `notificationBody` | 「通知帧可选携带会话标题，缺省时不带该字段」「三类事件带会话标题时按模板生成正文」 |
| 5.9 无标题仍用固定文案 | `reminder-types.ts:100-103` 空值回落 | 「标题缺失或为空串时三类事件都回落到固定文案」「固定通知标题与三类固定回落文案保留」 |
| 5.11 通知只含会话标题与提醒类型 | `notificationBody` 仅拼事件模板与标题；`ReminderDecision` 无标题字段 | 「提醒决定不携带会话标题，播放帧形状不变」及上述模板精确断言 |

### 4. 边界遵守

- 仅改 `src/shared/reminder-types.ts` 与 `tests/shared/reminder-types.spec.ts`；未触碰 host/client 接线文件、`tasks.md`、配置 schema 或其他源码。
- 无临时 feature flag；无提交。
- 报告与日志位于 `task-back/impl-8.1.md`、`task-back/impl-8.1-red.log`、`task-back/impl-8.1.log`。

## CONCERNS

- **typecheck 红由后续任务承接**：`pnpm -C packages/dsh-session-notification typecheck` RC=2，失败仅因 8.2/8.3 尚未落地，仍在使用旧 jobs 形状：
  - `src/host/behaviors/signal-source.ts:168`：仍发布 `{ type: 'jobs', sessionId, activeCount, available: true }` → 归 8.2（发布活跃标识集合）。
  - `src/host/behaviors/reminder-engine.ts:486`：仍读取 `signal.activeCount` → 归 8.3（按 jobId 排除超时与后稳定期）。
  - `tests/host/behaviors/reminder-engine.spec.ts:146`：测试内 jobs 工厂仍构造 `activeCount` 形状 → 随 8.3 的引擎测试同步更新（8.2 的 `signal-source.spec.ts` 期望值同批更新）。
  - 按任务边界未越界修改上述文件；全包 vitest `24/465` 通过是因为 vitest 不做类型检查且旧运行时路径尚未改动，typecheck 转绿需等 8.2/8.3 完成。
- **未跑全量门禁**：本任务只按要求执行共享协议单测、包 typecheck 与全包 test；未额外执行 `pnpm check:all`（当前 typecheck 红，全量门禁预期受阻于上述 8.2/8.3 承接项）。
