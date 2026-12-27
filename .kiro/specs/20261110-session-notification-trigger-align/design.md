# 设计文档

## Overview

**Purpose**：让 `dsh-session-notification` 的「响不响 / 响哪种」只依赖宿主浏览器侧的会话状态快照，用相邻两帧的行差分得到「停下」与「新挂起」两类边，并把声音种类收敛为完成 / 提问 / 授权三类。

**Users**：在 DeepSeek Harness Web GUI 里跑长任务的开发者——他们切走或并行做别的事，靠声音判断「某个主会话停了」或「它在等我回答」。

**Impact**：host 半区从「会话事件桥 + 有界缓存 + 两条端点」缩为「一条语音转发端点」；client 半区从「两套订阅 + 树级忙闲 + 双 settle 定时器 + 远端校准」缩为「一套订阅 + 行差分」；`failed` 事件与对应语音资产退场。v0.6.0 已把每事件配置行收窄为开关（音色概念已删除），本 spec 在此基础上只做「事件种类」与「触发判据」两层收窄，不重开音色面。

### Goals

- 触发判据只有一个来源：`uiSession.sessionStatus` 的每会话一行（`running` / `pendingInteraction`）。
- 每个主会话 `running` 由 true 变 false 时响一声完成音；失败同样用这一声。
- 挂起交互出现即响，同一请求不重发，请求标识更新或消失后重现才再响。
- host 端暴露面收敛为一条语音转发端点。
- 版本升到 `0.7.0`（在 v0.6.0 之后），文档与实现不再存在两套说法。

### Non-Goals

- 不区分「这一轮成功还是失败」——宿主侧没有该信息。
- 不按会话 / 按工作区区分配置。
- 不做 `completionUnread` 的已读语义与擦除去重。
- 不为旧世代宿主（只有 `pendingInteractions`）保留降级路径。
- 不改设置卡外壳、实时写入通路与音量控件。
- 不恢复音色（`SoundChoice`）与其下拉、默认音映射——v0.6.0 已删除，本 spec 不得将其带回。

## Boundary Commitments

### This Spec Owns

- 触发判据：什么算「停下」、什么算「新挂起」，以及对应的静默规则。
- 声音种类值域：`EventKind = completed | question | approval`。
- 设置卡内的事件行集合（三行）与对应 i18n 键。
- host 半区暴露的端点集合（只保留语音转发）与语音资产白名单。
- 帧契约 `StatusRow`（含 `origin` 三态）与引擎的会话状态表不变量。
- 上述事实在包 README、`docs/limits/session-notification.md`、根 README 与版本 lockstep 点位中的表述。

### Out of Boundary

- 宿主 GUI 的状态点渲染、`SessionStatus` 字段本身（若宿主补「结束原因」，由后续 spec 处理）。
- 设置卡折叠外壳、`SettingsCardShell` 的快照订阅与写入记账（`20261104-spec-settings-card-migration` 拥有）。
- 设置写入口径（`commit` / `commitPath` 语义，`20261104-spec-shell-path-write` 拥有）。
- 播放链内部实现（Web Audio 图、音量归一、IndexedDB 自定义音频、静默纪律）：`session-notification-voice-only` 已定型，本 spec 只改调用参数。
- 存量 `sound: none` → `enabled: false` 的一次性迁移（v0.6.0 已落地，本 spec 不重做）。
- 其余 9 个插件包、`历史计划归档`、条款与门禁脚本。

### Allowed Dependencies

- `@deepseek-ai/dsh-client-ui-session` 提供的 `ctx.uiSession.sessionStatus`（结构读取，不引入类型依赖）。
- `ctx.sessions.list` 的 `byId` 行（只读 `origin`，不订阅）。
- `ctx.webServer.register`（`kind: 'exact'` 路由）。
- `@heavenzhen999/dsh-plugin-shared` 的设置卡外壳与 `Switch` / `SettingRow`。
- 依赖方向约束：`shared/` 为零依赖叶子，可被 client 与进程侧同时引用；client 半区禁止 import `behaviors/config.ts`（会把 schemastery 拖进浏览器 bundle）。

