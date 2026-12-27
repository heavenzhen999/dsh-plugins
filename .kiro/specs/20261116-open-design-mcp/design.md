# 设计文档

## 概述

本功能交付一个 DSH 插件 `dsh-open-design-mcp`：把用户粘贴的 Open Design MCP 配置翻译成 DSH MCP 管理器的一条注册项，并在设置卡内提供完整的编辑、自动填充与连接测试面。

**Purpose**：向需要在 DSH 里使用 Open Design 工具的会话用户交付「粘贴一次即注册、改配置不重启 DSH、连没连上看得见」的能力。
**Users**：本仓作者本人（macOS，Open Design 桌面应用已安装并在运行）。
**Impact**：把当前散落在 profile `cordis.patch.yml` 的手工注册搬进插件，注册项随插件生命周期存在，配置与状态集中在设置卡。

### Goals
- 粘贴 `{"servers":{"open-design":{...}}}` 后解析、校验、保存、注册，工具以 `mcp__open-design__*` 出现。
- 改配置后仅重启本插件即生效；停用即注销工具。
- 自动填充当前 Open Design 实例的连接参数（4 类键），失败可回退手工粘贴。
- 真实建连测试：给出工具数量、工具名与所用端点，或可读的失败类别。
- 状态在设置卡折叠态与展开态一致呈现，覆盖空态、已配置、连接中、成功、失败。

### Non-Goals
- 不做多 MCP 服务器管理，不抽象「MCP 市场」类能力。
- 不支持 `streamable-http` 传输。
- 不实现「Open Design 未运行时由本插件拉起它」的 bootstrap 开关。
- 不写用户 profile 的 `cordis.patch.yml`，不接管 `configEditor` 之外的配置落盘路径。

## 边界承诺

### 本 Spec 拥有
- 粘贴文本 → MCP 注册条目的解析、校验与错误分类（`servers.open-design` 单一形态）。
- 插件配置的权威来源：粘贴原文与启用开关（存于插件自身 config）。
- 与 MCP 管理器的注册/注销生命周期（唯一持有 disposer）。
- 自动填充的推断逻辑与其可信度声明（哪些键可推断、哪些不可）。
- 状态聚合规则：把管理器视图折叠成五态，供两处界面共用。
- 连接测试的语义：一次临时建连，不改动已注册连接。

### 边界之外
- MCP 客户端本身的连接、重连、工具注册（属 `@deepseek-ai/dsh-mcp-client` 与 `mcp-manager`）。
- 用户 profile 补丁文件的读写（属 `configEditor` / Loader）。
- Open Design 应用的启动与健康检查（属其自身 daemon）。
- 凭据管理（本插件配置中不含密钥；env 由用户粘贴内容决定）。

### 允许的依赖
- `@deepseek-ai/dsh-mcp-client`（`probeServer`、`Config` 类型）与 `mcp-manager`（`register`、`list`、`watch` 及状态事件）。
- 本仓 `dsh-plugin-shared`：设置卡壳（`SettingsCardShell`、`registerPluginsSettingsCard`）与 `isTrustedRequest` 围栏。
- Node 内置：`node:fs/promises`（读 `install.json`、`stat` 端点）、`node:crypto`（stamp 复算）、`node:path`。
- 不依赖任何第三方运行时库。

### 重新校验触发条件
- `mcp-manager.register` 的 entry 字段或返回类型变化。
- `probeServer` 的签名或结果类型变化。
- Open Design 的 `install.json` 结构或 stamp 公式变化。
- 设置卡席位 API（`registerPluginsSettingsCard` / ORDER 表）变化。
- 插件从「单服务器」扩为「多服务器」。

## 架构

### 既有架构分析

- 插件按六面布局：Node 侧面（`behaviors/`、`routes/`）与浏览器侧面（`client/`）分离，跨侧类型放 `shared/`。
- 既有 `dsh-figma-mcp` 已建立「设置卡 + `routes/status` + `routes/test` + `behaviors/probe`」的分工范式，本设计沿用。
- 设置卡必须经 shared 席位注册，order 取自 shared 的 ORDER 表，包内不写字面量。
- MCP 注册表由宿主 `mcp-manager` 持有；插件只能通过 `register` 增删，通过 `list`/`watch` 观察。

### 架构模式与边界图

选定模式：**薄适配器 + 单一所有者**。插件只做三件事——把外部配置翻译成管理器条目、持有该条目的生命周期、把管理器状态折叠成界面可用的五态；连接与工具暴露全部委托给 DSH 既有组件。

