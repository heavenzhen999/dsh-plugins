# 设计文档：20261229-open-in-editor-menu-config

## Overview

本功能统一 `dsh-open-in-editor` 在会话行/标题菜单、会话头「更多」菜单与工作区「…」菜单中的入口形态，把「复制目录」抽离为可独立控制的顶层行，并为已安装软件提供显隐与排序配置及设置卡表格。三个菜单目标共用同一套动作构造与分隔线规则，配置从两键扩展为四键；既有编辑器名册、定位、启动、默认编辑器持久化、图标内联与跨插件复用能力保持不变。

**用户**：使用本插件打开工作区或复制工作区路径的用户，以及调整本插件菜单行为的配置者。

**影响**：`dsh-open-in-editor` 的配置 schema/默认值、客户端设置读取、会话与工作区菜单贡献、设置卡组件、host 路由挂载门、i18n、文档与测试；不改变官方 `open-in-app`、宿主菜单/设置表单实现或跨插件服务面。

### Goals

- 三个菜单目标的父项统一为「在应用中打开 / Open in」与官方同款箭头图标，工作区菜单折叠为子菜单。
- 「复制目录」在三个目标均为顶层行，由 `showCopyDirectory` 独立控制，分隔线按固定规则出现。
- `editorPreferences` 支持已安装软件的显隐与顺序；设置卡只列出本机已安装软件并提供行内开关与上下移动。
- 既有打开、复制、默认编辑器、图标、跨插件复用与官方共存行为不回归；文档与测试同步。

### Non-Goals

- 不改插件包名、locale meta 展示名与包图标 `icon.svg`。
- 不改官方 `open-in-app`，不自动停用或隐藏官方入口。
- 不改编辑器名册 35 项、定位/启动实现、默认编辑器持久化与图标提取。
- 不改跨插件 `OpenInAppMenu` 组件的 props 与服务面。
- 不提供分隔线配置项、分组、搜索或批量显隐；不改版本号、不写 CHANGELOG、不发版、不推送。

## Boundary Commitments

### This Spec Owns

- `dsh-open-in-editor` 的配置值面、默认值与 host schema：新增 `showCopyDirectory`、`editorPreferences`，保留 `showMenuItems`、`showWorkspaceMenu` 的键名与默认值。
- 客户端配置读取、三个菜单目标的动作构造与挂载/观察逻辑、分隔线规则、父项文案与图标。
- 设置卡三个布尔字段行 + 已安装软件表格，以及 `editorPreferences` 的草稿/保存桥。
- `editors-api` 的强制刷新探测入口与设置卡加载/空/错误态。
- host 路由随插件生命周期常驻（不再按菜单开关摘除），保证所有开关关闭时设置卡仍能列出已安装软件。
- 相关 zh/en 文案、locale 元数据、README/README.en、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` 与测试。
- UI 契约 `ui-design.md`（SC-1）；`06-open-in-editor.html` 的表格块同步经 Open Design MCP 执行，不手写 HTML。

### Out of Boundary

- 宿主 `ctx.contextMenus` 的注册、排序、渲染与 `children` / `separatorBefore` 语义。
- 宿主 `dsh-settings`、`SettingsForm`、`SettingsFormModel` 与共享 `ConfigFieldSpec` 的形态扩展。
- 编辑器定位、启动、图标提取、默认编辑器持久化与 `/open-editor` 行为语义。
- 官方 `open-in-app` 的菜单文案、图标与行为；跨插件 `OpenInAppMenu` 的 props/服务面。
- 插件包名、展示元数据、包图标、版本号、CHANGELOG 与发布流程。

### Allowed Dependencies

- 宿主 `ctx.contextMenus`（`workspace` / `session` / `sessionHeader` 目标、`children`、`separatorBefore`、`notify`）。
- 宿主 `ctx.configForms`（`SettingsFormScope` 的 `getSnapshot` / `subscribe` / `mutate`）与 `@deepseek-ai/dsh-client-ui-primitives`（`Button`、`Switch`、`IconRightUpOutlineRegular` 等）。
- 共享包 `@heavenzhen999/dsh-plugin-shared/client` 的 `ContextMenuAction`、`SettingsFieldRow`、`SettingsResetButton`、`registerBundleConfigPage`、`ConfigCardProps`、`SHELL_TEXT_*`。
- 本包既有 `listInstalledEditors` / `openEditor`、`appLabelKeyOf`、`resolveWorkspacePath`、`EditorMenuIcon`、`CopyPathMenuIcon`。
- Open Design MCP（项目 `dsh-plugins`，屏 `06-open-in-editor.html`）作为设计稿唯一写入通道。
- 不新增第三方依赖。

### Revalidation Triggers

- 宿主 `ContextMenuAction` / `ContextMenuContribution` 的 `children`、`separatorBefore`、`observe`、目标类型或排序语义变化。
- 宿主 `SettingsFormScope` 的 `mutate` 形状、配置 schema 投影（volatile/plain）或设置表单字段转换规则变化。
- 共享 `registerBundleConfigPage`、`ConfigFieldSpec`、`SettingsFieldRow` / `SettingsResetButton` 的 props 或 DOM 钩子变化。
- 本包 `/editors` 响应形状、编辑器名册或 `listInstalledEditors` 缓存语义变化。
- `06-open-in-editor.html` 未同步出已安装软件表格块前，不得开始任何 `_UI: SC-1_` 实现任务。
- `ui-design.md` 的屏 ID、覆盖矩阵或 `06-open-in-editor.html` 节点标识变化。

## Architecture

### Existing Architecture Analysis

- 配置模块把 volatile 字段（进设置表单）与 plain 字段（进程内消费）分片；现有两键均为 volatile，客户端经 `configForms.get(NS)` 快照读取，缺省/非 ready 按默认开启处理。
- 菜单贡献经 `ctx.contextMenus.register` 注册，会话双目标 order 500、工作区 order 400；`resolve` 当前把全部编辑器与复制行放在同一块里，工作区为平铺行。
- 共享 `ConfigFieldSpec` 只有八种标量/文本形态，数组字段不能直接由标准字段行承载；`dsh-cost-panel` 已有「隐藏草稿标记字段 + 包装 `SettingsFormScope` 拦截保存 + 直接 `scope.mutate`」的成熟模式。
- host 路由当前按 `showMenuItems ∨ showWorkspaceMenu` 摘挂；设置卡在所有开关关闭时仍需 `/editors` 探测已安装软件，因此该门需要调整。
- `listInstalledEditors` 对非空结果做模块级永久缓存，失败返回 `[]`；设置卡需要重新探测并区分空/错误态。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  HostMenus[Host Context Menus] --> SessionContribution[Session Menu Contribution]
  HostMenus --> WorkspaceContribution[Workspace Menu Contribution]
  SessionContribution --> ActionBuilder[Editor Menu Action Builder]
  WorkspaceContribution --> ActionBuilder
  ActionBuilder --> PreferenceResolver[Editor Preferences Resolver]
  ActionBuilder --> EditorsApi[Editors API]
  SessionContribution --> ConfigReaders[Config Readers]
  WorkspaceContribution --> ConfigReaders
  ConfigReaders --> ConfigSchema[Config Schema and Defaults]

  HostForm[Host Settings Form] --> SettingsCard[SettingsCard]
  SettingsCard --> BooleanRows[Boolean Field Rows]
  SettingsCard --> EditorTable[EditorPreferencesTable]
  EditorTable --> PreferenceResolver
  EditorTable --> EditorsApi
  EditorTable --> DraftControl[Editor Preferences Draft Control]
  DraftControl --> ScopeBridge[Settings Scope Bridge]
  ScopeBridge --> HostForm
  SettingsCard --> ConfigReaders
```

