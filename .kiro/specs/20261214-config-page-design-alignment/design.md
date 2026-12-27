# 设计文档：20261214-config-page-design-alignment

## Overview

**Purpose**：把八个插件配置页与已批准稿面之间的实现侧差异收敛到同一套形态，并补齐两处能力缺口（工作树的继承开关、声音提醒的音量试听），使配置区的份量、层级与动作排布在八页之间一致。

**Users**：在 DSH Web GUI 里打开插件详情页调整配置的使用者——他们要能一眼分辨「哪一段是配置」「一行里哪个是控件」「这枚按钮会做什么」。

**Impact**：共享层承担三处形态契约（配置节标题、布尔开关右对齐、动作行按钮），八页由此同时对齐；`dsh-git-worktree` 增加一个配置键（默认开启，行为可关）；`dsh-cost-panel` 的实例字段从「失焦即写」改为「草稿 + 保存」，与其余七页的写入语义统一。

### Goals

- 八页配置区共享同一套形态：配置节标题、布尔开关右缘对齐、动作按钮次级外观、动作行「按钮在左 + 说明在右」、使用前置提示块、无多余容器。
- 补齐 `W-3`（分叉会话继承开关）与 `S-3`（按草稿音量试听）两个能力。
- `dsh-cost-panel` 的实例名 / 限制模式 / 阈值纳入草稿语义，删除失败提示移到实例列表之后、新增按钮之前。
- 每条改动都带可复现读数（几何右缘、节点计数、字典命中），供收尾三处对齐复核。

### Non-Goals

- 不改宿主字段组件、宿主配置槽与其插槽协议；不修宿主 `.input` 缺 `box-sizing`（上游问题，已登记）。
- 不做像素比对、截图视觉回归、稿面与实现文本一致性比对。
- 不改条款文本（规则面 spec 拥有），不改稿面出稿流程（本轮稿面已落地，OD 提交 `e934c34`）。
- 不把「配置页统一容器」抽象化——`dsh-open-design-mcp` 的卡壳是删除，不是推广。

## Boundary Commitments

### This Spec Owns

- 共享层三处形态契约：配置页包装的节标题（`plugin-config-page.tsx`）、字段行布尔壳的右对齐（`settings-field-row.tsx` / `.module.css`）、动作行的按钮形态与排布（`action-row.tsx` / `.module.css`）。
- 各包配置卡的字段集、动作排布与文案键（`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification`、`dsh-ui-plus`、`dsh-git-worktree`、`dsh-cost-panel`）。
- `dsh-git-worktree` 的新配置键 `forkInherit`：schema、默认值、门控点（文档同步不在本 spec）。
- `dsh-cost-panel` 实例字段的草稿状态与提交时机；删除失败提示行的渲染位置。

### Out of Boundary

- 宿主 `@deepseek-ai/dsh-client-ui-primitives` 的字段组件与它的样式缺陷（`.input` 缺 `box-sizing` 导致输入 36 / 下拉 34）。
- 宿主 `plugins.bundle.config` 插槽是否自带节标题——若将来自带，本 spec 的补标题需撤（见 Revalidation Triggers）。
- 稿面出稿与稿面验收；像素回归。
- 条款修订与门禁判据调整。
- README / `docs/limits` 等文档同步：归发布收口，不在本 spec 的实现任务内。
- 包展示元数据（需求 12.1–12.3）：宿主要求 `locale/en.json` + `exports["./locale/*.json"]` + `files` 含 `locale`，与 `R-1-CM-RT-2` / `R-1-CM-RT-10` 冲突；待规则面修订后另开 spec 落地。

### Allowed Dependencies