### Revalidation Triggers

- 宿主 `SessionStatus` 字段改名、增删（尤其新增「结束原因」）→ 本 spec 的判据与 `docs/limits` 需重新校验。
- `sessions.list` 行不再携带 `origin` → 子代理过滤失效，需重新确认静默口径。
- `EventKind` 增删 → 设置卡、i18n、语音资产白名单三处必须同步。
- 语音路由的查询参数或用例路径变化 → `voice-cache.ts` 的 URL 拼装需同步。
- 设置卡事件行的形状（`{ enabled: boolean }`）变化 → 本 spec 的 `dispatch` 读值与卡内下标需重验。

## Architecture

### Existing Architecture Analysis

现状（HEAD `5613020`）仍把「何时响」与「响哪种」拆在两条链上：

- client 侧从 `sessions.list` 快照差分出 `running` 边，走 250ms 会话级 settle（只发 `failed`）；再从父子索引算子树忙闲，走 1200ms 树级 settle 发 `completed`；`nodeKinds` 词汇表运行时恒空。
- host 侧订阅 `session/event`，把 `turn/end.reason.kind` 归并为 completed / failed 写进 `(sessionId → kind)` 有界缓存，由 `GET /dsh-session-notification/kind` 回给浏览器；client 在 settle 窗口内并发 fetch 校准。
- 两链的状态各自维护，且都不等于 GUI 状态点的来源，于是出现「绿点亮着却没响」「失败响成完成音」这类不一致。

v0.6.0（`20261110-session-notification-voice-only`）已把配置行收窄为 `{ enabled }`、播放链收窄为「内置语音 + 上传覆盖」，`sound` / `SoundChoice` / 合成音兜底全部退场。本 spec 不动这两层，只删事件种类与判据。

既有约束：五面布局（`client/` / `routes/` / `behaviors/` / `shared/`）、`shared/` 零依赖叶子、client 半区禁引 schema 面、播放链静默纪律（失败即静默、不降级）。

### Architecture Pattern & Boundary Map

选定模式：**单源状态快照 + 行差分（edge detection over polling snapshots）**。宿主只给状态，插件把相邻两帧差成事件。

```mermaid
graph TB
    subgraph Host
        SessionStatus[uiSession sessionStatus]
        SessionList[sessions list rows]
        WebServer[webServer register]
    end
    subgraph ClientAdapter
        FrameAdapter[status frame builder]
    end
    subgraph ClientCore
        Engine[trigger engine]
        Player[sound player]
    end
    subgraph ClientUI
        SettingsCard[settings card three rows]
    end
    SessionStatus --> FrameAdapter
    SessionList --> FrameAdapter
    FrameAdapter -->|StatusRow frame| Engine
    SettingsCard -->|config snapshot| Engine
    Engine -->|kind plus volume| Player
    Player -->|GET voice| WebServer
```

**Architecture Integration**：

