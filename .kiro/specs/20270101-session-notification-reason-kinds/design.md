# 技术设计：会话提醒按回合结束原因分类（20270101-session-notification-reason-kinds）

## Overview

**Purpose**：让 `dsh-session-notification` 的宿主判定路径消费 `turn/end` 的 `reason.kind`，把一次主会话树停稳区分为成功、出错、中止、阻塞或其他，据此决定发出完成类提醒、静默，或提前收敛挂起请求；并把客户端区分所需的归一原因随既有通知帧送达客户端与宿主原生通知通道，使系统通知正文与真实结果一致。

**Users**：依赖声音与系统通知获知会话结果的插件使用者；需要精确判断一轮任务是完成、出错、被阻塞还是被自己中止的使用者。

**Impact**：`HostSignal.turnEnd`、`ReminderDecision`、`ReminderFrame` 的 `notify` 变体与原生通知端口增加归一原因；宿主判定引擎按原因决定完成类提醒与挂起收敛；客户端通知桥与原生通知按原因选择固定正文。`play` 帧、声音素材、事件种类、配置 schema、设置卡与两条路由均不变。

### Goals

- 宿主准确归类 `completed` / `error` / `aborted` / `blocked`，其他、缺失与扩展类型归 `unknown` 并保持既有完成提醒。
- 成功、出错、阻塞按既有门禁发出完成类提醒；中止不发出声音与系统通知且不补发。
- 中止、出错、阻塞立即收敛该会话未处理的提问/授权挂起请求。
- 客户端与宿主原生系统通知按原因显示固定成功/出错/阻塞正文；旧宿主或缺原因帧按既有完成文案降级。
- 不接 TTS、不新增依赖/素材/配置/屏级界面，改动可独立测试与发布。

### Non-Goals

- TTS、语音合成、新音效素材或恢复历史 `failed` 事件与失败音效。
- 新增配置项、设置卡字段或屏级界面结构；通知文案整体重设计。
- 读取或修改宿主 `sessionStatus` 的 `completionUnread` / `completionFailed` 等只读状态投影。
- 其他规格、产品延后项、通知历史持久化或跨重启去重。

## Boundary Commitments

### This Spec Owns

