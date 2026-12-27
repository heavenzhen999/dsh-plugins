# 设计文档

## Overview

**Purpose**：把 `dsh-prompt-hub` 的输入区词库浮层与删除确认弹窗迁到宿主公开能力上：浮层注册到 `conversation.input.overlay` 槽并由槽条目自身探针测量锚点，删除确认改用宿主 `Modal`，同时移除对 `[data-composer-card]`、` --dsh-composer-card-max-width` / `--dsh-chat-content-width` 的浮层定位依赖，并保持既有交互、视觉、文案与数据行为不变。

**Users**：在 DSH 中输入提示词的普通用户（关心浮层仍贴合输入框、焦点与删除确认可靠）与插件维护者（关心不再依赖宿主私有 DOM/CSS 变量）。

**Impact**：按钮从 `conversation.input.left` 保留原槽，面板从按钮组件内部拆出成为 `conversation.input.overlay` 槽成员；面板状态从进程级单例改为按会话隔离；删除确认的遮罩、焦点循环、Esc 与 portal 从插件自绘改为宿主 `Modal` 提供；剪藏选区的输入区排除行为保留但解除对锚点模块常量的依赖。

### Goals

- 浮层在 `conversation.input.overlay` 槽挂载，仍以 portal 到 `document.body` 的 fixed 浮层显示，宽度跟随输入框（≤2 px），贴近输入框上沿，视口内可滚动。
- 删除确认由宿主 `Modal` 渲染遮罩、焦点与对话框语义，保留既有标题/正文/按钮顺序/文案与关闭结果。
- 同一会话的按钮与浮层共享一份开放/过滤/表单状态；不同会话状态互不串扰。
- 共享包在本 spec 同批追加 `CONVERSATION_INPUT_OVERLAY_SLOT`（上游 `20261216-ui-context-menus` 迁移后 10 条槽名 → 本 spec 后 11 条），同步槽名测试、README 导出使用方清单、limits 槽名清单/计数与共享包四处版本 lockstep 到 `0.17.0`；不改上游产物、不提前加入后续 hero/shell 槽名、不引入 `0.18.0`。
- 移除浮层锚点私有选择器与 CSS 变量降级链；保留既有功能与剪藏选区排除行为，测试、limits 文档与版本 lockstep。

### Non-Goals

- 不修改宿主 `conversation.input.overlay` 槽、`Modal` 或 `useModalLayer` 的实现与声明。
- 不改词库 JSON 格式、CRUD 路由、存储位置、上游数据关系、AI 润色与其他提示词功能。
- 不改面板列表/标签/搜索/插入/覆盖/剪藏/配置开关/双语的业务语义，不做视觉重设计。
- 不改上游 `20261216-ui-context-menus` 的产物（共享清理后既有 10 条槽名）、后续 `20261216-git-worktree-hero-slot` 的 hero/shell 槽名常量（共享槽名 13 条状态）与其它插件包；共享包改动仅限本 spec 的槽名常量/导出、槽名测试、README 导出使用方清单、limits 槽名清单/计数与版本 lockstep。

## Boundary Commitments

### This Spec Owns

- `dsh-prompt-hub` 客户端装配：按钮槽条目、浮层槽条目、按会话的 `PanelSession` 绑定、开关门控下的双槽注册与释放。
- 浮层锚点测量（槽条目探针）、面板几何计算与 portal 渲染、浮层焦点循环、外点/Esc 关闭与回焦。
- 删除确认弹窗的宿主 `Modal` 接线、焦点交接、Esc/遮罩交互与面板自身外点/Esc 的让渡。
- `clip-action` 选区排除集合的去耦合（保留既有选择器与行为）。
- 共享包在 `20261216-ui-context-menus` 完成后按顺序追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'` 常量与 client 导出（上游迁移后既有 10 条 → 追加后总数 11 条），不改上游迁移后的既有 10 条槽名语义；同批更新 `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`（钉值并断言 11 条槽名两两不同）、`packages/dsh-plugin-shared/README.md` 导出使用方清单（登记消费包 `dsh-prompt-hub` 与消费文件）、`docs/limits/plugin-shared.md` 槽名清单/计数，并核对共享包四处版本 lockstep 为 `0.17.0`（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`；`src/version.ts` 仅版本工厂无字面量）。
- 该包相关单测/装配测试、`docs/limits/prompt-hub.md` 与版本 lockstep 点位。

### Out of Boundary

- 宿主槽与 `Modal` 组件本身的实现；其它插件对槽或共享包的使用；不承担 `20261216-ui-context-menus` 的共享清理（伪槽删除、`CONTEXT_MENU_ICON_SLOT` 等）与 `20261216-git-worktree-hero-slot` 的 hero/shell 槽名追加，不设 `0.18.0` 版本目标。
- 词库数据模型、存储、路由、协议、润色/剪藏业务规则；浮层视觉重设计或新的屏级界面结构。
- 对剪藏排除选择器的行为变更（仅确认并保留；若未来宿主公开替代，另立变迁）。
- 不改写 `20261113-prompt-hub` 的 requirements/design/tasks。

### Allowed Dependencies

- 宿主：`ctx.slots`（`conversation.input.left`、`conversation.input.overlay`）、会话标准 props（`sessionId`、`useInput`、`inputActions`）、可选 `ctx.conversation.input` 的 `focus` 能力，`@deepseek-ai/dsh-client-ui-primitives` 的 `Modal`。
- 共享与既有模块：`@heavenzhen999/dsh-plugin-shared/client` 槽名常量（前提：`20261216-ui-context-menus` 完成后槽名表为 10 条、`CONTEXT_MENU_ICON_SLOT` 已登记、伪槽已删）、`dsh-prompt-hub` 既有面板/表单/筛选/API 模块、React `createPortal`。
- 阶段约束：按 `roadmap.md` 阶段 11 的统一版本目标 `0.17.0`，`dsh-plugin-shared` 版本在 spec 1 从 `0.16.0` 升至 `0.17.0` 后，本 spec 保持并核对四处点位同为 `0.17.0`，不出现 `0.18.0`；共享槽名表与文档写面严格按 spec 1 → 本 spec → spec 2 顺序修改，不并行改同一共享文件。
- 禁止：新增依赖；在浮层定位/回焦路径查询宿主私有 DOM 标记或读取宿主内部 CSS 变量；在 `.tsx` 中执行槽注册调用（R-1-CL-SLOT-7）。

### Revalidation Triggers