- 领域边界：host 侧只剩「把字节发出去」；client 侧分成「适配（把宿主面翻译成帧）」与「判定（把帧差成边）」两段，适配层可在不改判定层的前提下跟着宿主换代。
- 保留的既有模式：设置卡外壳与写入记账、播放链的解析优先级（已上传音频 > 内置语音 > 静默）、静默纪律（任何失败都不抛出）。
- 新组件的理由：`status-frame.ts` 是唯一读宿主状态面与列表行的地方，纯函数、可单测；`TriggerEngine` 是纯差分，测试不需要假宿主。
- 简化：树级索引（`buildLineageIndex` / `subtreeBusy` / `hasDescendants` / `rootOf`）、双 settle 定时器、`calibrateKind` fetch、`consumedEdges` 指纹表、`failedThisEpisode` 抑制标记、`activePendingIds` 清理联动全部退场——它们只服务于「自算树忙闲」与「区分 failed」，两者都不再需要。
- Steering 符合度：结构遵循本仓五面布局，`shared/` 零依赖叶子不变，client 半区仍不引 schema 面。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| client 运行时 | DSH client runtime（宿主提供） | 装配引擎、读 `uiSession` / `sessions.list` | 结构读取，不新增类型依赖 |
| client 核心 | TypeScript 5.x（仓内基线） | 行差分判定与播放分派 | 纯函数化，无定时器 |
| host 运行时 | `@deepseek-ai/dsh-host-webserver` | 注册语音路由 | 只读文件转发 |
| 音频 | Web Audio（浏览器原生） | 播放 mp3 | 不变 |
| 配置 | schemastery（`@deepseek-ai/schemastery`） | 三行事件 schema，每行 `{ enabled }` | 删除 `failed` 行 |

## File Structure Plan

### Directory Structure

```
packages/dsh-session-notification/src/
├── index.ts                     # host 组合根：只注册语音路由
├── routes/
│   ├── index.ts                 # 路由面清单（单条 voice）
│   └── voice.ts                 # GET|HEAD /voice 转发 + 三分白名单 + 防穿越
├── behaviors/
│   └── config.ts                # 进程侧 schema（三行事件），defaultConfig
├── shared/
│   ├── sound.ts                 # EventKind（零依赖叶子）
│   └── config.ts                # EventRow / Config / CONFIG_DEFAULTS（三行）
└── client/
    ├── index.ts                 # client 组合根：帧构建接线 + 引擎接线 + 设置卡注册
    ├── behaviors/
    │   ├── status-frame.ts      # 新增：sessionStatus + 列表行 → StatusRow[]（纯函数）
    │   ├── engine.ts            # 重写：行差分（无定时器、无索引、无 fetch）
    │   ├── sounds.ts            # 不改语义（playKindSound / previewKindSound / 音量）
    │   ├── voice-cache.ts       # 不改（URL 与解码缓存）
    │   └── custom-audio.ts      # 仅模块头注的事件清单收窄
    ├── settings/notifications-section.tsx  # 三行事件的卡体
    └── i18n/index.ts            # 三类事件文案
```

### Modified Files

- `src/index.ts` — 删事件订阅与 kind 端点注册，只留语音路由；`inject` 仍为 `['webServer']`。
- `src/routes/index.ts` — 面清单只剩 voice，删 `kind` 导出面与 `makeKindRoute`。
- `src/routes/voice.ts` — 白名单收为三类；路由结构类型就地声明（原从 `behaviors/host-events.ts` 借用）。
- `src/shared/sound.ts` — `eventKinds` 去 `failed`。
- `src/shared/config.ts` — `CONFIG_DEFAULTS` 与值面注释去 `failed` 行（三行）。
- `src/behaviors/config.ts` — schema 与 `defaultConfig` 去 `failed` 行。
- `src/client/index.ts` — 删两代 pending 面归一（`pendingReaderOf`）与列表订阅，改为「一帧：sessionStatus × 列表行 → `StatusRow[]`」。
- `src/client/behaviors/status-frame.ts` — 新增：帧构建纯函数与 `OriginEvidence` 导出。
- `src/client/behaviors/engine.ts` — 整体重写：删树级索引、settle 定时器、校准 fetch、指纹表，改为单订阅的行差分。
- `src/client/components/settings/notifications-section.tsx` — `EVENT_KINDS` 与 `KIND_KEY` 收为三类（每行仍是「开关 + 试听 + 上传」）。
- `src/client/i18n/index.ts` — 删 `KEY.failed` 与 zh / en 文案。
- `src/client/behaviors/custom-audio.ts` — 模块头注里的 kind 列表收窄（无逻辑改动）。
- **删除**：`src/behaviors/host-events.ts`、`src/routes/kind.ts`、`assets/voice/zh/failed.mp3`、`assets/voice/en/failed.mp3`。
- **删除测试**：`tests/behaviors/host-events.spec.ts`、`tests/routes/kind.spec.ts`。
- `tests/client/behaviors/engine.spec.ts`、`tests/client/client-inject.spec.ts`、`tests/client/alpha2-compat.spec.ts`、`tests/client/components/settings/settings.spec.tsx`、`tests/behaviors/config.spec.ts`、`tests/routes/voice.spec.ts`、`tests/package-assets.spec.ts` — 按新契约改写（见 Testing Strategy）。
- `package.json` / `src/version.ts` / `tests/version.spec.ts` / `tests/package-assets.spec.ts`（版本断言两行）/ `README.md`（抬头与 yaml 示例注释）/ `docs/limits/session-notification.md`（抬头）— 版本 `0.7.0` lockstep，共八处。
- `README.md`（包内）与 `docs/limits/session-notification.md` — 触发模型、端点表、配置表、已知限制就地改写。
- 根 `README.md` — 插件一览里的一行描述改为「停下 / 提问 / 授权」。

