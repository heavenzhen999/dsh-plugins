# 设计文档：20261211-config-page-basics

## Overview

**Purpose**：把配置页基础项的五组改动落成实现——布尔字段的控件分层、操作行的动作与状态分离、figma 配置页收敛到一级（含 `enabled` 参数从空 schema 落成真字段）、figma 的草稿 + 保存写入模型、open-design 页的显示重设计。

**Users**：八个插件包的使用者会用它完成「打开插件详情页 → 看清当前状态 → 改配置 → 保存」这条工作流，不必再为一两项设置点进第二层页面。

**Impact**：配置页从「共享包提供的聚合 Tab + 各包自建二级页」改为「每个插件在自己的包详情页里一张卡」，配套把布尔行、动作行、字段几何统一到共用组件上。

### Goals

- 七个需求域全部落到明确的组件与文件，不留「大概在这附近」的改动。
- 布尔行与动作行成为共享包里的**唯一**形态，各包不再各写一份。
- figma 的写入走草稿 + 保存：拨开关只改草稿，点宿主保存键才写入，失败文案复用宿主同一处。
- 九包版本 lockstep 到 `0.16.0`，`docs/limits/**` 与 README 同批收口。

### Non-Goals

- 不删「保存」按钮（宿主 `SettingsForm` 的 footer 与保存键写死，插件侧无入口）。
- 不做像素比对与视觉回归。
- 不改 `R-2-CL-DESIGN-*` / `R-2-CL-CFG-*` 条款——条款由 `20261211-config-page-basics-rules` 拥有。
- 不动 `next-feature` 下的 cost-panel 六条逻辑、git-worktree 五条、session-notification 播放调研、open-in-editor 按钮精简。

## Boundary Commitments

### This Spec Owns

- 八个插件包 `src/client/components/settings/**` 的配置页实现与注册面。
- 共享包 `packages/dsh-plugin-shared/src/client/components/settings/**` 的字段行、复位键、配置页壳与状态档位。
- 各包 zh 字典里与配置页动作、字段文案相关的键。
- 九包版本号与 `docs/limits/**`、各包 README 的收口。

### Out of Boundary

- 条款文本与门禁判据（属规则面 spec）。
- 稿子文件本体（属 Open Design 项目 `dsh-plugins`，本 spec 只读）。
- 宿主 `@deepseek-ai/dsh-client-ui-primitives` 的源码（只消费其声明）。
- 其它插件配置页的**业务逻辑**（如 cost-panel 的额度六条规则）；本 spec 只改它们的字段行/动作行形态与分组边界表达，不改取值与业务行为。

### Allowed Dependencies

- 宿主 `@deepseek-ai/dsh-client-ui-primitives`：`SettingsForm`、`SettingsValueField`、`Button`、字段类 `settings-form/fields.module.css`。
- 宿主 `@deepseek-ai/dsh-client-ui-theme`：`--dsw-radius-*` 六档、色与字阶 alias。
- 宿主按包配置槽 `plugins.bundle.config`（`enabled` 为卡内参数）。
- 共享包既有能力：`plugin-config-page.tsx`、`config-field-specs.ts`、`host-field-classes.ts`、`status-tier.ts`。

### Revalidation Triggers

- 宿主 `SettingsForm` 的 `SettingsFormLabels` 或字段类改名。
- 宿主 `plugins.bundle.config` 的 key 规则变化。
- 共享包字段行的 props 形态变化（各包同时受影响）。
- 九包版本号不再一致，或 `docs/limits` 的 lockstep 点位改动。

## Architecture

### Existing Architecture Analysis