**Architecture Integration**：

- 选定模式：在既有贡献与设置卡结构上做「共用构造器 + 独立表格组件」的混合扩展。
- 领域边界：菜单贡献只负责目标差异与生命周期；动作构造器负责父项/子项/复制行/分隔线；偏好解析纯函数同时服务菜单与表格；设置卡只负责草稿与保存桥，不直接写配置文件。
- 保留既有模式：配置值面 `CONFIG_DEFAULTS` 唯一真源；菜单贡献 `order`、`observe`、幂等注销；`registerBundleConfigPage` 注册；草稿标记字段 + scope 包装保存桥沿用 `dsh-cost-panel` 先例。
- 新组件理由：`EditorPreferencesTable` 承载宿主与共享包都不存在的行内开关 + 上下移动表格；`editor-actions.ts` 收敛三个目标的重复动作构造。
- Steering 符合度：不新增依赖、不改共享字段形态、不把视觉取值写入需求/设计，UI 结构由 `ui-design.md` 承载。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 UI | React 18、现有 CSS Modules、宿主 primitives | 设置卡表格与布尔行 | 不新增依赖 |
| 配置 | `@deepseek-ai/schemastery`、共享 `ConfigFieldSpec` | 四键 schema、默认值与设置卡字段 | 数组走 volatile 字段 + scope 写入 |
| 菜单 | 宿主 `ctx.contextMenus` | 三个目标的贡献、子项与分隔线 | 复用既有目标与 order |
| 测试 | Vitest、Testing Library、jsdom | 单元/集成/UI 测试 | 沿用包内测试替身 |
| 设计 | Open Design MCP（项目 `dsh-plugins`） | `06-open-in-editor.html` 表格块同步 | 不手写 HTML |

## File Structure Plan

### Directory Structure

```
packages/dsh-open-in-editor/src/
├── shared/
│   ├── config.ts                              # CONFIG_DEFAULTS 四键与 ENTRY_ID
│   ├── types/config.ts                        # ConfigValues / Config
│   ├── types/editor-preference.ts             # EditorPreference
│   └── editor-preferences.ts                  # 新增：顺序与显隐纯解析
├── host/
│   ├── behaviors/config.ts                    # schema 四键（新增两键）
│   └── index.ts                               # 路由常驻挂载
└── client/
    ├── index.ts                               # 贡献挂载门、设置源观察、设置卡注册
    ├── i18n/index.ts                          # 新文案键与标签
    └── components/
        ├── menu/
        │   ├── editor-actions.ts              # 新增：三目标共用动作构造器
        │   ├── session-menu-contribution.ts   # 会话双目标改用构造器与配置读取
        │   ├── workspace-menu-contribution.ts # 工作区折叠与顶层复制行
        │   ├── context-menu-register.ts       # 父项图标改为官方箭头图标
        │   ├── register.ts                    # 配置读取辅助扩展
        │   └── editors-api.ts                 # 新增强制刷新探测
        └── settings/
            ├── fields.ts                      # 三布尔字段 + 隐藏草稿标记字段
            ├── settings-card.tsx              # 三布尔行 + 表格接线
            ├── register.ts                    # scope 包装与草稿控制注入
            ├── editor-preferences-table.tsx   # 新增：已安装软件表格
            ├── editor-preferences-table.module.css # 新增：表格样式
            └── editor-preferences-draft.ts    # 新增：保存桥
```

### New Files

- `packages/dsh-open-in-editor/src/shared/editor-preferences.ts` — 编辑器顺序/显隐纯解析函数与类型；供菜单与设置卡共用。
- `packages/dsh-open-in-editor/src/client/components/menu/editor-actions.ts` — 构造父项、编辑器子项、顶层复制行与分隔线的共用函数。
- `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.tsx` — 已安装软件表格（显示开关、上移/下移、恢复默认、加载/空/错误态）。
- `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.module.css` — 表格布局样式。
- `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-draft.ts` — `EditorPreferencesDraftControl` 保存桥。

### Modified Files

