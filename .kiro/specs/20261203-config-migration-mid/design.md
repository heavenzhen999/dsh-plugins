# 技术设计：20261203-config-migration-mid

## Overview

**Purpose**：把 `dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-git-worktree` 三包的配置页从共享包的聚合入口迁到各自的包详情页，并让三包共用 M1 定下的宿主字段体系与写入模型。

**Users**：装过这三个插件的用户会在包详情页里直接完成配置；维护者此后改一个包的配置只需动该包的字段表与卡，不再碰共享壳。

**Impact**：配置页的落点由「聚合 Tab 的自有子槽」变为「宿主整包配置槽」；三包从「实时写」统一为「草稿 + 单个保存」；`dsh-figma-mcp` 补出「参数 → 验证 → 状态」三段与状态四档。

### Goals

- 三包配置页注册到宿主整包配置槽，卡序与落位由宿主决定。
- 三包统一草稿态、单个保存、逐项「恢复默认」、无覆盖徽章。
- `dsh-figma-mcp` 补齐写入模型与三段形态；`dsh-open-in-editor` 补齐第三项的联动禁用。
- 三包各自的版本 lockstep 与测试改写同批落地。

### Non-Goals

- 不迁 `dsh-ui-plus` / `dsh-prompt-hub`，不删聚合 Tab、席位模块与聚合子槽常量（末批）。
- 不改共享包 `dsh-plugin-shared` 的业务文件；唯一例外是 7.1 被 `R-2-CM-SHARE-1` 强制要求的那一处抽取（`booleanOnlyFieldRowLabels` 工厂 + client 入口转出 + 2 例 spec），见「Out of Boundary」末条。
- 不认领运行期 5 屏（SC-12 / SC-16 / SC-17 / SC-18 / SC-19）与 `R-2-CL-CFG-23` 的判定。
- 不做 `plugins.row.config`；不补宿主侧的复位位置、字段类映射、停用态可测面等登记项。
- 不改 `docs/standards/**`、`历史计划归档` 与宿主 DSH 实现。

## Boundary Commitments

### This Spec Owns

- 三包的字段表（配置键、形态、默认值、标签与说明的取词键）及其与包内既有 schema / 默认值的同源关系。
- 三包的注册点与卡组件（含 `dsh-figma-mcp` 的测试/状态座位与 `dsh-open-in-editor` 的联动禁用判据）。
- 三包为迁移而改写或删除的测试断言，以及三包各自的版本 lockstep 点位。
- 三包字典中为本次新增的取词键（复位、非法值、联动禁用原因）。

### Out of Boundary

- 共享包的注册器、字段规格、字段行与页面组件：本批只消费，不改。唯一例外是 7.1 把三包同形的字段行文案常量集抽成 shared 工厂（`booleanOnlyFieldRowLabels`）：三包改写卡后该常量集逐字相同，`R-2-CM-SHARE-1` 判为违规并要求收进共享包，包内改写在形态上仍是复制实现、改动文案制造差异是造假，除抽取外没有合规解；除该工厂与它的导出转出、用例，共享包仍零改动。
- 聚合 Tab、`plugins-settings-seat.ts`、`plugins-settings-tab.tsx`、`slot-names.ts` 的聚合子槽常量：留给末批。
- 运行期界面与 `R-2-CL-CFG-23` 的判据。
- 宿主侧既有偏差：复位按钮落位（D-04）、字段类映射（D-02）、停用态可测面（D-01）、字段行 id 前缀（D-06）、立据引文漂移（D-08）。
- `dsh-ui-plus` / `dsh-prompt-hub` 的迁移与它们的聚合卡。

### Allowed Dependencies

- 共享包 `@heavenzhen999/dsh-plugin-shared/client`：`registerBundleConfigPage`、`ConfigCardProps`、`ConfigCardState`、`ConfigCardActions`、`ConfigFieldSpec`、`SettingsFieldRow`、`isDraftAtDefault`、`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER`。
- 宿主：`plugins.bundle.config` 槽、`SettingsForm`（底部保存行与失败文案位）、`configForms.get(NS)` 的 settings scope、`Tag` / `StateDot` / 按钮类。
- M1 已迁三包（`dsh-cost-panel` / `dsh-open-design-mcp` / `dsh-session-notification`）作为接入先例。
- 约束：不引入新依赖；不从平台包做值 import；三包之间不互相引用。

