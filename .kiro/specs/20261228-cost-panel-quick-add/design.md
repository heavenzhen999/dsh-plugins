# 设计文档：20261228-cost-panel-quick-add

## Overview

在成本面板的设置卡实例区新增「快速添加」入口：点击后在弹窗里列出由 host 精确匹配出的可添加通道与读数方案，用户确认后一次创建所选实例。匹配只在确定时命中：官方通道按官方通道身份（Provider Id）直接匹配，不读取通道地址；自定义通道仅在地址精确命中已登记的官方端点时匹配。中转/自建网关、空地址或歧义地址的自定义通道不参与，留给既有手动添加入口。

**Purpose**：减少常见场景下重复手选「通道 + 读数方案」的配置成本，同时避免自动选择读不出数的方案。

**Users**：在 DSH 设置中维护多个成本面板实例的插件使用者。

**Impact**：新增 `/state` 的可选建议字段与客户端状态搬运；设置卡实例区新增入口与弹窗；手动添加弹窗、实例存储与计费端点规则保持不动。

### Goals

- 官方通道与直连官方端点的自定义通道可一键识别、多选并创建实例，创建的实例与手动创建同库同形。
- 不改变手动添加入口、已有实例、凭据发现、存储领域与余额计费端点语义。
- 匹配规则只在 host 一处计算，client 只消费建议列表；旧 host 缺字段时客户端可降级。
- 新界面按 UI 设计门产出 `ui-design.md` 与 SC-1 / SC-2 稿面。

### Non-Goals

- 不识别中转/自建网关、不提供中转额度读取；不做通用端点协议探测或按名字归族。
- 不在手动弹窗内预填或推断读数方案；不改动手动弹窗组件。
- 不新增批量创建接口或事务批量语义；不迁移、重建或改写已有实例。
- 不改动发现/凭据/存储/调度/余额适配器/会话用量工具；不重写旧 spec 产物。

## Boundary Commitments

### This Spec Owns

- host 侧快速添加匹配纯模块：官方通道 id → 读数方案白名单、自定义通道官方端点规则表、`baseUrl` 规范化与精确匹配、候选资格计算。
- `/state` 响应新增可选 `quickAddSuggestions` 字段的协议形状与 host 组装（复用同一份发现快照、候选与当前实例列表）。
- 客户端 `api` / `store` 对建议字段的归一与搬运。
- 设置卡实例区「快速添加」入口、快速添加弹窗组件、多选与创建中/失败状态；顺序调用现有创建接口并刷新列表。
- 相关中英文案、单测/集成测试、README / limits 文档与 UI 设计门产物（`ui-design.md`、SC-1 / SC-2 稿面）。

### Out of Boundary

- 既有手动添加弹窗（`AddProviderDialog`）的字段、文案、校验与「不预填/不推断」语义。
- 实例存储领域、配置 schema、实例 id/名称生成规则、默认阈值计算与凭据解析。
- 余额读取适配器、`billingBaseOf` 计费端点规则、提供发现与 provider 目录探针。
- 任意通道 × 方案的兼容性校验；中转/自建网关的探测与额度读取。
- 新增批量创建接口、自动无确认创建、已有实例迁移；新第三方依赖。
- 旧规格产物（`20261123` / `20261124` / `20261216` 等）的改写。

### Allowed Dependencies

- host：`harness-providers.ts` 的 `DiscoveredChannel`（`id` / `baseUrl` / `account`）、`state.ts` 的 `buildCandidates` 与发现快照、`shared/protocol.ts` 与 `shared/constants.ts`（`PANEL_PROVIDERS`、`PROVIDER_LABELS`、`CHANNEL_LABELS`）、`instance-collection.ts` 的 `POST /instances`、`config.configProviders` 读面。
- client：React 18、宿主 `Modal` / `Button` / `Checkbox`、现有 `api` / `store` / `i18n`、CSS Modules 与 `--dcp-*` / 宿主 token。
- 测试：现有 Vitest / Testing Library、`tests/stubs/ui-primitives.ts`、`tokens.spec.ts` / `settings.spec.tsx` 的既有约束。
- UI：Open Design MCP（项目 `dsh-plugins`）作为 SC-1 / SC-2 稿面的唯一写入通道；设计标准 `docs/standards/09-设计稿.md`、`docs/standards/08-配置页.md`。

### Revalidation Triggers

- 任一读数方案的官方端点主机/路径变化，或 DSH 官方通道 id / 展示名变化。
- `DiscoveredChannel`、`providerCandidates` 候选过滤或 `/state` 响应字段形状变化。
- `POST /instances` 请求体、默认名称/阈值或实例 `sourceProviderId`/`kind` 不可变契约变化。
- 设置卡实例区 DOM 顺序、`settings-card.module.css` 类名白名单或宿主 `Checkbox` 组件契约变化。
- `ui-design.md` 的 SC-1 / SC-2 节点标识或 Open Design 屏稿变化。
- 若需求新增中转识别或批量原子创建，需重新评估本设计的「顺序创建、不新增批量接口」边界。

## Architecture

### Existing Architecture Analysis

