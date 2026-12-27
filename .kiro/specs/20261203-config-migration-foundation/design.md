# 设计文档：20261203-config-migration-foundation

## Overview

本 spec 把三个重包（`dsh-cost-panel`、`dsh-open-design-mcp`、`dsh-session-notification`）的配置页从共享包的聚合 Tab 迁到宿主按包配置槽，并先把共享包改成「宿主按包槽注册器 + 宿主字段行」这一形态。迁移后配置页渲染在包详情页的描述之后、条目列表之前，字段改用宿主字段体系，每项带常驻「恢复默认」，写入走草稿加单个保存。

**Purpose**：向装插件的用户交付「配置落在自己插件的页面上、形态与宿主一致」的体验。
**Users**：装插件的用户（配置）、本仓维护者（新增包时按同一套注册器接槽）。
**Impact**：共享包从「聚合 Tab + 自建子槽 + 自有字段样式」改为「按包槽注册器 + 宿主字段行」；聚合 Tab 与席位模块保留到末批，只为其余五个包继续服务。

### Goals

- 三包配置页落 `plugins.bundle.config`，key 取包名，页内不再出现卡序与聚合注册点。
- 字段、复位、写入模型、状态段、文案来源按 `R-2-CL-CFG-` 族对齐；每个配置项带常驻「恢复默认」，页面不出现覆盖徽章。
- 已装用户的配置零搬迁即可读到。
- 三包随包版本号与文档点位同步。

### Non-Goals

- 其余五个包的迁移，以及聚合 Tab、`plugins-settings-tab.tsx`、`plugins-settings-seat.ts` 的删除。
- 改 `docs/standards/` 的条款；实现与条款不一致时按条款画并登记 `docs/todo/`。
- 改宿主 DSH 的槽、组件与门禁。
- 成本面板实例数据的模型改造与读数链路（`route` / `quota`），只改渲染归属与字段形态。

## Boundary Commitments

### This Spec Owns

- 共享包的按包槽注册器与字段行组件（新增面），以及三包注册点从聚合函数切到按包槽的改造。
- 三包配置页的视图层：字段形态、复位按钮、草稿与单保存、状态段、文案取词。
- 三包配置项与宿主配置命名空间之间的映射：**命名空间沿用 profile 条目 id，槽 key 取包名**，映射只出现在注册点。
- 成本面板运行期界面的渲染归属：侧栏条留在 `sidebar.footer.action`，实例详情与新增实例都走宿主 `Modal`。
- 三包各自的版本号与五处文档点位（外加根 `README.md` 的 cost-panel 卡头举例）的 lockstep。

### Out of Boundary

- 聚合 Tab 组件、席位模块、`PLUGINS_SETTINGS_CARD_ORDER` 的去留——它们必须活到最后一个包迁完，本 spec 只停止在新路径上引用它们。
- 其余五包的设置卡：不碰其文件，不改其注册点。
- 宿主槽与组件的实现、宿主的屏障渲染与生命周期语义。
- `docs/standards/**` 的条款文本、`scripts/**` 的判据实现。
- 成本面板的实例 CRUD 协议（`POST/PATCH/DELETE /instances`）与 store 结构。

### Allowed Dependencies

- 宿主导出面：`@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsForm`、`SettingsValueField`、`SettingsSecretField`、`SettingsFormModel`、`settingsNumberField`、`settingsTextField`、`Button`、`Switch`、`Checkbox`、`Input`、`Tag`、`StateDot`、`Modal`。
- 宿主服务：`ctx.configForms`（`get` / `describe`）、`ctx.slots`（`inject` / `register`）、`ctx.locale`。
- 共享包现有面：`SHELL_TEXT_ZH`、`registerPluginLocale`、`SettingsScopeFace`。
- 不得依赖：跨包 value import 宿主的 CSS Module（打包门禁会拒）；聚合注册函数在新注册点出现。

### Revalidation Triggers

- 宿主 `PluginConfigViewProps` 开始向 `plugins.bundle.config` 注入 `form`（本设计的自建 model 可回收）。
- 宿主 `SettingsValueField` 增加「常驻复位 + 独立禁用」形态，或导出字段类映射。
- 宿主槽生命周期改为「行关闭后条目保留」——需求 7.5 的可满足面会从组件级升到全链路。（2026-12-06 作废：需求 7.5 已随降标准删除，不再要求行停用后配置区可渲染；宿主槽生命周期不再是本仓的等待项。）
- 共享包按包槽注册器的签名变化（三包注册点与测试需同步）。
- profile 条目 id 与包名解耦规则变化（`cordis.patch.yml` 条目命名）。

## Architecture

### Existing Architecture Analysis

