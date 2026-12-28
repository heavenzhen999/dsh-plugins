# Brief: 20261228-open-in-editor-session-menu

## Problem

`dsh-open-in-editor` 目前通过 `cordis.patch.yml` 停用官方浏览器插件 `ui-open-in-app`，并把会话头「打开方式」做成挂在 `conversation.session.header.utilities` 槽上的自建 split button。官方已将打开入口迁到 `ctx.contextMenus` 的 `session` / `sessionHeader` 目标，继续停用官方插件会连带损失官方的文件树、文档预览、交付物打开按钮与快捷键；继续保留自建槽位则与新位置脱节。

用户接受两个插件同时存在带来的入口差异，并希望想只显示本包入口时，可以在插件列表手动停用官方 `open-in-app`。

## Current State

- `packages/dsh-open-in-editor/cordis.patch.yml` 含 `- id: ui-open-in-app` + `disabled: true`，启动时停用官方 client 行。
- 会话头菜单走 `conversation.session.header.utilities`：`client/index.ts` 根据 `showMenuItems` 注入槽位，`register.ts` 提供 `openInAppMenuSlotMeta`，`open-in-app-menu-seat.tsx` 从槽 props 取 `sessionId/useSessions`，在渲染期把会话 cwd 写入 `setSessionCwd` 注册表后渲染 `OpenInAppMenu`。
- 工作区菜单已通过 `ctx.contextMenus` 的 `workspace` 目标（order 400）注册贡献，已有 `listInstalledEditors` / `openEditor`、图标槽 `contextMenu.icon`、失败提示、开关门控、异步取消与幂等注销等可复用做法。
- 共享窄契约 `ContextMenuTargetMapLike` 只有 `workspace` 与 `sessionHeader`，没有 `session` 目标；`ContextMenuAction` 没有 `children` 子动作字段。宿主 `ctx.contextMenus` 已原生支持 `session`（`{ sessionId, displayTitle }`）、`sessionHeader`（`{ sessionId }`）与 `children`。
- `client/index.ts` 目前只向 `setWorkspacePathDeps` 注入 `lookupWorktreePath`，没有注入 `sessionCwd`；会话 cwd 依赖 Seat 在渲染期写注册表，移除 Seat 后必须改从 `ctx.sessions.list.getSnapshot().byId[id]?.cwd` 读取。
- `showMenuItems` 的显示文案为「覆盖会话打开菜单」/ `Override the session open menu`，描述仍在说覆盖官方打开入口。

## Desired Outcome

- `cordis.patch.yml` 不再停用 `ui-open-in-app`；官方包与本包可同时启用，官方原有功能保持可用；是否只显示本包入口由用户在插件列表手动停用官方插件决定，本包不提供自动检测、自动隐藏或自动停用开关。
- 本包在会话菜单通过 `ctx.contextMenus` 注册 `session` 与 `sessionHeader` 两个贡献：同 id `dsh-open-in-editor.openWith`、order 500，`observe` 覆盖 locale 与会话列表；父动作「打开方式」的 `children` 按编辑器名册的最终列表顺序列出已装编辑器，末尾是「复制目录」；无已装编辑器时直接返回复制动作。`sessionHeader` 的父动作带 `separatorBefore: true`，复制动作在父动作的 children 中带 `separatorBefore: true`。
- 两包同时启用时两个打开入口可同时出现，互不覆盖；`sessionHeader` 菜单中本包入口可使用 `separatorBefore` 与官方入口分隔；用户手动停用官方后只剩本包入口。
- 会话路径解析保持既有优先级（显式 `path` → worktree 命中 → 会话 cwd），无 Seat 渲染后仍能从 `ctx.sessions` 快照得到 cwd；贡献在插件卸载、开关关闭、生命周期取消时正确注销且不残留监听。
- 共享包契约扩展 `session` 目标与 `children`（可选）；`ContextMenuAction.children` 支持递归子动作，相关共享测试、导出面与使用方清单同步。
- 配置键 `showMenuItems` 名称与保存语义不变，但显示标签改为「会话菜单打开方式」/ `Session menu Open with`，描述改为说明本包在会话头「更多」菜单与会话行菜单的「打开方式」子菜单及与工作区开关的独立性；相关 `locale` 元数据、包描述、README、limits 与内部契约文档同步，不再出现「覆盖官方」口径。
- 既有工作区菜单贡献、跨插件复用组件 `OpenInAppMenu`（`openInEditorMenu` 服务，供 `dsh-git-worktree` 弹窗使用）、编辑器名册/定位/启动/默认项/内联图标行为保持不变。

