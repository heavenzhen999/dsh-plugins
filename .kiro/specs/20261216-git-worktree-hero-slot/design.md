# 设计文档：20261216-git-worktree-hero-slot

## 概览

**目的**：把 dsh-git-worktree 仍依赖宿主私有 DOM 的两处接入迁移到 DSH 0.2.2-rc.2 提供的正式槽位能力，并清理已不可达的旧世代分支与退化路线，使行为保持不变且不再随宿主文案或 DOM 结构变化而静默失效。

**用户**：使用新建会话页 hero 武装面板或工作区菜单管理弹窗的 DSH 用户，以及维护 `dsh-git-worktree` / `dsh-plugin-shared` 的仓库维护者。

**影响**：hero 武装入口改由 `conversation.hero.options` 槽注册渲染；管理弹窗 holder 改由 `shell.overlay` 槽承载并按打开态条件渲染，删除 `document.body` 自建 React root 与 hero DOM 注入；当前会话判定与会话打开只保留 rc.2 语义；共享包槽名常量表登记两个宿主槽名；版本 lockstep 与文档同步收口。

### 目标

- hero 武装面板经 `conversation.hero.options` 呈现，按槽标准 `sessionId` 绑定会话状态与动作，删除 hero DOM 查询、marker、观察器与自建 root。
- 管理弹窗经 `shell.overlay` 条目承载并在关闭态保持点击穿透，删除 `document.body` 常驻 holder，宿主 `Modal` 的焦点、Escape、遮罩与 portal 语义不变。
- 删除 `list.current`、`sessions.open`、`sessions.create`/`reuseOrCreateBlank` 与旧世代导航 degrade 登记，仅保留 rc.2 的 `retainedBy.mainView` 与 `uiWorkspace` 路线。
- 两个新槽名由共享包唯一登记并导出；共享槽名表沿前置顺序 `ui-context-menus`（10 条）→ `prompt-hub-overlay`（11 条，含 `CONVERSATION_INPUT_OVERLAY_SLOT`）→ 本特性（13 条）串行追加，不覆盖既有条目。
- `dsh-git-worktree` 与 `dsh-plugin-shared` 版本对齐阶段 11 统一目标 `0.17.0`：前置已升至该值则保持并逐点核对，不另设更高版本；lockstep 点位（git-worktree 五处、shared 四处）与文档一致。
- 测试改为槽注册与组件行为验证，实机核对项可复核。

### 非目标

- 不迁移或改写前置规格 `20261216-ui-context-menus` 已负责的上下文菜单贡献、共享 `menu-cell` 清理与分叉动作的 `contextMenus.notify` 提示通道，也不改写 `20261216-prompt-hub-overlay` 的输入区浮层/删除确认迁移与其包文件；仅在二者之后按顺序同步共享槽名、文档与版本面，保留前置新增项。
- 不改宿主 `conversation.hero.options` / `shell.overlay` 的声明、渲染与层叠实现，不改宿主 `Modal` / `Toast` 实现。
- 不改武装流程语义、面板控件与文案、管理弹窗字段与文案、配置开关名称/默认值/保存语义、host 端点、命令与模型工具。
- 不新增插件级 Toast 渲染；前置规格 `ui-context-menus` 迁移后分叉提示由宿主 `contextMenus.notify` 呈现。
- 不保留 rc.2 以下宿主回退路径，不新增全局状态库或跨包 store 抽象。

## 边界承诺

### 本 spec 拥有

- `conversation.hero.options` 的 git-worktree 条目：槽注册元数据、标准 `sessionId`/`t` 到面板 props 的适配、`showArmingPanel` 开关生命周期、会话级动作绑定。
- hero 武装入口的旧实现删除：`legacy/hero-arming-injection.ts` 与其样式、DOM 查询/marker/`MutationObserver`/`createRoot`、相关测试夹具。
- `shell.overlay` 的 git-worktree 管理弹窗条目：可订阅的打开态状态源、条目组件条件渲染、关闭态无覆盖节点/不拦截交互、卸载回收、旧 `document.body` holder 删除。
- 当前会话与会话打开的 rc.2 单一路线：`retainedBy.mainView > 0` 判定、`uiWorkspace.openWorkspace` / `uiWorkspace.openSession` 调用、删除旧世代分支与 `fork-entry-actions.ts` 的可达退化路线。
- 前置规格 `ui-context-menus` 新增的 `client/menu/fork-entry-contribution.ts` 作为 `createForkEntryActions` 调用方时，随 `ForkEntryActionsDeps` 契约收敛同步调整其构造入参与分叉贡献测试（必填 `uiWorkspace`、删除 `sessions.create` 与可选 `uiWorkspace` 的 `open` 回退），不改该贡献的菜单解析、开关注册与 `contextMenus.notify` 语义。
- 在共享包槽名表前置收口（spec1 10 条、spec3 11 条）之后追加 `CONVERSATION_HERO_OPTIONS_SLOT` 与 `SHELL_OVERLAY_SLOT` 至 13 条，同步导出、槽名测试、README 与 limits（保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 等既有条目）；仅在 `docs/standards/2-common-能力降级.md` 登记表增删/校正本 spec 的登记数据行与引用（不改条款正文），移除 `git-worktree-ui-workspace` 登记并按顺序与其它规格合并。
- `docs/limits/git-worktree.md` 与 `packages/dsh-git-worktree/README.md` 的 hero/浮层/旧世代/legacy 目录口径收口；两包版本按阶段 11 统一目标 `0.17.0` 核对 lockstep 与测试。

### 边界之外

- 前置规格 `20261216-ui-context-menus` 与 `20261216-prompt-hub-overlay` 的产物与实现：前者含菜单贡献、图标槽、会话头分叉入口、`contextMenus.notify` 调用、共享 `menu-cell` 删除与伪槽删除；后者含 `conversation.input.overlay` 迁移、删除确认 Modal 与 `CONVERSATION_INPUT_OVERLAY_SLOT`。本 spec 不修改其规格产物与贡献/浮层逻辑，只在其后串行追加共享槽名与清单条目。
- 宿主槽位声明与渲染实现、`.overlayLayer` 样式、`Modal`/`Toast` 组件及其 portal/焦点/遮罩实现。
- 武装面板控件与样式重构、管理弹窗内容与视觉改版（`WorktreeManagerModal` 保持既有字段、文案与交互）。
- 分叉提示的内部通道与本包 Toast 渲染：前置 `ui-context-menus` 已删除 holder Toast 并将反馈接到宿主 `notify`，本 spec 不再引入第二套提示实现。
- prompt-hub、cost-panel 等其它包的槽位/存储迁移与宿主官方 `open-in-app`。
- 现有 `inject` 之外的新平台依赖、锁文件版本升级与配置 schema 改动。

### 允许的依赖

