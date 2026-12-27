# 设计文档

## Overview

本特性把成本面板的「可看数对象」从面板预置的五家改为 DSH 模型配置里当前存在的通道，并把「通道」与「读数方案」拆成两个正交维度：**通道**决定用哪把 key、打哪个端点；**读数方案**决定按哪套接口形状解析。两件事都由用户在建实例时明确选择，面板不做自动识别。

**Purpose**：让用户自建的通道（如 `opencode-go-2`）能建实例、能读数，且同厂两条通道的读数互不覆盖。

**Users**：在 DSH 里配置了一个以上 provider 通道、需要按不同阈值看额度的用户。

**Impact**：`ConfigProviderInstance.sourceProviderId` 从五家枚举放宽为通道标识；候选不再以「面板是否认识这个通道名」为门槛；`HARNESS_TO_PANEL` 别名表、端点自动识别、`unsupported` 读数档一并退役。

### Goals

- 发现到的每个通道都可建实例（账号登录类同样可选，读数走宿主账号服务的钱包接口）。
- 每条通道用**自己的** `baseURL` 与凭据取数（账号登录类改用宿主账号服务的钱包接口），同厂两通道的读数不共享、不覆盖。
- 卡片标识取通道，读数方案的品牌名不冒充通道名。
- 读法由用户手选，面板不猜、不预填、不做端点形状匹配。

### Non-Goals

- 不做端点协议自动识别、不做名称归族、不做逐通道能力登记。
- 不改任何一家读数方案的字段解析（`/usage`、`/credits`、`/user/balance` 的映射保持现状）。
- 不改优先级路由的判定口径，也不改额度展示口径与阈值编辑。
- 不做模型自动切换、历史曲线、低额告警。

## Boundary Commitments

### This Spec Owns

- **通道发现**：从 DSH 模型配置读出全部 provider 通道及其 `baseURL`，并给出账号登录类标记。
- **通道标识的域**：`ChannelId`（= DSH provider id 原值）作为实例的绑定键与所有投影的关联键。
- **候选与不可选口径**：账号登录类直接进候选（读数走宿主账号服务的钱包接口，不经 API key）；其余通道凭据可解析才进候选。不可选原因收窄为 `no-credentials` 一档（`account-credential` 类型保留但不再产出）。
- **通道与读数方案的绑定语义**：实例同时持有 `sourceProviderId: ChannelId` 与 `kind: ReadingSchemeId`；两者的兼容性不再断言相等。
- **读数分派**：`kind` 选方案、`sourceProviderId` 供端点与凭据；这是唯一一处把两者拼起来的地方。
- **`POST /refresh?provider=` 的入参口径**：任意非空通道标识即视为单通道刷新目标，不再要求命中预置五家；写错不再返回 `400 bad-provider`，而由刷新链按「本轮无变化」回 200。这是把成员域从预置枚举放开到通道域的同一次放宽，属本特性范围。
- **损坏态判据**：通道是否仍在发现结果里。
- **展示口径**：卡片与设置卡显示通道名（已知显示名优先、否则原名），不显示方案品牌名。

### Out of Boundary

- 五套读数方案的字段解析与错误分级（归既有实现，本次不动）。
- 优先级路由（Config Provider × Model × 思考等级）的判定逻辑——只随 `ModelCandidate.provider` 的类型放宽而放宽候选集，判定规则不变。
- 两档限制模式的判定口径。
- 凭据的增删与轮换（DSH 侧管辖）。
- 任何「自动判断某通道能不能读」的机制——明确拒绝。

### Allowed Dependencies

- 上游：DSH settings 服务（`SettingsReader`）与 `settings.yaml` 回落的既有读取面；`llm-pi-ai.providers.<id>` 的 `apiKeyEnv` / `baseURL`，以及官方直连段的 `llm-deepseek.baseURL`（缺省 = 宿主默认 `https://api.deepseek.com/anthropic`）。
- 上游：宿主账号服务 `deepseekAccount` 的 `getBalance()`（账号登录类通道的钱包余额）。
- 上游：DSH 凭据缝（`CredentialSeam`）与 Open Design 的 AMR 档案读取（既有）。
- 横切：`@heavenzhen999/dsh-plugin-shared` 的槽位与表单能力（不改）。
- 约束：不得新增第三方依赖；不得读、传、打任何凭据值。