- `packages/dsh-open-in-editor/src/shared/config.ts` — `CONFIG_DEFAULTS` 增加 `showCopyDirectory: true`、`editorPreferences: []`。
- `packages/dsh-open-in-editor/src/shared/types/config.ts` — `ConfigValues` / `Config` 增加两键；`EditorPreference` 类型落在 `types/editor-preference.ts` 并在 `types/index.ts` 再导出（满足共享类型文件只含 `ConfigValues` / `Config` 两接口的门禁）。
- `packages/dsh-open-in-editor/src/host/behaviors/config.ts` — schema 增加 `showCopyDirectory`（volatile boolean）与 `editorPreferences`（volatile 数组，默认 `CONFIG_DEFAULTS.editorPreferences`）。
- `packages/dsh-open-in-editor/src/host/index.ts` — 去掉路由的菜单开关 OR 门与 volatile 重判，路由随插件生命周期常驻。
- `packages/dsh-open-in-editor/src/client/index.ts` — 贡献挂载门改为相关开关 OR；`observe` 增加设置 scope 源；`resolve` 读取最新设置；设置卡注册传入包装 scope 与草稿控制。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts` — 新增 `readShowCopyDirectory`、`readEditorPreferences` 等 fail-open 读取。
- `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts` — 改用动作构造器：父项改名/换图标、复制行顶层化、按配置过滤。
- `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts` — 折叠为父项 + 子项、复制行顶层化、分隔线。
- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts` — `OPEN_WITH_MENU_ICON_KEY` 槽组件改为 `IconRightUpOutlineRegular`。
- `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts` — 新增 `refreshInstalledEditors`。
- `packages/dsh-open-in-editor/src/client/components/settings/fields.ts` — 增加 `showCopyDirectory` 布尔字段与 `EDITOR_PREFERENCES_DRAFT_FIELD` 隐藏标记字段。
- `packages/dsh-open-in-editor/src/client/components/settings/settings-card.tsx` — 渲染三布尔行与 `EditorPreferencesTable`，管理表格草稿与保存桥。
- `packages/dsh-open-in-editor/src/client/components/settings/register.ts` — 包装 `ctx.configForms` scope，拦截草稿标记并写入 `editorPreferences`。
- `packages/dsh-open-in-editor/src/client/i18n/index.ts` — 父项文案改为「在应用中打开 / Open in」，新增三个开关与表格文案键。
- `packages/dsh-open-in-editor/locale/zh.json`、`locale/en.json` — 更新插件描述。
- `packages/dsh-open-in-editor/README.md`、`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` — 同步菜单形态、四配置项与分隔线规则。
- 测试文件：`tests/client/components/menu/session-menu-contribution.spec.ts`、`workspace-menu-contribution.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client-index.spec.ts`、`tests/host/behaviors/config.spec.ts`、`tests/host/behaviors/index.spec.ts`、`tests/client/i18n/locales.spec.ts` 等同步更新，并新增 `editor-preferences` 解析、动作构造器、表格与保存桥测试。

### External Design Asset

- `~/Workspaces/open-design-workspace/dsh-plugins/06-open-in-editor.html` — 配置节新增已安装软件表格块与相关几何表行，仅经 Open Design MCP 生成/修改。
- 前置检查点：在开始任何带 `_UI: SC-1_` 的实现任务之前，必须确认该稿面已同步出表格块；未同步时 UI 任务不得开工。

## System Flows

### 菜单解析与分隔线

```mermaid
flowchart TD
  Open[Menu opened] --> Resolve[Contribution resolve]
  Resolve --> Read[Read settings snapshot]
  Read --> GateOpen{Open entry enabled}
  Read --> GateCopy{Copy row enabled}
  GateOpen --> Editors[Resolve visible installed editors]
  Editors --> Parent[Build parent action with children]
  GateCopy --> Copy[Build top level copy action]
  Parent --> Sep[Apply separator rules]
  Copy --> Sep
```

- 关键决策：`resolve` 每次读取最新设置快照，不依赖重新挂载；贡献在相关开关的 OR 为真时保持注册，全部关闭时注销；`observe` 同时监听 locale、会话列表（会话目标）与设置 scope。

### 设置卡保存 `editorPreferences`

```mermaid
flowchart TD
  Edit[Table edit] --> Draft[Update local draft]
  Draft --> Marker[Stage draft marker field]
  Save[Host save] --> Model[Host form model]
  Model --> Bridge[Settings scope bridge]
  Bridge --> HasMarker{Marker op present}
  HasMarker -->|yes| Merge[Read pending preferences and merge op with remaining ops]
  HasMarker -->|no| Single[Single scope mutate]
  Merge --> Single
  Single --> Result[Host accepts or rejects all ops]
```