- 前置 `20261216-ui-context-menus` 实现后的 `client/index.ts` 装配（菜单贡献 effect、图标槽 effect、`openManagerFor` 签名）、仅含 Modal 的 `manager-modal-holder.tsx`，以及前置分叉贡献实现（按前置规格 plan 在 `menu/fork-entry-contribution.ts` 构造 `createForkEntryActions`，其构造入参与测试面随本 spec 的依赖契约更新）。
- 前置 `20261216-prompt-hub-overlay` 实现后的共享包收口：槽名表含 `CONVERSATION_INPUT_OVERLAY_SLOT` 共 11 条，共享 tests、`README.md` 与 `docs/limits/plugin-shared.md` 清单含该常量，共享包版本为阶段 11 目标 `0.17.0`。
- 宿主 0.2.2-rc.2：`conversation.hero.options`（list / session，右侧选项区，仅存在 Session 时渲染，标准 props 含 `sessionId`）、`shell.overlay`（list / root，frame 级浮层，层自身 click-through，条目自行接管指针事件）、`ctx.slots` 注入/注册/disposer、`Modal` portal。
- 共享包 `@heavenzhen999/dsh-plugin-shared/client` 的槽名常量表、`registerPluginLocale`、配置页注册器与既有工具；本包 `worktree-store`、`worktree-api`、`fork-entry-actions`、`i18n` 字典与图标/样式。
- 既有宿主服务：`sessions`（`list.getSnapshot().byId[sessionId].retainedBy.mainView`、`fork`、`binding`）、`workspaces`、`uiWorkspace`（`openWorkspace`、`openSession`）、可选 `openInEditorMenu`。
- 前置分叉贡献测试（独立测试文件或 `client-index.spec.ts` 中的贡献用例）：用于验证构造点必填依赖与 `contextMenus.notify` 适配。
- 仓内规范：`R-1-CL-SLOT-1/2/3/5/7`、`R-1-CL-VIEW-1/2/3/4`、`R-1-CL-I18N-3/4/5`、`R-2-CM-DEGRADE-2`、`R-2-CM-DEP-2`、`R-1-CM-RT-7`、`R-1-CM-TYPE-*`。

### 复评触发条件

- 宿主 `conversation.hero.options` 或 `shell.overlay` 的槽名、kind/scope、标准 props（尤其 `sessionId`/`t`）、渲染位置、是否仅为 Session 渲染或 click-through 语义变化。
- 宿主 `Modal` 的 portal 目标、遮罩/焦点/Escape 行为或 z-index 与 `shell.overlay` 的相对层级变化。
- `shell.overlay` 的 `.overlayLayer` 样式从「层 pointer-events: none、直接子项 auto」改为其它形态，影响关闭态点击穿透。
- 共享包 `slot-names.ts` 导出面或既有常量（含 `CONTEXT_MENU_ICON_SLOT`、`CONVERSATION_INPUT_OVERLAY_SLOT`）被改动/删除，或前置规格对 README/limits 的清单登记未落位。
- 前置规格 `20261216-ui-context-menus` 或 `20261216-prompt-hub-overlay` 实现改动共享文件、`client/index.ts`、`manager-modal-holder.tsx`、`docs/limits/git-worktree.md`，或把分叉反馈改为非 `contextMenus.notify` 的通道；阶段 11 版本目标不再是 `0.17.0`。
- `sessions.list` 快照的 `retainedBy` 形状、`uiWorkspace.openWorkspace`/`openSession` 签名、`openInEditorMenu` 服务形状变化。
- 版本 lockstep 点位或槽名唯一来源条款变化。

## 架构

### 既有架构分析

- 组合根集中在 `packages/dsh-git-worktree/src/client/index.ts`：`apply` 内经 `ctx.effect` 装配字典、服务出口、设置卡、徽章槽、分叉贡献（前置）、管理弹窗 holder 与 hero 入口；作用域 `scope = ctx.configForms?.get(NS)` 订阅开关变化。
- `WorktreePanel` 是受控展示/交互组件，经 `WorktreePanelInjected` 接收当前 cwd、blank 与武装/刷新动作，经 `WorktreeStore` 以 sessionId 分片读写三态与列表缓存；面板控件与文案保持不变。
- 既有 hero 注入器把 DOM 查询、观察器与 React root 挂在 `document.body`/hero 行上；既有管理 holder 在 `document.body` 创建常驻 root，都是本 spec 要替换的宿主私有接入。
- 前置 `ui-context-menus` 完成后：分叉动作反馈走宿主 `contextMenus.notify`，holder 只持 Modal；本 spec 在其上把 Modal 迁到 `shell.overlay` 条目，并把 hero 入口迁到 `conversation.hero.options`。
- 既有槽名唯一来源是共享包 `slot-names.ts`；前置 `prompt-hub-overlay` 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后共 11 条，本 spec 在其后追加两常量至 13 条；消费包通过共享常量注册，槽名测试与使用方说明随表同步；共享写面严格按 spec1 → spec3 → spec2 串行。

### 架构模式与边界图

采用**混合方式**：复用 `WorktreePanel` 与 `WorktreeManagerModal` 的既有视图逻辑；新增薄的槽适配组件与极小状态源；组合根只负责注册/开关/生命周期接线；共享包仅按序追加槽名常量与导出，不覆盖前置规格条目。

```mermaid
graph TB
  SharedNames[SharedSlotNames] --> HeroSlot[Hero options slot]
  SharedNames --> OverlaySlot[Shell overlay slot]
  HeroSlot --> HeroEntry[HeroArmingSlot]
  HeroEntry --> Panel[WorktreePanel]
  Panel --> Store[WorktreeStore]
  Panel --> ArmActions[Hero arming actions]
  ArmActions --> Sessions[sessions service]
  ArmActions --> Cmd[worktree mode commands]
  WorkspaceMenu[Upstream workspace menu action] --> OpenManager[openManagerFor]
  ForkMenu[Upstream fork feedback] --> HostNotify[Host contextMenus notify]
  OpenManager --> ModalState[ManagerModalState]
  OverlaySlot --> Holder[ManagerModalHolder]
  Holder --> ModalState
  Holder --> ManagerModal[WorktreeManagerModal]
  ManagerModal --> HostModal[Host Modal portal]
```

**架构集成要点**：
- 领域边界：本 spec 只拥有 git-worktree 的宿主接入口（hero 与 modal overlay）与共享槽名登记；菜单贡献与分叉提示通道归前置规格 `ui-context-menus`，宿主槽位/弹窗实现归宿主。
- 保留模式：`ctx.effect` 持有 disposer、`scope.subscribe` 先摘后挂、`useSyncExternalStore` 读外部 store、槽注册 `locale: NS` 由宿主合成 `t`、`inject: () => ({...})` 注入依赖。
- 新组件理由：`HeroArmingSlot` 把槽标准 `sessionId`/`t` 与 `WorktreePanel` 的既有 props 隔离；`ManagerModalState` 把 `openManagerFor` 与 `shell.overlay` 条目解耦；二者都是最小适配层，不新建业务能力。
- Steering 符合度：遵循仓内六面布局、槽名常量唯一来源、注册汇合于 `index.ts`、无 `any`/`as never`、组件一文件一导出组件。

### 技术栈

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / 客户端 UI | React 18.3 + TypeScript 5.7 | 槽适配组件、弹窗条件渲染、指针交互 | 不新增依赖 |
| 宿主槽位 / 弹窗 | DSH 0.2.2-rc.2 `ui-conversation` / `ui-layout` / `ui-primitives` | `conversation.hero.options`、`shell.overlay`、`Modal` | 仅使用既有声明与窄 props，无需升级平台依赖 |
| 共享契约 | `@heavenzhen999/dsh-plugin-shared` workspace | 槽名常量、locale、配置页注册器、版本工具 | 共享源码直出 |
| 数据 / 状态 | 既有 `WorktreeStore` + 新增内存 `ManagerModalState` | 会话级面板态与弹窗打开态 | 无持久化变更 |
| 测试 | Vitest 4 + jsdom + Testing Library | 槽注册/组件/状态/交互回归 | `pnpm -C <pkg> test` 恒跑全包 |
| 运行时服务 | `sessions`、`workspaces`、`uiWorkspace`、可选 `openInEditorMenu` | 会话快照、导航、跨插件菜单组件 | `uiWorkspace` 为必需 `inject` 服务 |