```mermaid
graph TB
    subgraph Browser
        Card[设置卡 折叠态与展开态]
    end
    subgraph PluginNode
        Routes[路由 status test detect]
        Reg[注册器 registration]
        Detect[自动探测 autodetect]
        Parser[粘贴解析器 paste]
        Feed[状态聚合 status]
    end
    subgraph DSH
        Manager[mcp-manager]
        Client[mcp-client]
        Editor[configEditor]
    end
    subgraph External
        OD[Open Design daemon]
        Install[install.json]
    end
    Card --> Routes
    Routes --> Parser
    Routes --> Detect
    Routes --> Feed
    Detect --> Install
    Reg --> Parser
    Reg --> Manager
    Manager --> Client
    Client --> OD
    Feed --> Manager
    Card --> Editor
```

**架构集成**：
- 依赖方向：`shared/`（类型与纯函数）← `behaviors/`（IO 与生命周期）← `routes/`（请求边界）；`client/` 只依赖 `shared/` 的类型与自身组件。
- 保留的既有模式：路由只做围栏、方法校验、体积限制与超时；失败以 `200 + ok:false` 回包，仅围栏类返回 4xx。
- 新组件的理由：`autodetect` 与 `paste` 各自是独立可测的纯推理单元；`registration` 与 `status` 分离，是因为前者是写路径、后者是读路径，混在一处会让状态聚合依赖注册器的内部字段。
- Steering 符合度：Node/浏览器两侧不互导；共享目录无 IO；无默认导出；无 `any`。

### 技术栈

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 前端 / CLI | React（本仓既有版本） | 设置卡折叠/展开、编辑区、结果区 | 经 shared 卡壳 |
| 后端 / 服务 | DSH 插件运行时（Cordis） | `apply` 装配、effect 清理 | 不加新依赖 |
| 数据 / 存储 | 插件自身 config（profile patch） | 粘贴原文与启用开关 | 落盘归 `configEditor` |
| 消息 / 事件 | 无（状态用 `list()` 同步快照拉取） | 状态读取 | 不做推送通道 |
| 基础设施 / 运行时 | Node `fs` / `crypto` | 读安装信息、复算端点 | macOS 路径假设 |

## 文件结构计划

### 目录结构

```
packages/dsh-open-design-mcp/
├── package.json                    # 包清单与 dsh.bundle 声明
├── README.md                       # 用法、配置片段说明、限制
├── cordis.patch.yml                # 插件自身行（无 MCP 条目，MCP 由代码注册）
├── tsconfig.json / tsconfig.build.json / tsdown.config.ts / vitest.config.ts
├── （已知限制在仓根 docs/limits/open-design-mcp.md，不在包内）
├── src/
│   ├── index.ts                    # apply：解析配置 → 注册 → effect 清理
│   ├── version.ts                  # 硬编码版本
│   ├── behaviors/                  # 六个：config / autodetect / registration / status / probe / assembly
│   │   ├── config.ts               # Config schema：enabled + rawConfig
│   │   ├── autodetect.ts           # 读 install.json、复算 stamp、stat 端点
│   │   ├── registration.ts         # 持有 disposer；注册与注销；错误转消息
│   │   ├── status.ts               # 聚合 manager 视图为五态
│   │   └── probe.ts                # 包住官方 probeServer，做超时与结果归一
│   ├── routes/                     # 三个动作（status / test / detect）+ makeRoutes + shared/route-face（围栏）
│   │   ├── index.ts                # 组装三条路由（makeRoutes）
│   │   ├── status.ts               # GET /api/dsh-open-design-mcp/status
│   │   ├── test.ts                 # POST /api/dsh-open-design-mcp/test
│   │   └── detect.ts               # POST /api/dsh-open-design-mcp/detect
│   ├── shared/                     # server（两侧类型与五态）/ paste（解析纯函数）/ routes（路由常量与注入面）
│   │   ├── server.ts               # ParsedServer、状态五态、常量
│   │   └── paste.ts                # parsePastedConfig 纯函数与错误联合
│   └── client/
│       ├── index.ts                # client 入口：注册卡与文案
│       ├── i18n/index.ts           # zh/en 字典
│       └── settings/               # register / card-api / card-model / parse-preview / probe-result / settings-card(.tsx|.module.css)
│           ├── register.ts         # 取 shared ORDER 值并注册卡
│           ├── open-design-mcp-settings-card.tsx
│           └── open-design-mcp-settings-card.module.css
├── tests/                          # 镜像 src 结构
└── design/ → 仓根 design/open-design-mcp/  # 设计台五屏
```