- 关键决策：表格草稿保存在卡片本地状态；任何表格变更只 stage 隐藏标记字段；保存时由 scope 包装层拦截标记 op，读取待写入的 `editorPreferences` 值，与其余字段 op **合并为一次** `scope.mutate` 调用（同一 revision），不先写数组再写其余字段；宿主要么接受全部 op，要么拒绝全部 op，保存失败保持宿主表单的失败态且不产生部分写入。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7 | 父项命名/图标、工作区折叠、编辑器打开行为 | `EditorMenuActionBuilder`、`SessionMenuContribution`、`WorkspaceMenuContribution`、`ContextMenuIconRegistry` | 菜单动作构造器、菜单贡献契约 | 菜单解析流程 |
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7 | 复制目录顶层化与独立开关 | `EditorMenuActionBuilder`、`ConfigReaders`、`ConfigSchema`、两个菜单贡献 | 配置读取、菜单贡献契约 | 菜单解析流程 |
| 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10 | `editorPreferences` 语义与设置卡表格 | `EditorPreferenceResolver`、`EditorPreferencesTable`、`SettingsCard`、`EditorPreferencesDraftControl`、`SettingsScopeBridge`、`EditorsApi` | 解析函数、表格 props、保存桥 | 设置卡保存流程 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | 既有开关收窄、独立性与文案 | `ConfigReaders`、`ClientCompositionRoot`、`SettingsCard`、`ConfigSchema` | 配置读取、挂载门、字段表 | 菜单解析流程 |
| 5.1, 5.2, 5.3, 5.4, 5.5, 5.6 | 分隔线规则 | `EditorMenuActionBuilder`、两个菜单贡献 | 分隔线选项 | 菜单解析流程 |
| 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8 | 既有能力保持、生命周期、文档测试 | 既有编辑器/服务模块、菜单贡献生命周期、`ClientCompositionRoot`、文档与测试 | 既有服务面 | 菜单解析流程 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| `ConfigSchemaAndDefaults` | 配置 | 四键 schema、默认值与类型 | 2.4, 3.1, 4.1, 4.2, 4.5 | 共享 `ConfigValues` | State |
| `ConfigReaders` | 客户端配置 | fail-open 读取四键快照 | 2.4, 3.1, 4.1, 4.2, 4.3, 4.5 | `SettingsFormScope` | Service |
| `EditorPreferenceResolver` | 共享逻辑 | 计算已安装编辑器顺序与显隐 | 3.1, 3.2, 3.3, 3.6 | `EditorId`、`EditorPreference` | Service |
| `EditorMenuActionBuilder` | 菜单 | 构造父项、子项、顶层复制行与分隔线 | 1.1–1.7, 2.1–2.7, 5.1–5.6 | 宿主 `ContextMenusLike`、`EditorsApi`（P0） | Service |
| `SessionMenuContribution` | 菜单 | 会话行/标题与会话头目标接线 | 1.1–1.7, 2.1–2.7, 4.1–4.5, 5.3–5.6 | `EditorMenuActionBuilder`、`ConfigReaders`（P0） | Service |
| `WorkspaceMenuContribution` | 菜单 | 工作区菜单折叠与接线 | 1.1–1.7, 2.1–2.7, 4.2–4.5, 5.1–5.2, 5.5–5.6 | `EditorMenuActionBuilder`、`ConfigReaders`（P0） | Service |
| `ContextMenuIconRegistry` | 菜单图标 | 注册官方箭头父项图标与编辑器图标 | 1.1 | 宿主 `contextMenu.icon` 槽（P0） | Service |
| `EditorPreferencesTable` | 设置 UI | 已安装软件表格、开关与上下移动 | 3.4–3.9 | 宿主 `Switch` / `Button`、共享 `SettingsResetButton`（P0） | State |
| `EditorPreferencesDraftControl` | 设置 UI | 表格草稿与保存桥 | 3.10 | 无 | Service |
| `SettingsScopeBridge` | 设置 UI | 拦截草稿标记并写入数组配置 | 3.1, 3.10, 4.6 | 宿主 `SettingsFormScope.mutate`（P0） | Service |
| `SettingsCard` | 设置 UI | 三布尔行 + 表格接线与草稿管理 | 3.4–3.10, 4.6 | 共享 `SettingsFieldRow`、`EditorPreferencesTable`（P0） | State |
| `EditorsApi` | 客户端数据 | 缓存读取与强制刷新已安装编辑器 | 3.7, 3.8, 6.1 | 本包 `/editors` 路由（P0） | API |
| `ClientCompositionRoot` | 客户端接线 | 贡献挂载门、观察源与设置卡注册 | 4.1–4.6, 6.4, 6.5 | 宿主 `ctx.contextMenus`、`ctx.configForms`（P0） | Service |
| `HostCompositionRoot` | Host | 路由常驻注册与既有存储装配 | 3.7, 3.8, 4.4, 6.1 | 宿主 `webServer`、`subprocess`（P0） | Service |

### 配置域

#### ConfigSchemaAndDefaults

| 字段 | 细节 |
| --- | --- |
| Intent | 定义四个配置键的值面、默认值与 host schema |
| Requirements | 2.4, 3.1, 4.1, 4.2, 4.5 |

**Responsibilities & Constraints**

- `CONFIG_DEFAULTS` 增加 `showCopyDirectory: true` 与 `editorPreferences: []`；既有两键默认值不变。
- `EditorPreference` 为 `{ id: string; visible: boolean }`；`editorPreferences` 元素字段在 schema 内带默认值，字段本身标 `.volatile()`，默认值直接引用 `CONFIG_DEFAULTS.editorPreferences`。
- 非法类型值由 schema 拒收；旧键 `showCopyPath` / `showWorkspaceEditorRows` 保持忽略，不复活。

**Dependencies**

- 入向：无（配置真源）。
- 出向：`ConfigReaders`、`SettingsScopeBridge`（P0）。

**Contracts**：State [x]

```typescript
export interface EditorPreference {
  readonly id: string
  readonly visible: boolean
}

export interface ConfigValues {
  showMenuItems: boolean
  showWorkspaceMenu: boolean
  showCopyDirectory: boolean
  editorPreferences: readonly EditorPreference[]
}

export interface Config {
  showMenuItems: Volatile<boolean>
  showWorkspaceMenu: Volatile<boolean>
  showCopyDirectory: Volatile<boolean>
  editorPreferences: Volatile<readonly EditorPreference[]>
}
```

- 前置条件：schema 字段名与 `ConfigValues` 一致。
- 后置条件：解析结果包含四键默认值。
- 不变量：默认值只在 `src/shared/config.ts` 定义一次。

#### ConfigReaders

| 字段 | 细节 |
| --- | --- |
| Intent | 从设置 scope 快照 fail-open 读取四键与设置观察源 |
| Requirements | 2.4, 3.1, 4.1, 4.2, 4.3, 4.5 |

**Responsibilities & Constraints**

- 既有 `readShowMenuItems` 与 `readWorkspaceMenuConfig` 保留语义；新增 `readShowCopyDirectory(scope)` 与 `readEditorPreferences(scope)`。
- `undefined`、非 `ready`、字段缺失或非法形状按默认值处理：布尔默认 `true`，偏好默认 `[]`；仅显式 `false` 关闭。
- `editorPreferences` 过滤非对象/非字符串 id/非布尔 visible 的条目；重复 id 以首次出现为准。

