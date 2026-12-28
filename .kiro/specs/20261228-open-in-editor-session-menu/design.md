# 设计文档：20261228-open-in-editor-session-menu

## Overview

**Purpose**：将 `dsh-open-in-editor` 的会话头「打开方式」从旧的自建槽位按钮迁移到宿主 `ctx.contextMenus` 的 `session` / `sessionHeader` 双目标贡献，并恢复被本包停用的官方 `open-in-app` 插件，使两者可共存、可手动择一。

**Users**：使用会话头「更多」菜单与会话行/标题菜单打开编辑器或复制目录的 DSH 用户；在插件列表中管理官方与本包插件的用户；复用本包 `openInEditorMenu` 服务及维护本包测试/文档的开发者。

**Impact**：删除会话头 utilities 槽注册与 `OpenInAppMenuSeat`；新增双目标父子菜单贡献；共享窄契约增加 `session` 目标与 `children` 子动作；移除 `cordis.patch.yml` 的 `ui-open-in-app` 停用配置；`showMenuItems` 的显示文案改为「会话菜单打开方式」；工作区菜单、编辑器名册、启动与跨插件复用行为不变。

### Goals

- 会话头「更多」菜单与会话行/标题菜单均出现本包「打开方式」入口；有已装编辑器时为带编辑器子项与末尾「复制目录」的子菜单，无已装编辑器时直接提供「复制目录」。
- 切换 `showMenuItems` 可即时挂载/摘除会话菜单贡献；与 `showWorkspaceMenu` 互不影响。
- 移除官方 `open-in-app` 停用配置后，两包同时启用时入口并存且各自可用；用户手动停用官方后仅保留本包入口。
- 移除旧 Seat 后仍可从会话列表快照解析会话工作区目录，并在会话列表变化时使菜单可刷新。
- 共享契约、文案、README、limits 与内部契约、测试同步收口；不发版、不改版本号。

### Non-Goals

- 不自动检测官方插件状态、自动隐藏本包入口或自动停用官方插件。
- 不修改宿主 `ctx.contextMenus`、`ctx.sessions`、`ctx.locale` 的实现，不修改官方 `open-in-app` 源码。
- 不改变工作区菜单贡献的行为、order 与开关语义；不改变 `OpenInAppMenu` 的 props、行内错误态或 `openInEditorMenu` 服务契约。
- 不改变编辑器名册、应用探测、启动方式、默认项持久化、图标提取与内联协议。
- 不新增屏级 UI 结构、区块或组件构成；不新增依赖、不改版本号、不写 CHANGELOG、不发版、不推送。
- 不改写任何旧 spec 的 requirements/design/tasks 产物。

## Boundary Commitments

### This Spec Owns

- `dsh-open-in-editor` 客户端会话菜单贡献：`session` / `sessionHeader` 目标注册、动作树（父动作、编辑器子项、复制子项）、路径解析集成、会话列表观察、失败反馈、取消与幂等注销。
- 会话头旧入口的移除：删除 `conversation.session.header.utilities` 槽注册、槽元数据、`OpenInAppMenuSeat` 及相关接线与测试。
- 会话 cwd 的依赖注入：在 `apply` 中把 `ctx.sessions.list` 快照的 `byId[id]?.cwd` 接到 `setWorkspacePathDeps.sessionCwd`，并把该列表作为会话贡献的观察源。
- 共享包窄契约的会话扩展：`SessionMenuTarget`、`ContextMenuTargetMapLike.session`、`ContextMenuAction.children` 及其公开类型导出。
- 本包 `cordis.patch.yml` 中移除 `ui-open-in-app` 停用块，以及对应共存说明、设置文案、locale 元数据、包描述与文档/测试同步。

### Out of Boundary

- 官方 `open-in-app` 的启用状态变化、菜单条目、图标、文件树/文档预览/交付物按钮/快捷键实现；本 spec 只负责不再停用它，不拥有它的行为。
- 宿主的上下文菜单注册、排序、渲染、目标定义与通知中心实现；本 spec 只消费其公开窄契约。
- 工作区菜单贡献 `workspace-menu-contribution.ts` 的行为与 order 400；编辑器名册/探测/启动/默认项/图标链路；跨插件 `OpenInAppMenu` 组件与 `openInEditorMenu` 服务的内部实现与 props。
- 自动检测/隐藏/停用官方插件；历史 profile 中已物化的旧停用行的自动迁移（见 Migration Strategy）。
- 版本号、CHANGELOG、发布流程、推送远端；旧 spec 产物修订。

### Allowed Dependencies

- 宿主服务：`ctx.contextMenus`（可选读取；`register`、`notify`、`ContextMenuContribution` 形态）、`ctx.sessions.list`（可观察快照，`byId[id]?.cwd`）、`ctx.locale`（可观察源与 `bind`）、`ctx.configForms` / 设置 scope、`ctx.slots`（仅图标槽与设置卡槽）、`ctx.get('worktreeSessionLookup')`（可选惰性）。
- 宿主客户端原语与现有包内模块：`@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard`、`editors-api.ts` 的 `listInstalledEditors`/`openEditor`、`session-path.ts` 的 `resolveWorkspacePath`、`editor-failure.ts` 的 `openEditorFailureText`、`app-labels.ts` 的 `appLabelKeyOf`、现有图标组件与 `i18n` 字典。
- 共享包：`@heavenzhen999/dsh-plugin-shared/client` 的 `ContextMenusLike`、目标/动作类型、`CONTEXT_MENU_ICON_SLOT`、`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`（移除本包引用，常量保留给其它消费方/测试）。
- 依赖方向：`shared/contract` → `client/components/menu/*` → `client/behaviors/session-path`（仅被菜单与根引用）→ `client/index`；会话贡献不得反向依赖 `client/index`、`open-in-app-menu.tsx` 或旧 Seat。

### Revalidation Triggers

- 宿主 `ctx.contextMenus` 的 `session`/`sessionHeader` 目标形状、`children` 子动作、`separatorBefore` 或 order/id 排序规则变化。
- `ctx.sessions.list` 快照出现、消失或 `byId[id].cwd` 形状变化。
- `ContextMenuTargetMapLike` / `ContextMenuAction` 发生字段增删或必填性变化（需重跑共享包与 `dsh-git-worktree` 类型/测试验证）。
- 官方 `open-in-app` 的注册目标、order 或菜单结构变化（仅需复核共存说明与人工核对，不改变本包注册契约）。
- `showMenuItems` 配置键、显示名、说明、locale 元数据或 `package.json.description` 变化（需同步 `locale-meta`、settings 与 i18n 测试）。
- `listInstalledEditors`/`openEditor`/`openEditorFailureText`/`appLabelKeyOf` 契约或默认项缓存语义变化。

## Architecture

### Existing Architecture Analysis

