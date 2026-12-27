# 设计文档

## Overview

**Purpose**：本功能向多会话工作台使用者交付「任务真正结束时响一声」的完成提醒，并把判据从「主会话自己停下」改回「整棵会话树停稳」。

**Users**：同时开着多个会话与子代理、经常切到别的标签页或别的应用做事的使用者。

**Impact**：改变完成音的触发口径——由逐行 `running` 边改为按根聚合的整树空闲边，并重新把子代理会话纳入判定；伴随引擎引入一个可注入的 settle 计时器。

### Goals

- 主会话与全部子代理都停下时，整棵树只响一声完成音。
- 发声判定与使用者当前查看哪个会话、侧栏展开到哪一行无关。
- 提问与授权通道保持即时，子代理行仍静默。

### Non-Goals

- 子代理的提问 / 授权是否发声（保持静默，不在本 feature）。
- 「主会话先停就先响一声」的并存语义（明确不做）。
- 宿主 GUI 的会话状态点、完成原因的区分、声音素材与音量。
- failed / 错误音通道与宿主 kind 校准（v0.6 起已下线，不恢复）。

## Boundary Commitments

### This Spec Owns

- 完成音的判定范围与触发时机（整树空闲 + settle 窗口）。
- 状态帧的成员与字段：哪些会话进帧、行上携带 `parentId`。
- 引擎内部状态：每会话的上一帧运行态、父子映射、每个根的忙闲与挂起计时。
- 已播请求记忆（`sessionId|kind|key`，最多 10 条）的语义。
- 包内说明文档与版本号一致性（0.7.1 → 0.7.2）。

### Out of Boundary

- 宿主 `ui-session` / `ui-workspace` 的状态行、绿点与呈现逻辑——只按结构读取，不改。
- 子代理的提问 / 授权提醒；任何按视图可见性调整发声的行为。
- 声音素材、音量、语音路由与自定义音频上传。
- 系统通知、toast、标题闪烁。
- 其余插件包与宿主包。

### Allowed Dependencies

- `ctx.uiSession.sessionStatus`：每会话一行的 `running` / `pendingInteraction`（P0）。
- `ctx.sessions.list`：`byId[id].parentId` 与 `byId[id].origin`（P0）。
- `ctx.configForms` 的 settings 命名空间 `heavenzhen999-dsh-session-notification`（P1）。
- 包内 `sounds.ts` 的播放链与 `shared/config.ts` 的默认值（P0）。
- 不允许新增 `@deepseek-ai/*` 值依赖（browser 纯度门）；宿主类型一律结构读取。

### Revalidation Triggers

- 宿主 `sessionStatus` 行的字段变化（`running` 语义、新增或移除 `completionUnread`）。
- `SessionSummary` 的 `parentId` / `origin` 字段改名或语义变化。
- 子代理会话不再作为独立条目出现在 `sessions.list.byId` 中。
- 宿主把「整树空闲」直接投影为某个字段（届时本设计的树聚合可整体退役）。

## Architecture

### Existing Architecture Analysis

当前实现是一条单向链：`sessionStatus` 快照 × 会话列表快照（仅取 `origin`）→ `statusFrameOf` 成帧 → `startEngine` 行差分 → `playKindSound`。四段各自无状态或有界状态，装配集中在 `client/index.ts` 的一个 `ctx.effect` 内。

必须保持的既有模式：

- 判定核心（成帧 + 引擎）零宿主 import，依赖一律注入，可纯函数测试。
- 播放链单条、静默纪律（任何失败只跳过本次播放）。
- 首帧只登记基线，刷新页面不补响历史。

需要被改掉的既有约束：「本组件不计时」（`engine.ts` 模块头）——本次新增 settle 后必须改为「计时可注入」。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Status[uiSession sessionStatus] --> Frame[StatusFrameBuilder]
    List[sessions.list byId] --> Frame
    Frame --> Engine[CompletionEngine]
    Engine --> Roots[RootState busy and settle]
    Roots --> Play[playKindSound]
    Roots --> Pending[pending 通道]
    Settings[configForms] --> Engine