- host 以发现探针 `createHarnessProviderProbe` 产出 `activeChannels`（`id` / `baseUrl` / `account`）；`/state` 路由用同一快照与逐通道凭据状态调用 `buildCandidates`，分别得到 `providerCandidates` 与 `providerUnavailable`，并下发 `activeChannels` 与当前实例列表。
- 实例写面只有单条 `POST /instances`（host 生成 id、缺省名、默认阈值并整表持久化）；client 的 `settings-card.tsx` 现有 `createInstance` 调该接口后 `reload()` 再关窗，错误被忽略；手动弹窗 `AddProviderDialog` 两级下拉，明确不推断读数方案。
- client `store` 只搬运 `/state` 的部分字段（目前 `activeChannels` 丢弃）；`api.ts` 是解码归一唯一入口；`i18n/index.ts` 集中 `KEY` 与中英文字典。
- 设置卡样式有 `LAYOUT_CLASSES` 白名单与 token 约束；`tests/stubs/ui-primitives.ts` 尚未镜像宿主 `Checkbox`。
- 设计稿 `07-cost-panel.html` 有浅/深配置页画布与运行期界面样张；`00-base.html` 已有「新增 Config Provider」弹窗骨架可继承。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  SettingsCard[SettingsCard] --> QuickAddDialog[QuickAddDialog]
  SettingsCard --> ApiClient[ApiClient]
  ApiClient --> InstanceRoute[POST instances]
  Store[Store] --> StateRoute[State route]
  StateRoute --> BuildCandidates[buildCandidates]
  StateRoute --> QuickAddMatcher[quick-add matcher]
  QuickAddMatcher --> Discovery[activeChannels]
  QuickAddMatcher --> Instances[configProviders]
  StateRoute --> Store
  Store --> SettingsCard
  SettingsCard --> Store
```

**Architecture Integration**：

- 选定模式：沿用既有「host 行为纯模块 + 路由组装 + client store 消费 + 组件展示」分层。快速添加建议属于 `/state` 的派生投影，不是新实体或新服务。
- 领域/功能边界：`quick-add.ts` 只负责「通道 + 实例列表 + 候选 → 建议」的纯计算；路由负责取数与下发；`store` 只搬运；`QuickAddDialog` 只负责展示、多选与状态反馈；`SettingsCard` 负责入口与创建编排。
- 保留的既有模式：host 单次发现快照内完成候选与建议计算（不二次发现）；client 不复制 host 的规则表与候选差集；手动弹窗不推断规则不变；实例创建只走 `POST /instances`。
- 新组件的理由：匹配规则与端点表独立成模块以便单元测试与后续扩表；弹窗独立成组件避免 `settings-card.tsx` 继续膨胀并便于交互状态测试。
- 依赖方向：`shared ← host behaviors（quick-add.ts）← host routes（state.ts）`；`shared ← client behaviors（api.ts / store.ts）← client components（settings-card.tsx / quick-add-dialog.tsx）`；host 与 client 互不导入，client 只消费 HTTP 协议与共享类型。下层不得反向依赖上层。
- Steering 符合度：无新增依赖、无存储/schema 改动、类型严格、依赖方向单向、client 只消费协议字段。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / CLI | React 18 + TypeScript 5.7（既有） | `QuickAddDialog`、`SettingsCard` 接线、CSS Modules | 复用宿主 `Modal` / `Button` / `Checkbox` |
| 后端 / 服务 | Node 24 + TypeScript（既有 host） | `quick-add.ts` 纯匹配、`/state` 组装 | 无外部服务、无新依赖 |
| 数据 / 存储 | 现有 `cost_panel` 存储领域 / 插件配置读面 | 只读当前实例列表用于资格判定；不新增持久化 | 无 schema 变化 |
| 基础设施 / 运行时 | Vitest / Testing Library / 宿主测试替身 | 单元、组件、集成测试 | 需要补 `Checkbox` 替身 |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/
├── src/
│   ├── shared/
│   │   ├── protocol.ts                      # 新增 QuickAddSuggestion 类型与 StateResponse 可选字段
│   │   └── types/domain.ts                  # StateView 携带 quickAddSuggestions
│   ├── host/
│   │   ├── behaviors/quick-add.ts           # 新增：官方白名单、端点表、URL 规范化、候选匹配纯函数
│   │   └── routes/
│   │       ├── state.ts                      # /state 组装 quickAddSuggestions
│   │       └── instance-collection.ts        # 既有：单条 POST /instances（不改动，创建复用）
│   └── client/
│       ├── behaviors/api.ts                 # normalizeStateView 归一建议字段
│       ├── behaviors/store.ts               # 状态快照搬运 quickAddSuggestions
│       ├── i18n/index.ts                    # KEY + 中英文字典
│       └── components/settings/
│           ├── settings-card.tsx            # 快速添加按钮、弹窗开关、顺序创建编排
│           ├── settings-card.module.css     # 入口按钮行布局类（如需要）
│           ├── quick-add-dialog.tsx         # 新增：快速添加弹窗组件
│           ├── quick-add-dialog.module.css  # 新增：弹窗内部布局与状态样式
│           └── add-provider-dialog.tsx       # 既有手动添加弹窗（不改动，边界对照）
└── tests/
    ├── stubs/ui-primitives.ts               # 补宿主 Checkbox 忠实替身
    ├── host/behaviors/quick-add.spec.ts     # 新增：匹配规则/资格单测
    ├── host/routes/state-provider-candidates.spec.ts # /state 建议字段与同快照断言
    ├── client/components/settings/quick-add-dialog.spec.tsx # 新增：弹窗交互/状态
    ├── client/components/settings/settings.spec.tsx  # 入口与既有列表断言调整
    ├── client/behaviors/api.spec.ts         # 建议字段归一与旧 host 兼容
    └── client/behaviors/store.spec.ts       # 建议字段搬运
```