- 现状是「共享包做聚合」：`SettingsCardShell` 提供折叠壳与 scope 写入三路由，`SettingRow` 提供自建字段行，各卡自绘按钮、徽章与保存行；注册走 `registerPluginsSettingsCard(ctx,{id,order,localeNs,scope,card,tab})`，注入面固定 `{scope}`，子槽 `heaven.plugins.settings.item` 由先到的包代声明。
- 既有领域边界：卡只按 props 面读数据；`scope` 是「读快照 + 订阅 + 写」的能力面；壳持有的写入三路由（`set` → `mutate` → 私有 write）是旧写入模型的产物。
- 必须保持的集成点：各包的配置命名空间常量（profile 条目 id）、`SHELL_TEXT_ZH` 的通用层文案、聚合 Tab 对剩余五包的服务。
- 要绕过/回收的技术债：自建字段样式（`.row` / `.title` / `.desc` 与各卡 `.badge`）、即时写模型、卡序常量表。

### Architecture Pattern & Boundary Map

选定模式：**注册点适配器 + 共享字段行**。配置页的「注册与取数」集中在一个适配器里，「字段渲染与复位」集中在一个共享组件里，各包只声明自己的字段规格与业务块（实例卡、解析预览、测试区）。

```mermaid
graph TB
    subgraph Host[宿主]
        SlotReg[slots.inject]
        BundleSlot[plugins.bundle.config]
        ConfigForms[configForms 服务]
        Primitives[ui-primitives 组件与 SettingsFormModel]
    end
    subgraph Shared[dsh-plugin-shared]
        Binder[bundle-config-page 注册器]
        FieldRow[settings-field-row 字段行]
        ResetBtn[settings-reset-button 复位按钮]
        LegacySeat[旧的聚合席位 保留到末批]
    end
    subgraph Pkg[三个包]
        CostCard[cost-panel 配置卡]
        OdCard[open-design-mcp 配置卡]
        NotifyCard[session-notification 配置卡]
    end
    SlotReg --> Binder
    BundleSlot --> Binder
    ConfigForms --> Binder
    Primitives --> Binder
    Binder --> CostCard
    Binder --> OdCard
    Binder --> NotifyCard
    CostCard --> FieldRow
    OdCard --> FieldRow
    NotifyCard --> FieldRow
    FieldRow --> ResetBtn
    LegacySeat -.未迁移五包.-> SlotReg
```

**Architecture Integration**：

- 选定模式：适配器（注册点）+ 展示组件（字段行）。理由：宿主的注入面与我们的卡 props 面必须在注册点翻译（`R-2-CL-CFG-4`），而字段几何与复位必须单点实现（`R-2-CL-CFG-8` / `-14`）。
- 领域边界：注册器管「谁注册、用什么 key、从哪个命名空间取数、注入什么」；卡管「有哪些字段、怎么呈现、业务块怎么排」；字段行管「一行的标签、控件、说明、复位」。
- 保留的既有模式：卡只按自有 props 面读数据；`scope`/model 不外泄给卡；`SHELL_TEXT_ZH` 通用文案合并。
- 新组件的理由：`bundle-config-page` 是新边界（宿主槽 → 卡 props 的翻译层，三包共用）；`settings-field-row` 是新边界（宿主组件 → 带常驻复位的字段行）。
- Steering 符合度：依赖方向为 shared ← 包，包不反向依赖；类型显式，无 `any`。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 | React + TypeScript（仓内既有） | 配置页与运行期界面 | 无新增依赖 |
| 宿主组件 | `@deepseek-ai/dsh-client-ui-primitives`（既有版本） | 字段、表单、按钮、开关、徽章、弹窗 | 只取导出面，不 import CSS |
| 宿主服务 | `configForms` / `slots` / `locale` | 配置读写、注册、取词 | `configForms` 需在 `inject` 声明 |
| 数据 / 存储 | 宿主插件配置对象（`settings.yaml` 经宿主） | 配置值 | 命名空间沿用 profile 条目 id |
| 构建 / 门禁 | tsdown client 打包、vitest、`pnpm check:all` | 验证 | 跨包 value import 被门禁拒 |

## File Structure Plan

### Directory Structure

```
packages/dsh-plugin-shared/src/client/
├── contracts/slot-names.ts                 # 改：补 PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'
├── behaviors/plugins-config-slot.ts        # 新：按包槽注册器；命名空间→槽 key 映射；model 构建
├── settings/plugin-config-page.tsx         # 新：注册点包装组件，注入面 {view, form?} → 卡自有 props
├── settings/settings-field-row.tsx         # 新：一行字段 = 宿主 SettingsValueField + 常驻复位按钮
├── settings/settings-reset-button.tsx      # 新：常驻复位文字按钮，按「取值是否等于默认」禁用
├── settings/config-field-specs.ts          # 新：字段规格类型、默认值登记、取值比较
├── settings/settings-field-row.module.css  # 新：只放行内布局与复位按钮的 token 样式
└── index.ts                                # 改：导出新面；旧的聚合导出一个不删（末批才删）
```

包内结构沿用各包现有 `src/client/components/settings/` 目录，只改文件内容，不新建目录。

### Modified Files

**共享包**