### Revalidation Triggers

- `ConfigProviderInstance` 的字段集合或语义变化 → `20261114-cost-panel-quota-router` 必须复核其读取与校验。
- `InstanceQuotaStatus` 的枚举变化 → 显示面（Sidebar 额度条、详情弹层）与 i18n 必须复核。
- `ModelCandidate.provider` 的类型放宽 → 路由面板的候选集变化，quota-router 的门禁与工具入参需复核。
- 发现结果字段（`activeChannels`）的形状变化 → host 与 client 的所有损坏态判据必须复核。

### Overrides（对既有 spec 的显式推翻）

| 被推翻条款 | 原文要点 | 本设计取代为 |
| --- | --- | --- |
| `20261114-cost-panel-config-providers` 需求 1.3 | 候选必须满足「面板支持读数 × 存在 × 凭据可解析」 | 候选 = 发现结果里的全部通道（账号登录类免凭据门）；**不支持读数不再是排除条件** |
| 同 spec 需求 1.4 | 只有账号凭据、没有 provider 通道的条目排除 | 推翻：账号登录类不再排除，读数改走宿主账号服务的钱包接口；判据仍是「账号登录类通道」（`ACCOUNT_CHANNEL_IDS` + `-account` 后缀），只用于决定读数分派 |
| 同 spec 需求 4.6 | 损坏态与弹窗用同一份发现结果 | 语义保留；判据字段由 `activePanels` 改为 `activeChannels` |
| `src/shared/types.ts` 的 `PANEL_PROVIDERS` 顺序承诺 | 「新增通道只能追加在尾部」 | 失效：成员由发现结果决定；排序规则见 Architecture |

## Architecture

### Existing Architecture Analysis

既有实现把三件事编码进同一个枚举：**成员**（谁能看数）、**读法**（怎么解析）、**展示**（卡片叫什么）。`ConfigProviderKind = PanelProviderId` 与 `panelChannelOf(kind)` 是这一编码的显式断言——`routes/shared/instance-ops.ts:116-125` 甚至写明「归属恒等于 kind 本身」。

拆开之后，沿用的既有模式基本不变：`/state` 单组装点、发现结果单快照、凭据单链解析、adapter 独立失败不阻塞、实例投影随实例走。需要遵守的领域边界：面板只读 DSH 配置；凭据值不出现在任何出口。

技术债的处理：`HARNESS_TO_PANEL`（多对一的别名表）退役，改由「通道 id 原值」直接充当成员标识；这是本特性消掉的债，不新欠。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Host
        Discovery[Channel Discovery]
        Candidates[Candidate Builder]
        Scheduler[Balance Scheduler]
        Schemes[Reading Schemes]
        Credentials[Credential Chain]
    end
    subgraph Client
        Dialog[Add Instance Dialog]
        Card[Instance Card]
    end
    DSH[DSH Model Config] --> Discovery
    Discovery --> Candidates
    Discovery --> Scheduler
    Candidates --> Dialog
    Dialog --> Card
    Scheduler --> Schemes
    Scheduler --> Credentials
    Schemes --> Vendor[Vendor Billing Endpoints]
