# 技术设计：宿主机判定 + 客户端播放（20261229-session-notification-host-playback）

## Overview

**Purpose**：把 `dsh-session-notification` 的提醒判定从浏览器页面迁到宿主，由宿主统一观察会话/后台活动、计时、去重、静音与系统提醒，再向客户端下发一次性播放指令；客户端只负责播放提示音、显示通知与配置页。

**Users**：同时打开多个 DSH 页面、切到后台或关闭页面的插件使用者；希望用「等待后台任务 / 等待子 Agent / 未处理重复提醒 / 系统提醒 / 静音时段」控制提醒节奏的使用者。

**Impact**：现有客户端 `engine.ts` / `status-frame.ts` 的判定逻辑退场；host 入口从「只挂语音路由」变为「判定引擎 + SSE 播放通道 + 系统通知适配」；配置页由 4 个字段扩为 9 个字段；配置 schema 增加 5 个 volatile 标量字段，旧键保持不变。2027-01-01 增量在宿主引擎补「等待条件解除后的 1200 ms 稳定期」，并在系统通知中显示会话标题；不改声音通道与配置 schema。

### Goals

- 实现需求 1–8 的全部可观察行为，重点是页面关闭/多标签页下的单次提醒与系统提醒。
- 等待子 Agent / 后台任务结束后再稳定 1200 ms 才完成判定；系统通知显示会话标题，缺失时固定文案回落。
- 保持既有播放链、自定义音频上传与旧配置兼容，不引入新的第三方依赖。
- 宿主判定与播放解耦：host 负责状态机与调度，client 只消费播放/通知帧。

### Non-Goals

- 不与其他提醒插件做去重协调，不做远程推送或移动端 App 通知。
- 不新增事件种类，不做「仅离开时提醒」开关，不提供静音时段豁免审批/提问。
- 不引入持久化数据库：提醒运行态在宿主进程内存中，重启后按首帧基线重建。
- 不修正旁支/侧聊会话的根归属（P1 已登记 TODO），不新增「仅提醒当前会话」开关，不改 30 秒后台任务等待上限与既有初始稳定窗口取值。
- 不改造宿主会话标题的生成、存储或重命名，只读取现有标题投影。

## Boundary Commitments

### This Spec Owns

- 宿主侧 `ReminderEngine`：会话树/主会话识别、完成候选与等待后台任务/子 Agent、等待条件解除后的 1200 ms 稳定期、30 秒超时、未处理重复提醒、静音时段命中、首帧基线与去重。
- 宿主侧 `SessionTitleLookup`：投递时读取会话标题、规范化与缺失回落；共享 `notificationBody` 生成的系统通知正文（会话标题 + 提醒类型）。
- 宿主侧 `HostSignalSource`（宿主事件/服务到归一化信号的唯一适配点）与 `PlaybackHub`（SSE 连接集合、单播选页）。
- 宿主侧系统提醒选择器：页面连接时的客户端浏览器/Electron 通知、无页面时的宿主原生通知适配、点击跳转尝试，以及通知正文中的会话标题（缺失时固定文案）。
- 配置键 `waitForBackground`、`waitForSubagents`、`repeatIntervalMinutes`、`systemNotification`、`quietHours` 的默认值、schema 与校验；`quietHours` 的共享解析/判定。
- 客户端设置卡新增五项字段的呈现与校验、客户端播放桥、通知桥、对应 i18n 文案与测试。
- 保留并兼容既有 `volume`、`completed`、`question`、`approval` 及其试听/上传行为。

### Out of Boundary

- 不改造 DSH 宿主本身的事件、jobs、通知或导航能力；只通过适配器调用其现有能力，能力缺失按需求 8 的降级处理。
- 不拥有其他插件/宿主的提醒去重；不负责通知中心的系统级设置。
- 不在客户端重新实现一套判定逻辑作为主路径（避免双源重复提醒）；旧客户端引擎文件移除。
- 不提供提醒历史记录、跨重启的重复计时持久化或跨设备同步。
- 不修正 `origin: 'side'` / `'rewind'` 等旁支会话被当作主根或计入主树等待的问题（已登记 TODO，本轮保持现状、不隐藏）；不新增「仅当前会话」范围开关；不改 30 秒后台等待上限与初始稳定窗口 250/1200 ms；不改声音触发与播放。
- 不拥有宿主会话标题的生成、折叠、存储与重命名；不读取会话消息正文或凭据用于通知文案。

### Allowed Dependencies

- 宿主运行时：`ctx.on` 事件订阅、`ctx.get('sessions')` / 会话列表、`ctx.jobs`（若可用）、`ctx.webServer`（路由注册）、宿主 ctx 生命周期（`ctx.effect` / `ctx.on` 自动解绑）。
- 既有共享包：`@heavenzhen999/dsh-plugin-shared`（配置页、IO/loopback 助手、i18n 基础）、`@deepseek-ai/schemastery`（仅 host config 模块）。
- 现有客户端资源：`sounds.ts`、`voice-cache.ts`、`custom-audio.ts`、`settings-card` 与语音端点；Web 端 `Notification` API 与 `uiWorkspace`（若宿主注入）、桌面端 Electron `Notification`（若宿主提供）。
- 宿主可选会话服务：`ctx.get('sessions').get(sessionId)` 取活会话、`ctx.get('sessionTitle').get(session)` 取最新标题快照；服务缺席或会话非活跃按无标题处理。
- 运行环境：Node `setTimeout` / `Date`、浏览器 `EventSource` / `Notification`、宿主平台原生通知桥（macOS / Linux / Windows，失败静默）。

### Revalidation Triggers

- DSH 宿主 `session/event`、`agent/status`、`ctx.jobs` 或客户端连接/路由 API 的契约变化。
- 配置 schema 字段形态变化（特别是 `quietHours` 从字符串改为数组、或新增 volatile 约束规则）。
- 播放帧/通知帧协议变化、`occurrenceId` 语义变化。
- 系统通知/点击跳转的宿主能力或权限模型变化。
- 旧配置键（`volume`、三事件 `enabled`）语义变化。
- 宿主 `sessionTitle` 服务或其标题快照形状变化；`notify` 帧新增可选标题字段的读取语义变化。
- 等待后稳定窗口常量或后台任务超时口径变化。

## Architecture

### Existing Architecture Analysis

当前 host 只注册 `/dsh-session-notification/voice` 静态语音路由，无状态；client 在 `client/index.ts` 中订阅 `uiSession.sessionStatus` 与 `ctx.sessions.list`，用 `status-frame.ts` 生成整树状态、`engine.ts` 在页面内计时/去重，再调用 `sounds.ts` 播放。配置由 host `Config`（schemastery，volatile 标量）投影到设置页，client 设置卡是自定义 `SettingsCard`，通过 `registerBundleConfigPage` 挂载；`CONFIG_FIELDS` 与 `shared/fields.ts` 驱动字段草稿/复位。

既有约束必须保留：host schema 只能从 `CONFIG_DEFAULTS` 取默认值；`src/client/**` 不得引用 `host/behaviors/config.ts`；host 路由遵循共享 IO/错误/loopback 助手与 `ctx.effect` 清理；配置页继续走包内自定义卡，不改共享设置框架；宿主效果与订阅可重入、可清理。

### Architecture Pattern & Boundary Map

选型：**宿主领域状态机 + 适配器端口 + 单播 SSE 通道**（方案 B）。不采用「宿主判定 + 客户端旧引擎兜底」的双源方案，避免重复提醒与两套测试面。

```mermaid
graph TB
    HostEvents[session event / agent status / approval / tool] --> SignalSource
    HostJobs[ctx.jobs] --> SignalSource
    HostSessions[session catalog] --> SignalSource
    HostSessions --> TitleLookup
    HostTitle[session title service] --> TitleLookup
    TitleLookup --> SystemNotifier
    Config[host Config schema] --> Engine
    SignalSource --> Engine
    Engine --> Dispatcher
    Dispatcher --> PlaybackHub
    Dispatcher --> SystemNotifier
    PlaybackHub --> ClientBridge[client playback bridge]
    SystemNotifier --> ClientNotify[client notification bridge]
    SystemNotifier --> NativeNotify[host native notifier]
    ClientBridge --> Sounds[client sounds / custom audio]
    ClientNotify --> BrowserNotification[Notification API / openSession]
    ConfigUI[settings card] --> Config
```

**Architecture Integration**
- 选定模式：端口/适配器 + 单一纯业务状态机；宿主判定是唯一真相源。
- 领域边界：`shared/` 只放类型、默认值、静默时段数学与线协议；`host/` 独占判定/调度/通道/系统通知；`client/` 只做配置呈现、播放与浏览器通知。依赖方向：`shared ← host` 与 `shared ← client`，`host` 与 `client` 不互相导入。
- 保留的既有模式：`ctx.effect` 持有网关注册；host config 仅导出 `Config`；路由动作文件单一职责；客户端 i18n 键常量化；设置卡经共享 `ConfigCardProps` 注入。
- 新组件理由：`ReminderEngine` 需要独立生命周期与可注入时钟；`HostSignalSource` 隔离宿主 API 变动；`SessionTitleLookup` 隔离可选会话标题服务与文案规范化；`PlaybackHub` 承担连接集合与单播；`SystemNotifier` 隔离桌面/Web/原生通知差异并在投递时取标题。
- Steering 符合度：遵循 `docs/standards/06-主机运行时.md` 与 `07-客户端运行时与界面.md` 的类型、配置、i18n、路由与清理约束；不新增外部依赖。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / Client | React + 现有 `dsh-client-ui-primitives` / 共享配置页 | 设置卡、静音时段编辑、播放/通知桥 | 沿用现有依赖，不新增 |
| 后端 / Host | TypeScript + `@deepseek-ai/cordis` 插件（现有） | 状态机、信号与标题适配、SSE 路由、调度 | 只用 Node 标准库计时器 |
| 数据 / 存储 | 宿主设置系统（schemastery volatile 标量） | 新配置字段持久化 | 运行态仅宿主内存 |
| 消息 / 事件 | 宿主 `ctx.on` 事件 + 客户端 SSE 帧 | 状态信号、播放/通知下发 | 单播、无重放 |
| 基础设施 / 运行时 | DSH Host / Web / Desktop；Web `EventSource`、`Notification` | 连接、播放、系统通知 | 平台原生通知走适配器 |