### Modified Files

- `packages/dsh-cost-panel/src/shared/protocol.ts` — 新增 `QuickAddSuggestion`（`providerId` / `label` / `kind`）与 `StateResponse.quickAddSuggestions?: QuickAddSuggestion[]`；保持可选字段兼容。
- `packages/dsh-cost-panel/src/shared/types/domain.ts` — `StateView`（`extends StateResponse`）沿用可选键 `quickAddSuggestions?: QuickAddSuggestion[]`；client 归一后的必填落在 `CostPanelState`（见 `store.ts` 一条）。
- `packages/dsh-cost-panel/src/host/routes/state.ts` — 在同一份发现快照与 `candidates`、当前 `configProviders` 上调用 `buildQuickAddSuggestions`，写入响应。
- `packages/dsh-cost-panel/src/client/behaviors/api.ts` — `normalizeStateView` 对建议字段做数组归一与形状校验（缺失 → `[]`，脏项丢弃）。
- `packages/dsh-cost-panel/src/client/behaviors/store.ts` — `CostPanelState` / `EMPTY_STATE` / `freezeState` / `pollBalances` 搬运建议字段；不新增轮询。
- `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx` — 实例区新增入口按钮与 `QuickAddDialog`；新增 `quickAddOpen` / `quickAddSubmitting` / `quickAddFailure` 状态和顺序创建回调。
- `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css` — 若入口需要按钮行布局，只新增布局类并遵守 `LAYOUT_CLASSES` 白名单与 token 规则。
- `packages/dsh-cost-panel/src/client/i18n/index.ts` — 新增按钮、弹窗、空态、创建中、失败提示的中英文键。
- `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` — 补宿主 `Checkbox` 的忠实替身（仅渲染真机也渲染的属性与 DOM 契约）。
- `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` — 更新实例区 DOM 顺序/空态/入口相关断言；不改手动弹窗既有语义断言的实质。
- `packages/dsh-cost-panel/README.md`、`README.en.md`、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md` — 按实现收口文档（同步 `/state` 字段与快速添加入口说明）。

> 说明：`20261219-config-page-panel-refine` 尚未完成并共享 `settings-card` 文件面；实施前需按该 spec 的剩余任务顺序协调或先合入，避免同文件冲突。

## System Flows

### 快速添加识别与创建流程

```mermaid
sequenceDiagram
  participant User
  participant Card as SettingsCard
  participant Store as Store
  participant Dialog as QuickAddDialog
  participant Api as ApiClient
  participant Host as StateAndInstances

  User->>Card: 点击快速添加
  Card->>Store: reload 最新状态
  Store->>Host: GET state
  Host-->>Store: 最新实例与建议
  Store-->>Card: 新快照
  Card->>Dialog: 打开并传入 suggestions
  Dialog->>User: 展示候选与默认全选
  User->>Dialog: 勾选/取消并确认
  Dialog->>Card: onConfirm selected
  loop 按候选顺序逐个创建
    Card->>Api: POST instances with sourceProviderId and kind
    Api->>Host: 创建单条实例
  end
  Card->>Store: reload
  Store->>Host: GET state
  Host-->>Store: 新实例与更新后的建议
  Card->>Dialog: 本地剔除本轮成功项
  alt 全部成功
    Card->>Dialog: 关闭弹窗
  else 部分或全部失败
    Card->>Dialog: 保留打开并传入失败项
    Dialog->>User: 提示失败项，可重试
  end
```

流程决策：打开弹窗前先 `store.reload()` 获取最新 `/state`；创建成功后除统一 `reload()` 外，还在当前弹窗中本地剔除本轮成功项，确保刷新失败时也不会重复提交。

### 匹配判定流程

```mermaid
flowchart TD
  Start[Candidate channel] --> Exists{Has any instance}
  Exists -->|yes| Skip[Omit]
  Exists -->|no| Official{Official channel id}
  Official -->|yes| Match[Map by official channel id]
  Official -->|no| Url{Configured baseUrl}
  Url -->|absent or invalid| Skip
  Url -->|valid| Exact{Exact official endpoint match}
  Exact -->|none or multiple| Skip
  Exact -->|one| Match
