---
STATUS: READY_FOR_REVIEW
TASK: 1.4
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-1.4.log
---

# 任务 1.4 实现报告：定义提醒协议与共享常量

## 变更摘要

只新增共享协议模块与其单元测试，并给协议常量文件补两个常量；未碰 host / 客户端实现、配置 schema、引擎与路由。

- `packages/dsh-session-notification/src/shared/reminder-types.ts`（新增，纯类型 + 常量 + 两个纯函数）
  - 宿主归一化信号：`HostOrigin`、`HostSessionMeta`、`HostSignal`（`snapshot` / `activity` / `turnEnd` / `pending` / `jobs` 五个判别分支，字段照 design「HostSignalSource」契约逐字对齐）。
  - 提醒决定：`ReminderDecision`（`occurrenceId`、`kind: EventKind`、`sessionId`、`sound`、`system`，两路开关为门禁后的最终结果）。
  - 帧与 sink：`SINK_ROLES = ['play','notify']`、`SinkRole`、`ReminderFrame`（play 带 `volume`、notify 带 `sessionId`）、`ReminderSink`。
  - 唯一 occurrence 标识：`OccurrenceId` 类型别名（= `string`，与 design 帧字段一致）+ `createOccurrenceId()`；标识为 `occ-<创建时刻36进制>-<进程内序号>`，同进程内单调递增，宿主重启因时刻段不同不复用旧标识。
  - 带 role 端点构造：`reminderEventsEndpoint(role: SinkRole)`，URL 拼装只在本模块发生，宿主路由与客户端桥只需传共享角色常量。
  - 计时常量：`SETTLE_MS = 250`、`TREE_SETTLE_MS = 1200`、`BACKGROUND_WAIT_TIMEOUT_MS = 30_000`（design System Flows 与 ReminderEngine 段点名的三个名字，宿主与测试共用）。
- `packages/dsh-session-notification/src/shared/protocol.ts`（修改）
  - 新增 `EVENTS_ENDPOINT_PATH = '/dsh-session-notification/events'`（事件流端点唯一真源）与 `REMINDER_FRAME_VERSION = 1`（帧版本，帧以 `type` 判别）；`VOICE_ENDPOINT_PATH` 原样保留。
- `packages/dsh-session-notification/tests/shared/reminder-types.spec.ts`（新增，14 用例）：角色取值域、端点路径、两种角色端点结果、端点派生关系、两类帧与角色一致、决定字段、帧版本、五类信号、occurrence 唯一性与前缀、三个计时常量、共享层零 schemastery、共享模块不反向引用 host / client。

未走 Feature Flag Protocol：本任务是纯共享类型/常量模块，没有可挂默认关闭分支的运行时开关承载点，design 也未要求 flag，按标准 RED → GREEN → REFACTOR 实现。未改 `tasks.md`，未提交。

## 证据明细

### 1. RED（实现之前）

第一次运行（模块与协议常量都不存在）：

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/reminder-types.spec.ts --maxWorkers=1
RC=1  Test Files 1 failed (1) / Tests no tests
Error: Cannot find module '../../src/shared/reminder-types.ts'
```

补上仅含契约类型与占位值的骨架（计时全 0、端点路径空串、帧版本 0、`createOccurrenceId` 返回空串）后重跑，得到正确的断言失败：

```
RC=1  Tests 8 failed | 6 passed (14)
expected '' to be '/dsh-session-notification/events'
expected '?role=play' to be '/dsh-session-notification/events?role=play'
expected 0 to be greater than 0            // occurrenceId 为空
expected 0 to be greater than 0            // 帧版本
expected 1 to be 1000                      // 1000 次生成只得到 1 个不同标识
expected false to be true                  // 标识无 'occ-' 前缀
expected +0 to be 250
expected 0 to be greater than 0            // TREE_SETTLE_MS > SETTLE_MS
```

6 条通过项是占位骨架下偶然成立的用例（角色取值域、端点互不相同/前缀派生、帧与角色一致、五类信号枚举、共享层无 schemastery、无反向引用）。

### 2. GREEN（实现之后）

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/reminder-types.spec.ts --maxWorkers=1
RC=0  Test Files 1 passed (1) / Tests 14 passed (14)
```

REFACTOR：仅把 `createOccurrenceId` 的序号变量提到函数外并补「重启不复用」说明；用例与行为不变。格式与 lint 对三个文件均干净：`oxfmt --check` 无差异、`oxlint --deny-warnings` RC=0。