## System Flows

```mermaid
sequenceDiagram
    participant Host as Host status store
    participant Adapter as Status frame builder
    participant Engine as Trigger engine
    participant Player as Sound player
    Host->>Adapter: subscribe fires
    Adapter->>Adapter: read statuses and list rows
    Adapter->>Engine: StatusRow array
    Engine->>Engine: diff against previous frame
    alt running went true to false
        Engine->>Player: play completed
    else pending interaction is new
        Engine->>Player: play question or approval
    end
    Player->>Player: resolve uploaded then builtin voice
```

关键决策：第一帧只登记基线（不发声）；差分只在值变化时触发，因此重复帧不产生声音；`origin` 非 `main` 直接丢弃事件，不发也不重试；帧是**全量**语义（每次携带当时全部会话状态行），不做增量。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | 主会话停下响完成音 | TriggerEngine | `statusSubscribe` 帧差分 | running 边 |
| 1.2 | 同态重复上报不重发 | TriggerEngine | 帧状态 `running` 记忆 | running 边 |
| 1.3 | 失败也响完成音 | TriggerEngine | 单一 `completed` kind | running 边 |
| 1.4 | 首帧只基线 | TriggerEngine | `initialized` 标志 | 启动 |
| 1.5 | 子代理 / 未知来源静默 | StatusFrameBuilder, TriggerEngine | `StatusRow.origin` | 全部 |
| 2.1 | 出现提问即响 | TriggerEngine | `pendingKind` 差分 | pending 边 |
| 2.2 | 出现授权即响 | TriggerEngine | `kindOfPending` | pending 边 |
| 2.3 | plan-review 并入提问音 | TriggerEngine | `kindOfPending` | pending 边 |
| 2.4 | 同 key 不重发 | TriggerEngine | `pendingKey` 记忆 | pending 边 |
| 2.5 | key 更新再响 | TriggerEngine | `pendingKey` 差分 | pending 边 |
| 2.6 | 消失后重现再响 | TriggerEngine | 缺失即清状态 | pending 边 |
| 2.7 | 首帧挂起不补发 | TriggerEngine | `initialized` 标志 | 启动 |
| 3.1 | 行开关关闭静默 | TriggerEngine + SettingsCard | `EventRow.enabled` | 发声分派 |
| 3.2 | 关闭（含旧静音迁移）静默 | TriggerEngine | `EventRow.enabled === false` | 发声分派 |
| 3.3 | 音量即时生效 | TriggerEngine + SoundPlayer | `config.volume` | 发声分派 |
| 3.4 | 已上传音频优先 | SoundPlayer | `playKindSound` 解析链 | 发声分派 |
| 4.1 | 设置卡三行 | SettingsCard | `EVENT_KINDS` | 渲染 |
| 4.2 | 无失败开关与上传槽 | EventVocabulary + SettingsCard | `EventKind` 值域 | 渲染 |
| 4.3 | 存量失败配置被忽略 | EventVocabulary | schema 不含该键 | 加载 |
| 4.4 | 事件行数量为三 | SettingsCard | `EVENT_KINDS.length` | 渲染 |
| 5.1 | 只暴露一个端点 | HostEntry + VoiceRoute | `registerVoiceEndpoint` | 启动 |
| 5.2 | 无结束类型查询端点 | HostEntry | 删除 `registerKindEndpoint` | 启动 |
| 5.3 | 三类资产返回字节与缓存头 | VoiceRoute | `createVoiceHandler` | 请求 |
| 5.4 | 非三类类别返回 404 | VoiceRoute | `VALID_KINDS` | 请求 |
| 5.5 | 每语言三个 mp3 | 资产目录 | 文件清单 | 发布 |
| 6.1 | 无状态面时不启动引擎 | 组合根 client `apply` | `sessionStatus` 缺失守卫 | 启动 |
| 6.2 | 无设置取值面时不渲染卡 | 组合根 client `apply` | `configForms` 守卫 | 启动 |
| 6.3 | 无路由能力时跳过语音注册 | VoiceRoute | `webServer.register` 守卫 | 启动 |
| 6.4 | 列表行缺失视为未知来源 | StatusFrameBuilder | `origin` 三态 | 帧构建 |
| 7.1 | 说明文档只讲三类与一条端点 | 文档面 | README 表格 | 发布 |
| 7.2 | 限制文档登记两条限制 | 文档面 | `docs/limits` | 发布 |
| 7.3 | 版本号多处一致 | 版本 lockstep | 八处点位 | 发布 |
| 7.4 | 升级说明覆盖失败事件移除 | 文档面 | README 升级段 | 发布 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| TriggerEngine | client/behaviors | 把状态帧差成发声事件 | 1.1–1.5, 2.1–2.7, 3.1–3.3 | 无 | Service |
| StatusFrameBuilder | client/behaviors | 把宿主状态面与列表行翻成帧 | 1.5, 6.4 | `sessionStatus`（P0）, `sessions.list`（P1） | Service |
| SoundPlayer | client/behaviors | 按 kind 解析并播放 | 3.3, 3.4 | Web Audio（P0） | Service |
| EventVocabulary | shared | 事件值域与配置默认值 | 4.2, 4.3 | 无 | State |
| SettingsCard | client/settings | 三行事件的可视化与写入 | 3.1, 3.2, 4.1, 4.4 | 共享外壳（P0） | State |
| EventCopy | client/i18n | 三类事件的标签与文案 | 4.1, 4.4 | 无 | State |
| VoiceRoute | routes | 语音字节转发 | 5.1, 5.3, 5.4, 5.5, 6.3 | `webServer`（P0） | API |
| HostEntry | host 组合根 | 生命周期内只挂语音路由 | 5.1, 5.2 | VoiceRoute（P0） | Service |
| DocsAndVersion | 文档与包元数据 | 版本与表述一致 | 7.1–7.4 | 无 | State |