```

流程决策：资格先看「候选表内的通道且没有同 `sourceProviderId` 实例」；官方通道只按官方 id 映射，不读取也不校验地址；自定义通道按精确端点表匹配；任一不确定条件直接省略。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 同时提供快速添加与手动添加入口 | SettingsCard、SC-1 | 实例区入口按钮 | 入口并存 |
| 1.2 | 手动弹窗保持两级且不预填不推断 | 既有手动添加弹窗（add-provider-dialog.tsx，不改）、SettingsCard | 既有手动弹窗 | 手动路径不变 |
| 1.3 | 点击快速添加入口打开弹窗展示候选 | SettingsCard、QuickAddDialog、SC-2 | `quickAddSuggestions` / `QuickAddDialogProps` | 快速添加识别与创建流程 |
| 1.4 | 关闭或取消不创建实例、不产生配置变更 | QuickAddDialog、SettingsCard | `onCancel` | 快速添加识别与创建流程 |
| 2.1 | 候选项须可作新增候选、无实例且可确定匹配 | QuickAddMatcher、StateRoute | `buildQuickAddSuggestions` | 匹配判定流程 |
| 2.2 | 官方通道映射到对应官方方案 | QuickAddMatcher | 官方通道白名单（按官方 id） | 匹配判定流程 |
| 2.3 | 官方通道不读取地址，不因改写改变匹配 | QuickAddMatcher | 官方通道白名单（按官方 id） | 匹配判定流程 |
| 2.4 | 自定义通道精确命中官方端点时匹配 | QuickAddMatcher | 端点规则表 + `normalizeEndpointBase` | 匹配判定流程 |
| 2.5 | 空地址/无匹配/多命中/中转不列入 | QuickAddMatcher | 匹配结果 `null` | 匹配判定流程 |
| 2.6 | Open Design 只按官方 id 匹配 | QuickAddMatcher | `open-design` 特例 | 匹配判定流程 |
| 2.7 | 每次打开前刷新并按当前状态重算 | StateRoute、Store、SettingsCard | 打开时先 `store.reload()` 再展示 | 快速添加识别与创建流程 |
| 3.1 | 弹窗显示通道名与匹配方案 | QuickAddDialog、SC-2 | 候选行 `label` + `PROVIDER_LABELS[kind]` | 快速添加识别与创建流程 |
| 3.2 | 首次显示默认全选 | QuickAddDialog、SC-2 | 本地 `selected` 初始集合 | 快速添加识别与创建流程 |
| 3.3 | 允许取消/重新选中任意项 | QuickAddDialog、SC-2 | `Checkbox` 受控切换 | 快速添加识别与创建流程 |
| 3.4 | 无候选项显示空态并引导手动添加，无提交动作 | QuickAddDialog、SC-2（空） | 空态视图 | 快速添加识别与创建流程 |
| 3.5 | 未选中任何项时不允许提交 | QuickAddDialog | 确认按钮 disabled | 快速添加识别与创建流程 |
| 3.6 | 只创建已选中的候选项 | SettingsCard、QuickAddDialog | `onConfirm(selected)` | 快速添加识别与创建流程 |
| 4.1 | 选中项逐一创建且通道/方案与展示一致 | SettingsCard、ApiClient | `createInstance({sourceProviderId, kind})` | 快速添加识别与创建流程 |
| 4.2 | 全部成功后关闭弹窗、刷新并显示新实例 | SettingsCard、Store、SC-1 | `store.reload()` / QuickAddDialog 关闭 | 快速添加识别与创建流程 |
| 4.3 | 创建期间显示处理中并阻止重复提交 | QuickAddDialog、SettingsCard、SC-2（加载中） | `submitting` 状态 | 快速添加识别与创建流程 |
| 4.4 | 部分失败保留成功项、提示失败项且可重试 | SettingsCard、QuickAddDialog、SC-2（错误） | `QuickAddFailure` / 本地成功剔除 / reload / `suggestions` 更新 | 快速添加识别与创建流程 |
| 4.5 | 全部失败保持列表不变并提示失败 | SettingsCard、Store、SC-2（错误） | 失败结果聚合 | 快速添加识别与创建流程 |
| 4.6 | 新实例与手动创建同默认值同能力 | ApiClient、InstanceRoute（复用） | 既有 `CreateInstancePayload` | 快速添加识别与创建流程 |
| 5.1 | 不迁移/重建/改写/删除已有实例 | StateRoute、SettingsCard | 只读实例列表 | 匹配判定流程 |
| 5.2 | 不改既有实例通道、方案、名称、阈值 | SettingsCard、ApiClient | 仅创建新实例 | 快速添加识别与创建流程 |
| 5.3 | 新实例继续出现在既有展示面并参与读取路由 | Store、既有展示面 | 实例集合共享 `store.instances` | 快速添加识别与创建流程 |
| 5.4 | 已有实例的通道仍可手动新增实例 | 既有手动添加弹窗（add-provider-dialog.tsx，不改）、SC-1 | 手动入口保持 | 手动路径不变 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| QuickAddMatcher | host / behaviors | 判定通道可匹配的方案与候选资格 | 2.1–2.6、5.1 | Discovery、Candidates、Instances | Service |
| StateRoute 扩展 | host / routes | 下发同一快照的快速添加建议 | 2.1、2.7、5.1 | QuickAddMatcher、buildCandidates | API |
| ApiClient / Store | client / behaviors | 归一并搬运建议字段 | 2.7、3.1、5.3 | `/state`、既有 store | State |
| QuickAddDialog | client / components | 展示候选、多选、状态反馈 | 1.3、1.4、3.1–3.6、4.3–4.5 | QuickAddMatcher 建议、宿主控件、i18n | UI |
| SettingsCard 接线 | client / components | 入口、弹窗开关与顺序创建编排 | 1.1–1.4、4.1–4.6、5.1–5.4 | ApiClient、Store、QuickAddDialog | UI |

### Host

#### QuickAddMatcher

| 字段 | 细节 |
| --- | --- |
| Intent | 把当前候选通道和实例列表投影为可确定的快速添加建议 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.1 |

**Responsibilities & Constraints**

- 只读输入，不做 I/O、不抛错；自定义通道 URL 解析失败、重复命中或未知地址返回 `null` 并省略该项。
- 官方通道白名单只按官方 id 匹配：`deepseek-official` / `deepseek-account` → `deepseek`；`opencode-go` → `opencode-go`；`openrouter` → `openrouter`；`command-code` → `command-code`；`open-design` → `open-design`。官方通道不读取也不校验 `baseUrl`，通道地址改写不影响匹配结果。
- 官方端点表只用于自定义通道，且只在 `quick-add.ts` 维护一份：`deepseek` = `https://api.deepseek.com`；`openrouter` = `https://openrouter.ai/api/v1`；`command-code` = `https://api.commandcode.ai/provider/v1`；`opencode-go` = `https://opencode.ai/zen/go/v1`、`https://opencode.ai/inference/go/v1`；`open-design` 不设地址规则（自定义地址永不匹配 Open Design）。
- `normalizeEndpointBase`（仅自定义通道）：仅接受 `https:`、无用户名密码、无 query/hash 的绝对 URL；主机小写、去除默认端口、路径去除尾斜杠；按「协议 + 主机 + 路径」精确比较，不做包含或前缀匹配。
- 候选资格：输入 `candidates`（已按现有候选规则过滤）中无同 `sourceProviderId` 实例的通道；输入顺序保持不变；不包揽凭据过滤（由候选表承担）。