- 宿主运行时：`@deepseek-ai/dsh-client-ui-primitives`（`Button`、`Switch`、`SettingsFormModel` 草稿模型、字段组件与字段类名）。
- 共享包：`@heavenzhen999/dsh-plugin-shared` 的 `registerBundleConfigPage`、`SettingsFieldRow`、`ActionRow`、`SettingsResetButton`、`StatusTier`。
- 宿主插槽：`plugins.bundle.config`（整包配置）。
- 依赖约束：包内不得自建字段容器 / 标签 / 控件 / 说明的类名（`R-2-CL-CFG-14`）；动作按钮只经宿主 `Button` 渲染，不自绘。

### Revalidation Triggers

- 宿主新增 `secondary` 按钮变体，或修正 `.input` 的 `box-sizing`。
- 宿主配置槽开始自带节标题。
- 共享层的字段行或动作行形态变更（八页同时受影响）。
- `dsh-git-worktree` 的配置 schema 增删键（影响门控代码与文案键）。

## Architecture

### Existing Architecture Analysis

- **三段结构**：宿主槽（`plugins.bundle.config`）→ 共享包装（把宿主草稿模型投影成字段状态）→ 包内卡（字段 spec 数组 + 动作区）。八页共用这条链路，差异只在字段数量与个别专属动作。
- **两套写入路径**：七个包走宿主 `SettingsFormModel`（改草稿，点「保存」落盘）；`dsh-cost-panel` 的实例字段走包内局部 draft，失焦即调写接口、复位直接写盘——这是 `C-2` 的根因。
- **动作行错用组件**：`ActionRow` 的 `title` 天生渲染成「标题在左、按钮推到右」，与稿面「按钮在行首、说明在右、无标题」相反（`F-4` / `O-3`）。
- **保留的既有模式**：字段行「标签在上、控件在下」；复位按钮常驻且只改草稿；无「已覆盖」徽章；配置节由宿主槽渲染、包侧不重画页面骨架。

### Architecture Pattern & Boundary Map

```mermaid
graph TD
  Host[宿主插件详情页<br/>plugins.bundle.config 槽] --> Wrap[共享包装<br/>registerBundleConfigPage]
  Wrap -->|草稿投影| Row[共享字段行<br/>SettingsFieldRow]
  Wrap -->|page 视图| Head[配置节标题]
  Card[包内配置卡] --> Row
  Card --> Act[共享动作行<br/>ActionRow]
  Act --> Btn[宿主 Button]
  Row --> Fld[宿主字段组件 / 原生 select textarea]
  Row --> Reset[共享复位按钮]
  Cfg[dsh-cost-panel 实例卡] --> Draft[卡片级草稿状态<br/>保存时批量提交]
  Draft --> Row
```

**Architecture Integration**：