## 文件结构规划

### 目录结构

```text
packages/dsh-plugin-shared/
├── src/client/contracts/slot-names.ts         # 在 11 条基础上追加两常量（最终 13 条）
├── src/client/index.ts                        # 导出新增常量（保留既有导出）
├── tests/client/contracts/slot-names.spec.ts  # 常量取值与 13 条唯一性钉值
├── tests/version.spec.ts                      # 共享包版本断言（保持/核对 0.17.0）
├── package.json                               # 保持/核对 0.17.0
├── README.md                                  # 槽名使用方清单（保留 spec3 项）与版本
└── docs/limits/plugin-shared.md               # 槽名清单与版本 0.17.0（仓库根 docs）

packages/dsh-git-worktree/
├── src/client/
│   ├── index.ts                               # 组合根：hero/overlay effect、旧分支清理
│   ├── menu/fork-entry-actions.ts             # 删除 uiWorkspace? 与退化创建路线
│   ├── menu/fork-entry-contribution.ts        # 前置文件：同步 createForkEntryActions 构造依赖
│   ├── panels/
│   │   ├── hero-arming-slot.tsx               # 新增：hero 槽条目适配组件
│   │   ├── hero-arming-slot.module.css        # 新增：入口根与竖线样式
│   │   ├── manager-modal-state.ts             # 新增：管理弹窗打开态状态源
│   │   ├── manager-modal-holder.tsx           # 改为 shell.overlay 条目组件
│   │   └── worktree-panel.tsx                 # 既有面板，控件与 props 不改
│   └── legacy/                                # 删除 hero-arming-injection.ts 与样式后目录消失
├── tests/client/
│   ├── client-index.spec.ts                   # 重写槽注册/清理/旧分支断言
│   ├── legacy-hero-arming.spec.tsx            # 删除
│   ├── menu/fork-entry-actions.spec.ts        # 删退化路线用例，保留主路线
│   └── panels/
│       ├── hero-arming-slot.spec.tsx          # 新增：槽标准 props 适配与交互
│       ├── manager-modal-state.spec.ts        # 新增：状态源订阅/幂等测试
│       └── manager-modal.spec.tsx             # 更新 holder 条件渲染/无 Toast 断言
├── tests/version.spec.ts                      # 版本字面量断言（保持/核对 0.17.0）
├── package.json                               # 保持/核对 0.17.0
└── README.md                                  # hero/overlay/旧世代说明与版本 0.17.0

docs/limits/git-worktree.md                    # 依赖面与共存结论收口与版本
docs/standards/2-common-能力降级.md            # 仅登记表：删除旧退化行、校正行号
```

### 修改文件

- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 在 spec1 清理后 10 条、spec3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条的既有表上追加 `CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options'` 与 `SHELL_OVERLAY_SLOT = 'shell.overlay'`，最终 13 条；保留全部前置常量（含 `CONTEXT_MENU_ICON_SLOT`、`CONVERSATION_INPUT_OVERLAY_SLOT`）与顺序，不覆盖丢失；不改槽语义。
- `packages/dsh-plugin-shared/src/client/index.ts` — 在槽名 re-export 列表加入两个常量，保留既有导出。
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts` — 导入两个新常量、断言取值，断言前置 11 条仍可导入且表内常量两两不同总数为 13；`tests/version.spec.ts` 保持/核对共享包版本为 `0.17.0`（若前置已改到该值则只核对）。
- `packages/dsh-plugin-shared/README.md`、`docs/limits/plugin-shared.md` — 在 spec3 已同步的槽名使用方清单基础上加入两个新常量及消费包 `dsh-git-worktree`，保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 与全部既有条目；版本 blockquote 保持/核对 `v0.17.0`。
- `packages/dsh-git-worktree/src/client/index.ts` — 删除 `list.current` 判定、`sessions.open` 回落与 `sessions.create` 类型；`uiWorkspace` 改直接必需访问；新增 `HeroArmingSlot` 注册 effect（受 `showArmingPanel` 门控、先摘后挂、disposer 回收）与 `shell.overlay` 注册 effect；`openManagerFor` 写 `ManagerModalState` 且不再派发 Escape；保留前置贡献/图标槽与既有徽章、设置卡、服务出口、字典注册。
- `packages/dsh-git-worktree/src/client/components/panels/hero-arming-slot.tsx` + `hero-arming-slot.module.css` — 新增单组件文件与同名样式，承接槽标准 `sessionId`/`t`，按会话绑定 `WorktreePanelProps` 并保留原竖向分隔线与根布局。
- `packages/dsh-git-worktree/src/client/components/panels/manager-modal-state.ts` — 新增打开态状态源（订阅、稳定快照、open/close 幂等）。
- `packages/dsh-git-worktree/src/client/components/panels/manager-modal-holder.tsx` — 删除常驻 body root 与 Toast 分支；成为 `shell.overlay` 条目组件，无打开目标时返回 `null`，打开时渲染 `WorktreeManagerModal` 并惰性解析 `OpenInAppMenu`。
- `packages/dsh-git-worktree/src/client/components/menu/fork-entry-actions.ts` — 删除 `uiWorkspace?` 可选与 `reuseOrCreateBlank` 及 `sessions.create` 依赖，并从 `sessions.list` 快照类型删除残留 `current?: string`；固定走 `uiWorkspace.openWorkspace` + `openSession`；保持分叉流程、文案与提示键不变。
- `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts`（前置新增）与对应分叉贡献测试 — 随 `ForkEntryActionsDeps` 收敛同步更新 `createForkEntryActions` 构造入参（`uiWorkspace` 必填、无 `sessions.create`/`open` 回退），通知回调仍接 `contextMenus.notify`，不改贡献 resolve/开关注册/注销语义；若前置实际构造点不同，按同一契约在同批调用方与测试上调整。
- `packages/dsh-git-worktree/src/client/components/legacy/hero-arming-injection.ts`、`hero-arming-injection.module.css` — 删除。
- 测试文件：新增 hero slot 与 modal state 测试；删除 `legacy-hero-arming.spec.tsx`；重写 `client-index.spec.ts` 的 hero/holder/旧分支/开关门控段，并把旧 `mountHeroArming` 捕获面板 props 的动作/失败用例迁到 `panelPropsOf(sessionId, t)`；清理 `fork-entry-actions.spec.ts` 的退化路线段并同步分叉贡献构造点测试（独立文件或 `client-index.spec.ts` 贡献用例）；更新 `manager-modal.spec.tsx` 与版本测试。
- 文档：`docs/limits/git-worktree.md`、`packages/dsh-git-worktree/README.md`、`docs/standards/2-common-能力降级.md` 按下方边界改写；两包 `package.json` 等版本点位保持/核对阶段 11 目标 `0.17.0`。

## 系统流程

### hero 槽注册与开关生命周期

```mermaid
sequenceDiagram
  participant Scope as configForms scope
  participant Apply as client apply effect
  participant Slots as Host slots service
  participant Hero as conversation.hero.options
  participant Entry as HeroArmingSlot
  participant Panel as WorktreePanel
  Scope->>Apply: subscribe change
  Apply->>Apply: dispose previous registration
  alt showArmingPanel true
    Apply->>Slots: inject conversation.hero.options
    Slots->>Slots: register id worktree-arming-panel order 100 locale NS
    Hero->>Entry: render with sessionId and t
    Entry->>Panel: panelPropsOf sessionId t
  else showArmingPanel false
    Apply->>Slots: no registration
  end
  Slots-->>Apply: disposer
  Note over Apply: return disposer stops subscription and removes entry
