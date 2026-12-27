# 设计文档：20261219-open-in-editor-flat-catalog

## Overview

**Purpose**：把 `dsh-open-in-editor` 的打开菜单数据面收敛为一份无分组的最终应用列表：名册与官方 `open-in-app` 的 34 项及其顺序一致并在末位追加 `qoder`，列表条目直接携带 `default` 标记与内联图标，默认项改由服务端持久化，独立图标路由退役，设置项由三个减为两个。

**Users**：使用会话头打开菜单与工作区「…」菜单的 DSH 用户；通过 `openInEditorMenu` 复用打开菜单的 `dsh-git-worktree` 弹窗；维护本包测试、文档与版本的开发者。

**Impact**：移除客户端分组/去重与浏览器本地默认记忆，移除 `GET /api/dsh-open-in-editor/icon/<id>` 与第三配置项 `showWorkspaceEditorRows`；宿主新增一个小型持久化模块承载最近成功打开的 `editorId`；菜单行渲染、上下文菜单图标与设置卡字段随之收敛。

### Goals

- 名册 35 项与官方 34 项顺序一致（含 `terminal`，`cursor` 在 `vscode` 前），末位 `qoder`；菜单列出全部已装应用，不做组内合并。
- `/api/dsh-open-in-editor/editors` 每条带 `{ id, name, resolved, default, icon }`；`default` 仅命中的最近成功打开项为 `true`，否则全 `false`。
- 默认项服务端持久化、`storageDomain` 缺席可降级；图标随列表以 data URI 内联，缺失为 `null` 并回落线稿；不迁移旧 `localStorage`。
- 配置只保留 `showMenuItems` 与 `showWorkspaceMenu`，后者控制整块工作区菜单贡献。
- 既有探测/启动/失败提示/SSH 拒绝/菜单与设置卡屏级布局保持不变；测试、文档、版本 lockstep 同步收口。

### Non-Goals

- 不保留分组、组内去重或默认项回退第一条的规则。
- 不保留独立图标 HTTP 路由或图标懒加载协议；不改变图标提取平台链本身。
- 不迁移旧浏览器 `localStorage` 记录；不做历史打开列表、跨进程推送或编辑器进程守护。
- 不修改官方 `dsh-open-in-app`、其它插件包、宿主 `storage-domain` 后端或旧 spec 产物。
- 不新增/改动屏级界面结构、区块划分或组件构成。

## Boundary Commitments

### This Spec Owns

- `packages/dsh-open-in-editor` 的编辑器名册（35 项）、定位器 `fixed` 形态与 `terminal` 条目。
- `/api/dsh-open-in-editor/editors` 与 `/api/dsh-open-in-editor/open-editor` 两条路由的契约与列表装配（实时探测、`default`、内联 `icon`）。
- 最近成功打开项的 `storageDomain` 领域声明、惰性打开、单记录读写、失败降级与关闭生命周期（`LastOpenedStore`）。
- 客户端打开菜单、工作区菜单贡献、复用菜单服务面、图标渲染与 `editors-api` 数据面（含模块缓存默认标记同步）。
- 两项配置的 schema/共享值面/字段表/设置卡/i18n，及相应测试、文档与版本 lockstep 点位。

### Out of Boundary

- 宿主 `storage-domain` 服务与后端实现、底层文件/数据库格式；本设计只消费 `ctx.get('storageDomain')`。
- 官方 `dsh-open-in-app` 的名册、路由与实现；`dsh-git-worktree` 自有弹窗组件与结构；`dsh-plugin-shared` 的契约定义（`ContextMenuIcon.src` 已存在，不改共享包）。
- 图标提取算法/平台支持扩展（沿用 `icons.ts` 现有 macOS plutil+sips、Windows PowerShell、Linux XDG 图标主题链）。
- 旧浏览器 `localStorage` 记录迁移、旧配置键 `showWorkspaceEditorRows` 的兼容行为（仅依赖 schemastery 非 strict 忽略）。
- 新的 UI 屏、弹窗、浮层、设置卡分区或视觉取值。

### Allowed Dependencies

- 宿主现有服务：`webServer`、`subprocess`、`storageDomain`（可选、惰性读取，不加入 `inject` 硬门）。
- 包依赖：现有 `@deepseek-ai/schemastery`、`@deepseek-ai/cordis`、`@deepseek-ai/dsh-host-webserver`、`@deepseek-ai/dsh-subprocess`、`@deepseek-ai/dsh-launch-environment`；新增 `zod`（运行时，领域记录 schema）与 `@deepseek-ai/dsh-storage-domain`（类型/peer/dev 依赖，按 `dsh-cost-panel` 同款声明）。
- 客户端现有：`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-locale`、`@heavenzhen999/dsh-plugin-shared`、React 18。
- 宿主上下文菜单契约 `ContextMenuIcon { key, src? }` 与 `contextMenu.icon` keyed 槽（已有能力，不改协议）。

### Revalidation Triggers

- `BuiltinEditorStatus` / `OpenEditorsPayload` / `OPEN_IN_EDITOR_API` 形状变化 → 客户端 `editors-api`、菜单、服务面测试与任何外部复用方需重新校验。
- `openInEditorMenu` 服务 props/包装签名变化 → `dsh-git-worktree` 结构兼容需复核（仅传四 props 的约束不得破坏）。
- `ContextMenuIcon.src` 或 `contextMenu.icon` 槽传参形态变化 → 工作区菜单图标链路需复核。
- `storageDomain` 领域 `open_in_editor` 的 name/version/表结构变化 → 已有持久化记录读取、`LastOpenedStore` 测试与 fail-open 行为需复核。
- `EDITOR_ORDER` 增删或顺序变化 → `app-labels`、`icon-paths`、i18n 键集、图标测试与线稿断言需同步。
- 配置 schema 字段删改 → 设置卡字段表、共享 `ConfigValues`、宿主/客户端读取点与配置页测试需同步。

## Architecture

### Existing Architecture Analysis

本包是 host+client 半区的单包插件：`shared/` 存放编辑器名册与协议/配置值面；`host/` 存放路由与行为（`EditorRuntime` 实时探测与启动、`IconStore` 按 id 缓存图标提取、`Config` schema）；`client/` 存放菜单、设置卡、跨插件 `openInEditorMenu` 服务与 `editors-api` fetch 面。宿主组合根 `src/index.ts` 按 `showMenuItems || showWorkspaceMenu` 的 OR 门注册/摘除路由，并监听 `loader/volatile-update` 重判；设置卡走宿主 `plugins.bundle.config` 槽；工作区菜单贡献经 `ctx.contextMenus` 注册并受 `showWorkspaceMenu && showWorkspaceEditorRows` 控制。这些既有模式沿用，只收敛数据路径与配置字段。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  subgraph Client
    Menu[OpenInAppMenu]
    Workspace[WorkspaceMenuContribution]
    Api[editors-api]
    Icon[EditorIcon]
    Settings[SettingsCard]
  end
  subgraph Host
    EditorsRoute[makeEditorsRoute]
    OpenRoute[makeOpenEditorRoute]
    Runtime[EditorRuntime]
    IconStore[IconStore]
    LastStore[LastOpenedStore]
    Config[Config schema]
  end
  Storage[storageDomain backend]
  Catalog[shared editor-catalog]
  Protocol[shared protocol]
  Menu --> Api
  Workspace --> Api
  Icon --> Menu
  Api --> Protocol
  EditorsRoute --> Protocol
  Api --> EditorsRoute
  Api --> OpenRoute
  EditorsRoute --> Runtime
  EditorsRoute --> IconStore
  EditorsRoute --> LastStore
  OpenRoute --> Runtime
  OpenRoute --> LastStore
  LastStore --> Storage
  Catalog --> Runtime
  Catalog --> Menu
  Settings --> Config