`dsh-open-in-editor` 是 host+client 插件：client 侧在 `apply` 中注册字典、提供 `openInEditorMenu` 服务、注册设置卡与图标槽，并基于设置 scope 的开关挂载菜单贡献；菜单数据经 `editors-api` 调用本包路由，路径经 `session-path` 以「显式 path → worktree → 会话 cwd」解析。工作区菜单已采用 `ctx.contextMenus` 贡献模式（order 400、`observe` 接 locale、`resolve` 异步、动作失败通知、幂等注销）；会话头仍是旧的自建槽位 Seat，并在渲染期向 `session-path` 模块注册表写 cwd。共享包已提供 `ContextMenuTargetMapLike` 与 `ContextMenuAction` 窄契约，但只覆盖 `workspace`/`sessionHeader` 且无子动作字段。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  subgraph Host[DSH Host Services]
    ContextMenus[ContextMenus service]
    Sessions[Session list observable]
    Locale[Locale observable]
  end
  subgraph Shared[Shared Contract]
    Contract[context-menu contract]
  end
  subgraph Client[Open in editor client]
    Root[Client composition root]
    SessionMenu[Session menu contribution]
    WorkspaceMenu[Workspace menu contribution]
    IconRegistry[Context menu icon registry]
    PathResolver[Session path resolver]
    EditorsApi[Editors API]
    SettingsCopy[Settings copy and locale meta]
  end
  Root --> SessionMenu
  Root --> WorkspaceMenu
  Root --> IconRegistry
  Root --> SettingsCopy
  Root --> PathResolver
  SessionMenu --> ContextMenus
  WorkspaceMenu --> ContextMenus
  SessionMenu --> Contract
  WorkspaceMenu --> Contract
  SessionMenu --> EditorsApi
  SessionMenu --> PathResolver
  SessionMenu --> Locale
  SessionMenu --> Sessions
  PathResolver --> Sessions
  IconRegistry --> ContextMenus
```

**Architecture Integration**

- 选定模式：**独立会话贡献模块 + 共享窄契约最小扩展**（方案 B）；不抽取跨贡献的动作构造 helper，不修改既有工作区实现。
- 领域边界：会话贡献拥有会话目标动作树与生命周期；客户端组合根只负责接线/开关/依赖安装；共享包只承载类型契约；官方插件与宿主保留各自边界。
- 保留的既有模式：`ctx.effect` 生命周期、可选 `ctx.get('contextMenus')` 判空 fail-open、`setWorkspacePathDeps` 代际 token、`listInstalledEditors` 非空缓存、`openEditor` 默认项缓存同步、错误码到本地化通知的映射。
- 新组件的理由：`session-menu-contribution.ts` 有独立目标集合（`session`/`sessionHeader`）、独立父动作语义与双贡献注销职责，单独文件便于隔离测试且不扩大工作区贡献的修改面。
- Steering 符合度：项目 steering 目录当前只有 `roadmap.md`；本设计沿用仓内既有 client 插件分层、最小实现与 fail-open 约定。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / client | TypeScript + React 18（既有） | 纯 TS 会话贡献；既有 `OpenInAppMenu` 保持不变 | 不新增 React 组件、CSS 或依赖 |
| 宿主接口 | DSH 0.2.2 系列 `ctx.contextMenus` / `ctx.sessions` / `ctx.locale` / `ctx.configForms` | 菜单注册、会话列表快照、语言观察、配置读取 | 通过浅层窄类型消费 |
| 后端 / 服务 | 本包既有 `GET /api/dsh-open-in-editor/editors`、`POST /api/dsh-open-in-editor/open-editor` | 编辑器探测与启动，保持原样 | 不新增/修改路由 |
| 数据 / 存储 | 无新增持久化；读取 `ctx.sessions.list` 快照与既有默认项缓存 | 会话 cwd 来源与菜单刷新触发 | 无 schema、无版本迁移 |
| 消息 / 事件 | 无新增消息；`observe` 返回 locale + 会话列表可观察源 | 菜单准备与刷新 | 由宿主订阅 |
| 基础设施 / 运行时 | pnpm、Vitest、oxlint、oxfmt、`pnpm check:all` | 类型检查、测试与门禁 | worktree 内首次先 `pnpm install --frozen-lockfile` |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/
│   ├── src/client/
│   │   ├── contracts/context-menu.ts        # 扩展 session 目标与 children 子动作（类型真源）
│   │   └── index.ts                         # 转出 SessionMenuTarget 类型
│   ├── tests/client/contracts/client-entry.spec.ts  # 同步映射字面量与 children 断言
│   └── README.md / README.en.md             # 同步槽/导出使用方说明
└── dsh-open-in-editor/
    ├── cordis.patch.yml                     # 仅保留插件行插入，移除官方停用块
    ├── package.json                         # 仅更新 description
    ├── locale/{zh,en}.json                  # 插件展示描述同步
    ├── README.md / README.en.md             # 会话菜单、共存、手动停用与新配置文案
    ├── src/client/
    │   ├── index.ts                         # 会话贡献/会话 cwd/观察源接线，移除旧槽位与 Seat
    │   ├── behaviors/session-path.ts        # 行为不变；仅同步注册表兜底注释
    │   ├── i18n/index.ts                    # 设置标签、说明与卡描述
    │   └── components/
    │       ├── menu/
    │       │   ├── session-menu-contribution.ts     # 新增：会话双目标贡献
    │       │   ├── context-menu-register.ts         # 新增 Open with 父图标 key/组件
    │       │   ├── register.ts                      # 移除槽 meta/槽常量，保留设置读取
    │       │   └── open-in-app-menu-seat.tsx        # 删除（旧槽位 Seat）
    │       └── settings/{fields.ts,settings-card.tsx} # 仅注释同步，无行为变化
    └── tests/
        ├── client-index.spec.ts
        ├── client/behaviors/session-path.spec.ts
        ├── client/components/menu/session-menu-contribution.spec.ts   # 新增
        ├── client/components/menu/{context-menu-register,open-in-app-menu,menu-service-integration,register,service,service-face}.spec.*
        ├── client/i18n/locales.spec.ts
        ├── locale-meta.spec.ts
        └── ...（settings 相关断言按需同步）
```

### Component to File Mapping

| 组件 | 文件 |
| --- | --- |
| SharedContextMenuContract | `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`、`packages/dsh-plugin-shared/src/client/index.ts` |
| SessionMenuContribution | `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts` |
| ClientCompositionRoot | `packages/dsh-open-in-editor/src/client/index.ts`、`src/client/components/menu/register.ts` |
| SessionPathResolver | `packages/dsh-open-in-editor/src/client/behaviors/session-path.ts` |
| ContextMenuIconRegistry | `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts` |
| SettingsCopyAndLocaleMeta | `packages/dsh-open-in-editor/src/client/i18n/index.ts`、`locale/{zh,en}.json`、`package.json` |
| PatchManifest | `packages/dsh-open-in-editor/cordis.patch.yml` |
| WorkspaceMenuContribution | `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts` |
| OpenInAppMenuService | `packages/dsh-open-in-editor/src/client/components/menu/{open-in-app-menu.tsx,service.ts}` |
| EditorsApi | `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts` |
| DocsSet | `packages/dsh-open-in-editor/README.md`、`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md`、根 `README.md`/`README.en.md`、`packages/dsh-plugin-shared/README.md`/`README.en.md`、`docs/limits/plugin-shared.md`、`docs/standards/05-测试与能力降级.md` |
| TestSuite | `packages/dsh-open-in-editor/tests/**`（含新增 `session-menu-contribution.spec.ts`）与 `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts` |

### New Files

- `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts` — `SESSION_MENU_CONTRIBUTION_ID/ORDER`、`SessionListSnapshotLike`、`SessionMenuTranslate`、`SessionMenuContributionDeps`、`registerSessionMenuContribution`，负责双目标注册、父动作 children 构造、路径/编辑器/复制动作、观察源与幂等注销。
- `packages/dsh-open-in-editor/tests/client/components/menu/session-menu-contribution.spec.ts` — 覆盖注册契约、目标解析、动作树、失败/重复点击、取消/注销、观察源与 locale。

### Modified Files