### 修改的文件
- `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` — ORDER 表加 `open-design-mcp` 一行。
- `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts` — 两处钉值同步。
- 根 `README.md` — 插件清单表加一行。

设计稿已落在仓根 `design/open-design-mcp/`：`tokens.css`、`components.css`、`card-collapsed.html`（折叠态）、`card-expanded.html`（展开态）、`card-states.html`（折叠态五态）、`card-testing.html`（展开态结果三态：进行中/成功/失败）、`card-mobile.html`（手机）。`<title>` 统一为 `open-design-mcp - <屏名>`。

## 系统流程

### 保存与注册

```mermaid
sequenceDiagram
    participant U as 用户
    participant C as 设置卡
    participant E as configEditor
    participant P as 插件 apply
    participant M as mcp-manager
    U->>C: 提交粘贴文本
    C->>E: 写 enabled 与 rawConfig
    E-->>P: loader volatile update
    P->>P: 注销旧注册 重新解析
    alt 解析失败
        P->>M: 不注册
    else 解析成功
        P->>M: register open-design
        M-->>P: disposer
        M->>M: 挂载 mcp-client 并暴露工具
    end
```

关键决策：保存永远先于注册；volatile 写入不重挂插件，注册重放由 `loader/volatile-update` 驱动；解析失败不阻塞插件启动，只把失败作为状态呈现（1.2、3.4）。

### 连接测试

```mermaid
sequenceDiagram
    participant C as 设置卡
    participant R as routes test
    participant B as behaviors probe
    participant O as Open Design
    C->>R: POST test
    R->>R: 围栏 方法 体积 校验
    R->>B: probe server 与超时
    B->>O: 临时建连 握手 列工具
    O-->>B: 工具列表 或 失败
    B-->>R: 归一结果
    R-->>C: 200 与 ok 字段
```

关键决策：测试使用已保存配置的解析结果，不用编辑区草稿——「测的就是下次生效的那份」（4.1、4.2）。

### 注册状态

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> connecting: 保存并注册
    connecting --> connected: 工具出现
    connecting --> failed: 原因可读
    connected --> failed: 断连且放弃重连
    connected --> connecting: 配置变更
    failed --> connecting: 再次保存或测试通过后重注册
    connected --> idle: 停用或清除