**Dependencies**

- 入向：`DiscoveredChannel`（`id` / `baseUrl` / `account`）— 匹配输入（P0）；`ProviderCandidate` — 候选与展示名（P0）；`ConfigProviderInstance.sourceProviderId` 集 — 已有实例排除（P0）。
- 出向：无（纯函数）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]。

##### Service Interface

```typescript
interface QuickAddSuggestion {
  readonly providerId: ChannelId
  readonly label: string
  readonly kind: ConfigProviderKind
}

interface QuickAddInput {
  readonly candidates: readonly ProviderCandidate[]
  readonly channels: readonly DiscoveredChannel[]
  readonly instances: readonly Pick<ConfigProviderInstance, 'sourceProviderId'>[]
}

function buildQuickAddSuggestions(input: QuickAddInput): QuickAddSuggestion[]
```

- 前置条件：`candidates` 与 `channels` 来自同一份发现快照；`instances` 为当前配置中的实例列表。
- 后置条件：每个返回项都有非空 `providerId`、`label`、合法 `kind`；不修改输入；不包含已存在实例的通道；同一 `providerId` 至多一条。
- 不变量：规则表与规范化是纯数据/纯函数；不依赖网络、时间或随机数。

**Implementation Notes**
- 集成：`state.ts` 在同一份 `active` / `candidates` / `instances` 上调用；可能额外导出内部辅助函数供单测（不改变对外契约）。
- 校验：实现时用固定夹具覆盖官方通道身份（含地址改写不影响匹配）、自定义端点、空/非法/歧义网址。
- 风险：`opencode-go` 两个自定义端点的响应形状是否同构仍属既有未验证项；`deepseek` 端点表仅登记可直接复用 `/user/balance` 的 origin 地址（自定义通道使用 `/anthropic` 等推理路径时不命中，留给手动添加）。

#### StateRoute 扩展

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `/state` 响应中附带同一快照派生的快速添加建议 |
| Requirements | 2.1, 2.7, 5.1 |

**Responsibilities & Constraints**

- 在 `makeStateRoute` 中复用已有 `active`、`candidates`、`instances`；不第二次调用发现探针。
- `quickAddSuggestions` 为可选新增字段；旧 host 不下发时客户端归一为 `[]`。
- 仅当账号/凭据候选与实例状态变化后，下一次 `/state` 自然反映新建议；不新增推送或事件。

**Dependencies**

- 入向：`buildCandidates` 输出、`deps.getConfig().configProviders`、`active.activeChannels`（P0）。
- 出向：`buildQuickAddSuggestions`（P0）。

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [x]。

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `/api/dsh-cost-panel/state` | 无 | 原 `StateView` + 可选 `quickAddSuggestions: QuickAddSuggestion[]` | 既有 403/405/500 口径不变 |