```

**Architecture Integration**：

- 选定模式：**两域正交**——通道域（`ChannelId`，由发现结果派生）与方案域（`ReadingSchemeId`，代码常量五套）。二者只在读数分派点拼接。
- 领域边界：发现面只产出「有哪些通道、各自端点与账号标记」；方案表只描述「怎么解析」；调度层持有拼接规则。
- 保留的既有模式：`/state` 单组装点、`buildInstanceViews` 单投影、adapter 独立失败、凭据单链、`fetchedAt` 自证新鲜度。
- 新组件的理由：**没有新增组件**。`activeChannels` 是既有发现结果的一个字段；方案表就是既有 `CHANNELS`；拼接规则落在既有调度层。
- Steering 符合度：无新增依赖、不接触凭据值、只读 DSH 配置；单包改动，文件面不与其它包交叉。

**排序规则**（取代 `PANEL_PROVIDERS` 的固定顺序）：候选与实例列表按 `activeChannels` 的发现顺序（`activeRoutes` 字典序）排列；同通道多实例按实例创建顺序。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 | 既有 React client（无新增） | 新增弹窗两个下拉、实例卡、Sidebar 条 | 仅文案与类型变化 |
| 后端 | 既有 host 插件运行时（Node） | 发现、候选、调度、凭据 | 无新增依赖 |
| 数据 | 既有 settings 命名空间（YAML） | 实例与阈值持久化 | 无 schema 迁移，仅放宽校验 |
| 外部 | 五套厂商账单端点 | 读数 | 端点与凭据改由通道提供 |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/src/
├── shared/
│   ├── types.ts              # 新增 ChannelId；PanelProviderId 收窄为「读数方案」；元数据查表加未知回落
│   ├── protocol.ts           # 候选/不可选/实例投影的通道标识放宽；原因枚举两档
│   └── config.ts             # 旧配置迁移（kind=id 语义保留，无数据搬迁）
├── behaviors/
│   ├── harness-providers.ts  # 发现：全量通道 + baseURL + 账号标记；别名表退役
│   ├── credentials.ts        # 凭据按通道 id 解析；发现路由表退役
│   ├── config.ts             # 实例 schema：sourceProviderId 放宽为非空字符串
│   ├── balance/
│   │   ├── registry.ts       # 方案 spec + 通道绑定（channelId/scheme/baseUrl）
│   │   └── adapter.ts        # AdapterContext 增加 channelId；失败视图带通道 id
│   └── balance-scheduler.ts  # 按实例取数：方案取自 kind、端点与凭据取自通道
├── routes/
│   ├── state.ts              # 候选与不可选的两档原因
│   └── shared/instance-ops.ts# 创建校验：通道非空、方案 ∈ 五套；删除 panelChannelOf 等式
└── client/
    ├── settings/add-provider-dialog.tsx   # 两个下拉的语义与候选来源
    ├── settings/config-provider-card.tsx  # 卡片标识取通道名
    ├── panels/instance-strip-card.tsx     # 同上
    ├── panels/instance-dialog.tsx         # 同上
    ├── behaviors/instance-kind.ts         # 损坏态判据改 activeChannels
    └── i18n/index.ts                      # 两档原因文案、读数方案标签
```

### Modified Files