- 现状：注册面**已迁移**到宿主 `plugins.bundle.config`（提交 `1cd340cd`；仓内 `heaven.plugins.settings.item` / `registerPluginsSettingsCard` 零命中），七个包各自在包详情页注册一张卡。
- 现状：`dsh-figma-mcp` 仍挂**行槽** `plugins.row.config`（key = `<包名>#<行 id>`），二级组件页 `figma-mcp-component-page.tsx` 由该槽渲染——这是两级导航的遗留，撤它才满足「只在一级」。真正接线的是 `src/client/index.ts`：`inject` 为 `['locale','slots']`（:44），`ctx.effect` 调 `registerComponentPage`（:79）；撤行槽须同时改这两处，并把 `inject` 从 `['locale','slots']` 改为 `['locale','slots','configForms']`——`slots` 必须保留，共享实现 `plugins-config-slot.ts` 要求它必需，兄弟包 cost-panel 的 inject 同形。
- 现状：`dsh-figma-mcp` 当前**没有** `plugins.bundle.config` 卡、没有配置字段、没有写盘分支（`fieldless` 已从历史分支整体删除、仓内零命中）。因此本 spec 对 figma 是**新建一级页卡**，不是「从即时写改造为草稿 + 保存」。
- 现状：仓内用边框表达边界的落点只有四处（`grep -c 'border-top\|border-bottom'` 实测）：`cost-panel-settings-card.module.css` 1 处、`cost-panel/route-panel.module.css` 4 处、`open-design-mcp-settings-card.module.css` 2 处、`shared/settings-field-row.module.css` 1 处。其中 `open-design-mcp-settings-card.module.css` 的两处性质不同：`:121` 是 `.kvRow + .kvRow` 的键值表行间线（随参数段收敛消失），`:235` 是 `.spinner` 的 `border-top-color` 着色（加载圆点，不是边界，保留）。其余：`cost-panel-settings-card.module.css` 1 处与 `route-panel.module.css` 4 处是分组/区块边界候选，`shared/settings-field-row.module.css` 1 处是**字段行之间的分隔线**（`[data-settings-field-row] + [data-settings-field-row]`），不属分组边界，判定保留。
- 目标：删 figma 的行槽注册与组件页、四部分（参数段 / 使用前置说明块 / 验证段 / 状态段，说明块不计入段数）上提到包详情页一级卡，`enabled` 从 profile 行开关补位为卡内参数；分组边界一律改由标题承载。
- 必须保持的集成点：宿主 `plugins.bundle.config` 的槽 key 规则与注入 props（`{ view, t, form }`）、保存通道、字段类、复位键文案「恢复默认」。
- 需要清理的技术债：figma 的行槽注册与二级组件页（含绑在它上面的三个测试）；cost-panel 的分组边框。

### Architecture Pattern & Boundary Map

```mermaid
graph TD
  Host[宿主 SettingsForm / 字段类] --> Shared[共享包 settings/]
  Shared --> F[figma-mcp]
  Shared --> O[open-design-mcp]
  Shared --> C[cost-panel]
  Shared --> P[prompt-hub]
  Shared --> N[session-notification]
  Shared --> E[open-in-editor]
  Shared --> U[ui-plus]
  Shared --> G[git-worktree]
  F -.注册.-> Slot[plugins.bundle.config]
  O -.注册.-> Slot
  C -.注册.-> Slot
  P -.注册.-> Slot
```

**Architecture Integration**：
- 选定模式：共享组件 + 薄包适配（各包只写字段表与文案，不写形态）。
- 领域边界：形态归共享包，字段取值与业务归各包。
- 保留的既有模式：`config-field-specs.ts` 的字段表、`host-field-classes.ts` 的类映射、`status-tier.ts` 的状态档位。
- 新组件理由：字段行需支持布尔堆叠（按 `kind` 自动，无对外开关）；figma 需要一张一级页卡；动作行此前不存在，需新建。
- Steering 符合度：满足「配置只落自己的包详情页」「所有配置项带恢复默认按钮」「不出现已覆盖徽章」。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| ------- | ---------- | ---------------- | ---- |
| 前端 | React + TypeScript（仓库既有） | 配置页组件 | 无 `any` |
| 组件 | `@deepseek-ai/dsh-client-ui-primitives` | `SettingsForm` / `Button` / 字段类 | 只消费声明 |
| 样式 | CSS Modules | 各包卡样式 | 与宿主字段类并存时以宿主类为主 |
| 构建 | pnpm workspace + tsc | 门禁与打包 | lockstep 版本 |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/src/client/components/settings/
│   ├── settings-field-row.tsx        # 字段行：布尔按 kind 自动堆叠
│   ├── settings-field-row.module.css  # 字段行样式：组件自有头行 + 三盒同右缘
│   ├── action-row.tsx                 # 新增：动作行（标题行 + 描述行 + 单按钮）
│   ├── action-row.module.css          # 新增：动作行样式
│   ├── boolean-only-settings-card.ts  # 仅布尔字段的卡壳（只组合 FieldRow，本身无形态代码）
│   ├── plugin-config-page.tsx         # 配置页壳：接 bundle.config
│   ├── settings-reset-button.tsx      # 复位键，文案取宿主词典
│   └── host-field-classes.ts          # 宿主字段类映射（不改）
├── dsh-figma-mcp/src/client/components/settings/
│   ├── figma-mcp-settings-card.tsx    # 新增：一级页卡（参数段 → 使用前置说明块 → 验证段 → 状态段）
│   ├── card-api.ts                    # 保留：数据接口
│   └── register.ts                    # 撤行槽注册（`plugins.row.config`），改走 bundle 槽
├── dsh-open-design-mcp/src/client/components/settings/
│   ├── open-design-mcp-settings-card.tsx  # 参数段收敛为一行端点摘要
│   ├── card-model.ts                  # 只读消费：`CardStore` / `StatusView` / 状态档映射，本批不改其口径
│   ├── fields.ts                      # 只读消费：`enabled` 与原文两字段的规格，本批不改
│   └── register.ts                    # 撤掉 commit 入参（注册面已是 bundle.config，不改）
├── dsh-cost-panel/src/client/components/settings/
│   ├── cost-panel-settings-card.tsx    # 动作行改为复用 ActionRow
│   └── cost-panel-settings-card.module.css  # 撤分组边框
└── dsh-ui-plus / dsh-prompt-hub / dsh-session-notification /
    dsh-open-in-editor / dsh-git-worktree
    └── src/client/components/settings/           # 本批不改：布尔卡由共享组件按 kind 自动堆叠，升号即生效