**Dependencies**

- 入向：`SettingsFormScope` 快照（P0）。
- 出向：`EditorPreferenceResolver`、菜单贡献与 `SettingsCard`（P0）。

**Contracts**：Service [x]

```typescript
export function readShowMenuItems(scope: SettingsScopeLike | undefined): boolean
export function readWorkspaceMenuConfig(scope: SettingsSnapshotRead): WorkspaceMenuConfig
export function readShowCopyDirectory(scope: SettingsSnapshotRead | undefined): boolean
export function readEditorPreferences(scope: SettingsSnapshotRead | undefined): readonly EditorPreference[]
export function settingsObservableSource(scope: SettingsScopeLike): ContextMenuObservableSnapshot<unknown>
```

- 前置条件：scope 快照可能处于 loading/unavailable。
- 后置条件：返回合法布尔或合法偏好数组，不抛错。
- 不变量：读取函数不缓存旧值，菜单 `resolve` 每次现取。

#### EditorPreferenceResolver

| 字段 | 细节 |
| --- | --- |
| Intent | 将已安装编辑器 id 与配置偏好解析为菜单/表格共用的顺序与显隐结果 |
| Requirements | 3.1, 3.2, 3.3, 3.6 |

**Responsibilities & Constraints**

- 输入：已安装编辑器 id 列表（来自探测结果）与 `editorPreferences` 数组。
- 输出：已安装编辑器的有序列表，每项 `{ id, visible }`；偏好中不存在的已安装项按名册顺序追加且 `visible: true`；未安装或名册外 id 忽略；重复 id 取首次出现。
- 纯函数，无 IO、无 React、无配置库依赖，放在 `src/shared/editor-preferences.ts`。

**Dependencies**

- 入向：`EditorId` 类型、`EditorPreference` 类型（P0）。
- 出向：`EditorMenuActionBuilder`、`EditorPreferencesTable`（P0）。

**Contracts**：Service [x]

```typescript
export interface ResolvedEditorPreference {
  readonly id: EditorId
  readonly visible: boolean
}

export function resolveEditorPreferences(
  installedIds: readonly EditorId[],
  preferences: readonly EditorPreference[],
): readonly ResolvedEditorPreference[]
```

- 前置条件：`installedIds` 为本次探测得到的已安装列表。
- 后置条件：结果只含已安装 id，无重复，顺序满足偏好优先、未列项按名册顺序追加。
- 不变量：不修改输入数组。

### 菜单域

#### EditorMenuActionBuilder

| 字段 | 细节 |
| --- | --- |
| Intent | 为三个菜单目标构造统一的父项、编辑器子项、顶层复制行与分隔线 |
| Requirements | 1.1–1.7, 2.1–2.7, 5.1–5.6 |

**Responsibilities & Constraints**

- 父项：`id: 'openWith'`、`label: t('menu.toggle')`（文案改为「在应用中打开 / Open in」）、`icon: { key: OPEN_WITH_MENU_ICON_KEY }`；仅当打开入口启用且存在可见编辑器时返回，`children` 为可见编辑器子项。
- 编辑器子项：`id: 'editor:<id>'`，标签由调用方 `labelOf` 决定（会话目标用应用名，工作区目标用「在 {name} 中打开」），图标沿用默认态变体与内联 `src`，运行逻辑复用 `openEditor` + `inFlight` 去重 + 失败提示。
- 顶层复制行：`id: 'copy-path'`，仅在 `showCopyDirectory` 启用时返回；不放进父项 `children`；运行逻辑沿用 `writeClipboard` 与 `failureLabel`。
- 分隔线：由调用方传入 `{ parent, copy }` 布尔；工作区目标父项或首项复制行 `separatorBefore: true`，会话头目标父项 `separatorBefore: true`，三个目标的复制行 `separatorBefore: true`；不产生重复分隔线。
- 所有目标共用同一函数，目标差异只在 `labelOf`、分隔线选项与配置读取门。

**Dependencies**

- 入向：`ConfigReaders`、`EditorPreferenceResolver`、`EditorsApi`（P0）。
- 出向：宿主 `ContextMenusLike` 与共享 `ContextMenuAction` 形状（P0）。

**Contracts**：Service [x]

```typescript
export interface EditorMenuActionOptions {
  readonly installed: readonly BuiltinEditorStatus[]
  readonly preferences: readonly EditorPreference[]
  readonly directory: string
  readonly openEntry: boolean
  readonly copyEntry: boolean
  readonly labelOf: (entry: BuiltinEditorStatus) => string
  readonly separator: { readonly parent: boolean; readonly copy: boolean }
}

export interface EditorMenuActionDeps {
  readonly contextMenus: ContextMenusLike
  readonly t: MenuTranslate
  readonly inFlight: Set<string>
  readonly isDisposed: () => boolean
}

export function buildEditorMenuActions(
  deps: EditorMenuActionDeps,
  options: EditorMenuActionOptions,
): readonly ContextMenuAction[]
```

- 前置条件：调用方已完成路径解析与编辑器探测。
- 后置条件：返回顺序为「父项（可选）→ 顶层复制行（可选）」，无空父项。
- 不变量：`openEntry` 与 `copyEntry` 互不控制对方；复制行不进入子菜单。

#### SessionMenuContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 为 `session` 与 `sessionHeader` 目标提供配置感知的打开入口与复制行 |
| Requirements | 1.1–1.7, 2.1–2.7, 4.1–4.5, 5.3–5.6 |

**Responsibilities & Constraints**