```

**Architecture Integration**：
- 选定模式：既有单包分层 + 一个新增的宿主持久化边界（`LastOpenedStore`），不引入新的插件/service 级抽象。
- 领域边界：`shared` 定义名册/协议/配置值；`host/behaviors` 负责探测、图标提取、最近打开项存储与配置 schema；`host/routes` 只做请求围栏、装配与错误映射；`client/menu` 消费最终列表与跨插件菜单服务；`client/settings` 只渲染两项配置。
- 保留的既有模式：`webServer` 路由注册与信任围栏、OR 门动态摘挂、`IconStore` 按 id 缓存、`configForms` 与共享设置卡、`contextMenus` 贡献与 `contextMenu.icon` 槽、跨插件 `openInEditorMenu` 四 props 结构面。
- 新组件的理由：仅 `LastOpenedStore` 具有独立存储生命周期与失败降级语义，独立文件可单测且不污染组合根/路由；其余改动全部在原资产上就地完成。
- Steering 符合度：遵循 `docs/standards` 的半区/目录/依赖方向、类型安全（无 `any`、显式接口）、测试镜像与版本 lockstep；不新增独立 util/适配层。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React 18、`@deepseek-ai/dsh-client-ui-primitives`、现有菜单/设置组件 | 菜单行渲染、data URI 图标显示与线稿兜底、两项设置字段 | 不改组件形态与布局 |
| 后端 / 路由 | Node `node:http`、`@deepseek-ai/dsh-host-webserver` | `GET /editors` 装配列表、`POST /open-editor` 成功后写默认项 | 既有围栏与错误码不变 |
| 数据 / 存储 | `@deepseek-ai/dsh-storage-domain`（`ctx.get('storageDomain')`）、`zod@4.6.6` | `open_in_editor` v1 单记录领域，惰性打开、失败降级、关闭 | 复用基础组合已挂载服务 |
| 消息 / 事件 | 无新增 | 无跨进程/事件总线；按请求读取领域内存状态 | 不订阅 `domain/changed` |
| 基础设施 / 运行时 | 既有 `subprocess`、`IconStore` 图标提取链与缓存 | 实时探测已装项，提取 PNG/SVG 字节并转 data URI | 子进程超时沿用现有 5s 口径 |

## File Structure Plan

### Directory Structure

```text
packages/dsh-open-in-editor/
├── src/
│   ├── index.ts                              # 组合根：装配 runtime/iconStore/lastOpenedStore，维护 OR 门路由
│   ├── shared/
│   │   ├── editor-catalog.ts                 # 35 项名册、官方顺序、fixed 定位器、terminal 条目；无分组
│   │   ├── protocol.ts                       # 路由常量（无 icons）与 BuiltinEditorStatus（+default/+icon）
│   │   └── config.ts                         # ConfigValues 与 CONFIG_DEFAULTS（两键）
│   ├── host/
│   │   ├── behaviors/
│   │   │   ├── config.ts                     # 两键 volatile schema
│   │   │   ├── locator.ts                    # 增加 fixed 定位器执行
│   │   │   ├── icons.ts                      # 既有 IconStore 提取与缓存（行为不变）
│   │   │   └── last-opened-store.ts          # 新增：open_in_editor 领域声明 + 惰性读写/关闭
│   │   └── routes/
│   │       ├── index.ts                      # 路由清单：editors → openEditor
│   │       ├── route-deps.ts                 # RouteDeps 增补 iconStore/lastOpenedStore
│   │       ├── editors.ts                    # 实时探测 + default + 内联 data URI 图标
│   │       ├── open-editor.ts                # 成功后 best-effort 记录最近打开项
│   │       └── route-error.ts                # 仅更新注释，GET_GUARD 仍服务 editors
│   └── client/
│       ├── index.ts                          # 服务出口/两项配置门与工作区贡献挂载
│       ├── i18n/index.ts                     # 删除第三配置项文案、补 app.terminal、更新描述
│       ├── menu/
│       │   ├── editors-api.ts                # 新响应校验、缓存默认标记更新、openEditor、去 iconUrl
│       │   ├── editor-icon.tsx               # 接收 icon data URI，失败/缺失回线稿
│       │   ├── editor-menu-icon.tsx          # 上下文菜单图标传递 icon data URI 与默认对勾
│       │   ├── context-menu-register.ts      # 槽组件读取注入 icon.src 传给 EditorMenuIcon
│       │   ├── icon-paths.ts                 # 补 terminal 专属线稿
│       │   ├── open-in-app-menu.tsx          # 直接渲染最终列表/default/icon；删 editorRows/本地记忆
│       │   ├── workspace-menu-contribution.ts# 全部条目 + default 图标变体 + icon.src；删可见行结算
│       │   └── register.ts                   # readWorkspaceMenuConfig 只剩 enabled
│       └── settings/
│           ├── open-in-editor-fields.ts      # 两字段表
│           └── open-in-editor-settings-card.tsx # 删除第三行与联动禁用逻辑
├── locale/
│   ├── zh.json                               # 包展示描述同步（无图标端点/编辑器行旧口径）
│   └── en.json                               # 同上
├── package.json                              # 描述、zod/storage-domain 依赖、版本 lockstep
└── tests/                                    # 镜像测试布局，新增/改写/删除见 Testing Strategy
docs/limits/open-in-editor.md                 # limits 口径与版本行
docs/projects/内部契约-open-in-editor.md       # 内部契约/源码测试布局同步
packages/dsh-open-in-editor/README.md         # 用户文档同步
packages/dsh-open-in-editor/README.en.md      # 英文用户文档同步
```

### New Files

- `src/host/behaviors/last-opened-store.ts` — `open_in_editor` 领域声明、单记录 `state/current`、`LastOpenedStore` 接口与 `makeLastOpenedStore` 工厂（惰性打开、fail-open、幂等关闭）。
- `tests/host/behaviors/last-opened-store.spec.ts` — 对应新模块的单测（领域 schema、读写、服务缺席/打开失败/写入失败降级、重开与关闭幂等）。

### Modified Files

| 文件 | 职责与改动 |
| --- | --- |
| `src/shared/editor-catalog.ts` | 恢复官方 34 项顺序 + 末位 `qoder`；删除 `EditorGroup`/`group`/`groupOf`/`TERMINAL_FAMILY`；增加 `fixed` 定位器形态与 `terminal` 规格 |
| `src/shared/protocol.ts` | `OPEN_IN_EDITOR_API` 删除 `icons`；`BuiltinEditorStatus` 增加 `default: boolean`、`icon: string \| null`；更新注释 |
| `src/shared/config.ts` / `src/host/behaviors/config.ts` | 删除 `showWorkspaceEditorRows` 字段、默认值与 schema 项 |
| `src/host/behaviors/locator.ts` | 增加 `fixed` 定位器分支与 `labelOf` 标签；其余定位链不变 |
| `src/host/routes/editors.ts` | 注入 `iconStore`、`lastOpenedStore`；并行读取默认项与图标并组装 `BuiltinEditorStatus`；`detect` 异常仍回空表 |
| `src/host/routes/open-editor.ts` | 成功 `launch` 后 best-effort `lastOpenedStore.write(result.editorId)`，失败不影响 200 响应 |
| `src/host/routes/route-deps.ts` / `src/host/routes/index.ts` | `RouteDeps` 增加 `lastOpenedStore`；`makeRoutes` 去掉 `makeIconsRoute`，路由顺序为 editors → openEditor |
| `src/index.ts` | 装配 `lastOpenedStore`，将其传入 `makeRoutes`，在 fiber 释放时关闭；保留 OR 门与图标缓存寿命 |
| `src/client/menu/editors-api.ts` | 删除 `iconUrl`；校验新响应字段；`openEditor` 成功后重写模块缓存 `default` 并返回更新后列表；`resetEditorsApiCache` 保留 |
| `src/client/menu/editor-icon.tsx` / `editor-menu-icon.tsx` | 增加 `icon?: string \| null` 输入；有 data URI 用 `<img>`，否则/加载失败用 `iconOf(id)` 线稿；默认变体保留对勾 |
| `src/client/menu/context-menu-register.ts` | 注册的槽组件把注入 `icon?.src` 传给 `EditorMenuIcon`；key 仍为普通/默认两套 |
| `src/client/menu/open-in-app-menu.tsx` | 删除 `readRememberedApp`/`resolveVisibleEditors`/`writeRememberedApp`、`editorRows` 与设置 scope 包装；按最终条目渲染，`currentApp` 取 `default` 条目，打开成功用 `openEditor` 返回值刷新 state |
| `src/client/menu/workspace-menu-contribution.ts` | 遍历最终 `installed` 条目；默认图标变体按条目 `default`；动作携带 `icon.src`；删除本地记忆写入 |
| `src/client/menu/register.ts` | `WorkspaceMenuSettingsView` 只剩 `showWorkspaceMenu`；`readWorkspaceMenuConfig` 返回 `{ enabled }` |
| `src/client/menu/icon-paths.ts` | 新增 `terminal` 线稿形状（`TERMINAL_BOX` + 提示符路径，与通用兜底不同形） |
| `src/client/settings/open-in-editor-fields.ts` / `open-in-editor-settings-card.tsx` | 字段减为两项；删除第三行、联动禁用与原因翻译逻辑 |
| `src/client/index.ts` | `createOpenInEditorMenuFace(ctx.locale)` 不再传设置 scope；工作区贡献仅按 `enabled` 挂载；头部菜单逻辑保持 |
| `src/client/i18n/index.ts` | 删除 `showWorkspaceEditorRows*` 键；新增 `appTerminal`（zh `终端`/en `Terminal`）；更新 description/workspace 文案 |
| `locale/zh.json` / `locale/en.json` | 更新包展示 `meta.description`，去掉独立图标端点/编辑器行旧表述 |
| `package.json` | 补 `zod` 运行时依赖与 `@deepseek-ai/dsh-storage-domain` dev/peer 声明；更新 description；版本 lockstep |
| `README.md` / `README.en.md` / `docs/limits/open-in-editor.md` / `docs/projects/内部契约-open-in-editor.md` | 同步无分组、35 项、默认项服务端与降级、图标内联/无独立路由、两配置项、目录与测试路径、版本行 |
| `tests/**` | 按下节 Testing Strategy 增删改；新增 `last-opened-store` 与现状回归断言 |

### Deleted Files

- `src/host/routes/icons.ts`（及 `tests/host/routes/icons.spec.ts`）— 独立图标路由随需求 3.3 退役。
- `src/client/menu/visible-editors.ts`（及 `tests/client/menu/visible-editors.spec.ts`）— 分组/去重/默认项计算与本地记忆全部移除。

## System Flows

### 列表读取流程

```mermaid
sequenceDiagram
  participant C as Client
  participant A as editors-api
  participant E as makeEditorsRoute
  participant R as EditorRuntime
  participant S as LastOpenedStore
  participant I as IconStore
  C->>A: listInstalledEditors
  A->>E: GET /api/dsh-open-in-editor/editors
  E->>R: detect
  E->>S: read
  R-->>E: installed entries in catalog order
  S-->>E: lastEditorId or null
  E->>I: load icon for each installed entry
  I-->>E: PNG or SVG payload or null
  E-->>A: editors with default and icon
  A-->>C: validated final list cached on non-empty
```

**关键决策**：探测每请求实时执行；`detect` 抛错归一为空表；默认项按 `lastEditorId` 精确匹配条目（不在列表即全 `false`）；图标提取按条目并行并逐项容错，服务端响应保持 `cache-control: no-store`。

### 打开与默认项同步流程

```mermaid
sequenceDiagram
  participant U as User
  participant M as OpenInAppMenu
  participant A as editors-api
  participant O as makeOpenEditorRoute
  participant R as EditorRuntime
  participant S as LastOpenedStore
  U->>M: select editor row
  M->>A: openEditor editorId path
  A->>O: POST /api/dsh-open-in-editor/open-editor
  O->>R: launch editorId path
  R-->>O: success result
  O->>S: write editorId
  S-->>O: true or false best effort
  O-->>A: 200 result
  A->>A: rewrite cached default flags
  A-->>M: updated editors list
  M->>M: update state and close menu
```

**关键决策**：打开成功以 `EditorRuntime.launch` 成功为准；`LastOpenedStore.write` 失败不改变 HTTP 成功结果；失败/拒绝不调用 `write`、不更新缓存默认标记；工作区菜单贡献下一次打开时读取同一更新后的 `editors-api` 缓存。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 35 项名册与官方 34 项顺序 + 末位 qoder | EditorCatalog、Client Menus | `EDITOR_ORDER`、`GET /editors` | 列表读取 |
| 1.2 | 同族应用各自成行、不合并 | EditorCatalog、OpenInAppMenu、WorkspaceMenuContribution | `BuiltinEditorStatus[]` 原样渲染 | 列表读取 |
| 1.3 | 未装/探测失败不出现，全失败空表 | EditorRuntime、EditorsRoute | `detect()`、`GET /editors` | 列表读取 |
| 1.4 | macOS terminal 始终视为已装 | EditorCatalog、Locator | `Locator` 的 `fixed` 形态 | 列表读取 |
| 2.1 | 条目包含 id/name/resolved/default/icon | Protocol、EditorsRoute、editors-api | `BuiltinEditorStatus`、`GET /editors` | 列表读取 |
| 2.2 | 记忆 id 在列表时仅该项 default=true | LastOpenedStore、EditorsRoute | `read()`、列表装配 | 列表读取 |
| 2.3 | 无记录/记录失效时全 false | LastOpenedStore、EditorsRoute | `read(): Promise<string \| null>` | 列表读取 |
| 2.4 | 打开成功记录并持久化 | OpenEditorRoute、LastOpenedStore | `write(editorId)`、`POST /open-editor` | 打开同步 |
| 2.5 | 打开失败不更新记录 | OpenEditorRoute | `launch` 成功后再 `write` | 打开同步 |
| 2.6 | 成功后前端立即更新默认标记 | editors-api、OpenInAppMenu | `openEditor` 返回值与缓存重写 | 打开同步 |
| 2.7 | 移除旧 localStorage 且不迁移 | editors-api、OpenInAppMenu、WorkspaceMenuContribution | 无本地键读写 | 列表/打开流程 |
| 2.8 | 持久化缺席/失败 fail-open | LastOpenedStore、src/index.ts、EditorsRoute、OpenEditorRoute | `makeLastOpenedStore`、`never throw` 契约 | 列表/打开流程 |
| 3.1 | 图标随列表内联 data URI | IconStore、EditorsRoute | `GET /editors` 的 `icon` | 列表读取 |
| 3.2 | 图标缺失/失败为 null 并有线稿兜底 | EditorsRoute、EditorIcon | `icon: null`、`iconOf(id)` | 列表读取 |
| 3.3 | 独立图标路由与客户端 iconUrl 退役 | Protocol、Route Index、editors-api | 移除 `OPEN_IN_EDITOR_API.icons` 与 `/icon/<id>` | 列表读取 |
| 3.4 | 无专属线稿时用通用兜底，含 terminal | icon-paths、EditorIcon | `EDITOR_ICONS`、`FALLBACK_ICON` | 列表读取 |
| 4.1 | 设置卡仅两字段、旧字段移除 | Config Schema、SettingsCard、Fields、i18n | `Config` 两键、`OPEN_IN_EDITOR_FIELDS` | 设置读取 |
| 4.2 | 旧 key 残留被忽略不报错 | host/config schema、settings 注册 | `schemastery` 非 strict 解析 | 设置读取 |
| 4.3 | 工作区开关控制整块贡献（含复制目录） | client/index、WorkspaceMenuContribution、register | `readWorkspaceMenuConfig()` 的 `enabled` | 设置读取 |
| 4.4 | 覆盖会话菜单开关独立控制头部菜单 | client/index、register、OpenInAppMenu | `readShowMenuItems`、槽注册 | 设置读取 |
| 4.5 | 两开关均关时设置卡仍可访问 | SettingsCard 注册顺序 | `registerBundleConfigPage` | 设置读取 |
| 4.6 | 复用菜单同一最终列表/默认/图标，无 editorRows 隐藏 | createOpenInEditorMenuFace、OpenInAppMenu、WorkspaceMenuContribution | `openInEditorMenu` 四 props 结构面 | 列表/打开流程 |
| 5.1 | 既有探测/启动/失败/SSH/布局不变 | EditorRuntime、OpenEditorRoute、菜单与设置卡 | 既有错误码与测试断言 | 全部流程 |
| 5.2 | 测试覆盖新行为并删除过时断言 | tests/** | 单元/集成/UI 断言 | 测试策略 |
| 5.3 | 三份文档同步新口径 | limits、README、内部契约 | 文档内容 | 收口 |
| 5.4 | 版本 lockstep 保持一致 | package.json、version 文件、测试与文档 | 版本点位 | 收口 |

## Components and Interfaces

### Component Summary

| 组件 | 域/分层 | 意图 | 需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| `EditorCatalog` | Shared | 35 项名册、顺序与平台定位规格的唯一真源 | 1.1, 1.2, 1.4, 5.1 | `Locator`、路径 token | Service（纯数据/函数） |
| `Locator` | Host behaviors | 执行平台定位链，新增 `fixed` 固定 bundle 命中 | 1.4, 5.1 | `exists`/`resolveExecutable`/`developerDirectory` | Service |
| `LastOpenedStore` | Host behaviors | `open_in_editor` 单记录持久化与 fail-open 生命周期 | 2.2–2.5, 2.8 | `ctx.get('storageDomain')`（P0）、zod | Service, State |
| `EditorsRoute` | Host routes | 实时探测 + 读默认项 + 内联图标组装最终列表 | 1.1, 1.3, 2.1–2.3, 2.8, 3.1–3.3 | `EditorRuntime`（P0）、`LastOpenedStore`（P0）、`IconStore`（P1） | API |
| `OpenEditorRoute` | Host routes | 启动编辑器，成功后 best-effort 记录默认项 | 2.4, 2.5, 2.8, 5.1 | `EditorRuntime`（P0）、`LastOpenedStore`（P1） | API |
| `editors-api` | Client menu | 取数校验/缓存、打开请求、成功后的默认标记缓存重写 | 2.1–2.8, 3.3 | `fetch`、`OPEN_IN_EDITOR_API`（P0） | Service, State |
| `EditorIcon` / `EditorMenuIcon` | Client menu | data URI 图像优先、失败回线稿、默认变体附加对勾 | 3.1, 3.2, 3.4, 4.6 | `iconOf`、宿主 primitives | UI（props 契约） |
| `context-menu-register` | Client menu | 注册 `contextMenu.icon` 的普通/默认 key 并传递 `icon.src` | 4.6, 3.1, 3.2 | `ContextMenuSlotsLike`、`ContextMenuIcon.src` | Slot |
| `OpenInAppMenu` | Client menu | 会话头/复用菜单：最终列表、默认项、打开与复制目录 | 1.1, 1.2, 2.2–2.6, 3.1–3.4, 4.4, 4.6, 5.1 | `editors-api`（P0）、`EditorIcon`（P0） | Service/UI |
| `WorkspaceMenuContribution` | Client menu | 工作区「…」菜单全部应用行 + 复制目录行 | 1.1, 1.2, 2.4–2.6, 3.1, 3.2, 4.3, 4.6 | `contextMenus`（P0）、`editors-api`（P0）、`EditorMenuIcon` | Contribution |
| `ConfigSettings` | Host+Client | 两键 schema/默认值/字段表/设置卡/文案 | 4.1–4.5 | `schemastery`、`configForms`、`registerBundleConfigPage` | Service/State |
| `DocsVersion` | Repo | 文档、测试镜像与版本 lockstep 收口 | 5.2–5.4 | 既有文档/版本点位 | 文档 |

### Shared & Host Behaviors

#### EditorCatalog

| 字段 | 细节 |
| --- | --- |
| Intent | 35 项名册与平台定位规格唯一真源；不再承载分组元数据 |
| Requirements | 1.1, 1.2, 1.4, 5.1 |

**Responsibilities & Constraints**
- `EDITOR_ORDER` 冻结为 35 项：官方 `dsh-open-in-app` 34 项顺序（`cursor` 在 `vscode` 前、`kitty` 后为 `terminal`、`windowsterminal` 等）后追加 `qoder`。
- 删除 `EditorGroup`、`EditorSpec.group`、`groupOf`、`TERMINAL_FAMILY` 及相关注释。
- `terminal` 规格仅声明 `darwin`，`args: [PATH_TOKEN]`，定位器 `{ kind: 'fixed', bundlePath: '/System/Applications/Utilities/Terminal.app' }`；其他平台无声明项。
- `EditorId` 继续由 `EDITOR_ORDER` 推导，不新增第二份联合会话。

**Dependencies**：Inbound：`locator.ts`、`editors.ts`、`client` 菜单/文案/线稿（P0）；Outbound：无；External：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```ts
export type Locator =
  | { readonly kind: 'app'; readonly fsNames: readonly string[]; readonly roots?: readonly string[] }
  | { readonly kind: 'xcode' }
  | { readonly kind: 'cli'; readonly name: string }
  | { readonly kind: 'file'; readonly candidates: readonly string[] }
  | { readonly kind: 'scan'; readonly root: string; readonly namePrefix: string; readonly relativeLauncher: string }
  | { readonly kind: 'app-paths'; readonly exe: string }
  | { readonly kind: 'install-record'; readonly displayNamePrefix: string; readonly relativeLauncher?: string }
  | { readonly kind: 'desktop'; readonly desktopId: string }
  | { readonly kind: 'fixed'; readonly bundlePath: string }

export type EditorId = (typeof EDITOR_ORDER)[number]
export const EDITOR_ORDER: readonly EditorId[]
export const EDITOR_SPECS: Readonly<Record<string, EditorSpec>>
export function editorOrderOf(): readonly string[]
export function editorSpecOf(id: string): EditorSpec | undefined
```

- 前置条件：名册顺序冻结；`EDITOR_SPECS` 键集与 `EDITOR_ORDER` 逐项相等。
- 后置条件：`fixed` 条目不依赖文件系统而命中；`terminal` 在其他平台 `resolve` 返回 `{ ok: false, tried: [] }`。

#### Locator

**Responsibilities & Constraints**
- `attempt` 增加 `case 'fixed'`：直接返回 `{ kind: 'bundle', path: locator.bundlePath }`；`labelOf` 返回 `locator.bundlePath`。
- `launchOf` 沿用既有 macOS bundle 分支：`open -a <bundlePath> <spec.args>`；`iconOf` 产生 `{ kind: 'app-bundle', path }`，图标提取沿用既有 bundle 链。
- 其余定位链（`app`/`xcode`/`cli`/`file`/`scan`/`app-paths`/`install-record`/`desktop`）逐字保持。
- 依赖：既有注入面 `exists`、`resolveExecutable`、`readFile`、`run`、`readDir`、`developerDirectory`、`env`。

### Host Persistence

#### LastOpenedStore

| 字段 | 细节 |
| --- | --- |
| Intent | 用宿主 `storageDomain` 保存“最近一次成功打开的 editor id”，失败/缺席不阻断菜单和打开 |
| Requirements | 2.2, 2.3, 2.4, 2.5, 2.8 |

**Responsibilities & Constraints**
- 领域身份：`name: 'open_in_editor'`（满足宿主 `[a-z][a-z0-9_]*` 约束）、`version: 1`；单表 `state`、单键 `current`、记录 `{ lastEditorId: string }`（zod `string().min(1)`）。
- 惰性打开：首次 `read` 或 `write` 时读取 `ctx.get('storageDomain')` 并 `open(lastOpenedDomainSpec)`；成功后的句柄缓存于 store，不随路由重挂重建。
- 失败降级：服务缺席或 `open`/`get`/`put` 抛错时 `read()` 返回 `null`、`write()` 返回 `false`；所有方法**不 reject**；不写 `console.error`。打开失败不缓存永久失败，后续调用可重试。
- 生命周期：`close()` 幂等，等待未决打开后关闭句柄并清空状态；组合根用 `ctx.effect` 注册 disposer。
- 数据归属：只保存一个 editor id 字符串；不保存应用列表、cwd、时间戳或历史记录。

**Dependencies**
- Inbound：`src/index.ts` 装配与调用 `close()`（P0）；`EditorsRoute` 调用 `read()`（P0）；`OpenEditorRoute` 调用 `write()`（P1）。
- Outbound：宿主 `storageDomain` 服务（P0，可选）；`@deepseek-ai/dsh-storage-domain` 类型与 `defineDomain`/`domainTable`；`zod`（P0）。
- External：无网络/文件直写。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```ts
export const LAST_OPENED_DOMAIN_NAME = 'open_in_editor' as const
export const LAST_OPENED_DOMAIN_VERSION = 1 as const
export interface LastOpenedRecord { readonly lastEditorId: string }
export interface StorageDomainFacility {
  open(spec: typeof lastOpenedDomainSpec): Promise<Domain<typeof lastOpenedDomainSpec>>
}
export interface LastOpenedStore {
  read(): Promise<string | null>
  write(editorId: string): Promise<boolean>
  close(): Promise<void>
}
export function makeLastOpenedStore(deps: {
  storageDomain(): StorageDomainFacility | undefined
}): LastOpenedStore
```

- 前置条件：`storageDomain` 读取可抛错，由 `makeLastOpenedStore` 内部 catch。
- 后置条件：`read` 返回已打开领域 `state/current` 的 `lastEditorId` 或 `null`；`write` 只在 `put` 成功后返回 `true`；`close` 后再次调用不抛错。
- 不变量：任意时刻至多持有一个打开的领域句柄；`write` 的并发调用由领域单写链串行化，最后写入者生效。

##### State Management

| 状态 | 内容 | 迁移 |
| --- | --- | --- |
| 未打开 | `handle` 未设、`opening` 未设 | `ctx.get('storageDomain')` 缺席时保持在未打开态 |
| 打开中 | 共享 `opening` promise | 成功 → 已打开；失败 → 清空 `opening` 允许后续重试 |
| 已打开 | 缓存 `domain` 句柄 | `close()` → 关闭句柄并回到未打开 |

**Implementation Notes**
- 集成：`src/index.ts` 只创建一次 `lastOpenedStore`，与 `editorRuntime`/`iconStore` 同寿命，权限结构冻结在 fiber dispose。
- 校验：记录 schema 在写前经 zod 校验；领域自身也会在打开时校验存量记录。
- 风险：`put` 落盘失败被降级为 `false`，不向客户端报错；这是需求 2.8 的显式取舍。

### Host Routes

#### EditorsRoute / OpenEditorRoute

**Responsibilities & Constraints**
- `EditorsRoute`：保留 `guardRoute(..., GET_GUARD)` 信任围栏；实时调用 `editorRuntime.detect()`（异常归一空表），并行 `lastOpenedStore.read()`；对每个探测条目并行 `iconStore.load(id)` 并逐项 catch；输出 `{ editors }`、`200`、`NO_STORE`。
- `OpenEditorRoute`：保留既有围栏、body 校验、目录存在校验、`EditorRuntime.launch` 与错误映射；launch 成功后调用 `lastOpenedStore.write(result.editorId)` 并忽略其布尔结果，随后返回原有 `200 { result }`；失败/拒绝路径不写入。
- `makeRoutes`：只返回 `editors` 与 `openEditor` 两条路由，删除 `makeIconsRoute` 与 `OPEN_IN_EDITOR_API.icons`；`src/index.ts` 传入 `lastOpenedStore` 给路由，OR 门与动态摘挂保持。
- 图标转换：路由层私有纯函数 `toIconDataUri(icon: IconPayload | null): string | null`，成功返回 `` `data:${icon.contentType};base64,${icon.bytes.toString('base64')}` ``，失败返回 `null`；不新增 HTTP 路由。

**Dependencies**
- Inbound：`ctx.webServer`（P0）；`src/index.ts` 组合注入（P0）。
- Outbound：`EditorRuntime.detect/launch`（P0）；`LastOpenedStore.read/write`（P0/P1）；`IconStore.load`（P1）；共享 `guardRoute`/`readObjectBody`/`writeJson`（P0）。
- External：无新依赖；子进程能力由 `EditorRuntime`/`IconStore` 沿既有注入面使用。

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `/api/dsh-open-in-editor/editors` | 无 body；只接受 GET；本机信任围栏 | `200 { editors: BuiltinEditorStatus[] }`，`cache-control: no-store`；空表合法 | 403 `loopback-denied`；405 裸状态码（无信封） |
| POST | `/api/dsh-open-in-editor/open-editor` | `{ editorId: string, cwd: string }`（非空字符串） | `200 { result: OpenEditorResult }`（形状不变） | 既有 8 码错误集合不变（`body-invalid`/`missing-fields`/`dir-missing`/`entry-not-found`/`command-not-found`/`spawn-failed`/`launch-failed`/`loopback-denied`） |
| （已删除） | `/api/dsh-open-in-editor/icon/<id>` | — | 不再注册；客户端不再请求 | — |

**Implementation Notes**
- 集成：`editors` 路由依赖 `iconStore` 与 `lastOpenedStore`；`icons.ts` 路由文件删除后更新 `route-error.ts` 注释，`GET_GUARD` 仍用于 `editors`。
- 校验：响应条目里的 `id` 来自名册/运行时，类型为 `EditorId`；`default` 用 `editor.id === lastOpenedId` 精确比较。
- 性能/风险：图标提取对已探测条目并行发起，单次提取超时沿用 `IconStore` 5s 子进程限制；首请求可能等待最慢图标，后续同进程命中缓存。

### Client Data & Icons

#### editors-api

| 字段 | 细节 |
| --- | --- |
| Intent | 浏览器侧唯一列表/打开数据面：校验最终条目、缓存非空列表、在打开成功后同步默认标记 |
| Requirements | 2.1–2.8, 3.3 |

**Responsibilities & Constraints**
- 删除 `iconUrl` 与 `OPEN_IN_EDITOR_API.icons` 引用。
- 响应校验：条目 `id` 必须在 `EDITOR_SPECS` 内；`name`/`resolved` 为字符串；`default` 必须为布尔；`icon` 必须为 `null` 或字符串；不合法条目丢弃。
- 缓存：沿用 `editorsCache`/`editorsInFlight` 共享请求与非空结果才写缓存的语义；失败返回 `[]` 不写缓存。
- `openEditor(editorId, path, signal?)`：保持 POST 请求与错误处理；成功后将模块缓存所有条目的 `default` 重写为 `entry.id === editorId`（同一数组返回新列表），并返回更新后的列表（无缓存时为 `null`）；失败/中止不修改缓存。

**Dependencies**：Inbound：菜单组件/工作区贡献（P0）；Outbound：`fetch`、`OPEN_IN_EDITOR_API`、`EDITOR_SPECS`（P0）；External：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```ts
export function listInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[]>
export function openEditor(
  editorId: string,
  path: string,
  signal?: AbortSignal,
): Promise<readonly BuiltinEditorStatus[] | null>
export function resetEditorsApiCache(): void
```

- 前置条件：`/editors` 响应符合 `OpenEditorsPayload` 形状。
- 后置条件：`openEditor` 成功后缓存中的 `default` 标记与该次 `editorId` 一致；失败抛出错误且缓存保持原值。
- 不变量：同一页面内共享同一份缓存；非空测试/清理能力仅由 `resetEditorsApiCache` 提供。

##### State Management

- 模块级 `editorsCache: readonly BuiltinEditorStatus[] | null` 与 `editorsInFlight`；不使用 React context/store 或事件总线。
- 会话头菜单从 `listInstalledEditors` 得到初值后以本地 state 渲染；打开成功时用 `openEditor` 返回的更新列表替换本地 state。工作区菜单贡献每次 `resolve` 调用 `listInstalledEditors`，直接读到已更新的缓存。

#### EditorIcon / EditorMenuIcon / context-menu-register

**Responsibilities & Constraints**
- `EditorIconProps` 增加 `readonly icon?: string | null`，`EditorIcon` 不再 import `iconUrl`：`icon` 为非空字符串时渲染 `<img src={icon}>`，否则或加载失败时用 `iconOf(id)` 线稿；保留 16×16 viewBox 与 `size`/`className`。
- `EditorMenuIconProps` 增加 `readonly icon?: string | null` 并透传给 `EditorIcon`；默认变体继续包裹对勾图标。
- `context-menu-register.ts`：槽组件接收宿主注入的 `icon?: ContextMenuIcon`，把 `icon?.src` 传给 `EditorMenuIcon`；key 仍由 `editorMenuIconKey(id, variant)` 生成；`CopyPathMenuIcon` 不变。
- `icon-paths.ts` 为 `terminal` 增加专属线稿（`TERMINAL_BOX` 矩形 + 提示符路径），保持 `EDITOR_ICONS` 键集与 `EDITOR_ORDER` 全量相等、每项与 `FALLBACK_ICON` 不同形。
- 不增加新图标私有 HTTP 请求；宿主菜单 `ContextMenuIcon.src` 已支持 data URI。

### Client Menus & Settings

#### OpenInAppMenu / WorkspaceMenuContribution / 复用服务面

**Responsibilities & Constraints**
- `OpenInAppMenuProps` 保持跨插件四字段（`path`/`sessionId`/`showCopyPath`/`onError`）+ 内部 locale 字段，删除内部 `editorRows` 字段与设置 scope 订阅；`createOpenInEditorMenuFace(locale)` 只持 locale 包装，不再接收 settings。
- `OpenInAppMenu` 直接消费 `listInstalledEditors` 的最终列表：行序即列表序，不做可见行/分组去重；`currentApp` 为 `entries.find(e => e.default)?.id`；条目图标传 `entry.icon`；空表/无路径时保持既有空态规则；打开成功用 `openEditor` 返回值更新 `installed` state 后关菜单，失败保持菜单/错误态且不改变 state。
- `WorkspaceMenuContribution` 的 `resolve` 使用 `listInstalledEditors(signal)` 全部条目，不再读取 `visible-editors`/本地记忆；每个动作的 `run` 只 `await openEditor(id, target.path)`（成功缓存已同步）；动作 `icon` 为 `{ key: editorMenuIconKey(id, entry.default ? 'default' : 'regular'), ...(entry.icon === null ? {} : { src: entry.icon }) }`；末尾 `copy-path` 动作不变，仍为该贡献的一部分。
- `client/index.ts`：`openInEditorMenu` 服务出口不再传 settings；工作区贡献挂载仅判断 `readWorkspaceMenuConfig(scope).enabled`；头部菜单仍由 `readShowMenuItems` 门控；两开关均关时设置卡仍注册（保持早退前注册顺序）。
- 删除 `visible-editors.ts` 及所有 `REMEMBERED_APP_KEY`/`resolveVisibleEditors`/`writeRememberedApp` 读写。

#### Config & SettingsCard

**Responsibilities & Constraints**
- `shared/config.ts`：`Config` 仅含 `showMenuItems: Volatile<boolean>`、`showWorkspaceMenu: Volatile<boolean>`；`CONFIG_DEFAULTS` 两者默认 `true`；`ConfigValues` 随之两键。
- `host/behaviors/config.ts`：`z.object` 仅两键（`.volatile()`），第三键删除；schemastery 非 strict 使旧 `showWorkspaceEditorRows` 残留被忽略。
- `client/settings/open-in-editor-fields.ts`：`OPEN_IN_EDITOR_FIELDS` 只含两项，标签/描述键取自 i18n。
- `client/settings/open-in-editor-settings-card.tsx`：两行布尔字段，无联动禁用/草稿判定/原因翻译；保留 `writable && !saving` 禁用逻辑与共享 `SettingsFieldRow` 恢复默认/非法值行为。
- `client/menu/register.ts`：`WorkspaceMenuSettingsView { showWorkspaceMenu?: boolean }`，`WorkspaceMenuConfig { enabled: boolean }`，`readWorkspaceMenuConfig` 只算 `enabled`（缺省/非 ready/显式 false 之外均 true）；`readShowMenuItems` 不变。
- `client/i18n/index.ts`：删除 `showWorkspaceEditorRows*` 三键及中英文案，新增 `appTerminal`（zh `终端`、en `Terminal`），更新 `description`/`showWorkspaceMenuDescription` 与新语义一致；保持 zh/en 键集对称。`locale/zh.json`、`locale/en.json` 的 `meta.description` 同步去掉图标端点/编辑器行旧口径。

**Contracts**：Service [x]（配置 schema/值面）/ State [x]（volatile 读面与设置 scope）/ UI（字段行与菜单展示，不改布局）

### Documentation & Version

- 更新 `docs/limits/open-in-editor.md`：删除独立图标路由/默认本地记忆/分组去重/`注入编辑器行` 的旧描述；记录 35 项名册（官方 34 + Qoder）、服务端默认项与 `storageDomain` 缺席 fail-open、图标内联与线稿兜底、两项配置；保留仍未真机验证的 Windows/Linux 发现/图标限制与无迁移说明。
- 更新 `packages/dsh-open-in-editor/README.md`（及 `README.en.md`）：功能、配置表（两行）、使用说明、已知限制与 `当前版本`。
- 更新 `docs/projects/内部契约-open-in-editor.md`：路由表（删图标端点、editors 载荷字段）、名册/Locator、图标提取与上下文菜单 src、持久化领域、配置页面字段、源码/测试布局（删 `visible-editors.ts`/`routes/icons.ts`、加 `last-opened-store.ts`）。
- `package.json` description 与版本 lockstep 点位（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 README 中英文、`docs/limits/open-in-editor.md`）保持一致；具体版本号在收口时按仓库 release 约定确定，不在本设计写死。

## Data Models

### Domain Model

- `LastOpened` 单个值对象：记录最近一次成功打开的 `editorId`（非空字符串）；无实体关系、无历史、无事务跨表需求。
- 不变量：同一 profile 领域至多一条 `state/current` 记录；没有记录等价于“无默认项”；写入 `editorId` 前必须通过长度校验。

### Logical Data Model

```ts
// 领域记录（storageDomain 表 state，键 current）
interface LastOpenedRecord {
  readonly lastEditorId: string // min length 1
}

// 列表条目（线协议与客户端共享）
interface BuiltinEditorStatus {
  readonly id: EditorId
  readonly name: string
  readonly resolved: string
  readonly default: boolean
  readonly icon: string | null // PNG/SVG data URI 或 null
}
```

### Physical Data Model

- 使用宿主 `@deepseek-ai/dsh-storage-domain` 分配的领域存储（默认基础组合挂载该服务；后端由宿主配置决定），本包不直接访问文件/数据库。
- 领域 `open_in_editor` v1、单表 `state`、单键 `current`；单条 `put` 覆写，读取为内存同步 `get`。
- 无索引、无 TTL、无版本迁移器；旧浏览器 `localStorage` 键不读取、不迁移。

### Data Contracts & Integration

| 契约 | 方向 | 形状 / 校验 |
| --- | --- | --- |
| `GET /api/dsh-open-in-editor/editors` | Host → Client | `200 { editors: BuiltinEditorStatus[] }`；`no-store`；空表合法；`id` 限定名册，`default` 布尔，`icon` data URI 字符串或 `null` |
| `POST /api/dsh-open-in-editor/open-editor` | Client → Host | `{ editorId: string, cwd: string }`；响应 `{ result: OpenEditorResult }` 与既有错误码不变；成功后副作用写领域 |
| `storageDomain` 领域 | Host internal | `open_in_editor` v1 / `state` / `current` → `{ lastEditorId: string }` |
| `ContextMenuIcon.src` | Client internal | data URI 字符串或省略；沿用宿主 `contextMenu.icon` 槽传参 |
| `openInEditorMenu` service | Client cross-plugin | `{ OpenInAppMenu: ComponentType<OpenInAppMenuProps> }`，外部四 props 不变 |

## Error Handling

### Error Strategy

- **探测失败**：`EditorRuntime.detect()` 异常被 `EditorsRoute` 捕获为空表并返回 `200`（既有 fail-open）；单条定位失败只丢该行。
- **图标失败**：`IconStore.load` 内部捕获所有提取异常并返回 `null`（成功/失败均缓存）；路由逐项 catch，条目 `icon` 为 `null`，不返回 5xx；前端回线稿。
- **持久化失败**：`LastOpenedStore` 的 `read` 返回 `null`、`write` 返回 `false`，均不 reject；服务缺席/打开失败不阻断列表、菜单与打开；`openEditor` 写入失败不影响 `200 { result }`；不写 `console.error`。
- **打开失败**：沿用 `EditorLaunchError` 的 8 个稳定错误码与既有映射；失败不写入领域、不更新客户端缓存/菜单 state。
- **客户端解析失败**：`/editors` 非 2xx/网络错误/解析失败按既有规则返回空列表且不写缓存；非法条目被过滤；`openEditor` 失败抛出带状态码/错误码的 Error 由菜单转行内文案。
- **配置旧键**：`schemastery` 非 strict 行为忽略旧 `showWorkspaceEditorRows`，不改 schema 兼容字段。

### Error Categories and Responses

- **用户错误（4xx）**：`POST /open-editor` 的 `body-invalid`、`missing-fields`、`dir-missing`、`entry-not-found`、`command-not-found` 保持不变；客户端以当前语言行内展示，菜单保持打开可重试。
- **系统错误（5xx）**：`spawn-failed` / `launch-failed` 与 SSH `launch-failed` 保持不变；图标或存储异常不走 5xx 道路，而降级为 `null`/`false`。
- **配置/读取错误**：设置 scope 缺席/未 ready 时既有 fail-open（仅显式 false 关闭）保持；`/editors` 非法条目丢弃不抛错。

### Monitoring

- 不新增日志/指标/console 输出；可观测性通过响应字段（`icon: null`、`default: false`）与既有测试断言、领域存储 schema 校验失败返回布尔结果体现。

## Testing Strategy

### Unit Tests

- `tests/shared/editor-catalog.spec.ts`：`EDITOR_ORDER` 为 35 项、前 34 项逐字等于官方顺序（`cursor` 在 `vscode` 前、含 `terminal`）、`qoder` 末位；无分组字段/函数；`editorSpecOf('terminal')` 为 `darwin` `fixed`；无重复 id。
- `tests/shared/protocol.spec.ts`：`OPEN_IN_EDITOR_API` 无 `icons`；`BuiltinEditorStatus` 示例含 `default`/`icon`。
- `tests/host/behaviors/last-opened-store.spec.ts`（新）：领域名称/版本/表结构；无记录 `read()===null`；首次 `write` 后 `read()` 返回 id 且二次写入覆盖；服务缺席/打开拒绝/put 拒绝分别降级 `null`/`false` 不抛错；`close()` 幂等、关闭后可重开读取；无 `console.error`。
- `tests/host/behaviors/locator.spec.ts`：`fixed` 定位器恒命中（不调用 `exists`）且产出 `bundle` 命中/`open -a` 启动/`app-bundle` 图标来源；`terminal` 在非 darwin 不出现。
- `tests/client/menu/editors-api.spec.ts`：新响应校验（合法/非法/default 非布尔/icon 非 string|null/未知 id 丢弃）；非空缓存与失败不缓存；`openEditor` 成功后返回并缓存重写的 default 列表，失败/中止不改缓存；不再产生 `/icon/` URL。
- `tests/host/routes/editors.spec.ts` / `open-editor.spec.ts` / `index.spec.ts`：条目新字段与顺序；`default` 精确命中与无记录全 false；PNG/SVG data URI 与 null 图标；探测失败空表 200；open 成功后调用 `lastOpenedStore.write(result.editorId)`、失败不写且写失败仍 200；路由清单仅 editors → openEditor。
- `tests/client/menu/icon.spec.tsx` / `context-menu-icons.spec.tsx` / `editor-icon` 相关：35 项线稿键集与兜底不同形、`terminal` 线稿可绘制；`icon` data URI 渲染 `<img>`、缺失或加载失败回线稿；默认变体对勾；槽组件接收 `icon.src`。
- `tests/client/settings/open-in-editor-fields.spec.ts` / `settings-card.spec.tsx`：仅两行字段、默认 true、无第三行/联动；旧配置键解析不报错。
- `tests/client/i18n/locales.spec.ts` / `app-labels.spec.ts`：zh/en 键集对称、删除第三项键、`appTerminal` 标签存在；`locale-meta.spec.ts` 描述与版本。

### Integration Tests

- `tests/client/client-index.spec.ts`：`showMenuItems` 仅控制头部槽；`showWorkspaceMenu` 开 = 工作区贡献注册（全部条目 + 复制目录行），关 = 不注册；两者独立；`openInEditorMenu` 服务面不再读设置且仅传 locale；设置卡在两开关均关时仍注册。
- `tests/client/menu/open-in-app-menu.spec.tsx`：服务端列表直接渲染（多编辑器族/终端同时出现，不再去重）；`default` 条目选中与主按钮目标；无默认时主按钮禁用、下拉仍可用；data URI 图标；打开成功更新默认标记且不写 localStorage；失败不更新记忆；复制目录行为不变。
- `tests/client/menu/workspace-menu-contribution.spec.ts`：全部条目行 + 复制目录行；默认变体图标 key 与 `icon.src`；打开成功走 `openEditor` 且缓存 default 更新（无本地 localStorage）；失败 `notify` 提示；语言切换 observe。
- `tests/client/menu/service-face.spec.tsx`：`openInEditorMenu` 仅提供 locale 包装，四 props 结构兼容、复用菜单与两处菜单同列表/默认/图标。

### E2E / UI Tests

- 不新增浏览器 E2E 基建；以现有 jsdom 组件测试与宿主真实运行抽验覆盖：
  1) 打开菜单列出全部已装项（含官方 `terminal` 与本机 Ghostty 同时出现），顺序为官方顺序 + Qoder。
  2) 首次打开无记录时所有行无默认态；成功打开某项后无需刷新页面下一次打开菜单该项成为默认；宿主重启后仍保持。
  3) 关闭 `工作区菜单打开行` 后工作区「…」菜单整块消失（含复制目录），重新打开后恢复；`覆盖会话打开菜单` 独立生效。
  4) 图标在列表响应中内联显示；提取失败/缺失时显示线稿或通用兜底，无独立 `/icon/<id>` 请求。

### Preservation Regression

- 保留既有探测、启动参数模板、SSH 拒绝、8 稳定错误码、路径解析/复制目录、`contextMenu.icon` 槽、设置卡通用字段行/恢复默认、确认无 `any`/类型逃逸与门禁 9 项不变；测试夹具 `BuiltinEditorStatus` 统一补 `default:false, icon:null`。

## Optional Sections

### Security Considerations

- 三条路由收敛为两条后仍保持信任围栏（本机权威 + 同源标记）与 GET 方法围栏；删除图标路由缩小暴露面。
- 内联图标只来自本机 `IconStore` 提取的 PNG/SVG 字节并固定 `contentType` 白名单，不接受外部 URL；data URI 以 base64 编码，不拼接 HTML。
- 打开路由仍仅经 `execFile` 参数数组启动，不引入 shell；持久化领域只存名册内的 editor id 字符串，经 zod 校验；`storageDomain` 缺席降级且不影响既有启动安全路径。
- 不迁移旧浏览器本地值，避免把不受服务端校验的旧 id 带入新领域。

### Performance & Scalability

- `/editors` 每次请求实时探测（保持既有语义），图标提取对已探测条目并行执行且受 `IconStore` 进程内缓存保护；首次请求等待最慢图标，后续命中缓存。
- 响应因内联 data URI 增大，保持 `cache-control: no-store`；客户端模块缓存仍只缓存非空结果，减少菜单挂载重复请求；默认项读取为领域内存同步 `get`，无额外 IO。
- 不新增进程/定时器/事件订阅；领域唯一写入发生在 user 打开成功请求中。

### Migration Strategy

- 不迁移旧 `localStorage` 键 `dsh.open-in-editor.openInApp.lastApp`；移除读写代码，升级后首次读取无记录 → 全部 `default: false`，下一次成功打开即建立服务端记录。
- `storageDomain` 领域 `open_in_editor` v1 为全新领域，无既有记录；`showWorkspaceEditorRows` 旧配置键依赖 schemastery 非 strict 忽略，无需数据迁移脚本。
- 无回滚数据变更；若回退版本，旧版本忽略新领域记录并继续使用其本地键。