### Revalidation Triggers

- 共享包 `BundleConfigPageOptions`、`ConfigCardProps`、`ConfigFieldSpec` 任一签名变化。
- 宿主整包配置槽的注册项形状或 `SettingsForm` 底部操作行职责变化。
- 条款 `R-2-CL-CFG-8` / `-10` / `-15` / `-17` / `-19` 的改判。
- 某包配置键或默认值变化（字段表要与包内 schema 同批改）。

## Architecture

### Existing Architecture Analysis

三包现状一致：`ctx.configForms.get(NS)` 取 scope → `registerPluginsSettingsCard`（先建聚合 Tab、再塞自有子槽）→ 卡经 `SettingsCardShell` 的 `{ value, commit, statusOf, disabled }` 实时写，拨动即 `scope.set`，无草稿、无保存、无「恢复默认」。

M1 之后的链路是：`registerBundleConfigPage(ctx, { packageName, namespace, fields, card })` → 注册期用 `projectConfigScope` 展开深路径、用 `SettingsFormModel` 装配字段模型、`configPageModelOf` 绑一次投影 → `PluginConfigPage` 把宿主 `SettingsForm` 挂在卡的父级 → 宿主注入 `{ view, t }`，卡拿 `{ state, actions, t }`。

本批的接缝因此只有一处：**包的注册点与卡**。共享壳、宿主席位与聚合面都不动。

### Architecture Pattern & Boundary Map

```mermaid
flowchart LR
  subgraph Host[宿主]
    SF["SettingsForm：底部保存行 / 失败文案位"]
    SLOT["plugins.bundle.config（key = 包名）"]
  end
  subgraph Shared[dsh-plugin-shared（本批只加一处抽取，见 7.1）]
    REG["registerBundleConfigPage"]
    PAGE["PluginConfigPage"]
    ROW["SettingsFieldRow"]
    SPEC["ConfigFieldSpec / isDraftAtDefault"]
  end
  subgraph Pkg[dsh-figma-mcp / dsh-open-in-editor / dsh-git-worktree]
    FT["settings/&lt;pkg&gt;-fields.ts"]
    CARD["settings/&lt;pkg&gt;-settings-card.tsx"]
    RG["settings 注册点"]
  end
  RG -->|"packageName, NS, fields, card"| REG
  REG --> SLOT
  REG --> PAGE
  PAGE -->|"state / actions / t"| CARD
  CARD --> ROW
  FT --> RG
  FT --> SPEC
  PAGE --> SF
```

**Architecture Integration**：

- 选定模式：注册器集中、包内只声明事实（字段表 + 卡内容）。理由：与 M1 三处已迁先例同形，宿主人换注入面时只改共享壳一处。
- 领域边界：字段的值域与默认值归包内（`src/shared/config.ts` / `src/shared/worktree-switches.ts`），字段的**形状与草稿语义**归共享；两者在字段表处会合。
- 保留的既有模式：包内 `i18n` 字典按 `KEY` 取词、注册点在 `ctx.effect` 内持有 disposer、包名常量由注册点导出。
- 新组件的理由：三个字段表模块是注册器所需的输入，没有它们无法声明 `fields`；不新增共享组件——`dsh-figma-mcp` 的测试/状态只有一例，抽共享属推测性抽象。
- Steering 符合度：不引新依赖、纤程与纯度门不变（`ctx` 按结构视图读取，不 value import 平台包）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React（宿主既有版本） | 三张配置卡 | 不加新库 |
| 配置读写 | 宿主 `configForms` + 共享注册器 | 草稿、保存、默认值回落 | 既有 |
| 字段规格 | 共享 `ConfigFieldSpec`（`kind` 七种；加不可用呈现态即需求 7.2 的八种形态） | 三包字段声明 | 只用到布尔形态 |
| 测试 | vitest + 既有 testing 工具 | 单测与组件测试 | 沿用包内既有形态 |
| 门禁 | `scripts/check-repo.mjs`（槽字面量判据） | 旧子槽名归零 | 既判据 |