## Approach

采用「与官方同形的双目标上下文菜单贡献」方案：

- 复用工作区贡献的注册形态，在 `dsh-open-in-editor` 中为 `session` 与 `sessionHeader` 两目标注册同一贡献 id、order 500；父动作用 `children` 承载编辑器行与末尾复制行，编辑器行 `id: 'editor:<editorId>'`，复制行 `id: 'copy-path'`，父动作使用通用兜底图标 key。
- 移除 `open-in-app-menu-seat.tsx`、`conversation.session.header.utilities` 槽注册与相关 meta/测试；保留 `OpenInAppMenu` 作为跨插件复用组件，不把它的 props、服务面或工作区贡献改成新形态。
- 在 `apply` 中安装 `sessionCwd` 注入（读 `ctx.sessions.list.getSnapshot().byId[id]?.cwd`），并把 `ctx.sessions.list` 与 locale 一起纳入贡献的 `observe`，保证 cwd 晚到或会话列表刷新时菜单可重新解析。
- 共享包只扩展窄契约类型与测试，不改宿主耦合面；移除 `cordis.patch.yml` 的官方停用块并同步文档、locale 与测试。

被否掉的替代方案：

- **平铺动作行**：不新增 `children`，把编辑器行直接平铺到 `session` / `sessionHeader`；菜单行数过多且与官方「打开方式」子菜单形态不一致。
- **自动检测官方并隐藏本包入口**：官方启用时隐藏本包会话入口，仅官方停用时显示；需读取官方插件状态、增加耦合，且与用户「接受共存、手动停用官方」的决定相反。

可行性检查未发现阻塞问题。注意点：宿主按 `order` 后按 `id.localeCompare` 排序，两个插件同 order 500 时本包 id 会排在官方之前且不去重；同一 target 下相同 id 才冲突，跨 target 复用相同 id 合法。因此验收只约束两入口可同时出现及各自可操作，不要求两者相对顺序固定。

## Scope