```

### Modified Files

- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-component-page.tsx` — 删除（二级页）。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-component-page.module.css` — 删除。
- `packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts` — `:98` 断言 shared `src` 下的 `.css` 清单恰为两份；新增 `action-row.module.css` 后须改成三份（同文件的「当前两份」文档串同步）。
- `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` — 既有用例，本批在其上补布尔堆叠与三盒右缘的断言。
- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` + `settings-field-row.module.css` — 布尔字段走堆叠、并给布尔行加专属修饰类 `.rowIsBoolean`（撤该行的右内衬、复位键改流内），**由 `spec.kind === 'boolean'` 自动决定**，不靠调用方传 props：需求 1.1 对布尔字段是无条件要求，没有例外。另有 prompt-hub 与 git-worktree 经 shared 的 `createBooleanOnlySettingsCard` 间接渲染布尔行（该工厂在 `boolean-only-settings-card.ts:94` 直接用 `SettingsFieldRow`），两包的卡 spec 已按 `[data-settings-field-row]` 断言，同属本批回归面。五个直调 `SettingsFieldRow` 的包（ui-plus / session-notification / open-in-editor / cost-panel / open-design）里，有布尔字段的三个（ui-plus / session-notification / open-in-editor）零源码改动即生效；cost-panel 无布尔字段（只有 number / select / text），open-design 的布尔字段（`fields.ts` 的 `ENABLED_FIELD`）经它自己的卡渲染、随本批一并变。样式侧只对**布尔行**新增组件自有头行与修饰类 `.rowIsBoolean`（撤这一行的 `padding-right: 72px`、复位键改流内末项）；`.row` 的 72px 右内衬与 `.reset` 的绝对定位保持原样，供 `text` / `number`（宿主 `SettingsValueField`）与 `select` / `multiline`（本组件 `nativeFieldOf`）继续使用。三盒同右缘只在布尔行内成立，由「头行与取值控件同宽撑满」保证。
- `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`（新增）与 `action-row.module.css`（新增） — 动作行组件本体。
- `packages/dsh-plugin-shared/src/client/index.ts` — 为新增的 `ActionRow` 与其 props 类型补 barrel 导出行（布尔堆叠按 `kind` 自动生效，无对外开关可导出）。
- `README.md`（仓库根）— 四处行槽陈述：`:115`（「两级页的包（目前只有 `dsh-figma-mcp`）用行槽」）、`:117`（「行槽目前只有 `dsh-figma-mcp`」）、`:127`（「行槽的注册项」整条）、`:128`（「行槽页面的自有面」整条）。撤行槽后改为一级页口径或删去行槽小节。
- `docs/limits/figma-mcp.md` — 两处行槽陈述：`:20` 的「宿主的行配置槽与页面注入面」整行、`:86` 的「配置页走宿主行槽 `plugins.row.config`」，改为整包槽口径。
- `docs/todo/20261126-配置聚合待迁移.md` — `:83` 与 `:98` 仍写「现注册为行槽组件页」「组件页 `:14`」，figma 撤行槽后成事实错误，须改写为一级页口径。
- `packages/dsh-plugin-shared/README.md` — 六处登记改写成事实：`:59`/`:78`/`:89` 的消费点路径把已删的 `figma-mcp-component-page.tsx` 换成新卡文件；`:100` 的 `registerRowConfigPage` 消费方改为「无」；`:98` 的 `registerBundleConfigPage` 消费方加上 `dsh-figma-mcp`；`:144` 的「figma 走行槽 `registerRowConfigPage`（组件详情页）」改为整包槽口径。**另需新增一行**登记 `ActionRow`（消费包 cost-panel / figma / open-design）——`R-2-CM-SHARE-4` 按各包 `src` 与 `tests` 的实际 import 对账，漏这两处 `check-repo` 必红。
- `packages/dsh-figma-mcp/src/client/components/settings/register.ts` — 撤行槽注册（`plugins.row.config`），改走包槽。
- `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx` — 运行期动作行改为复用 `ActionRow`；标题「额度刷新」需新增字典键（现值只有 `settingsRefreshNow`「立即刷新」）。
- `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css` — 撤 `:132` 的分组边框。
- `packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css` — `:21` 判为分组边界即撤；`:64`/`:281`/`:372` 给保留依据。
- `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` — 五处写「立即刷新」须随词同步：`:371`（文件头注释）、`:548`（用例标题）、`:564`（注释）、`:1035`（describe 标题）、`:1108`（用例注释）；`:565`/`:1109` 的断言取 `zh[KEY.settingsRefreshNow]`，字典改值后自动跟随、不会红。`src/client/**` 内「立即刷新」共 11 处，逐处处理：`i18n/index.ts:270` 是字典值（`settingsRefreshNow`，必改）；`cost-panel-settings-card.tsx` 5 处、`register.ts:54`/`:70`、`behaviors/api.ts:550`、`client/index.ts:69`、`cost-panel-settings-card.module.css:18` 各 1 处均为注释或文档串，同批改为「刷新」以免与字典失同步。
- `packages/dsh-figma-mcp/README.md` — 旧陈述三处：`:8`（「二级组件详情页」）、`:35` 与 `:121`（「走宿主行槽 `plugins.row.config`」），须改为一级页四部分口径。
- `packages/dsh-open-design-mcp/README.md` — `:28` 的「清除配置」与三段描述须改为端点摘要 + 同步/测试。
- 三个包 `src/client/i18n/index.ts` — **zh 与 en 两份字典同步**。figma 侧「测试连接 / Test connection」实测 10 处，须逐键点名：`testButton`（值，zh+en）、`testFail`、`statusNotMountedSummary`、`statusTestingSummary`（三键的内文各含该词，zh+en 共 6 条）；open-design 侧 `buttonAutofill` / `buttonTestConnect` / `buttonClear`；cost-panel 侧 `settingsRefreshNow` 与新增的「额度刷新」键。
- 版本身份五处（DEP-2 判据要求一致）：`packages/<pkg>/package.json` 的 `version`、`packages/<pkg>/src/version.ts` 的 `definePluginVersion(..., '<v>')` 字面量、`packages/<pkg>/tests/version.spec.ts` 的 `toBe('<v>')`、`packages/<pkg>/README.md` 的版本 blockquote、`docs/limits/<短名>.md` 的版本 blockquote（短名取 `pkg.short`，如 `figma-mcp.md` / `plugin-shared.md`，不是包目录名）。共享库 `dsh-plugin-shared` 只有四处（`src/version.ts` 不适用）。
- `packages/dsh-figma-mcp/src/shared/config.ts` — `ConfigValues` 从 `Record<string, never>` 改为 `{ enabled: boolean }`，`CONFIG_DEFAULTS` 加 `{ enabled: true }`，文件头「配置值面是空面」的说明随之改写。
- `packages/dsh-figma-mcp/src/behaviors/config.ts` — `Config` 从 `z.object({})` 改为 `z.object({ enabled: z.boolean().default(true).volatile() })`，文件头注释同步。
- `packages/dsh-figma-mcp/src/index.ts` — 工具注册按 `config.enabled` 门控（现状 `:144-152` 恒注册 5 个 `figma_*`），配置变化时重挂。
- `packages/dsh-figma-mcp/src/client/index.ts` — `inject` 改为 `['locale','slots','configForms']`（保留 `slots`）、停调 `registerComponentPage`。**同文件的行槽陈述整体改写，共七处**：`:32`（行槽 key 的前半段）、`:9-19` 头部装配面 ② 段（「组件页注册进宿主行槽 `plugins.row.config`」「本包不在包槽注册任何内容」）、`:38` 的 `slots` 说明、`:40`（「行槽页无字段、无表单，故不注入 `configForms`」，与新增 `configForms` 直接矛盾）、`:52`（组件页取数面单例）、`:62`（字典注册 + 组件页注册）、`:74-77` 的注册注释。若只改 `inject` 不改这些，本票自己的零命中判据必然红。
- `packages/dsh-figma-mcp/src/client/components/settings/card-api.ts` — 文件头注释（:3-:7）指向待删的组件页文件，随卡改名改写；取数行为本身保留。
- `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`、`…/figma-mcp-settings-card.spec.tsx` — 行槽断言改写与整体重写。
- `packages/dsh-open-design-mcp/src/client/index.ts` — `PATCH_FIELDS`（:57）、`createCommitChannel`（:67）与 `registerConfigPage({ commit })`（:97）都在入口文件，删 `CommitChannel` 必连带改这里，否则 typecheck 变红。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css` — `.kvRow`（`:112`）与 `.kvRow + .kvRow` 的 `border-top`（`:120-121`）随参数段收敛删除；`.spinner` 的 `:235` 保留。
- `packages/dsh-open-design-mcp/src/client/components/settings/parse-preview.tsx` — `.kvRow` 的唯一实件在 `:89-90`；参数段收敛后该组件若仍渲染键值行须一并改，其用例 `tests/client/components/settings/parameters-section.spec.tsx` 同步。
- `packages/dsh-open-design-mcp/tests/client/components/settings/draft-harness.tsx` — `:17` import `CommitChannel`、`:46` 声明 `commit?: CommitChannel`、`:105` 默认注入，删类型须同批改这三处。
- `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（11 处 `commit`）、`tests/client/components/settings/probe-result.spec.tsx`（2 处）、`tests/client/i18n/parse-preview.spec.tsx`（5 处）— 删 `CommitChannel` 后这三处 typecheck 必红，须同批改。
- `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`（`:287`、`:705` 取 `zh[KEY.buttonClear]`）、`tests/client/i18n/locales.spec.ts`（`:71` 键清单含 `buttonClear`）、`tests/client/components/settings/parameters-section.spec.tsx` — 删键后三处一并改，否则单包 test 必红。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`、`register.ts` — 参数段收敛、动作收窄。要删的是**「清除配置」按钮**（`buttonClear`，卡内 `:327-331`）而非「提交」（全包无 `submit` 或「提交」键）。同步动作 `autofill` 经 `actions.edit`（`:250`）回填草稿，不依赖写回通道；`CommitChannel` 的唯一调用点是「清除配置」的 `commit({ rawConfig: '', enabled: false })`（`:269`），按钮一删它就没有消费者，故连带删除该通道类型与 `register.ts` 的注入。
- `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` — **不改**：布尔堆叠由渲染层按既有 `kind: 'boolean'` 判定，不新增台账枚举项。
- 包间依赖是 `workspace:*`（lockfile 落 `link:`，不记版本号），升号不产生 lockfile 改动：交付判据用 `pnpm install --frozen-lockfile` RC=0，不把 lock 列为交付物。

## System Flows

```mermaid
sequenceDiagram
  participant U as 用户
  participant P as 包详情页
  participant S as 宿主 SettingsForm
  participant W as 写入通道
  U->>P: 打开插件详情页
  P->>S: 渲染保存键与失败位
  Note over P,S: 一级页卡承载参数段与三段只读内容；开关只改草稿，写入经宿主保存键
  U->>S: 点保存
  S->>W: 提交
  W-->>S: 成功 / 失败
  S-->>U: 保存中… / 失败文案在保存键左侧
