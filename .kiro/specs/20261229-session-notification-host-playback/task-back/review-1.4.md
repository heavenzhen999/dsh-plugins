---
STATUS: APPROVED
TASK: 1.4
RC: 1
EVIDENCE: task-back/impl-1.4.log
---

## 变更摘要

评审结论：APPROVED。新增 `src/shared/reminder-types.ts` 与 `tests/shared/reminder-types.spec.ts`，并在 `src/shared/protocol.ts` 追加两个常量；design 的 Shared 契约（HostSignal / ReminderFrame / SinkRole / ReminderDecision / 三个计时窗口 / 帧版本常量）逐字落地，14 条新用例全绿，`typecheck` RC=0，改动全在 `_Boundary: Shared protocol_` 内。包级 3 条红与 `check:code` 1 条红经独立核实均属 1.2 遗留、由 1.5 / 5.1 承接，非本任务引入。

- 契约：`HostOrigin` / `HostSessionMeta` / `HostSignal`（五分支）与 design 332–346 行逐字一致；`ReminderDecision`、`ReminderFrame`（play 带 volume、notify 带 sessionId）、`ReminderSink`、`SinkRole` 与 design 453–460、609 行一致；`SETTLE_MS=250`、`TREE_SETTLE_MS=1200`、`BACKGROUND_WAIT_TIMEOUT_MS=30000` 与 design 183、377 行一致。
- 端点：`EVENTS_ENDPOINT_PATH='/dsh-session-notification/events'` 与 `reminderEventsEndpoint(role)` 派生 URL，角色只走 `SINK_ROLES`；`VOICE_ENDPOINT_PATH` 原样保留。
- 边界：仅 3 个文件（2 新 1 改）；未碰 host / client / schema / 引擎 / `tasks.md`，未提交。
- 机械面：包级 `test` RC=1（3 红为 1.2 遗留）；`typecheck` RC=0；`oxlint --deny-warnings` 140 规则 0 警 0 错；三文件 `oxfmt --check` 干净；无 TODO/FIXME 占位、无密钥。

## 证据明细