### Client Core

#### TriggerEngine

| 字段 | 细节 |
|-------|--------|
| Intent | 用相邻两帧的行差分判定发声事件，并把发声交给注入的播放函数 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3 |

**Responsibilities & Constraints**

- 职责：维护每个会话的上一帧（`running` / `pendingKind` / `pendingKey`），差分出两类边并分派发声。
- 数据所有权：会话状态表是本组件的私有不变量，不对外暴露；容量上限 512，超出按插入序淘汰最老条目。
- 不变量：同一帧内不产生重复声音；首帧不发声；`origin !== 'main'` 一律丢弃；`running` 值不变不发。
- 边界：不持有订阅、不计时、不发网络请求——帧由调用方推入，时钟不参与判定。

**Dependencies**

- 入向：`getConfig()` — 每次发声现读设置（P0）；`statusSubscribe` — 状态帧来源（P0）。
- 出向：`play(kind, { volume })` — 播放分派（P0）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```typescript
export type OriginEvidence = 'main' | 'subagent' | 'unknown'

export interface StatusRow {
  sessionId: string
  running: boolean
  pendingKind?: EventKind | undefined
  pendingKey?: string | undefined
  origin: OriginEvidence
}

export interface EngineDeps {
  getConfig(): Readonly<Config>
  statusSubscribe(fn: (rows: readonly StatusRow[]) => void): () => void
  play(kind: EventKind, cfg: { volume: number }): void
}

export function startEngine(deps: EngineDeps): () => void
export function kindOfPending(value: string | null | undefined): EventKind | null
export function shouldPlay(config: Readonly<Config>, kind: EventKind, origin: OriginEvidence): boolean
```