```

流程决策：卡内有 `enabled` 草稿，写入经宿主保存键（`SettingsForm`）；卡片侧不持久化跨页面状态、不定义同义失败文案。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1–1.3 | 布尔字段控件分层 | `settings-field-row.tsx` | 按 `spec.kind === 'boolean'` 自动堆叠（无对外 prop） | 渲染 |
| 2.1–2.4 | 操作行动作与状态分离 | 各包卡内 `ActionRow` + 共享样式 | props | 渲染 |
| 3.1–3.4 | figma 收敛到一级 | `figma-mcp-settings-card.tsx` | `card-api.ts` | 注册 → 渲染 |
| 4.1–4.4 | 草稿 + 保存 | 卡内草稿状态 + 宿主 `SettingsForm` | 宿主的 `onSave` | 保存流程 |
| 5.1–5.4 | open-design 显示 | `open-design-mcp-settings-card.tsx`（`card-model.ts` / `fields.ts` 只读消费，本批不改） | 无自建接口 | 渲染 |
| 6.1–6.2 | 无分组起止线 | 各包卡内分组标题（cost-panel 撤边框） | 无 | 渲染 |
| 7.1–7.3 | 版本与文档 | `package.json`、`docs/limits`、README | 无 | lockstep 提交 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| FieldRow | 共享 UI | 渲染一行字段，支持横向与堆叠 | 1.1–1.3 | 宿主字段类（P0） | State |
| ActionRow | 共享 UI | 标题行 + 描述行 + 单个动作按钮 | 2.1–2.4 | 无 | State |
| FigmaSettingsCard | figma | 一级页卡（参数段 + 使用前置说明块 + 验证段 + 状态段；参数段即一条布尔行，说明块不计段数） | 3.1–3.4、4.1–4.4 | 宿主 `SettingsForm`、`ActionRow`（P0）、card-api（P1） | State |
| OpenDesignSettingsCard | open-design | 参数摘要 + 两动作 | 5.1–5.4 | FieldRow、card-model（P0） | State |
| Registration | 各包 | 注册到 `plugins.bundle.config` | 3.4 | 宿主槽（P0） | API |

### Shared UI

#### FieldRow

| 字段 | 细节 |
| --- | --- |
| Intent | 一行字段的唯一实现，横向与堆叠两形态 |
| Requirements | 1.1, 1.2, 1.3 |

**Responsibilities & Constraints**
- 按字段规格的 `kind` 决定控件是否落在头行下一行（布尔自动堆叠），不向调用方暴露开关。
- 保证头行只放标签与复位键。
- 保证三盒右缘相等（需求 1.2 / `R-2-CL-CFG-14′` ⑥）。**现状不满足，本批要改**：现在 `.row` 用 `padding-right: 72px` 给复位键让位、`.reset` 用 `position: absolute; right: 0` 贴在行根 padding box 的右缘，于是复位键的 border box 右缘在行根右缘、而字段内容盒受 72px 内衬约束内缩——两者差 72px，条件本身不成立。
  改法分两步，**范围只限 `kind === 'boolean'` 的行**。需求 1.1 / 1.2 只约束布尔字段的摆放与三盒右缘，其余 kind 的形态不在本批要求内；而 `text` / `number` 两 kind 走宿主 `SettingsValueField`（`select` / `multiline` 由本组件 `nativeFieldOf` 自渲染，`secret` 走 `SettingsSecretField`，三者都不受影响），那个宿主组件无条件渲染 `.field > .head > label`（`label` 必填、无 headless 开关），硬套新头行会与宿主头行并存成双标签。另：布尔行当前的可见标签是 `.field` 内的 `span[data-settings-field-label]`、本来就没有宿主 `.head`，所以这一改是「把标签挪进本组件头行」，不是「脱离宿主头行」。所以：
  **第一步，布尔行自建头行**：布尔行现在也渲染 `.row` 的直接子节点（宿主字段壳 `div[data-settings-field-shell]` + 绝对定位 `.reset`），可见标签是 `.field` 内的 `span[data-settings-field-label]`、本来就没有宿主 `.head`，本组件可直接把它挪进自有头行——在 `.row` 内新增本组件自己的头行节点（标签沿用该 `span` 与宿主 `.label` 类，复位键作为它的流内末项 `margin-left: auto` 靠右）。
  **第二步，只对布尔行去掉 `padding-right`**：新增一个修饰类（如 `.rowIsBoolean { padding-right: 0 }`），布尔行用 `.row + .rowIsBoolean`、复位键用流内定位类；其余 kind 的行保持 `.row` 的 72px 右内衬与 `.reset` 绝对定位不动，避免动到它们的既有形态。
  结果：布尔行内头行、开关盒、字段内容盒同为内容区右缘，三者 `right` 逐值相等；其余 kind 行的布局零变化。
  取证方式：单测断言**布尔行**头行是 flex 且复位键是流内末项、布尔行不带 `padding-right: 72px`、布尔行复位键无 `position: absolute`；同时断言**非布尔行**仍带 `padding-right: 72px` 且复位键仍为绝对定位（防回归）。四条都是可判的声明事实，不依赖浏览器量测。

**Contracts**：State [x]

##### State Management
- 状态模型：字段规格的 `kind` 决定形态——`boolean` 一律堆叠（控件在头行下一行），其余形态照既有横向布局；渲染层不把堆叠开关暴露给调用方。
- 持久化与一致性：无持久化，纯渲染。

### figma

#### FigmaSettingsCard

| 字段 | 细节 |
| --- | --- |
| Intent | 一级页里的唯一配置卡 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4 |

**Responsibilities & Constraints**
- 承载四部分，自上而下：**参数段**（`enabled` 启用开关 + 「恢复默认」+ 说明位，堆叠形态，依赖任务 2 的布尔行）→ **使用前置说明块**（不计入段数）→ 验证段（一条动作行，标题「连接测试」、描述行含状态点与状态句、按钮「测试」，依赖任务 3 的 `ActionRow`）→ 状态段。
- **`enabled` 是卡内真参数**：撤掉行槽后本包失去 profile 行开关，`Config` 从空 schema 改成只有 `enabled: z.boolean()`（默认 `true`），作为「包已加载、但插件功能是否激活」的总开关——与 `dsh-ui-plus` 的 `enabled` 同义。语义分层：profile patch 行的 `enabled` 决定包是否加载（关掉则整包不出现，卡也看不到）；卡内 `enabled` 决定包加载后是否注册工具。
- 服务端按 `enabled` 门控工具注册：现状 `src/index.ts:144-152` 是**恒注册** 5 个 `figma_*`，改为 `enabled` 为真才调 `registerFigmaTools`，并在配置变化时重挂（false → dispose、true → 重注册）；变更通知走既有的 `ctx.on('loader/volatile-update')`（写法参考 `packages/dsh-open-in-editor/src/index.ts` 与 `packages/dsh-open-design-mcp/src/index.ts` 的既有订阅）。路由注册不门控（状态查询要能回答「为什么没有工具」）。
- 草稿状态与保存解耦：拨开关只改卡内草稿，点宿主「保存」才写入；保存中同一键改文案、失败文案在保存键左侧同一行（需求 4.1–4.4）。
- 不渲染任何二级入口：同时**撤掉 `plugins.row.config` 行槽注册**，否则宿主仍会画出组件行 chevron。撤注册要动两处代码 + 两处测试：`src/client/index.ts` 的 `inject`（追加 `configForms`，`slots` 保留）与 `ctx.effect` 调用点、`settings/register.ts` 的注册函数；测试方面 `tests/client/components/settings/register.spec.ts` 的行槽断言要改，`tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 因 import 待删的 `FigmaMcpComponentPage` 须整体重写。
- 当前基线没有 bundle 卡、配置面是空 schema：本卡与 `enabled` 字段都是新建，`card-api.ts` 作为取数来源保留。
- 注册选项按 `BundleConfigPageOptions` 的四个必填字段逐项给定：`packageName` = npm 包名（槽 key）、`namespace` = profile 条目 id（**与槽 key 不同名**，figma 取字典命名空间 `NS`）、`fields` = 只含 `enabled` 一项的字段表（`kind: 'boolean'`、`labelKey` / `hintKey` 取本包字典、默认 `true`）、`card` = 新卡组件。`namespace` 若取错，会走进 `configForms` 缺失时的字段默认值回退分支（卡上方多一句范围说明、宿主保存行不渲染），需求 4.1/4.2 随之不成立。