## File Structure Plan

### Directory Structure

```text
packages/dsh-session-notification/src/
├── shared/
│   ├── config.ts                  # 修改：CONFIG_DEFAULTS 增加 5 个新键；值导出收窄为 ENTRY_ID 与 CONFIG_DEFAULTS
│   ├── config-runtime.ts          # 新增：readConfigValues 把 volatile 引用投影成值面
│   ├── fields.ts                  # 修改：字段单表加入新字段与 select/文本形态；取值域 REPEAT_INTERVAL_MINUTES 迁入
│   ├── quiet-hours.ts             # 新增：静音时段字符串解析、序列化、校验、命中判定
│   ├── reminder-types.ts          # 提醒信号、决定、播放/通知帧（含可选 sessionTitle）、SinkRole 常量、POST_WAIT_SETTLE_MS 与 notificationBody
│   ├── protocol.ts                # 修改：新增 SSE 事件端点与帧版本常量
│   └── types/
│       ├── config.ts              # 修改：ConfigValues / Config 增加新字段类型（文件只留两个接口）
│       ├── domain.ts              # 修改：RepeatIntervalMinutes 取值域类型迁入
│       └── index.ts               # 修改：再导出新增类型
├── host/
│   ├── index.ts                   # 修改：装配信号源、标题查询、引擎、调度、路由；维护 effect 清理
│   ├── behaviors/
│   │   ├── config.ts              # 修改：新增 5 个 volatile 字段（重复间隔枚举约束，静音文本不设 schema 长度约束）
│   │   ├── event-stream.ts        # 新增：事件流连接的写入与心跳（openEventStream）
│   │   ├── signal-source.ts       # 新增：宿主事件/服务 → 归一化 HostSignal；按 owner 维护活跃 jobId 集合并发布
│   │   ├── session-title.ts       # 新增：投递时读取活会话标题快照、规范化与缺失回落
│   │   ├── reminder-engine.ts     # 新增：完成候选（含等待后稳定期与按 jobId 的超时保护）、挂起请求、重复计时、静音、去重状态机
│   │   ├── dispatcher.ts          # 新增：把 ReminderDecision 分派到播放/系统通知
│   │   └── system-notifier.ts     # 新增：客户端通知帧优先、宿主原生通知回退与点击跳转；投递时取标题并组装正文
│   └── routes/
│       ├── events.ts              # 新增：GET SSE 播放/通知连接，注册/注销 sink
│       └── index.ts               # 修改：路由清单加入 events
├── client/
│   ├── index.ts                   # 修改：去掉引擎接线，接 playback/notification 桥；inject 收窄
│   ├── behaviors/
│   │   ├── playback-bridge.ts     # 新增：SSE 客户端，收到 play 帧调用 playKindSound
│   │   ├── notification-bridge.ts # 新增：收到 notify 帧显示 Notification 并处理点击
│   │   ├── engine.ts              # 删除：判定迁入宿主
│   │   └── status-frame.ts        # 删除：状态差分迁入宿主
│   ├── components/settings/settings-card.tsx  # 修改：渲染新增字段、静音时段行与校验
│   ├── components/settings/quiet-hours-editor.tsx      # 新增：多组时间行编辑
│   ├── components/settings/quiet-hours-editor.module.css # 新增：时段时间行的样式
│   └── i18n/index.ts              # 修改：新字段/选项/校验/通知文案键
└── (docs/tests 见下)

packages/dsh-session-notification/tests/
├── host/behaviors/reminder-engine.spec.ts     # 新增：引擎状态机全覆盖
├── host/behaviors/signal-source.spec.ts       # 新增：宿主信号归一化
├── host/behaviors/session-title.spec.ts       # 新增：标题读取、规范化、截断与缺失回落
├── host/behaviors/dispatcher.spec.ts          # 新增：分派与集线器单播
├── host/behaviors/system-notifier.spec.ts     # 新增：通道选择、回退、点击导航、标题文案与回落、命令转义
├── host/behaviors/config.spec.ts              # 修改：新字段 schema 与默认值
├── host/routes/events.spec.ts                 # 新增：SSE 按 role 连接/断开/单播
├── host/routes/host-entry.spec.ts             # 修改：装配与清理
├── host/routes/host-playback-notification.spec.ts # 新增：判定结果到播放/通知通道的端到端连接（含标题与声音独立）
├── client/behaviors/playback-bridge.spec.ts    # 新增
├── client/behaviors/notification-bridge.spec.ts # 新增：通知展示、标题/回落与点击
├── client/components/settings/settings.spec.tsx # 修改：九字段交互与静音时段行校验
├── client/i18n/copy-audit.spec.ts              # 修改：新文案键
├── client-inject.spec.ts                       # 修改：两桥装配与 inject 收窄
├── shared/config.spec.ts                       # 新增：九字段默认值与取值域
├── shared/quiet-hours.spec.ts                  # 新增：静音时段解析与命中
├── shared/reminder-types.spec.ts               # 新增：线协议常量、端点构造、notificationBody 标题/回落
├── client/behaviors/engine.spec.ts             # 删除：判定迁入宿主
└── client/behaviors/status-frame.spec.ts       # 删除：状态差分迁入宿主
```

### Modified Files

- `packages/dsh-session-notification/src/host/index.ts` — 注入 `webServer`（保持原有），通过信号源与标题查询适配器可选读取会话/jobs/标题服务；在 `ctx.effect` 内创建并销毁 `HostSignalSource`、`SessionTitleLookup`、`ReminderEngine`、`Dispatcher` 与路由订阅；把标题查询注入 `SystemNotifier`；订阅宿主 `loader/volatile-update` 调用 `engine.handleConfigChange()`，保证重入不重复。
- `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts` — 候选状态增加 `settleOrigin: 'initial' | 'postWait'` 与 `timedOutJobIds`；等待条件清空与后台超时改入固定 1200 ms 的后稳定期，到期按当前活跃 jobId 重判等待条件；后续新 jobId 仍算等待条件。
- `packages/dsh-session-notification/src/host/behaviors/signal-source.ts` — jobs 信号改为按会话发布完整活跃 `jobIds` 集合（来自 `job/registered` / `job/settled` 的 `data.jobId`，以 `data.owner` 归属），不再只发布计数。
- `packages/dsh-session-notification/src/host/behaviors/session-title.ts` — 新增：从可选 `sessions` / `sessionTitle` 服务取标题并规范化；不缓存、不订阅、不抛错。
- `packages/dsh-session-notification/src/shared/reminder-types.ts` — 新增 `POST_WAIT_SETTLE_MS = 1200`、`notificationBody(kind, sessionTitle?)`；`notify` 帧增加可选 `sessionTitle`；`HostSignal` 的 jobs 信号改为携带活跃 `jobIds`；`ReminderDecision` 不变。
- `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts` — 注入可选标题查询；投递时把规范化标题写入 notify 帧或原生通知参数；正文统一走 `notificationBody`，缺失回落现有固定文案。
- `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts` — 用 `notificationBody(frame.kind, frame.sessionTitle)` 生成正文；无标题帧仍显示固定文案。
- `packages/dsh-session-notification/src/host/behaviors/config.ts` — 新增 5 个 schema 字段；`quietHours` 为字符串 volatile（长度上限由共享 QuietHours 解析器承担，schema 不设约束）；`repeatIntervalMinutes` 为数值枚举 volatile；不碰既有键。
- `packages/dsh-session-notification/src/host/routes/index.ts` — `makeRoutes` 增加 events 路由；保持 voice 路由不变。
- `packages/dsh-session-notification/src/shared/config.ts`、`fields.ts`、`types/config.ts`、`types/domain.ts`、`types/index.ts`、`protocol.ts` — 默认值、字段元数据、类型与端点常量同步；`config.ts` 的值导出收窄为 `ENTRY_ID` 与 `CONFIG_DEFAULTS`（`REPEAT_INTERVAL_MINUTES` 迁入 `fields.ts`），`types/config.ts` 只保留 `ConfigValues` / `Config` 两个接口（`RepeatIntervalMinutes` 迁入 `types/domain.ts`，由 `types/index.ts` 再导出）。本次增量不改这些文件中的配置字段。
- `packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`、`signal-source.spec.ts`、`session-title.spec.ts`、`system-notifier.spec.ts`、`client/behaviors/notification-bridge.spec.ts`、`host/routes/host-entry.spec.ts`、`host/routes/host-playback-notification.spec.ts`、`shared/reminder-types.spec.ts` — 补等待后稳定期、按 jobId 超时、jobs 信号 ID 集合、标题规范化/回落、通知文案与声音独立回归用例。
- `packages/dsh-session-notification/src/shared/config-runtime.ts` — 新增：`readConfigValues(config)` 把 volatile 引用逐项现取成 `ConfigValues`，配置未注入时整份回落 `CONFIG_DEFAULTS`。
- `packages/dsh-session-notification/src/host/behaviors/event-stream.ts` — 新增：`openEventStream` 承担长连接的写入与 `ping` 心跳；事件流路由只做登记与判定。
- `packages/dsh-session-notification/src/client/components/settings/quiet-hours-editor.tsx`、`quiet-hours-editor.module.css` — 新增：静音时段的行编辑（增删 `HH:MM` 行、非法行行内提示）与样式。
- `packages/dsh-session-notification/src/client/index.ts` — 不再订阅 `uiSession.sessionStatus` / `sessions.list`，改为启动播放桥与通知桥；`inject` 仅保留实际使用的服务（`slots`、`locale`、`configForms`；如获得 workspace 导航再按需加入）。
- `packages/dsh-session-notification/src/client/components/settings/settings-card.tsx` — 增加五项配置的控件；音量、三事件、试听/上传原样保留；静音时段以行列表编辑，非法时段行内提示且不写入。
- `packages/dsh-session-notification/src/client/i18n/index.ts` — 增加新键（中/英）。
- `docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md` — 更新机制、端点、字段、等待后 1200 ms 稳定期、通知标题回落与已知限制（旁支会话 TODO 留在 `docs/todo/20270101-session-notification-premature-completion.md`）；`README.md` / `README.en.md` 改写为九配置项与「宿主判定 + 客户端播放 + 系统通知」架构（不再只写声音），补齐五项新配置的默认值、等待后稳定期与通知标题语义。
- `packages/dsh-plugin-shared/README.md` — 使用方清单补 `dsh-session-notification`（`createRouteErrorWriter`、`guardRoute`、`SettingsResetButton`）。
- `package.json` — 如版本同步规则要求则按既有惯例处理；不新增依赖。