**Implementation Notes**
- 集成：建议字段与 `providerCandidates` / `providerUnavailable` / `activeChannels` 同一组装点生成。
- 校验：只输出 `providerId` / `label` / `kind`，不输出凭据、地址或原始配置。
- 风险：`/state` 响应字段增加需同步 `api.ts` 归一与 `StateView` 类型；旧 host 兼容由可选字段与 `[]` 实现。

### Client

#### ApiClient / Store 字段搬运

| 字段 | 细节 |
| --- | --- |
| Intent | 让客户端状态持有最新建议列表并兼容旧 host |
| Requirements | 2.7, 3.1, 5.3 |

**Responsibilities & Constraints**

- `normalizeStateView` 对 `quickAddSuggestions` 逐项校验：`providerId` 非空字符串、`label` 字符串、`kind` 属于现有方案集合；未知/脏项丢弃；字段缺失 → `[]`。
- `CostPanelState` 新增 `quickAddSuggestions: readonly QuickAddSuggestion[]`，纳入 `EMPTY_STATE`、`freezeState` 与 `pollBalances` 的 `setState`。
- 不改变既有 `reload()` 语义；不新增独立轮询。

**Dependencies**

- 入向：`/state` 响应（P0）；`PANEL_PROVIDERS`（P0）。
- 出向：`SettingsCard` / `QuickAddDialog` 消费（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]。

**Implementation Notes**
- 集成：`api.ts` 复用既有 `asObject` / 谓词风格；`store.ts` 的 `setState` 与 `freezeState` 保持冻结数组引用策略。
- 校验：`tests/client/behaviors/api.spec.ts` 与 `store.spec.ts` 补缺失字段、脏项、合法数组三类用例。
- 风险：`StateView` 新增必填字段会让直接构造该类型的测试夹具需要补 `quickAddSuggestions: []`；统一通过归一化入口或更新夹具。

#### QuickAddDialog

| 字段 | 细节 |
| --- | --- |
| Intent | 展示可快速添加的通道/方案列表，承接多选、创建中与失败反馈 |
| Requirements | 1.3, 1.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.3, 4.4, 4.5 |

**Responsibilities & Constraints**

- 使用宿主 `Modal`（与 `AddProviderDialog` 同形态）承载标题「快速添加」、关闭按钮、体部与脚部；使用宿主 `Checkbox` 渲染每行（label 为「通道名称 — 读数方案名」），底部 `Button` 为「取消」与「添加选中项」。
- 本地选择状态：首次接收到候选项时默认全选；候选项由父组件传入并在本轮成功项被本地剔除或刷新后更新，按 `providerId` 保留仍存在项的勾选状态并删除已不存在项。
- 空候选时只显示空态文案与引导「请通过手动添加配置实例」，不渲染提交按钮；未选中任何项或 `submitting` 时确认按钮禁用。
- `submitting` 为真时复选框、取消与确认全部禁用，确认按钮文案切为「添加中…」；关闭请求在提交期间被忽略。
- 失败态展示由父组件传入的失败摘要（部分失败/全部失败），失败项保留在列表中可再次勾选重试；不自行发起网络请求。

**Dependencies**

- 入向：`suggestions`、`t`、`submitting`、`failure`（P0）；宿主 `Modal` / `Button` / `Checkbox`（P0）；`PROVIDER_LABELS`（P0）。
- 出向：`onConfirm(selected)`、`onCancel`（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]（本地选择态）。

##### State Management

- 状态模型：`selected: Set<ChannelId>`（本地组件状态）；`submitting` / `failure` 由父组件受控；无持久化。
- 持久化与一致性：不落盘；关闭弹窗丢弃本地选择态。
- 并发策略：提交期间忽略取消/关闭/再次确认，防重复创建。

**Implementation Notes**
- 集成：`SettingsCard` 在 `quickAddOpen` 为真时渲染；弹窗 DOM 使用独立 `data-quick-add-*` 钩子便于测试。
- 校验：组件测试覆盖默认全选、取消/重选、空态、未选中禁用、提交中禁用与文案、错误展示、关闭回调。
- 风险：需为 `tests/stubs/ui-primitives.ts` 增加 `Checkbox` 忠实替身；新 CSS module 使用现有 `--dcp-*` token，不写原生控件选择器。

#### SettingsCard 接线

| 字段 | 细节 |
| --- | --- |
| Intent | 在实例区挂载快速添加入口、维护弹窗状态并顺序创建所选实例 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4 |

**Responsibilities & Constraints**