- `src/shared/types.ts` — 新增 `ChannelId`；`PanelProviderId` 注释改为「读数方案」（值域与 `PROVIDER_KINDS` / `PROVIDER_WINDOWS` 的键集不变，仍是五套完备）；`ConfigProviderInstance.sourceProviderId: ChannelId`；`PROVIDER_LABELS` 保留给方案下拉，另立只影响显示的 `CHANNEL_LABELS`（缺失回落通道名，不参与任何判定）。
- `src/shared/protocol.ts` — `ProviderCandidate.providerId: ChannelId`；`ProviderUnavailableView.reason: 'account-credential' | 'no-credentials'`；`InstanceStateView.sourceProviderId: ChannelId`。
- `src/shared/config.ts` — `migrateLegacyProviders` 注释与投影随类型放宽；无数据搬迁。
- `src/behaviors/harness-providers.ts` — `activeChannels: DiscoveredChannel[]` 取代 `activePanels`；读 `baseURL`；账号类标记；`HARNESS_TO_PANEL` 删除；`isInstanceDiscovered` 改查 `activeChannels`。
- `src/behaviors/credentials.ts` — 解析入口收 `ChannelId`；`PANEL_DISCOVERY_ROUTES` 删除，改为「通道名 → `llm-pi-ai.providers.<id>`」；DeepSeek 直连与 Open Design AMR 两个特例保留。
- `src/behaviors/config.ts` — 实例 schema 的 `sourceProviderId` 改为 `z.string().min(1)`；`kind` 仍为五套方案的 union。
- `src/behaviors/balance/registry.ts` — `CHANNELS` 的 `providerId` 改名 `scheme`；新增 `ChannelBinding` 与 `fetchBalance(binding, …)`；adapter 从 `ctx.channelId` 取返回视图的标识。
- `src/behaviors/balance/adapter.ts` — `AdapterContext` 增加 `channelId: ChannelId`；`failureView` / `okView` 首参放宽。
- `src/behaviors/balance-scheduler.ts` — 以实例为单位的取数改为「方案 = kind、端点 = 通道 baseUrl、凭据 = 通道 id」；缓存键含通道与方案；缺省降级快照同步改为 `activeChannels`。
- `src/index.ts` — 启动期损坏态判定所读的发现结果字段由 `activePanels` 改为 `activeChannels`。
- `src/routes/state.ts` — 候选与不可选按新口径；`buildProviderUnavailable` 两档原因；候选/不可选互斥仍由同一份发现快照保证。
- `src/routes/shared/instance-ops.ts` — 创建校验改为「通道非空 + 方案合法」；删除 `panelChannelOf` 及其调用。
- `src/client/components/settings/add-provider-dialog.tsx` — 第一下拉取自 `providerCandidates`（通道），第二下拉仍取 `CONFIG_PROVIDER_KINDS`（方案）；不可选条目文案两档。
- `src/client/behaviors/instance-kind.ts` — 损坏态只读下发布尔，不改；补注释说明判据已换。
- `src/client/i18n/index.ts` — 新增 `account-credential` 文案；「额度类型」相关标签改为「读数方案」；移除 `unsupported` 的读数态文案或改为失败态复用。
- `src/behaviors/balance/deepseek.ts` — 成功/失败视图的标识改取 `ctx.channelId`；字段解析与错误分级零改动。
- `src/behaviors/balance/opencode-go.ts` — 同上（视图标识改取 `ctx.channelId`）。
- `src/behaviors/balance/openrouter.ts` — 同上（视图标识改取 `ctx.channelId`）。
- `src/behaviors/balance/command-code.ts` — 同上（视图标识改取 `ctx.channelId`）。
- `src/behaviors/balance/open-design.ts` — 同上，另加：端点只取绑定端点，删掉 AMR 档案 `apiUrl` 与内建默认地址的回落（端点唯一来源 = 通道）。
- `src/routes/route.ts` — 刷新与条目面的通道参数放宽为 `ChannelId`；目录 group id 直接与候选 `provider` 比对，`HARNESS_TO_PANEL` 映射退役。
- `src/routes/refresh.ts` — `?provider=` 接受任意非空通道标识（见 Boundary Commitments），命中走 `refreshProvider()`、缺省走 `refreshNow()`，不再有入参 400。
- `src/routes/shared/route-face.ts` — 同一放宽：`refreshProvider` / `getCredentialState` 入参改为 `ChannelId`，发现快照字段改为 `activeChannels`。
- `src/client/behaviors/api.ts` — `postRefresh` 与实例投影解析改 `ChannelId`；`sourceProviderId` 用「非空字符串」谓词，候选两表与 `activeChannels` 各配一个形状谓词（脏行丢弃、不补默认值）。
- `src/client/behaviors/channel-label.ts`（新增）— 通道显示名：`CHANNEL_LABELS[id] ?? id`，同列表撞名时追加通道标识后缀；只影响显示。
- `src/client/behaviors/instance-quota.ts` — 原因行恰三档：`REASON_KEY` 只映射 `no-credentials` / `unauthorized` / `error`；`disabled` 不入表（其文案是卡片上的「已损坏」，`loading` 同样不出原因行）。
- `src/client/behaviors/route-api.ts` — 实例投影的 `sourceProviderId` 与候选行的 `provider` 改按通道标识域校验（形状谓词 `isChannelId`，任意非空字符串），不再按方案白名单过滤。
- `src/client/behaviors/store.ts` — `refreshProvider` 入参由 `PanelProviderId` 放宽为 `ChannelId`。
- `src/client/components/settings/cost-panel-settings-card.tsx` — 由列表位算出 `channelPeers`（同列表全部通道标识）逐卡下传，作为撞名后缀的判据面。
- `src/client/components/settings/route-panel.tsx` — 实例选择项的展示名回落表由 `PROVIDER_LABELS` 改为 `CHANNEL_LABELS`（`CHANNEL_LABELS[sourceProviderId] ?? sourceProviderId`，未登记通道显示原名）。
- `src/behaviors/credential-state.ts` — 凭据投影的键由方案改为通道；`refresh` 由「全五家」改为逐通道刷新，`CredentialStateView` 形状不变。
- `tests/**` — 依需求逐条补/改：候选口径、读数分派、损坏态、两档原因、卡片标识。