```

关键决策：刚注册后的 `connecting` 不区分「尚未挂载」与「首次连接中」，界面统一显示「连接中」，并以测试按钮作为确定性判据（5.1、5.3）。

## 需求可追溯性

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | 解析并显示结果 | PasteParser, SettingsCard | `parsePastedConfig`、`CardModel.draft` | 保存与注册 |
| 1.2 | 非法结构拒存并指出字段 | PasteParser / Card | `ParseFailure` | 保存与注册 |
| 1.3 | 多条目只取 open-design | PasteParser | `ignored` 字段 | 保存与注册 |
| 1.4 | 配置跨重启保留 | ConfigSchema / configEditor | `rawConfig` | 保存与注册 |
| 2.1 | 自动回填四类键 | AutoDetect | `detectServer` | 自动填充 |
| 2.2 | 端点须实存且为 socket | AutoDetect | `endpoint-not-socket` | 自动填充 |
| 2.3 | 两处候选位置都探 | AutoDetect | `candidatePaths` | 自动填充 |
| 2.4 | 安装信息缺失可回退 | AutoDetect | `no-install` / `unreadable-install` | 自动填充 |
| 2.5 | 写入前须确认 | Card | 草稿态不提交 | 自动填充 |
| 3.1 | 保存后工具出现 | Registration / Manager | `register` | 保存与注册 |
| 3.2 | 改配置不重启 DSH | Registration / ConfigSchema | `loader/volatile-update` 重放 | 保存与注册 |
| 3.3 | 停用即注销 | Registration | `dispose` | 保存与注册 |
| 3.4 | 注册失败报原因且留配置 | Registration | `mountServer` 失败分支 | 保存与注册 |
| 3.5 | 重启后自动重放 | PluginEntry | `apply` 阶段注册 | 保存与注册 |
| 4.1 | 实际建连并列出工具 | Probe | `probeServer` 包装 | 连接测试 |
| 4.2 | 失败只报原因不改状态 | Probe / routes test | `ProbeOutcome` | 连接测试 |
| 4.3 | 进行中态与有限等待 | Probe / Card | `timeoutMs` | 连接测试 |
| 4.4 | 显示所用端点 | Probe | `endpoint` 字段 | 连接测试 |
| 5.1 | 折叠态显示注册与可用性 | StatusFeed, SettingsCard | `StatusView`、`StatusView.command` | 注册状态 |
| 5.2 | 空态引导展开配置区 | Card | 五态之一 `idle` | 注册状态 |
| 5.3 | 失败态可从入口触发测试 | Card / routes test | `POST test` | 连接测试 |
| 5.4 | 两态状态一致、可收起 | Card | 单一 `StatusView` 数据源 | 注册状态 |
| 6.1 | 设计台两态稿 | 设计稿 | `card-collapsed.html`、`card-expanded.html`、`card-mobile.html` | — |
| 6.2 | 稿覆盖注册六形态与测试三态 | 设计稿 | `card-states.html`（空态/已配置未启用/配置无法解析/连接中/已连接/连接失败）+ `card-testing.html`（测试进行中/成功/失败） | — |
| 6.3 | 稿为实现真源 | 设计稿 / Card | 稿 ≠ 实现时先改稿 | — |

## 组件与接口

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| PasteParser | shared | 粘贴文本 → 注册条目或可读错误 | 1.1, 1.2, 1.3 | ServerShape（P0） | Service |
| ServerShape | shared | 两侧共用的类型与状态五态 | 全部 | 无 | State |
| PluginEntry | Node 装配 | `apply` 解析并注册，卸载时注销 | 1.4, 3.2, 3.5 | Registration（P0）、ConfigSchema（P0） | State |
| ConfigSchema | Node | 插件配置：启用开关 + 粘贴原文 | 1.4 | 无 | State |
| AutoDetect | Node | 从安装信息复算当前连接参数 | 2.1–2.4 | 文件系统（P0）、ServerShape（P0） | Service |
| Registration | Node | 持有 disposer，注册 / 注销 / 失败转消息 | 3.1, 3.3, 3.4 | mcp-manager（P0） | Service |
| StatusFeed | Node | 管理器的视图折叠为五态 | 5.1, 5.4 | mcp-manager `list`（P0） | State |
| Probe | Node | 一次临时建连与结果归一 | 4.1–4.4 | `probeServer`（P0） | Service |
| Routes | Node 端面 | 围栏、方法、体积、超时 | 4.1, 4.3, 5.3 | 三组件（P0） | API |
| SettingsCard | 浏览器 | 折叠态入口与展开态配置区 | 5.1–5.4, 2.5 | shared 卡壳（P0） | State |
| SeatRegistration | 浏览器 | 取 ORDER 值注册卡 | 5.1 | shared 席位（P0） | Service |
| I18nDictionary | 浏览器 | 中英文案字典，卡与入口统一取词 | 5.1 | 无 | State |

### 共用面

#### PasteParser

| 字段 | 细节 |
|-------|--------|
| Intent | 把粘贴文本变成注册条目，或给出可操作的四类错误 |
| Requirements | 1.1, 1.2, 1.3 |

**职责与约束**
- 两个纯函数：`parsePastedConfig(text)` 与 `formatPastedConfig(server)`（后者把条目写回可再解析的文本）；不读文件、不 spawn。
- 只识别 `servers.open-design`；`type` 必须为 `stdio`（或缺省），`command` 必须为非空字符串，`args` 必须为字符串数组，`env` 必须为字符串到字符串的映射，`cwd` 可缺省。
- 不变量：成功结果中的 `name` 恒为 `open-design`；`ignored` 列出 `servers` 下被忽略的其它键；往返恒等 `parse(format(s)) ≡ s`。
- 解析时同时派生 `scriptPath`（`args[0]`）与 `dataDir`（`env.OD_DATA_DIR`），供界面预览区使用。

**依赖**
- 入向：ServerShape — 复用类型（P0）。
- 出向：无。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
type ParseFailure =
  | { kind: 'invalid-json'; detail: string }
  | { kind: 'missing-servers'; detail: string }
  | { kind: 'missing-entry'; expected: 'open-design' }
  | { kind: 'invalid-field'; field: string; expected: string; actual: string }

type ParseResult =
  | { ok: true; server: ParsedServer; ignored: string[] }
  | { ok: false; failure: ParseFailure }

function parsePastedConfig(text: string): ParseResult
```
- 前置条件：`text` 为任意用户输入。
- 后置条件：返回判别联合；`invalid-field` 的 `field` 使用点路径（如 `servers.open-design.args`）。
- 不变量：不抛异常。