```

- 关键决策：面板动作闭包显式绑定槽提供的 `sessionId`，不读取快照「当前会话」；`showArmingPanel` 关闭或插件卸载时注销槽条目，无 DOM 节点需要清理。
- 槽仅在存在 Session 的 hero 行渲染；无 Session 与主动关闭开关是两条独立门控。

### 管理弹窗打开与关闭

```mermaid
sequenceDiagram
  participant Menu as Workspace menu action
  participant Apply as openManagerFor
  participant State as ManagerModalState
  participant Entry as ManagerModalHolder
  participant Modal as Host Modal portal
  Menu->>Apply: openManagerFor workspace path
  Apply->>State: open path
  State-->>Entry: snapshot path
  Entry->>Modal: render WorktreeManagerModal open
  Modal->>Modal: mask focus Escape via host
  Modal->>State: onClose close
  State-->>Entry: snapshot null
  Entry->>Entry: return null no interaction node
```

- 关键决策：条目只在有打开目标时输出内容，关闭态返回 `null`，不放置常驻可交互容器，保持 `shell.overlay` 的 click-through；宿主 `Modal` 的 portal、遮罩与焦点语义原样沿用，不手动派发 Escape。
- 分叉反馈：由前置规格 `ui-context-menus` 的 `contextMenus.notify` 在宿主侧呈现 Toast；本设计不渲染插件 Toast，需求 4 的行为由前置规格既有实现保持。

### 旧世代路线收敛

```mermaid
flowchart LR
  Snap[sessions list snapshot] --> Retained{row retainedBy mainView > 0}
  Retained -->|first match| Current[current session id]
  Retained -->|no match| None[undefined]
  Open[open session request] --> Nav[uiWorkspace openSession]
  ForkNew[fork new session] --> OpenWs[uiWorkspace openWorkspace beforeOpen]
  OpenWs --> Activate[activate endpoint]