- `contracts/slot-names.ts` — 新增按包槽名常量，旧子槽常量保留。
- `behaviors/plugins-config-slot.ts`（新）— `registerBundleConfigPage(ctx, options)`：构造 `SettingsFormModel`、包装 `PluginConfigPage`、`slots.inject` 到 `plugins.bundle.config`，key 取包名，注册项不带 `order`。
- `settings/plugin-config-page.tsx`（新）— 判 `view === 'summary' | 'page'`，把 model 的 `state` / 动作 / `t` 组装成卡的自有 props；`view === 'summary'` 时只渲染一行摘要。
- `settings/settings-field-row.tsx`（新）— 渲染宿主 `SettingsValueField`（`overridden: false`）与同级复位按钮；持有 `id` 与标签关联。
- `settings/settings-reset-button.tsx`（新）— 宿主 `Button` variant `ghost` size `sm`，文案由调用方传宿主词典的「恢复默认」。
- `settings/config-field-specs.ts`（新）— 字段规格（形态、默认值、枚举值域）与 `isAtDefault` 比较；`SettingsFieldSpec` 的 `format` / `parse` 由它产出。
- `index.ts` — 导出上述新面；`registerPluginsSettingsCard`、`PluginsSettingsTab`、`PLUGINS_SETTINGS_CARD_ORDER` 保持导出。

**dsh-cost-panel**

- `src/client/components/settings/register.ts` — 从聚合函数切到 `registerBundleConfigPage`；移除 `order` 与 `PLUGINS_SETTINGS_CARD_ORDER` 引用；注入 `configForms`。
- `src/client/components/settings/cost-panel-settings-card.tsx` — props 面改为注册点给的 `{ state, actions, t }`；刷新频率走字段行；分组标题按 CFG-13 门槛处理；保存行由宿主 `SettingsForm` 渲染。
- `src/client/components/settings/config-provider-card.tsx` — 实例卡内的字段换字段行；限制模式段控改下拉；状态点改宿主 `StateDot`。
- `src/client/components/settings/add-provider-dialog.tsx` — 内联 `.card` 改为宿主 `Modal`，显式门户到 frame 根。
- `src/client/components/panels/instance-dialog.tsx` — 自绘 `role="dialog"` sheet 改为宿主 `Modal`（用 headless / className 保留稿件的 sheet 版式），门户到 frame 根；`Esc` 出口与遮罩点击关闭不退化。
- `src/client/components/settings/*.module.css` — 删字段类、徽章类、按钮类，只留布局。
- `src/client/index.ts` — 确认 `configForms` 在 `inject` 清单里。

**dsh-open-design-mcp**

- `src/client/components/settings/register.ts` — 切槽、去 `order`。
- `src/client/components/settings/open-design-mcp-settings-card.tsx` — 三段（参数 → 验证 → 状态）顺序固定、无段标题；保存只写 `rawConfig`；启用字段独立成行带说明；状态徽章改宿主 `Tag`、状态点改 `StateDot`；底部保存行由宿主 `SettingsForm` 渲染。
- `src/client/components/settings/card-model.ts` — `badgeOf` / `summaryOf` 保留四档映射，`BadgeTone` 五名到四档不变；容器不持草稿副本（草稿只由 `state.field(field).text` 提供），测试入参由卡取该字段面。
- `src/client/components/settings/card-api.ts` — `postTest` 接受草稿原文作为请求体，无参数时保持空体。
- `src/routes/test.ts` — `POST /test` 按请求体的草稿值探测（无请求体回退已保存配置）；草稿不可解析回 400 `draft-invalid` 且不改配置。契约见「dsh-open-design-mcp 配置卡」节。
- `src/client/components/settings/*.module.css` — 删字段、徽章、按钮类。

**dsh-session-notification**

- `src/client/components/settings/register.ts`（或 `client/index.ts` 的注册段）— 切槽、去 `order`。
- `src/client/components/settings/notifications-section.tsx` — 音量滑块改数字输入（0–100，越界不进草稿）；三行事件改字段行；试听、上传、清除留在字段区的操作位。
- `src/client/components/settings/*.module.css` — 删字段与按钮类。

**版本与文档（三包各一组）**

- 版本声明点位：三包一律 `src/version.ts`（实测三包均无 `src/client/plugin-meta.ts`，版本字面量只在 `src/version.ts` 的 `definePluginVersion` 调用里）。五处 = `packages/<pkg>/package.json`、`packages/<pkg>/src/version.ts`、`packages/<pkg>/tests/version.spec.ts`、`packages/<pkg>/README.md`、`docs/limits/<短名>.md`（文件名为包短名，如 `cost-panel.md`）；第六处「根 `README.md`」只有 cost-panel 的卡头举例一位（现 `v0.11.0`），另两包无展示位。
- `docs/todo/20261203-配置页迁移差异.md`（新）— 登记配置页迁移的差异与待裁定项：首批十一项（停用态在实机不可达——行开关关闭后该包 `plugins.bundle.config` 条目随 browser half 一起消失，故 7.5 只能以组件级快照判定；宿主字段类无导出面；成本面板新增实例弹窗无稿节点；等）另加逐屏发现的两项（SC-13 带旧窗口位的失败态丢原因、本文件与标准的契约行漂移），四条未满足 AC 逐条有归属；文件内另附 `R-2-CL-CFG-16` 空值口径的待裁定项。