- 前置条件：`statusSubscribe` 会立即回调一次首帧；返回的函数用于解绑。
- 后置条件：返回的停止函数幂等，调用后不再发声且已解绑。
- 不变量：同一 `(sessionId, pendingKind, pendingKey)` 组合只发一次；`running` 值不变不发；会话从帧中消失只清本帧内派发的依据，不触发声音。

**Implementation Notes**

- 集成：`statusSubscribe` 的订阅建立必须原子——首帧构建抛错时先解绑再抛。
- 校验：`shouldPlay` 只放行 `main`；`enabled === false` 静默；音量按配置读值透传、缺省值沿用既有默认，数值归一流在播放链；`play` 只收 `{ volume }`，不带音色。
- 风险：`running` 若在宿主侧抖动会产生多次声音；判定层不做去抖（宿主 `running` 来自列表行扫描，本身稳定）。删除树级 settle 后，主会话在子代理仍在跑时自身 `running` 变 false 就会响——这是「与 GUI 状态点同源同帧」的直接代价，写入 README 的发声判定段。

#### StatusFrameBuilder

| 字段 | 细节 |
|-------|--------|
| Intent | 把 `uiSession.sessionStatus` 与 `sessions.list.byId` 翻成 `StatusRow[]` 帧 |
| Requirements | 1.5, 6.4 |

**Responsibilities & Constraints**

- 职责：读状态表（每会话一行）、按 byId 补 `origin`、把 `pendingInteraction.kind` 归一、成帧。
- 数据所有权：不持有状态，只做逐帧转换。
- 不变量：`origin` 三态映射固定——行缺失为 `unknown`、`origin === 'subagent'` 为 `subagent`、其余为 `main`。

**Dependencies**

- 入向：`ctx.uiSession.sessionStatus`（P0）、`ctx.sessions.list`（P1，仅取 `origin`）。
- 出向：`startEngine`（P0）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
export interface StatusSourceRow {
  running?: boolean
  pendingInteraction?: { kind?: string; key?: string } | undefined
}