- 选定模式：共享层契约 + 包内组合（无新增抽象层）。
- 领域边界：共享层只负责「形态」与「草稿投影」；包内只负责「字段集、文案、专属动作」。
- 保留的既有模式：草稿 + 保存、常驻复位按钮、无覆盖徽章、字段类名来自宿主。
- 新组件的理由：仅 `dsh-cost-panel` 新增一个卡片级草稿持有者（`InstanceDraftState`），因为宿主草稿模型按字段名索引，不承载数组项。
- Steering 符合度：不新增依赖、不写死视觉取值、不跨包复制形态。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 | React 19 + TypeScript（仓库现栈） | 配置卡与共享字段行的渲染 | 不引入新依赖 |
| 宿主 UI | `@deepseek-ai/dsh-client-ui-primitives`（随宿主版本） | `Button` / `Switch` / 字段组件 / 草稿模型 | `Button` 变体只有 `primary / ghost / outline / toolbar`，无 `secondary` |
| 数据 / 存储 | 宿主 profile 配置（cordis 补丁） | 配置值落盘 | 本 spec 只加一个键 |
| 测试 | vitest（包级 `pnpm -C packages/<pkg> test`） | 形态读数与门控行为断言 | `-- <name>` 过滤不生效，恒跑全包 |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/src/client/components/settings/     # 共享形态契约（八页共用）
│   ├── plugin-config-page.tsx                 # 配置页包装：page 视图补「配置」节标题
│   ├── settings-field-row.tsx / .module.css   # 字段行：布尔壳右对齐
│   ├── action-row.tsx / .module.css           # 动作行：去标题、按钮在左、说明在右
│   └── settings-reset-button.tsx              # 复位按钮（不变，仅复用）
├── dsh-figma-mcp/src/client/components/settings/         # F-1 / F-4 / F-5 / F-6（新增 figma-mcp-settings-card.module.css 承载提示块样式）
├── dsh-open-design-mcp/src/client/components/settings/   # O-3 / O-4 / O-5
├── dsh-session-notification/src/client/components/settings/  # S-3 / S-5
├── dsh-ui-plus/src/client/components/settings/           # U-1
├── dsh-git-worktree/src/{shared,behaviors,client}/  # W-3
└── dsh-cost-panel/src/client/components/settings/        # C-2 / C-4
```

### Modified Files

**共享层（批 A：一处改、八页受益）**

- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` — 在 `view === 'page'` 时于配置字段之前渲染一行「配置」节标题，形态取宿主同页其它节标题的档位（`G-2`）。
- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` + `.module.css` — 布尔行在堆叠布局下把开关对齐到字段右缘，与「恢复默认」右缘同一 x（`G-4`）。
- `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx` + `.module.css` — 动作行改为「按钮在行首、说明在同行右侧、无标题」；保留可选 `title` prop 以兼容调用方，但不在渲染树输出（`G-5`、`F-4`、`O-3`）。

**包内（批 B）**

- `dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` + `i18n/index.ts` — 启用字段补说明（`F-1`）；使用前置改为提示块（`F-5`）；状态句降为说明档并与徽章同行（`F-6`）；动作行按新 `ActionRow` 排布（`F-4`）。
- `dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css` — 新增：承载「使用前置」提示块的标题与正文两档样式（只此一处用）。
- `dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx` + `.module.css` — 删卡壳与卡级标题（`O-4`、`O-5`），动作行按新排布（`O-3`）。
- `dsh-session-notification/src/client/components/settings/notifications-section.tsx` — 音量行加「试听」，与事件行试听统一按草稿音量发声（`S-3`）；事件行动作改为同行文字按钮组（`S-5`）。
- `dsh-ui-plus/src/client/components/settings/ui-plus-fields.ts` — 两个字段声明序对调（`U-1`）。

**新键（批 C）**

- `dsh-git-worktree/src/shared/worktree-switches.ts` — 增 `forkInherit`（默认 `true`）。
- `dsh-git-worktree/src/behaviors/config.ts` — schema 与默认值补键。
- `dsh-git-worktree/src/index.ts` — `registerForkInherit` 调用按开关门控。
- `dsh-git-worktree/src/client/components/settings/worktree-fields.ts` + `i18n/index.ts` — 补字段行与文案（取稿面句）。

**最深（批 D）**

- `dsh-cost-panel/src/client/components/settings/config-provider-card.tsx` — 实例字段改为受控于卡片级草稿，保存时批量提交，复位只改草稿（`C-2`）。
- `dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx` — 删除失败提示行移到实例列表之后、`addSlot` 之前（`C-4`）。

## System Flows

```mermaid
sequenceDiagram
  participant U as 使用者
  participant Card as 配置卡
  participant Draft as 草稿模型
  participant API as 写入接口
  U->>Card: 编辑字段
  Card->>Draft: 更新草稿（不写盘）
  U->>Card: 点「恢复默认」
  Card->>Draft: 该字段草稿回默认（不写盘）
  U->>Card: 点「保存」
  Card->>Draft: 取全部草稿改动
  alt 草稿合法
    Card->>API: 一次批量写入
    API-->>Card: 成功 → 清草稿
  else 写入失败
    API-->>Card: 失败码
    Card-->>U: 保留草稿 + 显示原因
  end