## System Flows

### 注册与首屏取数

```mermaid
sequenceDiagram
    participant Pkg as 包注册点
    participant Binder as registerBundleConfigPage
    participant Slots as ctx.slots
    participant Forms as ctx.configForms
    participant Page as PluginConfigPage
    participant Card as 包配置卡
    Pkg->>Binder: 包名, 命名空间, 字段规格, 卡组件
    Binder->>Forms: get 命名空间
    Binder->>Binder: new SettingsFormModel scope, 规格
    Binder->>Slots: inject plugins.bundle.config 注册
    Slots->>Page: view 与 form 均为 bundle 分支
    Page->>Page: 判 view 为 page 或 summary
    Page->>Card: state 动作 t 自有 props
```

注册点只传四个东西：包名（槽 key）、配置命名空间（profile 条目 id）、字段规格表、卡组件。命名空间与槽 key 的差异只在这一个函数里出现。

### 编辑、复位与保存

```mermaid
sequenceDiagram
    participant U as 用户
    participant Field as SettingsFieldRow
    participant Model as SettingsFormModel
    participant Form as 宿主 SettingsForm
    participant Forms as configForms scope
    U->>Field: 改一个字段
    Field->>Model: onEdit 写草稿
    Note over Model: 不写盘
    U->>Field: 点恢复默认
    Field->>Model: resetField 只改草稿
    U->>Form: 点保存
    Form->>Model: save
    Model->>Forms: mutate ops, baseline revision
    alt 保存失败
        Form->>U: 底部左侧失败文案
    end
```

保存单一入口是宿主 `SettingsForm` 的底部操作行；卡内不出现第二枚保存键，也不出现「放弃修改」。复位只改草稿：`SettingsFieldRow` 调 model 的 `resetField`，不直接调 `scope.mutate`。

### 配置命名空间解析

```mermaid
flowchart TD
    A[注册点取命名空间常量] --> B{configForms 有该命名空间}
    B -->|有| C[status ready 按已保存值渲染]
    B -->|无| D[status unavailable]
    D --> E[回退字段默认值并渲染范围说明]
    E --> F[非启用字段保持可编辑 不抛错]
```

`unavailable` 不是故障态而是「宿主未提供该命名空间」（宿主裁剪 ui-settings 或条目 id 变更），按需求 3.4 回退默认值并给出可修提示。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1–1.2 | 配置页落包详情页、不在聚合页重复 | `registerBundleConfigPage`、三包注册点 | `plugins.bundle.config` key=包名 | 注册与首屏取数 |
| 1.3 | 聚合 Tab 期间仍可用 | 旧 `ensurePluginsSettingsTab`（不改） | — | — |
| 1.4 | 两处取值同源 | 命名空间映射（一处） | `configForms.get(ns)` | 配置命名空间解析 |
| 2.1 | 经宿主按包槽注册、无卡序 | `registerBundleConfigPage` | 注册项不带 `order` | 注册与首屏取数 |
| 2.2 | 键名映射在注册点 | `PluginConfigPage` | `PluginConfigViewProps` → 卡 props | 注册与首屏取数 |
| 2.3 | 卡壳用宿主字段体系 | `SettingsFieldRow` | `SettingsValueField` | 编辑、复位与保存 |
| 2.4 | 不把两种注入面同时给卡 | `PluginConfigPage` | — | — |
| 3.1–3.2 | 旧配置仍读到、优先级 | 命名空间沿用 + `unavailable` 回退 | `configForms.get(ns)` | 配置命名空间解析 |
| 3.3 | 不删旧值 | 注册点不写 `unset` 整组 | `mutate` 只写编辑过的路径 | 编辑、复位与保存 |
| 3.4 | 旧值不可解析时回退默认并提示 | `PluginConfigPage` | `status === 'unavailable'` | 配置命名空间解析 |
| 4.1–4.5 | 每项带「恢复默认」、默认态禁用、只改草稿 | `SettingsResetButton`、`SettingsFieldRow` | `resetField` | 编辑、复位与保存 |
| 5.1–5.3 | 无覆盖徽章、只用复位表达偏离 | `SettingsFieldRow`（`overridden: false`） | — | 编辑、复位与保存 |
| 6.1–6.3 | 草稿 + 单个保存 + 失败文案左置 | 宿主 `SettingsForm` | `model.save()` | 编辑、复位与保存 |
| 7.1–7.3 | 两层启用开关、平级 | 三包的启用字段行 | `enabled` 只在草稿里 | 编辑、复位与保存 |
| 8.1–8.6 | 八形态、几何统一、标签在上 | `SettingsFieldRow`、`config-field-specs.ts` | 字段规格表 | — |
| 9.1–9.8 | open-design 三段、测试用草稿、四档状态 | open-design 配置卡、`card-model.ts`、`card-api.ts` | `postTest(body)` | — |
| 10.1–10.6 | cost-panel 运行期界面落位与同档 | 侧栏条注册、实例弹窗、新增弹窗 | `sidebar.footer.action`、宿主 `Modal` | — |
| 11.1–11.3 | 文案取自字典 | 三包 `i18n/index.ts` 与 `SHELL_TEXT_ZH` | `t(KEY)` | — |
| 12.1–12.3 | 凭据遮蔽 | `SettingsSecretField`、cost-panel 字段规格 | `SettingsSecretSpec` | — |
| 13.1–13.2 | 版本与文档 lockstep | 三包五处点位 + 根 README 卡头举例 | — | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| `registerBundleConfigPage` | 共享 / 注册层 | 把包接入 `plugins.bundle.config` 并造 model | 1, 2, 3 | `slots` P0、`configForms` P0 | Service |
| `PluginConfigPage` | 共享 / 注册层 | 宿主注入面 → 卡自有 props | 2, 3, 7 | 宿主 `SettingsForm` P0 | Props |
| `SettingsFieldRow` | 共享 / 展示层 | 一行字段 + 常驻复位 | 4, 5, 8, 12 | `SettingsValueField` 与 `SettingsSecretField` P0 | Props |
| `SettingsResetButton` | 共享 / 展示层 | 常驻复位文字按钮 | 4, 5 | 宿主 `Button` P1 | Props |
| `config-field-specs` | 共享 / 领域层 | 字段规格与默认值比较 | 4, 8, 12 | 无 | 类型 |
| 三包配置卡 | 包 / 展示层 | 各自的字段与业务块 | 1, 8, 9, 10, 11 | 上面三者 P0 | Props |