- 共享提醒协议：归一原因取值域 `TURN_END_KINDS` / `TurnEndKind`、`HostSignal.turnEnd.reason`、`ReminderDecision.reason`、`ReminderFrame` `notify` 变体的可选 `reason`，以及按事件与原因取固定通知正文的共享函数。
- 宿主信号源对 `turn/end` 的归一（新增 `blocked`，其他归 `unknown`）。
- 宿主判定引擎按主会话最近一次回合结束原因决定完成类提醒的发出/静默与 `reason`，并在中止/出错/阻塞时收敛挂起请求。
- 分派器与系统通知通道把 `reason` 传到客户端 `notify` 帧与宿主原生通知端口；原生通知按原因取正文。
- 客户端通知桥解析可选 `reason` 并按原因显示固定正文，缺字段/非法值降级。
- 受影响单测、装配级测试与事实文档（包 README、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md`）的同步。

### Out of Boundary

- 不修改 DSH 宿主的 `turn/end` 契约、`sessionStatus` 投影或 UI；不假设宿主新增事件。
- 不改变 `play` 帧形状、播放桥、声音素材、`eventKinds` 三类事件与配置字段表；不新增配置或设置卡交互。
- 不实现 TTS、新通知通道、通知中心管理、跨重启或跨设备状态；不持久化运行态。
- 不改变通知权限检查、点击跳转、失败静默、静默时段、重复提醒算法、等待策略与去重语义。
- 不触碰 `tmp/entropy-reduction/**`、其他规格、根文件或生产代码外的配置（本规格阶段不落实现）。

### Allowed Dependencies

- 既有共享模块 `src/shared/reminder-types.ts`、`src/shared/protocol.ts`、`src/shared/sound.ts`（零校验库依赖，可被 host 与 client 同时引用）。
- DSH 宿主 `session/event` 的 `turn/end` 事件（`reason.kind` 字符串字段）与既有 `agent/status`、`session/event` 其他载荷；保持现有结构收窄与缺失降级。
- `ReminderEngine` 的 `TimerPort`、既有 `emit` 回调与 `PlaybackHub` / `SystemNotifier` 端口；客户端既有 `EventSource` / `Notification` 面。
- 测试沿用 vitest、既有 fake timer / fake host 工具与 `tests/` 目录分档，不引入新测试库。

### Revalidation Triggers

- DSH `session/event` `turn/end` 的 `reason.kind` 取值、载荷形状或发射时机变化。
- `ReminderFrame` / `ReminderDecision` / `HostSignal` 形状变化，特别是 `notify.reason` 变为必填或协议新增原因值。
- 事件开关、静音时段、系统提醒开关或等待策略的默认值/语义变化。
- 通知固定文案、标题或宿主原生通知通道的格式要求变化。
- 客户端与宿主版本错配时对 `notify` 帧可选字段的兼容规则变化。

## Architecture

### Existing Architecture Analysis

当前链路是宿主唯一判定：`HostSignalSource` 订阅 `session/event` 与 `agent/status`，归一成 `HostSignal`；`ReminderEngine` 按主会话根维护候选、挂起与计时，产出 `ReminderDecision`；`ReminderDispatcher` 把决定拆成 `play` 帧与 `notify` 帧，经 `PlaybackHub` 单播给对应角色连接，`SystemNotifier` 在无可用 `notify` 连接时回退宿主原生通知；客户端 `PlaybackBridge` 与 `NotificationBridge` 只消费帧。当前 `turnEnd.reason` 只有 `completed / error / aborted / unknown`，引擎只用 `aborted` 清挂起，完成提醒固定发 `kind: completed` 且不带原因。既有架构约束：shared 不引校验库、host 与 client 不互相导入、协议新增字段向后兼容、所有异常在通道边界吞掉。

### Architecture Pattern & Boundary Map

沿用既有「宿主领域状态机 + 端口适配 + 单播 SSE 帧」模式，只扩展数据契约与状态机分支，不新增组件或适配层。选它是因为 B-10 的每条需求都落在既有链路的某个既有环节上；独立只读面会把判定拉回客户端且不覆盖中止/阻塞，扩大边界而无收益。

```mermaid
flowchart TB
    HostEvents[host session event turn end] --> SignalSource[HostSignalSource]
    HostEvents2[host agent status] --> SignalSource
    SignalSource --> Engine[ReminderEngine]
    Engine --> Dispatcher[ReminderDispatcher]
    Dispatcher --> PlayFrame[play frame unchanged]
    Dispatcher --> Hub[PlaybackHub]
    Hub --> ClientNotify[NotificationBridge]
    Dispatcher --> SystemNotifier[SystemNotifier]
    SystemNotifier --> Native[NativeNotifierPort]
    Shared[shared reminder types and texts] --> SignalSource
    Shared --> Engine
    Shared --> SystemNotifier
    Shared --> ClientNotify
```

**Architecture Integration**：
- 选定模式：既有宿主判定流水线的契约扩展；不新增独立「原因服务」或只读查询面。
- 领域/边界：原因归一在 `signal-source.ts`；原因保存与完成判定在 `reminder-engine.ts`；帧/原生投递在 `dispatcher.ts` 与 `system-notifier.ts`；呈现文案只由 `shared/reminder-types.ts` 提供，host 与 client 共用同一真源。
- 保留的既有模式：`HostSignal` 可辨识联合、`ReminderFrame` 按 `type` 判别、可选字段只增不改、门禁统一在 `emitDecision` 收口、客户端只消费帧不做状态差分。
- 新组件理由：无新组件；不引入新依赖。
- Steering 符合度：仅使用仓内非公开宿主事件的既有读取方式、零新依赖、不跨 host/client 导入、不改配置/UI 门面。`steering/` 当前仅有 `roadmap.md`，无 `product.md` / `tech.md` / `structure.md` 可对照。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / Client | 既有 TypeScript + browser `EventSource` / `Notification` | 解析 `notify` 帧可选原因并选择固定正文 | 不新增库或 UI |
| 后端 / Host | 既有 TypeScript + cordis 插件运行时 | 归一原因、保存最近原因、决定提醒/静默、收敛挂起 | 沿用注入计时器 |
| 数据 / 存储 | 宿主内存 `SessionRecord` / `RootState` | 按主子会话记录最近回合原因 | 不持久化、不新增配置 |
| 消息 / 事件 | 既有宿主 `session/event` 与 `/dsh-session-notification/events` SSE | `turn/end` 输入；`notify` 帧输出 | `notify` 新增可选 `reason`；`play` 不变 |
| 基础设施 / 运行时 | Node `setTimeout`、既有原生通知桥 | 等待策略与系统通知回退 | 行为不变 |

## File Structure Plan

### Directory Structure

```text
packages/dsh-session-notification/
├── src/
│   ├── shared/
│   │   └── reminder-types.ts        # 修改：TurnEndKind/TURN_END_KINDS、HostSignal.turnEnd、Decision/NotifyFrame 的 reason、固定通知正文解析
│   ├── host/behaviors/
│   │   ├── signal-source.ts         # 修改：turnEndReasonOf 补 blocked，返回 TurnEndKind
│   │   ├── reminder-engine.ts       # 修改：SessionRecord 记录最近原因；emitCompleted 按原因发/静默；挂起按终态原因清
│   │   ├── dispatcher.ts            # 修改：notify 帧与原生通知透传 reason
│   │   └── system-notifier.ts       # 修改：NativeNotifierPort/Overrides 接收 reason；默认正文用共享解析
│   └── client/behaviors/
│       └── notification-bridge.ts   # 修改：NotifyFrame 解析可选 reason；正文用共享解析
├── tests/
│   ├── shared/reminder-types.spec.ts          # 修改：原因取值域与通知正文解析
│   ├── host/behaviors/signal-source.spec.ts   # 修改：五类归一与未知兜底
│   ├── host/behaviors/reminder-engine.spec.ts # 修改：按原因提醒/静默/清挂起/多段重置
│   ├── host/behaviors/dispatcher.spec.ts      # 修改：reason 透传到 notify 帧与原生端口
│   ├── host/behaviors/system-notifier.spec.ts # 修改：按原因的默认正文与标题
│   ├── client/behaviors/notification-bridge.spec.ts # 修改：按原因正文、缺字段/非法值降级
│   └── host/routes/host-playback-notification.spec.ts # 修改：装配级原因帧与中止静默
├── README.md                          # 修改：完成提醒按原因的行为说明
├── README.en.md                       # 修改：与中文 README 同步的英文事实
docs/
├── projects/internal-contracts/session-notification.md # 修改：信号/完成/挂起/通知帧事实
└── limits/session-notification.md      # 修改：原因分类事实、协议字段与兼容限制
```

### Modified Files

- `packages/dsh-session-notification/src/shared/reminder-types.ts` — 扩展归一原因类型与通知帧字段，新增按原因的固定文案解析。
- `packages/dsh-session-notification/src/host/behaviors/signal-source.ts` — 归一联合补齐 `blocked`。
- `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts` — 原因是完成判定的输入，并驱动挂起收敛。
- `packages/dsh-session-notification/src/host/behaviors/dispatcher.ts` — 分派时把原因带进 `notify` 帧。
- `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts` — 原生通知端口与默认文案接受原因。
- `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts` — 通知桥按原因取正文并兼容缺省。
- `packages/dsh-session-notification/tests/**` 下上述测试文件 — 更新既有完成决定期望并新增原因场景。
- 包 `README.md`、`README.en.md`、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md` — 只同步确实变化的行为、契约与限制。

## System Flows

```mermaid
flowchart TD
    TurnEnd[receive turn end] --> Store[store normalized reason on that session record]
    Store --> Terminal{aborted or error or blocked}
    Terminal -->|yes| Retire[retire that session pending request]
    Terminal -->|no| Keep[keep pending unchanged]
    Idle[main tree settles or waiting completes] --> Read[read main root latest reason default unknown]
    Read --> Clear[clear stored reason]
    Clear --> Aborted{reason is aborted}
    Aborted -->|yes| Silent[no completion reminder]
    Aborted -->|no| Gate[apply existing event quiet system gates]
    Gate --> Emit[emit completed reminder carrying reason]
```

流程决策：
- 原因只从主子会话自身 `turn/end` 记录到该会话记录；完成判定只在主会话根读取自己的记录，子 Agent 的原因不参与主会话结果。
- 主会话根重新进入运行态（新一段）时清除上一段原因；完成判定读取后清除，避免跨段污染；未观察到原因时按 `unknown` 兜底并沿用既有完成提醒。
- `aborted` 在进入门禁前直接静默；`completed` / `error` / `blocked` / `unknown` 走既有 `emitDecision` 门禁后产生 `completed` 事件提醒并携带原因。
- 挂起请求的收敛只看此刻的 `turn/end` 原因，与完成候选状态无关；`completed` / `unknown` 不触发额外清理。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 正常完成归成功 | SignalSource | `turnEndReasonOf` → `completed` | 接收 turn end → 归一 |
| 1.2 | 运行出错归出错 | SignalSource | `turnEndReasonOf` → `error` | 接收 turn end → 归一 |
| 1.3 | 被中止归中止 | SignalSource | `turnEndReasonOf` → `aborted` | 接收 turn end → 归一 |
| 1.4 | 被阻塞归阻塞 | SignalSource | `turnEndReasonOf` → `blocked` | 接收 turn end → 归一 |
| 1.5 | 其他/缺失归其他不抛错 | SignalSource | `turnEndReasonOf` → `unknown` | 接收 turn end → 归一 |
| 1.6 | 最近一次原因决定停稳归类 | ReminderEngine | `SessionRecord.lastTurnKind`、`emitCompleted` | 多次 turn end 覆盖；根运行清除 |
| 1.7 | 只取主会话自身原因 | ReminderEngine | 按 `rootId` 读取会话记录 | 主会话停稳读取自己的记录 |
| 2.1 | 成功发完成提醒 | ReminderEngine | `emitCompleted` → `emitDecision('completed', reason:'completed')` | 停稳判定 |
| 2.2 | 出错发出错提醒且可辨识 | ReminderEngine, SystemNotifier, NotificationBridge | 提醒携带 `reason:'error'`；正文 `会话出错` | 停稳 → 通知呈现 |
| 2.3 | 阻塞发阻塞提醒且可辨识 | ReminderEngine, SystemNotifier, NotificationBridge | 提醒携带 `reason:'blocked'`；正文 `会话被阻塞` | 停稳 → 通知呈现 |
| 2.4 | 中止静默不补发 | ReminderEngine | `emitCompleted` 在 `aborted` 跳过 `emitDecision` | 停稳判定 |
| 2.5 | 其他保持既有完成提醒 | ReminderEngine | `reason:'unknown'` 走 `completed` 提醒；正文回退完成文案 | 停稳判定 |
| 2.6 | 归类不绕过既有门禁与等待 | ReminderEngine | 既有 `emitDecision`、`armSettle`、`reconcileWaiting`、超时 | 停稳/等待/门禁 |
| 2.7 | 无新配置/事件，沿用完成开关 | ReminderEngine | 只读 `config.completed.enabled` | 门禁 |
| 3.1 | 中止/出错/阻塞清挂起 | ReminderEngine | `ingestTurnEnd` 对三类终态 `retirePending` | 接收 turn end → 收敛 |
| 3.2 | 成功/其他不清仍有效挂起 | ReminderEngine | `ingestTurnEnd` 仅三类终态清理 | 接收 turn end → 收敛 |
| 3.3 | 缺失/未知不额外清挂起 | ReminderEngine | `unknown` 不进入清理分支 | 接收 turn end → 收敛 |
| 4.1 | 客户端与原生按原因取正文 | NotificationBridge, SystemNotifier | `notificationBodyOf(kind, reason)` | 通知帧 → 取正文 |
| 4.2 | 中止不投递完成通知 | ReminderEngine | 宿主判定层静默，不产生决定/帧 | 停稳判定 |
| 4.3 | 标题固定、正文固定无会话内容 | Shared | `NOTIFICATION_TITLE`、`NOTIFICATION_OUTCOME_BODIES` | 取正文 |
| 4.4 | 原生兜底文案与客户端一致 | SystemNotifier | `defaultText(kind, reason)` 共用共享解析 | 原生回退 |
| 4.5 | 客户端缺/非法原因降级显示 | NotificationBridge | `parseNotifyFrame` 忽略非法原因；解析函数回退 | 解析 notify 帧 |
| 4.6 | 旧宿主无原因仍可用 | NotificationBridge | `reason` 可选；缺省回退完成文案 | 解析 notify 帧 |
| 4.7 | 点击/权限/静默语义不变 | NotificationBridge, SystemNotifier | 既有 `show`、`openQuietly`、权限检查不变 | 通知呈现与点击 |
| 5.1 | 未知/扩展原因不中断后续 | SignalSource, ReminderEngine | 归一 `unknown`；`ingest` 异常边界不变 | 全链路 |
| 5.2 | 任一路异常不影响其他路 | Dispatcher, SystemNotifier, NotificationBridge | 既有 try/catch 与通道隔离保持 | 分派与呈现 |
| 5.3 | 不读写宿主未读/失败状态 | 全组件 | 不访问 `sessionStatus` 投影 | 边界约束 |
| 5.4 | 无 TTS/联网/新依赖/新素材；语义不变 | 全组件 | 不新增依赖、不改 `eventKinds`、不改单播/去重 | 边界约束 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| SharedReminderTypes | Shared | 归一原因、帧字段、固定通知正文真源 | 1.1–1.5, 2.1–2.5, 4.1–4.6 | 无 | Event, State |
| HostSignalSource | Host | 归一宿主 `turn/end` 原因 | 1.1–1.5, 5.1 | SharedReminderTypes（P0） | Event |
| ReminderEngine | Host | 保存最近原因、按原因完成判定、收敛挂起 | 1.6–1.7, 2.1–2.7, 3.1–3.3, 4.2, 5.1–5.2 | SharedReminderTypes（P0）, TimerPort（P0） | Service, State |
| ReminderDispatcher | Host | 将决定中的原因带入 `notify` 帧与原生通知 | 2.2, 2.3, 4.1, 5.2 | ReminderEngine（P0）, PlaybackHub（P0）, SystemNotifier（P1） | Event |
| SystemNotifier | Host | 原生通知按原因取固定正文并回退 | 2.2, 2.3, 4.1–4.4, 4.7, 5.2 | SharedReminderTypes（P0）, PlaybackHub（P1） | API |
| NotificationBridge | Client | 解析通知帧可选原因并按原因显示正文 | 2.2, 2.3, 4.1–4.7, 5.2 | SharedReminderTypes（P0） | Event, State |

### Shared

#### SharedReminderTypes（`src/shared/reminder-types.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 统一归一原因取值域、信号/决定/帧字段与按原因固定通知文案 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 4.1, 4.3, 4.5, 4.6 |

**Responsibilities & Constraints**
- 定义唯一的归一原因取值域，host 与 client 只引用此处，不各自复制字面量。
- 固定通知文案只存一份；不拼接会话正文、凭据或错误详情。
- 保持模块零校验库依赖，可被 browser 半区值导入。

**Contracts**：Service [ ] / API [ ] / Event [x] / Batch [ ] / State [x]

```typescript
export const TURN_END_KINDS = ['completed', 'error', 'aborted', 'blocked', 'unknown'] as const
export type TurnEndKind = (typeof TURN_END_KINDS)[number]

export type HostSignal =
  | { type: 'snapshot'; sessions: readonly HostSessionMeta[]; jobsAvailable: boolean }
  | { type: 'activity'; sessionId: string; running: boolean; parentId?: string; origin: HostOrigin }
  | { type: 'turnEnd'; sessionId: string; reason: TurnEndKind }
  | { type: 'pending'; sessionId: string; kind: 'question' | 'approval'; key: string; active: boolean }
  | { type: 'jobs'; sessionId?: string; activeCount: number; available: boolean }

export interface ReminderDecision {
  readonly occurrenceId: OccurrenceId
  readonly kind: EventKind
  readonly sessionId: string
  readonly sound: boolean
  readonly system: boolean
  readonly reason?: TurnEndKind
}

export type ReminderFrame =
  | { type: 'play'; occurrenceId: OccurrenceId; kind: EventKind; volume: number }
  | { type: 'notify'; occurrenceId: OccurrenceId; sessionId: string; kind: EventKind; reason?: TurnEndKind }

export const NOTIFICATION_OUTCOME_BODIES = {
  completed: '会话已完成',
  error: '会话出错',
  blocked: '会话被阻塞',
} as const

export function notificationBodyOf(kind: EventKind, reason?: TurnEndKind): string
```

- 前置条件：`kind` 为既有事件种类；`reason` 为可选归一原因（来自帧解析或宿主内部分类）。
- 后置条件：`notificationBodyOf` 对 `question` / `approval` 返回既有正文；对 `completed`：`error` → 会话出错、`blocked` → 会话被阻塞，其余（含缺省、`completed`、`unknown`、`aborted` 及任何未知值）→ 会话已完成。标题始终取 `NOTIFICATION_TITLE`。
- 不变量：`TURN_END_KINDS` 是唯一值域；`NOTIFICATION_BODIES.completed` 复用 `NOTIFICATION_OUTCOME_BODIES.completed`，三句既有正文不重复定义。

**Implementation Notes**
- 集成：`HostSignal` / `ReminderDecision` / `ReminderFrame` 字段均为可选或在现有联合上扩展，保持既有事件名与 `play` 帧不变。
- 校验：`TURN_END_KINDS` 供客户端解析白名单；`unknown` 为合法归一值，缺失/非法外部值不进入联合。
- 风险：旧版客户端只按 `kind` 取正文，会忽略 `reason`，在混合版本窗口显示旧的完成文案；包内 host+client 同版发布，刷新或更新后消失（记入 limits）。

### Host

#### HostSignalSource（`src/host/behaviors/signal-source.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 把宿主 `turn/end` 的 `reason.kind` 归一为 `TurnEndKind` 并发布 `turnEnd` |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 5.1 |

**Responsibilities & Constraints**
- `turnEndReasonOf` 只读 `reason.kind` 字符串，不传递 `reason.reason` 取消防因或 `reason.error` 细节。
- `completed` / `error` / `aborted` / `blocked` 原样归一；`max-tokens`、`interrupted`、`forked`、插件扩展、缺失、非字符串、空串一律 `unknown`。
- 订阅失败/载荷异常仍按既有降级，不影响其他信号与会话。

**Dependencies**
- 入向：宿主 `session/event`（P0）。
- 出向：`SharedReminderTypes.TurnEndKind`（P0）。

**Contracts**：Service [ ] / API [ ] / Event [x] / Batch [ ] / State [ ]

- 已发布：`HostSignal` 的 `turnEnd`。
- 已订阅：`session/event` 的 `turn/end`。
- 顺序/投递保证：与现有 `session/event` 处理同序发布；每个事件最多发布一条 `turnEnd`。

**Implementation Notes**
- 集成：仅替换 `turnEndReasonOf` 的联合与 switch 分支，调用点不变。
- 校验：单测覆盖四类原样、`blocked` 新增、`max-tokens` / `interrupted` / `forked` / 缺失 / 非对象/未知值 → `unknown`。
- 风险：若宿主未来改名 `reason.kind`，按既有结构收窄降级为 `unknown` 并保持完成提醒。

#### ReminderEngine（`src/host/behaviors/reminder-engine.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 记录主会话最近回合原因，在停稳时决定完成类提醒与静默，并在终态原因下收敛挂起 |
| Requirements | 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 4.2, 5.1, 5.2 |

**Responsibilities & Constraints**
- `SessionRecord` 增加可选 `lastTurnKind: TurnEndKind`；`ingestTurnEnd` 收到信号时写到 `sessions.get(signal.sessionId)`（会话未登记时仅做挂起清理，不失败）。
- 挂起收敛：`ingestTurnEnd` 对 `aborted` / `error` / `blocked` 调用 `retirePending`（按 `signal.sessionId` 查找既有挂起记录）；`completed` / `unknown` 不清理。这是对既有「仅 `aborted`」的扩展，不跨会话清根挂起。
- 新一段重置：主会话根由闲/等待重新进入 `running`（`applyRootActivity(rootId, true)`）时清除其 `lastTurnKind`，避免上一段原因污染下一段。
- 停稳判定：`emitCompleted(rootId, state)` 读取 `sessions.get(rootId)?.lastTurnKind ?? 'unknown'`，读取后清除该字段；`reason === 'aborted'` 时只完成候选状态重置（`phase='done'`、`armed=false`），不调用 `emitDecision`；其余原因带 `reason` 调用 `emitDecision('completed', rootId, reason)`。
- `emitDecision(kind, sessionId, reason?)` 在构造 `ReminderDecision` 时仅在 `reason !== undefined` 附带 `reason`；事件开关、静音时段、系统提醒开关与重复规则不变。所有进入 `emitCompleted` 的路径（稳定窗口、等待子 Agent、等待后台任务结束、30 秒超时）共用该判定。

**Dependencies**
- 入向：`HostSignal`（`activity`、`turnEnd`、`pending`、`jobs`、`snapshot`）（P0）。
- 出向：`ReminderDecision`（P0）、注入 `TimerPort`（P0）、`readConfig`（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
interface ReminderEngine {
  ingest(signal: HostSignal): void
  handleConfigChange(): void
  tick(): void
  dispose(): void
}
```

- 前置条件：信号按 `HostSignal` 联合传入；引擎已 `dispose` 时忽略。
- 后置条件：一次停稳判定最多触发一次 `emitDecision`（`aborted` 记 0 次）；`emitDecision` 的结果由既有门禁决定；错误不外抛。
- 不变量：原因只属主会话自身；`aborted` 不产生完成决策；`unknown` 产生与既有相同的 `completed` 决策（仅多 `reason:'unknown'`）；`question`/`approval` 决策不带 `reason`。

**Implementation Notes**
- 集成：`ingestTurnEnd` 先记录原因再按终态清理挂起；`emitCompleted` 是唯一新增判定点；`emitDecision` 追加可选参数。
- 校验：单测覆盖成功/出错/阻塞/中止/未知、最近一次覆盖、根重新运行清旧原因、子 Agent 原因不影响根、挂起在四类原因下的清/不清、门禁与等待路径携带原因、既有决定期望补 `reason`。
- 风险：若 `turn/end` 晚于稳定窗口结束才到达，本次按 `unknown` 兜底并保持既有完成提醒；下一段运行清除旧值，不把晚到原因带到下一段。

#### ReminderDispatcher（`src/host/behaviors/dispatcher.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 把决定的 `reason` 带入 `notify` 帧和原生通知入参，`play` 帧保持不变 |
| Requirements | 2.2, 2.3, 4.1, 5.2 |

**Responsibilities & Constraints**
- 构造 `notify` 帧时仅在 `decision.reason !== undefined` 附带 `reason`；`play` 帧不携带原因。
- 两路通道仍互不等待、各自吞错、按 `occurrenceId` 有界去重。

**Dependencies**
- 入向：`ReminderDecision`（P0）。
- 出向：`PlaybackHub`（P0）、`SystemNotifier`（P1）。

**Contracts**：Service [ ] / API [ ] / Event [x] / Batch [ ] / State [ ]

- 已发布：`ReminderFrame` 的 `play` / `notify`。

**Implementation Notes**
- 集成：仅修改 `dispatch` 中两处载荷构造与 `SystemNotifier.notify` 入参。
- 校验：单测断言 `notify` 帧含 `reason`、`play` 帧不含、无 `reason` 的决策（提问/授权）保持旧形状。
- 风险：无。

#### SystemNotifier（`src/host/behaviors/system-notifier.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 原生通知通道按原因取固定正文，客户端帧优先与原生回退不变 |
| Requirements | 2.2, 2.3, 4.1, 4.3, 4.4, 4.7, 5.2 |

**Responsibilities & Constraints**
- `NativeNotifierPort.notify` 入参扩展为 `{ sessionId; kind; reason? }`；`NativeNotifierOverrides.text` 扩展为 `(kind, reason?) => NotificationText`，缺省实现用 `notificationBodyOf(kind, reason)`。
- `createSystemNotifier.notify(frame)` 把 `frame.reason` 透传给 `native.notify`；`frame.reason` 缺省时不附带或传 `undefined`，由共享解析回退完成文案。
- 标题恒为 `NOTIFICATION_TITLE`；Electron 与平台命令桥共用同一 `NotificationText`。

**Dependencies**
- 入向：`NotifyFrame`（P0）、`NavigationPort`（P1）。
- 出向：共享 `notificationBodyOf`（P0）、平台命令/Electron 构造面（P1）。

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface NativeNotifierPort {
  isAvailable(): boolean
  notify(input: { sessionId: string; kind: EventKind; reason?: TurnEndKind }): boolean
  dispose?(): void
}
```

- 前置条件：调用方已按 `kind` 与可选 `reason` 构造入参；能力探测失败按不可用。
- 后置条件：成功投递返回 `true`；失败或不可用返回 `false` 不抛错；文案只来自共享映射。
- 不变量：标题与正文固定，不拼接会话正文或凭据；点击导航行为不变。

**Implementation Notes**
- 集成：只替换默认文案函数与透传字段，Electron/命令桥的投递与失败处理不变。
- 校验：单测覆盖成功/出错/阻塞默认正文、无原因回退完成正文、标题不变、原生端口收到 `reason`、既有权限/失败静默用例仍绿。
- 风险：平台命令参数只带固定正文，正文来自共享常量，无注入面。

### Client

#### NotificationBridge（`src/client/behaviors/notification-bridge.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 解析通知帧可选原因，按原因选择固定正文，缺省/非法值降级 |
| Requirements | 2.2, 2.3, 4.1, 4.3, 4.5, 4.6, 4.7, 5.2 |

**Responsibilities & Constraints**
- `NotifyFrame` 增加可选 `reason: TurnEndKind`；`parseNotifyFrame` 要求既有 `occurrenceId` / `sessionId` / `kind` 合法，`reason` 仅当它是 `TURN_END_KINDS` 成员时保留，否则忽略该字段而不丢弃整帧（保持缺省兼容）。
- `show(frame)` 使用 `notificationBodyOf(frame.kind, frame.reason)` 作为正文；标题、权限检查、构造失败静默、点击 `openQuietly`、`occurrenceId` 去重与 `dispose` 清空保持不变。
- 不读会话状态、不自行判定原因。

**Dependencies**
- 入向：`notify` 事件流帧（P0）。
- 出向：共享 `TURN_END_KINDS` / `notificationBodyOf`（P0）、浏览器 `Notification` 与注入的 `openSession`（P1）。

**Contracts**：Service [ ] / API [ ] / Event [x] / Batch [ ] / State [x]

```typescript
interface NotifyFrame {
  readonly occurrenceId: string
  readonly sessionId: string
  readonly kind: EventKind
  readonly reason?: TurnEndKind
}
```

- 前置条件：收到 `type: 'notify'` 的事件流数据。
- 后置条件：合法帧按原因与非原因字段展示；缺 `reason` 或 `reason` 非法仍展示并按完成文案回退；既有非法帧（空 occurrence/session、未知 kind、坏 JSON）仍丢弃。
- 不变量：不新增状态字段或持久化；去重只按 `occurrenceId`。

**Implementation Notes**
- 集成：在 `parseNotifyFrame` 末尾按白名单收窄 `reason`；`show` 的 `body` 改为共享解析结果。
- 校验：单测覆盖成功/出错/阻塞正文、缺省与非法 `reason` 回退完成正文、旧帧无 `reason` 行为不变、点击与权限失败静默不变。
- 风险：旧客户端忽略 `reason`，混合版本窗口文案为旧完成文案；不丢通知。

## Data Models

### Domain Model

- **TurnEndKind**：`completed`（成功）、`error`（出错）、`aborted`（中止）、`blocked`（阻塞）、`unknown`（其他/缺失）。它是宿主内部与协议唯一的归一原因值域。
- **会话近期原因**：每条 `SessionRecord` 最多保留一个 `lastTurnKind`，表示该会话最近一次 `turn/end` 的归一原因；主会话根重入运行或完成判定读取后清除。该值不落盘、不跨宿主机重启保留。
- **完成类提醒**：`kind: 'completed'` 的 `ReminderDecision` / `ReminderFrame`；其 `reason` 仅取 `completed` / `error` / `blocked` / `unknown`。`aborted` 不产生完成类提醒。
- **通知正文映射**：

| 请求事件 | 原因 | 固定正文 |
| --- | --- | --- |
| completed | completed / unknown / 缺省 / 非法 | 会话已完成 |
| completed | error | 会话出错 |
| completed | blocked | 会话被阻塞 |
| question / approval | 任意 | 既有对应正文不变 |

### Data Contracts & Integration

**事件流帧兼容规则**
- `notify` 帧：`{ type:'notify', occurrenceId, sessionId, kind, reason? }`；`reason` 为可选字符串，取值 `TURN_END_KINDS`。`type` / 端点 / 角色 / 事件名 / 心跳不变，`REMINDER_FRAME_VERSION` 维持 `1`。
- `play` 帧：形状不变（不含原因），播放桥无需解析原因。
- 旧宿主 → 新客户端：`notify` 帧缺 `reason` → 按完成文案回退，不丢通知。
- 新宿主 → 旧客户端：旧客户端忽略 `reason`，按原有 `kind` 显示（可能显示旧完成文案）；不报错、不丢通知。
- 新宿主 `aborted`：在宿主判定层不生成决定或帧，客户端与原生通道均不收到该次完成通知。

**NotifyFrame 校验**
- `occurrenceId`、`sessionId` 非空字符串；`kind` 为 `eventKinds` 成员；`reason` 若出现必须是 `TURN_END_KINDS` 成员；不满足 `reason` 只忽略原因，不丢弃帧。

## Error Handling

### Error Strategy

- 原因值异常（非字符串、空串、未知、插件扩展）在信号源归 `unknown`，不抛错、不阻断后续信号；引擎对 `unknown` 仍产生既有完成提醒（多带 `reason:'unknown'`）。
- 引擎既有入口 try/catch 保留：`ingest`、`handleConfigChange`、`tick` 异常不外抛；`emitDecision` 捕获发射异常并消费本次决定，不重试。
- 通知桥与原生通知的权限失败、构造失败、命令失败、写入失败继续静默吞掉并各自隔离，互不影响另一路。
- 客户端 `reason` 非法或缺失时不抛错，按完成文案回退，不影响既有字段校验与其他帧。

### Error Categories and Responses

- **未知/缺失原因**：归 `unknown`（信号源）或忽略 `reason`（客户端帧解析）；保持既有完成提醒/文案。
- **`aborted` 回合**：不产生完成提醒；已存在的挂起请求已在 `turnEnd` 时 retire；不排补发。
- **宿主事件缺失或订阅失败**：沿用既有“能力不可用”降级，无信号即不提醒、不抛错。
- **通知通道失败**：客户端写失败回退原生、原生失败静默；声音通道不受影响。

### Monitoring

- 不新增遥测、日志或外部上报。引擎与信号源既有降级不额外打印敏感内容；原因仅取 `kind` 字符串，不记录错误详情或凭据。

## Testing Strategy

### 单元测试

- **SharedReminderTypes**：`TURN_END_KINDS` 恰含五值；`notificationBodyOf` 对成功/出错/阻塞/缺省/`unknown`/非法值/提问/授权的映射；固定标题与三句既有正文不回归。
- **HostSignalSource**：`completed` / `error` / `aborted` / `blocked` 原样归一；`max-tokens` / `interrupted` / `forked` / 扩展值 / 缺失 / 非对象 → `unknown`；载荷异常不抛错。
- **ReminderEngine**：
  - 主会话 `turn/end` 成功/出错/阻塞/未知后停稳：分别发出带对应 `reason` 的 `completed` 决定；`aborted` 不发决定。
  - 最近一次原因覆盖先前原因；根重新 `running` 清空上段原因，下段停稳不继承；子 Agent 的 `turn/end` 不改变根原因。
  - `aborted` / `error` / `blocked` 收敛该会话挂起并停重复；`completed` / `unknown` 不清理既有挂起。
  - 门禁（完成开关关闭、静音时段、系统提醒开关、等待后台/子 Agent、30 秒超时）行为不变，原因只随成功发出的决定携带；提问/授权决定不带 `reason`。
  - 既有完成决定断言同步补齐 `reason`（未收到 `turnEnd` 的旧用例期望 `unknown`）。
- **ReminderDispatcher**：`reason` 透传 `notify` 帧；`play` 帧不带原因；无原因决定保持旧形状；通道隔离与去重不回归。
- **SystemNotifier**：成功/出错/阻塞默认正文；缺省回退完成文案；标题固定；原生端口收到 `reason`；权限/失败静默不回归。
- **NotificationBridge**：成功/出错/阻塞正文；缺 `reason` 与非法 `reason` 回退完成正文且不丢帧；既有坏帧丢弃、去重、点击、权限与 dispose 行为不变。

### 集成测试

- `host-playback-notification.spec.ts`：真实信号源 + 引擎 + 分派器 + 事件流路由 + 两桥，验证 `turn/end` 原因经决定与 `notify` 帧到达客户端并按原因显示；`aborted` 停稳不发任何帧/原生通知；原生回退通道在无 `notify` 连接时按原因发正文。
- 组合根级：同一 `apply` 装配下既有播放、配置热更新、挂起重复与静默时段回归不失效。

### E2E/UI 测试

- 不新增 UI 或设置卡，无需新增浏览器 E2E 场景；沿用既有客户端通知桥单测与装配级 SSE 测试覆盖可观察行为。

## Migration Strategy

- 无配置 schema、存储或路由迁移；已有配置文件与设置卡保持不变。
- 帧新增可选字段遵循 `REMINDER_FRAME_VERSION = 1` 的向后兼容约定，不升版本、不改端点；宿主与客户端同包发布，刷新页面即加载新客户端。
- 文档同步：包中英文 README、内部契约与 limits 中「不区分结束原因」「只按三种类正文」「仅中止清挂起」等旧事实改为按原因的行为与新的协议可选字段；未变化的配置、播放与宿主依赖条目保持原样。

## Open Questions / Risks

- **事件到达顺序**：`turn/end` 与 `agent/status idle` 为独立事件。设计按「窗口到期时读取最近原因、缺失走 `unknown`」处理先后不敏感；若宿主未来把 `turn/end` 延后到稳定窗口之后，则该次按 `unknown` 保留既有提醒，下一段运行清旧原因，不会错标下一段。
- **未知原因覆盖范围**：`max-tokens`、`interrupted`、`forked` 与插件扩展类型统一按 `unknown` 保留既有完成提醒；若未来要把其中某一类也静默或单独提示，属新需求与新 spec。
- **旧客户端混用窗口**：新宿主 + 旧客户端只显示旧完成正文，但不丢通知、不报错；需刷新或更新包内客户端消除差异。
- **不读宿主 `completionFailed`**：该只读面只覆盖出错且依赖未读派生，不能表达中止/阻塞；本设计明确不依赖它，避免客户端重新判定。