```

**Architecture Integration**：

- 选定模式：在既有单向链上增加一段「按根聚合」，不新增横向层次。
- 领域边界：成帧面只知道「行怎么拼」，引擎面只知道「树怎么判」，装配面只知道「订阅什么」。
- 保留的既有模式：注入式依赖、纯函数成帧、单播放链、首帧基线。
- 新组件的理由：无新组件，只有既有三个文件的职责扩张（见 File Structure Plan）。
- Steering 符合度：依赖方向仍是 `shared → client/behaviors → client`，不反向；无新增依赖。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / CLI | 既有 React 19 + 插件 client 半区 | 无 UI 改动 | 本 feature 不碰组件 |
| 后端 / 服务 | 无 | — | 不改宿主与路由 |
| 数据 / 存储 | 无持久化 | 判定状态全在内存 | 刷新即重置（既有口径） |
| 消息 / 事件 | 宿主 `HostObservable` 快照订阅 | 帧的来源 | 只读，不发布事件 |
| 基础设施 / 运行时 | 浏览器 `setTimeout` 经注入包装 | settle 计时 | 测试用假计时器 |

## File Structure Plan

### Directory Structure

```
packages/dsh-session-notification/
├── src/
│   ├── client/
│   │   ├── behaviors/
│   │   │   ├── status-frame.ts   # 成帧：行集合与字段（增 parentId，取消子代理过滤）
│   │   │   └── engine.ts         # 判定：树聚合、settle、pending 通道、已播记忆
│   │   └── index.ts              # 装配：订阅两个快照、注入 schedule、生命周期
│   └── shared/
│       └── config.ts             # 不动：配置面与本 feature 无关
├── tests/
│   ├── client/
│   │   ├── behaviors/
│   │   │   ├── status-frame.spec.ts  # 改：子代理行入帧、parentId 透传
│   │   │   └── engine.spec.ts        # 改：树聚合与 settle 用例
│   │   ├── e2e-playback.spec.ts      # 改：子代理活动的播放次数断言
│   │   └── client-inject.spec.ts     # 补：两个快照都订阅
│   ├── version.spec.ts               # 改：0.7.2
│   └── package-assets.spec.ts        # 改：0.7.2
├── README.md                         # 改：判定范围与延迟说明
└── docs/limits/session-notification.md  # 改：范围、延迟、淘汰语义
```

### Modified Files

- `src/client/behaviors/status-frame.ts` — 行增 `parentId`；取消 `origin !== 'main'` 的过滤；`originOf` 三态语义不变。
- `src/client/behaviors/engine.ts` — 完成判定改为按根聚合 + settle；新增 `schedule` 注入与 `SETTLE_MS` / `TREE_SETTLE_MS` 常量；`MAX_SESSIONS` 上调到 2048；模块头不变量改写。
- `src/client/index.ts` — 同时订阅 `statusSource` 与 `ctx.sessions.list`；`schedule` 用 `setTimeout` 实现并在 disposer 中清理。
- 三个测试文件与两个版本点位（见上节），以及 `README.md`、`docs/limits/session-notification.md`。

## System Flows

```mermaid
graph TB
    A[收到状态帧] --> B{首帧}
    B -->|是| C[登记基线 不发声]
    B -->|否| D[按 parentId 聚合到根]
    D --> E{子树内有 running}
    E -->|是| F[取消该根挂起计时 标记忙]
    E -->|否| G{原先忙}
    G -->|否| H[保持空闲 不发声]
    G -->|是| I[启动 settle 250 或 1200]
    I --> J{期间重新忙}
    J -->|是| F
    J -->|否| K[到期仍空闲 派发完成音]
