# Brief: 20261216-git-worktree-hero-slot

## Problem

dsh-git-worktree 仍有两处靠 DOM 私有锚点/自建挂载点接入宿主：hero 阶段把武装入口注入工作区行（依赖 `hero.chooseWorkspace`、`data-phase="hero"`、`data-composer-seat` 等私有标记），管理弹窗与 Toast 则由插件自己 `document.body.appendChild` + `createRoot` 常驻一个 React root。与此同时 client 还留着已不可达的旧世代分支（`list.current` / `ISessions.open` 等），使逻辑面变脏。rc.2 已提供 `conversation.hero.options` 与 `shell.overlay`，应迁到正式槽位。

## Current State

- hero：`src/client/components/legacy/hero-arming-injection.ts` 通过 DOM 查找 hero 区域并注入武装入口，`client/index.ts` 末尾 effect 负责挂载/卸载；`panels/worktree-panel.tsx` 依赖闭包式 props（`currentCwd/currentBlank/arm*/refresh*/store/t`）。
- 管理弹窗/Toast：`src/client/components/panels/manager-modal-holder.tsx` 通过 `document.body.appendChild` + `createRoot` 自建常驻 root，同时承载宿主 `Modal` 的 `WorktreeManagerModal` 与 `Toast`。
- 旧世代分支：`currentSessionIdOf` 在 `list.current` 与 `retainedBy.mainView` 间分支；`openSession` 在 `uiWorkspace.openSession` 与已移除的 `ISessions.open` 间分支；`fork-entry-actions.ts` 有 `uiWorkspace` 缺席退化路线；注释与 limits 仍写旧世代条件。
- 宿主 rc.2：`conversation.hero.options` 是 session 作用域 list 槽（在 hero 行右侧、workspace/preset 之后，仅存在 Session 时渲染）；`shell.overlay` 是 root 作用域 list 槽，位于所有列之上的 frame 全层，默认 click-through，条目自行接管 pointer events。管理弹窗的 `Modal` 与 Toast 本身已是宿主组件。
- `docs/limits/git-worktree.md` 仍把 legacy 退役条件写成「等宿主提供槽位」，该条件已满足。

## Desired Outcome

- hero 武装入口通过 `conversation.hero.options` 槽注册渲染，不再查询或修改 hero DOM，不再依赖私有 data 属性定位；武装流程、可用态、刷新与禁用逻辑保持不变。
- 管理弹窗与 Toast 的常驻 holder 通过 `shell.overlay` 注册；不再自建 `document.body` root；弹窗仍由宿主 `Modal` 承载（Focus/Esc/遮罩/portal 归宿主），Toast 行为与关闭语义保持不变；打开弹窗时条目接管 pointer events，关闭后不遮挡底层界面。
- 旧世代双分支与不可达退化路线删除，只保留 rc.2 的 `retainedBy` 与 `uiWorkspace` 路线；相关注释、测试与 `docs/limits/git-worktree.md` 收口。
- 现有配置开关、分叉/管理动作、失败提示、session 切换行为保持不变；与 20261216-ui-context-menus 迁移后的菜单入口协同工作。

## Approach

- hero：把 `WorktreePanel` 改成可注册到 `conversation.hero.options` 的槽组件，按槽标准 props 与共享 store 获取当前 session/cwd/状态/动作，去掉 DOM 注入与观察器；依赖由注入面或共享 store 提供，设计阶段确认最薄连接方式。
- 弹窗/Toast：删除自建 body root；在 client 的 `ctx.slots` 上注册 `shell.overlay` 条目，由条目条件渲染现有的管理 `Modal` 与 `Toast`；仅在实际打开弹窗或显示 Toast 时给覆盖元素设置 pointer events，保持宿主层的 click-through 语义。
- 旧世代清理：删除 `currentSessionIdOf`/`openSession`/`create` 的旧分支与相关类型/测试夹具，统一走 rc.2 的服务面；同步更新注释与 limits。
- 测试：替换 DOM 注入/body root 夹具为槽注册与组件交互测试，覆盖开关挂摘、hero 渲染、弹窗/Toast 打开关闭及 pointer-events 行为；保留现有动作语义断言。

## Scope

- **In**：hero 入口迁 `conversation.hero.options`；管理弹窗与 Toast holder 迁 `shell.overlay`；旧世代分支清理；`docs/limits/git-worktree.md` 收口；相应测试、样式与版本 lockstep。
- **Out**：不改工作区/会话管理后端、磁盘 worktree 逻辑或命令；不改分叉/删除等业务动作语义；不改变管理弹窗的字段/文案（除非 UI 门要求的设计变更）；不把 Toast 改成新交互；不做新的 worktree 功能；不迁移 20261216-ui-context-menus 已负责的菜单贡献。

## Boundary Candidates

- hero 槽接入与面板状态连接。
- 弹窗/Toast 的 `shell.overlay` holder 与 pointer-events 归属。
- 旧世代 session/导航分支清理与文档/测试收口。

## Out of Boundary

- 不改 `conversation.hero.options` 或 `shell.overlay` 的宿主实现/声明。
- 不把工作区菜单注入或会话头分叉菜单迁回本 spec（由 20261216-ui-context-menus 负责）。
- 不引入新的全局 state 库或跨插件 store 抽象；复用现有 store/闭包连接方式。
- 不保留旧世代分支作为降级；rc.2 以下宿主不在支持范围。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.2 的 `conversation.hero.options`、`shell.overlay` 槽声明与渲染语义；`20261216-ui-context-menus` 完成后的 git-worktree 菜单接入；宿主 `Modal` / `Toast` 组件。
- **Downstream**：其它需要 hero 入口或 root 浮层的插件可参照本 spec 的槽接入方式；管理弹窗内容保持不变，后续可独立演进。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261216-ui-context-menus` 先改 git-worktree 的菜单与 `client/index.ts`，本 spec 必须在它之后，避免同文件并发；git-worktree 没有既有 implementation-complete spec 产物，只有 `docs/limits/git-worktree.md`；配置页相关 specs（`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 等）涉及的 git-worktree 配置开关名称/语义保持不变。

## Constraints

- 项目启用 UI 设计门：hero 改挂到右侧槽、弹窗改由 root 浮层承载可能改变布局/层级，requirements 阶段必须按 `ui-design-gate.md` 判定 `ui_design.required`；若判 true，按仓内规则经 Open Design 出稿与契约，不手写 HTML。
- `shell.overlay` 是 click-through 层：条目自身必须只在需要交互的范围内接管 pointer events，避免遮挡整个应用；Modal 的 body portal 与 `shell.overlay` 的层叠顺序需实测确认（参照宿主官方使用 `shell.overlay` 挂 Modal/Toast 的实现）。
- `conversation.hero.options` 只在存在 Session 时渲染，hero 入口在无 Session 场景不挂载；需保持现有显示条件。
- 删除 `document.body` root 后，插件卸载时槽条目必须随效果自动释放，不能残留 Toast/Modal 或监听。
- 依赖 `20261216-ui-context-menus`；版本 lockstep 与 `docs/limits/git-worktree.md` 同批；验收输出 ≤40 行且带退出码；非部署不推远端。