## System Flows

### 完成与等待状态机

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Busy: main or child running
    Busy --> Settling: tree idle
    Settling --> Busy: tree running again
    Settling --> Emit: initial window elapsed with no wait condition
    Settling --> Waiting: initial window elapsed with child or jobs pending
    Waiting --> Busy: main running again
    Waiting --> PostWaitSettle: last wait condition cleared or timeout
    PostWaitSettle --> Busy: main running again
    PostWaitSettle --> Waiting: wait condition active at expiry
    PostWaitSettle --> Emit: 1200 ms elapsed with no wait condition
    Emit --> Idle
```

说明：`Settling` 是既有初始稳定窗口（`settleOrigin='initial'`）——无后代或未等待子 Agent 时等 `SETTLE_MS=250ms`，有后代且 `waitForSubagents=true` 时等 `TREE_SETTLE_MS=1200ms`；到期重查后无等待条件即发出，有则进入 `Waiting`。`PostWaitSettle`（`settleOrigin='postWait'`）只由 `Waiting` 的最后一个等待条件清空或后台任务超时进入，固定等待 `POST_WAIT_SETTLE_MS=1200ms`；候选保留 `timedOutJobIds`（超时当时仍活跃的后台任务 ID）。到期时用当前配置重算等待条件：已超时任务不再计入后台条件，超时后新出现的任务 ID 仍算等待条件；任一条件成立则回 `Waiting`，否则发出一次完成提醒。主会话根重新运行才取消候选，后代开始运行或新后台任务不取消也不重置计时器。`Candidate` 只在主会话（origin main）根上建立；同一段空闲只发一次；两个等待条件并行检查，后台任务 30 秒超时仅在 `waitForBackground=true` 且仍有未超时后台任务时生效，不作用于等待子 Agent；等待开始/结束都以宿主时间计算。配置变更事件进入同一状态机：重算等待条件并按新配置重排重复计时，不重启两种稳定窗口；后稳定期到期按新配置重判。

### 播放与通知时序

```mermaid
sequenceDiagram
    participant H as HostSignalSource
    participant E as ReminderEngine
    participant D as ReminderDispatcher
    participant P as PlaybackHub
    participant C as ClientPlaybackBridge
    participant N as SystemNotifier
    participant T as SessionTitleLookup
    participant B as ClientNotificationBridge
    participant G as NativeNotifier
    H->>E: HostSignal
    E->>D: ReminderDecision
    D->>P: play frame
    P->>C: SSE play frame
    C->>C: playKindSound
    D->>N: notify frame
    N->>T: resolve session id
    T-->>N: normalized title or undefined
    alt notify sink writable
        N->>B: SSE notify frame with optional sessionTitle
        B->>B: notificationBody and openSession click
    else no sink or write failure
        N->>G: native notify with optional sessionTitle
        G->>G: notificationBody and platform delivery
    end
```

关键决策：`play` 帧只投给一个 `role=play` 连接，`notify` 帧只投给一个 `role=notify` 连接；同角色多连接任选其一，角色不串投；无对应角色连接时播放静默跳过、通知回退宿主原生；不排队重放。所有通道检查静音与对应开关后再生成 `ReminderDecision`。`ReminderDecision` 不携带标题；标题只在 `SystemNotifier.notify` 内按 `sessionId` 现取一次并附加到通知帧或原生通知参数，缺失或读取失败按无标题继续投递。`play` 与 `notify` 是两条独立路径，标题解析不参与声音路径，也不判断当前页面焦点。通知标题位保持 `NOTIFICATION_TITLE`，正文由 `notificationBody(kind, sessionTitle?)` 生成；`notify` 帧的可选 `sessionTitle` 对旧客户端向后兼容，旧客户端忽略它并显示固定文案。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 多页面同一事件只响一次 | PlaybackHub, Dispatcher | SSE play 单播 | 播放时序 |
| 1.2 | 无页面且系统提醒开仍可提醒 | SystemNotifier | `notify` / native fallback | 播放与通知时序 |
| 1.3 | 无页面且系统提醒关不发提醒 | ReminderEngine, Dispatcher | `ReminderDecision` | 播放与通知时序 |
| 1.4 | 首帧/重开不补发历史 | ReminderEngine | `initialSnapshot` 基线 | 完成状态机 |
| 1.5 | 同一挂起重复上报只发一次 | ReminderEngine | `PendingInteraction.key` 去重 | 待处理状态机 |
| 2.1 | 主会话满足完成条件发完成 | ReminderEngine, HostSignalSource | 会话树/完成信号 + 稳定窗口 | 完成状态机 |
| 2.2 | 仅子 Agent 状态变化保持静默 | ReminderEngine | `origin` / 层级判定 | 完成状态机 |
| 2.3 | 主会话提问/授权出现即提醒 | ReminderEngine, HostSignalSource | `PendingInteraction` | 待处理状态机 |
| 2.4 | 子 Agent 或来源不明挂起静默 | ReminderEngine | `origin` 门禁 | 待处理状态机 |
| 2.5 | 事件处理/去重后不重复提醒 | ReminderEngine | 状态迁移与 occurrence | 完成/待处理状态机 |
| 2.6 | 当前查看的主会话完成仍播提示音 | ReminderDispatcher, PlaybackHub, PlaybackBridge | `sound=true` 决策 / play 帧不变 | 播放与通知时序 |
| 3.1 | 等待子 Agent 开启时等全部结束 | ReminderEngine | `waitForSubagents` + 树快照 | 完成状态机 |
| 3.2 | 等待子 Agent 关闭时不等待 | ReminderEngine | `waitForSubagents=false` 分支 | 完成状态机 |
| 3.3 | 等待后台任务开启时等结束 | ReminderEngine, HostSignalSource | `backgroundBusy` 信号 | 完成状态机 |
| 3.4 | 后台等待超 30 秒照常完成 | ReminderEngine | 可注入计时器/`BACKGROUND_WAIT_TIMEOUT_MS` | 完成状态机 |
| 3.5 | 等待后台任务关闭时不等待 | ReminderEngine | `waitForBackground=false` 分支 | 完成状态机 |
| 3.6 | 等待期间重新运行取消并重新判定 | ReminderEngine | `Busy` 迁移 | 完成状态机 |
| 3.7 | 最后一个等待条件解除后先等 1200 ms | ReminderEngine | `POST_WAIT_SETTLE_MS` / `settleOrigin` | 完成状态机 |
| 3.8 | 稳定期满仍空闲且无新等待才发出 | ReminderEngine | `expirePostWait` | 完成状态机 |
| 3.9 | 后稳定期内主会话重新运行则取消 | ReminderEngine | `applyRootActivity` / `resetCandidate` | 完成状态机 |
| 3.10 | 后台超时同样经过稳定期且不重入等待 | ReminderEngine, HostSignalSource | `timedOutJobIds` 按 jobId 排除 / `armPostWaitSettle` / jobs 信号 `jobIds` | 完成状态机 |
| 4.1 | 重复提醒关闭只发一次 | ReminderEngine | `repeatIntervalMinutes=0` | 待处理状态机 |
| 4.2 | 按间隔重复直至处理 | ReminderEngine | 调度器 + `PendingInteraction` | 待处理状态机 |
| 4.3 | 回答/拒绝/取消立即停重复 | ReminderEngine, HostSignalSource | `resolved` 信号 | 待处理状态机 |
| 4.4 | 新请求替换旧请求重置计时 | ReminderEngine | key 替换迁移 | 待处理状态机 |
| 4.5 | 完成事件不参与重复 | ReminderEngine | 事件类型分流 | 待处理状态机 |
| 4.6 | 重复受事件/系统/静音开关约束 | Dispatcher, QuietHours | 配置门禁 + 静音判定 | 播放与通知时序 |
| 5.1 | 系统提醒开启时不判断页面/焦点 | Dispatcher, SystemNotifier | `system=true` 决策 | 播放与通知时序 |
| 5.2 | 声音与系统提醒并行 | Dispatcher | 双通道独立分派 | 播放与通知时序 |
| 5.3 | 系统提醒关闭时不发系统通知 | Dispatcher | `systemNotification=false` | 播放与通知时序 |
| 5.4 | 桌面原生 / Web 浏览器通知（无页面宿主原生兜底） | SystemNotifier, NotificationBridge | 平台通道选择 | 播放与通知时序 |
| 5.5 | 权限/发送失败不阻断声音且不报错 | SystemNotifier, NotificationBridge | 失败吞掉/降级 | 错误处理 |
| 5.6 | 点击通知回会话，已不存在忽略 | NotificationBridge, SystemNotifier | `openSession` / `NavigationPort`（必接） | 播放与通知时序 |
| 5.7 | 无页面仍执行重复与系统提醒 | ReminderEngine, SystemNotifier | 宿主状态机 + 宿主原生通知（必接） | 完成/播放时序 |
| 5.8 | 系统通知显示会话标题 | SessionTitleLookup, SystemNotifier, NotificationBridge, ReminderProtocol | `resolve` / `notificationBody` / notify 帧 `sessionTitle` | 播放与通知时序 |
| 5.9 | 无标题时仍提醒并用固定文案 | SessionTitleLookup, SystemNotifier, NotificationBridge | `resolve` 返回 `undefined` / `notificationBody(kind)` | 播放与通知时序、错误处理 |
| 5.10 | 显示标题不改变提示音；当前会话完成仍播 | ReminderDispatcher, PlaybackHub, PlaybackBridge, SystemNotifier | 标题只入通知通道，`sound=true` 独立分派 | 播放与通知时序 |
| 5.11 | 通知只含会话标题与提醒类型，不含正文/凭据 | SessionTitleLookup, ReminderProtocol, SystemNotifier | `normalizeNotificationTitle` / `notificationBody` | 播放与通知时序、错误处理 |
| 6.1 | 静音时段为空不静音 | QuietHours, ReminderEngine | `ranges=[]` | 待处理/完成状态机 |
| 6.2 | 命中任一时段静音全部提醒 | QuietHours, ReminderEngine | `isQuietAt` | 状态机输出前 |
| 6.3 | 跨 00:00 时段判断 | QuietHours | `isQuietAt` 交叉分支 | 状态机输出前 |
| 6.4 | 静音结束不补发 | ReminderEngine | 跳过不排队 | 状态机输出前 |
| 6.5 | 起止相同视为无效并拒绝保存 | QuietHours, SettingsCard | parser + row validation | 配置编辑 |
| 6.6 | 多组时段任一命中即静音 | QuietHours | `some(isActive)` | 状态机输出前 |
| 7.1 | 保留原四项与试听/上传 | SettingsCard, sounds/custom-audio | 既有 props/actions | 设置卡 |
| 7.2 | 新增两个等待开关默认开 | ConfigModel, SettingsCard | `ConfigValues` | 设置卡 |
| 7.3 | 重复间隔下拉与默认值 | ConfigModel, SettingsCard | `repeatIntervalOptions` | 设置卡 |
| 7.4 | 系统提醒开关默认开 | ConfigModel, SettingsCard | `ConfigValues` | 设置卡 |
| 7.5 | 静音时段多组增删与校验 | SettingsCard, quiet-hours-editor, QuietHours | `parseQuietHours` / `serializeQuietHours` | 配置编辑 |
| 7.6 | 保存即时生效、旧键保留 | Config schema, ReminderEngine, host index | volatile 读取 + `loader/volatile-update` 重算 + 旧键兼容 | 配置保存 |
| 8.1 | 状态数据不可用静默且不抛错 | HostSignalSource, ReminderEngine | `availability` + fail-closed | 错误处理 |
| 8.2 | 后台/子 Agent 信息缺失不额外等待 | ReminderEngine | `available=false` 视为无对应等待 | 完成状态机 |
| 8.3 | 声音失败静默不影响其他渠道 | PlaybackBridge, sounds | 播放异常捕获 | 错误处理 |
| 8.4 | 无系统通知能力时声音继续 | SystemNotifier, NotificationBridge | 能力探测/失败跳过 | 错误处理 |

## Components and Interfaces

### Shared

#### ConfigModel（`shared/config.ts`、`shared/fields.ts`、`shared/types/config.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 定义新增配置的默认值、类型与字段渲染元数据 |
| Requirements | 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 6.5, 6.6 |
| Owner / Reviewers | host 配置与 client 设置卡共同消费 |