**实现说明**
- 集成：路由与 `apply` 共用同一函数，保证「界面看到的错误」与「注册时的判定」一致。
- 校验：先 `JSON.parse` 再逐字段判定，错误按发生顺序取第一个。
- 风险：`env` 可能含用户机器上的敏感变量名，仅本地展示，不回传给模型。

#### ServerShape

**职责与约束**
- 定义 `ParsedServer`、`RegistrationState`、`ProbeOutcome`、`DetectOutcome`、`StatusView` 与常量 `SERVER_NAME = 'open-design'`。
- 不变量：数据结构是五态（`idle` / `unparsed` / `connecting` / `connected` / `failed`），界面呈现为六形态（`idle` 按 `hasConfig` 分「从未配置」与「已配置但停用」两支）。

**契约**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
type ParsedServer = {
  name: 'open-design'
  command: string
  args: string[]
  env: Record<string, string>
  cwd?: string
  scriptPath?: string
  dataDir?: string
}

type RegistrationState =
  | { kind: 'idle' }
  | { kind: 'unparsed'; failure: ParseFailure }
  | { kind: 'connecting' }
  | { kind: 'connected'; toolCount: number }
  | { kind: 'failed'; reason: string }

type StatusView = {
  enabled: boolean
  hasConfig: boolean
  state: RegistrationState
  command?: string
}
```

### Node 侧面

#### ConfigSchema

| 字段 | 细节 |
|-------|--------|
| Intent | 插件配置的权威定义 |
| Requirements | 1.4 |

**职责与约束**
- 字段仅两个：`enabled: boolean`（默认 `false`）与 `rawConfig: string`（默认 `''`）。
- 不变量：不保存解析结果——解析随时可重放，避免两份真相。

**契约**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
type Config = {
  enabled: boolean
  rawConfig: string
}
```

**实现说明**
- 集成：写入由客户端卡的 commit 通道完成，落盘归 `configEditor`；本插件不直接读写 patch 文件。
- 校验：schema 层只校验类型；语义校验在 PasteParser。
- 风险：两个字段都是 `.volatile()`，写入只派发 `loader/volatile-update`、`apply` 不会重跑；因此生效依赖 PluginEntry 订阅该事件并按新值重放注册（先例见 `dsh-figma-mcp/src/index.ts`）。

#### PluginEntry

| 字段 | 细节 |
|-------|--------|
| Intent | 装配：解析配置并注册，卸载时注销 |
| Requirements | 1.4, 3.2, 3.5 |

**职责与约束**
- `apply` 中按顺序：读配置 → 未启用则跳过 → 解析 → 成功则 `mountServer`；并订阅 `loader/volatile-update`，收到后先 `dispose` 旧注册、再用新值重放一次。
- 用 `ctx.effect` 注册清理：dispose 时调用 disposer。
- 不变量：插件存在期间最多持有一个 disposer。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface
```typescript
interface ResolvedConfigView {
  enabled: boolean
  parsed: ParseResult | null
}

function getResolved(): ResolvedConfigView
```
- 前置条件：插件已激活。
- 后置条件：返回当前生效的启用开关与解析结果；未启用时 `parsed` 仍可非空。

**实现说明**
- 集成：注册失败不阻止插件启动，错误转为状态供界面读取；路由经此服务面取配置，不自行读配置。
- 校验：`enabled` 为真但 `rawConfig` 为空 → 状态 `idle`（而非 `failed`）。
- 风险：同名冲突（profile 已有 `open-design`）会抛错，需原样透传。

#### AutoDetect

| 字段 | 细节 |
|-------|--------|
| Intent | 从 Open Design 安装信息复算当前可用连接参数 |
| Requirements | 2.1–2.4 |

**职责与约束**
- 输入：`$TMPDIR` 前缀、`/tmp` 回退、用户主目录；`stat` 以依赖注入方式传入以便测试。
- 读 `launcher/channels/*/namespaces/*/install.json` 取 `channel`、`namespace`、`launchPath`。
- 端点 = `临时目录/od-sidecar-<uid>/<sha256(uid + 换行 + 五元 stamp 逐行 key=value) 前 32 位>.sock`，`stamp` 固定为 `channel`、`namespace`、`source=packaged`、`mode=runtime`、`app=daemon`。
- 不变量：只有 `stat` 判定为 socket 的候选才进入结果。