export function statusFrameOf(
  statuses: ReadonlyMap<string, StatusSourceRow>,
  rowsById: Readonly<Record<string, { origin?: string } | undefined>>,
): StatusRow[]
```

- 前置条件：入参可为空集，空集合法返回空帧。
- 后置条件：输出顺序不保证；每个输入会话恰好一行。
- 不变量：`running` 缺失按 `false`；`pendingInteraction` 无法映射的 kind 不产生 `pendingKind`。

**Implementation Notes**

- 集成：`sessionStatus` 缺失时组合根直接返回，不启动引擎（需求 6.1）。
- 校验：列表行尚未到达时判为 `unknown` 而静默，属 fail-closed 取向。
- 风险：宿主若在 `sessionStatus` 行上不再下发 `pendingInteraction`，则只剩完成音。

### Host

#### VoiceRoute

| 字段 | 细节 |
|-------|--------|
| Intent | 按 `kind` / `lang` 转发包内 mp3 字节，白名单 + `resolve` 防穿越 |
| Requirements | 5.1, 5.3, 5.4, 5.5, 6.3 |

**Responsibilities & Constraints**

- 职责：方法校验、参数白名单、路径安全、读取字节、写响应头。
- 数据所有权：语音资产物理路径 `<pkg>/assets/voice/<lang>/<kind>.mp3`。
- 不变量：未知参数与穿越一律折叠为 404；命中响应带 `immutable` 缓存头。

**Dependencies**

- 入向：`ctx.webServer.register`（P0）。
- 外部：`node:fs/promises`（P0）。

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| GET / HEAD | `/dsh-session-notification/voice` | `kind ∈ {completed, question, approval}`、`lang ∈ {zh, en}`、`v` 任意 | `200` + `audio/mpeg` + 缓存与安全头 | `405`（非 GET/HEAD）、`404`（参数非法 / 穿越 / 文件缺失） |

**Implementation Notes**

- 集成：`webServer` 或 `register` 不可用时静默跳过注册（需求 6.3）。
- 校验：`register` 必须保持 `this` 绑定（裸提取会丢上下文）。
- 风险：资产随包发布，裁剪安装会缺文件 → 取字节失败即静默（无合成音兜底）。

#### HostEntry

| 字段 | 细节 |
|-------|--------|
| Intent | 插件生命周期内只注册语音路由，模块根导出 `Config` schema |
| Requirements | 5.1, 5.2 |

**Responsibilities & Constraints**

- 职责：`ctx.effect` 内注册语音路由并在销毁时摘除；不订阅任何会话事件、不持有任何会话状态。
- 不变量：`inject` 仍为 `['webServer']`。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

**Implementation Notes**

- 集成：`apply` 不再创建 kind 缓存，也就不存在卸载时的缓存清理义务。
- 风险：若后续重新引入端点，需恢复「卸载时摘除路由」的对称性。

### Shared

#### EventVocabulary

| 字段 | 细节 |
|-------|--------|
| Intent | 事件值域与配置默认值的唯一真源 |
| Requirements | 4.2, 4.3 |

**Responsibilities & Constraints**

- 职责：`eventKinds` 只含三类；`CONFIG_DEFAULTS` 三行（每行 `{ enabled: true }`）。
- 不变量：本目录零依赖，浏览器侧与进程侧共享。

**Contracts**：State [x]

**Implementation Notes**

- 集成：schema 侧逐叶子 `.default(CONFIG_DEFAULTS.*.enabled)` 指向同一常量。
- 校验：不恢复 `sound` / `SoundChoice`；存量 `settings.yaml` 的 `failed` 行与 `sound` 键都作为未声明键透传（schemastery 不校验未知键）。
- 风险：删字段后存量配置里的 `failed` 行原样保留，需在文档说明。

### Client UI

#### EventCopy

| 字段 | 细节 |
|-------|--------|
| Intent | 持有三类事件的标签文案与音效区文案 |
| Requirements | 4.1, 4.4 |

**Implementation Note**：`KEY` 常量表与 zh / en 两份字典同步删去失败项；两侧都用 `satisfies` 做编译期锁，缺键或多键在 `tsc` 阶段报错。

#### SettingsCard

| 字段 | 细节 |
|-------|--------|
| Intent | 渲染三行事件（开关 + 试听 + 上传槽）与音量 | 
| Requirements | 3.1, 3.2, 4.1, 4.4 |

**Implementation Note**：`EVENT_KINDS` 与 `KIND_KEY` 收为三项；其余行为（壳订阅、`commitPath` 两段深路径、行内状态记账、音量实时写入）完全不变；每行控件集合维持 v0.6.0 形态（开关 + 试听 + 上传），不新增音效下拉。

## Data Models

### Domain Model

- 值对象 `StatusRow`：一帧内某会话的镜像，字段不可变。
- 实体 `SessionState`（引擎私有）：`running`、`pendingKind`、`pendingKey`，唯一责任是提供「上一帧」。
- 不变量：
  - 同一会话的 `pendingKey` 只在出现新请求时变化；
  - 会话从帧中消失不触发声音，仅受容量上限约束；
  - 首帧不产生任何边。

### Data Contracts & Integration

- 帧契约：`readonly StatusRow[]`，全量语义（不是增量）。
- 端点契约：见 `VoiceRoute` 的 API Contract；`v` 段只服务浏览器缓存键，host 不校验。

## Error Handling

### Error Strategy

全线「静默降级、绝不抛出」：任何一环失败都只导致「这次没声音」，不得中断其他功能。

### Error Categories and Responses

- **宿主能力缺失**：`sessionStatus` 缺失 → 不启动引擎；`webServer` 缺失 → 不注册路由；`configForms` 缺失 → 不渲染设置卡。均不报错。
- **数据缺失**：列表行缺失 → `origin = unknown` → 静默；挂起交互 kind 无法映射 → 清状态不发声。
- **播放失败**：取字节 / 解码 / 播放任一失败 → 静默跳过本次（无合成音兜底），不抛出。
- **订阅建立失败**：首帧构建抛错 → 先解绑再向外抛（不把回调留给宿主 store）。

### Monitoring

不新增日志；失败即静默是该插件的既有定位（见 `docs/limits` 的「静默失效清单」）。

## Testing Strategy

- **单元测试（引擎）**：首帧基线、running 边只响一次、重复帧不重发、两轮 turn 两声、pending 去重与 key 更替、消失后重现、plan-review 归一、子代理与未知来源静默、`enabled: false` 静默、停止函数幂等、订阅抛错原样上抛、容量上限淘汰后重现仅按现值处理。
- **单元测试（帧构建）**：三态 origin（命中主行 / 命中子代理行 / 行缺失）、`running` 缺失按 false、`pendingInteraction` 映射与不可映射清空、空集。
- **集成测试（装配）**：状态帧经 `statusSubscribe` 到 `play` 的端到端；`sessionStatus` 缺失时 `apply` 不抛错且不启动引擎；旧世代只有 `pendingInteractions` 时不激活。
- **路由测试**：三类资产命中返回字节与五个响应头、非三类返回 404、非 GET/HEAD 返回 405、`webServer` 缺失时静默跳过。
- **资产测试**：`package.json` 的 `files` 含 `assets`；每语言三个 mp3 存在且非空；无 `failed.mp3`。
- **配置与版本测试**：schema 只有三行事件、`eventKinds` 三元、`defaultConfig` 与 `CONFIG_DEFAULTS` 逐键一致、版本 lockstep 八处。
- **UI 测试**：设置卡渲染三行、三个 Switch、三个上传槽、音量控件；不再存在失败行与音效下拉。

## Migration Strategy

```mermaid
graph LR
    Old[v0.6.0 behavior] --> Check[install 0.7.0]
    Check --> Keep[keep failed line in settings]
    Check --> Drop[delete failed line manually]
    Keep --> Silent[schema ignores it]
    Drop --> Silent
    Silent --> Ready[three kinds active]
```

- 无数据搬迁、无迁移脚本。
- 存量 `settings.yaml` 的 `failed` 行被忽略、不清理、不报错；文档说明可手动删除。
- v0.6.0 已把 `sound: none` 一次性迁移为 `enabled: false`，本 spec 不重复该迁移。
- 回滚方式：装回上一版本，`failed` 行仍在文件里（未被覆盖也未丢失）。

## Supporting References

- `research.md` — 宿主状态面实测、v0.6.0 音色面收窄的影响、schemastery 未知键行为与决策取舍。
