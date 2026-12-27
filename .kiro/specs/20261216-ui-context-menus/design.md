# 设计文档：20261216-ui-context-menus

## Overview

本特性把 `dsh-open-in-editor` 的工作区菜单编辑器行与「复制目录」行、`dsh-git-worktree` 的工作区菜单「Worktree 管理」行与会话头「⋯」菜单的两行分叉入口，从 DOM 注入 / 文案与 `aria-label` 反查 / 共享类名借用改为注册到宿主 `ctx.contextMenus` 服务；同时删除 `dsh-plugin-shared` 中仅为旧注入存在的 `menu-cell` 借用工具与伪槽常量 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`，并收口测试、文档与三包版本。

**用户**：使用工作区行菜单与会话头「⋯」菜单的 DSH 用户，以及维护这三个包的仓库维护者。

**影响**：菜单项改由宿主统一渲染与定位，插件只提供注册、解析、动作与图标；`dsh-open-in-editor` 会话头自建「打开方式」按钮保留在官方槽位；配置开关语义、产品文案与动作逻辑不变。

### Goals

- 三个包的菜单贡献全部经 `ctx.contextMenus` 注册，条目、顺序、图标、开关显隐、异步状态与失败反馈均与迁移前行为一致。
- 删除 DOM 注入、`MutationObserver`、`aria-label`/文案反查、类名借用及共享包旧契约，不留静默回退。
- 插件卸载与开关关闭时贡献同步摘除；宿主服务缺失时 fail-open 且不影响设置卡与其它功能。
- 三个包测试改为验证注册/解析结果与动作行为；文档、版本与本机实际运行结果一致。

### Non-Goals

- 不把 `dsh-open-in-editor` 会话头自建「打开方式」按钮改成 `sessionHeader` 菜单条目。
- 不改配置开关名称、默认值、保存语义，不改菜单条目的产品文案与功能。
- 不改宿主 `contextMenus` 实现、目标定义、图标槽与菜单渲染；不迁移其它插件菜单。
- 不保留旧宿主 DOM 注入降级路径；rc.2 以下宿主不在支持范围。
- 不改 `dsh-git-worktree` 的 hero 武装入口注入与开关。

## Boundary Commitments

### This Spec Owns

- `dsh-open-in-editor` 工作区目标 `workspace` 的菜单贡献（编辑器行、默认态表达、复制目录行、开关驱动注册、图标槽注册）与旧 `client/workspace-menu/` 注入层的删除。
- `dsh-git-worktree` 工作区目标 `workspace` 的「Worktree 管理」贡献、会话头目标 `sessionHeader` 的分叉两行贡献、对应图标槽注册，以及旧 DOM 注入与 holder Toast 通道的清理。
- `dsh-plugin-shared` 旧契约删除（`menu-cell`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT`）、宿主上下文菜单窄契约类型与 `CONTEXT_MENU_ICON_SLOT` 常量的新增。
- 两消费包的客户端类型适配、`dsh.client.inject` 声明、测试、i18n 文案键核对、包 README、根 README 包表描述、`docs/limits/*.md`、降级点登记表与三包版本 lockstep 收口。

### Out of Boundary

- 宿主 `@deepseek-ai/dsh-client-ui-context-menu` 的注册表、弹窗、目标触发、图标槽渲染、超时与失败提示实现。
- `dsh-open-in-editor` 会话头 `conversation.session.header.utilities` 槽的自建打开菜单组件（`open-in-app-menu.tsx` / `open-in-app-menu-seat.tsx` / `menu/register.ts` 的既有开关读取与槽注册）。
- `dsh-git-worktree` 管理弹窗内部、`legacy/hero-arming-injection.ts`、`/worktree` 命令、host 路由与模型工具。
- 配置 schema、设置卡字段与草稿保存链路；不新增配置项。
- 其它插件的菜单贡献与宿主版本兼容层；不修复宿主缺陷。

### Allowed Dependencies

- 宿主客户端服务 `ctx.contextMenus`（可选读取，结构窄契约 `ContextMenusLike`）与开关 keyed 槽 `contextMenu.icon`。
- 宿主 `@deepseek-ai/dsh-client-ui-context-menu` 模块作为客户端运行时依赖在 `dsh.client.inject` 中声明；不新增仓库 `devDependencies`/锁文件变更。
- 宿主 `@deepseek-ai/dsh-client-ui-primitives` 值导入的图标（`IconCopyOutlineRegular`、`IconCheckOutlineRegular`、`IconFolderOpenRegular`、`IconBranchOutlineRegular`）与 `writeClipboard`。
- 共享包 `@heavenzhen999/dsh-plugin-shared/client` 的槽名常量（新增 `CONTEXT_MENU_ICON_SLOT`）、配置页注册器、i18n 基座与新窄契约类型。
- 现有 `menu/visible-editors.ts`、`menu/editors-api.ts`、`menu/editor-icon.tsx`、`menu/app-labels.ts`、`menu/fork-entry-actions.ts`、`client/behaviors/session-lookup.ts`、`client/i18n/*`。
- 不得违反的约束：`R-1-HS-LIFE-4`（可选服务 `ctx.get` 惰性读取且不写入 `inject`）、`R-2-CM-DEGRADE-2`（降级点登记 + 用例标记）、`R-1-CL-SLOT-1/2/3/5/7`（槽名常量唯一来源、单次注册、注册助手无顶层副作用、disposer 随 effect 回收、注册助手与视图分文件）、`R-1-CM-TYPE-1/2/7`（禁 `any`/`as never`、平台包按导入面）。

### Revalidation Triggers

- 宿主 `ContextMenus` 的 `register`/`resolve`/`observe`/`notify` 语义、超时、失败提示、贡献与动作 id 去重规则或排序规则变化。
- 宿主 `workspace` / `sessionHeader` 目标值形状、触发位置或官方工作区菜单贡献 `order` 变化。
- `contextMenu.icon` keyed 槽的 registry/renderSlot 契约或图标组件入参变化。
- `dsh-plugin-shared` 槽名常量表、窄契约类型或配置页导出面变化。
- `dsh-open-in-editor` 三个开关 / `dsh-git-worktree` 开关的名称、默认值或 `configForms` scope 形状变化。
- `fork-entry-actions.ts` 的 `uiWorkspace.openWorkspace` / `postActivate` / `/lookup` 响应或 `worktreeSessionLookup` 服务契约变化。

## Architecture

### Existing Architecture Analysis