- 在实例列表底部保留现有手动新增按钮（`data-instance-add`），与快速添加入口（`data-instance-quick-add`）同置于实例列表末尾的入口行（`data-instance-actions`）；DOM 顺序以 `ui-design.md` 的 SC-1 核对要点为准（现稿为手动在前、快速添加在后）。
- 快速添加状态：`quickAddOpen`、`quickAddSubmitting`、`quickAddFailure`、`quickAddRefreshing`；`openQuickAdd` 先调用 `store.reload()` 读取最新 `/state`（刷新期间忽略重复点击），再打开弹窗；打开/关闭/取消逻辑不得创建实例或改写配置。
- `createQuickAdd(selected)`：按 `selected` 顺序逐个调用 `api.createInstance({ sourceProviderId: providerId, kind })`，单个失败捕获后继续；记录本轮成功 `providerId` 集合并立即从当前弹窗候选中本地剔除成功项（不依赖 `reload` 成功）；至少成功一项时调用一次 `store.reload()`；全部成功则关闭弹窗并清空失败；存在失败则保持弹窗打开并设置失败摘要；提交期间忽略重复触发。
- 失败摘要包含失败通道展示名；若 `reload()` 后 snapshot 为 error，沿用既有 `instanceReloadFailed` 列表提示口径（不删除已成功创建的实例，不做回滚）；本地成功集合仍保证成功通道不在当前候选中，也不会在本次弹窗重试中再次提交。
- 手动弹窗 `addOpen` / `AddProviderDialog`（`add-provider-dialog.tsx`）及其回调保持不变。

**Dependencies**

- 入向：`storeState.quickAddSuggestions`、`storeState.instances`、`api`、`store`（P0）；`QuickAddDialog`（P0）。
- 出向：`POST /instances`（经 `api.createInstance`）、`store.reload()`（P0）。

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [x]。

**Implementation Notes**
- 集成：创建复用既有 `api.createInstance`；失败信息使用 `fill` 与新增 i18n 键拼装；成功后依赖 `store.reload()` 更新实例与建议，同时以本地成功集合先剔除成功通道以覆盖 reload 失败；不手动改写 `store.instances`。
- 校验：集成测试覆盖打开前刷新、入口位置、打开/取消无副作用、顺序创建、全部成功/部分失败/全部失败、reload 一次、reload 失败时成功项离开当前候选、旧实例不被改写。
- 风险：与 `20261219-config-page-panel-refine` 共享 `settings-card` 文件面需协调；新增 DOM 可能触发 `settings.spec.tsx` 的 A1/A2 与 `LAYOUT_CLASSES` 断言，应同批更新。

#### i18n 文案键

| 字段 | 细节 |
| --- | --- |
| Intent | 提供快速添加入口、弹窗、空态、创建中与失败提示的中英文案 |
| Requirements | 1.1, 1.3, 3.1, 3.4, 4.3, 4.4, 4.5 |

**Responsibilities & Constraints**

- 在 `src/client/i18n/index.ts` 的 `KEY` 与中/英字典同步新增：快速添加入口、弹窗标题、引导句、空态标题与引导、取消/确认/创建中文案、部分失败与全部失败提示（使用 `fill` 占位已成功数、失败数、失败通道名）。
- 不向 `locale/zh.json` / `locale/en.json` 添加 UI 文案（它们只放 meta 并被现有用例锁定）。

**Implementation Notes**
- 集成：`QuickAddDialog` / `SettingsCard` 通过 `t(KEY.xxx)` 取文案；测试覆盖中英文键存在与填充。
- 校验：遵循既有 i18n 键集与双语文案用例；文案用真实中文、无占位词。

## Data Models

### Domain Model

- 快速添加建议是只读投影，不是新的持久化实体；无事务边界。
- 实例仍以 `ConfigProviderInstance` 为聚合，`sourceProviderId` 与 `kind` 在创建后不可变；快速添加只调用既有创建流程生成新实例。
- 业务不变量：候选项必无同通道实例；每项最多一个方案；手动入口允许任意组合的既有契约不变。

### Logical Data Model

```typescript
interface QuickAddSuggestion {
  readonly providerId: ChannelId
  readonly label: string
  readonly kind: ConfigProviderKind
}
```

**结构定义**：`providerId` 引用当前发现快照的通道 id；`label` 为候选展示名；`kind` 为五套读数方案之一；无持久化关系。

**一致性与完整性**：建议列表由 `/state` 同快照生成，不落库；每次打开弹窗前 `reload()` 按当前实例与通道重建；创建成功后本地成功集合立即从当前弹窗候选剔除，下一次 `/state` 再确认，已创建实例的通道不会再次出现。

### Data Contracts & Integration

- `GET /state` 增量字段：`quickAddSuggestions?: QuickAddSuggestion[]`；客户端归一后必填数组，缺省 `[]`。
- `POST /instances` 请求体不变：`{ sourceProviderId: ChannelId, kind: ConfigProviderKind }`；不发送客户端推断结果以外的字段。
- 不新增事件或存储 schema。

## Error Handling

### Error Strategy

- **识别阶段**：`buildQuickAddSuggestions` 对自定义通道的非法 URL、无匹配、多命中、已有实例返回空/省略项；官方通道仅按官方 id 判定，不读取地址、不因地址改写省略；不抛错、不在 UI 报错；空候选由弹窗空态承接。
- **创建阶段**：逐条捕获 `createInstance` 失败并聚合；不因单项失败中止其余选中项；已成功项不删除、不回滚，且由本地成功集合立即从当前弹窗候选中剔除，下一轮 `/state` 同步。
- **提交互斥**：`submitting` 期间禁用检查框、取消、确认与关闭，防止重复提交。
- **刷新失败**：创建后 `store.reload()` 失败按既有 `store.lastError` / `instanceReloadFailed` 口径提示，不把已创建实例从内存中抹去；本地成功集合仍会把成功通道从当前弹窗候选剔除，避免重复提交。