- `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts` — 新增 `SessionMenuTarget`、`ContextMenuTargetMapLike.session`、`ContextMenuAction.children`。
- `packages/dsh-plugin-shared/src/client/index.ts` — 导出 `SessionMenuTarget` 类型。
- `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts` — 显式映射补 `session`，覆盖 `children`。
- `packages/dsh-plugin-shared/README.md` / `README.en.md` — 从 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 使用方清单与说明中移除本包（该常量不再由本包消费）。
- `packages/dsh-open-in-editor/src/client/index.ts` — 移除旧槽位/Seat/槽 meta 引用；按 `ctx.sessions` 注入 `sessionCwd` 与 `sessionsSource`；新增会话菜单 effect；保留设置卡、服务出口、图标槽、工作区 effect。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts` — 删除 `OPEN_MENU_SLOT_ID/ORDER`、`openInAppMenuSlotMeta`、槽/会话类型导入；保留 `readShowMenuItems`、`readWorkspaceMenuConfig` 与最小设置读面（类型名按新语义收敛，如 `SessionMenuSettingsView`）。
- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts` — 新增 `OPEN_WITH_MENU_ICON_KEY` 与父图标组件/注册项。
- `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu-seat.tsx` — 删除。
- `packages/dsh-open-in-editor/src/client/behaviors/session-path.ts` — 仅改注释：旧 Seat 已移除，`setSessionCwd` 注册表保留为模块内兜底；解析逻辑不变。
- `packages/dsh-open-in-editor/src/client/components/menu/{editor-icon.tsx,editors-api.ts,open-in-app-menu.tsx}` 与 `components/settings/{fields.ts,settings-card.tsx}` — 仅同步与新语义冲突的注释，不改行为。
- `packages/dsh-open-in-editor/src/client/i18n/index.ts`、`locale/zh.json`、`locale/en.json`、`package.json` — 文案、说明与包描述同步（仅 `package.json` 的 `description`）。
- `packages/dsh-open-in-editor/cordis.patch.yml` — 删除 `- id: ui-open-in-app` / `disabled: true` 块，保留本包插入行。
- `packages/dsh-open-in-editor/README.md` / `README.en.md`、根 `README.md` / `README.en.md` — 功能、使用、配置、安全模型与包表行同步新入口与共存事实。
- `docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` — 改写契约、菜单、路径、降级与共存条目，删除旧槽位/旧 Seat/「覆盖官方」口径。
- `docs/limits/plugin-shared.md` — 同步共享槽使用说明。
- `docs/standards/05-测试与能力降级.md` — 更新 `open-in-editor-context-menus` 登记行号（以 `client/index.ts` 最终行为位置为准）与说明。
- 测试：`tests/client-index.spec.ts`、`tests/client/behaviors/session-path.spec.ts`、`tests/client/components/menu/{context-menu-register,open-in-app-menu,menu-service-integration,register,service,service-face}.spec.*`、`tests/client/i18n/locales.spec.ts`、`tests/locale-meta.spec.ts`、settings 相关逐字断言，以及共享 `tests/client/contracts/client-entry.spec.ts`。

## System Flows

### 流程 F1：会话菜单解析

```mermaid
sequenceDiagram
  participant User
  participant Host as Host context menu
  participant SessionMenu as Session menu contribution
  participant PathResolver as Session path resolver
  participant Sessions as Session list source
  participant API as Editors API

  User->>Host: Open session menu
  Host->>SessionMenu: resolve target and signal
  SessionMenu->>PathResolver: resolveWorkspacePath sessionId
  PathResolver->>Sessions: read cwd via injected deps
  Sessions-->>PathResolver: session cwd or missing
  PathResolver-->>SessionMenu: directory or null
  alt directory missing
    SessionMenu-->>Host: empty action list
  else directory available
    SessionMenu->>API: listInstalledEditors signal
    API-->>SessionMenu: installed list or empty
    alt no installed editor
      SessionMenu-->>Host: copy action only
    else installed editors exist
      SessionMenu-->>Host: openWith parent with children
    end
  end
```

关键决策：路径解析仍由 `session-path` 统一优先 worktree 命中再回落会话 cwd；`sessionHeader` 目标在父动作上带 `separatorBefore`（复制动作仅在有父动作时作为子项并带 `separatorBefore`；无编辑器时顶层复制动作按目标带分隔）。解析在 `disposed` 或 `signal.aborted` 后不再返回动作；`listInstalledEditors` 沿用空表不缓存与失败返回 `[]` 的既有行为。

### 流程 F2：菜单动作执行

```mermaid
sequenceDiagram
  participant User
  participant Host as Host context menu
  participant SessionMenu as Session menu contribution
  participant API as Editors API
  participant Route as open editor route

  User->>Host: Choose editor or copy action
  Host->>SessionMenu: run action
  alt copy action
    SessionMenu->>SessionMenu: writeClipboard directory
    alt clipboard false
      SessionMenu-->>Host: throw Error with failureLabel
    end
  else editor action
    SessionMenu->>SessionMenu: inFlight add editorId
    SessionMenu->>API: openEditor editorId directory
    API->>Route: POST open-editor
    Route-->>API: success or error
    alt failure
      API-->>SessionMenu: throw
      SessionMenu->>Host: notify localized failure
    end
    SessionMenu->>SessionMenu: inFlight remove editorId
  end
```

关键决策：会话贡献的编辑器动作和复制动作在 `disposed` 后直接返回/不执行；同一编辑器并发请求由 `inFlight: Set<string>` 去重；打开失败只通知不抛出；复制失败通过抛出 Error 让宿主读取动作 `failureLabel`；错误不写 `console.error`。

### 流程 F3：生命周期、开关与降级

```mermaid
stateDiagram-v2
  [*] --> Inactive
  Inactive --> Active: showMenuItems on and contextMenus present
  Active --> Inactive: switch off or plugin unload
  Active --> Active: settings snapshot changes without switch change
  Active --> Inactive: contextMenus absent
  Inactive --> [*]: teardown
```