- `dsh-open-in-editor` 客户端在 `client/index.ts` 的 `apply` 内按 `scope` 挂三类 effect：字典、自建菜单槽注册（受 `showMenuItems` 控制）、工作区菜单 DOM 注入（受 `showWorkspaceMenu` 与 `showWorkspaceEditorRows` 双开关控制）。注入器用 `MutationObserver` 观察 `body`，以 shell `workspace` NS 的 `rename`/`delete.workspace` 文案识别工作区菜单、以 `actions.workspace.aria` 反查触发按钮，再把 React 行用 `createRoot` 插进 `[role="presentation"]` viewport；行图标借用 `menu-cell.ts` 的官方 cell 类名，取不到时退回 `rows.module.css`。
- `dsh-git-worktree` 客户端同样在 `apply` 内：常驻 holder（`document.body` 上的 `data-dsh-git-worktree-modal`）管理弹窗与 Toast；legacy 工作区菜单适配器复刻注入判别；会话头 utilities 槽挂 `ForkEntrySessionProbe` 记录当前会话 id，点击官方「更多操作」按钮后以 `session-log-download` 文案识别菜单并插入两行分叉入口。`fork-entry-actions.ts` 已封装两个动作及其提示文案。
- 菜单数据面已相对独立：可见编辑器计算（`visible-editors.ts`）、已装探测与缓存（`editors-api.ts`）、图标渲染（`editor-icon.tsx`）、文案键映射（`app-labels.ts`）、工作区路径解析（`session-path.ts`）与分叉动作（`fork-entry-actions.ts`）均可复用；本次主要替换「贡献怎么挂进菜单」这一层。
- 宿主 `ui-context-menu` 提供 `ctx.contextMenus.register({ id, target, order, observe?, resolve })`，返回注销函数；`ui-workspace` 声明 `workspace` 目标值 `{ workspaceId, path, displayTitle }` 并内置 `workspace.rename`（order 100）/`workspace.delete`（order 300）；`ui-conversation` 声明 `sessionHeader` 目标值 `{ sessionId }` 并在会话头渲染 `contextMenu.button`。动作 `run` 拒绝或 `notify` 由宿主覆盖层提示；图标按 `icon.key` 在 `contextMenu.icon` 槽渲染，组件接收捕获的 `icon`（含 `src`）。

### Architecture Pattern & Boundary Map

采用混合方式（在既有数据/动作模块上新增薄贡献模块，由 `client/index.ts` 做生命周期接线；共享包只做旧契约清理并补充跨包窄契约类型与槽名常量）。

```mermaid
graph TB
  Host[Host contextMenus service] --> WS[Workspace menu host trigger]
  Host --> SH[Session header menu host trigger]
  WS --> OE[open-in-editor workspace contribution]
  WS --> GW[git-worktree workspace contribution]
  SH --> GF[git-worktree fork contribution]
  OE --> OEData[Visible editors and editors API]
  OE --> Icons[contextMenu icon slot]
  GW --> Manager[Manager modal holder]
  GF --> ForkActions[Fork entry actions]
  GF --> Lookup[Session lookup API]
  GW --> Icons
  Shared[Shared slot names and narrow contract] --> OE
  Shared --> GW
  Shared --> GF
  Shared --> Icons
```

**Architecture Integration**：

- 选定模式：插件侧只保留「注册 + 解析 + 动作 + 图标」四件事，菜单渲染、触发、焦点、关闭、排序、超时与覆盖层反馈全部交给宿主；每个目标一个贡献，动作顺序由贡献内数组顺序决定。
- 领域/功能边界：`dsh-open-in-editor` 拥有编辑器行与复制目录动作；`dsh-git-worktree` 拥有工作区管理行与分叉两行动作；共享包只拥有槽名常量、窄契约类型与既有共享设施，不拥有任何菜单业务。
- 保留的既有模式：菜单数据面与动作模块保持不变；开关读取与 `scope.subscribe` 驱动的「先摘除再按新状态挂载」模式延续；`client/index.ts` 作为 `ctx.effect` 汇合点；共享包源码直出零构建。
- 新组件的理由：`context-menu` 窄契约让两个消费包不必升级全部 `@deepseek-ai/dsh-client-*` 类型依赖；贡献文件让注册/解析可脱离真实 DOM 单测；图标组件文件与槽注册助手分文件是 `R-1-CL-SLOT-7` 的形态要求。
- Steering 符合度：保持「菜单条目可见文案来自词典且 zh/en 齐备」「配置页不改」「不跨包依赖插件实现」「失败不弹自造 Toast」等既有约定。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / client | TypeScript ~5.7、React 18、`@deepseek-ai/dsh-client-ui-primitives` ^0.1.7-rc.1 | 贡献注册、动作、图标组件与既有菜单组件 | 不新增 npm 依赖；只用 `import type` 引用不新增的平台包或自持窄契约 |
| 宿主服务 | `ctx.contextMenus`（宿主 DSH >=0.2.2-rc.2）、keyed 槽 `contextMenu.icon` | 菜单条目渲染与反馈 | 可选服务经 `ctx.get` 读取；`dsh.client.inject` 声明 `@deepseek-ai/dsh-client-ui-context-menu` |
| 共享库 | `@heavenzhen999/dsh-plugin-shared`（源码直出） | 槽名常量、窄契约类型、配置页/i18n 基座 | 删除 `menu-cell.ts` 与伪槽；新增类型文件与 `CONTEXT_MENU_ICON_SLOT` |
| 测试 | Vitest 4 + jsdom + `@testing-library/react` | 贡献注册/解析/动作/生命周期/降级断言 | 不再用 DOM 夹具驱动菜单注入 |
| 运行时 | DSH 客户端插件（`dsh.client.inject` 声明模块） | 插件装配与卸载 | 不修改宿主；不保留 rc.2 以下回退 |

## File Structure Plan

### Directory Structure

```
packages/dsh-plugin-shared/src/client/
├── contracts/
│   ├── context-menu.ts          # 新增：宿主上下文菜单窄契约类型（仅类型导出）
│   └── slot-names.ts            # 修改：删 SIDEBAR_WORKSPACES_ROW_MENU_SLOT，加 CONTEXT_MENU_ICON_SLOT
├── behaviors/
│   └── menu-cell.ts             # 删除
└── index.ts                     # 修改：本 spec 内导出面收口（加 CONTEXT_MENU_ICON_SLOT 与类型；删 menu-cell/伪槽；后续 spec 可继续追加）

packages/dsh-open-in-editor/src/client/
├── menu/
│   ├── context-menu-icons.tsx        # 新增：编辑器行/复制目录图标组件（无注册调用）
│   ├── context-menu-register.ts      # 新增：图标槽注册助手（contextMenu.icon）
│   ├── editor-failure.ts             # 新增：打开失败文案映射助手
│   ├── workspace-menu-contribution.ts # 新增：workspace 贡献注册/解析/动作
│   ├── open-in-app-menu.tsx          # 修改：复用 editor-failure
│   └── …（editors-api / visible-editors / editor-icon / register / seat 保留）
├── workspace-menu/              # 删除整目录（dom/mount/row/css）
└── index.ts                     # 修改：去注入接线，接 contextMenus 与图标槽 effect

packages/dsh-git-worktree/src/client/
├── menu/
│   ├── context-menu-icons.tsx        # 新增：工作区管理/分叉图标组件
│   ├── context-menu-register.ts      # 新增：图标槽注册助手
│   ├── workspace-menu-contribution.ts # 新增：workspace 工作区管理贡献
│   ├── fork-entry-contribution.ts    # 新增：sessionHeader 分叉两行贡献
│   ├── fork-entry-actions.ts         # 保留（复用；调用方改为 contextMenus.notify 反馈）
│   ├── fork-entry-menu.ts            # 删除
│   └── fork-entry-menu.module.css    # 删除
├── legacy/
│   ├── workspace-menu-adapter.ts     # 删除
│   ├── workspace-menu-adapter.module.css # 删除
│   └── hero-arming-injection.ts      # 保留（范围外）
├── panels/manager-modal-holder.tsx   # 修改：仅保留 Modal，去掉 holder Toast
├── behaviors/session-lookup.ts       # 修改：fetchLookupPath 支持可选 AbortSignal
└── index.ts                          # 修改：去 legacy/probe 接线，接 contextMenus 与图标槽 effect
```