## File Structure Plan

### Directory Structure

```
packages/dsh-figma-mcp/src/client/
├── settings/
│   ├── figma-mcp-settings-card.tsx   # 改写：ConfigCardProps + api 座位，三段与状态四档
│   ├── figma-mcp-fields.ts           # 新增：enabled 字段表
│   ├── register.ts                   # 改写：registerBundleConfigPage + api 座位（删 scope 守卫）
│   └── card-api.ts                   # 保留：readBridgeStatus / runProbe 的唯一 fetch 点
├── contracts/slot-contract.ts        # 删除：SETTINGS_CARD_ID / ORDER / SLOT 三个导出随迁移作废
└── index.ts                          # 改：接线改无条件注册（删 `?? (() => {})` 兜底）

packages/dsh-open-in-editor/src/client/
├── settings/
│   ├── open-in-editor-settings-card.tsx # 改写：ConfigCardProps，三项 + 联动禁用
│   └── open-in-editor-fields.ts         # 新增：三键字段表
└── index.ts                             # 改：注册移到早退之前，删 id/order/tab 与座位映射

packages/dsh-git-worktree/src/client/
├── settings/
│   ├── worktree-settings-card.tsx    # 改写：ConfigCardProps，四键
│   ├── worktree-fields.ts            # 新增：四键字段表（键序取 shared/worktree-switches）
│   ├── register-settings-card.ts     # 改写：registerBundleConfigPage，去 scope 形参
│   └── switches.ts                   # 保留：行为侧读面，卡不再消费
└── index.ts                          # 改：无条件调注册器
```

> 三包同构：字段表 → 注册点 → 卡，模式只描述一次。共享包唯一改动是 7.1 的 `booleanOnlyFieldRowLabels` 抽取（导出 + client 入口转出 + 2 例 spec），其余零改动。

### Modified Files

- `packages/dsh-plugin-shared/src/**` — 除 7.1 的 `booleanOnlyFieldRowLabels`（`src/client/components/settings/settings-field-row.tsx` 新增导出、`src/client/index.ts` 转出）与 `tests/client/components/settings/settings-field-row.spec.tsx` 的 2 例用例外**不改**（列此仅为显式声明边界）。
- 三包 `src/client/i18n/index.ts` — 各补 2–3 个取词键（复位、非法值；`dsh-open-in-editor` 另加联动禁用原因）。
- 三包 `tests/**` — 注册断言从「旧子槽一条 / 按包槽零条」反转为「按包槽一条、key=包名、locale=NS、无 order」；卡测试改为传 `state` / `actions` 桩。
- 三包 `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/<pkg>.md` — 版本 lockstep（各包独立升版）。
- 三包 `docs/limits/<pkg>.md` 中仍按聚合口径描述配置页的段落 — 就地改写为按包槽口径（需求 2.3 的文档面，同一文件内与版本行同批改）。

## System Flows

```mermaid
sequenceDiagram
  actor U as 用户
  participant C as 包配置卡
  participant M as 宿主 SettingsFormModel
  participant S as configForms scope
  U->>C: 拨开关 / 点「恢复默认」
  C->>M: actions.edit(field, value) / actions.reset(field)
  Note over M: 只改草稿；已保存取值不动
  U->>C: 点「保存」（宿主操作行）
  C->>M: actions.save()
  M->>S: 写入该命名空间段
  alt 接受
    S-->>M: true
    M-->>C: saving → ready，dirty 清零
  else 拒绝或失败
    S-->>M: false / 抛错
    M-->>C: failed，失败文案落底部左侧
  end
```

```mermaid
stateDiagram-v2
  [*] --> 读数就位: 打开页面（拉一次桥档状态）
  读数就位 --> 灰档: 无状态面 / 未就绪 / 已停用 / 状态未知
  读数就位 --> 绿档: 桥可用
  读数就位 --> 黄档: 插件未连
  读数就位 --> 红档: 依赖未安装 / 桥未启动
  灰档 --> 测试中: 点「测试」
  绿档 --> 测试中: 点「测试」
  黄档 --> 测试中: 点「测试」
  红档 --> 测试中: 点「测试」
  测试中 --> 读数就位: 探测结束，重拉桥档状态
  note right of 测试中: 测试取当前草稿、不写配置（本包草稿不含连接参数，请求体为空对象）；期间状态段显示灰档
  note right of 读数就位: 状态段档位只由桥档读数决定；测试结果只落验证段结果行
```