```

- 关键决策：只保留图中实线路径；`list.current`、`sessions.open`、`sessions.create` 与 `reuseOrCreateBlank` 不进入实现或测试。

## 需求可追溯性

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | hero 右侧选项区呈现武装面板 | SharedSlotNames, HeroArmingSlot, PluginWiring | 槽注册 + `sessionId` 适配 | hero 槽注册流程 |
| 1.2 | 无 Session 或非 hero 不呈现 | SharedSlotNames, PluginWiring | `conversation.hero.options` 仅 Session 渲染 | hero 槽注册流程 |
| 1.3 | 控件与顺序、可见/禁用不变 | HeroArmingSlot, WorktreePanel | `WorktreePanelProps` 适配 | hero 槽注册流程 |
| 1.4 | 宿主文案/DOM 变化不影响 | HeroArmingSlot, PluginWiring | 无 DOM 查询；仅槽注册 | hero 槽注册流程 |
| 1.5 | 不改写 hero 行其它内容 | HeroArmingSlot | 槽内渲染，无 DOM 写入 | hero 槽注册流程 |
| 1.6 | 卸载无 DOM 观察器/占位残留 | PluginWiring | effect disposer | hero 槽注册流程 |
| 2.1 | showArmingPanel 开/关可见性 | PluginWiring | `readWorktreeSwitches` + 槽注册 | hero 槽注册流程 |
| 2.2 | 开关生效免重启 | PluginWiring | `scope.subscribe` 先摘后挂 | hero 槽注册流程 |
| 2.3 | 新建/防抖/基准分支武装 | HeroArmingSlot, WorktreePanel, PluginWiring | 按 `sessionId` 绑定的 arm 闭包 | hero 槽注册流程 |
| 2.4 | 复用选中/回空武装 | HeroArmingSlot, WorktreePanel, PluginWiring | `armReuseMode` / `armWorktreeMode` | hero 槽注册流程 |
| 2.5 | OFF 解除并清空会话态 | HeroArmingSlot, WorktreePanel, WorktreeStore | `disarmWorktreeMode` + store clear | hero 槽注册流程 |
| 2.6 | 失败提示不崩 | WorktreePanel, PluginWiring | 既有 catch + notice/title | hero 槽注册流程 |
| 2.7 | 面板状态按会话隔离 | HeroArmingSlot, WorktreeStore | `stateOf(sessionId)` 与槽 `sessionId` | hero 槽注册流程 |
| 3.1 | 既有入口打开管理弹窗 | ManagerModalHolder, ManagerModalState, PluginWiring | `openManagerFor` + `WorktreeManagerModal` | 管理弹窗流程 |
| 3.2 | 显示在列之上且不被裁切 | ManagerModalHolder, PluginWiring | `shell.overlay` 条目 + 宿主 Modal portal | 管理弹窗流程 |
| 3.3 | 打开期间可操作、关闭不遮挡 | ManagerModalState, ManagerModalHolder | 条件渲染 + 宿主 Modal 遮罩 | 管理弹窗流程 |
| 3.4 | 关闭且无提示时不拦截点击 | ManagerModalHolder | 返回 `null` | 管理弹窗流程 |
| 3.5 | 关闭后可再次打开且无残留 | ManagerModalState, ManagerModalHolder | open/close 幂等状态迁移 | 管理弹窗流程 |
| 3.6 | 卸载移除弹窗与浮层入口 | PluginWiring | effect disposer 注销槽条目 | 管理弹窗流程 |
| 4.1 | 分叉成功 Toast 文案与关闭 | Upstream ForkContribution, Host `contextMenus.notify`；本设计不新增 Toast | 前置规格既有行为保持 | 管理弹窗流程注释 |
| 4.2 | 分叉失败 Toast 文案不崩 | 同上 | 前置规格既有行为保持 | 管理弹窗流程注释 |
| 4.3 | Toast 不被遮挡、淡出不拦截 | ManagerModalHolder 无 Toast 节点；前置 notify | 关闭态 `null` | 管理弹窗流程 |
| 4.4 | 菜单触发时提示语义不变 | 前置 ForkContribution | `contextMenus.notify` | 管理弹窗流程注释 |
| 5.1 | 当前会话只读 retainedBy.mainView | PluginWiring | `currentSessionIdOf` 单一路线 | 旧世代收敛流程 |
| 5.2 | 打开会话只走 uiWorkspace | PluginWiring, ForkEntryActions | `ctx.uiWorkspace.openSession` | 旧世代收敛流程 |
| 5.3 | rc.2 下判定与打开不回归 | PluginWiring, WorktreeBadge, ForkEntryActions | 既有 badge/panel/fork 行为 | 旧世代收敛流程 |
| 5.4 | 源码测试无旧分支/退化残留 | PluginWiring, ForkEntryActions, DocsAndVersion | 删除旧字段/方法与夹具 | 旧世代收敛流程 |
| 5.5 | 低于 rc.2 不提供降级 | Boundary Commitments | 无回退分支 | 旧世代收敛流程 |
| 6.1 | 两槽名由共享常量唯一登记 | SharedSlotNames, PluginWiring | `CONVERSATION_HERO_OPTIONS_SLOT` / `SHELL_OVERLAY_SLOT` | hero/overlay 注册 |
| 6.2 | 两包 lockstep 升版与文档同步 | DocsAndVersion | 版本点位与 README/limits | — |
| 6.3 | 共享文档槽名消费清单同步 | DocsAndVersion, SharedSlotNames | README / limits 清单 | — |
| 7.1 | git-worktree limits/README 收口 | DocsAndVersion | 就地改写/删除过期条目 | — |
| 7.2 | 降级登记移除旧项并校准引用 | DegradeRegistry, DocsAndVersion | `2-common-能力降级.md` 登记表 | — |
| 7.3 | 测试覆盖槽注册/浮层/旧分支移除 | HeroArmingSlot, ManagerModalHolder, Tests | 见 Testing Strategy | — |
| 7.4 | 类型/测试/构建与门禁通过 | DocsAndVersion, Tests | 打包与门禁命令 | — |
| 7.5 | 真实宿主确认并记录 | DocsAndVersion, Tests | 实机清单与证据缺口登记 | — |
| 8.1 | 四配置开关语义不变 | 既有 settings 卡与 PluginWiring | 保持 `readWorktreeSwitches` | — |
| 8.2 | 徽章/命令/工具/服务/端点不变 | WorktreeBadge, ForkEntryActions, PluginWiring | 既有接口不改 | — |
| 8.3 | 前置菜单入口协同触发弹窗/分叉 | PluginWiring, 前置 contributions | `openManagerFor` 仍可被前置调用 | 管理弹窗流程 |
| 8.4 | 重复卸载/摘除幂等 | PluginWiring, ManagerModalState | disposer 幂等与状态幂等 close | —— |

## 组件与接口

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| SharedSlotNames | 共享契约 | 槽名常量唯一来源，新增两个宿主槽名 | 1.1, 3.1, 6.1, 6.3 | 宿主槽声明（P0） | Service/常量 |
| HeroArmingSlot | 客户端 UI 适配 | 把槽标准 `sessionId`/`t` 转成 `WorktreePanel` props | 1.1–1.6, 2.3–2.7 | `WorktreePanel`（P0）、注入面（P0）、槽 `t`（P0） | State/Props |
| WorktreePanel | 客户端 UI（既有） | 武装面板控件与交互，不改语义 | 1.3, 2.3–2.6 | `WorktreeStore`（P0）、武装动作（P0） | Props |
| ManagerModalState | 客户端状态 | 管理弹窗打开态订阅源 | 3.1–3.6 | 无外部依赖 | State |
| ManagerModalHolder | 客户端 UI 槽条目 | 条件渲染宿主 `Modal` 承载的管理弹窗 | 3.1–3.6, 4.3 | `ManagerModalState`（P0）、`WorktreeManagerModal`（P0）、`openInEditorMenu`（P1） | Props/State |
| ForkEntryActions | 客户端动作（既有） | 分叉动作只走 rc.2 导航路线 | 5.2, 8.2 | `uiWorkspace`（P0）、`sessions`/`workspaces`（P0） | Service |
| PluginWiring | 客户端组合根 | 槽注册/开关/生命周期/旧分支清理/弹窗入口 | 1.x, 2.1–2.2, 3.6, 5.1–5.4, 8.1–8.4 | `ctx.slots`（P0）、`ctx.configForms`（P0）、`uiWorkspace`（P0） | State/接线 |
| DocsAndVersion | 仓库文档 | limits/README/版本 lockstep | 6.2–6.3, 7.1–7.5 | 包版本点位（P0） | — |
| DegradeRegistry | 仓库门禁登记 | 删除旧退化项并校准行号 | 7.2 | 表结构（P0） | — |

### 共享契约与槽名

#### SharedSlotNames

**职责与约束**
- `slot-names.ts` 在 spec1（10 条）→ spec3（11 条，含 `CONVERSATION_INPUT_OVERLAY_SLOT`）的既有表上追加两个 as const 常量：`CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options'`、`SHELL_OVERLAY_SLOT = 'shell.overlay'`，最终 13 条。
- 保留前置既有常量集合、顺序与语义（含 `CONTEXT_MENU_ICON_SLOT` 与 `CONVERSATION_INPUT_OVERLAY_SLOT`）；不改槽语义，不在消费包写槽名字面量。
- `client/index.ts` 转出两常量；README/limits 使用方清单在 spec3 条目上登记消费者 `dsh-git-worktree`。

**依赖**：入向：`ui-conversation` / `ui-layout` 官方槽名声明（P0）；出向：`dsh-git-worktree` 客户端注册点与测试（P0）。

**契约**：Service/常量（槽名唯一来源）。

**集成与校验**
- 集成：共享写面严格按 `20261216-ui-context-menus` → `20261216-prompt-hub-overlay` → 本 spec 串行修改 `slot-names.ts`、入口导出、槽名测试、共享 README 与 limits；均在二者收口后追加，不并行触碰，不覆盖前置新增条目。
- 校验：槽名测试断言两常量取值、前置 11 条常量仍可导入、两两不同总数为 13；共享包 `typecheck` 与 `test` 通过；共享 README/limits 清单含两常量且保留 `CONVERSATION_INPUT_OVERLAY_SLOT`；共享版本保持/核对 `0.17.0`。
- 风险：若与前置规格并行修改或漏读其最新清单，会覆盖 `CONVERSATION_INPUT_OVERLAY_SLOT`/他项或把计数写错；以串行合并、保留性断言与最终 13 条计数防止。

### git-worktree 客户端

#### HeroArmingSlot

**职责与约束**
- 作为 `conversation.hero.options` 的注册组件：接收槽标准 `sessionId` 与由 `locale: NS` 合成的 `t`，经注入的 `panelPropsOf(sessionId, t)` 取得 `WorktreePanelProps` 并渲染 `WorktreePanel`。
- 保留原注入块的布局外观：根 flex 容器（`flex:none; min-width:0; margin-left:6px; align-items:center`）与 `aria-hidden` 的真实竖线分隔元素；样式落在同名 `hero-arming-slot.module.css`，不写行内静态样式。
- 不读取/修改 hero DOM，不持有观察器或 React root；面板状态全部来自传入的 `WorktreeStore` 与 `sessionId` 对应分片。

**依赖**：入向：`WorktreePanel`（P0）、`WorktreePanelProps`（P0）、注入面 `panelPropsOf`（P0）、槽 `sessionId`/`t`（P0）；外部：宿主 `conversation.hero.options`（P0）。

**契约**：State/Props。

```ts
export interface HeroArmingSlotInjected {
  panelPropsOf(sessionId: string, t: (key: string) => string): WorktreePanelProps
}

export interface HeroArmingSlotProps extends HeroArmingSlotInjected {
  sessionId: string
  t: (key: string) => string
}

export function HeroArmingSlot(props: HeroArmingSlotProps): ReactNode
```