### 共享 / 注册层

#### registerBundleConfigPage

| 字段 | 细节 |
| --- | --- |
| Intent | 用一次调用完成「取 scope、造 model、包组件、注册到按包槽」 |
| Requirements | 1.1, 1.2, 2.1, 2.2, 2.4, 3.1, 3.2 |

**Responsibilities & Constraints**
- 持有「命名空间 → 槽 key」的唯一映射：槽 key 取 `packageName`，取数用 `namespace`。
- 负责在注册项里提供包装组件；注册项不带 `order` 或其它排序字段。
- 不读写配置值本身，只把 `scope` 交给 `SettingsFormModel`。

**Dependencies**
- 入向：包的 `src/client/index.ts` — 调用注册（P0）
- 出向：`ctx.slots.inject`（P0）、`ctx.configForms.get(ns)`（P0）
- 外部：`SettingsFormModel`（P0）

```ts
type ConfigSlotContext = {
  slots: { inject(name: string, cb: () => () => void): () => void }
  configForms?: { get<T>(ns: string): SettingsScopeLike<T> | undefined }
  locale?: unknown
}

type ConfigFieldKind = 'boolean' | 'select' | 'text' | 'number' | 'multiline' | 'readonly' | 'group'

interface ConfigFieldBase {
  kind: ConfigFieldKind
  /** 配置路径首段；group 形态没有 field。 */
  field?: string
  /** 完整配置路径，缺省 `[field]`；嵌套项（如 `a.b.enabled`）在这里登记。 */
  path?: readonly string[]
  /** 标签文案键，渲染期由按包配置页用注册项的 `t` 取词。 */
  labelKey: string
  /** 说明文案键，取词方式同上。 */
  hintKey?: string
  /** 叠加态：控件存在且禁用，并给出原因文案键。 */
  disabledReasonKey?: string
  /** 密钥模式命中时改走 SettingsSecretField。 */
  secret?: boolean
}

type ConfigFieldSpec =
  | (ConfigFieldBase & { kind: 'boolean'; defaultValue: boolean })
  | (ConfigFieldBase & { kind: 'select'; options: readonly { value: string; labelKey: string }[]; defaultValue: string })
  | (ConfigFieldBase & { kind: 'text'; defaultValue: string; placeholderKey?: string })
  | (ConfigFieldBase & { kind: 'number'; defaultValue: number; min?: number; max?: number })
  | (ConfigFieldBase & { kind: 'multiline'; defaultValue: string })
  | (ConfigFieldBase & { kind: 'readonly' })
  | (ConfigFieldBase & { kind: 'group' })

interface BundleConfigPageOptions {
  /** 槽 key，逐字等于 npm 包名。 */
  packageName: string
  /** 配置命名空间 = profile 条目 id，与槽 key 不同名。 */
  namespace: string
  fields: readonly ConfigFieldSpec[]
  card: ComponentType<ConfigCardProps>
}

declare function registerBundleConfigPage(ctx: ConfigSlotContext, options: BundleConfigPageOptions): () => void
```