流程层面的决策：保存只有宿主一个入口，卡不发写；「测试」不触发保存、不改已保存配置；状态段的四档**只由桥档读数**（`GET /status`）与「测试在飞」决定，测试结果只落验证段结果行、不替换状态段（`R-2-CL-CFG-19`），也不回填配置；页面挂载与测试结束各重拉一次读数。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1 | 配置落点改为按包槽 | 三包注册点 + 共享注册器 | `registerBundleConfigPage` | 注册期一次 |
| 2 | 注册只走宿主按包槽 | 三包注册点、`slot-contract.ts` | `BundleConfigPageOptions` | 同上 |
| 3 | 旧配置继续可读 | 三包字段表（键与默认值不变）+ 共享默认值回落 | `ConfigFieldSpec` | 打开页面 |
| 4 | 草稿加保存 | 三包卡 `actions` + 宿主 `SettingsForm` | `ConfigCardActions` | 草稿→保存时序 |
| 5 | 每项「恢复默认」 | 三包卡 → `SettingsFieldRow` | `onReset` / `isDraftAtDefault` | 同上 |
| 6 | 不出现覆盖徽章 | 三包卡（不取宿主覆盖徽章分支） | — | 渲染 |
| 7 | 字段面与几何统一 | 字段表 + `SettingsFieldRow` | `ConfigFieldSpec` / `SettingsFieldRowProps` | 渲染 |
| 8 | figma 三段、测试与状态 | `FigmaMcpSettingsCard` + `card-api.ts` | `FigmaMcpCardApi` | 测试状态机 |
| 9 | 联动禁用面 | `OpenInEditorSettingsCard` | `state.field()` + 行 `disabled` | 渲染 |
| 10 | 两层启用开关 | `FigmaMcpSettingsCard` + 包内 `enabled` 键 | `enabled` 字段 | 渲染 + 保存 |
| 11 | 文案取自字典 | 三包 `i18n` 字典 + 字段表取词键 | `ConfigPageTranslate` | 渲染 |
| 12 | 随包交付一致性 | 三包版本点位 | — | 提交期 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| `FIGMA_MCP_FIELDS` / `OPEN_IN_EDITOR_FIELDS` / `WORKTREE_FIELDS` | 包内字段表 | 声明配置键、形态、默认值与取词键 | 3, 7, 11 | 包内 `src/shared/config.ts`、`worktree-switches.ts` | State |
| `FigmaMcpSettingsCard` | 包内 UI | 启用字段 + 使用前置指引 + 测试 + 状态 | 4–8, 10 | `ConfigCardProps`、`FigmaMcpCardApi` | State |
| `OpenInEditorSettingsCard` | 包内 UI | 三个布尔字段 + 联动禁用 | 4–7, 9 | `ConfigCardProps` | State |
| `WorktreeSettingsCard` | 包内 UI | 四个布尔字段 | 4–7, 11 | `ConfigCardProps` | State |
| 三包注册点 | 包内接线 | 把字段表与卡接到宿主整包槽 | 1, 2 | `registerBundleConfigPage` | API |
| `card-api.ts` | 包内行为 | 桥档状态与探测的唯一取数面 | 8 | `FIGMA_MCP_ROUTES` | API |

### 包内字段表

```typescript
// dsh-figma-mcp/src/client/components/settings/figma-mcp-fields.ts
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../i18n/index.ts'

/** 唯一配置项：是否把 Figma 工具注册给模型（默认关）。 */
export const FIGMA_MCP_FIELDS: readonly ConfigFieldSpec[] = [
  { kind: 'boolean', field: 'enabled', defaultValue: false, labelKey: KEY.settingsEnabled, hintKey: KEY.settingsEnabledHint },
]
```