### 3. 任务指定验证命令

```
pnpm -C packages/dsh-session-notification test > <feature>/task-back/impl-1.4.log 2>&1        # RC=1
pnpm -C packages/dsh-session-notification typecheck >> <feature>/task-back/impl-1.4.log 2>&1   # RC=0
```

结果：`Test Files 2 failed | 19 passed (21)`、`Tests 3 failed | 311 passed (314)`（较 1.3 的 300 条新增 14 条，新增用例全绿）；typecheck 无 `error TS`。

3 条红与 1.2 遗留完全同源（本任务未引入，也不在本任务边界内）：

- `tests/host/behaviors/config.spec.ts` C0：`expected [ 'volume','completed',…(7) ] to deeply equal [ 'volume','completed',…(2) ]`
- `tests/host/behaviors/config.spec.ts` C1：同一 9 键 vs 旧 5 键断言
- `tests/client/components/settings/settings.spec.tsx`「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」：`expected { volume:80,…(3) } to deeply equal { volume:80,…(8) }`

另发现一处与本任务无关的既有门禁红：`pnpm check:code` 报 `src/shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（该文件由 1.2 提交 `215899b` 引入 `RepeatIntervalMinutes`，规则只允许两个接口），本任务未改该文件；`pnpm check:docs` RC=0（扫描 12 项）。

### 4. 需求覆盖

| 需求 | 本任务承载 | 证据 |
| --- | --- | --- |
| 1.1 多页面同一事件只响一次 | occurrence 标识 + `SinkRole` 单播契约 | `createOccurrenceId` 1000 次互不重复；`SINK_ROLES` 恰为 play/notify；实际单播由 3.1 集线器断言 |
| 1.4 首帧/重开不补发历史 | `HostSignal` 的 `snapshot` 分支（首帧基线载体） | 五类信号用例含 snapshot；基线不补发由 2.2 状态机断言 |
| 1.5 同一挂起重复上报只发一次 | `HostSignal` 的 `pending` 分支带 `key` + `active` | 五类信号用例含 pending；按 key 去重由 2.3 断言 |
| 2.1 主会话满足完成条件发完成 | `HostSignal` 的 `turnEnd`（reason）与 `activity`（origin/running） | 五类信号用例含 turnEnd/activity；判定由 2.2 断言 |
| 5.4 桌面原生 / Web 浏览器通知 | `notify` 帧 + `role=notify` 端点构造 | 帧类型用例含 notify；端点用例断言 `?role=notify`；通道选择由 3.2 / 4.2 断言 |

### 5. 设计约束核对

- 文件位置照 File Structure Plan：`shared/reminder-types.ts` 新增、`shared/protocol.ts` 补事件端点与帧版本。
- 接口逐字对齐 design：`HostSignalSource` 段的 `HostOrigin` / `HostSessionMeta` / `HostSignal`；`PlaybackHub` 段的 `SinkRole` / `ReminderFrame` / `ReminderSink`；Data Models 的 `ReminderDecision` 字段顺序与含义。
- 计时常量取值照 System Flows 与 ReminderEngine 段（250 / 1200 / 30 秒）。
- 共享层零校验库：测试扫描 `src/shared/**/*.ts` 断言无 `schemastery` 字样；模块本身只 import 同层 `./sound.ts`（type）与 `./protocol.ts`（值），不反向引用 host / client。
- 角色字面量只在 `SINK_ROLES` 与 `reminderEventsEndpoint` 中定义与拼装；测试断言端点全部由 `EVENTS_ENDPOINT_PATH` 派生。

### 6. 自审与边界

- 改动只有 1 个新模块、1 个协议常量文件、1 个新测试文件；未改 host 配置 schema、未实现引擎/路由/客户端、未改共享类型与字段表。
- 三个文件无 `TBD`/`TODO`/`FIXME`/密钥字样；无占位实现（`createOccurrenceId` 与端点构造均为真实逻辑）。
- 后续消费点：2.1 用 `HostSignal`/`HostSessionMeta`，2.2/2.3 用 `ReminderDecision` 与三个计时常量，3.1 用 `EVENTS_ENDPOINT_PATH` + `SinkRole`/`ReminderSink`，3.2 用 `notify` 帧，4.1/4.2 用 `SINK_ROLES` + `reminderEventsEndpoint`；本任务只提供契约，引用落点由上述任务完成（均在本任务边界之外）。