- 前置条件：`packageName` 与 `namespace` 都是包内既有常量，不得在调用点现拼。
- 后置条件：注册项出现在 `plugins.bundle.config` 的 `packageName` 键下；返回 disposer。
- 不变量：同一包对该槽只注册一次；`namespace` 不随槽 key 变化。
- 字段规格不带任何一句成品文案：`labelKey` / `hintKey` / `options[].labelKey` / `placeholderKey` / `disabledReasonKey` 一律是字典键，由本页在渲染期用注册项的 `t` 取词，语言切换后随之更新（需求 11.1）。缺键时不把键名渲上屏。

#### 字段路径投影

宿主表单模型只认单段路径：`SettingsFormActions.edit(field)` 产出 `path: [field]` 的写入计划。而配置项可能是嵌套项（如 `completed.enabled`），需求 6.1 仍要求它「先攒草稿、点保存才写」。承接办法是注册期造一层投影 scope：

- 读：`getSnapshot()` 把按 `path` 的嵌套取值摊成模型可按字段名读取的字段面，`value` / `base` / `user` 三处同摊，`overridden` 才不会错判；`status` / `revision` / `writable` 原样透传。
- 写：`mutate(ops)` 把模型给出的单段 op 还原成登记的深路径 op，一次保存落地。
- 因此**卡看到的 `state.value` 是扁平叶值面**：嵌套项按字段名取到叶值，父对象不再可读；卡内读值一律按字段名取叶值。
- 深路径项与浅路径项可以同页混用；草稿、单保存、复位、越界阻塞的语义与浅路径项完全一致。

#### PluginConfigPage

- 判 `view`：`summary` 只渲染一行摘要（供宿主列表回退展示）；`page` 渲染整页。
- 把 model 派生为卡的自有 props：`state`（`status` / `value` / `writable` / `dirty` / `saving` / `failed` / `invalid` / `field(field)`）、`actions`（`edit` / `reset` / `save` / `test`）、`t`。
- `writable` 取宿主 `SettingsFormShell.writable`：只读部署下卡据此禁用编辑类控件。默认值回退分支没有宿主 shell，取真——取假会让整页控件禁用，与「不可用不等于只读」相悖（需求 3.4）。
- `state.value` 与 `state.field(f)` 是两个面，不互相替代：前者是已保存的叶值，后者是该字段的草稿态 `{ text, overridden, invalid }`（由注册期投影逐字段取宿主 `SettingsFormModel.field`，随草稿变化重建）。受控控件渲染草稿文本，否则编辑会被已保存值打回（需求 4.3、6.1）。
- 不早退：`status === 'unavailable'` 与「启用字段为假」都不返回 `null`（需求 3.4；「启用字段为假」的半句随需求 7.5 于 2026-12-06 降标准作废，保留为防御行为、不承担判定）。

```ts
interface ConfigCardState<T = Record<string, unknown>> {
  status: 'loading' | 'ready' | 'unavailable'
  value: T
  writable: boolean
  dirty: boolean
  saving: boolean
  failed: boolean
  invalid: boolean
  /** 该字段的草稿态；`text` 是控件要渲染的文本，`overridden` / `invalid` 随草稿走。 */
  field(field: string): { text: string; overridden: boolean; invalid: boolean }
}

interface ConfigCardActions {
  edit(field: string, value: unknown): void
  reset(field: string): void
  save(): void
  /** 只有带连接参数的包声明该方法。 */
  test?(): void
}

interface ConfigCardProps<T = Record<string, unknown>> {
  state: ConfigCardState<T>
  actions: ConfigCardActions
  t: (key: string, vars?: Record<string, string | number>) => string
}
```

### 共享 / 展示层

#### SettingsFieldRow

| 字段 | 细节 |
| --- | --- |
| Intent | 一个配置项 = 宿主字段组件 + 常驻复位按钮 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 8.1, 8.5, 8.6, 12.1 |

**Responsibilities & Constraints**
- 字段容器、标签、取值控件、说明一律由宿主 `SettingsValueField` / `SettingsSecretField` 渲染，`overridden` 固定 `false`（抑制宿主 badges 块，满足需求 5）。
- 复位按钮是本组件渲染的同级节点，常驻、`disabled = isAtDefault(spec, value)`；点击只调 `actions.reset(field)`。
- 只读展示形态（`kind: 'readonly'`）不渲染复位按钮，也不计入「字段标签数 = 复位按钮数」。
- 分组标题（`kind: 'group'`）只渲染标题节点，且由卡在字段数超过五个时使用。

```ts
interface SettingsFieldRowProps {
  spec: ConfigFieldSpec
  /** 已保存的取值：默认值比较与展示回退用。 */
  value: unknown
  /** 草稿文本：控件渲染它（缺省退回由 `value` 格式化的文本，调用方应显式传）。 */
  text?: string
  invalid?: boolean
  disabled?: boolean
  labels: { reset: string; invalid: string }
  onEdit(value: unknown): void
  onReset(): void
}
```