- 宿主修改 `conversation.input.overlay` 的 scope/kind/容器布局或提供/取消公开测量契约。
- 宿主修改 `Modal` 的 props、`data-modal-autofocus`、`useModalLayer` 的 Esc/Tab/焦点恢复或 portal/层级契约。
- `dsh-plugin-shared` 的槽名常量清单导出形态变化、上游 `20261216-ui-context-menus` 未落地或清理后槽名数非 10 条、下游 `20261216-git-worktree-hero-slot` 提前写入 hero/shell 常量，或阶段 11 的统一版本目标不再是 `0.17.0`。
- 会话槽标准 props（`sessionId`/`useInput`/`inputActions`）或 `conversation.input.for(session)` 的 `focus` 能力变化。
- 剪藏选区排除选择器获得宿主公开替代，或 `[data-composer-card]` / `[data-composer-seat]` 被宿主移除。

## Architecture

### Existing Architecture Analysis

当前 `dsh-prompt-hub` 客户端在 `apply` 中建立 `createClientShares` 单例（单一 `PanelStateApi`），以 `attachGatedSlot` 把 `PromptHubLauncher` 注册到 `conversation.input.left`；启动按钮组件同时渲染 `PromptHubPanel`，面板通过 `createPanelAnchor()` 查询 `[data-composer-card]`、失败时读 CSS 变量降级，并用 `createPortal` 到 `document.body` 固定定位。删除确认是面板内的自绘遮罩 + `role="dialog" aria-modal="true"` 节点。

该形态的耦合点：按钮与面板共处一个 React 树导致无法分槽；面板状态无会话维度；锚点测量绑定宿主私有标记与变量；删除确认自管焦点/Esc/遮罩并与面板的 document 监听、键盘处理交织。保留的既有模式：纯 store + `useSyncExternalStore`、槽注册助手模块（只导出注册函数、无顶层副作用）、槽名共享常量、portal 到 `document.body` 的固定浮层。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Apply[client apply] --> Shares[ClientShares 会话装配]
    Apply --> Gate[按钮开关门控]
    Gate --> RegButton[registerPromptHubButton]
    Gate --> RegOverlay[registerPromptHubOverlay]
    RegButton --> LeftSlot[conversation.input.left]
    RegOverlay --> OverlaySlot[conversation.input.overlay]
    LeftSlot --> Launcher[PromptHubLauncher]
    OverlaySlot --> Overlay[PromptHubOverlay]
    Overlay --> Probe[测量探针 槽条目自身]
    Probe --> Anchor[PanelAnchorApi]
    Overlay --> Panel[PromptHubPanel]
    Launcher --> Session[PanelSession 按会话绑定]
    Overlay --> Session
    Session --> State[PanelStateApi 会话 UI 状态]
    Session --> Library[共享库快照]
    Session --> Trigger[触发按钮引用]
    Panel --> Anchor
    Panel --> Modal[宿主 Modal]
    Panel --> Portal[document.body fixed 浮层]
    Modal --> Layer[宿主遮罩 焦点 Esc ARIA]
    Clip[clip-action 剪藏排除] --> Selectors[自持排除选择器集合]
```

**Architecture Integration**

- 选定模式：扩展既有客户端装配的「槽条目 + 会话绑定 store + 展示组件」模式；采用宿主槽与宿主 `Modal`，不新增框架或通用抽象层。
- 领域/功能边界：槽注册助手只负责注册与注入会话绑定；`PromptHubLauncher` 只渲染入口按钮；`PromptHubOverlay` 负责探针与面板接线；`PromptHubPanel` 负责内容、几何、焦点/关闭与弹出确认的调用；`DeleteConfirmModal` 负责宿主 `Modal` 的形态与文案；`panel-state` 负责库快照共享与按会话 UI 状态；`panel-anchor` 只从探针元素测量；`clip-action` 自持排除集合。
- 保留的既有模式：`PanelStateApi` 的 getSnapshot/subscribe/写入动词形态；`register.ts` 纯助手与 fail-open；`attachGatedSlot` 开关门控；面板仍 `createPortal` 到 `document.body`。
- 新组件的理由：`PromptHubOverlay` 与 `DeleteConfirmModal` 是迁槽/迁宿主组件后的独立接线边界，便于单测与避免面板组件膨胀；`PanelSession`/共享库是在既有 `panel-state` 上增加会话隔离所必需的最小结构。
- Steering 符合度：类型显式、不使用 `any`；单一职责；槽名不写字面量；不写视觉取值到需求/任务；`.tsx` 不做槽注册。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React 18、TypeScript 5.7 | 槽组件、portal、表单/列表渲染 | 沿用现有依赖，无新增 |
| 宿主 UI 契约 | `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `Modal`；`ui-conversation` 槽声明 | 删除确认弹窗与浮层槽 | 宿主版本前缀 `>=0.2.2-rc.2` 已声明 |
| 共享包 | `@heavenzhen999/dsh-plugin-shared` workspace | 槽名常量统一出口与同批测试/使用方清单/limits/版本点位 | 在上游迁移后 10 条基础上追加 1 条（总数 11），同步槽名测试、README 导出使用方清单、limits 清单/计数与四处版本 lockstep（`0.17.0`，不设 `0.18.0`） |
| 构建 / 测试 | tsdown / vitest / oxlint / check:repo | 包测试、类型、门禁 | 遵循仓内既有配置 |

## File Structure Plan

### Directory Structure