关键决策：`ctx.effect` 清理时先停止 scope 订阅，再调用贡献注销；注销函数幂等并同时回收 `session` 与 `sessionHeader` 两个注册；`scope === undefined` 时保持既有早退（设置卡与服务出口已在早退前注册）；`contextMenus` 缺失时只跳过菜单贡献与图标注册，不抛错、不注入菜单 DOM。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 会话头「更多」菜单提供入口 | SessionMenuContribution, ClientCompositionRoot | `registerSessionMenuContribution`；`sessionHeader` 贡献 | F1 |
| 1.2 | 会话行/标题菜单提供入口 | SessionMenuContribution, ClientCompositionRoot | `registerSessionMenuContribution`；`session` 贡献 | F1 |
| 1.3 | 打开方式子菜单、顺序、默认态与复制动作 | SessionMenuContribution, ContextMenuIconRegistry, SharedContextMenuContract | `ContextMenuAction.children`；`OPEN_WITH_MENU_ICON_KEY`；`editorMenuIconKey` | F1 |
| 1.4 | 打开当前会话工作区并更新默认项 | SessionMenuContribution, SessionPathResolver, EditorsApi | `openEditor(editorId, directory)` | F1, F2 |
| 1.5 | 复制当前会话工作区路径 | SessionMenuContribution, SessionPathResolver | `copy-path` 动作；`writeClipboard` | F1, F2 |
| 1.6 | 无已装编辑器回退复制动作 | SessionMenuContribution, EditorsApi | `listInstalledEditors` 空表分支 | F1 |
| 1.7 | 打开失败提示且不崩溃 | SessionMenuContribution | `openEditorFailureText`；`ContextMenusLike.notify` | F2 |
| 1.8 | 复制失败提示且不崩溃 | SessionMenuContribution | 动作 `failureLabel`；复制 action `run` 抛错 | F2 |
| 1.9 | 重复点击同一编辑器的防重入 | SessionMenuContribution | `inFlight` 集合 | F2 |
| 1.10 | 会话 cwd 晚到后仍可解析 | ClientCompositionRoot, SessionPathResolver, SessionMenuContribution | `SessionListSnapshotLike`；`observe` 会话列表 | F1 |
| 2.1 | `showMenuItems` 显示名与新默认语义 | SettingsCopyAndLocaleMeta | i18n key `settings.showMenuItems.label`；`SessionMenuSettingsView` | — |
| 2.2 | 设置说明与独立性表述 | SettingsCopyAndLocaleMeta | `settings.showMenuItems.description`；`settings.description` | — |
| 2.3 | 开关关闭隐藏两处入口与复制动作 | ClientCompositionRoot, SessionMenuContribution | `readShowMenuItems`；会话菜单 effect | F3 |
| 2.4 | 开关重开无需重启恢复入口 | ClientCompositionRoot, SessionMenuContribution | scope `subscribe`；`registerSessionMenuContribution` | F3 |
| 2.5 | 会话/工作区开关互不影响 | ClientCompositionRoot | 两个独立 `ctx.effect`；`readShowMenuItems` / `readWorkspaceMenuConfig` | F3 |
| 2.6 | 双关时设置卡可访问并可恢复 | ClientCompositionRoot | 设置卡 effect；早退前的 `registerSettingsCard` | F3 |
| 3.1 | 不修改官方插件启用状态/停用配置 | PatchManifest, ClientCompositionRoot | `cordis.patch.yml` 仅插入本包行 | F3 |
| 3.2 | 官方插件原有功能保持可用 | PatchManifest | 移除 `ui-open-in-app disabled` 块 | — |
| 3.3 | 两方入口并存、互不覆盖 | SessionMenuContribution, PatchManifest | 独立 id `dsh-open-in-editor.openWith`；order 500 | F1 |
| 3.4 | 手动停用官方后本包仍工作 | SessionMenuContribution, PatchManifest | 会话贡献不依赖官方插件状态 | F1, F3 |
| 3.5 | 不自动检测/隐藏/停用任一方 | ClientCompositionRoot, SessionMenuContribution | 仅按本包 `showMenuItems` 与 `contextMenus` 驱动 | F3 |
| 4.1 | 宿主菜单能力缺失降级 | ClientCompositionRoot | `contextMenusOf` 判空；fail-open | F3 |
| 4.2 | 卸载摘除贡献与残留清理 | ClientCompositionRoot, SessionMenuContribution | `ctx.effect` cleanup；贡献注销 | F3 |
| 4.3 | 关闭/注销/卸载取消异步准备 | SessionMenuContribution, EditorsApi | `AbortSignal.throwIfAborted`；`disposed` | F1 |
| 4.4 | 失效动作不再执行 | SessionMenuContribution | 动作 `run` 的 `disposed` 守卫 | F2 |
| 4.5 | 重复卸载/注销幂等 | SessionMenuContribution, ClientCompositionRoot | 幂等 `dispose`；清理归空 | F3 |
| 4.6 | 同一菜单重复打开仅呈现最新结果 | SessionMenuContribution | 每次 `resolve` 使用调用方 `signal` 与当前状态 | F1 |
| 5.1 | 工作区菜单与既有打开能力不变 | WorkspaceMenuContribution, EditorsApi | 保持 `registerWorkspaceMenuContribution` 与既有 API | — |
| 5.2 | 跨插件复用菜单行为不变 | OpenInAppMenuService | 保持 `OpenInAppMenuProps` 与 `openInEditorMenu` 服务面 | — |
| 5.3 | 文档同步新入口/共存/文案事实 | DocsSet | 包 README、limits、内部契约、根 README 与共享说明 | — |
| 5.4 | 测试覆盖新行为与旧入口移除 | TestSuite | `session-menu-contribution.spec.ts` 与相关集成测试 | F1, F2, F3 |
| 5.5 | 类型检查、测试与全仓门禁通过 | TestSuite | `pnpm check:all` 及包级测试 | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| SharedContextMenuContract | shared/contracts | 定义会话目标与递归子动作的窄类型 | 1.1, 1.2, 1.3, 5.2 | 无 | State |
| SessionMenuContribution | client/menu | 注册双目标会话菜单贡献并生成动作树 | 1.1–1.10, 2.3–2.5, 3.3–3.5, 4.2–4.6 | ContextMenus (P0), EditorsApi (P0), SessionPathResolver (P0), ContextMenuIconRegistry (P0), Locale/SessionList (P1) | Service, State |
| ClientCompositionRoot | client | 完成会话 cwd 注入、开关 effect 与生命周期接线 | 1.10, 2.3–2.6, 3.5, 4.1–4.6 | SessionMenuContribution (P0), sessions list (P0), contextMenus (P0) | Service, State |
| SessionPathResolver | client/behaviors | 解析 session workspace 目录并保持优先级 | 1.4, 1.5, 1.10 | SessionListSource (P0), worktree lookup (P1) | Service |
| ContextMenuIconRegistry | client/menu | 注册父动作图标 key 与既有编辑器/复制图标 | 1.3 | CONTEXT_MENU_ICON_SLOT (P0) | Service |
| SettingsCopyAndLocaleMeta | client/i18n, locale | 统一设置显示名、说明、locale 元数据与包描述 | 2.1, 2.2, 5.3 | locale service (P1) | State |
| PatchManifest | package root | 移除官方停用块，仅保留本包安装行 | 3.1–3.4 | release bundle 格式 (P1) | State |
| WorkspaceMenuContribution | client/menu（保留） | 既有工作区菜单行为保持不变 | 5.1 | ContextMenus (P1) | Service |
| OpenInAppMenuService | client/menu（保留） | 跨插件复用组件与服务面保持不变 | 5.2 | React 18 (P1), editors-api (P1) | Service |
| EditorsApi | client/menu（保留） | 复用既有探测/打开 API 与缓存 | 1.4, 1.6, 5.1 | 宿主 fetch (P0) | Service |
| DocsSet | docs | 同步说明、限制与内部契约 | 5.3 | — | State |
| TestSuite | tests | 验证新行为、旧入口移除与门禁 | 5.4, 5.5 | Vitest, pnpm 门禁 | State |

### Shared / SharedContextMenuContract

| 字段 | 细节 |
| --- | --- |
| Intent | 在共享包提供会话目标与子动作的窄类型，作为本仓唯一契约来源 |
| Requirements | 1.1, 1.2, 1.3, 5.2 |

**Responsibilities & Constraints**

- `SessionMenuTarget` 为 `{ readonly sessionId: string; readonly displayTitle: string }`。
- `ContextMenuTargetMapLike` 增加必填 `session: SessionMenuTarget`，保留 `workspace` 与 `sessionHeader`。
- `ContextMenuAction` 增加可选 `children?: readonly ContextMenuAction[]`；不改变既有必填字段语义。
- 只导出类型，不增加运行时导出；不引入任何对宿主实现包的运行时依赖。

**Dependencies**

- 入向：无业务依赖；仅被 `dsh-open-in-editor`、`dsh-git-worktree` 与共享测试消费。
- 出向：无。
- 外部：宿主 `ctx.contextMenus` 契约的形状对齐（通过窄结构类型保持结构兼容）。

**Contracts**：State [x]