- 前置条件：`spec.kind !== 'group'`。
- 后置条件：渲染出的节点中，字段标签节点与复位按钮节点数量相等（只读项两边都不计）。
- 复位按钮的启用态按「草稿 vs 默认值」判（`isDraftAtDefault`），不按已保存取值判——否则编辑后按钮仍是灰色（需求 4.3）。
- 不变量：遮蔽字段的明文不出现在文本节点上；切换只改呈现不改草稿值。

#### SettingsResetButton

```ts
interface SettingsResetButtonProps {
  label: string
  disabled: boolean
  onClick(): void
}
```

- 文案由调用方从宿主词典取「恢复默认」；组件不内建文案。
- 形态固定为文字按钮（宿主 `Button` variant `ghost` size `sm`），不随取值偏离而出现或消失。

#### config-field-specs

- `isAtDefault(spec, value): boolean` — 按 `defaultValue` 逐字段比较，`undefined` 视同默认值。
- `toHostFieldSpec(spec): SettingsFieldSpec` — 产出宿主 model 要的 `format` / `parse`：`parse` 返回 `{kind:'set'}` 或 `{kind:'clear'}`，越界数字返回 `undefined`（不进草稿）。宿主 `SettingsFieldSpec` 只有 `field` / `format` / `parse` 三位、没有标签位，故本函数不收标签参数（复位按钮的文案在 `SettingsFieldRow` 侧）。
- 本模块不另出「保存路径全集」：编辑路径由宿主模型的写入计划给出（需求 3.3 的「只写编辑过的」由它保证），共享面不再维护第二份路径表。
- 路径换算只在这里：`fieldPathOf(spec)` 给出该字段的完整路径（`path` 缺省 `[field]`），供注册期的投影 scope 与字段行按名取叶值。

### 包 / 展示层

#### dsh-open-design-mcp 配置卡

- 三段顺序由渲染树文档顺序保证：参数段（原文编辑区 + 启用字段行）、验证段（测试按钮行 + 测试结果行）、状态段（宿主 `Tag` 徽章 + `StateDot` + 说明句），无段标题。
- 保存只写 `rawConfig`；启用字段走同一草稿模型，保存时只写「编辑过的 `enabled`」。
- 测试以编辑区草稿发起、失败只更新测试结果区、不写配置；请求体形态与服务端判定见下一条。
- **`POST /api/dsh-open-design-mcp/test` 的请求体契约**（任务 2.11；客户端半区 2.6 已发，本节补服务端半区）：
  - **请求体形态**：请求体 = 编辑区草稿的原文（即 `rawConfig` 的当前草稿文本），客户端以
    `content-type: application/json` 原样发出、不包信封；上限沿用共享包的 64 KiB（`content-length`
    超限回 413）。
  - **探测取哪一份**：有请求体时按请求体解析出的条目探测（配置未保存时测的就是草稿）；无请求体
    （空体）时回退已保存配置，行为与既有契约一致。
  - **错误面**：草稿不可解析（非法 JSON / 缺 `servers` / 缺本包条目 / 条目字段非法）回
    `400 draft-invalid`，不起探测、不改配置；探测失败（连不上、列工具失败、超时）仍是
    `200 + ok:false`（既有「探测失败也回 200」的契约不变）——只有请求体侧的错误才回 4xx。
    非回环 403、非 POST 405、超限 413 三项围栏不变。
  - **单一入口与零写入**：不新增第二套探测入口（同一条 `POST /test`、同一个 `probe` 依赖）；
    该路由的依赖面只有读数面与两个动作，没有配置写通道，探测路径零写入。
  - 请求体「有没有」按声明判定（`content-length > 0` 或 chunked 的 `transfer-encoding`）：共享包
    `readJsonBody` 把空体与非法 JSON 一并归成 `null`，没有原文读取面，而自写流读取被
    `R-1-HS-ROUTE-5` 禁止。
- 状态说明句给出下一步动作；徽章文案取状态句首个分句（沿用现有 `badgeOf` 取词，双键分支直接取键）。

#### dsh-cost-panel 配置卡

- 刷新频率下拉、阈值数字、限制模式下拉、实例名单行，全部经 `SettingsFieldRow`。
- 实例卡是字段区内的重复区块，内部字段仍走 `SettingsFieldRow`；状态点改宿主 `StateDot`。
- 分组标题仅当字段数超过五个时出现（实例卡内的字段逐个计数）。
- 新增实例弹窗与实例详情弹窗都改宿主 `Modal`，各自门户到 frame 根；实例详情用 headless 与 className 保留稿件 sheet 版式，`Esc` 与遮罩点击关闭不退化；两者都不落在配置条目子树内。

#### dsh-session-notification 配置卡

- 音量由 `range` 滑块改数字输入，范围 0–100，越界不进草稿（需求 8.1、8.2）。
- 三行事件各自带字段行与复位按钮；试听、上传、清除留在字段区的操作位，不挤进底部操作行。

## Data Models

### 配置命名空间与槽 key