## System Flows

### 候选构造（`/state` 单组装点）

```mermaid
flowchart TD
    A[刷新发现结果] --> B[遍历 activeChannels]
    B --> C{账号登录类}
    C -->|是| G[进候选 providerCandidates]
    C -->|否| E{凭据可解析}
    E -->|否| F[不可选 no-credentials]
    E -->|是| G
    F --> H[providerUnavailable]
```

放行条件：**账号登录类直接放行**（读数走宿主账号服务的钱包接口），其余通道要求**凭据可解析**。两张表由同一次遍历产出、互斥且互补，不做第二次发现。

### 实例读数

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant R as Registry
    participant C as Credentials
    participant V as Vendor Endpoint
    S->>S: 取实例 channelId 与 scheme
    S->>C: 按 channelId 解析凭据
    C-->>S: 明文仅在回调内
    S->>R: fetchBalance 绑定 通道 方案 端点
    R->>V: GET 通道端点加方案相对路径
    V-->>R: 响应
    R-->>S: BalanceView 带 channelId
```

关键决策：**方案只决定「打哪个相对路径、怎么解析」**，端点前缀与凭据一律取通道；同一个方案绑定到两条通道就是两次独立请求、两份独立读数，缓存键含两者。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 全部通道成为可看数对象 | ChannelDiscovery | `activeChannels` | 候选构造 |
| 1.2 | 账号类可成为可看数对象（读数走账号服务） | ChannelDiscovery | `DiscoveredChannel.account` | 候选构造 |
| 1.3 | DSH 配置变化后跟随刷新 | ChannelDiscovery | `refreshActive()` | 候选构造 |
| 1.4 | 每通道用自己的端点与凭据 | ChannelBinding | `ChannelBinding` | 实例读数 |
| 2.1 | 凭据可解析者进候选 | CandidateBuilder | `buildCandidates()` | 候选构造 |
| 2.2 | 凭据不可解析者不进候选并说明 | CandidateBuilder | `ProviderUnavailableView` | 候选构造 |
| 2.3 | 账号通道直接进候选 | CandidateBuilder | `providerCandidates` | 候选构造 |
| 2.4 | 不以读数支持为候选条件 | CandidateBuilder | `buildCandidates()` | 候选构造 |
| 2.5 | 同厂多通道为独立候选 | ChannelDiscovery | `ChannelId` 原值 | 候选构造 |
| 2.6 | 通道与读数方案分别显式选择 | AddInstanceDialog | `createInstance` | — |
| 3.1 | 按选定方案、通道端点与凭据读数 | BalanceScheduler | `fetchBalance(binding)` | 实例读数 |
| 3.2 | 同方案不同通道读数互不覆盖 | ChannelBinding | `ChannelBinding` | 实例读数 |
| 3.3 | 取数失败显示原因并保留卡片 | Adapter / InstanceCard | `InstanceQuotaView` | 实例读数 |
| 3.4 | 三态可区分 | ErrorHandling | `InstanceQuotaStatus` | 实例读数 |
| 4.1 | 实例绑定通道且允许多实例 | InstanceStore | `ConfigProviderInstance` | — |
| 4.2 | 通道消失保留卡片并停读 | ChannelDiscovery / Scheduler | `isChannelDiscovered()` | 损坏态 |
| 4.3 | 通道复现自动解除 | ChannelDiscovery | `isChannelDiscovered()` | 损坏态 |
| 4.4 | 损坏判据与弹窗同源 | ChannelDiscovery | 单次 `active` 快照 | 候选构造 |
| 5.1 | 显示通道名 | InstanceCard | `channelLabel()` | — |
| 5.2 | 同显示名可区分 | InstanceCard | `ChannelId` 唯一性 | — |
| 5.3 | 候选为空时禁用确认 | AddInstanceDialog | `canConfirm` | — |
| 5.4 | 不以方案名冒充通道名 | InstanceCard | `channelLabel()` | — |

## Components and Interfaces

| 组件 | 域 / 层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| ChannelDiscovery | host / behaviors | 产出全量通道、端点、账号标记 | 1.1, 1.2, 1.3, 2.5, 4.2, 4.3, 4.4 | DSH settings（P0） | State |
| CandidateBuilder | host / routes | 候选与不可选一次产出 | 2.1, 2.2, 2.3, 2.4 | ChannelDiscovery（P0）、CredentialChain（P0） | API |
| ChannelBinding | host / behaviors | 拼通道与方案，分派读数 | 3.1, 3.2, 1.4 | Registry（P0）、CredentialChain（P0） | Service |
| CredentialChain | host / behaviors | 按通道 id 解析凭据 | 1.4, 3.1 | DSH credentials（P0）、settings（P0） | Service |
| InstanceStore | host / shared | 实例形状、校验、迁移 | 4.1, 2.6 | —（纯数据） | State |
| InstanceCard 组 | client / settings+panels | 展示通道名与读数态 | 5.1, 5.2, 5.4 | `/state`（P2） | UI |

### Host / Discovery

#### ChannelDiscovery

| 字段 | 细节 |
| --- | --- |
| Intent | 从 DSH 模型配置读出全部通道及其端点与账号标记，作为唯一的可见性来源 |
| Requirements | 1.1, 1.2, 1.3, 2.5, 4.2, 4.3, 4.4 |

**Responsibilities & Constraints**

- 唯一真源：`activeChannels`；候选、损坏态、路由模型候选取自同一快照。
- 账号类判据只有一处：`ACCOUNT_CHANNEL_IDS`（当前 `['deepseek-account']`）+ 名字以 `-account` 结尾兜底，两者命中即 `account: true`。
- 不读凭据值；`baseUrl` 读自 `llm-pi-ai.providers.<id>.baseURL`，读不到即 `null`（实例仍可建，读数时失败），不回落到方案默认值——回落会让「本通道没配端点」这个事实被掩盖。
  - 例外（官方直连通道）：`deepseek-official` 的端点读 `llm-deepseek.baseURL`，未配置时取宿主默认 `https://api.deepseek.com/anthropic`；**余额根取其 origin**（`https://api.deepseek.com`），因为余额接口是 `{origin}/user/balance`。
  - 账号登录类通道（`account: true`）没有端点与 API key：读数走宿主 `deepseekAccount.getBalance()`（平台钱包接口），不经 `baseUrl`；未登录 / 服务缺席归一为 `no-credentials`。