**Implementation Notes**
- 配置面三处联动改：`src/shared/config.ts` 的 `ConfigValues` 从 `Record<string, never>` 改为 `{ enabled: boolean }`、`CONFIG_DEFAULTS` 加 `{ enabled: true }`；`src/behaviors/config.ts` 的 `Config` 从 `z.object({})` 改为 `z.object({ enabled: z.boolean().default(true).volatile() })`；`src/index.ts` 的工具注册按 `enabled` 门控。
- 集成：`register.ts` 改为 `plugins.bundle.config`，key 取包名。
- 校验：拨开关不写盘，保存才写。
- 风险：`inject` 由 `['locale','slots']` 变为 `['locale','slots','configForms']`（`slots` 保留，共享 `plugins-config-slot.ts` 要求它必需）；停调 `registerComponentPage` 后须核对同文件其余 `ctx.*` 调用不受影响，`card-api.ts` 的取数来源一并核。`Config` 从空变有字段会动到 `R-1-HS-CFG-1` 的「空 schema」口径，须同批核对判据是否需要跟进（本批不动 `scripts/**`，若判据要求改动则登记为后续规则面任务）。

## Error Handling

### Error Strategy

- 保存失败：保留草稿，失败文案出现在保存键左侧同一行，不新增按钮。
- 测试失败：只更新描述行的状态点与状态句，按钮文案不变。
- 配置无法解析：状态档降到「配置无法解析」一档，动作仍可点。