| 包 | 槽 key（包名） | 配置命名空间（profile 条目 id） |
| --- | --- | --- |
| `dsh-cost-panel` | `@heavenzhen999/dsh-cost-panel` | 包内既有 `NS` 常量 |
| `dsh-open-design-mcp` | `@heavenzhen999/dsh-open-design-mcp` | 包内既有 `NS` 常量 |
| `dsh-session-notification` | `@heavenzhen999/dsh-session-notification` | 包内既有 `NS` 常量 |

映射只在 `registerBundleConfigPage` 的调用参数里出现一次。配置值不搬迁：同一命名空间下的键与形态不变，故需求 3.1 天然成立。

### 字段规格与宿主 model 的对应

| 形态 | 宿主渲染 | 复位按钮 | 反例约束 |
| --- | --- | --- | --- |
| 布尔 | 宿主 `Switch` / `Checkbox` | 有 | 不得用下拉 |
| 下拉 | 原生 `select` 或宿主菜单触发器 | 有 | 有限集合不得用文本框或分段控件 |
| 单行文本 | `SettingsValueField` | 有 | — |
| 数字 | `SettingsValueField` + `numeric` | 有 | 越界不落草稿 |
| 多行文本 | `textarea` | 有 | 不套遮蔽 |
| 只读展示 | 文本节点 | 无 | 不计入字段标签数 |
| 分组标题 | 标题节点 | 无 | 所辖字段超过五个才可出现 |
| 不可用态 | 任一控件 + `disabled` + 原因 | 有 | 不得隐藏、不得以只读替代 |

### 状态档位

`BadgeTone` 的五名（`idle` / `off` / `warn` / `ok` / `fail`）继续作为内部命名，渲染档位按 `R-2-CL-CFG-20` 并为四档：`idle` / `off` / `connecting` 取灰，`ok` 取绿，`warn` 取黄，`fail` 取红。渲染色载体从自绘 `.badge` / `.dot` 换成宿主 `Tag` 与 `StateDot`，档位到色的映射由宿主组件的 tone / state 联合决定，包内不再写色值。

## Error Handling

- **命名空间缺失**（`status === 'unavailable'`）：渲染字段默认值与范围说明，非启用字段保持可编辑；不抛错、不返回空（需求 3.4）。
- **revision 冲突**（保存期间配置被他处改动）：`model.save()` 返回失败，宿主 `SettingsForm` 在底部左侧显示失败文案，草稿保留供重试。
- **取值非法**（数字越界、枚举越界）：`parse` 返回 `undefined`，草稿不更新，字段呈 `invalid` 并在说明位给原因。
- **测试失败**：只更新测试结果区与状态读数，不改写配置、不触发保存。
- **音频上传失败**（session-notification 既有行为）：保留行内 `role="status"` 错误行，文案取自字典。

## Testing Strategy

- **单元**：`config-field-specs` 的 `isAtDefault` / `parse` 越界 / `fieldPathOf` 的深路径换算与 `path` 缺省 `[field]`；`registerBundleConfigPage` 的槽 key 与命名空间映射各一条断言。
- **组件**：`SettingsFieldRow` 默认态复位按钮存在且 `disabled`、偏离态可点、点击只改草稿；只读项不渲染复位按钮且不计入计数；遮蔽字段默认遮蔽并可切换。
- **集成（快照）**：open-design 三段顺序与「保存后 `enabled` 不变」「测试入参等于草稿」；cost-panel 新增与详情弹窗不在配置条目子树内。（2026-12-06 作废：原「三包配置卡在 `enabled: false` 快照下渲染非空、取值等于已保存值、非 `enabled` 字段可编辑（需求 7.5）」随降标准删除。）
- **E2E/UI**：装进宿主后逐屏对照 SC-02 / SC-03 / SC-07 / SC-13 / SC-14 的核对要点，作为特性收尾的一次人工核对。
- **门禁**：`pnpm check:all` 与三包 `pnpm -C packages/<pkg> test`；中间态允许按 `docs/规范维护.md` 第 6.4 节用 `--no-verify` 提交并写明承接任务。

## Migration Strategy

```mermaid
graph LR
    M1[共享注册器与字段行] --> M2[cost-panel 切槽]
    M1 --> M3[open-design 切槽与偏差修正]
    M1 --> M4[session-notification 切槽与滑块改形态]
    M2 --> M5[聚合 Tab 仍服务其余五包]
    M3 --> M5
    M4 --> M5
    M5 --> M6[版本与文档 lockstep 收口]
```

- 每包切换是一次原子改动：卸载该包在聚合子槽的注册 + 注册到按包槽，同一提交内完成；否则该包配置页会在两处各出现一次（违反需求 1.2）。
- 回滚单位是单包：`git revert` 该包提交即回到聚合形态，共享包新面保留不影响其余包。
- 检查点：共享面落地（三包未切）→ 每包切完各一次 → 版本收口一次。每个检查点都跑一次该包测试与 `pnpm check:all`。
