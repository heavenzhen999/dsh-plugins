# 设计文档

## Overview

**Purpose**：本功能向会话使用者交付「当前会话用的是什么模型、思考等级多少」这条常驻信息，并让这份信息可一键复制成「人读得懂」与「机器对得上」并排的两行文本。

**Users**：需要随时确认模型与思考等级的日常使用者，以及需要把路由信息贴进日志或对话的排查者。信息与复制动作都落在会话头，视线不离开会话。

**Impact**：`dsh-ui-plus` 从「两枚会话头徽章 + 两个布尔开关」收敛为「一枚模型徽章 + 一个三值显示方式」，并把展示名称与思考等级的取值来源从会话投影扩展到平台模型目录；session id 徽章及其配置、文案、测试整体下线。

### Goals

- 会话头显示模型徽章：provider 显示名 + 模型显示名 + 思考等级可读名，缺项整段省略。
- 思考等级在投影不带该字段时，用模型目录的默认值兜底，并以可读名呈现。
- 一个三值显示方式（显示 / 仅主会话 / 不显示），默认「显示」；总开关关闭时取值保留。
- 徽章最右提供复制动作，写入两行：Label 行与标识行，项间以斜杠分隔。
- 版本 lockstep 五处同值：`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 README 当前版本行 / `docs/limits/ui-plus.md` 当前版本行；根 README 只改描述段。

### Non-Goals

- 不迁用量 Tab、多级树、缓存回填与 `marker.cached`。
- 不实现或改造模型目录服务本身（`ctx.modelDirectories` 属平台包 `ui-model-selection`）。
- 不改 `dsh-plugin-shared` 的导出面，不改会话头槽的容器布局与其它占用者。
- 不把模型信息做成选择器，不新增会话切换 UI，不写模型与思考等级。
- 不新增 npm 依赖；客户端只通过注入服务读取平台能力。

## Boundary Commitments

### This Spec Owns

- 模型徽章的渲染面：组件、局部样式、槽注册项（`id` / `order` / `locale`）与挂摘门控。
- 取值与呈现规则：`lastUsed ?? next`、显示名的取用与回退顺序、思考等级兜底、缺项省略、三段行的拼接形态。
- 复制文本的组成规则与复制交互（成功 / 失败 / 在途 / 播报）。
- 三值显示方式在四处的一致性：`src/shared/config.ts`（值面）、`src/behaviors/config.ts`（schema 面）、`src/client/i18n`（文案）、设置卡（控件）。
- session id 能力的下线：组件、槽注册项、配置键、文案键、测试与文档描述。
- `docs/limits/ui-plus.md` 与两份 README 中与本功能相关的描述。

### Out of Boundary

- 模型目录服务的实现与语义（分组、可用性判定、加载时序）——本 spec 只读其快照。
- provider 显示名、模型显示名、思考等级名称的命名真源（属 host 侧配置与各适配器）。
- 会话头槽的容器布局、其它占用者与 `order` 冲突裁决；本 spec 只取自己的负序号。
- `@heavenzhen999/dsh-plugin-shared` 的导出面与设置卡壳组件的实现。
- 模型与思考等级的写入路径、用量统计、会话树。

### Allowed Dependencies

- **注入服务**：`slots` / `locale` / `configForms`（既有），新增 `modelDirectories`（经 `ctx.inject` 子作用域包裹，缺失时不阻断插件加载）。
- **可选读取**：`ctx.remote.llm` 的 `listProviders()` / `listConfigurableProviders()`，仅作 provider 显示名的兜底链。
- **平台组件**：`@deepseek-ai/dsh-client-ui-primitives` 的 `SegmentedControl`、`Switch`、`writeClipboard`、`IconCopyOutlineRegular`、`IconCheckOutlineRegular`（已在 devDependencies）。
- **共享组件**：`@heavenzhen999/dsh-plugin-shared/client` 的槽常量、`registerPluginLocale`、`SettingsCardShell`、`SettingRow`、`pluginDisplayName`。
- **硬约束**：`src/client/**` 不得以任何形式（含 `import type`）引用 `src/behaviors/config.ts`；client 半区不得值导入 `CLIENT_EXTERNALS` 冻结表以外的 `@deepseek-ai/*` 包；平台目录与槽 props 一律用本地结构面声明，不新增包名依赖。

### Revalidation Triggers

- 槽 `conversation.session.header.actions` 的 props 形状变化（`sessionId` / `useSessions` 语义）。
- `projectionValues.modelSelection` 的投影结构变化（`lastUsed` / `next` / `reasoningEffort`）。
- `ctx.modelDirectories.directoryFor` 的返回结构，或 `ModelDirectoryState.groups` / `ModelProviderGroup` / `ModelCatalogModel` / `ModelReasoning` 的形状与语义变化。
- `ctx.remote.llm` 两个目录读取方法的契约变化。
- `SegmentedControl` 的 props 面、`writeClipboard` 的返回值语义或图标导出改名。
- 本包 `enabled` 总开关语义变化，或三值显示方式的取值集合变化。

## Architecture

### Existing Architecture Analysis

- 客户端入口 `apply(ctx)` 承担三段编排：字典注册 → 样式挂载 → 槽注册与设置卡注册；槽门控与「值翻转才摘挂」的去抖已由 `gateBadgeSlot` 固定。
- 组件层保持「给我数据我就画」的纯展示语义，不读设置、不写持久状态。
- 全包以本地结构面读取 ctx 服务（`UiPlusClientServices` / `UiPlusScopeLike` / `ProviderRegistryLike`），不依赖未声明的类型包。
- 取值规则集中在 `badge/contracts.ts` 的纯函数，组件只做取值与降级；provider 显示名的客户端兜底链独立在 `badge/provider-display.ts`。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Entry[Client Entry]
    Gate[BadgeSlotGate]
    Badge[ModelBadge]
    Lookup[CatalogLookup]
    Fallback[ProviderDisplay]
    Directory[modelDirectories service]
    Registry[remote llm registry]
    Card[SettingsCard]
    Config[configForms scope]
    Entry --> Gate
    Entry --> Card
    Gate --> Badge
    Gate --> Config
    Card --> Config
    Badge --> Lookup
    Lookup --> Directory
    Lookup --> Fallback
    Fallback --> Registry
```

**Architecture Integration**：
- 选定模式：编排（入口）— 取值（纯函数）— 渲染（组件）三段式，沿用既有结构，只替换数据来源与配置语义。
- 领域/功能边界：槽编排归入口；展示与复制归徽章组件；命名查表与兜底链归纯函数模块；配置一致性归值面、schema、文案、卡片四处。
- 保留的既有模式：门控去抖、本地结构面、显示名永不 reject、复制反馈形态（1.5 秒回默认 + `aria-live` + 在途去重）。
- 新组件的理由：目录查表纳入 `contracts.ts` 的纯函数面，避免在组件内散落三套解析链；不新增文件。
- Steering 符合度：不新增包名依赖、不改共享包、新增 `.module.css` 合规、文案双语言齐备。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React + `@deepseek-ai/dsh-client-ui-primitives` 0.1.7 | 徽章容器、复制按钮、三选一控件 | 已存在 devDependency，无新增 |
| 运行时 | cordis 注入服务 | `slots` / `locale` / `configForms` / `modelDirectories` | 新增仅 `modelDirectories` |
| 配置面 | `@deepseek-ai/schemastery`（进程侧面） | 三值键的 schema 与默认值 | 只出现在 `src/behaviors/config.ts` |
| 数据 / 存储 | 无 | 无持久化 | 配置落 profile patch |

## File Structure Plan

### Directory Structure

```
packages/dsh-ui-plus/
├── src/
│   ├── shared/
│   │   └── config.ts                    # 值面：ConfigValues / CONFIG_DEFAULTS / Config
│   ├── behaviors/
│   │   └── config.ts                    # schema 面：三值键 + 总开关
│   └── client/
│       ├── index.ts                     # 入口：注入 modelDirectories、三值门控、设置卡注册
│       ├── i18n/
│       │   └── index.ts                 # 字典：控件选项三键 + 说明 + 复制播报两键
│       ├── settings/
│       │   ├── ui-plus-settings-card.tsx        # 卡体：一行三选一 + 一行总开关
│       │   └── ui-plus-settings-card.module.css # 行内控件布局
│       └── badge/
│           ├── contracts.ts             # 槽 props 与目录结构面 + 取值/拼装纯函数
│           ├── model-badge.tsx          # 徽章组件：三段展示 + 仅主会话判定 + 复制
│           ├── provider-display.ts      # provider 显示名兜底链（注册表 → 原始 id）
│           └── badge.module.css         # 徽章局部样式（容器 / 截断 / 复制位 / 播报位）
```

### Modified Files

- `src/shared/config.ts` — 删 `showModelBadge` / `showSessionIdBadge`，加 `modelBadge: ModelBadgeMode`，`CONFIG_DEFAULTS` 与 `Config` 接口同步。
- `src/behaviors/config.ts` — 同上 schema 面：`z.union([z.const('always'), z.const('mainOnly'), z.const('never')]).default(CONFIG_DEFAULTS.modelBadge).volatile()`。
- `src/client/index.ts` — `inject` 的白名单不新增（`modelDirectories` 走 `ctx.inject` 子作用域）；`BadgeSwitches` 收敛为 `{ enabled, modelBadge }`；删除 session id 注册项；给徽章传 `mode` 与 `readCatalog` / `subscribeCatalog`。
- `src/client/components/badge/contracts.ts` — 新增目录结构面、`lookupCatalog`、`resolveEffort`、`buildModelCopyText`；`formatModelLine` 由「模型名」改为「模型显示名」入参；`SessionRowLike` 增加 `parentId`。
- `src/client/components/badge/model-badge.tsx` — 三段改取显示名、effort 兜底、`mainOnly` 判定、复制按钮与反馈。
- `src/client/components/badge/badge.module.css` — 复制位重新启用；`max-width` 随三段行放宽。
- `src/client/components/settings/ui-plus-settings-card.tsx` — 模型徽章行改 `SegmentedControl`，总开关行保留 `Switch`。
- `src/client/components/settings/ui-plus-settings-card.module.css` — 控件在行内的收缩与对齐。
- `src/client/i18n/index.ts` — 删 `sessionIdBadgeLabel` / `sessionIdBadgeDescription`，加三个选项键，改说明文案。
- `src/client/behaviors/ui-plus.module.css` — 头部版本注释随升版。
- `src/version.ts` / `package.json` / `tests/version.spec.ts` / `packages/dsh-ui-plus/README.md` / `docs/limits/ui-plus.md` — 版本 lockstep 与配置口径。
- `README.md`（根） — 包表描述段。

### Deleted Files

- `src/client/components/badge/session-id-badge.tsx` — 能力下线。
- `tests/client/components/badge/session-id-badge.spec.tsx` — 对应测试下线。

## System Flows

### 徽章渲染

```mermaid
flowchart TD
    Mount[Badge mounted] --> Row{Session row readable}
    Row -->|no| Nothing[Render nothing]
    Row -->|yes| Mode{mode is mainOnly and parentId present}
    Mode -->|yes| Nothing
    Mode -->|no| Selection{selection present}
    Selection -->|no| Nothing
    Selection -->|yes| Catalog[Lookup catalog by provider and model]
    Catalog --> Names[Resolve provider label, model label, effort]
    Names --> Line[Format three segments]
    Line --> View[Render badge with copy button]
```

**流程决策**：四条前置门都短路为「不渲染且零占位」；目录查表失败不影响渲染，只影响名称的可读程度（回退到标识）。

### 复制

```mermaid
flowchart TD
    Click[Copy clicked] --> Busy{inFlight}
    Busy -->|yes| Ignore[Ignore]
    Busy -->|no| Build[Build two lines]
    Build --> Write[writeClipboard]
    Write --> Ok{resolved true}
    Ok -->|yes| Check[Check icon and announce 1.5s]
    Ok -->|no| Fail[Announce failure keep icon]
    Check --> Idle[Back to default]
```

**流程决策**：失败与 reject 同路，只播报不改图标；会话切换与卸载都清定时器与在途哨兵。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 函数 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 有选择信息即显示徽章 | ModelBadge, BadgeSlotGate | `resolveModelSelection` | 徽章渲染 |
| 1.2 | 三段顺序与分隔 | ModelBadge | `formatModelLine` | 徽章渲染 |
| 1.3 | provider 与模型用显示名 | CatalogLookup, ProviderDisplay | `lookupCatalog`, `resolveProviderName` | 徽章渲染 |
| 1.4 | 显示名不可得时先显示标识 | CatalogLookup | `lookupCatalog` 回退链 | 徽章渲染 |
| 1.5 | 思考等级显示可读名 | CatalogLookup | `resolveEffort` | 徽章渲染 |
| 1.6 | 缺思考等级整段省略 | ModelBadge | `formatModelLine` | 徽章渲染 |
| 1.7 | 两段皆缺只呈现可得段 | ModelBadge | `formatModelLine` | 徽章渲染 |
| 2.1 | 无模型信息不渲染 | ModelBadge | `resolveModelSelection` | 徽章渲染 |
| 2.2 | 读取异常吞掉 | CatalogLookup, ProviderDisplay | `lookupCatalog` 的 try/catch | — |
| 2.3 | 切会话不残留 | ModelBadge | 会话键绑定与 effect 清理 | 徽章渲染 |
| 3.1 | 三值显示方式 | BadgeSwitches | `ModelBadgeMode` | — |
| 3.2 | 显示：全会话显示 | ModelBadge | `mode = 'always'` | 徽章渲染 |
| 3.3 | 仅主会话：子会话不显示 | ModelBadge | `SessionRowLike.parentId` | 徽章渲染 |
| 3.4 | 不显示：零注册零占位 | BadgeSlotGate | `gateBadgeSlot` | — |
| 3.5 | 默认显示 | BadgeSwitches | `CONFIG_DEFAULTS.modelBadge` | — |
| 3.6 | 总闸关闭保留取值 | BadgeSlotGate | `readBadgeSwitches` | — |
| 4.1 | 徽章提供复制动作 | ModelBadge | `onCopy` | 复制 |
| 4.2 | 写两行文本 | ModelBadge | `buildModelCopyText` | 复制 |
| 4.3 | 第一行 Label、第二行标识、斜杠分隔 | CatalogLookup | `buildModelCopyText` | 复制 |
| 4.4 | 缺思考等级两行同省 | CatalogLookup | `buildModelCopyText` | 复制 |
| 4.5 | 成功 1.5 秒回默认 | ModelBadge | `COPIED_FEEDBACK_MS` | 复制 |
| 4.6 | 失败有提示 | ModelBadge | `CopyState = 'failed'` | 复制 |
| 4.7 | 在途忽略重复 | ModelBadge | `inFlightRef` | 复制 |
| 4.8 | 提示对 AT 可见 | ModelBadge | `role="status"` + `aria-live` | 复制 |
| 5.1 | 卡内一行控件 + 说明 | SettingsCard | `FIELDS` | — |
| 5.2 | 切换即时生效 | SettingsCard | `commit('modelBadge', next)` | — |
| 5.3 | 文案双语齐备 | i18n | `KEY.modelBadgeOption*` | — |
| 5.4 | 总开关行保留 | SettingsCard | `enabled` 行 | — |
| 6.1 | 会话头不再出现 session id 徽章 | BadgeSlotGate, ModelBadge | 注册项与组件移除 | — |
| 6.2 | 不再提供其配置项与文案 | BadgeSwitches, SettingsCard | 键与文案移除 | — |

## Components and Interfaces

| 组件 | 层次 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| ModelBadge | UI | 三段展示 + 主会话判定 + 复制 | 1.1, 1.2, 1.6, 1.7, 2.1, 2.3, 3.2, 3.3, 4.1, 4.2, 4.5–4.8 | CatalogLookup(P0), SlotProps(P0) | State |
| CatalogLookup | 逻辑 | 目录查表、effort 兜底、两行文本拼装 | 1.3–1.5, 2.2, 4.3, 4.4 | modelDirectories(P0), remote.llm(P1) | Service |
| BadgeSlotGate | 编排 | 三值门控与去抖挂摘 | 1.1, 3.1, 3.4–3.6 | configForms(P0), slots(P0) | State |
| BadgeSwitches | 配置 | 三值键的四处一致 | 3.1, 3.5, 5.1–5.4 | 无 | State |
| ProviderDisplay | 逻辑 | provider 名兜底链 | 1.3, 1.4, 2.2 | remote.llm(P1) | Service |
| SettingsCard | UI | 一行三选一 + 一行总开关 | 5.1–5.4 | configForms(P0) | State |

### UI

#### ModelBadge

| 字段 | 细节 |
| --- | --- |
| Intent | 把当前会话的模型路由渲染成一行，并提供复制与主会话门控 |
| Requirements | 1.1, 1.2, 1.6, 1.7, 2.1, 2.3, 3.2, 3.3, 4.1, 4.2, 4.5, 4.6, 4.7, 4.8 |

**Responsibilities & Constraints**
- 只读槽 props 与目录快照；不读设置、不写持久状态。
- 任一前置门未通过都返回 `null`，不留空节点。
- 复制态是组件内状态，随会话切换与卸载重置。

**Dependencies**
- 入向：`CatalogLookup` — 名称与 effort 兜底（P0）；槽 props — `sessionId` / `useSessions` / `t`（P0）。
- 出向：无。
- 外部：`writeClipboard`、`IconCopyOutlineRegular`、`IconCheckOutlineRegular`（P1）。

**Contracts**：State [x]

##### State Management
- 状态模型：`copyState: 'idle' | 'copied' | 'failed'`、`timerRef`、`inFlightRef`、`resolvedKey`（会话 + provider 绑定）。
- 持久化：无。
- 并发策略：在途哨兵阻止重复写入；结论落地前复核会话键，过期丢弃。

**Implementation Notes**
- 集成：复制按钮必须是徽章容器的直接子节点（`> .badgeCopy`），播报位渲染在容器外并带 `badgeLive` 裸类名。
- 校验：`mainOnly` 判定读 `row.parentId`，不读 `origin`（后者是导航过滤用的粗粒度标记）。
- 风险：目录晚到时先显示标识，靠目录订阅或会话快照重渲染自愈。

#### SettingsCard

**Implementation Notes**
- 模型徽章行用 `SegmentedControl`，`value` 取 `value.modelBadge`，`options` 三项文案取自 `KEY.modelBadgeOption*`，`onChange` 直接 `commit('modelBadge', next)`。
- 总开关行仍是 `Switch`，写在模型徽章行之后；样式只跟 `value.enabled` 走。
- 行内控件区需要 `min-width: 0` 与可换行，避免三段中文把行撑破。

### 逻辑

#### CatalogLookup

##### Service Interface
```typescript
type ModelBadgeMode = 'always' | 'mainOnly' | 'never'

interface ModelProviderGroupLike {
  readonly id: string
  readonly name: string
  readonly models: readonly ModelCatalogModelLike[]
}

interface ModelCatalogModelLike {
  readonly id: string
  readonly name: string
  readonly reasoning?: ModelReasoningLike
}

interface ModelReasoningLike {
  readonly efforts: readonly ModelReasoningEffortLike[]
  readonly defaultEffort?: string
}

interface ModelReasoningEffortLike {
  readonly id: string
  readonly name: string
}

interface ModelCatalogReader {
  (sessionId: string): readonly ModelProviderGroupLike[]
}

interface CatalogNames {
  readonly providerLabel?: string
  readonly modelLabel?: string
}

interface EffortView {
  readonly value?: string
  readonly label?: string
}

function lookupCatalog(
  groups: readonly ModelProviderGroupLike[],
  providerId: string,
  modelId: string,
): CatalogNames

function resolveEffort(
  projectedEffort: string | undefined,
  groups: readonly ModelProviderGroupLike[],
  providerId: string,
  modelId: string,
): EffortView

function buildModelCopyText(input: {
  providerLabel: string
  modelLabel: string
  providerId: string
  modelId: string
  effort: EffortView
}): string
```

- 前置条件：`groups` 可为空数组；`modelId` 已去 `${providerId}/` 前缀。
- 后置条件：`lookupCatalog` 只返回可得的名称，缺失项为 `undefined`；`resolveEffort` 的 `value` 取「投影值 → 目录默认值」，`label` 取目录中同 id 的名称，缺失时退化为大写原值；`buildModelCopyText` 恒返回恰好两行。
- 不变量：不抛错、不读写状态、不做网络调用；空段被整体省略，行内不出现连续分隔符或尾随分隔符。

#### ProviderDisplay

- `resolveProviderName(providerId): Promise<string>` 保持既有三档链与「永不 reject」；输入输出不变，仅调用时机由入口绑定改为徽章在目录未命中时触发。
- 两条路径不重叠：目录命中则用目录名称、**不再**问兜底链；目录未命中或服务缺失时，**只有 provider 名**由兜底链接管，模型名与思考等级显示名一律退回标识与原始值。徽章因此存在三种可观察结果：全 Label、provider Label + 模型标识、全标识。
- 本地覆盖表与在飞去重保留；不新增缓存。

## Data Models

### Logical Data Model

**配置值面**
- `ConfigValues { enabled: boolean; modelBadge: ModelBadgeMode }`，缺省由 schema `default` 补齐。
- `CONFIG_DEFAULTS = { enabled: true, modelBadge: 'always' }` 是唯一默认值真源；schema 的 `.default()` 逐键引用它。
- 三值键的取值集合固定为 `'always' | 'mainOnly' | 'never'`；非法值由 schema 拒绝，不进入运行期。

**目录视图（只读投影）**
- 组 → 模型 → 思考等级三级只读结构；本 spec 只声明用到的字段，多声明即多维护成本。

**复制文本**
- 第一行：`providerLabel / modelLabel / effortLabel`，缺项省略。
- 第二行：`providerId / modelId / effortValue`，与第一行同序、同省略。
- 两行以换行符分隔，不加行首行尾空白。

### Data Contracts & Integration

- 槽 props 与目录快照均为**非公开契约**，以本地结构面镜像；上游改形状时 tsc 不报错，由组件单测与 `docs/limits/ui-plus.md` 的契约表兜底。

## Error Handling

| 场景 | 处理 | 用户可见结果 |
| --- | --- | --- |
| `useSessions` 缺失 / 行缺失 | 返回 `null` | 无徽章，会话头照常 |
| 投影缺失或为空 | 返回 `null` | 无徽章 |
| 目录服务缺失 | `lookupCatalog` 返回空对象；provider 名交给既有兜底链异步解析，模型名与思考等级显示名退回标识与原始值 | provider 可能显示名称，模型与等级显示为标识或原值 |
| 目录读取抛错 | 捕获后按空目录处理 | 同上 |
| provider 名解析失败 | `resolveProviderName` 回退原始 id | 显示 id，不空白 |
| 剪贴板写入失败 | 置 `failed`，播报失败文案 | 图标不变，读屏可闻 |
| 复制在途重复点击 | 忽略 | 只写一次 |

**Monitoring**：不新增日志出口；失败只经 `aria-live` 与设置卡行内状态呈现，符合本包既有 fail-open 口径。

## Testing Strategy

### 单元测试（纯函数）

1. `lookupCatalog`：目录命中 provider 与模型时返回两个名称；未命中时返回空对象。
2. `resolveEffort`：投影有值 → 该值 + 目录可读名；投影缺失 → 目录默认值 + 可读名；目录无该 effort → 大写原值；两者皆无 → 空。
3. `formatModelLine`：三段齐、缺 effort 无尾随分隔、两端皆空只剩 effort 段。
4. `buildModelCopyText`：两行结构与斜杠分隔；缺 effort 时两行都只有两段；第二行用的是标识而非名称。

### 组件测试

1. 三段渲染：provider 显示名、模型显示名、effort 可读名同时出现（覆盖 1.2、1.3、1.5）。
2. 降级：目录不可用时显示标识（1.4）；投影缺失不渲染（2.1）；读快照抛错不崩（2.2）。
3. 门控：`mainOnly` 下带 `parentId` 的行不渲染、主会话渲染（3.3）；`never` 不注册（3.4）。
4. 复制：成功切对勾并 1.5 秒回默认（4.5）；`ok=false` 与 reject 同路（4.6）；连点只写一次（4.7）；`role="status"` 播报（4.8）。
5. 切会话：旧承诺的结论不落地、复制态回默认（2.3）。

### 集成测试

1. 槽注册：默认值下注册项存在且带 `model-badge` / `order` / `locale`（1.1、3.5）。
2. 门控：`never` 时不注册；`enabled=false` 时不注册；翻回后按原值重挂（3.4、3.6）。
3. 设置卡：三选一写入 `modelBadge`；总开关行仍在（5.1、5.2、5.4）。
4. 迁移：`session-id-badge` 注册项、组件、配置键与文案键均不存在（范围外项下线）。

### 手工验收

- 装上 web profile 后目视：三段齐全、provider/模型是中文可读名、思考等级可见；切到子会话验证「仅主会话」；点复制核对两行文本；关总闸后徽章消失且重开后按原值恢复。