```

流程层面的决策：

- settle 由「该根最后一个忙转闲」启动，只有到期时刻仍空闲才派发；重新变忙即取消。
- 根行本帧缺席时不派发（fail-closed），避免在父子映射不完整时误响。
- pending 通道与上面这条流程并行，不经过 settle。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 全树停稳播一次 | CompletionEngine | `startEngine` / `RootState` | 树聚合 + settle |
| 1.2 | 子代理先停保持静默 | CompletionEngine | `busyOf` | 树聚合 |
| 1.3 | 抖动只认最后一次 | CompletionEngine | `schedule` 取消回调 | settle 取消 |
| 1.4 | 重复上报不重播 | CompletionEngine | `states` 差分 | 帧差分 |
| 1.5 | 首帧只登记 | CompletionEngine | `baselined` 标志 | 帧差分 |
| 1.6 | 停稳后约 1.5 秒内 | CompletionEngine | `SETTLE_MS` / `TREE_SETTLE_MS` | settle |
| 2.1 | 与查看哪个会话无关 | EngineWiring | 全量快照成帧 | 帧合成 |
| 2.2 | 折叠展开不改判定 | EngineWiring | 不读可见性/retain 字段 | 帧合成 |
| 3.1 | 主会话提问即时 | CompletionEngine | `dispatchPending` | pending 通道 |
| 3.2 | 子代理提问静默 | CompletionEngine | `shouldPlay` 的 origin 判据 | pending 通道 |
| 3.3 | 同一请求只响一次 | CompletionEngine | `played` 记忆 | pending 通道 |
| 4.1 | 无状态快照不启动 | EngineWiring | 服务存在性判空 | 装配 |
| 4.2 | 无列表行全静默 | StatusFrameBuilder | `originOf` → `unknown` | 帧合成 |
| 4.3 | 会话消失按已停止 | CompletionEngine | `running` 每帧覆盖 | 帧差分 |
| 5.1 | 文档单一口径 | README / limits | — | — |
| 5.2 | 版本一致 0.7.2 | 版本点位六处 | — | — |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| StatusFrameBuilder | client/behaviors | 把两份宿主快照拼成状态帧 | 1.1, 2.1, 4.2 | 无（纯函数） | Service |
| CompletionEngine | client/behaviors | 按根判定完成边、派发完成音与挂起音 | 1.1–1.6, 3.1–3.3, 4.3 | StatusFrameBuilder 的帧（P0）、`play`（P0）、`schedule`（P0） | Service / State |
| EngineWiring | client | 订阅两个快照、注入配置与播放、管理生命周期 | 2.1, 2.2, 4.1 | `uiSession`（P0）、`sessions`（P0）、`configForms`（P1） | State |

### client/behaviors

#### StatusFrameBuilder

| 字段 | 细节 |
| --- | --- |
| Intent | 把每会话状态行与会话列表行拼成一帧，供引擎差分 |
| Requirements | 1.1, 2.1, 4.2 |

**Responsibilities & Constraints**

- 只做字段投影与来源判定，不持有状态、不订阅、不计时。
- 帧成员 = 状态快照的全部行；不再按 `origin` 过滤。
- `origin` 三态（`main` / `subagent` / `unknown`）语义不变，只作发声许可，不作过滤。

**Dependencies**

- 入向：无（纯函数）。
- 出向：无。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
export type OriginEvidence = 'main' | 'subagent' | 'unknown'

export interface StatusRow {
  sessionId: string
  running: boolean
  /** 父会话标识；缺失表示该行没有父（根候选）。 */
  parentId?: string | undefined
  pendingKind?: EventKind | undefined
  pendingKey?: string | undefined
  origin: OriginEvidence
}

export interface StatusSourceRow {
  running?: boolean
  pendingInteraction?: { kind?: string; key?: string } | undefined
}

export interface SessionListRow {
  origin?: string
  parentId?: string
}

export function statusFrameOf(
  statuses: ReadonlyMap<string, StatusSourceRow>,
  rowsById: Readonly<Record<string, SessionListRow | undefined>>,
): StatusRow[]
```

- 前置条件：两个快照均取自当前时刻，允许为空。
- 后置条件：每个状态行恰好产出一行；`running` 缺失按 `false`；`pendingKind` 无法映射时不产生挂起字段。
- 不变量：输出不含 `statuses` 之外的会话；不读取任何可见性或 retain 字段。

**Implementation Notes**

- 集成：`parentId` 直接取 `rowsById[id]?.parentId`，`origin` 沿用既有 `originOf` 三态。
- 校验：`parentId` 为空串时按缺失处理。
- 风险：列表行缺失时 `origin` 为 `unknown` 且 `parentId` 未知，该行会被当作独立根考虑（见引擎的静默规则）。