- 前置条件：`field` 与包内 schema 键逐字相同；`defaultValue` 与包内默认值同源。
- 后置条件：注册器按该表生成宿主字段转换表与默认值表。
- 不变量：字段数 = 配置项数；只出现布尔形态；不给规格加 `disabledReasonKey`（联动禁用由卡判）。

`dsh-open-in-editor` 与 `dsh-git-worktree` 同形，分别 3 / 4 项，默认值全 `true`，键序取包内既有顺序（`worktree` 取 `src/shared/worktree-switches.ts` 的键序）。

### 包内配置卡

```typescript
// 三个卡共用同一 props 面（包自有的额外字段在座位处注入）
import type { ConfigCardProps } from '@heavenzhen999/dsh-plugin-shared/client'

export function WorktreeSettingsCard(props: ConfigCardProps): JSX.Element
export function OpenInEditorSettingsCard(props: ConfigCardProps): JSX.Element
export interface FigmaMcpSettingsCardProps extends ConfigCardProps {
  /** 桥档取数面（注册点注入；卡内不出现 fetch）。 */
  api: FigmaMcpCardApi
}
export function FigmaMcpSettingsCard(props: FigmaMcpSettingsCardProps): JSX.Element
```

- 统一渲染：把字段表映射成 `SettingsFieldRow`，逐行传 `spec` / `value={state.value[field]}` / `text={state.field(field).text}` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset`；`onEdit` 把 `'true' | 'false'` 还原成布尔再交 `actions.edit`。
- 卡不渲染保存行、不渲染卡头、不渲染版本、不出现「已覆盖」类文案；`disabled` 取 `!state.writable || state.saving`。
- 前置条件：`state.field` 只按字段表里的键调用。
- 不变量：卡内不出现 `scope.set` / `scope.mutate`。

### 注册点

```typescript
// 三包同形；dsh-figma-mcp 的座位多注入 api
export interface FigmaMcpSettingsDeps {
  /** 桥档取数面工厂；页面未打开时不建实例。 */
  getApi(): FigmaMcpCardApi
}
export function registerSettingsCard(ctx: ClientContext, deps: FigmaMcpSettingsDeps): () => void
```

- 注册项只含 `{ 包名, namespace: NS, fields, card }`；不传 `id` / `order` / `tab`。
- `packageName` 逐字等于包 `package.json` 的 `name`；常量由注册点导出，`index.ts` 转出。
- 调用方一律在 `ctx.effect` 内持有 disposer；设置卡注册不再受「缺 `configForms`」门控。`dsh-open-in-editor` 的头部菜单注入仍以 `scope` 为前提，那道早退保留、位置前移到注册之后。

### `dsh-figma-mcp` 的状态与测试

- `card-api.ts` 原样保留（`readBridgeStatus` / `runProbe`，fail-open 语义不变）。
- 状态段档位只取 `GET /status` 读数：`ready` → 绿、`plugin-disconnected` → 黄、`dependency-missing` → 红、`unmounted` 且已启用 → 红（桥未启动）、未启用 / 无状态面 / 快照未就绪 / 状态未知 → 灰；「测试在飞」显示灰档。测试结果只在验证段结果行，不替换状态段。
- 段结构：参数段 = 启用字段行 + 使用前置指引；验证段 = 「测试」按钮行 + 结果行；状态段 = 徽章 + 说明句（两行）。
- 徽章与说明句由字典**双键**分别给出（状态句双键化）：徽章是短标签，说明句自带一个用户可执行的下一步动作；卡不从整句按分隔符切分，也不在卡内拼句。双键化由 3.5 落地，3.2 期的「按分隔符切分」是过渡态，不得据此判 3.2 与本节冲突。
- 测试期间 `loading`，按钮不重复触发；结果只写本地状态。
- 状态徽章与状态点取共享 `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 的同档色。

## Data Models

配置结构不变，仅页面落点与写入时机变化：