**集成与校验**
- 集成：注册项 `{ name: CONVERSATION_HERO_OPTIONS_SLOT, id: 'worktree-arming-panel', order: 100, locale: NS, inject: () => ({ panelPropsOf }) }`；`id` 不复用官方或他包条目。
- 校验：单测以固定 `sessionId`/`t` 渲染，断言传给 `WorktreePanel` 的 props 按该 sessionId 构造、竖线存在、无 DOM 查询；`client-index.spec.ts` 断言槽名/id/order/locale/inject 与开关生命周期，并把原依赖 `mountHeroArming` 捕获面板 props 的 `armWorktreeMode`/`armReuseMode`/失败提示路径用例迁到 `panelPropsOf(sessionId, t)` 注入面，覆盖需求 2.3–2.6 的成功与失败及 store 分片，不以 `panel.spec.tsx` 受控 stub 代替。
- 风险：宿主若不给 session 槽条目传 `sessionId` 或 `t`，面板取不到会话/文案；用注册契约测试与实机确认覆盖。

#### 管理弹窗浮层组件

##### ManagerModalState

**职责与约束**
- 提供最小可订阅状态：`getSnapshot(): ManagerModalTarget | null`（无目标时返回稳定 `null`，打开态快照为稳定对象）、`subscribe(listener): () => void`、`open(path)`、`close()`。
- `open(path)` 写入 `{ path }` 并通知订阅者；重复打开同路径保持可用；`close()` 幂等置 `null`；不持有 DOM、定时器或网络请求。

**契约**：State。

```ts
export interface ManagerModalTarget {
  readonly path: string
}

export interface ManagerModalState {
  subscribe(listener: () => void): () => void
  getSnapshot(): ManagerModalTarget | null
  open(path: string): void
  close(): void
}

export function createManagerModalState(): ManagerModalState
```

**集成与校验**
- 集成：`client/index.ts` 在 `apply` 内创建单例；`openManagerFor(workspace)` 调 `open(workspace.path)`；槽条目组件与前置工作区菜单贡献共用该回调。
- 校验：单测断言初始 `null`、open 快照、close 回 `null`、重复 close 不通知、订阅退订后不再收到通知、快照引用稳定。
- 风险：若不使用稳定快照，`useSyncExternalStore` 可能无谓重渲染；由快照缓存保证。

##### ManagerModalHolder

**职责与约束**
- `shell.overlay` 条目组件：用 `useSyncExternalStore` 订阅 `ManagerModalState`；`getSnapshot()` 为 `null` 时返回 `null`，不渲染任何覆盖节点；有目标时渲染 `WorktreeManagerModal`（`cwd = path`、`onClose = state.close`、`t` 来自槽 locale、`OpenInAppMenu` 经 `resolveOpenInAppMenu()` 惰性解析）。
- 不渲染 Toast（前置规格已改走 `contextMenus.notify`）；不向 `document.body` 挂载自建 root，不派发 Escape；宿主 `Modal` 负责遮罩、焦点、Escape 与关闭按钮。
- 关闭态条目无 DOM 占位，保证 `shell.overlay` 层的 click-through；打开态由宿主 `Modal` 的 body portal 接管交互。

**接口**：State/Props。

```ts
export interface ManagerModalHolderProps {
  state: ManagerModalState
  resolveOpenInAppMenu(): OpenInAppMenuLike | undefined
  t: (key: string) => string
}

export function ManagerModalHolder(props: ManagerModalHolderProps): ReactNode
```

**集成与校验**
- 集成：注册项 `{ name: SHELL_OVERLAY_SLOT, id: 'worktree-manager-modal', order: 100, locale: NS, inject: () => ({ state, resolveOpenInAppMenu }) }`，由 `apply` 的 `ctx.effect` 持有 `slots.inject` disposer。
- 校验：jsdom 测试断言关闭态无 `role="dialog"` 且底层按钮可点击（点击监听命中）；打开态出现 `role="dialog"` 且可触发关闭；不再有 `data-dsh-git-worktree-modal` body 节点；卸载后再次打开不残留；`OpenInAppMenu` 每次渲染现取、缺席时仍可用。
- 风险：宿主 `Modal` portal 与 `shell.overlay` 的 z-index 相对层级需实机确认，确认结果写入 limits；关闭态点击穿透由「无覆盖节点」结构测试与实机点击共同覆盖。

#### ForkEntryActions（既有模块调整）

**职责与约束**
- `ForkEntryActionsDeps` 删除 `sessions.create` 依赖与 `uiWorkspace?` 可选性；`uiWorkspace` 必填且仅需 `openWorkspace(workspaceId, beforeOpen)`。
- 删除 `reuseOrCreateBlank` 与 `openSession` 的回退分支；`forkNewSession` 一律走 `openWorkspace` 回调取得目标会话 id 后 `activate` 并写 store；`forkSession` 一律经传入的 `openSession`（由组合根绑定 `ctx.uiWorkspace.openSession`）打开子会话。
- 分叉流程中的 `resolveManifestName`、store 三态写入、提示回调（前置规格接到 `contextMenus.notify`）、成功/失败文案键保持不变。

**契约**：Service/接口。

```ts
export interface ForkEntryActionsDeps {
  sessions: {
    list: { getSnapshot(): { ids: string[]; byId: Record<string, { cwd?: string; blank?: boolean } | undefined> } }
    fork(opts: { sessionId: string; increaseTitle?: boolean }): Promise<string>
  }
  openSession(id: string): void
  workspaces: {
    list: { getSnapshot(): { items: Array<{ workspaceId: string; path: string; sessionIds?: string[] }>; archivedSessionIds?: string[] } }
  }
  uiWorkspace: {
    openWorkspace(workspaceId: string, beforeOpen?: (sessionId: string) => void): Promise<void>
  }
  t(key: string): string
  showError(message: string): void
  showNotice(message: string): void
  store: { setBranch(sessionId: string | undefined, branch: 'reuse' | 'create' | null): void; stageReuse(sessionId: string | undefined, sel: { path: string; name: string } | null): void; declare(sessionId: string | undefined, name: string): void }
}
```

**集成与校验**
- 集成：组合根向分叉贡献传入 `sessions`、`workspaces`、`uiWorkspace` 与 `openSession` 适配；前置规格 plan 在 `menu/fork-entry-contribution.ts` 构造 `createForkEntryActions`，因此同批更新该文件与 `client/index.ts` 的构造入参（`uiWorkspace` 必填、`sessions` 无 `create`、无 `open` 回退），保持贡献的 `contextMenus.notify` 适配器、开关与 resolve 行为不变；若前置实际构造点不同，按同一契约调整对应调用方与测试。
- 校验：更新 `fork-entry-actions.spec.ts` 删除退化路线 describe/用例，断言所有成功路径均调用 `openWorkspace` 且不触碰 `sessions.create` 或 `sessions.open`；保留失败文案、store 三态与提示回调断言；同步分叉贡献测试（独立测试文件或 `client-index.spec.ts` 贡献用例）为必填 `uiWorkspace` 夹具，并断言成功/失败文案经 `contextMenus.notify`。
- 风险：`uiWorkspace` 成为必需服务；低于 rc.2 宿主不在支持范围（边界声明）。

#### PluginWiring

