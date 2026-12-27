# 设计文档：20261205-config-migration-tail

## Overview

本 feature 把配置页迁移的最后两个包（`dsh-ui-plus`、`dsh-prompt-hub`）从共享包的聚合入口迁到宿主 `plugins.bundle.config`，并随即删除聚合层整套代码与样式，使「同一配置项不得两处并存」在仓内可被逐路检索判定。同批收敛全仓 client 样式面的字号与圆角超档、修掉 A9 / A10 / D5 三处实现债、补 `dsh-ui-plus` 启用字段为假时的说明位、补 `dsh-figma-mcp` 的状态读数重拉与桥档读数直接断言，并按包完成版本 lockstep 与文档口径收尾。

**Purpose**：向装插件的用户交付「每个插件只在自己的包详情页配置」的最终形态，向维护者交付可复算的零命中判据。
**Users**：装插件的用户（配置与运行期界面）；维护本仓的人（零命中扫描、版本与文档口径）。
**Impact**：迁移完成后聚合注册入口、聚合 Tab、卡壳、卡序表从仓内消失；九个包的版本与文档随之升版。

### Goals

- 末两包配置页落包详情页，字段进表、字典单一来源、草稿 + 单保存 + 逐项恢复默认（需求 1、2）。
- 聚合层整套退役，旧子槽名在代码 / 测试 / 包文档 / 根 README 归零（需求 4）。
- 字号与圆角全部落档，含包内自定义刻度按解析值判（需求 5）。
- 三处实现债与两项欠账就地修掉，且判据可复算（需求 6–10）。
- 四屏（SC-04 / SC-08 / SC-10 / SC-15）由本 spec 的 UI 契约承接（需求 11）。
- 九个被波及包的版本与文档口径在 lockstep 点位一致（需求 12）。

### Non-Goals

- 不改 `docs/standards/**` 条款与 `历史计划归档`（条款面另立规则面 spec）。
- 不做 D-04（字段标签位置与共享字段行 CSS）、不做 D-01（宿主行停用态）、不承接 C-04（SC-01 绿 / 黄档实机读数）。
- 不改已迁六包的界面结构；对它们只做删聚合层必须动的引用与取值收敛。
- 不新建共享组件、不新增依赖、不动宿主。

## Boundary Commitments

### This Spec Owns

- 两张末包的配置页（SC-04 / SC-08）落地与两屏运行期界面（SC-10 / SC-15）的取值收敛。
- 聚合层的删除范围：注册入口、聚合页容器、卡壳、卡序表、旧子槽常量、共享桶导出与派生引用（`classes.ts`、`css-modules.d.ts`、CSS 守卫面）。
- 全仓 client 样式面的字号 / 圆角取值口径（按 `R-2-CL-DESIGN-9` / `-10`）。
- `dsh-session-notification` 的命名空间单一常量、`dsh-cost-panel` / `dsh-figma-mcp` 的组合入口默认值面、`dsh-cost-panel` 的逐实例投影单一来源。
- `dsh-figma-mcp` 的状态读数重拉时机与桥档读数直接断言；本包清除子句的显式豁免。
- 九个包的版本 lockstep 点位，以及根 `README.md`、`docs/limits/plugin-shared.md`、各包 `README.md` / `docs/limits/<包>.md` 的口径改写。

### Out of Boundary