### Error Categories and Responses

- **用户输入类**：用户未选中任何项 → 确认按钮禁用；空候选 → 空态提示并引导手动添加。
- **业务/规则类**：地址无法确定匹配 → 不出现在候选中（非错误）；已有实例 → 不出现在候选中。
- **系统错误类**：`POST /instances` 失败 → 弹窗内失败提示（部分失败含已成功数/失败数/失败项名称）；全部失败保持实例列表不变并提示；`reload` 失败 → 既有列表提示。

### Monitoring

- 无新增日志或指标；识别为纯函数，无网络调用；创建错误使用现有 `ApiError` 信息拼装用户提示，不泄漏凭据或内部地址。

## Testing Strategy

### 单元测试

- `tests/host/behaviors/quick-add.spec.ts`：官方通道 id 六项映射（含账号/Open Design 特例）；官方通道地址改写不影响匹配与纳入；自定义通道精确命中各官方端点；尾斜杠/主机大小写规范化；`http`、查询串、子路径、未知/中转/多命中排除；已有实例排除；顺序保持。
- `tests/client/behaviors/api.spec.ts`：`quickAddSuggestions` 缺失归一为 `[]`、合法项保留、脏项丢弃、非数组归一为 `[]`。
- `tests/client/behaviors/store.spec.ts`：`/state` 更新后 `quickAddSuggestions` 进入快照与 `freezeState`，`reload()` 反映新列表。
- `tests/client/components/settings/quick-add-dialog.spec.tsx`：默认全选、取消/重选、未选中禁用、空态无提交、提交中文案与禁用、失败提示展示、取消/确认回调参数只含选中项。

### 集成测试

- `tests/host/routes/state-provider-candidates.spec.ts`（或同目录新增用例）：`/state` 在同一快照下输出 `quickAddSuggestions`，与 `providerCandidates` / `activeChannels` 一致且同一发现只调用一次。
- `tests/client/components/settings/settings.spec.tsx`：实例区同时渲染手动入口与快速添加入口；A1/A2 与 `LAYOUT_CLASSES` 断言随新入口更新；手动弹窗仍不预填、不推断。
- `tests/client/components/settings/add-instance-chain.spec.tsx` 或新增链路用例：打开前先刷新 `/state`；快速添加确认后按顺序调用 `api.createInstance`、仅创建选中项、成功后 `reload()` 一次并关闭；部分失败保留弹窗与失败项、成功项离开候选（含 reload 失败仍本地剔除）；全部失败实例列表不变；取消不调用创建接口。

### E2E / UI 测试

- 外部新增实例或通道变化后打开设置卡 → 点击快速添加 → 看到刷新后的候选与方案 → 取消/关闭不产生变更。
- 选择部分候选确认 → 实例出现在列表 → 再次打开时已添加通道不再出现。
- 部分失败（注入一条 `createInstance` 拒绝）→ 弹窗保留失败提示 → 重试仅创建失败项。
- 既有手动入口仍可打开两级手动弹窗并创建任意组合实例。
- UI 门核对：按 `ui-design.md` 的 SC-1 / SC-2 核对要点对照 Open Design 稿面，覆盖默认/空/加载中/错误状态。

### 性能 / 负载

- `/state` 建议计算为候选数大小的线性遍历，候选数量级极小；不引入额外网络请求或轮询；无需专门性能测试。

## Optional Sections

### Security Considerations

- 新增的 `/state` 字段只包含 `providerId` / `label` / `kind`，不携带凭据、密钥或原始配置；匹配在 host 完成，client 不接收或推断敏感信息。
- 快速添加创建仍走现有 `POST /instances` 校验与持久化路径；不新增写端点或扩大写权限。
- 客户端不自行计算匹配规则，避免被篡改的 client 状态绕过 host 的 host 白名单/端点表。

### Performance & Scalability

- 建议列表随 `/state` 一次生成、一次下发；候选与实例数量均为个位数到十位数级别；无缓存需求、无额外负载。

### Migration Strategy

- 不迁移已有实例或配置；已有实例的 `kind` 保持不变且不参与快速添加候选。
- 旧 host 无 `quickAddSuggestions` 字段时客户端归一为 `[]`，快速添加弹窗显示空态并引导手动添加，不崩不报错。

### Open Questions / Risks

- `opencode-go` 官方端点响应形状是否一致尚未实测；若后续发现差异，按既有方案适配器单独修复，不在本功能中引入探测。
- 官方通道不读取通道地址：环境变量或配置改写其 `baseUrl` 不影响快速添加匹配；自定义通道仅按可观测 `baseUrl` 精确匹配（地址无法判断时留给手动添加）。
- 与 `20261219-config-page-panel-refine` 的 `settings-card` 文件面重叠需在实现前协调；未解决的 spec 产物不会在本设计中改写。