```typescript
/** 宿主会话行或标题菜单目标值。 */
export interface SessionMenuTarget {
  readonly sessionId: string
  readonly displayTitle: string
}

export interface ContextMenuTargetMapLike {
  workspace: WorkspaceMenuTarget
  session: SessionMenuTarget
  sessionHeader: SessionHeaderMenuTarget
}

export interface ContextMenuAction {
  readonly id: string
  readonly label: string
  readonly icon?: ContextMenuIcon
  readonly disabled?: boolean
  readonly separatorBefore?: boolean
  readonly failureLabel?: string
  readonly children?: readonly ContextMenuAction[]
  readonly run?: () => void | Promise<void>
}
```

- 前置条件：调用方只在 `ContextMenuTargetMapLike[K]` 上访问目标字段。
- 后置条件：`src/client/index.ts` 转出 `SessionMenuTarget`；显式构造映射的测试需补 `session`。
- 不变量：`children` 保持可选，既有消费包无需补字段；`ContextMenuTargetKind` 自动包含 `'session'`。

**Implementation Notes**

- 集成：同步 `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts` 的映射字面量和 `children` 断言。
- 校验：共享包与全仓 `typecheck`；`pnpm check:pkg` 对共享运行时导出使用方清单的校验。
- 风险：必填 `session` 会使任意显式 `ContextMenuTargetMapLike` 字面量编译失败；仓内仅共享测试存在该形态。

### Client / SharedContractConsumer

#### SessionMenuContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 为 `session` 与 `sessionHeader` 注册同一 id 的打开方式贡献，生成父动作与子动作并管理生命周期 |
| Requirements | 1.1–1.10, 2.3–2.5, 3.3–3.5, 4.2–4.6 |

**Responsibilities & Constraints**

- 注册两个贡献：`target: 'session'` 与 `target: 'sessionHeader'`，均使用 `id: 'dsh-open-in-editor.openWith'`、`order: 500`。
- `observe` 返回 locale 源（若提供）与会话列表源（若提供）的去空数组；列表变化用于重新解析 cwd。
- `resolve(target, signal)`：先判断 `disposed`；调用 `resolveWorkspacePath({ sessionId: target.sessionId })`；无路径返回 `[]`；再调用 `listInstalledEditors(signal)`；在 await 后检查 `disposed` 与 `signal.throwIfAborted()`。
- 有已装项时返回唯一父动作 `openWith`：
  - label 为 `t('menu.toggle')`（「打开方式」/`Open with`）；icon 为 `{ key: OPEN_WITH_MENU_ICON_KEY }`。
  - `sessionHeader` 父动作额外带 `separatorBefore: true`。
  - `children` 按已装列表顺序生成 `editor:<editorId>` 动作：label 为 `app.*` 对应本地化应用名（缺失则回退 editorId）；icon key 为普通/默认变体，`icon` 非空时附 `src`；`run` 走 `openEditor(editorId, directory)`。
  - 末尾 `copy-path` 子动作：label 为 `t('menu.item.copyPath')`，icon 为 `COPY_PATH_MENU_ICON_KEY`，带 `failureLabel: t('copyPath.failed')` 与 `separatorBefore: true`。
- 无已装项时返回仅含复制动作的数组；`sessionHeader` 目标给该动作加 `separatorBefore: true`；不返回空的父动作。
- 失败与去重：编辑器 `run` 用 `inFlight: Set<string>` 防止同一 editorId 重入；捕获所有 `openEditor` 异常并调用 `contextMenus.notify(openEditorFailureText(cause, t))`，不向宿主抛错；复制动作在剪贴板返回 false 时抛 `Error(t('copyPath.failed'))`，由宿主以 `failureLabel` 提示。
- 生命周期：`disposed` 标志守卫 `resolve` 与动作；返回的注销函数幂等，同时注销两个贡献；注销后不再有动作副作用。
- 不读取官方插件状态，不自动隐藏或停用官方插件。

**Dependencies**

- 入向：`ContextMenusLike`、`session-path`、`editors-api`、`context-menu-register`、`app-labels`、`editor-failure`、`@deepseek-ai/dsh-client-ui-primitives`（P0）；locale 与 sessions 可观察源（P1）。
- 出向：向宿主注册两个 `ContextMenuContribution`，通过动作 `run` 触发打开/复制；无其它模块依赖。
- 外部：不直接访问网络或持久化；列表/打开走既有 `editors-api`。

**Contracts**：Service [x] / State [x]

```typescript
export const SESSION_MENU_CONTRIBUTION_ID = 'dsh-open-in-editor.openWith'
export const SESSION_MENU_CONTRIBUTION_ORDER = 500

export interface SessionListSnapshotLike {
  readonly byId?: Readonly<Record<string, { readonly cwd?: string } | undefined>>
}

export interface SessionListSourceLike extends ContextMenuObservableSnapshot<unknown> {
  getSnapshot(): SessionListSnapshotLike
}

export type SessionMenuTranslate = (key: string, params?: Record<string, string | number | undefined>) => string

export interface SessionMenuContributionDeps {
  readonly contextMenus: ContextMenusLike
  readonly t: SessionMenuTranslate
  readonly localeSource?: ContextMenuObservableSnapshot<unknown>
  readonly sessionsSource?: SessionListSourceLike
}

export function registerSessionMenuContribution(deps: SessionMenuContributionDeps): () => void
```

- 前置条件：`contextMenus` 已判空且提供 `register`/`notify`；`t` 为当前语言翻译座；可选观察源在可用时传入。
- 后置条件：成功时两个目标贡献均已注册；返回值可重复调用无副作用。
- 不变量：同一目标只注册一次；动作树 depth ≤ 2；父动作不提供 `run`；两个贡献的注销由同一 disposer 完成。

**Implementation Notes**

- 集成：新建模块，不修改 `workspace-menu-contribution.ts`；动作构造与工作区贡献存在有意保留的少量重复，待第三类消费方出现再评估提取。
- 校验：新增单元测试覆盖目标注册、无路径、无编辑器、排序/标签/图标/默认变体、`sessionHeader` 分隔、打开成功缓存更新、打开/复制失败提示、in-flight、注销/中止与观察源；模块使用 `fmt` 或直接 `t` 不改变键集。
- 风险：`resolveWorkspacePath` 依赖 `sessionCwd` 注入；若 `ctx.sessions` 列表源缺失，路径只在 worktree 命中时可用，需由组合根保证注入与测试覆盖。

#### ClientCompositionRoot

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `apply` 中装配会话 cwd 来源、会话菜单 effect、图标与会话列表观察源，并保持既有设置卡、服务和工作区贡献接线 |
| Requirements | 1.10, 2.3–2.6, 3.5, 4.1–4.6 |

**Responsibilities & Constraints**