**依赖**
- 入向：文件系统（P0）、ServerShape（P0）。
- 外部：Open Design 安装目录结构（P1，可能随版本变化）。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
type DetectFailure =
  | { kind: 'no-install'; detail: string }
  | { kind: 'unreadable-install'; detail: string }
  | { kind: 'endpoint-missing'; candidates: string[] }
  | { kind: 'endpoint-not-socket'; candidates: string[] }

type DetectOutcome =
  | { ok: true; server: ParsedServer; endpoint: string; notes: string[] }
  | { ok: false; failure: DetectFailure }

function detectServer(input: {
  homeDir: string
  tmpDirs: string[]
  readJson: (path: string) => Promise<unknown>
  statKind: (path: string) => Promise<'socket' | 'file' | 'missing'>
}): Promise<DetectOutcome>
```
- 前置条件：`tmpDirs` 至少含一个候选前缀。
- 后置条件：失败时 `candidates` 列出已尝试的绝对路径，供用户自查。
- 不变量：不修改文件系统。

**实现说明**
- 集成：结果只填入编辑区草稿，不自动提交（2.5）。
- 校验：`install.json` 缺字段或 JSON 非法 → `unreadable-install`。

#### Registration

| 字段 | 细节 |
|-------|--------|
| Intent | 唯一持有 disposer，负责注册与注销 |
| Requirements | 3.1, 3.3, 3.4 |

**职责与约束**
- `mountServer` 注册前先注销自己的旧 disposer，避免同名冲突。
- 把 manager 的抛错原文包装成 `{ ok: false; message }`。
- 不变量：dispose 幂等；注销后不再持有引用。

**依赖**
- 入向：`mcp-manager`（P0）、ServerShape（取 `ParsedServer` 类型面，P0）。
- 出向：无。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
type MountResult =
  | { ok: true; dispose: () => void }
  | { ok: false; message: string }

function mountServer(ctx: Context, server: ParsedServer): MountResult
```
- 前置条件：`ctx.get('mcpManager')` 可用。
- 后置条件：成功即管理器内出现该 name；失败时管理器状态不变。
- 不变量：同一 `name` 在插件生命周期内只保留一个活动注册。

**实现说明**
- 集成：管理器不可用时返回 `{ ok:false, message }`，由状态呈现为 `failed`。
- 校验：entry 只传 `transport`、`command`、`args`、`env`、`cwd`。
- 风险：`failOnStartupError` 固定 false，启动失败的判定交给 StatusFeed。

#### StatusFeed

| 字段 | 细节 |
|-------|--------|
| Intent | 把管理器视图折叠成五态 |
| Requirements | 5.1, 5.4 |

**职责与约束**
- 从 `manager.list()` 取 `name === 'open-design'` 的条目；`state==='connected'` 时读 `toolCount`。
- 按 `list()` 的同步快照计算，供状态路由拉取；不订阅 `watch`，本设计不做推送通道。
- 读取入口由装配注入，契约如下（同时是 2.3 折叠规则的入参）：

```typescript
function readStatus(readers: StatusReaders): StatusView

type ManagedServerView = {
  name: string
  state: string
  toolCount?: number
  reason?: string
}

type StatusReaders = {
  getResolved(): ResolvedConfigView
  getViews(): ManagedServerView[]
  getMountError(): string | null
}
```

- `ManagedServerView` 由 `mcpManager.list()` 的 `status` 扁平化而来；三个方法与折叠次序的对应：`getMountError()` 非空优先判 `failed`；`getResolved()` 给出启用开关与解析结果；`getViews()` 给出管理器侧的 `state` / `toolCount` / `reason?`。
- 不变量：折叠规则唯一，且次序固定——挂载错误非空 → `failed`（`reason` 用该错误，**优先于「无条目」**）；无配置或原文为空 → `idle`（`hasConfig=false`）；已配置但停用 → `idle`（`hasConfig=true`）；解析失败 → `unparsed`；无条目或 `connecting` → `connecting`；`connected` → `connected`；其余 → `failed`。
- `command` 取值：解析成功时取 `parsed.server.command`；未启用或未解析时为缺省（`undefined`），由界面显示「未配置」。
- 需求的五态里「连接中」指折叠态徽标（管理器视图），「测试进行中」指展开态结果区（一次探测在跑）；两者不是同一状态，界面文案要分开。测试失败不改已注册连接，因此折叠态仍显示「已连接」，结果区显示失败。

**契约**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