**职责与约束**
- 在 `apply` 内组装并管理：
  - 字典、服务出口、设置卡（既有不变）；
  - 徽章槽 effect（保留；`currentSessionIdOf` 只按 `retainedBy.mainView > 0` 选首行）；
  - 前置菜单贡献/图标槽 effect（前置产物，不改其贡献逻辑；本 spec 保证 `openManagerFor` 可被其调用）；
  - hero 槽 effect：按 `showArmingPanel` 摘挂 `CONVERSATION_HERO_OPTIONS_SLOT` 条目；注册回调返回 disposer；`scope.subscribe` 变化先 `dispose?.()` 再按新状态注册；卸载时停止订阅并释放；
  - 管理弹窗浮层 effect：注册 `SHELL_OVERLAY_SLOT` 条目（无开关门控，条目自身条件渲染）；`openManagerFor` 只写 `ManagerModalState`；
  - 会话读取与动作：`cwdOf(sessionId)` / `blankOf(sessionId)` 读快照 `byId[sessionId]`；`armWorktreeModeFor(sessionId, name, baseCommit?)` / `armReuseModeFor(sessionId, path, name)` / `disarmWorktreeModeFor(sessionId)` 用该 sessionId 取 `ctx.sessions.binding(sessionId)?.session` 执行命令行与 `store.declare/clear`；
  - `currentSessionId()` 仅用于徽章等既有当前会话入口；旧 `list.current` 与 `sessions.open` 分支删除；`ctx.uiWorkspace` 作为必需服务直接访问。
- 不引入 `document.body` 挂载、`MutationObserver`、`createRoot` 或 DOM 查询。

**依赖**：入向：`ctx.slots`（P0）、`ctx.configForms`/`scope`（P0）、`ctx.locale`（P1）、`ctx.sessions`（P0）、`ctx.uiWorkspace`（P0）、可选 `ctx.get('openInEditorMenu')`（P1）；出向：槽注册、`provide`、`registerSettingsCard`。

**契约**：State/接线（注册 meta 与 effect disposer）。

**集成与校验**
- 集成：先于本 spec 合并两项前置实现；effect 顺序保持既有字典/服务/设置卡在前。
- 校验：`client-index.spec.ts` 覆盖 `inject` 列表不变（含 `uiWorkspace`）、槽注册事件、开关变化重挂、卸载清理幂等、无 body root / DOM 注入残留、状态快照与动作按槽 `sessionId` 绑定、旧字段与旧方法不被读取/调用。
- 风险：槽注册重复 id 会抛错；所有摘除先 dispose 再注册，用例覆盖连续开关翻转与卸载重载。

### 仓库门禁与文档

#### DegradeRegistry

**职责与约束**
- 仅对 `docs/standards/2-common-能力降级.md` 的降级点登记表作本 spec 的登记数据维护：删除 `git-worktree-ui-workspace` 一行（路线不可达且已删除），校准仍存在的 `git-worktree-open-in-editor-menu` 行与前置规格新增的 `git-worktree-context-menus` 行所指向的 `src/client/index.ts` 行号及测试入口；不改条款正文。
- 该登记表与 spec1/4/5 的登记行按 roadmap 顺序串行合并，不并行编辑；最后收口规格复核实际行号并运行 `node scripts/check-repo.mjs degrade`。
- 对应测试中删除 `// degrade: git-worktree-ui-workspace` 标记；保留 `git-worktree-open-in-editor-menu` 与 `git-worktree-context-menus` degrade 标记。

**校验**：`node scripts/check-repo.mjs degrade` RC=0；文档登记检查通过；检索旧 degrade 标记零命中。

#### DocsAndVersion