**Responsibilities & Constraints**
- `CONFIG_DEFAULTS` 增加：`waitForBackground: true`、`waitForSubagents: true`、`repeatIntervalMinutes: 10`、`systemNotification: true`、`quietHours: ''`。
- `ConfigValues` 与 `Config` 增加对应字段（host 侧为 `Volatile<T>`，`quietHours` 为 `Volatile<string>`）。
- `FIELD_TABLE` 按设置卡顺序追加五项：开关、开关、枚举下拉（`0/5/10/15/30`、默认 10）、开关、静音时段文本字段（底层 `kind:'text'`，由卡片渲染为多行编辑器）。
- 不引入 schemastery 到 shared；默认值字面量只出现在 `CONFIG_DEFAULTS`。

**Contracts**：State [x]

状态管理：配置由宿主设置系统持久化；引擎每次判定读取当前 volatile 值，不缓存副本（满足保存即时生效与 `R-HOST-CURRENT-VALUE`）。客户端设置卡继续通过 `ConfigCardProps.state` / `actions` 读取草稿与提交。

**Implementation Notes**
- 集成：保留 `configFieldOf` 的嵌套事件路径能力；为 `repeatIntervalMinutes` 增加选项常量与 `select` 形态。
- 校验：`quietHours` 的长度上限与语义校验在 `quiet-hours.ts`（设置卡据 `overLength`/`invalid` 呈现错误）；host schema 不设长度约束。
- 风险：若宿主设置系统不投影字符串字段的草稿，则复用现有事件开关同一套 `ConfigFieldSpec` 文本路径，测试覆盖。

#### QuietHours（`shared/quiet-hours.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 静音时段的序列化、解析、合法性判定与本地时间命中判定 |
| Requirements | 6.1, 6.2, 6.3, 6.4, 6.5, 6.6 |

**Contracts**：Service [x]

```typescript
export interface QuietRange {
  readonly start: string
  readonly end: string
}

export interface ParsedQuietHours {
  readonly ranges: readonly QuietRange[]
  readonly invalid: readonly { line: string; reason: 'format' | 'equal' | 'length' }[]
  readonly overLength: boolean
}

export const MAX_QUIET_HOURS_TEXT_LENGTH = 1024
export function parseQuietHours(text: string): ParsedQuietHours
export function serializeQuietHours(ranges: readonly QuietRange[]): string
export function isValidQuietRange(range: QuietRange): boolean
export function isQuietAt(ranges: readonly QuietRange[], now: Date): boolean
```

- 格式：每行 `HH:MM-HH:MM`（去首尾空白，空行忽略）；`start === end` 为 `equal` 非法；格式非法为 `format`；输入长度超过 `MAX_QUIET_HOURS_TEXT_LENGTH` 时 `overLength=true` 并返回 `reason:'length'` 的 invalid 条目。
- 命中：本地小时分钟；`start < end` 为 `[start, end)`；`start > end` 为 `now >= start || now < end`；`start === end` 永不命中。
- 前置条件：`now` 为宿主/浏览器本地时间；空列表返回 `false`。
- 不变量：解析忽略非法行用于运行期降级，但设置页会把非法行标为不可保存。

#### ReminderProtocol（`shared/reminder-types.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 定义提醒线协议、稳定窗口常量与通知正文格式化（唯一文案来源） |
| Requirements | 3.7, 5.8, 5.9, 5.10, 5.11 |

**Contracts**：Service [x], Event [x]

```typescript
export const POST_WAIT_SETTLE_MS = 1200
export type ReminderFrame =
  | { type: 'play'; occurrenceId: OccurrenceId; kind: EventKind; volume: number }
  | { type: 'notify'; occurrenceId: OccurrenceId; sessionId: string; kind: EventKind; sessionTitle?: string }
export const NOTIFICATION_TITLE = 'DeepSeek Harness'
export const NOTIFICATION_BODIES: Record<EventKind, string>
export function notificationBody(kind: EventKind, sessionTitle?: string): string
```

- 通知标题位固定 `NOTIFICATION_TITLE`；有标题时正文为 `会话「<title>」已完成` / `会话「<title>」正在等待你的回答` / `会话「<title>」正在等待你的授权`；`sessionTitle` 为 `undefined` 或空串时返回对应 `NOTIFICATION_BODIES[kind]` 的现有固定文案。
- `sessionTitle` 只接受 `SessionTitleLookup` 规范化后的单行标题；本函数只做模板拼接与空值回落，不做读取、截断或转义。
- `POST_WAIT_SETTLE_MS` 只用于等待条件清空后的后稳定期；`SETTLE_MS` / `TREE_SETTLE_MS` 只用于初始空闲窗口，互不替代。
- `ReminderDecision` 不增加标题字段，避免标题在判定与投递之间陈旧，也不让声音路径依赖标题服务。

### Host

#### HostSignalSource（`host/behaviors/signal-source.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 订阅并归一化宿主会话、挂起请求、后台任务信号；隔离宿主 API |
| Requirements | 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.3, 3.6, 3.10, 4.3, 8.1, 8.2 |

**Responsibilities & Constraints**
- 唯一直接调用宿主事件名并读取会话/jobs 服务的 host 模块（标题读取由 `SessionTitleLookup` 独占）；对外只暴露归一化 `HostSignal` 与 `HostSnapshot`；信号不携带会话标题。
- 启动时读取会话列表建立首帧基线（已有运行/挂起不触发提醒）；订阅 `session/event`、`agent/status`（或等价 agent 状态事件）、`approval/asked` / `approval/decided`、`tool/call` / `tool/result`（提问工具白名单）、jobs 变化（若服务可用）。
- 后台任务按 `jobId` 归并：收到 `job/registered` 将其加入该 owner（缺失回退事件会话）的活跃集合，`job/settled` 将其移除，每次变化发布该 owner 的完整活跃 `jobIds`；缺 `jobId` 的结构异常事件忽略，不伪造任务标识。
- 每类信号携带 `available` 标记；任何服务/事件缺失时仍启动，相应能力置不可用，绝不抛错。
- 依赖方向：向 `ReminderEngine` 推送信号；`ctx.on` 的自动解绑由 cordis 负责，自建订阅/定时器在 `dispose()` 释放。

**Contracts**：Event [x], Service [x]

```typescript
export type HostOrigin = 'main' | 'subagent' | 'unknown'

export interface HostSessionMeta {
  readonly sessionId: string
  readonly parentId?: string
  readonly origin: HostOrigin
  readonly running: boolean
}

export type HostSignal =
  | { type: 'snapshot'; sessions: readonly HostSessionMeta[]; jobsAvailable: boolean }
  | { type: 'activity'; sessionId: string; running: boolean; parentId?: string; origin: HostOrigin }
  | { type: 'turnEnd'; sessionId: string; reason: 'completed' | 'error' | 'aborted' | 'unknown' }
  | { type: 'pending'; sessionId: string; kind: 'question' | 'approval'; key: string; active: boolean }
  | { type: 'jobs'; sessionId: string; jobIds: readonly string[]; available: true }
  | { type: 'jobs'; available: false }

export interface HostSignalSource {
  subscribe(listener: (signal: HostSignal) => void): () => void
  snapshot(): Promise<HostSignal>
  dispose(): void
}
```