```text
packages/
├── dsh-plugin-shared/
│   ├── src/client/
│   │   ├── contracts/slot-names.ts    # 追加第 11 条槽名常量 conversation.input.overlay
│   │   └── index.ts                   # 导出新增槽名常量
│   ├── tests/client/contracts/slot-names.spec.ts # 钉住新常量值并断言 11 条槽名两两不同
│   ├── tests/version.spec.ts          # 共享版本 lockstep 点位（0.17.0）
│   ├── README.md                      # 版本、槽名表条数与导出使用方清单登记
│   └── package.json                   # 共享版本 lockstep 点位（0.17.0）
├── dsh-prompt-hub/
    ├── src/client/
    │   ├── index.ts                   # ClientShares/PanelSession 装配类型、双槽注册与门控、剪藏装配
    │   ├── behaviors/
    │   │   ├── panel-state.ts         # 共享库快照 + 按会话 UI 状态工厂
    │   │   └── panel-anchor.ts        # 槽探针元素测量（无私有选择器/CSS 变量）
    │   └── panels/
    │       ├── register.ts            # 左槽按钮与浮层槽注册助手、会话回焦解析
    │       ├── prompt-hub-launcher.tsx # 仅入口按钮组件
    │       ├── prompt-hub-overlay.tsx  # 浮层槽条目：探针 + 面板接线
    │       ├── prompt-hub-overlay.module.css # 探针布局样式
    │       ├── prompt-hub-panel.tsx    # 面板几何/焦点/关闭与删除确认编排
    │       ├── prompt-hub-panel.module.css # 移除旧自绘弹窗样式，保留面板样式
    │       ├── delete-confirm-modal.tsx # 宿主 Modal headless 包装组件
    │       ├── delete-confirm-modal.module.css # 既有弹窗卡片版式样式
    │       └── clip-action.ts          # 自持 composer 排除选择器，保留选区行为
    ├── tests/
    │   ├── client/behaviors/panel-anchor.spec.ts # 探针测量与订阅
    │   ├── client/behaviors/panel-state.spec.ts  # 若新增会话状态用例
    │   ├── client/panels/prompt-hub-launcher.spec.tsx # 按钮、槽注册、会话注入
    │   ├── client/panels/prompt-hub-overlay.spec.tsx  # 新增：浮层槽注册、探针、挂载与隔离
    │   ├── client/panels/prompt-hub-panel.spec.tsx    # 面板几何、焦点、Modal 确认语义
    │   ├── client/panels/clip-action.spec.tsx         # 剪藏排除回归（夹具同步）
    │   ├── client/index.spec.ts        # 装配：双槽门控、会话隔离、开关
    │   └── stubs/ui-primitives.ts      # 新增宿主 Modal 忠实替身
    ├── docs/limits/prompt-hub.md       # 依赖面、降级与版本收口
    ├── README.md                       # 版本与功能描述收口
    ├── tests/version.spec.ts           # 版本断言 lockstep
    ├── package.json                    # 版本 lockstep
    └── src/version.ts                  # 版本常量 lockstep
```

> 共享包额外改动位于仓库根 `docs/limits/plugin-shared.md`（槽名清单/计数与版本点位），见修改文件清单。

### Modified Files

- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` — 在上游 `20261216-ui-context-menus` 迁移后的 10 条槽名基础上追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay' as const`；不改上游迁移后的既有 10 条槽名语义，追加后总数 11 条。
- `packages/dsh-plugin-shared/src/client/index.ts` — 在槽名 re-export 列表中加入新常量 `CONVERSATION_INPUT_OVERLAY_SLOT`。
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts` — 钉住 `CONVERSATION_INPUT_OVERLAY_SLOT` 取值并断言 11 条槽名两两不同，供 `R-2-CM-SHARE-4` 引用新导出。
- `packages/dsh-plugin-shared/README.md` — 版本头部更新为 `v0.17.0`；槽名常量表由上游清理后的 10 条口径更新为 11 条（加入 `CONVERSATION_INPUT_OVERLAY_SLOT`）；导出使用方清单新增该常量行，消费包登记 `dsh-prompt-hub`、消费文件登记 `packages/dsh-prompt-hub/src/client/components/panels/register.ts` 及实际导入处（消费包列与实际 import 等集）。
- `docs/limits/plugin-shared.md` — 版本头部更新为 `v0.17.0`；槽名清单/计数由 10 条更新为 11 条并加入 `CONVERSATION_INPUT_OVERLAY_SLOT`（保留上游清理后零消费槽与常量钉值的口径）。
- `packages/dsh-plugin-shared/package.json`、`packages/dsh-plugin-shared/tests/version.spec.ts` — 共享版本 lockstep 点位同为 `0.17.0`（与 `README.md`、`docs/limits/plugin-shared.md` 合计四处；`src/version.ts` 仅版本工厂、无版本字面量，不写入版本号；不设 `0.18.0`）。
- 共享包改动顺序：等 `20261216-ui-context-menus` 完成共享清理（10 条槽名，删伪槽、加 `CONTEXT_MENU_ICON_SLOT`）后执行；本 spec 收口后为 11 条，后续 `20261216-git-worktree-hero-slot` 追加 hero/shell 两常量到 13 条；本 spec 不改上游产物、不提前写入下游常量。
- `packages/dsh-prompt-hub/src/client/index.ts` — 定义并导出 `PanelSession` / `ClientShares`，`createClientShares` 改为共享库 + `sessionOf(sessionId)` 会话绑定与 `closeAllSessions()`；`apply` 用同一门控挂摘按钮槽与浮层槽（开关关闭时先卸载两槽并关闭所有会话的打开态），并让 `clip-action` 与 `refresh` 走新共享结构。
- `packages/dsh-prompt-hub/src/client/behaviors/panel-state.ts` — 从现有 `createPanelState` 抽出共享库快照投影，新增 `createPanelLibrary` 与按会话创建 `PanelStateApi` 的工厂；保留 standalone `createPanelState` 兼容既有直接驱动测试的形态（无库共享时私有库）。该模块不导入 `panels/entry-form.tsx` 的类型，不承担 `PanelSession` 定义（避免 behaviors 依赖 UI 层）。
- `packages/dsh-prompt-hub/src/client/behaviors/panel-anchor.ts` — 重写为槽探针测量；删除 `COMPOSER_CARD_SELECTOR`、CSS 变量读取、`PanelAnchorSource` 与降级链。
- `packages/dsh-prompt-hub/src/client/components/panels/register.ts` — 按钮注册注入会话绑定；新增 `registerPromptHubOverlay` 注册 `conversation.input.overlay`；`resolveReturnFocus` 去掉私有选择器回退，改用宿主 `focus` 或触发按钮。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx` — 仅保留入口按钮（state、t、trigger 绑定、开合切换、`aria-*`）；移除面板渲染、草稿/表单/删除面与锚点持有。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx` — 移除 viewport/CSS 变量兜底与无几何渲染；接入 `DeleteConfirmModal`；调整 Esc/外点/焦点归属；保留全部列表/筛选/插入/覆盖/表单/错误行为与测试标识。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css` — 删除 `.modalBackdrop`、`.modal`、`.modalText`、`.modalActions`；面板其余样式不动。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts` — 不再从 `panel-anchor.ts` 导入 `COMPOSER_CARD_SELECTOR`；自持 `COMPOSER_CARD_EXCLUSION_SELECTOR`（`[data-composer-card]`）与 `COMPOSER_SEAT_SELECTOR`（`[data-composer-seat]`），排除逻辑不变。
- `packages/dsh-prompt-hub/tests/**` — 夹具与断言随探针、宿主 Modal、会话绑定调整；新增剪藏/会话/Modal 回归。
- `docs/limits/prompt-hub.md`、`README.md`、`tests/version.spec.ts`、`package.json`、`src/version.ts` — 依赖面/降级说明与五处版本 lockstep（目标 `0.17.0`；`src/version.ts` 为版本常量 `definePluginVersion` 字面量点位）。

## System Flows

```mermaid
sequenceDiagram
    participant U as 用户
    participant L as PromptHubLauncher
    participant S as PanelSession 状态
    participant O as PromptHubOverlay
    participant P as PromptHubPanel
    participant M as 宿主 Modal
    U->>L: 点击 提示词 按钮
    L->>S: setOpen(true)
    S-->>O: 状态订阅通知
    O->>P: open 渲染，探针 rect 测量
    P->>P: 聚焦搜索框，portal 到 body
    U->>P: 点击条目删除
    P->>P: 先聚焦触发按钮，pendingDelete 置位
    P->>M: 打开 headless Modal，取消钮 data-modal-autofocus
    M->>M: 捕获原焦点为删除按钮，落焦取消，Esc/Tab 归 Modal
    U->>M: Esc 或点击遮罩
    M->>P: onClose 取消，恢复焦点到删除按钮
    P->>P: 未删除，面板保持打开
    U->>P: 再按 Esc
    P->>S: setOpen(false)，回调宿主 focus 或触发按钮
```

**流程决策**：删除弹窗打开期间，面板的 document 外点关闭与 Esc 处理暂停，由宿主 `Modal` 独占 Esc 与遮罩；取消/确认后弹窗关闭，宿主把焦点还给原删除按钮；确认删除成功后条目行随词库刷新移除，面板再把焦点交给相邻条目的「删除」按钮（下一条目优先，其次上一条目；列表已空时交给搜索框）；随后面板再处理自己的外点/Esc。按钮开关关闭时同一门控先卸载两个槽条目并调用 `closeAllSessions()` 清掉打开态，重开时浮层保持收起；插件卸载时槽注册与会话绑定随 `apply` 释放。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 点击按钮在同会话输入框正上方展开 | PromptHubLauncher, PromptHubOverlay, PromptHubPanel | PromptHubSession, PanelAnchorApi | 展开流程 |
| 1.2 | 宽度与输入框一致（≤2 px）并跟随变化 | PromptHubOverlay, PromptHubPanel, panel-anchor | PanelAnchorApi.measure/subscribe | 探针测量与订阅 |
| 1.3 | 位置随输入框变化持续更新 | panel-anchor, PromptHubPanel | PanelAnchorApi.subscribe | 探针测量与订阅 |
| 1.4 | 超出可用高度时内部滚动不遮挡输入框 | PromptHubPanel, panel CSS | PanelPlacement | 面板几何 |
| 1.5 | 独立浮层不被裁切、显示在卡片之上且保持 dialog 语义 | PromptHubPanel, PromptHubOverlay | PromptHubPanelProps | portal 到 body |
| 2.1 | 仅用公开槽上下文/测量契约，不查私有标记与 CSS 变量 | panel-anchor, PromptHubOverlay | PanelAnchorApi | 探针测量 |
| 2.2 | 宿主改内部 DOM/CSS 变量仍正确定位 | panel-anchor | PanelAnchorApi | 探针测量 |
| 2.3 | 无有效几何不渲染错位浮层不抛错 | PromptHubOverlay, PromptHubPanel | PanelPlacement null | 无几何分支 |
| 2.4 | 不保留锚点私有选择器/CSS 变量降级链 | panel-anchor, PromptHubPanel | PanelAnchorApi | 静态检查 |
| 3.1 | 按会话隔离打开与过滤状态 | panel-state, ClientShares | sessionOf(sessionId) | 会话装配 |
| 3.2 | 切换会话不串浮层与过滤状态 | panel-state, ClientShares | PanelSession | 会话切换 |
| 3.3 | 按钮与浮层共享同一会话开放状态 | PromptHubLauncher, PromptHubOverlay | PromptHubSession | 展开流程 |
| 3.4 | 关闭浮层时按钮展开状态同步 | PromptHubLauncher, panel-state | PanelStateApi.setOpen | 关闭流程 |
| 4.1 | 展开聚焦搜索框并支持 Tab 循环 | PromptHubPanel | PromptHubPanelProps | 焦点循环 |
| 4.2 | Esc 关闭并从宿主公开面回焦输入框 | PromptHubPanel, resolveReturnFocus | PromptHubSession | 关闭流程 |
| 4.3 | 外点或再点按钮关闭且不改草稿 | PromptHubPanel, PromptHubLauncher | PanelStateApi.setOpen | 外点关闭 |
| 4.4 | 删除弹窗未开时 Esc 直接关浮层 | PromptHubPanel, DeleteConfirmModal | pendingDelete 分支 | 关闭流程 |
| 5.1 | 删除确认由宿主 Modal 提供遮罩/焦点/ARIA，保留文案与按钮顺序 | DeleteConfirmModal, PromptHubPanel | DeleteConfirmModalProps | 删除流程 |
| 5.2 | 打开落焦取消、Tab 限制在弹窗内 | DeleteConfirmModal | Modal props, data-modal-autofocus | 删除流程 |
| 5.3 | Esc 只关弹窗不关浮层，二次 Esc 关浮层 | DeleteConfirmModal, PromptHubPanel | Modal.onClose / 面板暂停 | 删除流程 |
| 5.4 | 点击遮罩等同取消、不删除 | DeleteConfirmModal | Modal.onClose | 删除流程 |
| 5.5 | 取消或删除失败回原删除按钮；确认删除且行移除后落到相邻删除按钮/搜索框 | PromptHubPanel, 宿主 useModalLayer | 触发聚焦 + Modal 恢复 + 删除后焦点交接 | 删除流程 |
| 5.6 | 确认删除沿用移除、不可恢复与失败提示 | PromptHubPanel, ClientShares | PanelSession.deleteEntry | 删除流程 |
| 5.7 | 删除确认与覆盖确认互斥 | PromptHubPanel | pendingDelete/pendingOverwrite | 删除流程 |
| 6.1 | 聊天区选中文字仍可剪藏 | clip-action | createClipAction | 剪藏回归 |
| 6.2 | 输入区/浮层/弹窗内选中不触发剪藏 | clip-action, prompt-hub 面标记 | excluded selectors | 剪藏回归 |
| 6.3 | 移除锚点代码不得使剪藏排除失效 | clip-action | 自持排除选择器 | 剪藏回归 |
| 6.4 | 截断 8000 与无选区不建档 | clip-action-capture, clip-action | 既有剪藏流程 | 剪藏回归 |
| 7.1 | 搜索/标签/空态/插入/覆盖/表单语义不变 | PromptHubPanel, entry-form, filter | 既有 props 契约 | 既有流程 |
| 7.2 | 配置开关实时挂摘按钮并同步隐藏/恢复浮层 | attachGatedSlot, register.ts, ClientShares | register gating, closeAllSessions | 开关门控 |
| 7.3 | 中英文案与新增可访问名走字典 | i18n, DeleteConfirmModal | t / 既有键 | 文案复用 |
| 7.4 | 词库 JSON 读写与降级行为不变 | behaviors/api.ts, store.ts, ClientShares | PromptHubApi | 数据面回归 |
| 7.5 | limits 文档与版本 lockstep | docs/limits/prompt-hub.md, README.md, tests/version.spec.ts, package.json, src/version.ts | 版本常量（0.17.0） | 发布收口 |
| 8.1 | 共享包上游 10 条基础上追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 达 11 条并从 client 导出 | dsh-plugin-shared 槽名常量与同批收口 | slot-names.ts / client/index.ts | 共享包同批收口 |
| 8.2 | 同批更新共享槽名测试、README 使用方清单与 limits 清单/计数 | dsh-plugin-shared 槽名常量与同批收口 | slot-names.spec.ts / README 导出使用方清单 | 共享包同批收口 |
| 8.3 | 共享包四处版本 lockstep 同为 0.17.0，不设 0.18.0 | dsh-plugin-shared 槽名常量与同批收口 | 共享版本四处点位 | 发布收口 |
| 8.4 | 收口后共享槽名 11 条且不改上游/下游产物 | dsh-plugin-shared 槽名常量与同批收口 | 上下游顺序与边界 | 共享包顺序收口 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| ClientShares / PanelSession | 装配 | 按会话绑定状态、触发引用与保存/删除动词 | 3.1–3.4, 7.2, 7.4 | api, panel-state (P0) | State |
| panel-state 共享库投影 | 状态 | 共享词库快照 + 按会话 UI 状态 | 3.1–3.4, 7.1 | 无 | State |
| panel-anchor | 行为 | 从槽探针测量锚点并订阅变化 | 1.2–1.3, 2.1–2.4 | ResizeObserver (P0) | Service |
| register.ts | 装配 | 注册按钮/浮层槽条目、注入会话绑定与回焦 | 2.1, 3.3, 4.2, 7.2 | ctx.slots, shared constant (P0) | Service |
| PromptHubLauncher | UI | 仅渲染提示词入口按钮 | 1.1, 3.3–3.4, 4.3, 7.2 | PanelStateApi (P0) | State |
| PromptHubOverlay | UI | 槽探针 + 面板接线与草稿标准 props 适配 | 1.1–1.2, 2.1, 2.3, 3.3 | panel-anchor, PromptHubPanel (P0) | State |
| PromptHubPanel | UI | 内容、几何、焦点/外点/Esc 与删除编排 | 1.1–1.5, 2.3, 3.4, 4.1–4.4, 5.1–5.7, 7.1 | Modal, anchor, state (P0) | State |
| DeleteConfirmModal | UI | 宿主 Modal headless 包装与既有文案/按钮 | 5.1–5.5, 7.3 | 宿主 Modal (P0) | State |
| clip-action | 行为 | 选区剪藏与输入区排除（自持选择器） | 6.1–6.4 | 既有 DOM 选择器 (P0) | Service |
| dsh-plugin-shared 槽名常量与同批收口 | 共享包 | 追加第 11 条槽名并同批测试/使用方清单/limits/版本 lockstep | 8.1, 8.2, 8.3, 8.4 | 上游 spec 1 清理后槽名表 (P0) | State |

### 共享包层

#### dsh-plugin-shared 槽名常量与同批收口

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `20261216-ui-context-menus` 清理后的 10 条槽名基础上追加 `CONVERSATION_INPUT_OVERLAY_SLOT`，并同批提供测试、使用方清单、limits 清单/计数与共享版本 lockstep 证据 |
| Requirements | 8.1, 8.2, 8.3, 8.4 |

**Responsibilities & Constraints**

- `slot-names.ts` 追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay' as const`；不回改上游迁移后的既有 10 条槽名语义；`client/index.ts` 在槽名 re-export 列表导出新常量。
- 上游顺序前提：`20261216-ui-context-menus` 完成清理后槽名表为 10 条（伪槽 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 已删、`CONTEXT_MENU_ICON_SLOT` 已加）；本 spec 完成后为 11 条；下游 `20261216-git-worktree-hero-slot` 追加 hero/shell 后为 13 条。三个 spec 的顺序维护、不并行修改共享槽名文件。
- `tests/client/contracts/slot-names.spec.ts` 钉值并断言 11 条槽名两两不同；`README.md` 导出使用方清单登记 `CONVERSATION_INPUT_OVERLAY_SLOT` 的消费包 `dsh-prompt-hub` 与消费文件（`packages/dsh-prompt-hub/src/client/components/panels/register.ts` 及实际导入处，消费包列与实际 import 等集以通过 `R-2-CM-SHARE-4`）；`docs/limits/plugin-shared.md` 槽名清单/计数更新为 11 条。
- 共享包版本 lockstep 四处点位：`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`，同为 `0.17.0`；`src/version.ts` 仅版本工厂、无字面量，不改写版本字面量；不设 `0.18.0`。
- 不改 `20261216-ui-context-menus` 产物，不改其它共享导出、共享组件与两个消费包的菜单实现。

**Implementation Notes**

- 校验：`pnpm -C packages/dsh-plugin-shared test`、`pnpm -C packages/dsh-plugin-shared typecheck`、`node scripts/check-repo.mjs` 的 share/deps/spec/docs 相关段（含 `R-2-CM-SHARE-4` 零违规）；核对槽名表/测试/README/limits 均呈 11 条口径且共享版本四处同为 `0.17.0`。
- 风险：若共享清理未落地就提前追加，会把槽名计数与使用方清单不一致带进共享包；实现前置检查上游 spec 1 已完成且槽名表为 10 条，不满足则停下报告 blocker。

### 装配与状态层

#### ClientShares / PanelSession

| 字段 | 细节 |
| --- | --- |
| Intent | 为每个会话提供同一份 UI 状态、触发按钮引用与绑定该会话的保存/删除动作 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 7.2, 7.4 |

**Responsibilities & Constraints**

- `sessionOf(sessionId)` 惰性创建并缓存 `PanelSession`；不同 sessionId 的 `open/filter/form` 独立；共享库快照（`entries`/`degraded`）由所有会话共同读取，`refresh()` 只写一份。
- `PanelSession.saveEntry`/`deleteEntry` 成功或 `not-found` 时只清理**该会话**的 `form`；失败回可读错误键，不伪造成功。
- 缓存随 `apply` 生命周期存在；插件卸载/重载重建 shares 即释放，不做跨 reload 持久化。
- `closeAllSessions()` 遍历已创建的会话状态调用 `setOpen(false)`（沿用关闭清表单目标的既有语义）；仅在按钮开关关闭的卸载路径调用，保证开关重开后浮层不会自行弹出，同时不因会话切换清空其它会话状态。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [✓]

##### Service Interface

```typescript
export interface PanelTriggerRef {
  current: HTMLElement | null
}

export interface PanelSession {
  readonly sessionId: string
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
  saveEntry(draft: PromptFormDraft, entry: PromptEntry | null): Promise<EntrySaveResult>
  deleteEntry(entry: PromptEntry): Promise<EntryDeleteResult>
}

export interface ClientShares {
  readonly api: PromptHubApi
  readonly t: (key: PromptHubKey) => string
  sessionOf(sessionId: string): PanelSession
  closeAllSessions(): void
  refresh(): Promise<void>
}
```

`PanelStateApi` 保持既有接口（`getSnapshot/subscribe/setOpen/setQuery/toggleTag/clearFilter/setForm/setEntries`）；按会话状态由 `panel-state.ts` 的工厂 `createSessionPanelState(library)` 创建，`getSnapshot()` 投影共享库快照为 `entries/degraded`，`setEntries` 委托共享库写入；`createPanelLibrary()` 提供共享库 `read/subscribe/write`。`createPanelState()` 无参调用仍返回独立状态，供既有直接驱动测试使用。`PanelSession` 定义在装配层 `client/index.ts`。

#### panel-anchor

| 字段 | 细节 |
| --- | --- |
| Intent | 以槽条目探针矩形作为唯一锚点来源，移除私有 DOM 查询与 CSS 变量降级 |
| Requirements | 1.2, 1.3, 2.1, 2.2, 2.3, 2.4 |

**Responsibilities & Constraints**

- `measure()` 读取目标元素的 `getBoundingClientRect()`：元素不存在、宽 ≤0 或数值非有限时返回 `null`；否则返回 `{ left, width, top }`。
- `subscribe(listener)` 在目标元素尺寸变化（`ResizeObserver`，观察目标与其父容器）、窗口 resize 与捕获阶段 scroll 时合帧（rAF）回调当前矩形；不得查询 `document` 的 `[data-composer-card]` 或读取任何 CSS 变量。
- 不缓存测量元素到跨会话；每个 `PromptHubOverlay` 实例绑定自身探针 ref。

**Contracts**：Service [✓] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
export interface PanelAnchorRect {
  readonly left: number
  readonly width: number
  readonly top: number
}

export interface PanelAnchorTarget {
  readonly current: HTMLElement | null
}

export interface PanelAnchorApi {
  measure(): PanelAnchorRect | null
  subscribe(listener: (rect: PanelAnchorRect | null) => void): () => void
}

export function createPanelAnchor(target: PanelAnchorTarget): PanelAnchorApi
```

**Implementation Notes**

- 集成：探针节点由 `PromptHubOverlay` 渲染在槽条目内、宽度 100%、高度 0、`pointer-events: none`、`aria-hidden`，保持布局参与以获得卡片宽/左缘/上沿；不要用 `display:none` 或 `visibility:hidden`。
- 校验：单测断言缺失/零宽返回 `null`、rect 透传、resize/scroll 触发回调、退订后不再触发、源文件不出现私有选择器/变量名。
- 风险：父容器布局若在真实宿主与已安装包间有差异（见 `research.md` 6.4），实现后实测探针 rect；如需调整只改探针布局，不改测源契约。

### UI 层

#### register.ts（槽注册助手）

| 字段 | 细节 |
| --- | --- |
| Intent | 把按钮与浮层分别注册到宿主公开槽，并注入会话绑定的 props |
| Requirements | 2.1, 3.3, 4.2, 7.2 |

**Contracts**：Service [✓] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
export interface PromptHubRegistrationShares {
  readonly t: (key: PromptHubKey) => string
  sessionOf(sessionId: string): PanelSession
}

export function registerPromptHubButton(
  ctx: PromptHubSlotContext,
  shares: PromptHubRegistrationShares,
): () => void

export function registerPromptHubOverlay(
  ctx: PromptHubSlotContext,
  shares: PromptHubRegistrationShares,
): () => void

export function resolveReturnFocus(
  ctx: PromptHubSlotContext,
  sessionId: string,
  trigger: PanelTriggerRef,
): () => void
```

- 按钮注册沿用 `CONVERSATION_INPUT_LEFT_SLOT`、`id = 'prompt-hub'`、`order = 12`、`locale = NS`；浮层注册使用共享常量 `CONVERSATION_INPUT_OVERLAY_SLOT`、`id = 'prompt-hub-overlay'`、`order = 12`、`locale = NS`。
- 两个条目的 `inject: (sessionId) =>` 都取 `shares.sessionOf(sessionId)`，注入 `{ state, trigger, saveEntry, deleteEntry, onReturnFocus }`（按条目组件 props 需要裁剪）；`inject` 在每次会话解析时调用，不跨会话复用绑定对象给错会话。
- `resolveReturnFocus` 先调用宿主 `ctx.conversation?.input?.for(actx)?.focus?.()`（绑定对象 `call`），不可用时 `trigger.current?.focus()`；不抛错、不查询输入框 DOM。槽上下文的 `sessions` / `conversation` 用 getter 在每次回焦时经 `optionalService` 惰性读取，不在 `apply` 时快照——客户端插件可能先于宿主激活这两个服务，快照会把 undefined 永久钉死。
- 注册助手只在函数体内访问 `ctx.slots`；缺槽或注册失败遵循既有 fail-open/现有 helper 行为；不得在 `.tsx` 中调用 slots。

#### PromptHubLauncher

| 字段 | 细节 |
| --- | --- |
| Intent | 输入框左侧的「提示词」入口按钮，仅表达并切换当前会话的开放状态 |
| Requirements | 1.1, 3.3, 3.4, 4.3, 7.2 |

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [✓]

```typescript
export interface PromptHubLauncherProps {
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
  readonly t?: (key: PromptHubKey) => string
}
```

- 按钮保留 `aria-haspopup="dialog"`、`aria-expanded={snapshot.open}`、`aria-label`、`data-testid="prompt-hub-launcher"` 与现有图标/文案类。
- ref 回调在挂载时写 `trigger.current = button`，卸载时仅当仍指向自身才清 `null`；点击只 `state.setOpen(!snapshot.open)`。
- 不渲染面板，不读取草稿/锚点，不做焦点回退。

#### PromptHubOverlay

| 字段 | 细节 |
| --- | --- |
| Intent | `conversation.input.overlay` 槽成员：渲染测量探针，并把宿主标准输入面与会话绑定接到面板 |
| Requirements | 1.1, 1.2, 2.1, 2.3, 3.3 |

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [✓]

```typescript
export interface PromptHubOverlayInjected {
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
  readonly saveEntry: PanelSession['saveEntry']
  readonly deleteEntry: PanelSession['deleteEntry']
  readonly onReturnFocus: () => void
}

export interface PromptHubOverlayProps extends PromptHubOverlayInjected {
  readonly t?: (key: string) => string
  readonly useInput?: (selector: (state: { readonly draft: string }) => string) => string
  readonly inputActions?: Partial<PromptDraftActions>
}
```

- 组件内部持有 `probeRef = useRef<HTMLElement | null>(null)` 与 `anchor = useMemo(() => createPanelAnchor(probeRef), [])`（或 `useState` 稳定实例）。
- 草稿面沿用既有适配：`useInput` 有则取实时草稿，否则装配面空串兜底；`inputActions` 与装配面默认动词合并后传给面板。
- 探针节点独立渲染在面板之外；`PromptHubPanel` 由该组件以 props 渲染（面板内部自行 portal 到 body）。
- 接收会话 `t`：`t ?? identityTranslate`，语言切换随平台重渲染。

#### PromptHubPanel

| 字段 | 细节 |
| --- | --- |
| Intent | 维护面板内容展示、几何、焦点循环/关闭，以及删除确认与覆盖互斥 |
| Requirements | 1.1–1.5, 2.3, 3.4, 4.1–4.4, 5.1–5.7, 7.1 |

**Responsibilities & Constraints**

- 几何：`panelPlacement(rect, viewport)` 仅在 `rect !== null` 时返回 `{ kind: 'anchor', style }`；无几何或 `!open` 返回 `null`（不渲染 portal/面板）。移除 `CHAT_CONTENT_WIDTH_VARIABLE`、`readChatContentWidth`、viewport 兜底与 `source` 分支。
- 面板根仍 portal 到 `document.body`、`data-prompt-hub-surface`、`data-panel-placement="anchor"`、`role="dialog"`、`aria-modal="false"`、可读 `aria-label`。
- 打开时聚焦搜索框；Tab/Shift+Tab 焦点循环保持不变。`handleKeyDown` 在 `pendingDelete !== null` 时立即返回、不调用 `preventDefault()`：宿主 `Modal` 的 portal 内容在 React 树上仍是面板子节点，其 Esc/Tab 会经 React portal 冒泡到面板的 `onKeyDown`，必须整体让给宿主 `useModalLayer` 的 Esc 与 Tab 所有权；`pendingDelete === null` 时 Esc 关闭并 `onReturnFocus()`。
- 外点：document 冒泡监听排除面板自身与 `trigger.current`；当 `pendingDelete !== null` 时挂起外点关闭（不调用 `setOpen(false)`），让宿主 `Modal` 的遮罩/弹窗独占交互。遮罩点击关闭弹窗的同一次 click 仍会继续冒泡到 document：`cancelDelete`/`confirmDelete` 同步置位 `suppressOutsideCloseRef`，面板外点监听见到该标记直接忽略，标记在下一个宏任务（`setTimeout(..., 0)`）复位，避免因 effect 重挂时序把「取消弹窗」误判为「外点关面板」；弹窗关闭后的下一次外点恢复关闭能力。
- 删除编排：`requestDelete(entry, trigger)` 先 `setPendingOverwrite(null)`、记录触发引用并同步聚焦触发按钮（保证宿主 Modal 捕获原焦点），再 `setPendingDelete(entry.id)`；`pendingDeleteEntry` 仍按当前 entries 现查。面板渲染 `<DeleteConfirmModal open={pendingDeleteEntry !== null} ... onCancel={cancelDelete} onConfirm={() => confirmDelete(pendingDeleteEntry)} />`。
- `cancelDelete` 仅 `setPendingDelete(null)`；`confirmDelete` 先 `setPendingDelete(null)` 再调用该会话 `deleteEntry(entry)`，失败 `setNotice(t(error.key))`；不再显式 `deleteCancelRef.focus()` 或 `deleteTriggerRef.focus()`（取消与删除失败的焦点恢复归宿主 Modal；确认删除时先按当前 entries 记下下一条目优先、上一条目兜底的相邻 id，等 entries 不再含被删条目后由面板 effect 把焦点落到相邻条目的「删除」按钮，没有则落搜索框，作为宿主还原目标随行卸载时的兜底）。
- 覆盖确认、新建/编辑、搜索/标签/空态/降级/插入/覆盖/回焦逻辑与测试标识保持不变；删除与覆盖互斥保持。

#### DeleteConfirmModal

| 字段 | 细节 |
| --- | --- |
| Intent | 用宿主 `Modal` 的 headless 形态承载现有删除确认的文案、按钮与版式 |
| Requirements | 5.1, 5.2, 5.3, 5.4, 5.5, 7.3 |

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
export interface DeleteConfirmModalProps {
  readonly open: boolean
  readonly title: string
  readonly message: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly onCancel: () => void
  readonly onConfirm: () => void
}
```

- 渲染：

```tsx
<Modal open={open} onClose={onCancel} title={title} headless className={css.dialog}>
  <p className={css.text} data-testid="prompt-hub-delete-confirm-text">{message}</p>
  <div className={css.actions}>
    <button type="button" className={`${css.action} ${css.danger}`} data-testid="prompt-hub-delete-confirm" onClick={onConfirm}>{confirmLabel}</button>
    <button type="button" className={css.action} data-testid="prompt-hub-delete-cancel" data-modal-autofocus onClick={onCancel}>{cancelLabel}</button>
  </div>
</Modal>
```

- `title`/`message`/按钮文案由面板从既有 `KEY.panelDelete` / `KEY.formDeleteConfirm` / `KEY.formCancel` 取出，不新增文案键；按钮顺序保持「删除」在前、「取消」在后；`data-modal-autofocus` 标在「取消」上，依赖宿主 `useModalLayer` 将初始焦点落到取消而非首个可聚焦的删除钮。
- 样式在新 `delete-confirm-modal.module.css` 中以既有 token 还原卡片几何（最大宽 320 px、内边距 12 px、间距 10 px、边框/圆角/背景/阴影与旧 `.modal` 一致）；遮罩与居中层由宿主 `Modal` 提供；不再渲染自绘 `modalBackdrop`。
- 遮罩点击与 Esc 均走宿主 `onClose -> onCancel`；面板自身不写 dialog ARIA 节点。
- 宿主 `Modal` 的 `useModalLayer` 负责焦点还原；面板须在打开前聚焦触发删除按钮，使还原目标确定为该按钮。确认删除成功后该按钮随行移除，焦点交接由面板 effect 在词库刷新后完成。

#### clip-action

- 保留 `[data-conversation-scroll]` 选区判根与 `[data-composer-seat]`、`[data-composer-card]`、插件面标记的排除；两个 composer 选择器改为本模块自持常量，不再依赖 `panel-anchor.ts`。
- 不改 `selectionchange` 监听、选区矩形取法、8000 字符截断、无选区不显示与 toast 流程；相关测试继续覆盖输入区/面板/浮层内不触发与聊天区触发。

## Data Models

本功能不改变词库数据结构或持久化模型。新增运行时状态模型：

```typescript
/** 共享库快照：所有会话读取同一份词库数据。 */
export interface PanelLibrarySnapshot {
  readonly entries: readonly PromptEntry[]
  readonly degraded: PromptHubDegrade | null
}