- `id: 'dsh-open-in-editor.openWith'`、`order: 500` 不变；两个目标共用同一解析逻辑。
- `observe` 返回 locale 源、会话列表源与设置 scope 源；`resolve` 读取 `showMenuItems`、`showCopyDirectory`、`editorPreferences`，按 `EditorMenuActionBuilder` 产出。
- 会话路径解析保持显式 `path` → worktree → 会话 cwd 的既有优先级；`sessionHeader` 父项与复制行带分隔标记，`session` 复制行带分隔标记。
- 中止、注销、异步结果丢弃与重复点击忽略语义保持。

**Dependencies**

- 入向：`ConfigReaders`、`EditorMenuActionBuilder`、`resolveWorkspacePath`（P0）。
- 出向：宿主 `ContextMenusLike`（P0）。

**Contracts**：Service [x]

- 贡献契约沿用 `ContextMenuContribution<'session' | 'sessionHeader'>`；新增依赖字段 `readSettings` 与 `settingsSource`（可选，缺省按默认值）。

#### WorkspaceMenuContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 为 `workspace` 目标提供折叠后的父项与顶层复制行 |
| Requirements | 1.1–1.7, 2.1–2.7, 4.2–4.5, 5.1–5.2, 5.5–5.6 |

**Responsibilities & Constraints**

- `id: 'dsh-open-in-editor.workspace'`、`order: 400` 不变；编辑器行不再平铺。
- 读取 `showWorkspaceMenu`、`showCopyDirectory`、`editorPreferences`；父项与复制行由 `EditorMenuActionBuilder` 产出。
- 工作区菜单首项（父项或父项关闭时的复制行）前带分隔线；父项与复制行同时存在时复制行前再带分隔线。
- 直接使用目标工作区 `path`，不做会话路径解析。

**Dependencies**

- 入向：`ConfigReaders`、`EditorMenuActionBuilder`、`EditorsApi`（P0）。
- 出向：宿主 `ContextMenusLike`（P0）。

**Contracts**：Service [x]

- 贡献契约沿用 `ContextMenuContribution<'workspace'>`；新增 `readSettings` 与 `settingsSource` 依赖。

#### ContextMenuIconRegistry

| 字段 | 细节 |
| --- | --- |
| Intent | 注册父项官方箭头图标与既有编辑器/复制行图标 |
| Requirements | 1.1 |

**Responsibilities & Constraints**

- `OPEN_WITH_MENU_ICON_KEY` 槽组件改为宿主 `IconRightUpOutlineRegular`，与官方 `open-in-app` 父项图标同款。
- 编辑器普通/默认态图标与复制目录图标注册保持不变。

**Dependencies**

- 入向：宿主 `@deepseek-ai/dsh-client-ui-primitives`（P0）。
- 出向：`contextMenu.icon` 槽（P0）。

**Contracts**：Service [x]

- 槽注册键与 `context-menu-register.ts` 既有 key 不变；仅父项组件实现替换。

### 设置域

#### EditorPreferencesTable

| 字段 | 细节 |
| --- | --- |
| Intent | 在设置卡中展示本机已安装软件并提供逐行显隐与上下排序 |
| Requirements | 3.4–3.9 |

**Responsibilities & Constraints**

- 只渲染探测到的已安装软件；未安装软件不渲染。
- 行顺序按 `resolveEditorPreferences` 结果；每行提供显示开关、上移/下移按钮；首行上移与末行下移禁用；提供块级「恢复默认」文字按钮。
- 状态：`loading` 显示加载态；`error` 显示错误态；无已安装软件显示空态；只读时所有控件禁用。
- 变更通过 `onChange(next)` 交给 `SettingsCard` 更新本地草稿；不直接写盘。

**Dependencies**

- 入向：`EditorPreferenceResolver`、`EditorsApi` 探测结果、宿主 `Switch` / `Button`、共享 `SettingsResetButton`（P0）。
- 出向：`SettingsCard` 草稿回调（P0）。

**Contracts**：State [x]

```typescript
export type EditorListStatus = 'loading' | 'ready' | 'error'

export interface EditorPreferencesTableProps {
  readonly installed: readonly BuiltinEditorStatus[]
  readonly status: EditorListStatus
  readonly value: readonly EditorPreference[]
  readonly disabled: boolean
  readonly t: ConfigPageTranslate
  readonly onChange: (next: readonly EditorPreference[]) => void
  readonly onReset: () => void
}
```

- 前置条件：`value` 为当前生效偏好；`installed` 只含已安装条目。
- 后置条件：行操作产出新的完整 `EditorPreference[]`，顺序即当前表格顺序。
- 不变量：表格不显示未安装软件；不直接调用配置写入。

#### EditorPreferencesDraftControl

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `SettingsCard` 与设置 scope 包装层之间传递表格草稿保存动作 |
| Requirements | 3.10 |

**Responsibilities & Constraints**

- 沿用 `dsh-cost-panel` 的「注册期创建、卡片绑定、包装层读取」模式，但由 `save()` 改为 `pending()`：卡片绑定待写入值读取器，包装层保存时取走待写入值。
- `pending()` 返回 `undefined` 表示无草稿变更；返回 `readonly EditorPreference[]` 表示本次保存要写入的完整数组。

**Dependencies**

- 入向：`SettingsCard`（P0）。
- 出向：`SettingsScopeBridge`（P0）。

**Contracts**：Service [x]

```typescript
export interface EditorPreferencesDraftControl {
  setPending(source: (() => readonly EditorPreference[] | undefined) | null): void
  pending(): readonly EditorPreference[] | undefined
}
```

#### SettingsScopeBridge

| 字段 | 细节 |
| --- | --- |
| Intent | 包装宿主设置 scope，把表格草稿标记转成 `editorPreferences` 数组写入 |
| Requirements | 3.1, 3.10, 4.6 |

**Responsibilities & Constraints**