- 事件契约：订阅顺序按宿主派发顺序；同一 key 的重复 `pending active=true` 由引擎去重；`jobs` 可用信号携带该会话当前完整活跃 `jobIds`（非增量），不可用信号清空全部任务集合并视为无可等待任务。
- 宿主任务载荷已在本轮增量发现中核对：`job/registered` 与 `job/settled` 的 `data.jobId` 标识任务、`data.owner` 归属会话；名称或字段变化只影响本文件。

**Dependencies**
- 入向：cordis ctx（P0）、宿主会话/任务服务（P1，可缺失）。
- 出向：`ReminderEngine`（P0）。
- 外部：无新增依赖。

**Implementation Notes**
- 集成：`host/index.ts` 内创建并在 `ctx.effect` 中释放；避免在 effect 外累积订阅。
- 校验：对宿主事件做结构校验，未知事件/字段忽略并走不可用分支。
- 风险：宿主服务形状变化；用适配器隔离，测试用 fake signal/ctx。

#### ReminderEngine（`host/behaviors/reminder-engine.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 维护提醒状态机：完成候选、等待后稳定期、挂起重复、等待策略、静音门禁与去重 |
| Requirements | 1.1–1.5, 2.1–2.6, 3.1–3.10, 4.1–4.6, 6.1–6.6, 8.1, 8.2 |

**Responsibilities & Constraints**
- 聚合根：每个主会话根（`origin === 'main'`）拥有一个 `SessionState`（运行树标记、完成候选、挂起请求集合、已发 occurrence 记录）。
- 完成候选不变量：一段「主会话树空闲」只产生一次完成提醒；主会话根在候选期间重新运行则取消并重置候选，后代运行只改变等待条件；初始稳定窗口沿用既有口径（无后代或 `waitForSubagents=false` 时 `SETTLE_MS=250ms`，有后代且 `waitForSubagents=true` 时 `TREE_SETTLE_MS=1200ms`，窗口到期时重新确认空闲后才进入等待/触发），初始窗口无等待条件仍直接发出；只有 `waitForSubagents=true` 时把后代会话运行计入树忙；只有 `waitForBackground=true` 时才等待后台任务；后台任务超时 30 秒从进入后台等待时开始；信息不可用按无对应任务（不等待）。
- 后稳定期不变量：`waiting` 中最后一个等待条件清空时（后代结束、无未超时后台任务、配置关闭等待条件或后台 30 秒超时）不立即发出，改为进入 `settleOrigin='postWait'`、固定 `POST_WAIT_SETTLE_MS=1200ms` 的稳定期；入口清掉稳定窗口与后台计时但保留 `timedOutJobIds`（不得复用会清空它的重置）。后稳定期内主会话根运行则 `resetCandidate` 取消本轮；后代开始运行或新后台任务不取消、不重置计时器。到期时若根仍空闲，按当前配置与当前活跃 jobId 集重算等待条件：子 Agent 运行，或有不在 `timedOutJobIds` 中的后台任务，则回 `waiting`，必要时重新布防后台计时；都不成立才 `emitCompleted` 一次。后台超时时把当时该根全部活跃 jobId 加入 `timedOutJobIds`：这些任务之后即使仍活跃或反复上报也不再触发后台等待；超时后新注册/新进入活跃集合的 jobId 不在集合中，必须作为新的等待条件等待。`emitCompleted` 重置候选时清空集合，下一次主会话运行开启新候选。
- 挂起不变量：仅主会话来源的 `question`/`approval` 建立 `PendingInteraction`；同 key 只发一次初始提醒；`repeatIntervalMinutes=0` 不排重复；按间隔持续直到 `active=false` 或 key 被替换；新 key 替换时重置计时；完成事件不进入挂起分支。
- 配置即时生效：提供 `handleConfigChange()`，由宿主 `loader/volatile-update` 触发；每次调用重新读取配置并重算全部状态——已有完成候选按新的 `waitForSubagents`/`waitForBackground` 增减等待条件（稳定窗口不重开，不重复触发）；挂起请求按新的 `repeatIntervalMinutes` 重排（0 清计时，>0 从最近一次提醒时间起算下一个约期，已过期则立即到期）；事件开关关闭时暂停该事件后续输出与重复计时，重新开启且请求仍挂起时重排；静音/系统提醒开关在下一次输出判定时现取新值。
- 静音不变量：任何输出前检查 `isQuietAt`；命中时丢弃该次输出且不安排补发；重复提醒的后续约期在静音结束后仍按原节拍继续，但静音期间的到期不发。
- 调度：所有计时器（稳定窗口、重复提醒、后台超时）走注入的 `TimerPort`（`setTimeout` / `clearTimeout` / `now`），不直接使用全局定时器；`dispose` 清空所有计时器。
- 输出：`ReminderDecision { occurrenceId, kind, sessionId, sound, system }`；`sound`/`system` 已包含配置开关、系统开关与静音门禁的结果；`occurrenceId` 全局唯一且每个输出只生成一次。

**Contracts**：Service [x], Event [x], State [x]

```typescript
export interface TimerPort {
  now(): number
  setTimer(callback: () => void, delayMs: number): unknown
  clearTimer(handle: unknown): void
}

export interface ReminderEngineOptions {
  readonly timers: TimerPort
  readonly emit: (decision: ReminderDecision) => void
  readonly readConfig: () => ConfigValues
}

export interface ReminderEngine {
  ingest(signal: HostSignal): void
  handleConfigChange(): void
  tick(): void
  dispose(): void
}
```

- 内部候选新增 `settleOrigin: 'initial' | 'postWait'`；对外 `ReminderEngine` 接口不变。
- 前置条件：`ingest` 之前由 `HostSignalSource` 推送初始 `snapshot`；配置读取器每次现取；`handleConfigChange` 由宿主 `loader/volatile-update` 订阅触发。
- 后置条件：不产生重复 `occurrenceId`；异常不穿出（内部捕获并静默）。
- 不变量：状态只驻宿主内存；窗口/宿主重启按首帧基线重建，不补发；后稳定期计时器到期回调必须校验状态身份与阶段，避免旧计时器重复发出。

**Implementation Notes**
- 集成：`ingest` 处理同步信号；`tick` 供测试/超时驱动。
- 校验：配置 `repeatIntervalMinutes` 仅接受 `0/5/10/15/30`；未知值按默认 10 由 schema 保证。
- 风险：宿主事件顺序（`pending` 先于 snapshot、turnEnd 缺失）需要以基线 + 边沿兜底；稳定窗口与配置重算的 timer 竞争需要测试覆盖乱序场景。
- 超时保护：后稳定期入口必须保留 `timedOutJobIds`（不得复用会清空它的 `resetCandidate` / 既有 `armSettle`）；用注入计时器覆盖「最后等待清空 → 1200 ms → 发一次」「超时任务不重入等待」「超时后新 jobId 仍触发等待」。

#### ReminderDispatcher（`host/behaviors/dispatcher.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 把引擎决策分派到声音播放和系统通知两个独立通道 |
| Requirements | 1.1, 1.2, 1.3, 2.6, 4.6, 5.1, 5.2, 5.3, 5.10, 8.4 |

**Contracts**：Service [x]

```typescript
export interface ReminderDispatcher {
  dispatch(decision: ReminderDecision): void
  dispose(): void
}
```

- 行为：`decision.sound` 为真时调用 `PlaybackHub.send(playFrame)`；`decision.system` 为真时调用 `SystemNotifier.notify(notifyFrame)`；两通道互不等待，任一抛错被捕获且不影响另一通道。
- 标题边界：分派器不读取会话标题、不改写 notify 帧，`ReminderDecision` 与 `sound` 分支保持原样；标题解析失败或系统通知通道异常不影响已独立分派的 play 帧，当前查看的会话完成时照常播放。
- 依赖：`PlaybackHub`、`SystemNotifier`、配置读取器（音量）。
- 幂等：同一 `occurrenceId` 在 dispatcher 内只分派一次（内存集合有限清理）。

#### PlaybackHub（`host/behaviors/dispatcher.ts` 内或独立导出）与路由（`host/routes/events.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 维护已连接的客户端播放通道，按 occurrence 单播帧 |
| Requirements | 1.1, 1.2, 5.1, 5.7, 8.3 |

**Contracts**：API [x]

| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `/dsh-session-notification/events?role=play|notify` | 必填 `role`（`play` / `notify`）；`Accept: text/event-stream` | `200 text/event-stream`；事件 `play` / `notify` / `ping` | 405 / 403（不可信来源）/ 400（role 非法） |
| HEAD | 同上 | 同左 | 200 / 405 | 同左 |

- `SinkRole`/`ReminderSink` 定义在 `shared/reminder-types.ts`（客户端只引用共享常量，不引用 host）；带 role 的端点由共享常量构造。
- `PlaybackHub` 接口（每个客户端页面开两条连接：一条 `role=play`、一条 `role=notify`）：
  ```typescript
  export type ReminderFrame =
    | { type: 'play'; occurrenceId: string; kind: EventKind; volume: number }
    | { type: 'notify'; occurrenceId: string; sessionId: string; kind: EventKind; sessionTitle?: string }
  export type SinkRole = 'play' | 'notify'
  export interface ReminderSink {
    readonly role: SinkRole
    send(frame: ReminderFrame): boolean
  }
  export interface PlaybackHub {
    register(sink: ReminderSink): () => void
    send(frame: ReminderFrame): boolean
    hasSink(role: SinkRole): boolean
    dispose(): void
  }
  ```