- 保持 `inject = ['sessions', 'slots', 'locale', 'configForms', 'workspaces']` 与可选 `ctx.get('contextMenus')` 读取不变；`contextMenus` 不作为硬门。
- 新增会话列表探针：从注入的 `sessions` 服务读取 `list` 可观察快照（要求具有 `getSnapshot` 与 `subscribe` 方法）；把 `sessionCwd = (id) => list?.getSnapshot()?.byId?.[id]?.cwd` 传入 `setWorkspacePathDeps`（与 `lookupWorktreePath` 同批安装），并把同一 `list` 作为 `sessionsSource` 传给会话贡献。
- 保持 `setWorkspacePathDeps` 在设置 scope 早退前安装；保持设置在早退前注册、服务出口在早退前 provide、设置 scope 不存在时早退菜单装配。
- 移除旧会话头槽位 effect、`OpenInAppMenuSeat`、`openInAppMenuSlotMeta`、`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 导入与 `ui-conversation` 槽类型座位导入。
- 新增 `ctx.effect`（名称 `'dsh-open-in-editor: session menu'`）：按 `readShowMenuItems(scope)` 挂载/摘除；仅当开关值与上次不同时先 dispose 再按需调用 `registerSessionMenuContribution`；传入 `contextMenus`、`localeTranslateOf(ctx.locale, NS)`、`localeSourceOf(ctx.locale)`、`sessionList`；清理时停止 scope 订阅并注销、清空句柄。
- 保留图标槽 effect、工作区菜单 effect 与 `contextMenus` 缺失时的 fail-open 早退；两菜单 effect 各自订阅 scope、互不耦合。
- 设置 scope 变化时只对变化后的值重挂；清理后后续设置变更不得重新注册（效果 cleanup 停止订阅）。

**Dependencies**

- 入向：`ctx.sessions`（P0）、`ctx.locale`（P1）、`ctx.configForms` / settings scope（P1）、可选 `ctx.contextMenus`（P0）、`ctx.slots`（P1）、`ctx.get('worktreeSessionLookup')`（P2）、SessionMenuContribution（P0）、WorkspaceMenuContribution（P0）、ContextMenuIconRegistry（P0）。
- 出向：`ctx.effect` 生命周期、`ctx.provide(openInEditorMenu)`、设置卡注册、`setWorkspacePathDeps`。
- 外部：`ctx.sessions.list` 快照形状来自宿主 client runtime；不直接调用 fetch。

**Contracts**：Service [x] / State [x]

- 前置条件：`ctx.sessions` 可得到 `list`；若运行时缺失或形状不完整，`sessionCwd` 返回 `undefined`，贡献仍可在 worktree 命中时工作，不抛错。
- 后置条件：`scope` 存在时，会话菜单位置与环境依赖均已注册；`scope` 或 `contextMenus` 缺失时不崩溃。
- 不变量：`contextMenus` 仅 `apply` 期 `ctx.get` 一次；图标槽 effect 与会话对 scope 的订阅各自独立；每个挂载期的贡献只能注销一次。

**Implementation Notes**

- 集成：`register.ts` 清理旧槽 meta 与槽常量、`ui-conversation`/`ui-slots` 槽类型座位导入；保留 `readShowMenuItems`、`readWorkspaceMenuConfig` 与设置 scope 类型。
- 校验：`client-index.spec.ts` 覆盖默认三贡献注册、两开关独立、双关设置卡、`contextMenus` 缺失/残缺、teardown 幂等与后续设置不重挂、`sessionCwd` 注入与 observe 源传递；`session-path.spec.ts` 覆盖注入 cwd 与 worktree 优先级。
- 风险：`ctx.sessions` 的 `list` 可能通过服务对象而非传统属性暴露；组合根用与 `sessionsSource` 相同的快照读取逻辑并保持可选窄化，避免因宿主类型细节使插件崩溃。

#### ContextMenuIconRegistry

| 字段 | 细节 |
| --- | --- |
| Intent | 在既有关键图标槽中增加打开方式父动作的图标 key |
| Requirements | 1.3 |

**Responsibilities & Constraints**

- 在 `context-menu-register.ts` 新增 `OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'`。
- `iconEntries()` 注册该 key，组件复用现有通用兜底图形（`EditorMenuIcon` 的空 id/regular 兜底形态或等价线稿），不新增图片资产。
- 不改变编辑器普通/默认变体与复制目录图标 key；清理 disposer 仍回收全部 key。

**Dependencies**

- 入向：`CONTEXT_MENU_ICON_SLOT`、既有图标组件与名册；无新依赖。
- 出向：宿主图标槽 keyed 注册。

**Contracts**：Service [x] / State [x]

```typescript
export const OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'
```

- 前置条件：宿主提供 `contextMenu.icon` 槽；不提供时由组合根跳过图标注册。
- 后置条件：所有既有 key 与新增父动作 key 均有可渲染组件；disposer 可回收。
- 不变量：key 前缀 `dsh-open-in-editor.`，不与官方 `open-in-app.*` 冲突。

**Implementation Notes**

- 集成：`context-menu-register.spec.ts` 断言 key 集合与渲染兜底图形；`session-menu-contribution` 使用该 key。
- 校验：图标测试、类型检查与全仓门禁。
- 风险：若 `EditorMenuIcon` 对空 id 的行为在未来改变，需改用专门兜底组件；当前复用路径由测试覆盖。

#### SessionPathResolver

| 字段 | 细节 |
| --- | --- |
| Intent | 保持会话工作区路径解析优先级，并接受组合根注入的会话 cwd 读取通道 |
| Requirements | 1.4, 1.5, 1.10 |

**Responsibilities & Constraints**

- 不改变 `resolveWorkspacePath` 的既有优先级：显式 `path` → worktree `pathOf` → 注入 `sessionCwd` → 模块注册表兜底 → `null`。
- 组合根安装 `sessionCwd` 后，解析器优先使用快照读取而不回读注册表；模块注册表保留供隔离测试/旧单测兜底。
- 解析失败、异常、非字符串或空串仍安全返回 `null`，不抛错、不写 `console.error`。

**Dependencies**

- 入向：`WorkspacePathDeps`（由组合根安装）、`trimmedText`（共享包）。
- 出向：被会话贡献与 `OpenInAppMenu` 复用组件调用。

**Contracts**：Service [x] / State [x]

- 前置条件：`sessionId` 经目标传入；worktree 与 session cwd 通道均可选。
- 后置条件：返回可用绝对路径字符串或 `null`。
- 不变量：同一 `sessionId` 下 worktree 命中优先于会话 cwd；无副作用。

**Implementation Notes**

- 集成：仅修改注释说明旧 Seat 已移除；`setSessionCwd` 保留。
- 校验：既有 `session-path.spec.ts` 增加/保留注入 cwd 路径；`client-index` 验证快照 cwd 接线。
- 风险：`sessionCwd` 回调来自 `ctx.sessions.list` 快照，如果宿主在 apply 后才填充，需依赖 `observe` 触发菜单重解析。

#### SettingsCopyAndLocaleMeta

| 字段 | 细节 |
| --- | --- |
| Intent | 更新 `showMenuItems` 的显示名、说明、设置卡描述、locale 元数据与包描述，使其与第五菜单/共存语义一致 |
| Requirements | 2.1, 2.2, 5.3 |

**Responsibilities & Constraints**

- `KEY.showMenuItemsLabel` / `KEY.showMenuItemsDescription`、`KEY.description` 更新中英文；保留 `showWorkspaceMenu` 文本与所有既有配置键。
- `locale/zh.json`、`locale/en.json` 的 `meta.description` 更新；`package.json.description` 与英文 meta 描述逐字一致。
- 不修改控件、字段行、设置卡结构或保存行为；保持 `tests/locale-meta.spec.ts` 的逐字断言与 `locales.spec.ts` 键集断言同步。

**Dependencies**

- 入向：`locale` 服务；`settings-card`、`open-in-editor-fields` 消费字典键。
- 出向：文档与测试断言读取同一文案。

**Contracts**：State [x]