- `docs/standards/**` 条款正文、`历史计划归档`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/**` 判据实现。
- 宿主行为：插件行停用后配置节的渲染与否、`plugins.bundle.config` 的槽生命周期。
- D-04 的共享字段行 CSS 与守卫面扩张（本批把 CSS 守卫面从三份收到一份——壳与聚合 Tab 两份样式随之删除，只余 `setting-row.module.css`；D-04 再加一份即回到两份）。
- 六包界面结构调整；末两包字段数量与语义的增删（只迁不扩）。
- 新插件、新配置项、新运行期动作。

### Allowed Dependencies

- 宿主 `@deepseek-ai/dsh-client-ui-primitives`：`SettingsForm` / `SettingsFormModel` / `Switch` / `Button` 等（既有依赖，不升版）。
- 共享包 `@heavenzhen999/dsh-plugin-shared/client`：`registerBundleConfigPage`、`SettingsFieldRow`、`ConfigFieldSpec`、`booleanOnlyFieldRowLabels`、`ConfigCardProps`。
- 宿主两处按包配置槽：`plugins.bundle.config`（`R-2-CL-CFG-1`）。
- 不得越过共享包直接 `slots.register` 宿主槽（`R-2-CL-CFG-3`）；不得在卡内解构宿主注入面（`R-2-CL-CFG-4`）。

### Revalidation Triggers

- 共享包导出面变化（删聚合入口、删卡壳类型）→ 六包的 import 面与 `lib/**` 产物需重核。
- 字段规格形态变化（`ConfigFieldSpec`）→ 末两包字段表与六包卡面需重核。
- 宿主 `SettingsFormModel` / `SettingsFieldState` 契约变化 → 卡面与重拉时机需重核。
- 配置命名空间变化 → 已保存配置的可读性与字典注册需重核。

## Architecture

### Existing Architecture Analysis

- 注册面两条路径并存：六包走 `registerBundleConfigPage`（共享 `plugins-config-slot.ts`：注册期取 `configForms.get(namespace)`、造 `SettingsFormModel`、包装成 `BundleConfigPage`）；末两包走 `registerPluginsSettingsCard`（先与宿主协商 `settings.plugins.tab` 聚合资位，再往自有 list 子槽投放）。
- 卡面统一吃 `ConfigCardProps { state, actions, t }`；字段渲染统一经共享 `SettingsFieldRow`（布尔 / 下拉 / 多行原生渲染，文本与数字走宿主字段组件），每行自带常驻复位与说明位。
- 卡序由宿主决定；旧面的 `PLUGINS_SETTINGS_CARD_ORDER` 与聚合 Tab 字典只服务旧路径。
- 既有债务：`--dcp-*` 私有刻度、`defaultConfig` 在 `apply` 内套用、`/state` 内联投影、命名空间第二处字面量、figma 卡无保存信号监听。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Host
        Slot[plugins.bundle.config]
        SettingsForm[SettingsForm 底部保存行]
        FieldPrims[宿主字段组件与 Switch]
    end
    subgraph SharedPkg[dsh-plugin-shared client]
        Reg[registerBundleConfigPage]
        Page[PluginConfigPage 注入面映射]
        Row[SettingsFieldRow]
        Specs[ConfigFieldSpec 字段规格]
    end
    subgraph UiPlus[dsh-ui-plus client]
        UFields[fields.ts 字段表]
        UCard[ui-plus-settings-card]
        UReg[settings/register.ts]
    end
    subgraph PromptHub[dsh-prompt-hub client]
        PFields[fields.ts 字段表]
        PCard[prompt-hub-settings-card]
        PReg[settings/register.ts]
    end
    UReg --> Reg
    PReg --> Reg
    Reg --> Page
    Page --> UCard
    Page --> PCard
    UCard --> Row
    PCard --> Row
    UCard --> Specs
    PCard --> Specs
    Reg --> Slot
    Page --> SettingsForm
    Row --> FieldPrims
```

**Architecture Integration**：
- 选定模式：注册点装配 + 声明式字段表 + 共享字段行。本批新增两处共享面：`createBooleanOnlySettingsCard`（把 git-worktree 与 prompt-hub 两份逐字相同的布尔单行卡体收成一处）与 `contracts/config-scope.ts`（消费卡透传 `configForms.get(NS)` 返回值的四个结构类型）；其余不新增抽象，只把两张卡从旧注册面换到新注册面。
- 领域边界：共享包持有「注册、注入面映射、字段行、保存语义」；包只持有字段表、字典与卡内布局 / 运行期动作。删除聚合层后，共享包不再持有任何跨插件聚合能力。
- 保留的既有模式：`registerBundleConfigPage` 的四件套参数；`ConfigCardProps` 的 `state` / `actions` / `t`；字段表只带取词键。
- Steering 符合度：本轮 steering 仅有 `roadmap.md`（无 product / tech / structure），设计以 `docs/standards/**` 与既有六包范式为准。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| ------- | -------- | ------ | ---- |
| 前端 / CLI | React + TypeScript（仓库既有） | 两张卡与字段表 | 无新依赖 |
| 后端 / 服务 | 不适用 | — | 本功能不改宿主服务 |
| 数据 / 存储 | profile `cordis.patch.yml`（既有） | 配置命名空间与已保存取值 | 命名空间不变，迁移前后可读 |
| 消息 / 事件 | 不适用 | — | — |
| 基础设施 / 运行时 | pnpm workspace、vitest、tsc | 构建与验证 | 见 Testing Strategy |

## File Structure Plan

### Directory Structure

```
packages/dsh-plugin-shared/src/client/
├── behaviors/plugins-config-slot.ts        # 保留：按包槽注册器（唯一注册入口）
├── behaviors/plugins-settings-seat.ts      # 删除：聚合注册 + 卡序表 + 聚合 Tab 字典
├── settings/settings-card-shell.tsx        # 删除：聚合卡壳
├── settings/settings-card-shell.module.css # 删除：卡壳样式（15px 标题随之消解）
├── components/plugins-settings-tab.tsx     # 删除：聚合 Tab 容器
├── components/plugins-settings-tab.module.css # 删除
├── settings/settings-field-row.tsx         # 保留：本批不改（D-04 另立）
├── settings/boolean-only-settings-card.ts  # 新建：布尔单行配置卡工厂（git-worktree / prompt-hub 共用）
├── contracts/config-scope.ts               # 新建：配置作用域结构面（快照 / 写操作 / scope 四类型）
├── contracts/slot-names.ts                 # 修改：删旧子槽常量
├── components/classes.ts                   # 修改：删卡壳 / Tab 的类导出
└── contracts/css-modules.d.ts              # 修改：删两份模块声明

packages/dsh-ui-plus/src/client/components/settings/
├── ui-plus-fields.ts                       # 新建：两项字段规格
├── ui-plus-settings-card.tsx               # 改：卡面换 ConfigCardProps + 字段行
└── register.ts                             # 改：改调 registerBundleConfigPage

packages/dsh-prompt-hub/src/client/components/settings/
├── fields.ts                               # 新建：一项字段规格
├── prompt-hub-settings-card.tsx            # 改：卡面换布尔单行卡工厂
└── register.ts                             # 改：改调 registerBundleConfigPage
```

> 其余包沿用既有目录：cost-panel 的 `src/routes/state.ts` 与 `src/index.ts`、figma-mcp 的 `src/client/components/settings/figma-mcp-settings-card.tsx` 与 `src/index.ts`、session-notification 的 `src/client/index.ts`，以及各包的 `*.module.css`（取值收敛）。

### Modified Files

- `packages/dsh-plugin-shared/src/client/index.ts` — 删聚合入口、卡壳类型 / 组件、Tab 容器的转出；保留按包槽与字段行面，并转出新增的 `createBooleanOnlySettingsCard` 与 `config-scope` 四类型。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 删 `heaven.plugins.settings.item` 与聚合 Tab 槽常量（旧子槽名在源码面的唯一真源随之消失）。
- `packages/dsh-plugin-shared/src/client/contracts/css-modules.d.ts`、`components/classes.ts` — 删两份模块的声明与哈希类导出。
- `packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts` — 共享样式真源由三份改一份（只剩 `setting-row.module.css`）。
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts` — 槽名快照与断言同步。
- `packages/dsh-ui-plus/src/client/index.ts` — 注册 effect 改调新入口；删座位包装与旧 Tab import。
- `packages/dsh-ui-plus/src/client/i18n/index.ts` — 新增启用字段常 / 假两态说明键（`zh` / `en` 同集）；删随卡壳移除而失效的键。
- `packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.module.css` — 若只服务旧卡壳则删除；若有自有声明按需求 5 收敛。
- `packages/dsh-prompt-hub/src/client/index.ts`、`i18n/index.ts` — 同上（单字段）。
- `packages/dsh-cost-panel/src/index.ts` — `apply` 改用 `ConfigSchema.parse(config ?? {})`。
- `packages/dsh-cost-panel/src/behaviors/config.ts` — 删 `defaultConfig` 导出；`CONFIG_DEFAULTS` 保留为客户端字段默认值真源。
- `packages/dsh-cost-panel/src/routes/state.ts` — `/state` 改调 `buildInstanceViews`，JSDoc 收敛为实际调用关系。
- `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css`、`src/client/components/settings/route-panel.module.css` — 删 `:root` 内的字号阶梯与圆角刻度（`--dcp-fs-*` / `--dcp-radius*`），使用点收敛到宿主六档；配色、阴影、字体、间距与侧栏实测尺寸仍在本文件镜像。
- `packages/dsh-figma-mcp/src/index.ts`、`src/behaviors/config.ts` — 同 A10 口径。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` — 增加保存落定与启用切换后的状态重拉（照 `dsh-open-design-mcp` 的 `wasSaving` 范式）。
- `packages/dsh-figma-mcp/src/client/components/settings/card-api.ts` — 实现不改；新增 `readBridgeStatus` 的直接断言用例。
- `packages/dsh-session-notification/src/client/index.ts` — `LocaleNamespaceMap` 的键改由 `NS` 推导。
- 各包 `*.module.css`（git-worktree、open-in-editor、open-design-mcp、session-notification、ui-plus、prompt-hub）— 需求 5 的取值收敛。
- 九个包的 `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/<包>.md`；根 `README.md`；`docs/limits/plugin-shared.md` — 版本 lockstep 与口径改写。

### Deleted Files

- `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts`
- `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` 与其 `.module.css`
- `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.tsx` 与其 `.module.css`
- `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts`
- `packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx`、`settings-card-shell-path.spec.tsx`
- `packages/dsh-plugin-shared/tests/client/components/plugins-settings-tab.spec.tsx`
- 末两包的座位包装组件与其专属测试用例（并入改写后的卡面测试）

## System Flows

### 配置页渲染与保存

```mermaid
sequenceDiagram
    participant Host as 宿主插件页
    participant Reg as registerBundleConfigPage
    participant Page as PluginConfigPage
    participant Card as 包配置卡
    participant Row as SettingsFieldRow
    participant Model as SettingsFormModel
    Host->>Reg: 槽声明后 inject plugins.bundle.config
    Reg->>Reg: configForms.get(namespace) 造 scope 与 model
    Reg-->>Host: 注册项 key=包名 locale=NS
    Host->>Page: 渲染 view=page t
    Page->>Card: state actions t 派生成卡 props
    Card->>Row: 逐字段规格 value 已保存值 text 草稿
    Row-->>Card: 控件 说明位 常驻恢复默认
    Card->>Model: actions.edit 只改草稿
    Host->>Model: 点保存走 SettingsForm 底部行
```

关键决策：注册期只造一次 scope / model（`bind` 只由 `dispose()` 清）；卡不接触宿主注入面；保存入口唯一。

### figma-mcp 状态读数重拉

```mermaid
sequenceDiagram
    participant Card as 配置卡
    participant Api as FigmaMcpCardApi
    Card->>Api: 挂载 readBridgeStatus 第 1 次
    Card->>Card: 观察 state.saving 由真转假
    Card->>Api: 保存落定 readBridgeStatus
    Card->>Card: 启用字段 onEdit
    Card->>Api: 启用切换 readBridgeStatus
    Card->>Api: 点测试 runProbe
    Note over Card,Api: 测试结果与状态读数互不回填
```

豁免：本包无清除动作，清除后重拉子句不适用（`R-2-CL-CFG-17` 同类例外）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| -------- | --------- | ------------ | ------------ | ------- |
| 1（1.1–1.7） | ui-plus 配置页入包详情页 | UiPlusFields、UiPlusSettingsCard、registerBundleConfigPage | ConfigFieldSpec、ConfigCardProps | 配置页渲染与保存 |
| 2（2.1–2.6） | prompt-hub 配置页入包详情页 | PromptHubFields、PromptHubSettingsCard | ConfigFieldSpec、ConfigCardProps | 配置页渲染与保存 |
| 3（3.1–3.6） | 启用为假说明位 | UiPlusSettingsCard、ui-plus 字典 | hintKey 取词通道 | 配置页渲染与保存 |
| 4（4.1–4.5） | 聚合层退役 | 共享包删除面、两张卡注册点 | client 导出面 | — |
| 5（5.1–5.5） | 字号与圆角落档 | 各包 `*.module.css` | `R-2-CL-DESIGN-9` / `-10` | — |
| 6（6.1–6.4） | 命名空间单一常量 | session-notification `client/index.ts` | `LocaleNamespaceMap` 键推导 | — |
| 7（7.1–7.4） | 默认值只由 schema 承载 | cost-panel / figma-mcp `apply` | `ConfigSchema.parse` | — |
| 8（8.1–8.5） | 逐实例投影单一来源 | cost-panel `routes/state.ts` | `buildInstanceViews` | — |
| 9（9.1–9.5） | figma 状态读数重拉 | figma 配置卡 | `state.saving` 观察 | figma 重拉 |
| 10（10.1–10.4） | 桥档读数直接断言 | figma `card-api.ts` 与用例 | `readBridgeStatus` | figma 重拉 |
| 11（11.1–11.4） | 两屏运行期界面 | ui-plus 徽章、prompt-hub 浮层 | 宿主槽位与组件 | — |
| 12（12.1–12.5） | 版本 lockstep 与文档 | 九包版本点位、根 README、limits | — | — |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| ----------- | -------------- | -------- | ------------ | ---------------------------- | ------------ |
| UiPlusFields | ui-plus / 数据 | 两项字段规格（下拉 + 布尔） | 1, 3 | CONFIG_DEFAULTS（P0） | State |
| UiPlusSettingsCard | ui-plus / UI | 字段行布局、启用假态说明、草稿动作 | 1, 3 | SettingsFieldRow（P0）、t（P0） | State |
| PromptHubFields | prompt-hub / 数据 | 一项布尔字段规格 | 2 | CONFIG_DEFAULTS（P0） | State |
| PromptHubSettingsCard | prompt-hub / UI | 单字段行与草稿动作 | 2 | SettingsFieldRow（P0）、t（P0） | State |
| registerBundleConfigPage | 共享 / 装配 | 包名 + 命名空间 + 字段表 + 卡 → 槽注册 | 1, 2, 4 | configForms（P0）、slots（P0） | 已有 |
| FigmaMcpCardApi | figma / 数据 | 状态读数与探测取数 | 9, 10 | fetch（P0） | Service |
| CostPanelStateRoute | cost-panel / 服务端路由 | `/state` 与 `/refresh` 共用投影 | 8 | buildInstanceViews（P0） | API |

### ui-plus 客户端

#### UiPlusFields

| 字段 | 细节 |
| ------- | -------- |
| Intent | 声明 ui-plus 两项配置：徽章档位（有限集合、三值）与启用（布尔） |
| Requirements | 1.2, 1.5, 3.4 |
| 契约 | State |

```typescript
// packages/dsh-ui-plus/src/client/components/settings/fields.ts
export const UIPLUS_FIELDS: readonly ConfigFieldSpec[]
```

- 前置条件：`CONFIG_DEFAULTS`（`src/shared/config.ts`）是两项默认值的唯一来源，字段表引用它而不是另写字面量。
- 后置条件：表内每条都带 `field`、`labelKey`，`enabled` 带常态 `hintKey`；下拉的 `options` 三值与 `ConfigValues.modelBadge` 的联合类型逐字一致。
- 不变量：字段表只携带取词键，不出现成品文案（`R-2-CL-CFG-14`、`R-1-CL-I18N`）。

#### UiPlusSettingsCard

| 字段 | 细节 |
| ------- | -------- |
| Intent | 把字段表逐行渲染成共享字段行，并按草稿切换启用字段的说明文案 |
| Requirements | 1.1–1.6, 3.1–3.6 |
| 契约 | State |

```typescript
export function UiPlusSettingsCard(props: ConfigCardProps): JSX.Element
```

- 前置条件：传进来的 `state.value` 是已保存取值，`state.field(field).text` 是草稿文本。
- 后置条件：布尔行的 `onEdit` 把 `'true' | 'false'` 还原成布尔再交 `actions.edit`；下拉行原样交字符串；复位交 `actions.reset`。
- 说明位规则：取该行**草稿文本**，为 `'false'` 时用假态 `hintKey`（含「工具未注册给模型」与「把启用字段打开并保存」），否则用常态 `hintKey`。不改共享字段行。
- 不变量：卡内不出现卡头、版本行、保存键、覆盖徽章；不自持 settings scope、不写盘。

#### register（ui-plus / prompt-hub）

```typescript
ctx.effect(() =>
  registerBundleConfigPage(ctx, {
    packageName: PLUGIN_NAME,
    namespace: NS,
    fields: UIPLUS_FIELDS,
    card: UiPlusSettingsCard,
  }),
)
```

- 前置条件：`PLUGIN_NAME` 是 npm 包名，`NS` 是配置命名空间（两者不同名）。
- 后置条件：注册项 `{ name, key: packageName, locale: NS }`，不带 `order`。
- 不变量：同一 ctx 重复注册幂等；删除座位包装组件后，卡直接吃 `ConfigCardProps`。

#### PromptHubFields / PromptHubSettingsCard

- 单条布尔字段（`promptButtonEnabled`），卡只有一行；其余契约与 `UiPlusSettingsCard` 同形（字段表驱动、无卡头、无保存键）。

### session-notification 客户端

#### LocaleNamespaceMap 键推导

```typescript
import { NS } from './i18n/index.ts'
declare module '…' {
  interface LocaleNamespaceMap {
    [NS]: NotificationsKey
  }
}
```

- 后置条件：命名空间值在包内只由 `i18n/index.ts` 的 `NS` 承载；`declare module` 的键不再抄第二份字面量。
- 不变量：`zh` / `en` 字典注册与取词路径不变；类型面键随 `NS` 变化。
- 兜底：若计算属性键在被增强模块的声明面不可用，改用「字面量键 + `satisfies` 收窄 + 用例断言键等于 `NS`」，并在回执写明采用哪条。

### cost-panel 服务端

#### 组合入口默认值面

```typescript
export function apply(ctx: Context, config?: Config): void {
  const cfg = ConfigSchema.parse(config ?? {})
  …
}
```

- 后置条件：默认值只由 schema 的 `.default(...)` 承担；`behaviors/config.ts` 不再导出 `defaultConfig`；`CONFIG_DEFAULTS` 仍是客户端字段默认值的真源，schema 引用它，两者不构成第二份声明。
- 不变量：宿主未传 config 时行为与现状一致（工具注册、读数、配置页默认取值）。

#### CostPanelStateRoute

```typescript
export function buildInstanceViews(
  instances: readonly Instance[],
  deps: StateDeps,
  active?: ReadonlySet<string>,
): InstanceView[]
```

- 后置条件：`/state` 与 `/refresh` 都调用本函数；两端口下发的 `instances` 逐字段相等；JSDoc 写实际共用关系。
- 不变量：`broken` 在两处的下发条件与现状一致（`active` 缺席时不下发）。

### figma-mcp 客户端

#### 状态读数重拉

- 触发点三处：挂载一次、`state.saving` 由真转假一次、启用字段 `onEdit` 一次。
- 后置条件：每次取回的读数进入状态段；测试结果只更新测试结果区，不回填状态段。
- 不变量：本卡无清除动作；重拉失败按既有 fail-open 落「未知态」，不抛错。
- 用例读数：`api.calls.status` 按「挂载 1 + 保存 1 + 启用 1」递增。

#### FigmaMcpCardApi.readBridgeStatus

- 直接断言面：成功返回快照；错误信封返回 `null`；网络异常 / 非 JSON 返回 `null`。
- 结构异常（合法 JSON 但缺 `state`、字段类型不符、`state` 在四态闭集外）：取数面不做形状校验，原样下发；卡面 `bridgeStatusBranchOf` 的默认分支落灰档「未知」，断言落在该分支，不新增校验代码。
- 断言不依赖真实桥进程，`fetch` 用测试替身。

### 共享包删除面

- 删 `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `PLUGINS_SETTINGS_TAB_ID` / `PLUGINS_SETTINGS_CARD_ORDER` / `PLUGINS_SETTINGS_ITEM_SLOT` / `SettingsCardShell` 及其类型 / `PluginsSettingsTab` 与聚合 Tab 字典。
- 保留：`registerBundleConfigPage`、`SettingsFieldRow`、`ConfigFieldSpec`、`ConfigCardProps`、宿主字段类相关面。
- `shell-css-consistency.spec.ts` 的 `SHARED_MODULES` 由三份改一份（D-04 另立时再加一份到两份）。

### 客户端样式面（需求 5）

- 先删包内私有字号与圆角刻度再改使用点：`dsh-cost-panel` 的 `:root` 内 `--dcp-fs-*` 阶梯与 `--dcp-radius*` 形状两族整族移除，使用点改为宿主档位 / 宿主变量；配色、阴影、字体、间距与侧栏实测尺寸仍留在该块（它们不是字号 / 圆角刻度，且本包的样式表是插件内唯一必然注入的一份）。
- 其余包按 `R-2-CL-DESIGN-9` / `-10` 的档位集合就近收敛；承担配置项标签的文本落该条指定的正文档位，徽章 / 浮层等运行期文本按元素语义取档。
- 胶囊与圆点不自行声明圆角，交给宿主 `Tag` / `Pill` / `Switch` / `StateDot`；包内原先自持的胶囊声明删除。
- 判据：`packages/*/src` 全部 client 样式表的字号与圆角**解析后**取值落在档位集合内，档位外零命中；不用包内新刻度替代宿主档位。

## Error Handling

### Error Strategy

- **命名空间不可用**：注册器在注册期没有 `configForms` 时整页面缺席，`PluginConfigPage` 按字段默认值成页、不渲染保存行（既有行为，本批不改）；两包须复用该分支，不另造兜底。
- **保存失败**：失败文案由宿主 `SettingsForm` 渲染在保存键左侧；卡不渲染第二份错误行。
- **草稿非法**：下拉只收登记过的枚举值、布尔只收 `true` / `false`；非法草稿阻塞保存，复位按钮保持可点（共享字段行既有语义）。
- **读数失败**：figma 状态读数 fail-open 成 `null`，状态段落「未知态」并给动作句；测试失败只改测试结果区。
- **迁移期不可读**：命名空间不变，已保存配置按同一 `NS` 读取；若某包注册项换了 `locale` 会丢文案，本批保持 `locale: NS`。

### Monitoring

不新增运行时监控；验收靠测试与静态扫描读数（见 Testing Strategy）。实机核对按 `docs/规范维护.md` 的立据流程在验证阶段补记。

## Testing Strategy

### 单元测试（按包）

- `dsh-plugin-shared`：槽名零命中（`slot-names.spec.ts` 改断言）、共享样式真源一份（`shell-css-consistency.spec.ts`）、client 桶不再导出聚合面（`index.ts` 断言）。
- `dsh-ui-plus`：卡渲染两行（下拉三选项 + 开关）、启用为假时说明位取假态键、`onEdit` 只改草稿（写入口 0 次）、复位按草稿判禁用、无覆盖徽章节点、文案全部命中字典。
- `dsh-prompt-hub`：单行渲染、开关形态、复位与草稿语义、文案命中字典。
- `dsh-session-notification`：命名空间字面量全包仅一处（扫描 + 类型键等于 `NS`）、字典注册仍生效。
- `dsh-cost-panel`：`apply` 不再引用 `defaultConfig`（源码扫描）、未传 config 时行为等价、`/state` 与 `/refresh` 的 `instances` 逐字段相等。
- `dsh-figma-mcp`：`readBridgeStatus` 直接断言（成功 / 错误信封 / 异常 / 非 JSON）、状态计数「1 + 1 + 1」、启用切换后重拉、测试不回填状态。

### 集成测试（跨组件）

- 注册点包装：以宿主注入面快照渲染注册点组件，断言槽 key = 包名、`locale` = `NS`、字段表驱动出两包各自的字段行。
- 两端口等价：同一份实例数据分别经 `/state` 与 `/refresh` 组装，断言实例数组逐字段相等。
- 聚合面缺席：全仓 `packages/**` 对 `registerPluginsSettingsCard`、`heaven.plugins.settings.item` 的命中为 0。

### E2E / 实机判据（验证阶段）

- 插件列表 → 两包详情页：配置节位置、字段数、下拉 / 开关形态、复位禁用态、保存行唯一、失败文案位置（SC-04 / SC-08 核对要点逐条）。
- 运行期两屏：徽章落位与独立开关、浮层落位 / 同宽 / 空态（SC-10 / SC-15 核对要点逐条）；取值收敛后字号 / 圆角在真实渲染里落档。

### 静态扫描（验收口径）

- 字号 / 圆角：`grep -rhoE 'font-size: ?[0-9.]+px' packages/*/src/client/**/*.module.css | sort | uniq -c` 与同法换 `border-radius`，档位外计数为 0；包内字号 / 圆角刻度（`--dcp-fs-*` / `--dcp-radius*`）声明为 0。
- 旧子槽：`grep -rn 'heaven\.plugins\.settings\.item' packages docs/limits README.md`，除 `docs/standards/**` 与 `历史计划归档` 沿革外为 0。
- 版本：`grep -rn '<旧版本>' <各包> docs/limits README.md`，lockstep 点位零残留。

## Migration Strategy

- 一次提交内顺序：① 两包字段表 + 卡面 + 注册点改新入口；② 删共享包聚合面并同步桶导出 / `classes.ts` / CSS 守卫；③ 删旧测试、改卡面测试；④ 债务与取值收敛；⑤ 版本与文档。
- 回滚触发：包级 `test` 或 `typecheck` 在删共享面后仍红且不属于「承接票未落」的既有中间态 → 回退该包到聚合面版本，分两步重做。
- 校验检查点：每步后 `pnpm -C packages/<包> test`；收尾跑一次全量门禁与 `check:repo`；构建产物 `lib/**` 里旧导出与旧槽名复核归零。

### 版本与文档（需求 12）

| 包 | 现版本 | 新版本 | 理由 |
| --- | --- | --- | --- |
| dsh-ui-plus | 0.5.0 | 0.6.0 | 配置页形态与说明位变更 |
| dsh-prompt-hub | 0.1.0 | 0.2.0 | 配置页形态变更 |
| dsh-plugin-shared | 0.3.1 | 0.4.0 | 删除聚合面导出（破坏性） |
| dsh-cost-panel | 0.13.0 | 0.14.0 | 组合入口与端点组装变更 |
| dsh-figma-mcp | 0.5.0 | 0.6.0 | 重拉时机与读数断言面变更 |
| dsh-session-notification | 0.8.0 | 0.9.0 | 命名空间承载方式变更 |
| dsh-git-worktree | 0.15.0 | 0.15.1 | 仅取值收敛 |
| dsh-open-in-editor | 0.13.0 | 0.13.1 | 仅取值收敛 |
| dsh-open-design-mcp | 0.2.0 | 0.2.1 | 仅取值收敛 |

## Risks and Mitigations

- **中间态红**：删共享导出与改两包引用必须同一次提交；若分票提交，包级测试会红且门禁拦截。缓解：按 Migration Strategy 的顺序压成一次提交，提交说明写明承接面。
- **构建产物残留**：`lib/**` 是 gitignored 的旧产物，安装到宿主会带旧槽名与旧导出。缓解：收尾 `pnpm -r build` 后重跑静态扫描。
- **守卫面时序**：D-04 另立 spec 会把共享 CSS 从一份扩到两份。缓解：本批做 3 → 1，D-04 的任务卡写明从 1 起算。
- **说明位文案与稿子**：稿子只有常态说明。缓解：文案属行为面，逐条进字典；稿子差异登记 `docs/todo/`，不阻塞本批。
- **宿主未核面**：D-01 与 C-04 不在本批，验证阶段只能到组件级与静态面；如实记 `MANUAL_VERIFY_REQUIRED`，不宣称全绿。