#### CompletionEngine

| 字段 | 细节 |
| --- | --- |
| Intent | 维护每会话运行态与父子映射，判定每个根的忙闲并派发声音 |
| Requirements | 1.1–1.6, 3.1–3.3, 4.3 |

**Responsibilities & Constraints**

- 树聚合：沿 `parentId` 上溯到根。父链断裂或父从未出现过时，该行自身为根；父链成环时整环收敛到同一个代表根（环内标识最小者），不得把一个环拆成多个根——否则环内逐个停下会被误判为整树空闲。
- 根 id 漂移：某帧算出的根与上一帧不同（例如父行先缺席后出现，子行原先自成根）时，新根的前一帧忙态取「其本帧成员在上一帧的忙态并集」，据此补出忙→闲边，不丢完成音。
- 忙闲：根子树内任一行 `running === true` 即整树忙；该判断只看本帧的行状态。
- settle：由忙转闲启动计时（无后代的根 `SETTLE_MS = 250`，有后代的根 `TREE_SETTLE_MS = 1200`），到期仍空闲才派发；期间重新变忙即取消。
- 发声许可：根行 `origin === 'main'`，且配置里该事件未被关闭。
- pending 通道：逐行差分，与树判定并行，立即派发；子代理行由 `shouldPlay` 的 origin 判据静默。
- 容量：状态表 `MAX_SESSIONS = 2048`，按插入序淘汰；父子映射与状态表同寿命。

**Dependencies**

- 入向：`statusSubscribe` 的帧（P0）。
- 出向：`play`（P0）、`schedule`（P0）、`getConfig`（P1）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```typescript
export const SETTLE_MS = 250
export const TREE_SETTLE_MS = 1200
export const MAX_SESSIONS = 2048
export const MAX_PLAY_MEMORY = 10

export interface EngineDeps {
  getConfig(): Readonly<Config>
  /** 状态帧订阅：立即回调一次首帧；返回解绑函数。 */
  statusSubscribe(fn: (rows: readonly StatusRow[]) => void): () => void
  /** 发声分派。 */
  play(kind: EventKind, cfg: { volume: number }): void
  /** 延时调度：返回取消函数；引擎不直接使用宿主计时器。 */
  schedule(ms: number, fn: () => void): () => void
}

export function startEngine(deps: EngineDeps): () => void

export function shouldPlay(
  config: Readonly<Config>,
  kind: EventKind,
  origin: OriginEvidence,
): boolean
```

- 前置条件：`schedule` 必须在注册后异步回调（同步回调会让到期身份校验失效）；其返回的取消函数可重复调用。
- 后置条件：`startEngine` 返回的停止函数幂等；停止后不再派发任何声音，并取消全部挂起计时。
- 不变量：同一根的同一个空闲段最多派发一次完成音；`completed` 不进入已播记忆。

##### State Management

- 状态模型：`states: Map<sessionId, { running, pendingKind, pendingKey }>`、`parentOf: Map<sessionId, string | null>`、`roots: Map<rootId, { busy, origin, cancel }>`（`origin` 供到期时刻回放来源）、`played: Set<string>`。
- 持久化与一致性：全内存，刷新即重置（既有口径）。
- 并发策略：单线程顺序处理每帧；`stopped` 标志拦截迟到回调。

**Implementation Notes**

- 集成：`parentOf` 只增不删、随容量淘汰（淘汰等同「从未见过」）；`running` 每帧按出现与否覆盖。
- 校验：根行本帧缺席时不派发完成音。
- 风险：历史会话累积导致 `parentOf` 膨胀，由 `MAX_SESSIONS` 淘汰兜底。

### client

#### EngineWiring

| 字段 | 细节 |
| --- | --- |
| Intent | 把两个宿主快照、配置与播放链接成一条链，并管理订阅生命周期 |
| Requirements | 2.1, 2.2, 4.1 |

**Responsibilities & Constraints**