**实现说明**
- 集成：状态由路由读取，客户端每次展开/提交后回拉一次；无事件订阅面。
- 校验：`failed` 的 `reason` 取上游 `lastError` 的可读文本；取不到时用 state 兜底文案（枚举值只用于分支判别，不直接上界面）。
- 风险：刚注册后 `connecting` 无法区分未挂载与首连，界面不显示成功。

#### Probe

| 字段 | 细节 |
|-------|--------|
| Intent | 一次临时建连，返回工具清单或失败类别 |
| Requirements | 4.1–4.4 |

**职责与约束**
- 包装官方 `probeServer`，统一超时（默认 15000 ms）。
- 失败按上游 `McpProbeFailure.stage` 映射（上游只有 `connect` 与 `list` 两个值）；超时由包装层判定（`durationMs >= timeoutMs` 或 `AbortSignal` 触发），用 `timedOut` 单独标记，不进入 `stage`。只带 `message` 摘要（上游不提供子进程 stderr）。
- 不变量：探测不触碰已注册连接；无论成败，临时进程必须被清理。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
type ProbeOutcome =
  | { ok: true; toolCount: number; toolNames: string[]; endpoint: string; durationMs: number }
  | { ok: false; stage: 'connect' | 'list'; timedOut: boolean; message: string }

function runProbe(ctx: Context, server: ParsedServer, timeoutMs: number): Promise<ProbeOutcome>
```
- 前置条件：`server` 已通过解析校验；`ctx` 由装配注入（上游 `probeServer(ctx, config, options)` 需要它解析模板与凭据）。
- 后置条件：`ok` 为真时 `toolNames` 与 `toolCount` 一致。
- 不变量：总耗时不超过 `timeoutMs` 加上进程清理的固定上限。

**实现说明**
- 集成：由 `POST /test` 触发；失败不改注册状态（4.2）。
- 校验：`endpoint` 取 `server.env` 中的侧车端点，缺省时显示命令路径。
- 风险：Open Design 未运行时 `spawn` 类失败会先于握手出现，文案需指向「先启动 Open Design」。

### 路由端面

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| GET | `/api/dsh-open-design-mcp/status` | 无 | `StatusView` | 403 非信任来源 |
| POST | `/api/dsh-open-design-mcp/test` | 空 body | `ProbeOutcome` | 403 / 405 方法不符 / 413 body 超限 |
| POST | `/api/dsh-open-design-mcp/detect` | 空 body | `DetectOutcome` | 403 / 405 / 413 |

围栏统一用 shared `isTrustedRequest`；探测与探测失败一律 200，只有围栏类返回 4xx。

### 浏览器侧面

#### SettingsCard

| 字段 | 细节 |
|-------|--------|
| Intent | 折叠态入口与展开态配置区 |
| Requirements | 2.5, 5.1–5.4 |

**职责与约束**
- 数据源唯一：`status`（服务端给） + `draft`（本地编辑草稿）。
- 折叠态：状态徽标、一行摘要（命令或「未配置」）、展开按钮、失败时直连测试按钮。
- 展开态：粘贴框（等宽、自适应高度、可滚动）、自动填充按钮、保存按钮、测试按钮、结果区（工具数 / 工具名 / 端点 / 失败原因）。
- 解析预览区：解析成功时以键值表展示命令、参数全量、环境变量键名（只列键名，不显示值）、脚本、数据目录、端点与被忽略的条目（`ignored`，无则显示「无」）共七项（与设计稿展开态的键值块一致），失败时就地展示字段级错误；预览由 `draft` 就地重算（不写 `CardModel.parsed`），不落盘。
- 不变量：`draft` 与 `status` 分离——自动填充只改 `draft`，保存才写回。

**契约**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
type CardModel = {
  status: StatusView
  draft: string
  parsed: ParseResult | null
  busy: 'idle' | 'detecting' | 'testing' | 'saving'
  detect: DetectOutcome | null
  probe: ProbeOutcome | null
}
```

**实现说明**
- 集成：经 shared 卡壳挂到「设置 → 插件」列表；状态文案落 `role="status"` 区域。
- 校验：保存前客户端先跑一次解析，字段级错误就地显示，不发请求。
- 风险：设置页列宽与卡体高度未实测，展开后长文本与结果区的溢出需在实现时核对。

#### SeatRegistration

**职责与约束**
- 从 shared `PLUGINS_SETTINGS_CARD_ORDER` 取本包键值注册卡，包内不写 order 字面量。
- 不变量：本包新增一行后，shared 的钉值 spec 同步更新。