| Key | zh | en |
| --- | --- | --- |
| `settings.showMenuItems.label` | 会话菜单打开方式 | Session menu Open with |
| `settings.showMenuItems.description` | 在会话头「更多」菜单与会话行菜单提供本包的「打开方式」子菜单（已装编辑器与「复制目录」）；关闭后这两个菜单里不显示本包的入口。本开关与「工作区菜单打开行」彼此独立，任一开关的改动不影响另一个菜单。 | Show this plugin's Open with submenu (installed editors and Copy directory) in the session header More menu and the session row menu; when off, these two menus do not show this plugin's entry. This switch and the workspace-row menu switch are independent: changing one never affects the other menu. |
| `settings.description` | 控制会话「更多」菜单与会话行菜单是否显示本包的打开方式入口，以及工作区行菜单是否显示本包的打开菜单。 | Control whether the session More menu and session row menu show this plugin's Open with entry, and whether the workspace row menu shows this plugin's open menu. |
| `locale/*.json` meta.description | 在会话「更多」菜单与会话行菜单提供打开方式入口，并在工作区行菜单提供本包的打开菜单：把会话工作区交给本机检测到的编辑器打开，名册含 35 项内置编辑器，列表随附内联图标。 | Open the session workspace in editors detected on this machine: an Open with entry in the session More and session-row menus, a workspace row menu contribution, and inline icons for the 35-editor catalog. |

- 前置条件：字典键集合与 `OpenInEditorKey` 不变。
- 后置条件：英文 meta 描述与 `package.json.description` 相同；不再含「覆盖」/`Override` 口径。
- 不变量：所有菜单内文案键（`menu.toggle`、`menu.item.copyPath`、`copyPath.failed`、`error.*`）保持兼容。

**Implementation Notes**

- 集成：同步 `src/client/i18n/index.ts`、`locale/{zh,en}.json`、`package.json`；检查 settings 测试若有硬编码旧标签一并更新。
- 校验：`locales.spec.ts`、`locale-meta.spec.ts`、settings 相关测试。
- 风险：多包 README 与文档若未同步会致一致性与评审问题；在 DocsSet 范围统一收口。

#### PatchManifest

| 字段 | 细节 |
| --- | --- |
| Intent | 停止通过 bundle patch 停用官方 `ui-open-in-app`，只保留本包插件安装行 |
| Requirements | 3.1, 3.2, 3.3, 3.4 |

**Responsibilities & Constraints**

- 从 `packages/dsh-open-in-editor/cordis.patch.yml` 删除 `- id: ui-open-in-app` 与 `disabled: true` 两行及对应注释；保留本包 `id: heavenzhen999-dsh-open-in-editor` 插入条目。
- 本包运行时不再读取/写入官方插件启用状态或 profile 配置。
- 不在代码中探测官方插件启用状态；共存与手动停用行为由宿主插件列表自然实现。

**Dependencies**

- 入向：宿主 bundle patch 解析（`insert` 列表）。
- 出向：`packages/dsh-open-in-editor` 安装清单。

**Contracts**：State [x]

- 前置条件：新装/重新应用本包 patch 时宿主解析本文件。
- 后置条件：官方 `ui-open-in-app` 不再被本包写入 `disabled`。
- 不变量：仅插入本包自身一行，不删除或修改官方行。

**Implementation Notes**

- 集成：`cordis.patch.yml` 文档说明更新为「不修改官方插件」。
- 校验：检查文件无 `ui-open-in-app`/`disabled: true`；真实共存核对作为实现后人工验证项；不发版不改版本。
- 风险：旧版本已在 profile 物化的停用行不会被本文件自动清除（见 Migration Strategy）。

#### Preserved Components

- **WorkspaceMenuContribution**（`workspace-menu-contribution.ts`）：保持 order 400、`open.workspaceIn` 文案、workspace 目标解析、整块开关与既有测试，不纳入本次改动。
- **OpenInAppMenuService**（`open-in-app-menu.tsx`、`service.ts`）：保持 `OpenInAppMenuProps` 四字段、`openInEditorMenu` 服务面、行内错误与复用逻辑；`dsh-git-worktree` 弹窗不迁移。
- **EditorsApi**（`editors-api.ts`）：保持列表缓存、默认项缓存更新、打开错误信封解析；会话贡献只调用既有导出。

#### DocsSet

- `packages/dsh-open-in-editor/README.md` / `README.en.md`：更新功能、使用、配置、安全模型，说明会话菜单 `session`/`sessionHeader` 双入口、官方共存与用户手动停用官方插件、新设置文案；删除「覆盖官方」与旧会话头自建按钮描述。
- `docs/limits/open-in-editor.md`：改写槽位/上下文菜单契约、旧 Seat/注册表、官方共存结论、开关独立、失败反馈与降级条目；确保不再引用已删除 Seat 与旧槽作为当前入口。
- `docs/projects/internal-contracts/open-in-editor.md`：更新源码布局（`session-menu-contribution.ts`、删除 Seat）、§5 菜单/路径/观察源契约、跨插件服务保持与测试布局。
- 根 `README.md` / `README.en.md`：包表描述改为「会话菜单打开方式贡献 + 工作区上下文菜单贡献」。
- `packages/dsh-plugin-shared/README.md` / `README.en.md` 与 `docs/limits/plugin-shared.md`：同步 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 使用方说明（本包不再消费）；确认 `CONTEXT_MENU_ICON_SLOT` 使用方仍含本包。
- `docs/standards/05-测试与能力降级.md`：按最终 `client/index.ts` 更新 `open-in-editor-context-menus` 登记行号与说明。

#### TestSuite

- 新增 `session-menu-contribution.spec.ts`：覆盖两个 target 同 id/order、`observe` 源（locale + sessions）、路径缺失返回空、有/无已装项、父动作与子项顺序/标签/图标/默认变体/分隔符、打开成功更新默认项、打开失败 notify、复制成功与失败、重复点击去重、注销/中止与最新结果。
- 修改 `client-index.spec.ts`：删除旧槽位/Seat/槽 meta 断言，增加「未注入 `conversation.session.header.utilities` 槽」断言；改为默认双会话贡献 + 工作区贡献与图标槽、两个开关独立、重开恢复、双关设置卡、`contextMenus` 缺失/残缺 fail-open、teardown 幂等、`sessionCwd` 与 observe 源注入、后续设置不重挂。
- 静态/包清单验证：确认 `cordis.patch.yml` 不再包含 `ui-open-in-app` 或 `disabled: true`，且包级测试与全仓门禁通过。
- 修改 `session-path.spec.ts`：移除 Seat 渲染期写 cwd 用例，增加/保留注入 `sessionCwd` 解析与 worktree 优先用例。
- 修改 `context-menu-register.spec.ts`：key 集合加入 `dsh-open-in-editor.open-with` 并验证兜底图形。
- 修改 `open-in-app-menu.spec.tsx`、`menu-service-integration.spec.tsx`、`register.spec.ts`、`service.spec.ts`、`service-face.spec.tsx`：删除 Seat 与旧槽引用；验证复用组件/服务不变与关注接缝集成。
- 修改 `tests/client/i18n/locales.spec.ts`、`tests/locale-meta.spec.ts` 与 settings 相关断言：新标签/说明/元数据逐字对齐且无「覆盖」残留。
- 修改共享 `tests/client/contracts/client-entry.spec.ts`：映射含 `session`，动作支持 `children`。
- 验证命令：`pnpm -C packages/dsh-plugin-shared test`、`pnpm -C packages/dsh-open-in-editor test`、`pnpm -C packages/dsh-plugin-shared typecheck`、`pnpm -C packages/dsh-open-in-editor typecheck`、`pnpm check:all`（worktree 内首次先 `pnpm install --frozen-lockfile`；单包测试无过滤参数；输出落盘并只回退出码与尾部）。

## Data Models

### Domain Model