- `registerSettingsCard` 包装 `ctx.configForms.get(NS)` 返回的 scope；`mutate(ops, revision)` 中若含 `EDITOR_PREFERENCES_DRAFT_FIELD` 的 op，则过滤该 op，调用 `draftControl.pending()` 取待写入数组；若返回 `undefined`，只转发其余 op（无其余 op 时直接返回 `true`），不追加数组 op；否则把 `{ op: 'set', path: ['editorPreferences'], value: next }` 追加到其余 op 中，**只调用一次**原 scope `mutate(combined, revision)`。
- 无标记 op 时原样调用 `scope.mutate(ops, revision)`；任何一次 `mutate` 失败都返回 `false`，不会出现只写入 `editorPreferences` 或只写入布尔字段的部分保存。
- 不扩展共享 `ConfigFieldSpec`；卡片注册、早退与缺失 `configForms` 的 fail-open 行为保持。

**Dependencies**

- 入向：宿主 `SettingsFormScope`（P0）、`EditorPreferencesDraftControl`（P0）。
- 出向：宿主设置写入（P0）。

**Contracts**：Service [x]

- `mutate` 形状沿用 `SettingsFormScope`；标记字段常量从 `fields.ts` 导入。

#### SettingsCard

| 字段 | 细节 |
| --- | --- |
| Intent | 渲染三个布尔配置行与已安装软件表格，管理表格草稿与保存桥 |
| Requirements | 3.4–3.10, 4.6 |

**Responsibilities & Constraints**

- 布尔行按 `FIELDS` 顺序渲染 `showMenuItems`、`showWorkspaceMenu`、`showCopyDirectory`，使用共享 `SettingsFieldRow` 与恢复默认按钮。
- 表格块读取 `state.value.editorPreferences` 作为已保存值，维护本地草稿；表格变更时 stage `EDITOR_PREFERENCES_DRAFT_FIELD` 标记；保存前不写盘。
- 卡片挂载时调用 `refreshInstalledEditors`，管理 `loading` / `ready` / `error` 状态与卸载中止；探测失败不影响三个开关的编辑与保存。
- 注册 `draftControl.setPending`：卡片提供 `pending()` 读取器，草稿相对已保存值无变化时返回 `undefined`，否则返回当前表格顺序对应的完整 `EditorPreference[]`；数组写入由 `SettingsScopeBridge` 合并进同一次保存。

**Dependencies**

- 入向：`SettingsFieldRow`、`SettingsResetButton`、`EditorPreferencesTable`、`EditorPreferencesDraftControl`、`EditorsApi`（P0）。
- 出向：宿主设置保存（P0）。

**Contracts**：State [x]

```typescript
export interface SettingsCardProps extends ConfigCardProps {
  readonly draftControl?: EditorPreferencesDraftControl
}
```

- 前置条件：`state.value` 可含四键；缺失时按默认值。
- 后置条件：保存成功后 `editorPreferences` 与三个布尔字段一起落库。
- 不变量：表格草稿与宿主字段草稿分离；无表格变更不产生写操作。

#### EditorsApi

| 字段 | 细节 |
| --- | --- |
| Intent | 提供菜单缓存读取与设置卡强制刷新探测 |
| Requirements | 3.7, 3.8, 6.1 |

**Responsibilities & Constraints**

- 保留 `listInstalledEditors(signal)` 的缓存读取语义供菜单使用。
- 新增 `refreshInstalledEditors(signal)`：绕过缓存重新请求 `/editors`；成功且非空时更新缓存；失败返回 `null`（不抛错、不清空已有缓存）。
- 响应校验继续复用 `isEditorStatus` 过滤，保证只接受名册内条目。

**Dependencies**

- 入向：本包 `/editors` 路由（P0）。
- 出向：菜单贡献与 `SettingsCard`（P0）。

**Contracts**：API [x]

```typescript
export function listInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[]>
export function refreshInstalledEditors(
  signal?: AbortSignal,
): Promise<readonly BuiltinEditorStatus[] | null>
```

- 前置条件：运行环境可访问本包 `/editors` 路由。
- 后置条件：成功返回条目数组（可为空），失败返回 `null`。
- 不变量：请求失败不抛出异常。

### 组合根

#### ClientCompositionRoot

| 字段 | 细节 |
| --- | --- |
| Intent | 装配设置读取、贡献挂载门、观察源与设置卡注册 |
| Requirements | 4.1–4.6, 6.4, 6.5 |

**Responsibilities & Constraints**

- 会话贡献挂载门：`showMenuItems || showCopyDirectory`；工作区贡献挂载门：`showWorkspaceMenu || showCopyDirectory`；任一相关开关变化时按 OR 重判，全部关闭时注销贡献。
- 贡献 `resolve` 每次读取最新设置快照；`observe` 增加设置 scope 源，locale/会话列表源保持。
- 设置卡注册改为传入包装后的 scope 与 `draftControl`；缺 `configForms` 时仍按字段默认值成页且可早退菜单注入。
- `openInEditorMenu` 服务出口与跨插件组件保持原样。

**Dependencies**

- 入向：宿主 `ctx.contextMenus`、`ctx.configForms`、`ctx.sessions`、`ctx.locale`、`ctx.slots`（P0）。
- 出向：两个菜单贡献、设置卡注册（P0）。

**Contracts**：Service [x]

- 导出 `apply`、`inject` 不变；新增内部 `settingsObservableSource(scope)` 适配。

#### HostCompositionRoot

| 字段 | 细节 |
| --- | --- |
| Intent | 让 `/editors` 与 `/open-editor` 路由随插件生命周期常驻 |
| Requirements | 3.7, 3.8, 4.4, 6.1 |

**Responsibilities & Constraints**

- 移除 `menuInjectionEnabled` 的菜单开关 OR 门与 `loader/volatile-update` 重判；`makeRoutes` 在 `ctx.effect` 内注册一次，卸载时释放。
- 保留 `editorRuntime`、`iconStore`、`lastOpenedStore` 的装配与释放语义；配置 schema 仍由模块根导出 `Config`。
- 影响：所有开关关闭时 `/editors` 仍可用于设置卡探测，跨插件 `OpenInAppMenu` 仍可打开编辑器。

**Dependencies**