```

流程决策：草稿是否落盘只看「保存」；越界草稿在提交前被拒并保留已保存值；`dsh-cost-panel` 的实例字段走同一条流程（原「失焦即写」取消）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1–1.3 | 配置节标题 | 配置页包装 | `registerBundleConfigPage` | — |
| 2.1–2.3 | 布尔开关右缘对齐 | 字段行布尔壳 | `SettingsFieldRow` | — |
| 3.1–3.3 | 动作按钮外观与排布 | 动作行 + 宿主 `Button(outline)` | `ActionRow` | — |
| 4.1–4.3 | figma 启用说明 / 提示块 / 状态句 | figma 配置卡 | 字段 `hint` + 提示块 + `StatusTier` | — |
| 5.1–5.4 | 动作行排布与测试结果句 | 动作行（figma / open-design） | `ActionRow` + 结果文案键 | 测试执行流 |
| 6.1–6.3 | open-design 无卡壳、无卡级标题、左缘一致 | open-design 配置卡 | 包内样式 | — |
| 7.1–7.3 | 音量试听与事件行动作 | 声音提醒配置段 | `previewKindSound` | 试听流 |
| 8.1–8.2 | 界面增强字段顺序 | ui-plus 字段表 | `uiPlusFields` | — |
| 9.1–9.4 | 工作树继承开关 | 开关 schema + 门控点 | `forkInherit` + `registerForkInherit` | fork 事件流 |
| 10.1–10.6 | 成本面板草稿语义 | 实例卡草稿状态 | `InstanceDraftState` | 草稿保存流 |
| 11.1–11.3 | 删除失败提示 | 成本面板配置卡 | 提示行渲染位 | — |
| 12.1–12.3 | 插件展示名与描述（**延后**，见 Out of Boundary） | 包清单元数据（`locale/en.json` + `zh.json` 的 `meta`，经 `exports["./locale/*.json"]` 暴露） | 宿主 `packageText` 读 `meta.title` / `meta.description` | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| 配置页包装 | 共享 / 形态 | 在 page 视图补节标题 | 1 | 宿主配置槽 | `registerBundleConfigPage` |
| 字段行布尔壳 | 共享 / 形态 | 开关右缘对齐、禁用态保持位置 | 2 | `SettingsFieldRow` | props 不变 |
| 动作行 | 共享 / 形态 | 按钮在左、说明在右、无标题 | 3、5 | 宿主 `Button` | `ActionRow`（保留可选 `title` prop，不在渲染树输出） |
| 提示块 | figma 配置卡 | 「使用前置」独立成块 | 4 | 页面级样式 | `figma-mcp-settings-card.module.css` |
| 音量试听入口 | 声音提醒 | 按草稿音量发声一次 | 7 | `previewKindSound` | 内部函数 |
| 继承开关 | 工作树 | 可关的分叉继承 | 9 | `registerForkInherit` | 配置键 `forkInherit` |
| 实例草稿状态 | 成本面板 | 实例字段的草稿与批量提交 | 10 | 写入接口 | `InstanceDraftState` |

### 共享层

- **配置页包装**：`view === 'page'` 时先渲染节标题再渲染字段区；没有可显示配置项时不渲染该节标题。宿主若将来自带标题，撤销本行。
- **字段行布尔壳**：堆叠布局下开关 `align-self` 取末端，右缘与同行复位按钮一致；字段禁用时位置不变、只改可用性。
- **动作行**：`ActionRow` 的 `title` 从渲染树移除，改为「按钮 + 固定说明」同一行；测试 / 同步返回的**结果句**（可携带状态档：进行中 / 成功 / 失败）由 `ActionRow` 作为动作行**下方的独立一行**渲染，不挤在按钮同行。动作按钮一律用宿主 `Button` 的 `outline` 变体（宿主变体只有 `primary / ghost / outline / toolbar`，无 `secondary`），由共享动作行给按钮补「文字取次要色」（`--dsw-alias-label-secondary`）。**判定标准**：透明底 + 宿主 hairline 描边 + 次要色文字；`primary` 实底与 `ghost` 无描边都不合稿面；禁用只改可用性。

### 包内

- **figma 配置卡**：启用字段补 `hint`；使用前置整块换成提示块（标题 + 正文两档）；状态句与徽章同行且用说明档；动作行交给新 `ActionRow`。
- **open-design 配置卡**：删除外层卡壳类与卡级 `h3`；配置区直接坐在页面底上。
- **声音提醒配置段**：音量行补「试听」动作；事件行的「试听 / 上传」改为同一行文字按钮组；两条试听都读当次输入框里的音量。
- **ui-plus**：字段声明的数组顺序对调，渲染顺序随声明。
- **工作树**：`forkInherit` 默认 `true`；关闭时 `registerForkInherit` 不注册（分叉子会话按普通会话处理）；配置保存是 volatile 变更，运行期监听 `loader/volatile-update` 按新值重新挂/摘继承处理器（`syncForkInherit`）；字段行与文案取稿面句。
- **包清单元数据（延后）**：宿主以 `locale/en.json` 为入口、经 `exports["./locale/*.json"]` 解析；仓门禁 `R-1-CM-RT-2` / `R-1-CM-RT-10` 尚未放行这两处，需求 12 待规则面修订后另开 spec 落地（本轮实现已 stash 待修复后复用）。
- **成本面板实例卡**：卡片持有 `InstanceDraftState`（按 `instanceId + field` 索引的草稿值 + 脏标记）；保存时把全部脏字段一次提交；复位只清对应草稿；删除失败提示行渲染在实例列表之后、`addSlot` 之前。

## Data Models

### Domain Model

- `Config`：各包既有配置对象；本 spec 只新增 `forkInherit: boolean`（默认 `true`）。
- 包清单：`locale/*.json` 的 `meta` 段（`title` / `description`，需求 12 延后）；属展示数据，不进配置。
- `InstanceDraftState`：`Map<instanceId, { name?: string; limitMode?: LimitMode; thresholds?: Partial<Record<Dimension, string>> }>`，外加 `dirty: Set<fieldKey>`；生命周期与配置卡一致，保存或离开页面即清空。

### Data Contracts & Integration

- 写入接口沿用现有形态：成本面板仍走 `api.updateInstance(id, patch)`，但改为「保存时按实例聚合一次调用」。
- 工作树开关读取沿用配置对象投影（`worktree-switches.ts` 的键表），不新增接口。

## Error Handling

| 场景 | 响应 |
| --- | --- |
| 草稿越界 / 为空 | 拒绝提交该字段，保留已保存值，行内给出提示；`恢复默认` 保持可点以便退出非法态 |
| 保存失败 | 保留草稿，提示失败原因码；再次保存可重试 |
| 删除实例失败 | 列表之后、新增按钮之前给出一行提示（原因码 + 关闭），不自动消失 |
| 试听失败（无声卡 / 解码失败） | 静默降级，不弹错；不阻断配置编辑 |

## Testing Strategy

- **共享层单测**：`settings-field-row` 布尔壳在堆叠布局下的对齐属性；`action-row` 不再渲染标题、按钮在行首；`plugin-config-page` 在有可显示配置项时渲染节标题、没有时不渲染。
- **包级单测**：`dsh-git-worktree` 的 `forkInherit=false` 时不注册继承；`dsh-cost-panel` 的草稿语义（编辑不写盘、保存一次提交、复位不写盘、越界拒绝、删除失败行顺序）；`dsh-session-notification` 的试听取草稿音量。（需求 12 的 locale 断言随元数据延后。）
- **形态读数断言**：每页断言「开关右缘 == 复位右缘」「动作行无标题节点」「配置区无容器描边」「无 16px 裸文本状态句」——用 DOM 读数而非截图。
- **收尾**：按 `ui-design.md` 的屏核对要点逐屏复核（部署进宿主后一次观感对照），差异登记 `docs/todo/<日期>-<主题>.md`。