### Modified Files

- `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts` — 新增宿主上下文菜单窄契约类型与 `workspace` / `sessionHeader` 目标值类型。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 删除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`；新增 `CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon'`；更新文件头注释的条数说明。
- `packages/dsh-plugin-shared/src/client/index.ts` — 删除 `menu-cell` 三项导出与 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`；导出 `CONTEXT_MENU_ICON_SLOT` 与上下文菜单类型。
- `packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts`、`packages/dsh-plugin-shared/tests/client/behaviors/menu-cell.spec.ts` — 删除。
- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-icons.tsx` — 新增编辑器图标（普通/默认变体）与复制目录图标组件。
- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts` — 新增 `registerContextMenuIcons`（经 `ctx.slots.inject(CONTEXT_MENU_ICON_SLOT, …)` 以单循环注册 keyed 图标）。
- `packages/dsh-open-in-editor/src/client/components/menu/editor-failure.ts` — 新增 `openEditorFailureText(cause, t)`；抽出旧行内错误映射。
- `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts` — 新增贡献 id/order、动作构建、`resolve`、开关由调用方控制；导出注册助手与动作类型。
- `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx` — 改用 `editor-failure.ts`（行为不变）。
- `packages/dsh-open-in-editor/src/client/index.ts` — 删除 `workspace-menu/mount` 引用、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` re-export 与滑槽探针；新增 `ctx.get('contextMenus')` 读取、图标槽 effect 与工作区菜单 effect（开关变化重挂/摘除贡献）。
- `packages/dsh-open-in-editor/src/client/components/workspace-menu/*` — 删除整目录（`dom.ts`、`mount.ts`、`workspace-menu-row.tsx`、`rows.module.css`）。
- `packages/dsh-open-in-editor/src/client/i18n/index.ts` — 复用现有文案键（`open.workspaceIn`、`menu.item.copyPath`、`copyPath.failed`、`open.workspaceError` 等）与 zh/en 文案内容，不新增键、不改变既有文案。
- `packages/dsh-open-in-editor/package.json` — `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；版本升至 `0.17.0`。
- `packages/dsh-open-in-editor/src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/open-in-editor.md` — 版本 lockstep 与迁移后文档收口。
- `packages/dsh-open-in-editor/tests/client/components/workspace-menu/*` — 删除旧 DOM 夹具测试；新增贡献/解析/图标/降级用例，并更新 `tests/client/client-index.spec.ts`。
- `packages/dsh-git-worktree/src/client/components/menu/context-menu-icons.tsx` — 新增文件夹与分叉图标组件。
- `packages/dsh-git-worktree/src/client/components/menu/context-menu-register.ts` — 新增 `registerContextMenuIcons`（单循环注册 keyed 图标）。
- `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts` — 新增工作区管理贡献（id、order 500、resolve、run 调 `onManage`）。
- `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts` — 新增会话头分叉贡献（id、order 600、异步 lookup resolve、动作接到 `fork-entry-actions`、反馈走 `contextMenus.notify`）。
- `packages/dsh-git-worktree/src/client/components/menu/fork-entry-menu.ts`、`fork-entry-menu.module.css`、`packages/dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.ts`、`workspace-menu-adapter.module.css` — 删除。
- `packages/dsh-git-worktree/src/client/components/panels/manager-modal-holder.tsx` — 去掉 Toast 状态与渲染，只保留常驻 Modal holder；`index.ts` 去掉 `showToast` 通道与探针/legacy 接线，改为 contextMenus 贡献与图标槽 effect。
- `packages/dsh-git-worktree/src/client/behaviors/session-lookup.ts` — `fetchLookupPath(sessionId, signal?)` 透传取消信号；服务面 `pathOf` 不变。
- `packages/dsh-git-worktree/src/client/index.ts` — 去掉 `ForkEntrySessionProbe` 与 utilities 槽探针、旧注入变量；新增 `ctx.get('contextMenus')`、图标槽 effect、工作区/分叉贡献的开关 effect；保留 `openManagerFor` 打开弹窗但不再手动派发 Escape。
- `packages/dsh-git-worktree/package.json` — `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；版本升至 `0.17.0`。
- `packages/dsh-git-worktree/src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/git-worktree.md` — 版本 lockstep 与文档收口。
- `packages/dsh-git-worktree/tests/client/{legacy-menu.spec.tsx,legacy-menu-fakes.ts,menu/fork-entry-menu.spec.tsx}` — 删除；新增贡献/降级用例并更新 `client-index.spec.ts`、`panels/manager-modal.spec.tsx`。
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`tests/version.spec.ts`、`package.json`、`README.md`、`docs/limits/plugin-shared.md` — 删旧常量/旧导出行、加 `CONTEXT_MENU_ICON_SLOT` 行与方法表更新、版本升至 `0.17.0`；共享包 `src/version.ts` 是版本工厂、无版本字面量，不修改。
- `docs/standards/2-common-能力降级.md` — 仅增删/校正本 spec 的 `open-in-editor-context-menus` 与 `git-worktree-context-menus` 两条登记数据行，不改条款正文，属登记数据维护而非规则面条款改动；与其它 spec 顺序合并，收口方复核行号并运行 `node scripts/check-repo.mjs degrade`。
- `README.md` — 包清单表中 `dsh-open-in-editor` 描述由「工作区行注入行」改为注册式菜单表述（如仍含旧口径则同步）。

## System Flows

### 贡献注册与开关生命周期

```mermaid
graph TB
  Apply[plugin client apply] --> ReadService[read contextMenus via ctx.get]
  ReadService -->|missing| NoMenu[skip contribution no crash]
  ReadService -->|present| Icons[registerContextMenuIcons in ctx.effect]
  ReadService -->|present| Switch[scope subscribe]
  Switch -->|enabled| Register[contextMenus.register returns dispose]
  Switch -->|disabled| Dispose[call dispose idempotently]
  Register --> Unload[ctx.effect cleanup]
  Unload --> Dispose
```

关键决策：开关变化采用「先 dispose 旧贡献、再按新状态注册」；贡献 id 在每个目标内固定且唯一，重复切换不产生重复 id 抛错；图标槽注册与开关无关，随插件 `ctx.effect` 生命周期。若 `contextMenus` 缺失，不注册任何贡献、不执行 DOM 注入，设置卡与其它 effect 照常完成。

### 工作区编辑器行解析与动作执行

```mermaid
sequenceDiagram
  participant Host as Host context menu
  participant Menu as Workspace contribution
  participant API as Editors API and locale
  participant Action as Action handler
  Host->>Menu: resolve workspace target with signal
  Menu->>API: listInstalledEditors with signal
  API-->>Menu: installed editors
  Menu->>Menu: visibleEditorIds and default editor
  Menu-->>Host: editor actions and copy path action
  Host->>Action: run selected editor action
  Action->>Action: openEditor then remember on success
  Action-->>Host: notify localized failure on error
  Host->>Action: run copy path action
  Action-->>Host: writeClipboard or reject with failureLabel
```

关键决策：编辑器列表探测复用现有缓存与 fail-open（失败/空表仍返回「复制目录」行）；`signal.throwIfAborted()` 阻止过期解析结果；编辑器打开失败不抛出未处理异常，而经 `contextMenus.notify` 呈现既有错误码映射文案；复制失败抛错并使用 `failureLabel` 文案。默认编辑器经普通/默认两套图标 key 表达，不改变产品文案。

### 会话头分叉入口解析

```mermaid
sequenceDiagram
  participant Host as Host session header menu
  participant Menu as Fork contribution
  participant Lookup as Worktree lookup API
  participant Fork as Fork entry actions
  Host->>Menu: resolve sessionHeader target with signal
  Menu->>Lookup: fetchLookupPath sessionId signal
  Lookup-->>Menu: worktree path or null
  alt path exists
    Menu-->>Host: fork new session action and fork session action
  else no worktree
    Menu-->>Host: empty action list
  end
  Host->>Fork: run fork new session or fork session
  Fork-->>Host: notify success or localized failure
```

关键决策：`resolve` 每次菜单打开都按捕获的 `sessionId` 重新查询归属，未归属或请求失败返回空动作列表；会话 id 直接取目标值，不再需要会话头 utilities 槽探针写入模块级变量；分叉提示经 `contextMenus.notify` 而非常驻 holder 自渲染 Toast。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 工作区菜单提供可见编辑器行与末尾复制目录行 | open-in-editor workspace contribution | `resolve(target, signal)` 动作数组 | 工作区编辑器行解析 |
| 1.2 | 默认编辑器计算与可辨认默认态 | open-in-editor workspace contribution + context menu icons | `resolveVisibleEditors` + 默认图标 key | 工作区编辑器行解析 |
| 1.3 | 选择编辑器行执行打开并记忆成功编辑器 | open-in-editor workspace contribution | action `run` + `writeRememberedApp` | 工作区编辑器行解析 |
| 1.4 | 打开失败经宿主反馈呈现、不抛未捕获异常 | open-in-editor workspace contribution + editor failure | `contextMenus.notify` | 工作区编辑器行解析 |
| 1.5 | 选择复制目录写入剪贴板 | open-in-editor workspace contribution | action `run` + `writeClipboard` | 工作区编辑器行解析 |
| 1.6 | 复制失败经宿主反馈呈现 | open-in-editor workspace contribution | `failureLabel` | 工作区编辑器行解析 |
| 1.7 | 探测失败/无编辑器仍保留复制目录行 | open-in-editor workspace contribution | `listInstalledEditors` fail-open | 工作区编辑器行解析 |
| 1.8 | 每条编辑器行带对应图标且不因取不到图标失效 | context menu icons + EditorIcon | keyed icon slot 注册 | 工作区编辑器行解析 |
| 2.1 | 任一开关关闭时不提供编辑器行与复制目录行 | open-in-editor index + register | `readWorkspaceMenuConfig` | 开关生命周期 |
| 2.2 | 开关重开后新菜单按新状态提供 | open-in-editor index | `scope.subscribe` 重挂 | 开关生命周期 |
| 2.3 | 缺上下文菜单服务时 fail-open 且不注入 DOM | open-in-editor index + shared contract | `ctx.get('contextMenus')` | 开关生命周期 |
| 2.4 | 卸载/关闭时摘除贡献且无残留 | open-in-editor index | disposer + `ctx.effect` | 开关生命周期 |
| 3.1 | 工作区菜单提供 Worktree 管理行与图标 | git-worktree workspace contribution | `resolve` | 开关生命周期 |
| 3.2 | 选择该行打开对应工作区管理弹窗 | git-worktree workspace contribution + client index | action `run` -> `openManagerFor` | 开关生命周期 |
| 3.3 | 开关关闭不提供该行 | git-worktree index | `readWorktreeSwitches` | 开关生命周期 |
| 3.4 | 开关重开后新菜单按新状态提供 | git-worktree index | `scope.subscribe` 重挂 | 开关生命周期 |
| 3.5 | 缺上下文菜单服务时 fail-open 且不注入 DOM | git-worktree index + shared contract | `ctx.get('contextMenus')` | 开关生命周期 |
| 3.6 | 卸载/关闭时摘除贡献且无残留 | git-worktree index | disposer + `ctx.effect` | 开关生命周期 |
| 4.1 | 归属会话的会话头菜单提供两行分叉入口（有序、带图标、词典文案） | git-worktree fork contribution | 异步 `resolve` 两动作 | 会话头分叉入口解析 |
| 4.2 | 无 worktree 归属不提供两行 | git-worktree fork contribution | `fetchLookupPath` 返回 null 时 `[]` | 会话头分叉入口解析 |
| 4.3 | 分叉新会话执行既有绑定流程并通知成功/失败 | fork-entry-actions + fork contribution | `forkNewSession` + `notify` | 会话头分叉入口解析 |
| 4.4 | 分叉会话 fork 子会话并通知失败 | fork-entry-actions + fork contribution | `forkSession` + `notify` | 会话头分叉入口解析 |
| 4.5 | 开关关闭不提供两行 | git-worktree index | `showForkEntries` 门控 | 开关生命周期 |
| 4.6 | 开关重开后新菜单按新状态提供 | git-worktree index | `scope.subscribe` 重挂 | 开关生命周期 |
| 4.7 | 卸载/关闭时摘除贡献且无残留 | git-worktree index | disposer + `ctx.effect` | 开关生命周期 |
| 5.1 | 工作区多贡献并存且各自内部顺序保持 | 两个 workspace contribution | `order` 400/500 + 动作数组顺序 | 工作区编辑器行解析 / 开关生命周期 |
| 5.2 | 关闭/注销/卸载取消未完成准备 | 两个贡献 | `AbortSignal` + `signal.throwIfAborted()` | 开关生命周期 |
| 5.3 | 异步准备只呈现最新一次结果 | 两个贡献 + host registry | 每次 resolve 独立 signal | 工作区编辑器行解析 / 会话头分叉入口解析 |
| 5.4 | 摘除后的旧条目不可再执行 | host registry + 插件 disposer | `register` 返回注销函数 | 开关生命周期 |
| 5.5 | 重复注销/卸载幂等不抛错 | host registry + 插件 effect cleanup | `dispose?.()` + `ctx.effect` | 开关生命周期 |
| 6.1 | 共享包不再导出 menu-cell 与伪槽常量 | plugin-shared contracts/export | 导出面变更 | — |
| 6.2 | 消费包不再含 DOM 注入/观察者/反查/类名借用 | 两包删除清单 + index | 文件删除与接线变更 | 开关生命周期 |
| 6.3 | 全仓无已删除导出残留引用 | 三包源码/测试/文档 | 全仓检索与门禁 | — |
| 6.4 | 宿主改文案/布局/类名不影响贡献 | 两包 contributions | 仅依赖 target 与上下文菜单契约 | 开关生命周期 |
| 6.5 | 测试改为验证注册/解析与动作行为 | 新增贡献测试 + 修改既有测试 | fake contextMenus / slots | 测试策略 |
| 7.1 | 保留会话头自建「打开方式」按钮及外观行为 | open-in-editor open-in-app-menu 组件与 seat | 既有 utilities 槽注册 | — |
| 7.2 | 会话头菜单开关隐藏/显示且与工作区菜单独立 | open-in-editor index + register | `readShowMenuItems` 门控 | 开关生命周期 |
| 7.3 | 配置开关名称/默认值/语义与跨插件打开菜单一致保持 | 三包设置卡/共享菜单服务 | 既有契约不变 | — |
| 7.4 | 三包 limits 相关条目改写为迁移后事实 | 三份 docs/limits | 文档更新 | — |
| 8.1 | 三包 README 与 limits 反映迁移后接入方式 | 三包 README + 三份 limits + 根 README | 文档更新 | — |
| 8.2 | 三包版本 lockstep 0.17.0 并更新全部版本点位 | DocsAndVersion | 两插件包各五处点位；共享包四处点位（`src/version.ts` 为版本工厂、不改） | — |
| 8.3 | 三包类型检查、测试与相关门禁通过 | 三包测试与门禁 | `tsc --noEmit`、`vitest run`、check-repo 相关段 | 测试策略 |
| 8.4 | 真实宿主中确认条目、顺序、图标、开关与操作正常 | 实机验证步骤 | 手动核对清单 | 测试策略 |
| 8.5 | 不改宿主、不保留旧 DOM 回退路径 | 两包引用面与删除清单 | 全仓检索与评审 | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| SharedContextMenuContract | 共享契约 | 向两个消费包提供宿主上下文菜单与目标值的窄结构类型 | 2.3, 3.5, 6.4 | `ContextMenusLike` 形状（P0） | 类型导出 |
| SharedSlotNames | 共享契约 | 槽名常量唯一来源，登记 `contextMenu.icon` | 6.1, 6.4 | 宿主 keyed 槽名（P0） | Service/槽名常量 |
| OpenEditorIcons | open-in-editor 展示 | 编辑器普通/默认图标与复制图标组件 | 1.2, 1.8 | `EditorIcon`、宿主图标（P0） | 图标组件 |
| OpenEditorIconRegister | open-in-editor 注册 | 在 `contextMenu.icon` 槽注册全部编辑器与复制图标 key | 1.8, 6.4 | `slots.inject`（P0） | 槽注册 |
| OpenEditorWorkspaceContribution | open-in-editor 领域 | 生成并注册 workspace 菜单动作，执行打开/复制 | 1.1–1.8, 2.1, 2.2, 2.4, 5.1–5.5 | `ContextMenusLike`（P0）、editors API（P1）、locale（P1） | 动作/解析 |
| GitWorktreeIcons | git-worktree 展示 | 工作区管理与分叉图标组件 | 3.1, 4.1 | 宿主图标（P0） | 图标组件 |
| GitWorktreeIconRegister | git-worktree 注册 | 在 `contextMenu.icon` 槽注册两个图标 key | 3.1, 4.1, 6.4 | `slots.inject`（P0） | 槽注册 |
| GitWorktreeWorkspaceContribution | git-worktree 领域 | 注册工作区管理行并打开管理弹窗 | 3.1–3.6, 5.1, 5.4, 5.5 | `ContextMenusLike`（P0）、`openManagerFor`（P0） | 动作/解析 |
| GitWorktreeForkContribution | git-worktree 领域 | 异步解析会话归属并注册分叉两行动作 | 4.1–4.7, 5.1–5.5 | `ContextMenusLike`（P0）、lookup API（P0）、fork actions（P0） | 动作/解析/通知 |
| PluginWiring | 两包组合根 | 可选服务读取、开关订阅、effect 生命周期、槽注册接线 | 2.1–2.4, 3.3–3.6, 4.5–4.7, 7.1, 7.2 | `ctx.get`（P0）、`scope`（P0） | 装配 |
| DegradeRegistry | 仓库门禁登记 | 登记两条可选服务读取口并由测试标记覆盖 | 2.3, 3.5, 8.3 | `docs/standards/2-common-能力降级.md`（P0） | 登记表 |
| DocsAndVersion | 仓库文档 | limits/README 改写与三包版本 lockstep | 7.4, 8.1, 8.2 | 三包版本点位（P0） | 文档/版本 |

### 共享契约与槽名

#### SharedContextMenuContract

| 字段 | 细节 |
| --- | --- |
| Intent | 为两个消费包提供与宿主 `ctx.contextMenus` 结构兼容的最小窄类型，避免升级整组客户端平台包依赖 |
| Requirements | 2.3, 3.5, 6.4 |

**Responsibilities & Constraints**

- 只声明本特性用到的成员：`register(contribution)` 返回注销函数，`notify(text, success?)` 发起共享反馈。
- 目标值形状：`workspace` 为 `{ workspaceId: string; path: string; displayTitle: string }`，`sessionHeader` 为 `{ sessionId: string }`；与宿主 `ContextMenuTargetMap` 的字段逐项一致。
- 贡献类型包含 `id`、`target`、`order`、可选 `observe(target)` 与 `resolve(target, signal)`；动作类型包含 `id`、`label`、可选 `icon`/`disabled`/`separatorBefore`/`failureLabel`/`run`。
- 不包含 `any`、`as never`；不新增运行时值导出，唯一新增值导出为槽名常量。

**Implementation Notes**

- 集成：两个消费包从 `@heavenzhen999/dsh-plugin-shared/client` 以 `import type` 引入；`ctx.get('contextMenus')` 的返回值经结构化判空窄化为 `ContextMenusLike | undefined`。
- 校验：共享包测试断言槽名常量取值；类型检查确保调用方按目标值形状传参与解析。
- 风险：宿主 `ctx.contextMenus` 契约变化时需按 Revalidation Triggers 复评；窄契约不覆盖的字段不得在消费包临时自造。

#### SharedSlotNames 与 `CONTEXT_MENU_ICON_SLOT`

| 字段 | 细节 |
| --- | --- |
| Intent | 删除伪槽常量并为宿主上下文菜单图标槽提供唯一常量来源 |
| Requirements | 6.1, 6.4 |

**Responsibilities & Constraints**

- `slot-names.ts` 删除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`；新增 `CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon' as const` 并导出。
- 两个消费包注册图标槽时只引用 `CONTEXT_MENU_ICON_SLOT`，不写字面量；图标槽注册助手放 `.ts` 文件（`context-menu-register.ts`），组件放 `.tsx`，避免 `R-1-CL-SLOT-7` 违规。
- 注册形态为单次 `ctx.slots.inject(CONTEXT_MENU_ICON_SLOT, function* () { for (...) yield ctx.slots.register({ name: CONTEXT_MENU_ICON_SLOT, key }, Icon) })`；由 `apply` 的 `ctx.effect` 持有并返回 disposer。
- 图标 key 命名：open-in-editor 为 `dsh-open-in-editor.editor.<id>`、`dsh-open-in-editor.editor.default.<id>`、`dsh-open-in-editor.copy-path`；git-worktree 为 `dsh-git-worktree.workspace-manage`、`dsh-git-worktree.fork`。

**Implementation Notes**

- 集成：本 spec 内共享包 client 入口导出由 2.3 收口（新增常量与窄契约类型），后续 spec 可继续追加导出；旧 `menu-cell` 三项导出与伪槽导出由 5.1 移除；`package.json` exports 不变。
- 校验：`slot-names.spec.ts` 钉住新常量并确认旧常量不再存在；`menu-cell.spec.ts` 删除；共享 README 导出使用方清单删除旧行、增加新常量行。
- 风险：若宿主 `contextMenu.icon` 槽名变化，只改共享常量一处。

### open-in-editor 客户端

#### OpenEditorWorkspaceContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 注册 `workspace` 目标贡献，动态解析编辑器行与复制目录行并执行动作 |
| Requirements | 1.1–1.8, 2.1, 2.2, 2.4, 5.1–5.5 |

**Responsibilities & Constraints**

- 贡献常量：`id: 'dsh-open-in-editor.workspace'`、`target: 'workspace'`、`order: 400`（位于宿主 rename 100 / delete 300 之后）；目标值只读取 `path` 用于打开与复制。
- `resolve(target, signal)`：
  - 调用 `listInstalledEditors(signal)`，等待后 `signal.throwIfAborted()`；探测失败或空表不抛错，仅产出复制目录行。
  - 读取 `readRememberedApp()`，用 `resolveVisibleEditors(installed, remembered)` 得到 `visible` 与 `current`；按 `visible` 顺序生成编辑器动作，末尾追加复制目录动作。
  - 编辑器动作 `id: 'editor:<editorId>'`，文案为 `fmt(t('open.workspaceIn'), { name })`，图标 key 按 `id === current` 选用普通或默认变体；`run` 调用 `openEditor(editorId, target.path)`，成功后 `writeRememberedApp(editorId)`；失败时捕获错误、用 `openEditorFailureText(cause, t)` 经 `contextMenus.notify` 呈现并正常结束（不产生未处理拒绝）；同一编辑器打开请求在飞期间忽略重复执行。
  - 复制目录动作 `id: 'copy-path'`，文案 `t('menu.item.copyPath')`，图标 key `dsh-open-in-editor.copy-path`，`failureLabel: t('copyPath.failed')`；`run` 调用 `writeClipboard(target.path)`，返回 `false` 或抛错时以拒绝触发宿主失败提示。
  - 动作字段不含默认态专用字段；默认态只通过图标 key 变体表达，不改文案。
- `observe`: 返回包含 locale 可观察源（`getSnapshot`/`subscribe` 适配）的数组，语言切换时宿主重新解析同目标；开关变化由 `apply` 摘除/重挂贡献处理。
- 开关接线：`apply` 内 effect 读取 `readWorkspaceMenuConfig(scope)`；`enabled && editorRows` 且 `contextMenus` 可用时注册贡献，否则不注册；`scope.subscribe` 变化时先调用旧注销函数再按新值注册；effect 清理停止订阅并注销贡献（幂等）。

**Dependencies**

- 入向：`ContextMenusLike`（P0）— 注册贡献与失败通知。
- 入向：`menu/editors-api.ts`、`menu/visible-editors.ts`、`menu/editor-icon.tsx`、`menu/app-labels.ts`（P1）— 编辑器数据与文案。
- 入向：`ctx.locale`（P1）— 文案与观察源；`configForms` scope（P0）— 开关读取。
- 出向：`contextMenu.icon` 槽（P1）— 图标渲染 key。
- 外部：宿主 `ctx.contextMenus`（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```typescript
type WorkspaceMenuTarget = { readonly workspaceId: string; readonly path: string; readonly displayTitle: string }

interface WorkspaceMenuContributionDeps {
  readonly contextMenus: ContextMenusLike
  readonly t: (key: string, params?: Record<string, string | number | undefined>) => string
  readonly localeSource?: ObservableSnapshotLike<unknown>
}

function registerWorkspaceMenuContribution(deps: WorkspaceMenuContributionDeps): () => void
```

- 前置条件：调用方已完成开关判断；`contextMenus` 为已判空的可选服务。
- 后置条件：返回的注销函数幂等；注销后该贡献不再出现在此后打开的菜单中。
- 不变量：动作 id 在贡献内唯一、顺序稳定；失败路径不抛出未捕获异常；`resolve` 的 `signal` 取消后不产出动作。宿主在选择动作前会中止本次准备的 `signal`，因此动作 `run` 只受贡献注销（`disposed`）约束，不得再用该 `signal` 拦截执行。

**Implementation Notes**

- 集成：`client/index.ts` 的组合根 effect 负责开关订阅与注册；`menu/context-menu-register.ts` 负责图标槽。
- 校验：单元测试以 fake contextMenus 捕获贡献并调用 `resolve`，断言动作 id/顺序/图标 key/`run`/通知/取消。
- 风险：`listInstalledEditors` 的模块级缓存保持既有行为；`notify` 与 `failureLabel` 的文案源保持 zh/en 齐备。

#### OpenEditorIcons 与 OpenEditorIconRegister

| 字段 | 细节 |
| --- | --- |
| Intent | 为编辑器行提供普通/默认图标变体与复制图标，并注册到宿主图标槽 |
| Requirements | 1.2, 1.8, 6.4 |

- 组件：`EditorMenuIcon({ id, variant })` 渲染 `EditorIcon`（图像优先，失败回落线稿），默认变体在同一图标位附现有宿主对勾图标（`IconCheckOutlineRegular`）作为可辨认默认态；`CopyPathMenuIcon` 渲染 `IconCopyOutlineRegular`；组件文件不包含槽注册调用。
- 注册助手：`registerContextMenuIcons(slots: ContextMenuSlotsLike): () => void` 在 `.ts` 文件中以一次 `slots.inject(CONTEXT_MENU_ICON_SLOT, function* () { for (...) yield slots.register(...) })` 注册 `EDITOR_ORDER` 全部编辑器普通/默认 key 与复制 key；由 `apply` 的 `ctx.effect` 持有并返回。
- 图标资源复用现有 `EditorIcon` 与宿主 primitives 图标，不新增图标资源文件；不使用 `any`，keyed 槽适配用命名窄接口完成。

#### PluginWiring（open-in-editor）

- `client/index.ts`：删除 `installWorkspaceMenuInjection` 导入与 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` re-export，删除 `nativeSlotPresent` / `subscribeNativeSlot`；在 `scope` 判空早退之后读取 `ctx.get('contextMenus')`（窄化并判空），新增图标槽 effect 与工作区菜单 effect；保留自建菜单槽 effect（`showMenuItems`）与设置卡注册不变；Cordis 客户端 `export const inject` 数组不含 `contextMenus`（可选服务，`R-1-HS-LIFE-4`），与 `package.json` 的 `dsh.client.inject` 模块依赖声明是两回事。
- `package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；不新增依赖版本条目。`dsh-open-in-editor` 原 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 外部 re-export 删除后全仓无消费者。

### git-worktree 客户端

#### GitWorktreeWorkspaceContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 注册 `workspace` 目标贡献，提供「Worktree 管理」行并打开对应工作区管理弹窗 |
| Requirements | 3.1–3.6, 5.1, 5.4, 5.5 |

- 贡献常量：`id: 'dsh-git-worktree.workspace-manage'`、`target: 'workspace'`、`order: 500`；`resolve` 返回单动作 `id: 'manage'`，`label: t('menuWorktreeManage')`，`icon: { key: 'dsh-git-worktree.workspace-manage' }`，`run` 以 `{ workspaceId: target.workspaceId, path: target.path, title: target.displayTitle }` 调用组合根的 `onManage`（打开管理弹窗）。
- 开关接线：`apply` 内 effect 按 `readWorktreeSwitches(scope).showWorkspaceMenuRow` 决定注册或摘除；`scope.subscribe` 变化时先注销再重挂；卸载清理幂等。`observe` 可按需带 locale 源；无 worktree 相关状态依赖。
- 不再手动派发 `Escape` 关闭宿主菜单：宿主选择动作时负责关闭菜单；只置 `openFor` 打开弹窗。

#### GitWorktreeForkContribution

| 字段 | 细节 |
| --- | --- |
| Intent | 注册 `sessionHeader` 目标贡献，异步查询当前会话 worktree 归属并提供两行分叉动作 |
| Requirements | 4.1–4.7, 5.1–5.5 |

- 贡献常量：`id: 'dsh-git-worktree.fork-entry'`、`target: 'sessionHeader'`、`order: 600`。
- `resolve(target, signal)`：
  - `const path = await fetchLookupPath(target.sessionId, signal)`；等待后 `signal.throwIfAborted()`；`path === null`（未归属、请求失败或取消）返回 `[]`。
  - 由路径末段取候选名（与旧注入逻辑一致），构造动作：`id: 'fork-new'`（文案 `t('menuForkNew')`，图标 `dsh-git-worktree.fork`，`run` 调 actions.forkNewSession(sessionId, { name, path })）在前；`id: 'fork-current'`（文案 `t('menuForkCurrent')`，同图标，`run` 调 actions.forkSession(sessionId)）在后。
  - 反馈：为该贡献构造 `createForkEntryActions`，`t` 用包字典绑定，`showError`/`showNotice` 分别接到 `contextMenus.notify(message)` / `contextMenus.notify(message, true)`；既有错误文案与成功提示键不变，不再经 holder 自渲染 Toast。`failureLabel` 设为 `t('errorForkFailed')` 作为异常兜底。
- 开关接线：`apply` 内 effect 按 `showForkEntries` 注册/摘除；变化时先注销再重挂；卸载清理幂等。
- 不再需要 `ForkEntrySessionProbe` 与 `conversation.session.header.utilities` 槽注册；会话 id 直接取目标值 `target.sessionId`。

#### GitWorktreeIcons 与 GitWorktreeIconRegister

- `context-menu-icons.tsx`：`WorkspaceManageMenuIcon` 渲染 `IconFolderOpenRegular`；`ForkEntryMenuIcon` 渲染 `IconBranchOutlineRegular`。
- `context-menu-register.ts`：`registerContextMenuIcons(slots)` 以单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, function* () { for (...) yield slots.register(...) })` 注册 `dsh-git-worktree.workspace-manage` 与 `dsh-git-worktree.fork` 两个 key；由 `apply` 的 `ctx.effect` 持有并返回 disposer。

#### PluginWiring（git-worktree）

- `client/index.ts`：删除 `installWorktreeWorkspaceMenu`、`mountForkEntryMenu`、`officialT`、`ForkEntrySessionProbe`、`currentHeaderSessionId` 与相应 effect 分支；读取 `ctx.get('contextMenus')`（窄化判空）并传 nullable 服务；新增图标槽 effect、工作区贡献 effect、分叉贡献 effect；保留 badge effect、hero 武装 effect、设置卡、服务出口与字典注册；`openManagerFor` 去掉 Escape 派发。
- `panels/manager-modal-holder.tsx`：删除 `toast`/`onToastDone` props 与 `Toast` 渲染；`index.ts` 删除 `showToast` 通道与 toast 状态，`render` 只随 `openFor` 变化。
- `behaviors/session-lookup.ts`：`fetchLookupPath(sessionId: string, signal?: AbortSignal)` 将 `signal` 传给 `fetch`；取消/异常仍返回 `null`，不 reject；`createWorktreeSessionLookup().pathOf(sessionId)` 语义不变。
- `package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；不新增依赖版本条目。

### 仓库门禁与文档

#### DegradeRegistry

- `docs/standards/2-common-能力降级.md` 仅增删/校正本 spec 的登记数据行，不改条款正文，属登记数据维护而非规则面条款改动；与其它 spec 顺序合并，最后由收口方复核行号并运行 `node scripts/check-repo.mjs degrade`。
- 在「降级点登记」表追加/校正本 spec 两条数据行：`open-in-editor-context-menus` 指向 `packages/dsh-open-in-editor/src/client/index.ts`（`ctx.get('contextMenus')` 读取口）与带 `// degrade: open-in-editor-context-menus` 的贡献降级用例；`git-worktree-context-menus` 指向 `packages/dsh-git-worktree/src/client/index.ts` 与带 `// degrade: git-worktree-context-menus` 的降级用例。
- 降级用例构造不含 `contextMenus` 服务的客户端上下文，断言 `apply` 不抛错、不注册菜单贡献、不注入 DOM，设置卡与其它既有注册照常执行。

#### DocsAndVersion

- `docs/limits/open-in-editor.md`：删除工作区行菜单 DOM 根/文案判别/触发按钮/指针延迟关闭/workspace 快照字段/注入行样式与 `menu-cell` 借用等条目；重写开头非公开契约概述与工作区菜单行接入描述；把「与 dsh-git-worktree 同址注入」「视觉同源」等共存段落改写为两包分别经 `contextMenus` 注册且互不干扰；保留会话头自建菜单、图标路由、探测缓存等未被迁移改变的条目。
- `docs/limits/git-worktree.md`：删除工作区菜单 DOM 形状、会话头官方菜单 DOM 结构、`menu-cell` 借用等条目；重写常驻 holder 条目（只持 Modal，提示改由宿主 `contextMenus.notify`）、兼容适配层条目（旧目录已删除，hero 注入仍保留）与 `activate` 端点触发说明（仅由本包 `contextMenus` 动作触发）；保留 hero 注入、host 路由、worktree 数据面等条目。
- `docs/limits/plugin-shared.md`：删除 `menu-cell` 与注入行样式借用相关条目；槽名常量条目从 9 条官方槽更新为含 `contextMenu.icon` 的清单并移除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`；更新消费说明与共存结论中关于 3 处注入行的描述。
- `packages/dsh-plugin-shared/README.md`：「导出使用方清单」删除 `borrowCellClasses` / `classToken` / `OfficialCellClasses` / `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 行，增加 `CONTEXT_MENU_ICON_SLOT` 行（消费包为 `dsh-open-in-editor`、`dsh-git-worktree` 及共享测试）；删除「宿主菜单注入行官方 cell 规格桥接」段落。
- `packages/dsh-open-in-editor/README.md`、`packages/dsh-git-worktree/README.md`、根 `README.md`：把「注入行 / legacy 注入 / 借用类名 / 行内错误保持菜单打开」等旧表述改写为 `ctx.contextMenus` 注册式接入、失败经宿主提示、开关与条目行为不变；版本 blockquote 更新为 `v0.17.0`。
- 版本 lockstep：三包版本均由 `0.16.0` 升至 `0.17.0`（阶段 11 统一目标 `0.17.0`）。`dsh-open-in-editor` 与 `dsh-git-worktree` 各更新五处点位：`package.json`、`src/version.ts` 版本常量、`tests/version.spec.ts`、包 `README.md` 版本 blockquote、`docs/limits/*.md` 版本 blockquote；`dsh-plugin-shared` 更新四处点位：`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`，其 `src/version.ts` 是版本工厂、无版本字面量、不改。同一 PR/分支交付三包联合改动。

## Data Models

本特性不新增持久化数据或配置字段。沿用既有本地存储键 `dsh.open-in-editor.openInApp.lastApp`（默认编辑器记忆）与既有 `configForms` 开关数据；仅改变菜单贡献的注册与解析方式。动作临时数据只在单次菜单解析期间通过宿主捕获目标传递。

## Error Handling

### Error Strategy

- 可选服务缺失：`ctx.get('contextMenus')` 返回非对象或缺少 `register` 函数时按 `undefined` 处理，跳过贡献注册；不抛错、不写 DOM、不阻塞其它 effect。
- 解析失败：编辑器探测返回失败/空表时仅保留复制目录行；worktree lookup 失败/未归属/取消时返回空动作列表；只有非预期异常才交给宿主覆盖层提示。
- 动作失败：编辑器打开失败经 `contextMenus.notify` 呈现映射后的本地化错误文案；复制目录失败通过拒绝 + `failureLabel` 呈现；分叉动作沿用 `fork-entry-actions` 的既有错误文案经 `contextMenus.notify` 呈现；所有失败均不产生未处理 Promise 拒绝。
- 生命周期竞争：每次 `resolve` 使用宿主提供的 `AbortSignal`，等待后调用 `signal.throwIfAborted()`；`listInstalledEditors` 与 `fetchLookupPath` 透传取消；开关切换先注销旧贡献再注册新贡献，注销函数重复调用无副作用。动作 `run` 以贡献注销守卫防止摘除后执行，不以 `resolve` 信号阻断（宿主选择动作时会先 `abort` 该信号）。

### Error Categories and Responses

- **用户操作失败**（编辑器不可启动、剪贴板不可写、激活/分叉失败）：经宿主覆盖层提示或 `notify` 呈现本地化文案，不崩溃、不关闭其它界面。
- **外部 API 失败**（editors 探测、lookup 请求非 2xx/网络错误）：按 fail-open 返回空结果，菜单仍可用（无编辑器时仅复制行；无归属时无分叉行）。
- **宿主契约缺失**（`contextMenus` 服务不存在）：跳过菜单贡献，配置卡、自建打开菜单、命令与管理弹窗的其它入口可用。
- **重复注册/卸载**：通过固定 id 与先注销后注册避免宿主重复 id 抛错；卸载清理幂等。

### Monitoring

沿用既有客户端错误通道约定：不写 `console.error`，不弹出插件自造 Toast；失败文案由宿主覆盖层或 `contextMenus.notify` 呈现；测试断言不产生未处理拒绝。

## Testing Strategy

### 单元测试

- 共享契约：`slot-names.spec.ts` 钉住 `CONTEXT_MENU_ICON_SLOT` 值并断言 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 不再导出；共享包 `tests/version.spec.ts` 版本更新。
- open-in-editor 贡献：用 fake `contextMenus` 捕获注册，断言贡献 id/target/order、可见编辑器行顺序与文案、默认图标 key、复制目录行、`run` 打开编辑器并写记忆、失败时 `notify` 收到映射文案、剪贴板失败抛错、探测失败仅剩复制行、locale 观察重解析、`signal` 取消不产出。
- open-in-editor 开关/生命周期：开关关闭不注册、重开按新状态注册、连续切换无重复 id 抛错、effect 清理幂等、无 `contextMenus` 服务 apply 不抛且设置卡照常。
- git-worktree 工作区贡献：断言注册 id/target/order、动作文案与图标 key、`run` 触发 `onManage` 传入正确路径、开关切换与清理。
- git-worktree 分叉贡献：lookup 命中返回两行且顺序为分叉新会话→分叉会话、未命中/失败/取消返回空、动作调用 `forkNewSession`/`forkSession`、成功与失败经 `notify`、开关切换与清理。
- 图标槽注册：两个包各自仅调用一次 `slots.inject(CONTEXT_MENU_ICON_SLOT, …)`，注册 key 集合符合约定，disposer 回收。

### 集成测试

- `dsh-open-in-editor` client `apply`：fake `contextMenus` 存在时注册贡献与图标槽；缺失时仅跳过菜单贡献，自建打开菜单槽、设置卡与服务出口仍注册。
- `dsh-git-worktree` client `apply`：fake `contextMenus` 存在时注册工作区与管理/分叉贡献；缺失时不注册菜单贡献但徽章、设置卡、服务出口、hero 武装照常；管理弹窗仍可由动作打开。
- 分叉动作集成：复用 `fork-entry-actions.spec.ts`，验证菜单贡献传入的 notify 适配器收到既有错误/成功文案，不再需要 holder Toast。
- 迁移清理回归：全仓检索 `menu-cell`、`borrowCellClasses`、`classToken`、`OfficialCellClasses`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT`、旧注入 marker 属性与 `workspace-menu` 注入导入均无残留；测试不再依赖 DOM 夹具。

### E2E / UI 测试（实机确认）

- 在工作区行菜单与资源管理器触发按钮打开菜单：确认编辑器行、默认态、图标、「复制目录」行与「Worktree 管理」行均出现、顺序正确、点击打开编辑器/复制路径/打开管理弹窗正常。
- 在归属 worktree 的会话头「⋯」菜单：确认两行分叉入口出现、顺序与图标正确；无归属会话不出现；点击执行既有流程并出现成功/失败提示。
- 开关验证：关闭并重开各开关后菜单条目即时按新状态显示；插件卸载/停用后菜单不残留条目与图标，页面无残留 DOM 注入节点或监听。
- 失败验证：模拟打开编辑器失败/剪贴板失败/分叉失败，确认宿主提示可见、无未捕获错误；确认会话头自建「打开方式」按钮外观与行为不变。
- 真实宿主确认结果记录在实现期验证证据中，作为需求 8.4 的证据。

### 性能 / 负载

无新增性能目标；菜单解析只包含既有已装探测或一次 lookup 请求，受宿主 `resolutionTimeoutMs` 超时约束；异步结果可被信号取消，不保留后台重试。

## Migration Strategy

- 无持久化数据迁移：配置命名空间、开关字段与本地记忆键保持不变。
- 三个包在同一分支/同一实现序列内完成：先新增共享契约与槽名常量，再改两个消费包，最后删除共享旧导出与旧文件；不提交共享导出已删而消费包未改完的中间断链状态。
- 回滚：本特性不落盘新数据；回退本次联合提交即可恢复旧实现，无数据修复步骤。
- 发布：三包版本同为 `0.17.0`，按 `R-2-CM-DEP-3` 单分支单 PR 交付；按项目约定本阶段不推远端，验收命令输出 ≤40 行并带退出码。