- 定向单播：按帧类型选择对应角色的 sink（`play` 帧只选 `role='play'`，`notify` 帧只选 `role='notify'`）；同角色多连接时按连接顺序选一个，写失败则移除并尝试同角色的下一个；该角色无连接返回 `false`；不缓存不重放。因此页面同时存在两条连接时 notify 不会误投给只处理播放的连接。`notify` 帧的可选 `sessionTitle` 由上游 `SystemNotifier` 附加，集线器原样转发、不解析。
- 路由：`role` 必填并白名单校验，连接按 role 注册；使用共享 loopback/trust 围栏（先于读取头部）、共享响应 IO；SSE 写 `event:` / `data:` JSON；连接关闭/错误按角色从 hub 注销；`ctx.effect` 释放全部连接。
- 路由 IO 与错误信封遵循共享助手；不在客户端提供任何拉取/游标接口。

**Implementation Notes**
- 集成：`host/index.ts` 把 `PlaybackHub` 注入 dispatcher 与 events 路由。
- 校验：请求来源不可信返回 403；非 GET/HEAD 返回 405 + Allow。
- 风险：长连接回收与代理缓冲；加入心跳并测试断开清理；如宿主 webServer 对长连接有额外约束，实现时再确认。

#### SessionTitleLookup（`host/behaviors/session-title.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 投递时从宿主可选服务读取对应会话标题，规范化后交给通知通道；不可用即回落 |
| Requirements | 5.8, 5.9, 5.11 |

**Responsibilities & Constraints**
- 只在 `resolve(sessionId)` 调用时读取：用 `ctx.get('sessions').get?.(sessionId)` 取活会话，再用 `ctx.get('sessionTitle').get?.(session)` 取最新标题快照的 `title`；不缓存、不订阅、不等待标题生成、不写标题。
- 只消费快照的标题字符串，不读会话事件、消息正文、配置或凭据；`sessions` / `sessionTitle` 任一缺失、会话不活跃、快照缺失、`title` 非字符串或读取抛错，一律返回 `undefined`，绝不向外抛错。
- 规范化（导出纯函数便于测试）：控制字符（C0/C1：U+0000–U+001F、U+007F–U+009F；双向嵌入/覆盖控制符：U+202A–U+202E、U+2066–U+2069）替换为空格；连续空白折叠为单个 U+0020；去首尾空白；结果为空返回 `undefined`；超过 `MAX_NOTIFICATION_TITLE_CHARS = 120` 个 Unicode 码点时截为前 119 个码点加 `…`。规范化不生成标题，不改写宿主标题存储。

**Contracts**：Service [x]

```typescript
export interface SessionTitleLookupContext {
  get?(name: string): unknown
}

export interface SessionTitleLookup {
  /** 取当前可用的规范化标题；无可用标题返回 undefined，不抛错。 */
  resolve(sessionId: string): string | undefined
}

export const MAX_NOTIFICATION_TITLE_CHARS = 120
export function normalizeNotificationTitle(value: unknown): string | undefined
export function createSessionTitleLookup(ctx: SessionTitleLookupContext): SessionTitleLookup
```

- 前置条件：组合根传入的 ctx 可安全调用 `get`；可选服务方法可能缺席或抛错。
- 后置条件：返回值要么是规范化后的非空单行标题，要么是 `undefined`；调用无状态、无副作用。
- 不变量：不向外部抛出异常；不将原始未规范化标题送入通知帧或原生命令。

**Dependencies**
- 入向：宿主 `sessions` 服务（P1，可选）、`sessionTitle` 服务（P1，可选）。
- 出向：`SystemNotifier` 通过注入的 `resolveSessionTitle` 消费（P0）。
- 外部：无新增依赖。

**Implementation Notes**
- 集成：`host/index.ts` 在 `ctx.effect` 内创建并传给 `createSystemNotifier({ resolveSessionTitle: (sessionId) => lookup.resolve(sessionId) })`；效果释放后不再调用。
- 校验：通过结构投影访问服务（`get` / `get(session)` / `title`），不引入宿主类型依赖；每个读取点 `try/catch`。
- 风险：部分 profile 未挂载标题服务或标题尚未生成时只能回落固定文案；后续重复提醒重新读取可在标题生成后显示出来。

#### SystemNotifier（`host/behaviors/system-notifier.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 选择系统提醒通道、实现无页面兜底、处理平台差异、点击跳转、标题文案与失败降级 |
| Requirements | 1.2, 5.1, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 8.4 |

**Responsibilities & Constraints**
- 通道优先级与平台契约（必须按此实现，不只做「有就用」的可选项）：
  1. 任意平台只要存在 `role='notify'` 的已连接客户端 sink，优先向其中一个发 `notify` 帧，由 `NotificationBridge` 以浏览器/Electron `Notification` 展示；点击经注入的 `openSession(sessionId)` 跳转（会话不存在则忽略）。
  2. 没有 `role='notify'` 连接、或 notify 帧写入失败/客户端关闭时，必须回退到宿主原生通知适配器 `NativeNotifierPort`；该端口在 `host/index.ts` 组合根内为受支持宿主**必接**：桌面宿主优先用 Electron `Notification`（点击回调打开会话）；否则用平台桥（macOS `osascript`/`terminal-notifier`、Linux `notify-send`、Windows PowerShell toast）尽力投递。
  3. Web 端且有页面时使用浏览器通知（满足 5.4）；Web 端无页面时没有浏览器通知载体，由宿主机原生通知兜底（满足 1.2/5.7 的无页面路径）。
  4. 宿主无法提供任何原生通知能力（无 Electron 通知且无可用平台命令/无 GUI 通知服务，或平台激活回调不可用）时，`isAvailable()` 返回 false，按 8.4 静默跳过，不阻断声音；声音通道已由 PlaybackHub 独立处理。
- 通知点击：客户端路径用 `openSession`（`uiWorkspace` 注入，缺失时退回不跳转但不报错）；宿主原生路径用 `NavigationPort.openSession`——桌面优先宿主会话打开能力或 `dsh://open` 深链，Web 宿主用已知会话 URL 在默认浏览器打开；宿主组合根在原生通知可用时必须同时注入 `NavigationPort`。会话不存在或导航失败时忽略，不抛错。
- 不判断页面是否打开/聚焦：只要 `ReminderDecision.system` 为真就进入本组件；无页面由宿主原生通道承担。
- 标题解析时机：`notify(frame)` 入口按 `frame.sessionId` 调用注入的 `resolveSessionTitle` 一次（生产端口由 `SessionTitleLookup.resolve` 提供）；上游帧的同名字段不作为输入，出站帧只用本次解析结果；读取异常或空值按 `undefined` 处理，不阻断通知；结果不缓存、不写回 `ReminderDecision`，后续重复提醒按当时最新标题重新读取。
- 文案与回落：通知标题位保持 `NOTIFICATION_TITLE`；正文统一由共享 `notificationBody(kind, sessionTitle)` 生成（会话标题嵌入正文，提醒类型文案不变）；无可用标题时仍发出通知并使用该 kind 的固定 `NOTIFICATION_BODIES[kind]`。只有规范化标题进入通知内容，不读取、不携带消息正文或凭据。
- 通道与兼容：发给客户端 sink 的 `notify` 帧附带可选 `sessionTitle`；回退原生时把同一 `sessionTitle` 传入 `NativeNotifierPort.notify`。旧客户端忽略新字段并显示固定文案。标题解析只发生在通知路径，`sound` 帧与播放判定不变，当前查看会话完成时照常播提示音。

**Contracts**：Service [x]

```typescript
export interface NavigationPort {
  openSession(sessionId: string): Promise<boolean> | boolean
}

export interface NativeNotifierPort {
  isAvailable(): boolean
  /** 投递成功返回 true；支持点击时内部调用 NavigationPort.openSession。 */
  notify(input: { sessionId: string; kind: EventKind; sessionTitle?: string }): boolean
}

export type SessionTitleResolver = (sessionId: string) => string | undefined

export interface SystemNotifierOptions {
  readonly hub: Pick<PlaybackHub, 'send'>
  readonly native: NativeNotifierPort
  readonly resolveSessionTitle?: SessionTitleResolver
}

export interface SystemNotifier {
  notify(frame: Extract<ReminderFrame, { type: 'notify' }>): void
  dispose(): void
}
```

- 前置条件：`NativeNotifierPort` 由组合根注入；标题查询可缺席（按无标题）；所有能力探测失败、通知执行失败均返回 false 且不抛错。
- 后置条件：同一次 `notify` 只在客户端或宿主原生通道之一投递成功；客户端失败后只回退宿主原生一次；通知失败不影响声音；标题缺失或解析失败仍完成一次通知投递。
- 不变量：通知内容除规范化会话标题与提醒类型文案外不包含凭据与消息正文；无页面路径不依赖客户端存活；标题解析不改变声音路径。

**Implementation Notes**
- 集成：`host/index.ts` 用 `ctx.effect` 持有原生通知适配器与 `NavigationPort`，并在同一 effect 内创建 `SessionTitleLookup` 后把其 `resolve` 注入 `SystemNotifier`；释放时清理平台子进程/监听；适配器选择为平台分支（Electron 优先，其次平台桥）。
- 校验：通知帧字段来自引擎内部，不接收客户端输入；平台命令参数由固定模板与 `notificationBody` 文案构成，kind 走白名单，命令用参数数组与既有引号转义，标题先经规范化去掉换行与控制字符。
- 风险：无页面宿主若运行在无 GUI/无通知服务的环境（如纯 headless 服务）无法投递，按 8.4 静默；实现时在装配阶段记录一次能力探测结果，不反复尝试命令。不同系统可能截断过长正文，标题已限 120 码点且位于正文前部；标题服务缺失时回落固定文案。

### Client

#### SettingsCard（`client/components/settings/settings-card.tsx`）与 QuietHoursEditor

| 字段 | 细节 |
| --- | --- |
| Intent | 在现有配置卡中呈现 9 个字段并保留上传/试听交互 |
| Requirements | 6.5, 6.6, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6 |
| Owner / Reviewers | client 设置面 |