- 菜单目标值：`WorkspaceMenuTarget`（既有）、`SessionMenuTarget`（新增 `sessionId`/`displayTitle`）、`SessionHeaderMenuTarget`（既有 `sessionId`）。
- 动作树：`ContextMenuAction` 为递归节点，父动作可带 `children`；会话贡献的树深度为 2（父 `openWith` → 编辑器 `editor:<id>` / `copy-path`）；无父动作时直接返回复制叶子动作。
- 不变量：同一次解析中子动作 id 唯一；父动作无 `run`；有已装编辑器时父动作必有 children；`sessionHeader` 的父动作和顶层复制动作带 `separatorBefore`，复制子动作带 `separatorBefore`。

### Physical Data Model

- 无新增数据库、文件或消息 schema。会话 cwd 只从宿主内存快照 `ctx.sessions.list` 读取；不持久化；默认项缓存与持久化仍由既有 `editors-api` / host 路由负责。

## Error Handling

### Error Strategy

- **路径不存在/会话缺失**：`resolveWorkspacePath` 返回 `null`，贡献返回 `[]`，菜单静默不出现，不抛错、不注入空菜单。
- **编辑器探测失败或无已装项**：`listInstalledEditors` 返回空表（失败不写缓存），贡献提供可用的「复制目录」动作，不显示空白父菜单；下次解析可重新探测。
- **打开失败**：动作 `run` 捕获异常，经 `contextMenus.notify(openEditorFailureText(cause, t))` 呈现本地化提示，不向宿主抛出、不写控制台；`inFlight` 在 `finally` 清理。
- **复制失败**：剪贴板返回 `false` 时 `run` 抛出携带 `t('copyPath.failed')` 的 `Error`；动作 `failureLabel` 已设置为同一文案供宿主显示。
- **取消/注销竞态**：`resolve` 在路径/列表等待后检查 `disposed` 与 `signal.throwIfAborted()`；已注销时不返回动作。`run` 在 `disposed` 时直接返回；同一编辑器并发请求由 `inFlight` 忽略。
- **宿主菜单能力缺失/残缺**：`contextMenusOf` 返回 `undefined`，组合根跳过图标槽、会话与工作区贡献及会话观察接线，不崩溃；设置卡、服务出口与 host 路由保持原样。
- **配置缺失**：`scope === undefined` 时保留既有早退（服务与设置卡已注册），不注册菜单贡献；配置快照非 ready 时按 `readShowMenuItems` 的既有语义（显式 false 才关闭）处理。

### Error Categories and Responses

- **用户操作错误（4xx/业务）**：打开失败的错误码映射沿用 `editor-failure.ts`；宿主通知展示可理解文案。
- **系统/宿主能力缺失**：菜单不可用时 fail-open，不阻断服务出口、设置卡或跨插件组件。
- **取消/生命周期错误**：不作 UI 错误呈现；丢弃过期异步结果，避免陈旧动作或重复通知。
- **可观测性**：不新增日志或监控；保持不写 `console.error` 的既有约定，问题通过返回空/通知中心呈现。

## Testing Strategy

### 单元测试

- `session-menu-contribution.spec.ts`：
  - 注册：两个 target、同 id `dsh-open-in-editor.openWith`、order 500、`observe` 包含 locale 与 sessions 源；注销同时回收且重复调用幂等。
  - 解析：目录解析失败返回 `[]`；无已装编辑器返回复制动作（无空父动作，`sessionHeader` 顶层复制带分隔）；有编辑器返回父动作与正确顺序/标签/图标/默认变体/分隔符；父动作有 children 无 `run`。
  - 执行：打开成功调用 `openEditor` 并刷新默认变体缓存；打开失败通过 `notify` 报本地化错误且默认项不变；复制成功写正确路径，复制失败抛出 `failureLabel` 文案；同一编辑器并发 `run` 只发一次打开请求。
  - 生命周期：注销后 `resolve` 为空、动作不执行；abort 信号取消本次等待。
- 共享 `client-entry.spec.ts`：`ContextMenuTargetMapLike` 含 `session`，`ContextMenuAction.children` 可递归构造并通过类型检查。
- `context-menu-register.spec.ts`：图标 key 集合包含 `dsh-open-in-editor.open-with`，渲染兜底图形且 disposer 回收。
- `session-path.spec.ts`：保留/补充 worktree 命中优先、注入 `sessionCwd` 读取、无依赖/异常返回 `null`。
- `locales.spec.ts` / `locale-meta.spec.ts` / settings 断言：新标签、描述、locale 元数据、`package.json.description` 一致且不含旧「覆盖」口径。

### 集成测试

- `client-index.spec.ts`：默认注册两个会话贡献 + 工作区贡献 + 图标槽；`showMenuItems` 只控制会话两目标且重开恢复；`showWorkspaceMenu` 独立控制工作区；双关时设置卡仍注册；`scope` 缺失与 `contextMenus` 缺失/残缺的 fail-open；teardown 回收全部贡献与监听，重复清理幂等，后续设置变化不重挂；`sessionCwd` 注入与 observe 源传递。
- `menu-service-integration.spec.tsx`：注册的会话贡献解析结果与复用组件 `OpenInAppMenu` 共用列表/默认项/图标缓存；打开成功/失败对缓存与通知的影响；与工作区贡献共存。
- `customer` 共存场景：在 fake `contextMenus` 中同时注册模拟官方贡献（同 order 500、不同 id）与本包贡献时，两贡献均被接受、互不遮蔽；本包入口可解析（不要求模拟官方完整实现）。

### E2E/UI 测试

- 本特性不新增屏级 UI 或浏览器 E2E 基建；以 jsdom 组件/集成测试覆盖菜单贡献注册、动作执行与服务复用。实现完成后在真实宿主中人工核对：本包与官方同时启用时两个入口可见并可操作；手动停用官方后仅本包入口；切换两开关的显隐与设置卡可访问。结果记录在实现/验证产物中。

### 性能/可靠性

- 菜单解析复用 `listInstalledEditors` 的模块级并发合并与非空缓存，不在会话贡献中新增请求缓存层；每次打开菜单的路径解析仅读取快照（worktree 通道可能异步查询），无网络/磁盘新开销。
- 失败与取消路径不产生残留监听或重试风暴；观察源由宿主管理，贡献注销后无异步回调写入菜单。

## Migration Strategy

- 无数据/schema 迁移；无配置键改名（`showMenuItems` 键保持，只有显示文案变化）。
- `cordis.patch.yml` 的停用块移除后，新安装或重新应用本包 bundle patch 的 profile 不再写入官方停用行；若旧 profile 已由先前版本物化 `ui-open-in-app disabled: true`，本 spec 不自动编辑用户 profile，需重新安装/重放本包补丁或在插件列表手动重新启用官方插件。此限制在 limits/README 中记录。
- 回滚策略：保留旧槽位实现与 patch 的历史版本可由版本控制恢复；本 spec 不改版本号、不发版。

## Supporting References

- 宿主上下文菜单契约与排序语义、会话列表快照形状、官方 `open-in-app` 注册方式及既有共享契约差距，详见 [research.md](research.md)。
- 既有工作区贡献与旧会话头 Seat 的当前实现分别见 `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts` 与 `open-in-app-menu-seat.tsx`。
- 既有相邻 spec：`20261216-ui-context-menus`（工作区贡献模式与需求 7 旧边界）、`20261219-open-in-editor-flat-catalog`（列表/默认项/图标/配置语义）与 `20261113-open-in-editor-decouple`（解耦与跨插件服务）；本设计不修改其产物。
