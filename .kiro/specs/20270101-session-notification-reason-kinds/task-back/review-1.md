---
STATUS: APPROVED
TASK: 1
RC: 0
EVIDENCE: task-back/review-1.md
---
## 变更摘要

- `src/shared/reminder-types.ts`：新增 `TURN_END_KINDS` / `TurnEndKind`（completed/error/aborted/blocked/unknown）唯一值域；`HostSignal.turnEnd.reason` 改为 `TurnEndKind`；`ReminderDecision.reason?` 与 `notify` 帧 `reason?` 为可选，`play` 帧形状未动。
- 新增 `NOTIFICATION_OUTCOME_BODIES`（会话已完成／会话出错／会话被阻塞）与 `notificationBodyOf(kind, reason?)`；`NOTIFICATION_BODIES.completed` 复用同一常量，三句既有正文不重复定义。
- `tests/shared/reminder-types.spec.ts`：新增两组用例（五值域与帧/决定/信号类型面；按原因正文、缺省/aborted/unknown/非法值回退、提问与授权正文不变、标题/版本/端点/角色/事件名不回归）。
- 边界内文件面：仅上述两文件被修改（`git status --porcelain` 另仅 `task-back/` 未跟踪产出），无实现代码之外改动。

## 证据明细

- 验证证据复用（新鲜）：`task-back/impl-1.log` RC=0，24 文件 / 467 测试全绿，`Start at 23:01:30`；源码 mtime 23:00:48、测试 mtime 23:01:23 均早于该证据（23:01:35），代码在证据之后未改动，故按 kiro-heaven-custom「同一验证命令只跑一次」复用落盘证据，不重跑全量。
- RED_PHASE_OUTPUT：`task-back/impl-1-red.log` 第 154–155 行 `8 failed | 16 passed (24)`，失败点全部落在新增用例，原因为缺 `TURN_END_KINDS` / `NOTIFICATION_OUTCOME_BODIES` / `notificationBodyOf`（`expected undefined`、`notificationBodyOf is not a function`、`TURN_END_KINDS is not iterable`），与验收标准相关，非空跑。
- 本次评审机械检查（落盘 `task-back/review-1.log`）：
  - `pnpm -C packages/dsh-session-notification typecheck` → RC_TYPECHECK=0；
  - `vitest run packages/dsh-session-notification/tests/shared/reminder-types.spec.ts --maxWorkers=1` → RC_TEST=0，1 文件 / 24 测试通过；
  - `oxfmt --check` 两文件 → RC_FMT=0；`oxlint --config .oxlintrc.json --deny-warnings` 两文件 → RC_LINT=0（R-1-CM-RT 系与 no-plan-coordinate 均未告警）。
- 占位标记 grep（TBD/TODO/FIXME/HACK/XXX）：两改动文件 0 命中。硬编码密钥：0 命中（新增仅三句中文固定文案）。共享层依赖：未新增任何 import，`src/shared/**` 仍零校验库依赖，既有「共享层依赖约束」用例继续通过。
- Boundary：`WITHIN`。改动恰为 design「Modified Files」归属本边界的两文件；`_Boundary: SharedReminderTypes_` 之外零改动。Boundary audit：CLEAN——原因值域与固定文案解析均为共享层本体职责（design「This Spec Owns」第一条），未把下游呈现行为上推共享层，未新增跨边界隐藏依赖；`signal-source.ts` 仍保留旧窄联合（`'completed' | 'error' | 'aborted' | 'unknown'`）属任务 2.1 承接，当前可赋值给更宽的 `TurnEndKind`，不构成中间态破坏。
- 契约一致性：实现与 design §Components and Interfaces / SharedReminderTypes 的 TypeScript 契约逐行一致（常量名、五值顺序、`reason?` 可选性、`play` 帧不变、函数签名）；`NOTIFICATION_OUTCOME_BODIES` 三句与 Data Models 正文映射表一致。
- 需求一致性（本次引用的章节）：1.1–1.5 由五值取值域承载（1.5 的「不抛错」由 `notificationBodyOf` 对缺失/非法值的回退分支满足，用例以 `'max-tokens' as unknown as TurnEndKind` 覆盖）；2.5「其他/缺失保持既有完成提醒」由 `unknown` 为合法归一值且正文回退完成文案满足；4.1/4.3 由按原因固定正文与不拼接正文、路径、凭据满足；4.5/4.6 由缺省与非法 reason 回退「会话已完成」且不丢帧的解析语义满足。
- 测试质量：新增用例在 RED 阶段确实失败、实现后通过，具备破坏即失败的性质；「既有正文不回归」用例同时锁定 `NOTIFICATION_TITLE`、`REMINDER_FRAME_VERSION=1`、`EVENTS_ENDPOINT_PATH`、`SINK_ROLES`、`eventKinds`，覆盖任务第 4、5 条（版本与端点/角色/事件名不变）。
- 错误处理：`notificationBodyOf` 无抛错路径；非 completed 事件直接返回既有正文，未知原因值落入完成文案回退，与 design §Error Handling「未知/缺失原因」一致。
- FINDING（Suggestion，不阻塞）：`HasReasonField` 只判 `'reason' extends keyof T`，对 `turnEnd.reason` 的「必填」不敏感——若日后把该字段改成可选，现有用例仍会通过。可补一条 `Required-key` 型断言（如 `{} extends Pick<T,'reason'> ? false : true`）覆盖必填性。