### 1. 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 包级测试 | `pnpm -C packages/dsh-session-notification test` | RC=1；`Test Files 2 failed \| 19 passed (21)`、`Tests 3 failed \| 311 passed (314)`；`reminder-types.spec.ts` 14/14 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0（无 `error TS`） |
| lint | `npx oxlint --deny-warnings`（仓根，3 文件） | RC=0，0 warnings 0 errors（140 rules） |
| 格式（本任务） | `npx oxfmt --check`（3 文件） | RC=0 |
| 格式（全仓） | `pnpm fmt:check` | RC=1，6 文件：`.research/*`×3 + 1.2 的 `shared/fields.ts`、`tests/shared/config.spec.ts` + 1.3 的 `tests/shared/quiet-hours.spec.ts`；本任务 3 文件均不在列 |
| 占位标记 | grep `TBD\|TODO\|FIXME\|HACK\|XXX`（3 文件） | 0 处 |
| 密钥 | grep `api[_-]?key\|secret\|token\|password`（2 个生产文件） | 0 处 |
| 仓代码门禁 | `pnpm check:code` | RC=1，仅 `src/shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（1.2 引入的 `RepeatIntervalMinutes`，`git show 215899b` 已核） |
| 边界 | 与 `_Boundary: Shared protocol_` 比对 | WITHIN（`shared/reminder-types.ts`、`shared/protocol.ts`、`tests/shared/reminder-types.spec.ts`） |

### 2. 3 条红的独立归属（未采信实现者报告）

| 失败断言 | 根因（本次独立核对） | 承接 |
|---|---|---|
| `tests/host/behaviors/config.spec.ts` C0 | `src/shared/config.ts` 自 `215899b` 起已是 9 键，断言仍为旧值面 | 1.5 |
| 同文件 C1「配置面零开关：恰为 volume + 三行事件」 | 同上，`parse({})` 键集断言未改 | 1.5 |
| `tests/client/components/settings/settings.spec.tsx`「回落值与 CONFIG_DEFAULTS 逐键相同」 | `src/client/index.ts` 的 `configOf` 只投影 4 键 | 4.3 / 5.1 |

判据：`git log -1 -- <config.spec.ts>` 仍停在 `04444c3`；`git status` 中本任务仅 `protocol.ts` 一处修改，另两文件为新增，三处均不被上述失败 spec 引用；`task-back/impl-1.3.log:177` 为同一 3 红（300 条基线），`impl-1.4` 为 314 条（+14 全绿），差值即本任务新增用例。故 3 条红非本任务缺陷，也无法在本边界内消绿。

### 3. 需求覆盖（1.1、1.4、1.5、2.1、5.4 的契约面）

| 需求 | 本任务承载 | 判定 |
|---|---|---|
| 1.1 多页面同一事件只响一次 | `reminderEventsEndpoint` + `SinkRole`/`ReminderSink` 单播契约、`occurrenceId` | 契约成立；单播与去重由 3.1 / 4.1 断言 |
| 1.4 首帧/重开不补发 | `HostSignal` 的 `snapshot` 分支载会话基线 | 契约成立；不补发由 2.2 断言 |
| 1.5 重复上报只发一次 | `HostSignal.pending` 带 `key` + `active` | 契约成立；按 key 去重由 2.3 断言 |
| 2.1 主会话完成发完成提醒 | `HostSignal.activity`（origin/running）与 `turnEnd.reason` | 契约成立；判定由 2.2 断言 |
| 5.4 桌面/Web 通知形态 | `notify` 帧（sessionId 供点击跳转）+ `role=notify` 端点 | 契约成立；通道选择由 3.2 / 4.2 断言 |

任务「可观察完成」第一条「共享类型与协议常量被宿主和客户端引用」在本边界内不可达成（引用方 2.1 / 3.1 / 4.1 / 4.2 均声明 `_Depends: 1.4_`，改它们即越界）。按 1.2 / 1.3 已确立的同一口径判为**契约级任务的前向验收**，不在本任务驳回，但必须由 7.1 的覆盖矩阵逐键核实，见 Finding 4。

### 4. 测试质量与绑定力

- 有绑定力的断言：端点字面值与派生关系、角色取值域、两帧 `type` 与 `SINK_ROLES` 对齐、三个计时值精确相等、1000 次生成互不重复 + `occ-` 前缀、`src/shared/**` 零 `schemastery`、共享模块不反向引用 host/client。改坏实现即红。
- 绑定力弱的断言（不构成驳回）：「提醒决定携带发生标识与两路通道开关」是自造字面量再读回，等价于 `typecheck` 已覆盖的结构检查；「帧版本常量为正整数」只钉正整性，未钉 `1`，改成 99 仍绿。
- RED 证据形态合格：先 `Cannot find module`（RC=1）→ 骨架期 8 红 6 绿并逐条列出期望值 → 实现后 14/14；报告与本次实测用例数（14）一致。

### 5. Findings

1. **Suggestion** — `tests/shared/reminder-types.spec.ts:60-72` 的「提醒决定」用例为自证式（构造后断言自身字段），建议改为对 `ReminderDecision` 的必填面做一次编译期断言（如 `satisfies` 或 `@ts-expect-error` 负例），让「字段缺失即红」可观察。
2. **Suggestion** — `REMINDER_FRAME_VERSION` 目前无消费方，帧本身也不携带版本；design 628 行的版本策略是「按 `type` 判别 + 新增字段向后兼容」。建议在 3.1 决定它是进握手还是进帧，若两者都不进，该常量应删而不是留成无人读的常量。
3. **Suggestion** — `reminder-types.ts:65-72` 注释称「宿主重启因时刻段不同不复用旧标识」，同毫秒重启时 `occ-<ts36>-1` 可与旧值相同；设计上客户端只在本次连接内去重、宿主不持久化，故无实际后果，建议把注释改成「进程内单调，跨重启不保证不重合」。
4. **FYI** — 交接项：`shared/reminder-types.ts` 至今零消费方，2.1（HostSignal）、2.2/2.3（ReminderDecision + 计时常量）、3.1（EVENTS_ENDPOINT_PATH + 集线器）、3.2（notify 帧）、4.1/4.2（SINK_ROLES + 端点构造）各自接线后，7.1 必须核对「共享常量无第二份定义、客户端未写裸角色字面量」。
5. **FYI** — `src/client/behaviors/engine.ts:20,23` 仍导出同名的 `SETTLE_MS=250` / `TREE_SETTLE_MS=1200`，同一事实暂存两份；该文件由 4.3 删除，删除前若有人改一侧会静默漂移，4.3 验收需确认引用清零。
6. **FYI** — 全仓 `pnpm fmt:check` 现为红（1.2 的 2 文件、1.3 的 1 文件、未跟踪 `.research/` 3 文件），提交本任务时 pre-commit 会红；建议控制器在提交前做一次格式收口，不要用 `--no-verify` 掩盖（本任务 3 文件本身已干净）。