| 包 | 键 | 类型 | 默认值 | schema 出处 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `dsh-figma-mcp` | `enabled` | boolean | `false` | `src/behaviors/config.ts` | 决定工具是否注册给模型 |
| `dsh-open-in-editor` | `showMenuItems` | boolean | `true` | `src/behaviors/config.ts` | 菜单条目 |
| `dsh-open-in-editor` | `showWorkspaceMenu` | boolean | `true` | 同上 | 第三项的节制键 |
| `dsh-open-in-editor` | `showWorkspaceEditorRows` | boolean | `true` | 同上 | 受上一项节制 |
| `dsh-git-worktree` | `showSessionBadge` | boolean | `true` | `src/behaviors/config.ts` | |
| `dsh-git-worktree` | `showForkEntries` | boolean | `true` | 同上 | |
| `dsh-git-worktree` | `showArmingPanel` | boolean | `true` | 同上 | |
| `dsh-git-worktree` | `showWorkspaceMenuRow` | boolean | `true` | 同上 | |

- 不新增存储、不迁移数据、不改键名与默认值；`dsh-git-worktree` 的 `dirName` 不在配置页。
- 草稿只存在于宿主表单模型内，不落盘；取消/离开页面即丢弃（与 M1 同）。

## Error Handling

- **命名空间不可用**（`ctx.configForms` 缺席）：注册器仍注册，页面走共享的默认值分支——按字段默认值成页、卡上方给一句范围说明、不挂宿主表单（故不出现保存行）；该分支给卡 `writable: true`（此处 `writable` 的语义是「卡可改草稿」，不是宿主可写位），字段保持可编辑，改动只在页内生效。
- **保存失败**：宿主 `SettingsForm` 在底部左侧显示失败文案，已保存取值不变；卡不自己写错误态。
- **配置无法解析**：共享层回退默认值并给可修提示；卡不单独分支。
- **`dsh-figma-mcp` 测试失败**：只更新本地状态，不改已保存配置、不触发保存。
- **联动禁用**：`showWorkspaceMenu` 为假时第三项不可编辑并说明原因，草稿保持不动。
- **插件行停用**：行开关关闭后该包的 `plugins.bundle.config` 条目随 browser half 一起消失，宿主只下发 `{ view, entryKey }`，`ConfigFormSnapshot` 无行启用态——前批已按 D-01 登记（`docs/todo/20261203-配置页迁移差异.md`）。8.6 的「已停用」灰档只以组件级快照判定。1.5 的「页仍可打开并读到已保存取值」与 10.2 的「启用字段不可用 + 就地提示」已于 2026-12-06 降标准作废（行停用后配置区整节不渲染，属宿主形态；见 `docs/todo/20261206-补漏清单.md` §8.1），不再记未核过、不再承接。
- **旧子槽字面量残留**：`check-repo` 的 `R-1-CL-SLOT-1` 会红；这是迁移未收口的信号，不靠豁免绕过。

## Testing Strategy

- **单元（字段表与判据）**：三包字段表键与默认值与包内 schema 同源；`isDraftAtDefault` 在默认/偏离/非法三态上的取值；`dsh-open-in-editor` 的联动判据（菜单键草稿为假 → 第三项禁用；为真 → 恢复且草稿保留）。
- **组件（卡行为）**：三卡字段数 = 配置项数 = 复位按钮数；编辑字段不调保存；点「恢复默认」只改草稿；不渲染「已覆盖」类文案；`dsh-figma-mcp` 三段齐全、测试行与状态行分两行、点测试不改配置、四档取色同档；`dsh-open-in-editor` 第三项禁用与恢复。
- **注册面**：三包注册后作家槽恰一条、key = 包名、locale = NS、无 `order`/`id`/`tab`；缺 `configForms` 时仍注册（与 `dsh-cost-panel` 同侧）；`dsh-figma-mcp` 的 `slot-contract.ts` 删除后包内无旧子槽名。
- **集成/门禁**：`pnpm check:repo` 的槽字面量判据在三包内归零；三包 `pnpm -C packages/<pkg> test` 与 `typecheck` 全绿。
- **E2E（宿主内，收尾一次）**：装进宿主后逐屏对照 SC-01 / SC-06 / SC-09 的核对要点；`dsh-figma-mcp` 走「拨启用 → 测试 → 读状态 → 保存」；`dsh-open-in-editor` 走「关工作区菜单 → 第三项禁用 → 保存 → 重开」。