**Responsibilities & Constraints**
- 保留音量滑块 / 三事件行 / 试听 / 上传 / 清除及其错误提示；新增两个等待开关、重复间隔下拉、系统提醒开关、静音时段多行编辑。
- `CONFIG_FIELDS` 增加 5 项并保持字段顺序；每行带「恢复默认」，复用共享 `SettingsFieldRow`。
- 静音时段编辑器以 `state.field('quietHours').text` 为草稿，使用 `parseQuietHours` / `serializeQuietHours`；新增/删除/编辑行调用 `actions.edit('quietHours', serialized)`；`start === end` 或格式错误时显示行内 `role="status"` 错误且不把该行写入草稿，从而保存值永不包含非法行。
- 新文案全部通过 `t(KEY.x)`；不在组件内写面向用户的字面量。
- 试听仍走 `previewKindSound`；音量草稿继续驱动试听音量；保存后运行音量随快照更新。

**Contracts**：Service（现有 `ConfigCardProps` 复用）[x]

**Implementation Notes**
- 集成：`registerBundleConfigPage` 的字段表 `CONFIG_FIELDS` 与共享页模型联动；不改共享设置框架。
- 校验：`parseQuietHours` 对样式与相等时段双校验；空行忽略。
- 风险：共享模型对 `text` 字段的 `invalid` 判定不覆盖静音语义，故卡片在前端拦截非法行；实现时补测试。

#### PlaybackBridge（`client/behaviors/playback-bridge.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 订阅宿主 SSE，播放 `play` 帧对应的提示音 |
| Requirements | 1.1, 1.4, 8.3 |

**Contracts**：Service [x]

```typescript
export interface PlaybackBridgeOptions {
  readonly endpoint: string
  readonly play: (kind: EventKind, volume: number) => void
  readonly eventSourceFactory?: (url: string) => EventSourceLike
}
export interface PlaybackBridge {
  start(): void
  dispose(): void
}
```

- 行为：通过 `EventSource`（或同接口实现）连接 `/dsh-session-notification/events?role=play`；解析 `play` 帧，调用 `playKindSound(kind, { volume })`；播放异常捕获不抛；`play` 按 `occurrenceId` 在本次连接内去重（防止重复投递）。
- 断开：`EventSource` 自动重试；关闭时关闭连接并清空去重集合；不自行生成提醒、不读取会话状态。
- 依赖：`sounds.ts`；不 import host 文件。

#### NotificationBridge（`client/behaviors/notification-bridge.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 展示系统提醒的浏览器/Electron 通知（含会话标题）并处理点击回会话 |
| Requirements | 5.4, 5.5, 5.6, 5.8, 5.9, 5.11, 8.4 |

**Contracts**：Service [x]

```typescript
export interface NotificationBridgeOptions {
  readonly endpoint: string
  readonly openSession?: (sessionId: string) => void
  readonly notificationFactory?: (title: string, options: NotificationOptions) => NotificationLike
}
export interface NotificationBridge {
  start(): void
  dispose(): void
}
```

- 行为：通过事件流连接 `/dsh-session-notification/events?role=notify`，在 `notify` 帧到达时检查 `Notification` 能力与权限；不支持/被拒绝则静默返回；支持时显示通知，点击回调调用 `openSession(sessionId)`（缺失则忽略）；会话不存在时 `openSession` 返回/拒绝均忽略；按 `occurrenceId` 去重。
- 通知文案：标题固定 `NOTIFICATION_TITLE`，正文调用共享 `notificationBody(frame.kind, frame.sessionTitle)`；帧无 `sessionTitle`（旧宿主或缺失）时自动使用固定文案。桥不读取或推导会话标题，也不因标题缺失跳过通知。
- 权限请求时机：仅在用户于设置页点击「系统提醒」开启并保存后触发（若需权限）；启动时不强制弹权限。实现上可由设置卡通过 `Notification.requestPermission` 触发，桥只读权限状态。
- 不读会话树、不判定开关；是否发送 `notify` 由宿主决定。

#### Client entry（`client/index.ts`）

- 修改 `inject`：去掉引擎依赖的会话状态服务；保留实际消费服务（`slots`、`locale`、`configForms`；若通知桥使用 `uiWorkspace`，按其实际注入名加入并做缺失降级）。
- `apply` 中在 `ctx.effect` 内启动 `PlaybackBridge`（`role=play`）与 `NotificationBridge`（`role=notify`）并返回 disposer；两条角色连接互不共用，避免通知误投；保留 locale 注册与配置页注册；删除 `startEngine` / `uiSession` 订阅。
- 旧 `engine.ts`、`status-frame.ts` 从客户端源码删除；`sounds.ts`、`voice-cache.ts`、`custom-audio.ts` 继续由设置卡试听和播放桥共用。

## Data Models

### Domain Model

- **HostSessionMeta**：`sessionId`、`parentId?`、`origin: main | subagent | unknown`、`running`。
- **CompletionCandidate**：`rootSessionId`、`phase: 'idle' | 'settling' | 'waiting' | 'done'`、`settleOrigin: 'initial' | 'postWait'`、`armed`、`rootRunning`、`settleDeadlineAt`、`waitingSubagents`、`waitingJobs`、`backgroundDeadlineAt?`、`timedOutJobIds: ReadonlySet<string>`。
- **PendingInteraction**：`sessionId`、`kind: question | approval`、`key`、`active`、`lastRemindedAt?`、`nextRepeatAt?`、`occurrenceSeq`。
- **ReminderDecision**：`occurrenceId`、`kind: EventKind`、`sessionId`、`sound`、`system`（通道开关 + 静音门禁后的最终结果）；不携带会话标题，声音与通知两路选择在判定时固定。
- **QuietRange**：`start`、`end`（`HH:MM`）；聚合为有序列表，任一组命中即静音。
- **ReminderFrame**：播放/通知两种 SSE 帧，带 `occurrenceId` 供客户端去重；通知帧可带已规范化的 `sessionTitle?`。
- **NotificationTitle**：投递时由 `SessionTitleLookup` 生成的可选单行字符串（≤120 码点）；不持久化，不进判定状态。
- **ActiveJobSet**：每个任务 owner 当前活跃的 `jobId` 集合（由宿主 `job/registered` / `job/settled` 维护）；引擎仅按集合中明确的 ID 计算等待与超时。

不变量：
- 一个主会话根在同一空闲段最多一个完成候选与一次完成提醒；稳定窗口内重新忙则清空候选，不产生提醒；
- 等待条件清空后的后稳定期固定 1200 ms，期内主会话重新运行取消本轮；到期按当前配置重判，不产生第二次完成提醒；
- `timedOutJobIds` 跨后稳定期保留：集合内任务不再触发等待或重复提醒，但集合外的任务（含超时后新注册的）仍构成等待条件，直到它们也超时或结束；`emitCompleted` 重置候选时清空；
- 通知标题只是展示数据：缺失回落固定正文，不参与声音判定，不把消息正文或凭据写入通知帧与原生命令；
- 同一 `PendingInteraction.key` 只保留一个初始提醒与一条重复调度链；
- 静音时段内的到期事件不进入输出、不进入补发队列；
- 运行态只在宿主进程内，不跨重启保留；首帧基线不产生输出。

### Data Contracts & Integration

**HostSignal**：由 `HostSignalSource` 构造、只进入宿主进程内部；字段与上述类型一致。`jobs` 可用时携带该会话当前完整活跃 `jobIds`（来自宿主 `job/registered` / `job/settled` 的 `jobId`），不可用时携带 `available=false`；引擎不同时消费计数与 ID 两套口径。

**SSE 帧**（JSON in `data:`）：
```json
{"type":"play","occurrenceId":"<id>","kind":"completed","volume":80}
{"type":"notify","occurrenceId":"<id>","sessionId":"<id>","kind":"question","sessionTitle":"修复登录流程"}
```
- 版本策略：帧通过 `type` 判别；本次 `notify` 只新增可选 `sessionTitle`，旧客户端忽略该字段仍显示固定文案，新客户端缺省回落固定文案；无外部网络调用。
- 通知内容契约：标题位固定 `NOTIFICATION_TITLE`；有标题时正文按 `notificationBody(kind, title)` 取三条模板，无标题时取 `NOTIFICATION_BODIES[kind]`。除此之外不传输、不展示消息正文、凭据或会话日志。
- 配置 schema：`quietHours` 为 `z.string().default(CONFIG_DEFAULTS.quietHours).volatile()`；`repeatIntervalMinutes` 为 `z.union([z.const(0), z.const(5), z.const(10), z.const(15), z.const(30)]).default(...).volatile()`；其余三个为 `z.boolean().default(...).volatile()`。`quietHours` 不设 schema 长度约束（`R-HOST-CONFIG-FILE` 禁止空默认值字段带约束），长度上限 `MAX_QUIET_HOURS_TEXT_LENGTH=1024` 由 `shared/quiet-hours.ts` 的 `parseQuietHours` 承担，超长输入返回 `reason:'length'` 的 invalid 条目，设置卡拒绝保存。所有默认值直接引用 `CONFIG_DEFAULTS` 路径，符合 host 配置门禁。

## Error Handling

### Error Strategy

- **宿主数据源缺失/异常**（需求 8.1/8.2）：`HostSignalSource` 捕获订阅/读取异常，标记对应 `available=false`；引擎保持静默，完成候选不因后台/子 Agent 信息缺失而延长等待。`job/registered` / `job/settled` 缺有效 `jobId` 时忽略该事件、不伪造任务；`jobs` 不可用时引擎清空活跃 ID 集合，按无后台任务重判。
- **播放通道异常**（需求 8.3）：SSE 写失败从该角色移除 sink 并尝试同角色下一个；客户端播放异常吞掉、不重试不报错；无 `role=play` 连接时静默跳过声音。
- **标题不可用/读取异常**（需求 5.9/5.11）：标题服务未挂载、会话不活跃、标题未生成、空串或读取抛错都返回 `undefined`，仍按固定文案发出通知；规范化在解析边界完成（控制字符折叠、空白收敛、限长），原始标题不写入日志。
- **系统通知失败**（需求 5.5/8.4）：权限拒绝/构造失败/宿主原生通知不可用均返回 false；不回退成声音、不抛给调用方、不阻断另一通道。标题解析失败与发送失败互相独立，均不阻断通知回退与声音通道。
- **配置非法**（需求 6.5）：设置卡在编辑期拒绝非法静音时段行并显示行内提示；运行宿主对已持久化的非法行忽略该行，不影响其他行。配置变更事件处理中任何异常都被吞掉并保持原状态，不中断后续信号。
- **通知点击**：会话已不存在或导航端口失败时忽略，不报错。
- **宿主生命周期**：`apply` 重入时先清理旧 effect；`dispose` 清空定时器、SSE 连接与回调，避免重复订阅。