/** 会话绑定的 UI 状态 + 触发引用 + 保存/删除动作。 */
export interface PanelSession {
  readonly sessionId: string
  readonly state: PanelStateApi
  readonly trigger: PanelTriggerRef
  saveEntry(draft: PromptFormDraft, entry: PromptEntry | null): Promise<EntrySaveResult>
  deleteEntry(entry: PromptEntry): Promise<EntryDeleteResult>
}
```

- 隔离边界：`open/filter/form` 属于会话；`entries/degraded` 属于共享库；切换会话仅切换读取哪份会话状态，不复制库数据、不迁移 UI 状态。
- 无新持久化、无 schema 迁移、无网络协议变化。

## Error Handling

### Error Strategy

- 锚点不可用（探针未挂载/宽 0）：`measure()` 返回 `null`，面板不渲染且不抛错；有效几何恢复后由订阅重绘。
- 宿主回焦能力缺失：`resolveReturnFocus` 回退聚焦当前会话触发按钮；仍无触发按钮则安全空操作。
- 删除失败：沿用既有路径——关闭弹窗后调用 API，失败把字典错误键写入面板提示位；不伪造成功，不自动重删。
- 词库读取失败/缺文件/损坏：保持 `createClientShares.refresh` 既有降级快照写入共享库，所有会话看到同一降级态；不改变 `api.ts`/`store.ts` 行为。
- 宿主 Modal 关闭回调（Esc/遮罩）幂等：重复 `onCancel` 只清 `pendingDelete`，不进删除 API。

### Monitoring

无新增监控面；沿用现有提示位、测试断言与 `pnpm check:all` 门禁。

## Testing Strategy

- **单元测试（行为/状态）**：
  - `panel-anchor`：目标元素 rect 透传、缺失/零宽返回 `null`、resize/scroll 订阅合帧与退订、源码不含私有选择器/CSS 变量。
  - `panel-state`：共享库写入被多个会话状态同时读到；两会话 `open/query/tags/form` 互不影响；standalone `createPanelState` 既有契约不回归。
  - `ClientShares.sessionOf`：同 id 返回同一实例、不同 id 隔离；`saveEntry/deleteEntry` 只清理对应会话 form；失败错误键保持。
- **组件测试**：
  - `PromptHubLauncher`：仅渲染按钮、`aria-expanded` 随状态、点击切换、写触发引用。
  - `PromptHubOverlay`：测量探针节点存在且保持布局（非 display none）、面板经 portal 挂到 body、打开聚焦搜索框、草稿 props 适配。
  - `PromptHubPanel`：无几何返回空；面板同宽/定位/内部滚动与焦点循环回归；`aria-modal=false` 与可读名保留；删除弹窗打开期间面板 `onKeyDown` 不拦截/不 `preventDefault` 来自 Modal 的 Esc 与 Tab（含宿主 Tab 循环回到弹窗内）。
  - `DeleteConfirmModal` 与面板删除流（宿主 `Modal` 忠实替身）：role dialog/aria-modal true/可读名、取消默认焦点、按钮顺序与文案、Esc 只关弹窗不关面板（二次 Esc 关面板）、遮罩取消不删除、点击弹窗/遮罩的同一次 click 不连带关面板（含 effect 重挂时序）、取消/删除失败后焦点回删除按钮、确认删除成功且行移除后焦点落相邻条目删除按钮（空列表落搜索框）、确认调用删除失败提示、覆盖与删除互斥。
- **装配 / 集成测试**：
  - `apply` 同时注册 `conversation.input.left` 与 `conversation.input.overlay`（id/order/常量）、按钮开关关闭同时卸载两个槽、重开恢复；会话切换状态隔离；旧上游按钮 order 10/11 与本包 12 不重叠。
  - 剪藏回归：聊天选区显示入口；输入区、词库浮层、删除弹窗内选区不显示；8000 截断与无选区不建档。
- **回归命令**：`pnpm -C packages/dsh-prompt-hub test`、`pnpm -C packages/dsh-prompt-hub typecheck`、`pnpm -C packages/dsh-plugin-shared test`、`pnpm -C packages/dsh-plugin-shared typecheck`、`pnpm check:repo`；提交前 `pnpm check:all`（输出落盘、≤40 行且带退出码）。共享包槽名测试须断言 11 条槽名两两不同与新常量取值；`node scripts/check-repo.mjs` 须无 `R-2-CM-SHARE-4` 报错且共享版本四处点位均为 `0.17.0`。
- **人工/E2E 验证点（宿主不可单测路径）**：真实宿主中浮层同宽贴合、滚动/缩放跟随、删除弹窗 Esc 两段顺序、遮罩取消与焦点回退、开关即时挂摘。