**Contracts**：State [x]

```typescript
export type ChannelId = string

export interface DiscoveredChannel {
  readonly id: ChannelId
  readonly baseUrl: string | null
  readonly account: boolean
}

export interface HarnessDiscovery {
  readonly activeRoutes: readonly string[]
  readonly activeChannels: readonly DiscoveredChannel[]
  readonly models: readonly ModelCandidate[]
}

export interface HarnessProviderProbe {
  refreshActive(): HarnessDiscovery
  getActive(): HarnessDiscovery
}

export function isChannelDiscovered(channelId: ChannelId, active: HarnessDiscovery): boolean
```

- 前置条件：无（settings 服务与文件回落均可缺；缺则 `activeChannels` 为空）。
- 后置条件：`activeChannels` 按 `id` 字典序、去重；`account` 恒为布尔。
- 不变量：同一 `HarnessDiscovery` 实例内不得出现同一 `id` 两次。

#### CredentialChain

| 字段 | 细节 |
| --- | --- |
| Intent | 按通道 id 解析出该通道配置的凭据，明文只在回调参数内可见 |
| Requirements | 1.4, 3.1 |

```typescript
export type ProviderCredentialResolution =
  | { readonly state: 'configured'; readonly ref: string | null; readonly source: 'explicit-key' | 'discovered' | 'amr-profile' }
  | { readonly state: 'no-credentials' }

export interface ProviderCredentialResolver {
  resolve(channelId: ChannelId): Promise<ProviderCredentialResolution>
  withSecret<T>(channelId: ChannelId, consume: (resolution: CredentialResolution) => T | Promise<T>): Promise<T>
}
```