### Monitoring

- 宿主 `ctx.logger.warn` 仅在适配器装配失败/订阅失败处输出一次简短原因（不输出会话正文、会话标题原文与通知内容）；HTTP 错误遵循共享错误信封；SSE 不记录每帧日志。

## Testing Strategy

### 单元测试

- `reminder-engine.spec.ts`：
  - 整树空闲的完成候选只发一次（2.1, 2.5）；稳定窗口内重新忙不发提醒（2.1）；子 Agent 自身状态/挂起静默（2.2, 2.4）；首帧基线不补发（1.4）。
  - 等待子 Agent 开关两种行为（3.1, 3.2）；等待后台任务与 30 秒超时（3.3, 3.4, 3.5）；等待期间重新运行取消并重算（3.6）；后台信息不可用不额外等待（8.2）。
  - 后稳定期：最后一个等待条件清空时不立即发出，1199 ms 无提醒、满 1200 ms 才发一次（3.7, 3.8）；期内主会话重新运行取消，再次空闲重新判定（3.9）；期内新等待条件成立则到期回 waiting 不发提醒；配置在等待期关闭等待条件走 1200 ms、在稳定期内不重启计时（3.7–3.9, 7.6）。
  - 后台超时：超时时把当时活跃 jobId 记入 `timedOutJobIds` 并进入后稳定期；到期时仅这些任务仍活跃则发一次，后续关于这些 jobId 的 jobs 信号不重入等待、不重复发（3.10, 3.4）；超时发生时若仍有子 Agent 在跑，保持 waiting，子 Agent 结束后再走 1200 ms（3.10, 3.1）。
  - 超时后新任务：任务 A 超时进入后稳定期后，窗口内新任务 B 注册/活跃，到期不发提醒并回 waiting；B 结束后重新走 1200 ms 并发一次；B 也超时后同样只再发一次（3.3, 3.7–3.10）。
  - 未处理重复提醒关闭/按间隔持续/处理停止/新请求替换/完成不重复/受开关与静音约束（4.1–4.6）；静音时段为空/命中/跨 00:00/多组/结束后不补发（6.1–6.4, 6.6）。
  - 配置热更新：改变重复间隔重排现有计时、关闭等待后台/子 Agent 后重判（等待条件清空仍走 1200 ms 后稳定期）、事件关闭暂停重复、重新开启恢复（7.6, 4.2, 3.3–3.5）。
- `quiet-hours.spec.ts`：解析、序列化、相等时段非法、跨午夜命中、边界时刻；`isQuietAt` 使用注入时间。
- `signal-source.spec.ts`：fake 宿主事件到 `HostSignal` 的映射、缺服务时的 `available=false`、首帧快照、订阅清理；`job/registered` / `job/settled` 按 `jobId` 增删并发布完整活跃集合、缺 `jobId` 忽略、owner 回退会话（3.3, 3.10, 8.2）。
- `session-title.spec.ts`：服务齐全时读取活会话最新标题；`sessions` / `sessionTitle` 缺失、会话不存在、快照缺失/空、读取抛错均返回 `undefined`；控制字符/换行/连续空白折叠、120 码点截断（含 emoji 代理对不被拆开）、空结果回落（5.8, 5.9, 5.11）。
- `dispatcher.spec.ts` / `system-notifier.spec.ts`：双通道并行、系统提醒开关、无 `role=notify` 连接回退宿主原生、notify 客户端写入失败回退、无原生能力静默、权限失败静默、点击跳转与不存在会话忽略（1.2, 1.3, 5.1–5.7, 8.4）；标题注入：有标题时 notify 帧与 native 输入带 `sessionTitle`、三类事件正文含标题、无标题/查询抛错回落固定正文、标题解析抛错不影响通知与声音、平台命令对引号/反斜杠/标题转义的负例（5.8–5.11）。
- `reminder-types.spec.ts`：`notificationBody` 三类事件有/无标题文案与空串回落；`POST_WAIT_SETTLE_MS=1200`；notify 帧可选 `sessionTitle` 序列化（3.7, 5.8, 5.9, 5.11）。
- `config.spec.ts`：新增字段默认值/schema 约束/旧键不变（7.2–7.6）。
- `events.spec.ts`：SSE 连接按 `role` 注册、同角色单播、play 帧不会投给 notify 连接、非法 role 返回 400、连接断开按角色清理、非 GET/不可信来源错误（1.1, 5.4）。
- `settings.spec.tsx`：9 个字段顺序与默认值、保留试听/上传、静音时段添加/删除/非法行提示/保存值不包含非法行（6.5, 7.1–7.6）；`playback-bridge.spec.ts` / `notification-bridge.spec.ts`：帧播放、去重、能力/权限降级、点击回调；通知桥正文含标题、无标题/旧帧回落固定文案（5.8, 5.9, 5.11）。

### 集成测试

- 宿主装配用 fake ctx：触发 snapshot/activity/turnEnd/pending/jobs 信号，断言 SSE 收到一次 `play`、通道按配置/静音门禁变化；重入 apply 只保留一套订阅与路由；触发 `loader/volatile-update` 后已有计时/候选按新配置重算（1.1, 5.2, 7.6）。
- 多客户端连接：两个 `role=play` 连接只收到一个 `play` 帧；断开后再事件由剩余同角色连接接收；无 `role=notify` 连接时由原生 notifier 替代，无 `role=play` 连接时静默（1.1, 5.7）。
- 配置热更新：保存新间隔/开关/静音后下一次判定使用新值（7.6, 4.6）。
- 标题端到端：fake ctx 提供 `sessions` / `sessionTitle`，完成/提问/授权通知正文带标题，同事件的 `play` 帧与标题无关同时到达；移除标题服务或读取抛错时仍收到固定文案通知与声音（2.6, 5.8–5.11）。
- 等待端到端：按真实顺序注入「主会话结束 → 子代理结束 → 主会话唤醒」，子代理结束后先进入 1200 ms 后稳定期；窗口内主会话唤醒则无完成提醒，未唤醒则到期发一次；后台超时只发一次，超时后新启动的后台任务仍被等待（3.3, 3.7–3.10）。

### E2E/UI 测试

- 打开设置页新增字段可交互、保存生效；静音时段跨 00:00 示例不被拒绝、起止相同被拒绝（7.2–7.5, 6.5）。
- 两个浏览器页面同时在线收到同一完成事件只响一次；关闭全部页面且系统提醒开启时（桌面/具有原生通知能力环境）出现系统提醒（1.1, 1.2, 5.4, 5.7）。
- 点击通知回到对应会话；权限拒绝后声音仍播放且无错误（5.5, 5.6, 8.3, 8.4）。
- 系统通知显示会话标题，无标题会话显示固定文案；当前页面查看的会话完成时仍同时播放提示音（5.8–5.10）。

**测试重点补充**：旧 `engine.spec.ts` / `status-frame.spec.ts` 中仍有效的纯规则（去重、整树空闲）应改写为宿主引擎用例；若直接删除文件需在提交说明中标注替代测试位置。新增测试使用可注入 TimerPort/Clock，不依赖真实 30 秒等待。

## Migration Strategy

- 旧配置兼容：`Config` 新增字段全部带默认值；既有 `volume` 与三事件 `enabled` 的键路径、默认值、设置卡文案与上传逻辑不变；不迁移或重写旧值。
- 旧客户端引擎移除：发布同一包内同时改 host/client；客户端 bundle 不再包含 `engine.ts` / `status-frame.ts`，避免双引擎。不存在逐步灰度需求（插件随包发布）。
- 版本与发布：按仓库既定版本同步规则更新包版本与变更说明（如适用）；实现前跑 `pnpm install --frozen-lockfile`，完成后跑单包测试与 `pnpm check:all`。
- 报文兼容：notify 帧只增加可选 `sessionTitle`，旧 host/client 组合仍按固定文案工作；不升级 SSE 版本，不迁移配置或持久化存储。
- 回滚：回退该包版本即可恢复旧客户端引擎与旧 host；运行态不在磁盘，无需数据迁移回滚。

## Open Questions / Risks

- 宿主事件、jobs 与 `sessionTitle.get(session)` 的具体形状已在本轮增量发现中核对；实现期以当前宿主版本类型为准，变化只在 `HostSignalSource` 与 `SessionTitleLookup` 两个适配文件内消化。
- 宿主原生通知与点击回会话的平台能力差异：已在 `SystemNotifier` 固定为「客户端通知优先、宿主原生兜底、平台不支持则 8.4 静默」；实现时按宿主实际 Electron/平台命令探测，并把一次能力探测结果记入装配状态。
- SSE 长连接在 DSH `webServer` 路由中的生命周期与代理缓冲需在实现时验证；如宿主不支持长连接，可保持接口不变并改为同源增量拉取（但需保留单播语义）。
- `quietHours` 采用字符串编码是当前设置 schema 下的最小设计；若后续宿主设置支持结构化数组，可平滑迁移（解析器保持值面不变）。
- 会话标题服务并非所有 profile 必含，且标题可能尚未生成：此时按 5.9 回落固定文案，下一轮重复提醒会重新读取并在标题可用后显示；实现不得因标题缺失跳过通知或阻塞声音。
- 不同系统通知中心会按各自规则截断超长正文：标题限制 120 码点并放在正文前部，固定标题位不变；此展示上限不改变宿主存储的标题。