**契约**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

## 数据模型

### 领域模型

- **粘贴配置**（值对象）：用户提交的原文，唯一真相来源，持久化在插件 config。
- **注册条目**（值对象）：由粘贴配置派生，不落盘；同一原文永远派生出同一条目。
- **注册状态**（状态机）：`idle` → `connecting` → `connected` / `failed`，由管理器视图折叠而来。
- 不变量：同一时刻最多一个活动注册条目；派生结果不缓存。

### 逻辑数据模型

| 实体 | 属性 | 标识 | 约束 |
|-------|--------|-------|-------|
| PluginConfig | `enabled`, `rawConfig` | 插件行 id | `rawConfig` 可为空串 |
| ParsedServer | `name`, `command`, `args`, `env`, `cwd?` | `name` 恒为 `open-design` | `command` 非空 |
| ProbeOutcome | `ok`, `toolCount`/`stage`+`timedOut`, `message`, `endpoint`, `durationMs` | 一次调用 | `ok` 为真时 `toolNames` 与 `toolCount` 一致 |

### 数据契约与集成

- 路由响应用 JSON；`ok` 判别联合直接序列化，失败分支不带堆栈。
- 粘贴原文不经模型上下文传递，只在本地界面与服务端之间流转。

## 错误处理

### 错误策略

- **用户错误**：字段级错误就地显示，指出具体字段与期望类型，不弹窗。
- **系统错误**：管理器不可用、注册冲突、探测超时，以状态呈现 + 文案指向下一步动作。
- **不掩盖**：解析失败不阻塞插件启动；注册失败保留配置，让用户修好再保存。

### 错误分类与响应

| 类别 | 触发 | 响应 |
|-------|--------|--------|
| `invalid-json` | 粘贴内容非 JSON | 显示解析器原始消息与首个出错位置 |
| `missing-servers` / `missing-entry` | 结构缺 `servers` 或 `open-design` | 指出期望的顶层结构并给出可粘贴示例 |
| `invalid-field` | 字段类型不符 | 指出点路径、期望类型、实际类型 |
| 注册冲突 | 管理器已有同名条目 | 原样显示管理器错误文（`already configured or registered`） |
| `connect` / `list` + `timedOut` | 探测失败 | 显示阶段（连接 / 读取工具）与 `message` 摘要；超时单独提示；并提示先启动 Open Design |
| `no-install` / `unreadable-install` | 自动填充读不到安装信息 | 提示改为手工粘贴，并保留编辑区内容 |

### 监控

- 注册与探测的结果写一条插件日志（不含 env 值）；状态变化不重复刷屏。

## 测试策略

### 单元测试
- `parsePastedConfig`：合法输入得到条目；四类失败各一例；多条目时 `ignored` 正确；`type` 非 stdio 被拒。
- `detectServer`：注入 `readJson`/`statKind`，覆盖命中、非 socket、缺目录三种；断言候选路径按 `$TMPDIR` 优先。
- stamp 复算：以实测到的三个 sock 名作固定向量，验证 `app` 分别为 daemon/desktop/web 时的摘要。
- `readStatus` 折叠：管理器视图的每种 `state` 映射到对应五态。
- `runProbe`：握手成功、超时、进程退出非零三条路径。

### 集成测试
- 三条路由的围栏：非信任 Origin → 403；`GET /test` → 405；超长 body → 413。
- 探测失败仍返回 200 且 `ok:false`（4.2）。
- 注册失败（stub manager 抛错）→ 状态 `failed` 且配置仍在（3.4）。
- `apply` 在 `enabled=false` 时不调用注册（5.2 的空态来源）。

### UI 测试
- 折叠态五态文案渲染；展开态结果区三态（成功/失败/进行中）。
- 自动填充只改 `draft`、不触发保存（2.5）。
- 保存前客户端校验拦截非法 JSON，不发请求。

### 性能与负载
- 900 字符粘贴的解析与校验 < 5 ms。
- 探测超时上限 15 s，且超时后临时进程在 1 s 内被清理。

## 安全考量

- 路由全部经 `isTrustedRequest`，只接受同源/回环请求。
- 粘贴内容中的 `env` 可能是用户机器上的任意变量名与值：仅在本地界面与服务端使用，不写入日志、不回传模型上下文。
- 解析阶段不执行粘贴内容中的任何命令；只有保存后的注册与显式测试会 `spawn` 用户提交的 `command`。