**职责与约束**
- `docs/limits/git-worktree.md`：改写/删除 hero DOM 注入与 marker、常驻 body holder、双世代当前会话/打开会话、`uiWorkspace` 退化、legacy 目录退役条件条目；改写为 `conversation.hero.options`、`shell.overlay`、`retainedBy.mainView` + `uiWorkspace` 必需依赖的失效表现；保留前置规格已改写的菜单/通知/路由/数据面条目；同步「共存与冲突结论」与「已知功能缺口」中残余的注入/旧世代描述；版本头保持/核对 `v0.17.0`。
- `packages/dsh-git-worktree/README.md`：替换 hero DOM 注入/marker 与 body holder 描述为槽位/根级浮层接入；删除或改写旧世代双分支升级说明与 legacy 目录退役描述；保留表单/文案/开关与行为说明；版本 blockquote 与 patch 注释示例保持/核对 `v0.17.0`。
- `packages/dsh-plugin-shared/README.md`、`docs/limits/plugin-shared.md`：在 spec3 清单上追加两个新常量与消费包 `dsh-git-worktree` 并保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 等既有条目，版本 blockquote 保持/核对 `v0.17.0`。
- 版本 lockstep：阶段 11 统一目标为 `0.17.0`，前置规格已升至该值则保持并逐点核对，不另设更高版本；`dsh-git-worktree` 核对五处点位（`package.json`、`src/version.ts` 字面量、`tests/version.spec.ts`、包 README blockquote/patch 注释示例、`docs/limits/git-worktree.md` blockquote）；`dsh-plugin-shared` 核对四处点位（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`；`src/version.ts` 仅版本工厂、无字面量）；仅将仍为旧值的点位改到 `0.17.0`，其它包版本不变。
- 文档口径检查：全文检索旧实现标识（hero 注入 marker、`data-phase="hero"`、`data-composer-seat`、`document.body` 常驻 holder、`list.current`、`ISessions.open`）在相关文档中零命中（历史归档 `docs/plans/**` 除外）。

**校验**：`node scripts/check-repo.mjs docs limits`（或等价门禁段）、`deps` 段与两包 `tests/version.spec.ts` 通过；两包版本点位均为 `0.17.0`；共享清单含前置常量；文档无冲突双口径。

## 数据模型

本特性无持久化数据模型变更；新增的内存状态与 props 适配如下。

### 领域与状态模型

```ts
type ManagerModalTarget = { readonly path: string }
// ManagerModalState 快照：null（关闭）或稳定的 ManagerModalTarget（打开）

interface HeroSessionBinding {
  sessionId: string
  cwd: string | undefined        // 读 sessions.list snapshot.byId[sessionId].cwd
  blank: boolean                 // 读 sessions.list snapshot.byId[sessionId].blank === true
  state: WorktreeSessionState    // store.stateOf(sessionId)
}
```

- 不变量：hero 面板的动作与展示只作用于槽传入的 `sessionId`；同一会话的 store 读写沿用既有以 `sessionId` 为键的分片，不跨会话污染。
- 不变量：`ManagerModalState` 任一时刻至多一个打开目标；关闭后再打开不保留旧组件内部残留请求（`WorktreeManagerModal` 挂载/卸载生命周期随目标 null 切换重置）。
- 不变量：`WorktreeManagerModal` 的 `cwd` 始终取打开目标的 `path`；`OpenInAppMenu` 解析仍为每次渲染惰性读取，缺席返回 `undefined`。

## 错误处理

### 错误策略

- 武装/解除失败：继续由 `arm*` 抛出既有本地化错误，`WorktreePanel` 捕获后写入 `notice` 并以既有 `title` 可见提示呈现，不产生未处理 Promise 拒绝。
- 管理弹窗数据请求失败：沿用 `WorktreeManagerModal` 内部 `opError` / `listError` / `hint` 状态与宿主动作确认流，不在 holder 层重复捕获或改写文案。
- 分叉失败/成功提示：前置规格 `fork-entry-actions` 的 `showError` / `showNotice` 已接宿主 `contextMenus.notify`，行为与文案键保持不变；本设计不新增捕获分支。
- 槽注册生命周期：所有注册放在 `ctx.effect` 回调内并返回 disposer；开关变化先释放旧注册再注册；卸载后再次挂载不产生重复 id 冲突或抛错。

### 监控

不新增日志通道或监控指标；沿用既有错误提示与测试断言。实机确认项失败按缺件记录，不虚报通过。

## 测试策略

### 单元测试

- 共享槽名：`slot-names.spec.ts` 断言两个新常量取值、前置 11 条既有常量（含 `CONTEXT_MENU_ICON_SLOT` 与 `CONVERSATION_INPUT_OVERLAY_SLOT`）仍可导入、两两不同总数为 13；版本测试与四处/五处点位断言两包均为阶段 11 目标 `0.17.0`。
- `ManagerModalState`：初始 `null`、open 返回稳定目标、close 归 `null`、重复 close 幂等、订阅/退订通知次数。
- `HeroArmingSlot`：以固定 `sessionId` 渲染，断言适配面收到相同 id；竖线元素存在且仅 aria-hidden；面板控件按既有条件显示（再调用既有 `panel.spec.tsx` 覆盖完整交互）。
- `ManagerModalHolder`：关闭态渲染 `null`；打开态渲染 `WorktreeManagerModal` 并出现 `role="dialog"`；调用 `onClose` 回调后状态关闭；`OpenInAppMenu` 懒解析缺席不报错；无 Toast 节点。
- `ForkEntryActions`：更新依赖替身后覆盖主路线与失败提示；删除退化创建/复用与回退用例；断言始终调用 `openWorkspace` 与传入的 `openSession`。

### 集成测试（组合根）

- `apply` 的 `slots.inject/register` 调用：hero 条目使用 `CONVERSATION_HERO_OPTIONS_SLOT`、id `worktree-arming-panel`、order `100`、locale `NS`、inject face；`showArmingPanel` 关→开→关重挂与卸载释放，连续翻转不重复注册。
- 管理弹窗条目使用 `SHELL_OVERLAY_SLOT`、id `worktree-manager-modal`、order `100`、locale `NS`、inject face；`openManagerFor` 写入状态后条目渲染弹窗；关闭后条目返回 `null`，底层元素点击监听可达（无阻断）；卸载后无残留注册。
- 会话绑定：构造 `sessions.list` 快照使 `retainedBy.mainView` 指向另一会话或无引用，渲染 hero 槽条目传入 `sessionId`，断言武装/解除命令发往传入会话的 `binding().session` 且 store 分片正确；原 `mountHeroArming` 捕获面板 props 的武装/复用/失败提示用例迁到 `panelPropsOf(sessionId, t)` 并保留断言强度。
- 旧分支清理：断言 `apply` 不读取 `list.current`、不调用 `sessions.open`/`sessions.create`；无 `document.body` 注入节点、无 `createRoot` 调用、无 `MutationObserver`；徽章仍按 `retainedBy.mainView` 解析当前会话；开关门控（含前置开关）保持。
- 降级登记：删除旧标记用例；`git-worktree-open-in-editor-menu` 与 `git-worktree-context-menus` 降级用例保持并指向实际行号；登记表仅维护数据行，最终收口以 `node scripts/check-repo.mjs degrade` 验收。
- 分叉贡献：构造点（`fork-entry-contribution.ts` 或前置实际位置）与 `client/index.ts` 同步去除可选 `uiWorkspace`/`sessions.create` 依赖，贡献测试的 notify 适配器断言保持。

### 端到端 / 实机确认

在真实 DSH 0.2.2-rc.2 及以上宿主中记录确认结果：
- 新建会话页 hero 右侧选项区显示武装面板，控件顺序/禁用/回填/复用/分支基准与既有行为一致；`showArmingPanel` 关闭后消失、重新开启恢复；无 hero DOM marker 节点。
- 工作区菜单「Worktree 管理」打开管理弹窗，弹窗位于所有列之上且不被裁切；Escape/关闭按钮/遮罩行为与宿主 Modal 语义一致；关闭后点击底层界面可达；再次打开正常。
- 分叉新会话/分叉会话成功与失败提示显示既有文案并在宿主提示层正常淡出；开关显隐与配置保存语义不变；卸载后无残留弹窗、提示、覆盖节点或监听。
- 若本机无法启动宿主，按 `MANUAL_VERIFY_REQUIRED` 记录缺件与承接方，不以单测宣称实机通过。

### 门禁与证据复用

- 仓库门禁九项（`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`）在最终验证中全部通过。
- 实现与集成验证任务运行除全量 `test` 外的八项（`pnpm lint`、`pnpm fmt:check`、`pnpm check:repo`、`pnpm check:standards`、`pnpm check:gate`、`pnpm check:git`、`pnpm typecheck`、`pnpm build`）并落盘；V1 6.1 唯一运行全量测试（根 `pnpm test`）并写入 `task-back/validate-full.md`，回执只展示不超过 40 行与退出码。
- 实现期各任务的包级测试只作该任务交付判据，不替代最终证据；V1/V2/V3 读同一份最终证据，仅当证据产生后代码再改动才重跑。

### 性能 / 负载

不新增轮询或网络请求；`ManagerModalState` 为纯内存通知；槽条目关闭态直接返回 `null`，不增加渲染树或阻止事件。

## 迁移策略

无持久化数据迁移。执行顺序：

1. 按 roadmap 顺序先完成并合并 `20261216-ui-context-menus`（共享槽名表去伪槽/加 `CONTEXT_MENU_ICON_SLOT` 后 10 条、三包 `0.17.0`、holder 去 Toast、`client/index.ts` 菜单贡献接线），再完成 `20261216-prompt-hub-overlay`（共享槽名追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 至 11 条并同步共享 tests/README/limits，共享与 git-worktree 版本保持 `0.17.0`）；两项均为本 spec 的前置，未到位不动工本 spec。
2. 在共享包 11 条基础上追加两个槽名常量与导出/测试（最终 13 条），保留前置常量与条目；版本保持/核对 `0.17.0`。
3. 在 `dsh-git-worktree` 实现 hero 槽适配、管理弹窗状态与 `shell.overlay` 条目、组合根接线与旧分支/退化清理；同步调整前置 `menu/fork-entry-contribution.ts` 的 `createForkEntryActions` 构造入参及分叉贡献测试。
4. 同步测试、limits/README、登记表数据行（按序合并、不改条款正文）与两包版本 lockstep（统一 `0.17.0` 核对）。
5. 按门禁证据复用约定：先运行除全量 `test` 外的类型检查/构建/仓库门禁八项，再由 V1 唯一运行全量测试，完成实机核对并记录证据。
6. 提交按仓内规范：跨包联合改动单分支单 PR，PR 一律 merge commit；非部署不推远端。

回滚触发：若实机发现宿主 `Modal` portal 与 `shell.overlay` 层级冲突无法通过条目层修正，停下重评设计并回退到未迁移状态（保留前置规格迁移成果）。
