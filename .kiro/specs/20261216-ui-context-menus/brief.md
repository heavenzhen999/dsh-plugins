# Brief: 20261216-ui-context-menus

## Problem

open-in-editor 的工作区菜单编辑器行、git-worktree 的工作区菜单与会话头分叉行目前靠 DOM 注入与类名借用挂进宿主菜单：依赖私有选择器、`aria-label` / 文案反查、`MutationObserver`，还借用 `dsh-plugin-shared` 的 `menu-cell` 复制官方 `*_item` 类。宿主一旦改文案或布局就断，插件之间也互相影响。DSH 0.2.2-rc.2 已提供正式的 `ctx.contextMenus`，应改为注册式接入。

## Current State

- `dsh-open-in-editor`：`src/client/components/workspace-menu/*` 在宿主工作区行菜单挂载时查找行并注入编辑器条目；样式走共享 `menu-cell` 借用官方菜单项类。会话头「打开方式」按钮走 `conversation.session.header.utilities` 槽，不属 DOM 注入。
- `dsh-git-worktree`：`src/client/components/legacy/workspace-menu-adapter.ts` 做工作区菜单 DOM 注入；`src/client/components/menu/fork-entry-menu.ts` 把会话头「⋯」菜单里的分叉两行注入 `session-log-download` 菜单；两处都靠官方 NS 文案 / `aria-label` 反查。
- `dsh-plugin-shared`：`src/client/behaviors/menu-cell.ts` 提供 `borrowCellClasses`；`src/client/contracts/slot-names.ts` 中的 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 是伪槽，open-in-editor 只拿它做 `slots.spec` 探针；rc.2 没有这个宿主槽。
- 宿主 rc.2：`ctx.contextMenus` 可用；`workspace` 目标为 `{ workspaceId, path, displayTitle }`，`sessionHeader` 目标为 `{ sessionId }`；`MenuAction` 支持 `icon: { key, src? }`、异步 `resolve(target, signal)`、`run` 失败回传 `failureLabel`。
- `docs/limits/open-in-editor.md`、`docs/limits/git-worktree.md`、`docs/limits/plugin-shared.md` 记录了上述 DOM 注入 / 伪槽现状与旧等待条件，需要随迁移收口。

## Desired Outcome

- open-in-editor 的工作区菜单编辑器行、git-worktree 的工作区菜单条目与会话头分叉行全部注册到 `ctx.contextMenus`（目标分别为 `workspace` / `sessionHeader`），不再有 DOM 注入、`MutationObserver`、`aria-label` / 文案反查或菜单项类名借用。
- 既有菜单动作、条目顺序、图标、开关驱动的显隐、异步状态与失败反馈保持；插件卸载或开关关闭时贡献同步摘除，不残留。
- `dsh-plugin-shared` 删除 `menu-cell` 与伪槽常量；open-in-editor 会话头自建「打开方式」按钮继续保留在官方槽中，外观与行为不变。
- 三个包的相关 limits 条目改写为迁移后事实；测试改为验证 `contextMenus` 注册/解析结果，不再以 DOM 夹具驱动注入；最终实机确认宿主菜单中条目与操作正常。

## Approach

- 消费包在 client 的 `apply` 中通过 `ctx.contextMenus` 注册贡献，目标为 `workspace` / `sessionHeader`；以插件开关、当前工作区、会话、编辑器可用性/图标为输入动态生成菜单项，使用宿主提供的观察与释放语义，随效果生命周期摘除。
- 图标与失败反馈使用宿主菜单契约（icon 的 `key`/`src`、`failureLabel` 或 `notify`），不自行渲染菜单项或 Toast；异步条目按 rc.2 的 `resolve(target, signal)` 规则返回。
- 删除 `workspace-menu/*`、`legacy/workspace-menu-adapter.ts`、`fork-entry-menu.ts` 的 DOM 反查部分及对应 CSS/测试夹具；共享包删除 `menu-cell.ts` 与 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`，两个消费包同批改完，不留断链。
- 更新三包 `docs/limits/*.md` 与版本 lockstep。

## Scope

- **In**：open-in-editor 工作区菜单迁移；git-worktree 工作区菜单与会话头分叉行迁移；`dsh-plugin-shared` 的 `menu-cell`、伪槽常量与相关导出清理；受影响的样式、测试、i18n 文案键与 limits 收口；三包版本 lockstep。
- **Out**：不把 open-in-editor 会话头自建按钮改成 `sessionHeader` 菜单条目；不改任何配置开关的名称/语义；不改菜单条目的产品文案与功能；不迁移其它插件的菜单；不改宿主代码；不引入新的菜单项或产品功能。

## Boundary Candidates

- open-in-editor 工作区菜单贡献（编辑器行分组、默认/可用态、开关）。
- git-worktree 工作区菜单贡献与会话头分叉贡献（动作、图标、失败反馈）。
- 共享包契约清理（menu-cell、伪槽、消费方与测试同步）。

## Out of Boundary

- 不改宿主 `contextMenus` 实现或目标定义。
- 不改插件配置页字段与保存路径（开关保持原样，仅注册行为改为响应它们）。
- 不做新的工作区/会话头菜单功能，不把编辑器管理 UI 搬进菜单。
- 不保留旧宿主 DOM 注入作为降级路径；rc.2 以下宿主不在支持范围。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.2 的 `ctx.contextMenus` 服务、`workspace` / `sessionHeader` 目标、`ui-workspace` / `ui-conversation` 的目标增强与 `MenuAction` 图标/反馈契约；`@heavenzhen999/dsh-plugin-shared` 的契约与 i18n。
- **Downstream**：后续插件的菜单贡献都走 `contextMenus`；open-in-editor / git-worktree 的菜单测试成为注册式样板的参照。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261113-open-in-editor-decouple` 的需求 3（工作区菜单编辑器行单开关）与需求 7（跨插件菜单一致）描述的行为结果必须保持；`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 等配置页规格涉及的 open-in-editor 三开关与 git-worktree 开关名称/默认值/语义保持不变；`20261026-spec-standard-shared-surface` 记录的 slot 常量表与声明面需随伪槽删除同步更新；git-worktree 无既有 spec 产物，只有 `docs/limits/git-worktree.md`。

## Constraints

- 项目启用 UI 设计门：在 requirements 阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`；不预设 false，若认定涉及屏级结构变化则先走 UI 门与 Open Design 稿。
- `ctx.contextMenus` 是 rc.2 标准服务；若运行时缺失，按可观测的 fail-open 处理（不崩溃、不退回 DOM 注入），具体语义由 design 明确。
- 菜单项的 i18n 文案键需保持 zh/en 齐备并复用现有词典；图标资源复用现有资源或宿主 icon key，不重复造图标。
- `dsh-plugin-shared` 的导出删除必然影响两个消费包：放在同一实现序列中同批收口，不提交中间断链状态。
- 版本 lockstep、`docs/limits/*.md` 收口与测试同批；本阶段不推远端（非部署不推）；验收命令输出 ≤40 行并带退出码。