## Testing Strategy

- 单元测试：`FieldRow` 的布尔堆叠分支与横向分支、`ActionRow` 的按钮计数、字典键解析。
- 需求 1.3 的取证（仓内无 snapshot 用法、vitest 基线为 node 环境、CSS Modules 不注入，因此**不靠布局量测**，也不假设存在 `28` 这类高度常量——仓内没有）：**同一类布尔字段的形态在任一插件页都由同一份实现产出**——布尔行一律走本组件自建头行，该头行结构（子节点数恒为 2、样式来自同一 module）与宿主无关，所以「两页头行高度相同」由结构唯一性保证。取证方式：单测断言布尔行头行是本组件自有节点、子节点数恒为 2、类名来自本组件 module。横向行（`text` / `number`）的头行由宿主 `SettingsValueField` 渲染，不在本条的「同一个布尔字段形态」范围内，不作跨类比较。不写跨页快照、不量布局。
- 集成测试（草稿与保存）：拨 `enabled` 开关不触发写盘（断言写通道零调用）；点宿主保存键才写入一次；保存中同一键文案变「保存中…」、不出现第二个按钮；保存失败文案落在保存键左侧同一行、卡内无第二处提示。
- 集成测试（服务端门控）：`enabled` 为真时 `figma_*` 工具注册 5 个；为假时 0 个且路由仍可答状态查询；切换后重挂另测一组（真→假 dispose 一次、假→真重注册 5 个，重复触发 dispose 幂等、不重复注册也不抛错）。
- 集成测试：figma 卡的验证动作从点击到状态更新（进行中 / 成功 / 失败三态各一次，断言**只更新描述行的状态点与状态句、按钮文案不随状态变**，并含失败分支）、卡未注册自建写盘通道（静态断言）、open-design 参数摘要的取值来源与同步回填。
- E2E/UI 测试：仓内无 E2E 设施（无 playwright/browser 依赖、无 e2e 目录），本批不建。三条用户路径改为 9.2 的人工登记项：打开包详情页能看到全部配置 / 无二级入口 / 保存前后落盘差异，各由一线证据（截图或读数）支撑。
- 门禁：`pnpm check:all` 9/9，`check:repo` 的 `spec` 段与 `standards` 段零告警。

### Migration Strategy

- 从 `feat/config-page-basics-v0.15.0` 取参照物，但不倒推规格：与本文冲突处按本文改。
- figma 的草稿态由宿主 `SettingsForm` 承载（它已有草稿 + 保存 + 失败位），本卡要做的是把 `enabled` 作为受控字段挂进这套表单，不自建写链；`Config` 从空 schema 变有字段，`enabled` 的读值、默认值与服务端门控三处必须同批落地，避免出现「卡上有开关、服务端恒注册」的半接线状态。
- 阶段：注册面迁移 → 共享组件形态 → figma 一级页 → open-design 显示 → 字典与文档收口。
- 回滚触发：注册面迁移后宿主读不到配置，立即回到聚合卡并停下。

## Supporting References

- 稿面事实源：`~/Workspaces/open-design-workspace/dsh-plugins/`（`screens.md` 索引，9 屏）。
- UI 契约：`.kiro/specs/20261211-config-page-basics/ui-design.md`。
- 条款：`docs/standards/2-client-配置页形态.md`、`docs/standards/2-client-设计稿.md`。