- **In**：`dsh-open-in-editor` 会话菜单 `session` / `sessionHeader` 双目标贡献与父动作 children；移除会话头槽位/Seat 注册；`sessionCwd` 依赖注入与 `observe` 会话列表；移除 `ui-open-in-app` 停用补丁；`showMenuItems` 标签/描述与 locale 元数据更新；共享包 `session` 目标与 `children` 字段及测试；包 README、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md`、共享 README 使用方表与相关测试同步。
- **Out**：不自动检测/隐藏/停用官方 `open-in-app`；不修改官方插件包或宿主源码；不修改工作区菜单贡献的既有语义与 order 400；不改编辑器名册、定位、启动、默认项持久化与内联图标行为；不改跨插件 `OpenInAppMenu` 的 props/服务面/行内错误口径；不改 `showWorkspaceMenu` 语义与 `showWorkspaceEditorRows` 忽略规则；不新增历史记录或其它产品功能；不改版本号、不写 CHANGELOG、不发版、不推送。

## Boundary Candidates

- 会话菜单贡献的注册/解析/执行与生命周期（含 `session`/`sessionHeader`、children、cwd 注入、开关与观察源）。
- 官方 `open-in-app` 共存：移除停用补丁、更新共存说明与用户手动停用路径。
- 共享窄契约扩展与所有相关测试同步（共享包 + 两个消费包兼容）。
- 文案、locale 元数据、README/limits/内部契约与降级登记收口。

## Out of Boundary

- 不拥有官方 `open-in-app` 的行为、排序、菜单文案与可用性；其启停由宿主插件列表决定。
- 不拥有宿主 `ctx.contextMenus` 实现、目标定义与渲染（包括同 order 的排序规则）。
- 不拥有工作区菜单贡献、编辑器探测/定位/启动/默认项/图标提取链路。
- 不拥有 `dsh-git-worktree` 的弹窗或打开菜单服务实现，只验证共享类型扩展不破坏其编译与行为。
- 不拥有发版流程、版本 lockstep 与 CHANGELOG。

## Upstream / Downstream

- **Upstream**：DSH 宿主的 `ctx.contextMenus` 服务（`session` / `sessionHeader` 目标、`children` 子动作、`failureLabel`、order/id 排序规则）、`ctx.sessions.list` 快照、`ctx.locale` 与 `ctx.configForms`；`dsh-plugin-shared` 的上下文菜单窄契约、i18n 与槽名导出；官方 `open-in-app` 的会话菜单共存约定（仅作外部契约）。
- **Downstream**：后续基于宿主菜单的插件可复用该双目标贡献样板；未迁移的跨插件 `OpenInAppMenu` 服务继续服务 `dsh-git-worktree` 等消费方；未来若需统一跨插件菜单形态，需另立 spec。

## Existing Spec Touchpoints

- **Extends**：无。本 spec 不改写任何既有 spec 的 requirements/design/tasks 产物。
- **Adjacent**：
  - `20261216-ui-context-menus`：本 spec 复用其工作区贡献模式，并显式推翻其需求 7.1/7.2/7.4 中「保留会话头 utilities 槽自建按钮」与「窄契约只有 workspace/sessionHeader 两目标」的边界；旧 spec 的范围外声明不再适用于本特性。
  - `20261219-open-in-editor-flat-catalog`：保留其名册、默认项、内联图标与工作区整块贡献语义；本 spec 只更新其需求 4.1/4.4 中的 `showMenuItems` 显示名与会话菜单注册机制，以及 5.3/5.4 相关文档口径（不修改旧 spec 产物，Overrides 由后续 design 记录）。
  - `20261113-open-in-editor-decouple`：保留其解耦、自持名册、图标、启动与跨插件服务成果；本 spec 不恢复对官方插件的停用补丁。

## Constraints

- 遵循仓库门禁与规范：`pnpm check:all` 全绿；如涉及 `.kiro/specs/**` 只由后续 `/kiro-spec-*` 生成，discovery 阶段只留下本 brief；不改动旧 spec 产物。
- 两种语言同步：所有用户可见文案（菜单父/子动作、复制失败、设置标签/描述、`locale/zh.json` 与 `locale/en.json`、包描述）zh / en 齐备；`tests/locale-meta.spec.ts`、`tests/client/i18n/locales.spec.ts` 与 settings 测试逐字对齐。
- 共享契约兼容：`ContextMenuTargetMapLike` 新增必填 `session` 后，`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts` 等显式构造该映射的测试必须补键；`children?` 保持可选，不破坏 `dsh-git-worktree` 等消费包的现有泛型用法。
- 菜单行为：靶向 `session` 与 `sessionHeader` 两目标同 id、order 500；父动作有 children 时自身不可执行；编辑器子行动作 id 唯一；复制动作失败通过 `failureLabel`，编辑器打开失败通过 `contextMenus.notify`（不抛未捕获异常）；`showMenuItems` 显式 false 时两目标均不注册，与 `showWorkspaceMenu` 独立；`scope === undefined` 的既有早退与 `contextMenus` 缺席的 fail-open 保持。
- 观察与异步：`observe` 至少包含 locale 源与 `ctx.sessions.list`；`resolve` 在 signal abort、贡献注销后返回空或不再执行副作用；in-flight 防重入与取消语义沿用工作区贡献。
- 会话路径解析：`path` 优先级最高，其次 worktree `pathOf`，最后会话 cwd；无 Seat 渲染也可从 `ctx.sessions.list` 快照取 cwd，缺失或异常时安全返回 `null`。
- 不改宿主与官方包源码；不引入新第三方依赖；不发版、不改版本号、不推送远端；验收命令按仓库依赖安装与门禁约定（worktree 内先 `pnpm install --frozen-lockfile`，单包测试不带 `-- <name>` 过滤，错误输出 ≤40 行并带退出码）。