- 解析面：`llm-pi-ai.providers.<channelId>.apiKeyEnv` → 凭据缝取值；DeepSeek 直连（`deepseek-official`）回落 `llm-deepseek` 命名空间根；Open Design 回落本机 AMR 档案。
- 结论是两态判别联合，不是「布尔 + 三个可选键」：`configured` 与 `no-credentials` 互斥，漏判一支编译期即报错；`ref` / `source` 只存在于 `configured` 那一支。
- `masked` 不在解析出口：掩码由 `/state` 的凭据投影在 host 侧用 `maskSecret()` 生成（`behaviors/credential-state.ts` 的 `CredentialStateView = {configured, source, ref, masked, writable}`），随 `/state` 下发。
- 明文只走 `withSecret`：内部形状 `CredentialResolution`（含 `value`）只作为回调参数出现，不进任何可转发的返回值。
- 不变量：任何出口不得出现 `apiKeyEnv` 的值。

### Host / Candidates

#### CandidateBuilder

| 字段 | 细节 |
| --- | --- |
| Intent | 一次遍历产出候选与不可选两张互斥表 |
| Requirements | 2.1, 2.2, 2.3, 2.4 |

```typescript
export interface CandidateBuildInput {
  readonly channels: readonly DiscoveredChannel[]
  readonly credentials: ReadonlyMap<ChannelId, { readonly configured: boolean }>
}

export interface CandidateBuildResult {
  readonly candidates: readonly ProviderCandidate[]
  readonly unavailable: readonly ProviderUnavailableView[]
}

export function buildCandidates(input: CandidateBuildInput): CandidateBuildResult
```

- 放行条件（并列，缺一即不可选）：`account === false`、`credentials.get(id).configured === true`。
- **不存在第三条判据**：不检查该通道有没有读数方案、不检查端点形状。
- 不可选原因：`account-credential`（账号登录通道，无 API key）、`no-credentials`（凭据不可解析）。

### Host / Reading

#### ChannelBinding（读数分派）

| 字段 | 细节 |
| --- | --- |
| Intent | 把实例的两个外键拼成一次读数请求并归一失败 |
| Requirements | 3.1, 3.2, 1.4 |

```typescript
export interface ChannelBinding {
  readonly channelId: ChannelId
  readonly scheme: ReadingSchemeId
  readonly baseUrl: string | null
}

export interface BalanceScheduler {
  start(): void
  stop(): void
  refreshNow(): Promise<BalanceView[]>
  refreshProvider(providerId: ChannelId): Promise<BalanceView[]>
  getBalances(): BalanceView[]
  getFailStreak(): ReadonlyMap<ChannelId, number>
  getInstanceQuotas(): ReadonlyMap<string, InstanceQuotaView>
  getInstanceFailStreak(): ReadonlyMap<string, number>
}
```

- `scheme` 决定 adapter 与相对路径；`channelId` 决定凭据与返回视图的标识；`baseUrl` 来自通道（`null` 时绑定失败，产出 `error` 视图，不发出请求）。
- 缓存键：`[channelId, scheme, baseUrl, dimension]`——四个分量缺一都会让两条通道的读数互相污染。
- 两路刷新入口：`refreshNow()` 全量一轮、`refreshProvider(providerId)` 单通道一轮（`POST /refresh` 的 `?provider=` 决定走哪一路），二者都返回该轮的 `BalanceView[]`。
- 损坏判定不在本接口上：`executeInstances()` 逐实例调 `isInstanceDiscovered(instance, discovery)`，未命中的实例**不进队列**（`status: 'disabled'`、零请求、清掉退避账），故不存在 `isInstanceBroken()` 这类查询口。

### Client / Display

- **AddInstanceDialog**：第一下拉取 `providerCandidates`（通道），第二下拉取 `CONFIG_PROVIDER_KINDS`（读数方案）；两项均未选时 `canConfirm === false`；不可选条目逐条渲染原因。
- **InstanceCard / StripCard / InstanceDialog**：标题 = `channelLabel(instance.sourceProviderId)`；不渲染方案品牌名；读数态按 `InstanceQuotaStatus` 映射文案。
- `channelLabel(id, peers)`：取 `CHANNEL_LABELS[id] ?? id`；同一列表内出现重复显示名时，给冲突项追加通道 id 作为区分后缀（如 `OpenCode Go · opencode-go`）。只影响显示，不参与判定。

## Data Models

### Domain Model

