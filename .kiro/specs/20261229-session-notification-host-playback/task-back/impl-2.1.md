---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.1.log
---

# 任务 2.1 实现报告：宿主信号源适配层

## 变更摘要

- **新增 `packages/dsh-session-notification/src/host/behaviors/signal-source.ts`**：唯一直接消费宿主事件名与服务形状的 host 模块。`createHostSignalSource(ctx)` 返回 `{ subscribe, snapshot, dispose }`，复用 `shared/reminder-types.ts` 既有的 `HostSignal` / `HostSessionMeta`（该文件未改）。
  - 订阅 `session/event`：`turn/end` → `turnEnd`（completed / error / aborted，其余原因归 unknown）；`approval/asked`、`approval/decided` → `pending(kind=approval)`；`tool/call` 命中提问白名单 `ask_user_question` → `pending(kind=question, key=callId)`，对应 `tool/result` 的 `message.toolCallId` 到达时解除；`job/registered`、`job/settled` → `jobs`（按 `data.owner` 逐会话计数，结算归零不出负数）。
  - 订阅 `agent/status`：载荷 `{ agent, status }` → `activity`；会话头 `origin='subagent'` 或 `delegationDepth>0` 判子来源，`parentSession` 转 `parentId`；无会话头时来源记 `unknown`（引擎据此静默）。
  - 首帧基线 `snapshot()`：`ctx.get('sessions').list()` 归一化为会话目录，运行态取 `ctx.get('agents').list()` 中 `status='running'` 的会话；`jobsAvailable` 取「会话事件订阅是否成功」，表达可观察性而非伪造基线。
  - 降级：订阅抛错、服务缺席、列表调用抛错、事件载荷不完整或类型未知一律不抛错并读作空值；`dispose()` 调用 `ctx.on` 返回的 disposer、清空监听器且幂等；单个监听器抛错被隔离，不影响同批其余监听器。
- **新增 `tests/host/behaviors/signal-source.spec.ts`**：19 条伪宿主用例，覆盖首帧快照、能力可用性、会话运行态、回合结束、审批与提问挂起、后台任务计数、载荷容错与订阅释放；其中两条带 `// degrade:` 标记。
- **无 Feature Flag**：宿主信号归一化没有可承载的既有开关（配置面五项 volatile 字段已在 1.5 落地，且任务卡未要求开关），该行为在 `host/index.ts` 装配（后续任务）前对外不可见，故按标准 RED→GREEN 落地，不加临时 flag。

## 证据明细

### RED（实现之前先跑测试）

`impl-2.1-red.log`：`npx vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1` → RC=1，
`Error: Cannot find module '../../../src/host/behaviors/signal-source.ts' imported from .../tests/host/behaviors/signal-source.spec.ts`，
`Test Files 1 failed (1)` / `Tests no tests`（实现文件尚不存在，符合「功能缺失」的预期失败）。

### GREEN（实现之后）

同文件重跑 `Tests 19 passed (19)`。

### 门禁（`impl-2.1.log`）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test` | 1 | `Tests 1 failed \| 344 passed (345)`；唯一失败是既有 1.2 旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5） > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`（由 4.3/5.1 承接）；本任务 19 条全绿 |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 无报错 |
| `node scripts/check/r-host/index.mjs` | 0 | `check:host通过（扫描 6 项）` |

### 宿主面核对（实现依据）

- `session/event` 观察者签名为 `(session, event)`：`dsh-session` 以 `[this, event]` 派发，仓内 `dsh-agent-loop`、`dsh-api-session-controller` 同形订阅。
- `SessionEventMap` 载荷：`turn/end { reason: { kind } }`、`approval/asked { id }`、`approval/decided { id }`、`tool/call { callId, name }`、`tool/result { message.toolCallId }`、`job/registered | job/settled { jobId, owner }`；`dsh-jobs-local` 把两条 job 事件追加到 owner 会话，故可经 `session/event` 观察，无需读 jobs 服务。
- `agent/status` 载荷为 `{ agent, status }`（`dsh-agent` 的 `agentEvents` 把 `agent` 融合进载荷）；`Agent.session.header` 提供 `parentSession` / `origin:'subagent'` / `delegationDepth`，`Session.header` 亦同。

### 降级点登记（round 2 按评审意见补录）

`docs/standards/05-测试与能力降级.md` 的降级点登记表已追加两行（只补登记表，条款与判定未改）：

| 能力键 | 来源 | 代码 | spec |
| --- | --- | --- | --- |
| `session-notification-agents` | `ctx-get` | `packages/dsh-session-notification/src/host/behaviors/signal-source.ts:97` | `packages/dsh-session-notification/tests/host/behaviors/signal-source.spec.ts` |
| `session-notification-sessions` | `ctx-get` | `packages/dsh-session-notification/src/host/behaviors/signal-source.ts:107` | `packages/dsh-session-notification/tests/host/behaviors/signal-source.spec.ts` |

补录前后：`node scripts/check/r-test/index.mjs` RC=1（两条 `R-TEST-DEGRADE-COVERAGE`「服务读取口未登记」）→ RC=0（`check:test通过（扫描 5 项）`），结果追加在 `impl-2.1.log`。

### 关注点

- `turn/end` 导致的挂起失效不在信号源内推断：信号源只转发宿主事实（含 `turnEnd`），「处理即停重复」由引擎 2.3 依据 `turnEnd` / `pending active=false` 收口。
- 启动瞬间已在运行的后台任务无历史可回放，`jobs` 计数从订阅起点起算；`jobsAvailable` 只表达「能否观察」，不伪造基线。
- 派发路由：provider `open-design` / model `deepseek-v4.1-flash` / reasoning_effort `high`。