- 同时订阅 `statusSource` 与 `ctx.sessions.list`，任一变化都重新合成整帧。
- `uiSession.sessionStatus` 缺失时不启动引擎、不订阅、不发声、不抛错。
- 不读取任何视图可见性或 retain 字段。

**Dependencies**

- 入向：`ctx.uiSession`（P0）、`ctx.sessions`（P0）、`ctx.configForms`（P1）。
- 出向：`startEngine`（P0）、`playKindSound`（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

**Implementation Notes**

- 集成：`schedule: (ms, fn) => { const id = setTimeout(fn, ms); return () => clearTimeout(id) }`。
- 校验：两处订阅都必须包进同一个 `ctx.effect`，disposer 负责解绑与停止引擎。
- 风险：两个快照的更新顺序不同步时，帧可能短暂出现「父行已更新、子行未更新」；settle 窗口吸收该抖动。

## Data Models

### Domain Model

- **会话**：一个可运行的执行单元，带 `sessionId`、`parentId`（可空）、`origin`（`main` / `subagent` / `unknown`）、`running`。
- **根**：无 `parentId` 且 `origin === 'main'` 的会话；判定与发声以根为单位。
- **空闲段**：根子树从「至少一行运行中」变为「无行运行中」的那段时间起点，直到下一次变忙或派发完成音。

### Logical Data Model

| 结构 | 键 | 值 | 生命周期 |
| --- | --- | --- | --- |
| `states` | `sessionId` | `running` / `pendingKind` / `pendingKey` | 随帧更新，超容量淘汰 |
| `parentOf` | `sessionId` | 父 `sessionId` 或 `null` | 只增不删，随容量淘汰 |
| `roots` 前值 | `rootId` | 该根上一帧的忙态 | 根 id 漂移时由成员上一帧忙态并集补齐 |
| `roots` | `rootId` | `busy`、根来源与挂起计时取消函数 | 随根出现建立，停机清空 |
| `played` | `sessionId\|kind\|key` | 无 | 最多 10 条，插入序淘汰，命中不续命 |

一致性与完整性：`roots` 的 `busy` 必须等于「上一帧聚合结果」，不得由计时器回调反推；取消函数在 `busy` 转真或派发后置空。

## Error Handling

**错误策略**：所有判定面异常一律静默跳过本次发声，不抛错、不降级为其它声音、不写控制台噪声（既有静默纪律）。

| 情形 | 响应 |
| --- | --- |
| 宿主不提供 `sessionStatus` | 不启动引擎、不订阅、不发声（4.1） |
| 列表快照缺失或该会话不在列表 | `origin` 记 `unknown`，不发声（4.2） |
| 根行本帧缺席 | 跳过该根本次派发（fail-closed） |
| 帧构建抛错 | 先解绑订阅再抛（既有原子订阅纪律） |
| 播放链失败 | 只跳过本次播放 |

**监控**：本 feature 不新增日志出口；判定只在内存中流转，排障依赖测试与宿主控制台既有输出。

## Testing Strategy

### 单元测试

- `status-frame.spec.ts`：子代理行与 `unknown` 行进入帧；`parentId` 透传与空串归一；`running` 缺失按空闲。
- `engine.spec.ts`：主会话 + 两子代理全停后恰好一声；子代理先停不响；忙→闲→忙→闲只响最后一次；首帧不响；根行缺席不响；子代理单独成根不响；`stop()` 后不响且计时被取消。

### 集成测试

- `client-inject.spec.ts`：两个快照都被订阅；`sessionStatus` 缺失时不启动引擎。
- `e2e-playback.spec.ts`：给定帧序列断言播放次数与顺序（整树空闲一次、子代理先停零次）。

### E2E / UI

- 真实 GUI 冒烟：开一个主会话派子代理跑短任务，切到别的标签页，确认整树结束后听到一次完成音；随后在主会话内发起提问，确认提问音仍然即时。

### 验收命令

```bash
pnpm -C packages/dsh-session-notification test > /tmp/sn-test.log 2>&1; echo RC=$?; tail -n 30 /tmp/sn-test.log
pnpm check:all > /tmp/gate.log 2>&1; echo RC=$?; tail -n 30 /tmp/gate.log
```