- **通道**（`DiscoveredChannel`）：DSH 配置里的一个 provider 通道，身份 = provider id，属性 = 端点 + 是否账号类。通道不由面板创建或删除。
- **读数方案**（`ReadingSchemeId`）：五套固定的账单接口形状，代码常量，不可由用户新增。
- **实例**（`ConfigProviderInstance`）：聚合根；同时引用一个通道与一个方案；阈值是实例自有数据。同一通道可有多个实例，同一方案也可被多个实例引用。

### Logical Data Model

```typescript
export type ChannelId = string

export type ReadingSchemeId = 'deepseek' | 'opencode-go' | 'openrouter' | 'command-code' | 'open-design'

export interface ConfigProviderInstance {
  readonly id: string
  readonly label: string
  readonly sourceProviderId: ChannelId
  readonly kind: ReadingSchemeId
  readonly thresholds: ProviderQuotaConfig
}
```

**一致性与完整性**

- `sourceProviderId` 非空；`kind` 必须属于五套方案。
- 二者**不再断言相等**（删除 `panelChannelOf` 的等式）；相等只是老数据的巧合。
- `broken` 不进持久化形状，由发现结果派生。

### Data Contracts & Integration

**`/state` 响应增量**

| 字段 | 类型 | 语义 |
| --- | --- | --- |
| `providerCandidates` | `{ providerId: ChannelId; label: string }[]` | 可通道 |
| `providerUnavailable` | `{ providerId: ChannelId; label: string; reason: 'account-credential' \| 'no-credentials' }[]` | 不可选及原因 |
| `activeChannels` | `ChannelSnapshot[]` | 发现快照（诊断与损坏态） |
| `instances[].sourceProviderId` | `ChannelId` | 通道标识 |
| `instances[].kind` | `ReadingSchemeId` | 方案标识 |

`ChannelSnapshot`（`shared/types.ts`）是 `DiscoveredChannel` 的 DTO 侧投影：字段对等（`id` / `baseUrl` / `account`）。shared 层不引 behaviors（client 半区不能把宿主模块拉进浏览器包），故两侧各立一条声明、由候选用例的类型断言钉住等价。

## Error Handling

### Error Strategy

四类可观察状态，互不合并：

| 状态 | 触发 | 用户可见 | 是否发请求 |
| --- | --- | --- | --- |
| `no-credentials` | 通道凭据不可解析 | 凭据不可解析 | 否 |
| `unauthorized` | 端点返回 401/403 | 未授权 | 是 |
| `error` | 超时、5xx、响应无法解析、通道无端点 | 读取失败 | 是（无端点时否） |
| `disabled` | 实例已损坏（通道消失） | 关联通道已消失 | 否 |

候选层的 `account-credential` 不是读数状态：账号通道根本进不了候选，故实例上不会出现。

### Monitoring

- 失败归一为视图，不抛错、不阻塞其它实例（沿用 `Promise.allSettled`）。
- 日志与错误响应**不含**凭据值、`apiKeyEnv` 名以外的一切配置值。
- 每个实例的 `fetchedAt` 是新鲜度唯一自证字段，不新增 stale 标记。

## Testing Strategy

### 单元测试

- 账号类排除：`deepseek-account` 与 `-account` 后缀名字产 `account: true`；`deepseek-official` 不误判。
- 候选两档：同一通道分别落在「凭据可解析」与「不可解析」时，候选/不可选各出一份且互斥。
- 读数分派：同一 `scheme` 绑定两条通道，产出两次请求、两个端点、两份视图，视图标识各为自身通道。
- 损坏态：通道从 `activeChannels` 移除后实例 `broken: true`，恢复后自动解除。

### 集成测试

- `/state` 单组装点：候选、不可选、实例 broken 三处取自同一份发现快照（注入一次发现，断言三处一致）。
- 写端点：创建实例时 `sourceProviderId` 为空串或 `kind` 非法被拒。
- 刷新：通道端点变化后，下一次刷新读数打到新端点（缓存键含 baseUrl）。

### UI 测试

- 新增弹窗：两个下拉独立，只选其一时确认禁用；不可选条目逐条显示原因。
- 实例卡：标题显示通道 id/名；同一方案的两条通道卡片标题不同。
- 读数态：四种状态各自渲染不同文案，不出现「本面板不支持读数」。

### 迁移验证

- 老配置（`kind === sourceProviderId`，五家之一）原样可读，卡片、阈值、读数行为不变。