- 入向：宿主 `webServer`、`subprocess`、`storageDomain`（P0）。
- 出向：本包路由与既有存储（P0）。

**Contracts**：Service [x]

- `apply(ctx, config)` 签名不变；配置读取不再影响路由挂载。

## Data Models

### Domain Model

- `EditorPreference` 是值对象：`id` 为名册 id 字符串，`visible` 为布尔；数组整体构成用户对已安装软件顺序与显隐的偏好。
- 不变量：解析时只保留本机已安装且属于名册的 id；未出现在偏好数组中的已安装 id 按名册顺序追加且默认可见；重复 id 以首次出现为准。

### Logical Data Model

- 设置命名空间 `heavenzhen999-dsh-open-in-editor` 中保存四个键：三个布尔与一个偏好数组；默认值来自 `CONFIG_DEFAULTS`。
- 偏好数组是稀疏偏好：只记录用户显式调整过的已安装条目即可，未列条目走默认规则；保存表格时写入当前已安装条目的完整顺序与显隐。
- 无独立存储、无迁移、无版本号；旧配置键继续被 schemastery 非 strict 静默忽略。

### Data Contracts & Integration

- 本功能不新增或修改 HTTP 路由载荷；`/editors` 响应形状不变。
- 设置表单写入通过既有 `SettingsFormScope.mutate` 路径 op：`{ op: 'set', path: ['editorPreferences'], value: EditorPreference[] }`，由宿主设置服务按 schema 校验并持久化。
- 菜单动作保持共享 `ContextMenuAction` 形状：父项 `id: 'openWith'`、子项 `id: 'editor:<id>'`、复制行 `id: 'copy-path'`；`separatorBefore` 仅由构造器按规则设置。

## Error Handling

### Error Strategy

- 配置读取失败/缺失：读取函数按默认值 fail-open，不抛错、不隐藏全部菜单项。
- 已安装软件探测失败：`refreshInstalledEditors` 返回 `null`；设置卡进入错误态并保留三个开关编辑与保存，不崩溃。
- 表格保存失败：`scope.mutate` 返回 `false`，设置 scope 包装层返回 `false`，宿主表单保持失败态并可重试；草稿不清空。
- 菜单异步失败：保持既有取消/中止丢弃、打开失败 `notify`、复制失败 `failureLabel`、重复点击忽略语义。
- 无效偏好条目：读取时过滤非法形状，解析时忽略未安装/未知 id，不产生菜单空项或异常。

### Error Categories and Responses

- 用户配置错误：无效类型由 schema 拒收；偏好数组内非法条目按读取规则忽略。
- 运行时失败：编辑器探测失败显示设置卡错误态；打开/复制失败沿用既有提示。
- 宿主能力缺失：`contextMenus` 缺席时不注入替代菜单；`configForms` 缺席时设置卡按默认值成页；路由仍常驻。

### Monitoring

- 不新增日志或监控出口；继续遵循现有约定（不写 `console.error`，失败经宿主提示或表单失败态呈现）。

## Testing Strategy

### 单元测试

- `resolveEditorPreferences`：偏好顺序、隐藏项、未列项按名册顺序追加、重复 id 首次生效、未安装/未知 id 忽略。
- `readShowCopyDirectory` / `readEditorPreferences`：缺省/非 ready/非法形状 fail-open，显式 `false` 生效。
- `buildEditorMenuActions`：父项/子项/顶层复制行与分隔线在开关组合、无可见编辑器、无已装编辑器下的输出。
- `Config` schema：四键默认值、数组元素校验与旧键忽略。
- `EditorPreferencesDraftControl` / scope 包装：标记字段过滤、单次合并写入（同一 revision）、保存失败不产生部分写入、无草稿不写盘。

### 集成测试

- 会话 `session` / `sessionHeader` 贡献：父项文案/图标、可见编辑器顺序、复制行顶层化、开关独立性、分隔线、取消与重复注销。
- 工作区贡献：折叠父项、首项与复制行分隔线、`showWorkspaceMenu` 与 `showCopyDirectory` 组合。
- 客户端组合根：挂载门 OR 判断、开关变化重挂/注销、设置源观察、全部关闭时设置卡仍注册。
- Host 组合根：所有开关关闭时路由仍注册；路由卸载释放；既有存储与图标装配不变。

### UI / 组件测试

- `SettingsCard`：三个布尔行 + 表格渲染、表格显隐/上下移动/恢复默认、草稿保存与失败态、加载/空/错误/只读状态。
- 既有菜单贡献、设置卡、client-index、i18n、locale 元数据测试同步更新；断言新文案与新配置键。
- 收尾运行 `pnpm -C packages/dsh-open-in-editor test`、包类型检查与 `pnpm check:all`；UI 结构按 `ui-design.md` SC-1 核对要点复核，设计稿 `06-open-in-editor.html` 经 Open Design MCP 同步。

## Security Considerations

- 本功能不新增外部输入面；`editorPreferences` 仅接受名册内 id 与布尔值，解析时过滤未知/非法条目。
- 路径与剪贴板行为沿用既有会话工作区解析与权限模型；不改变启动进程参数化与 env 擦洗策略。

## Migration Strategy

- 无需数据迁移：新键默认值保持现有可见行为（复制行默认显示、编辑器按名册顺序全部显示）；旧键继续静默忽略。
- 行为变化仅为布局/入口调整（父项文案、工作区折叠、复制行顶层化）与路由常驻；无版本号与配置迁移代码。

## Supporting References

- 差距分析与设计综合记录：`.kiro/specs/20261229-open-in-editor-menu-config/research.md`
- UI 契约：`.kiro/specs/20261229-open-in-editor-menu-config/ui-design.md`
- 既有配置卡自定义保存先例：`packages/dsh-cost-panel/src/client/components/settings/instance-draft.ts`、`register.ts`、`settings-card.tsx`
- 既有菜单贡献与配置契约：`docs/projects/internal-contracts/open-in-editor.md`
