# 调研与设计决策记录

## 概要

- **功能**：`20261216-git-worktree-hero-slot`
- **调研范围**：复杂集成（宿主 0.2.2-rc.2 的 `conversation.hero.options` / `shell.overlay` 槽位迁移、旧世代分支清理、共享包槽名按前序规格串行登记与阶段 11 版本收口）
- **关键发现**：
  - 需求未发现缺失或自相矛盾；前置 `20261216-ui-context-menus` 已把分叉动作反馈改为宿主 `contextMenus.notify` 并在其 design/tasks 中删除 holder 的 Toast 渲染与 `showToast` 通道，故本特性上线时 holder 只剩 Modal；需求 4 以用户可观察的提示文案/Toast 呈现与关闭行为表述，可在不重建自建 Toast 的前提下成立。
  - roadmap 阶段 11 依赖顺序已定为 `20261216-ui-context-menus`（spec1）→ `20261216-prompt-hub-overlay`（spec3）→ 本 spec（spec2）：共享槽名表在 spec1 清理后 10 条、spec3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条、本 spec 追加两个常量后 13 条；共享写面严格串行，不能并行修改或覆盖前置条目。阶段 11 统一版本目标为 `0.17.0`，前置已升至该值则保持并核对，不另设更高版本。
  - 宿主 `conversation.hero.options` 是 `kind: 'list'`、`scope: 'session'` 的槽，渲染在 hero 行右侧、workspace 与 agentPreset 之后，且仅在存在 Session 时渲染；session 作用域成员组件标准 props 含 `sessionId`。这比现有 `sessions.list` 快照归属判定更直接，且不依赖任何 hero DOM 文案/数据属性。
  - 宿主 `shell.overlay` 是 `kind: 'list'`、`scope: 'root'` 的 frame 级浮层，位于所有列之上、列滚动容器之外；`AppFrame.module.css` 的 `.overlayLayer` 为 `position:absolute; inset:0; z-index:20; pointer-events:none`，并只对其直接子元素设 `pointer-events:auto`。条目必须在无内容时不做交互占位（关闭态不拦截点击），仅在弹窗打开期间接管指针事件。
  - 现有管理弹窗 holder 在 `document.body` 自建常驻 `div[data-dsh-git-worktree-modal]` + `createRoot`，同时渲染宿主 `Modal`（`WorktreeManagerModal`）与 `Toast`；`openManagerFor` 还手动派发 `Escape` 关闭宿主菜单（前置 `ui-context-menus` 已去掉该派发）。迁到 `shell.overlay` 后需有可响应的 `openFor` 状态源供槽组件条件渲染，且不再自建 body root。
  - 旧世代分支仍有四类：`currentSessionIdOf` 优先读 `list.current`；`openSession` 回落 `sessions.open`；`SessionsServiceLite.create` 与 `fork-entry-actions.ts` 的 `uiWorkspace?` 退化路线（`reuseOrCreateBlank`）；能力降级登记中的 `git-worktree-ui-workspace` 行及对应 `degrade:` 测试。宿主已经要求 `dsh >= 0.2.2-rc.2`，`uiWorkspace` 已在 `inject` 中，退化路线不可达。
  - 本特性使用的新槽名不在共享槽名常量表内；按 `R-1-CL-SLOT-1`，必须在 `@heavenzhen999/dsh-plugin-shared/client` 槽名常量表新增并导出，消费包只引用常量。共享写面按 spec1（删伪槽、加 `CONTEXT_MENU_ICON_SLOT`，10 条）→ spec3（加 `CONVERSATION_INPUT_OVERLAY_SLOT`，11 条，同步共享 tests/README/limits）→ 本 spec（追加两常量，13 条，同步清单）串行；不得并行或覆盖前置新增条目。

## 调研日志

### 宿主 hero 选项槽契约

- **背景**：确认武装面板的新承载面、可见条件和可用 props。
- **参考来源**：宿主 `app.asar` 内 `@deepseek-ai/dsh-client-ui-conversation/src/client/contract/slots.ts`、`skeleton/ConversationContent.tsx`、`@deepseek-ai/dsh-cordis-client-runner/src/client/slot-catalog.ts`。
- **发现**：
  - `contract/slots.ts:300` 声明 `'conversation.hero.options': { kind: 'list'; scope: 'session' }`，注释为「Compact options right-aligned in the New Session row after the workspace and preset controls; rendered only with a Session.」。
  - `ConversationContent.tsx:133` 在 hero 行内 workspace picker 与 `conversation.hero.agentPreset` 之后渲染 `sessionId === undefined ? null : <div className={css.heroOptions}>{renderSlot('conversation.hero.options', {})}</div>`。
  - slot-catalog 记录该槽 `standardProps` 含 `sessionId: SessionId`，`ownerProps` 为空；条目按 `order` 升序（默认 0），`id` 必填且不得复用官方/他包 id；`locale` 由注册项提供时组件获得 `t`。
- **影响**：
  - `WorktreePanel` 迁移为注册组件，按标准 props 的 `sessionId` 读取当前会话状态；`currentCwd` / `currentBlank` / 武装动作按该 `sessionId` 取快照与命令行，不依赖 `retainedBy.mainView` 反查当前会话，也不依赖 `sessionIdOf()` 注入。
  - 显示条件由槽自身「仅存在 Session 时渲染」与 `showArmingPanel` 开关共同决定；无 Session 或非 hero 阶段不渲染。

### 宿主根级浮层槽契约

- **背景**：确认管理弹窗 holder 的新承载面、层级、portal 与 pointer-events 语义。
- **参考来源**：宿主 `@deepseek-ai/dsh-client-ui-layout/src/client/AppFrame.tsx`、`AppFrame.module.css`、`index.ts`（槽声明与 `renderSlot('shell.overlay')`）、`@deepseek-ai/dsh-cordis-client-runner/src/client/slot-catalog.ts`、官方消费方 `dsh-experimental-client-ui-forge/src/client/mount.ts` 与 `ActionToast.tsx`、`dsh-client-ui-open-in-app` / `ui-workspace` / `ui-schedule` 等 `shell.overlay` 条目、`dsh-client-ui-context-menu/src/client/index.ts`。
- **发现**：
  - `shell.overlay` 定义为 `{ kind: 'list'; scope: 'root' }`，doc 明言 frame 级浮层、位于所有列之上且在滚动容器之外，「The layer itself is click-through — entries opt back into pointer events」。
  - `AppFrame.tsx:328` 把该槽渲染在 `<div className={css.overlayLayer} data-shell-overlay>`；CSS 为 `position:absolute; inset:0; z-index:20; pointer-events:none`，`.overlayLayer > * { pointer-events: auto; }`。
  - 官方条目模式：状态以 store / 闭包保存，条目组件在无内容时返回 `null`（如 forge `ActionToast`），或只渲染门户到 `document.body` 的 `Toast` / `Modal`；不会常驻可交互的全屏 wrapper。
  - 宿主 `Modal` 与 `Toast` 在现有测试替身中均 `createPortal(..., document.body)`；管理弹窗自身的遮罩/焦点/Escape 由宿主 `Modal` 负责，层级与主列由宿主 portal 与官方层叠顺序决定，需在实机确认与 `shell.overlay` 层（z-index 20）的关系。
  - `ctx.slots.register({ name: SHELL_OVERLAY_SLOT, id, order, locale }, Component)`，`slots.inject` 返回 disposer；`ctx.effect` 生命周期回收。
- **影响**：
  - 在 `client/index.ts` 的 `apply` 内用 `ctx.slots.inject(SHELL_OVERLAY_SLOT, () => ctx.slots.register(...))` 注册条目，由 effect 持有并回收；无 `document.body.appendChild` / `createRoot`。
  - 条目需要一个可订阅的 `open`（`{ path } | null`）状态源：`openManagerFor` 写入，槽组件订阅后在打开时渲染 `WorktreeManagerModal`，关闭时返回 `null`。条目仅在打开时输出覆盖内容；宿主 wrapper 的 `pointer-events: auto` 不会作用于 `null` 渲染，关闭后不拦截底层点击。若保留 Toast 分支（前置 `ui-context-menus` 后无插件 Toast），同样按显示期间条件渲染并接管 pointer events。
  - 需为 pointer-events 写回归测试：关闭态对底层元素点击可达、打开态弹窗/遮罩可交互；并记录宿主 `Modal` portal 与 `shell.overlay` 的层叠实测项。

### 现有客户端装配与旧世代分支

- **背景**：确定迁移与删除的准确文件面、类型面与测试面。
- **参考来源**：`packages/dsh-git-worktree/src/client/index.ts`、`legacy/hero-arming-injection.ts`、`panels/manager-modal-holder.tsx`、`panels/worktree-panel.tsx`、`menu/fork-entry-actions.ts`、`behaviors/session-lookup.ts`、`settings/switches.ts`、`tests/client/client-index.spec.ts`、`tests/client/legacy-hero-arming.spec.tsx`、`tests/client/components/panels/manager-modal.spec.tsx`、`docs/standards/2-common-能力降级.md`、`docs/limits/git-worktree.md`、`packages/dsh-git-worktree/README.md`、`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`。
- **发现**：
  - hero：`index.ts` 的 `dsh-git-worktree: hero arming injection` effect 读取 `showArmingPanel`，调用 `mountHeroArming({ conversationT, panelProps: () => ({ currentCwd, currentBlank, armWorktreeMode, armReuseMode, disarmWorktreeMode, refreshWorktrees, refreshBranches, store, sessionIdOf, t }) })`；`mountHeroArming` 用 `hero.chooseWorkspace` 文案 + `aria-haspopup="menu"` + `[data-phase="hero"]` + `[data-composer-seat]` 反查行、`MutationObserver` 观察 `body`、`createRoot` 挂载并插入分隔线与 `WorktreePanel`。
  - 管理弹窗：`dsh-git-worktree: manager holder` effect 在 `document.body` 创建 `div[data-dsh-git-worktree-modal]` 与 `createRoot`，维护 `openFor` 与 `toast`；`openManagerFor` 派发 Escape 并置 `openFor`；同时曾挂载 legacy 工作区菜单适配器（spec1 将删除）。
  - spec1 后保留：`ManagerModalHolder` 仅渲染 Modal（保留 `openFor/onClose/t/OpenInAppMenu`）；`showToast` 通道被删除；`fork-entry-actions` 反馈走 `contextMenus.notify`。本特性仍须迁移 holder 至 `shell.overlay`。
  - 旧世代：`currentSessionIdOf` 的 `current` 分支、`openSession` 的 `sessions.open` 回落、`SessionsServiceLite.create`、`fork-entry-actions.ts` 的 `uiWorkspace?` / `reuseOrCreateBlank` 与对应测试；`docs/standards/2-common-能力降级.md:77` 的 `git-worktree-ui-workspace` 行与 `client-index.spec.ts` 的 `// degrade: git-worktree-ui-workspace` 用例（当前行号引用需在实现后按实际行更新）。
  - `docs/limits/git-worktree.md` 现有依赖面包括 hero DOM 注入契约与 marker、常驻 holder 挂载点、双世代当前会话与打开会话、legacy 目录退役条件、workspace/会话头菜单 DOM 结构、cell 类名借用等；spec1 会改菜单相关条目，本特性负责 hero/overlay/旧世代/legacy 目录条目的改写与删除，并同步「已知功能缺口」「共存与冲突结论」中涉及的注入/双世代表述。
  - 共享包：`slot-names.ts` 当前（本 spec 开工前基线）10 条常量；`client/index.ts` 导出清单、`tests/client/contracts/slot-names.spec.ts`、`README.md` 与 `docs/limits/plugin-shared.md` 均需按序登记新增常量。共享包初始 `0.16.0`，spec1 将其与相关包升至阶段 11 目标 `0.17.0`；spec3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 到 11 条并同步共享文档仍保持 `0.17.0`；本特性在其后追加两常量到 13 条并保持/核对 `0.17.0`。
- **影响**：
  - 删除 `legacy/hero-arming-injection.ts` 及其 CSS 后，`src/client/components/legacy/` 目录清空（spec1 已删 `workspace-menu-adapter.*`）。
  - 新增或改写模块建议：`panels/worktree-panel.tsx` 接受槽标准 `sessionId` 并保留既有面板控件；管理弹窗的响应式状态与 `shell.overlay` 条目组件放在 `panels/manager-modal-holder.tsx`（替代原 props 驱动的 holder，保留组件导出供测试）或拆薄 store（设计阶段定）。
  - `client/index.ts` 装配：hero 槽注册 effect（`showArmingPanel` 门控，先摘再挂、幂等清理）；`shell.overlay` 注册 effect（无开关门控，常驻条目只按需渲染 Modal）；删除 `openSession` 旧回落、`create` 类型与 `reuseOrCreateBlank`；`uiWorkspace` 改为必选访问（保留 `inject` 声明）。
  - `fork-entry-actions.ts`：去掉 `uiWorkspace?` 可选与 `SessionsServiceLite.create` / `reuseOrCreateBlank`，改为必选 `openWorkspace` + `openSession` 路线；既有 `forkNewSession` / `forkSession` 流程与提示文案不变。
  - 测试替换：删除 hero DOM 注入夹具与 `legacy-hero-arming.spec.tsx` 的 DOM 注入断言，改为槽注册/组件渲染断言；更新 `client-index.spec.ts` 中 holder/Toast/探针/旧世代/降级用例；`panel.spec.tsx` 适配 `sessionId` props 与注入面；共享槽名测试断言 13 条并保留 spec3 常量，使用方清单同步（保留 `CONVERSATION_INPUT_OVERLAY_SLOT`）。

### 前置规格对齐

- **背景**：按 roadmap 本特性依赖 `20261216-ui-context-menus`（spec1）与 `20261216-prompt-hub-overlay`（spec3），需确认共享文件顺序、版本目标与边界不冲突。
- **参考来源**：`.kiro/specs/20261216-ui-context-menus/design.md`、`requirements.md`、`tasks.md`；`.kiro/specs/20261216-prompt-hub-overlay/design.md`、`tasks.md`；`.kiro/steering/roadmap.md` 阶段 11。
- **发现**：
  - spec1 `ui-context-menus` 修改 `client/index.ts`（菜单贡献/图标槽/删除探针与旧菜单依赖；保留 `hero arming injection`、徽章、设置卡、服务出口）、`panels/manager-modal-holder.tsx`（删除 Toast 与 `showToast`，只保留 Modal holder）、`docs/limits/git-worktree.md`（菜单/holder 条目改口径）、共享包 `slot-names.ts`（删伪槽、加 `CONTEXT_MENU_ICON_SLOT` 后 10 条）、共享 tests/README/limits 清单与版本（三包升至阶段 11 目标 `0.17.0`）。
  - spec3 `prompt-hub-overlay` 在 spec1 之后改共享包 `slot-names.ts`（追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 至 11 条）、`client/index.ts` 导出、槽名测试、共享 README 与 `docs/limits/plugin-shared.md` 清单，并保持共享包版本 `0.17.0`（不覆盖 spec1 条目）；其 prompt-hub 自身迁移不在本 spec 范围。
  - 两项前置完成后本特性再改同一批共享/包文件：共享 `slot-names.ts` 追加两个常量（13 条）并保留全部前置条目；之后改 `client/index.ts`、`panels/manager-modal-holder.tsx`、`docs/limits/git-worktree.md` 与相关测试。必须在同一目录顺序执行（spec1 → spec3 → 本 spec），不可并行改共享文件或覆盖前置清单。
  - 需求 4 的 Toast 行为在 spec1 实现后由宿主 `contextMenus.notify` 承接；本特性不重建自渲染 Toast，因此 `shell.overlay` 条目只承载 Modal。若前置实现未合入时直接实施，会与前置任务的「删除 holder Toast」及共享条目冲突——任务顺序须显式依赖两项前置。
- **影响**：设计文档的 Boundary Commitments、File Structure Plan 与任务依赖须显式写出「spec1 → spec3 → 本 spec」顺序、前置 11 条基线与 13 条终态、阶段 11 统一版本 `0.17.0`；文案/提示保持的验收回看 spec1 贡献测试与本特性实机确认。

### 共享槽名与版本 lockstep

- **背景**：确认新增槽名常量落点、版本目标与文档联动。
- **参考来源**：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`packages/dsh-plugin-shared/src/client/index.ts`、`tests/client/contracts/slot-names.spec.ts`、`packages/dsh-plugin-shared/README.md`、`docs/limits/plugin-shared.md`、`docs/standards/1-client-注册与槽位.md`（`R-1-CL-SLOT-1`）、`docs/standards/2-common-包间依赖矩阵.md`（`R-2-CM-DEP-2`）、`docs/standards/1-common-工程基线.md`（`R-1-CM-RT-7`）。
- **发现**：
  - `slot-names.ts` 为槽名字面量唯一来源；消费包注册点与测试必须 import 常量。
  - 共享包版本常量在 `tests/version.spec.ts` 的 `definePluginVersion('dsh-plugin-shared', '0.16.0')` 断言与 `package.json` / README / limits blockquote；spec1 将共享包升至阶段 11 目标 `0.17.0`；spec3 与后续本 spec 保持/核对该值，不另设更高版本。共享包 lockstep 点位为四处：`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`（`src/version.ts` 仅版本工厂、无字面量）。
  - 本特性在 spec1（10 条）+ spec3（`CONVERSATION_INPUT_OVERLAY_SLOT`，11 条）之后，于共享表新增 `CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options'` 与 `SHELL_OVERLAY_SLOT = 'shell.overlay'` 至 13 条，更新 `client/index.ts` 导出（保留既有导出）、槽名测试（13 条唯一且覆盖前置常量）与共享 README/limits 的槽名使用方清单（保留 spec3 条目并加 `dsh-git-worktree`）；两包（git-worktree 五处、plugin-shared 四处）版本全部保持/核对 `0.17.0`。
- **影响**：设计任务需分 shared 槽名准备（在两项前置串行收口后追加两常量）与两包版本 lockstep 核对；共享 `slot-names.ts` 是 spec1/spec3/spec2 的共享写面，必须严格串行，不并行修改，最终清单保留 `CONTEXT_MENU_ICON_SLOT` 与 `CONVERSATION_INPUT_OVERLAY_SLOT`。

## 需求-资产映射与差距

| 需求 | 既有资产 | 差距类型 | 说明 |
| --- | --- | --- | --- |
| 1 hero 面板呈现与隔离 | `panels/worktree-panel.tsx`、`legacy/hero-arming-injection.ts`、`client/index.ts` hero effect | Missing / Constraint | 面板组件可复用，但需改为按槽标准 `sessionId` 取数并注册到 `conversation.hero.options`；删除 DOM 反查、观察器与 marker；共享包需登记槽名常量 |
| 2 武装交互与开关门控 | `worktree-panel.tsx`、`worktree-store.ts`、`client/index.ts` 的 arm/disarm 与 `readWorktreeSwitches` | Constraint | 流程与 store 保留；`arm*` 需按槽 `sessionId` 而不是快照推断当前会话；effect 按 `showArmingPanel` 先摘后挂、清理幂等 |
| 3 管理弹窗根级浮层 | `panels/manager-modal-holder.tsx`、`client/index.ts` 的 `manager holder` effect、`components/worktree-manager-modal.tsx` | Missing | 需移除 body root，建立可订阅 `openFor` 状态源与 `shell.overlay` 条目，确保关闭态不拦截点击；宿主 `Modal` portal 与浮层层级需实机确认 |
| 4 分叉提示 | `menu/fork-entry-actions.ts`、前置 `contextMenus.notify` 接线 | Constraint | 前置 `ui-context-menus` 已将提示路由宿主 notify 并删除 holder Toast；本特性保持可观察行为，不在 shell.overlay 重建 Toast |
| 5 旧世代分支与退化清理 | `client/index.ts`、`menu/fork-entry-actions.ts`、`docs/standards/2-common-能力降级.md`、`client-index.spec.ts` | Missing | 需删除 `current`/`open` 分支、`create`/`reuseOrCreateBlank` 退化与 degrade 登记；测试同步清理并保留 rc.2 路线断言 |
| 6 共享槽名与版本 lockstep | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`client/index.ts`、槽名测试、README、limits、版本点位 | Missing | 在 spec1/spec3 的 11 条基线上追加两个常量至 13 条并导出（保留前置条目）；两包按阶段 11 目标 `0.17.0` 核对 git-worktree 五处、shared 四处点位与消费清单 |
| 7 文档、降级登记、测试与实机 | `docs/limits/git-worktree.md`、包 README、degrade 文档、jsdom 测试、Smoke/实机 | Missing / Constraint | limits 与 README 需就地改写并删过期条目；策略需改为槽注册/组件渲染测试；实机确认依赖可运行宿主，失败登记 `MANUAL_VERIFY_REQUIRED` |
| 8 相邻行为与前置规格协同 | `settings/*`、`badge/*`、routes/commands/tools、前置菜单贡献 | Constraint | 保持配置开关、徽章、服务/端点/动作不变；显式依赖 spec1 → spec3 → 本 spec 顺序 |

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 方案 A：扩展现有模块 | 在 `client/index.ts` 内直接改 hero effect 与管理弹窗 effect，`WorktreePanel` / `ManagerModalHolder` 保留现有 props 包装器 | 文件最少，延续既有 closure 装配 | `index.ts` 已很长且前置规格会改；状态源与 JSX 混在入口；测试难以直接渲染 overlay 条目 | 适合最小改动但不推荐作为首选 |
| 方案 B：新建独立模块 | 新建 `menu/hero-options.ts` / `panels/manager-overlay.tsx` 等独立模块承载注册助手与状态 store；index 只接线 | 职责清晰，易单测槽注册、订阅、pointer-events 条件 | 新增文件与导出边界；需遵守 `R-1-CL-SLOT-7`（注册助手与视图分离） | 适合复杂的新生命周期 |
| 方案 C：混合方式 | 复用 `WorktreePanel` 与 `WorktreeManagerModal`，在现有 `panels/` 内把 holder 改为可订阅状态 + 条件渲染；hero 槽注册可由 `panels/worktree-panel.tsx` 的槽适配或 `client/index.ts` effect 薄接线；共享包按序追加常量并保留前置条目 | 改动内聚、复用测试资产、与前置文件面衔接顺 | 需设计好槽组件 props 与 `sessionId` 传递、避免 `index.ts` 再膨胀；共享清单需防覆盖 | 建议设计阶段以此为基础选型 |

**方案取舍结论（供设计参考）**：优先混合方式。hero 面板直接消费槽标准 `sessionId`；管理弹窗用一个极小的可订阅状态（在 `index.ts` 闭包或 holder 模块内）连接 `openManagerFor` 与 `shell.overlay` 条目，避免引入新全局 store 抽象（Out of Boundary）。

## 工作量与风险

- **工作量**：M（3–7 天量级）—— 跨 `dsh-git-worktree` 客户端与 `dsh-plugin-shared` 槽名/文档/版本，测试改动面较多，但无新业务逻辑。
- **风险**：中—— ① 两项前置规格先按序改共享/同批文件，顺序错位或并行会冲突并覆盖 `CONVERSATION_INPUT_OVERLAY_SLOT`/`CONTEXT_MENU_ICON_SLOT`；② `shell.overlay` 覆盖层 pointer-events 与宿主 `Modal` portal 层叠需实机核实；③ 共享槽名/README/limits 为 spec1/spec3/spec2 共享写面，必须串行并保留前置清单；④ 实机确认依赖可运行宿主；⑤ 需求 4 的 Toast 通道在 spec1 已改为 `notify`，实现时不得误建自渲染 Toast。
- **Research Needed（设计阶段确认）**：
  1. hero 槽条目 `order` / `id` 取值与 `locale` 接线方式（标准 props `sessionId` 如何传入 panel，是否用 `inject` face 或薄包装组件）。
  2. 管理弹窗 `openFor` 状态源形态（闭包 store + `useSyncExternalStore` 或现有 holder 改造），确保关闭态 `shell.overlay` 条目无交互占位。
  3. 宿主 `Modal` portal 到 body 与 `shell.overlay`（z-index 20）的层叠顺序实测与 limits 记录方式。
  4. 共享包新增常量的准确命名/位置/注释与槽名测试条数（前置 11 条 → 最终 13 条）；两包版本 lockstep 点位（git-worktree 五处、shared 四处，统一目标 `0.17.0`）。
  5. `docs/standards/2-common-能力降级.md` 登记表数据行维护：删除 `git-worktree-ui-workspace` 后的行号更新与前置 `git-worktree-context-menus` / `git-worktree-open-in-editor-menu` 引用同步，并按序与 spec1/4/5 合并、最后收口者复核并运行 `node scripts/check-repo.mjs degrade`。

## 差距分析结论

差距分析未发现 `requirements.md` 存在缺失或自相矛盾的需求；需求 4 与前置 `ui-context-menus`「holder 不再渲染 Toast、分叉反馈走宿主 `notify`」的差异经核对为同一可观察行为的实现归属调整，已按用户可观察结果表述，无需变更需求。设计阶段可按上述边界、两项前置顺序与开放项收敛实现方案。

**validate-gap 结论：通过（无需求缺口/矛盾），结论已写入本文件供 design 引用。**

## 设计决策（综合）

- **泛化**：hero 选项区与根级浮层同属「宿主槽条目 + 显式依赖注入 + 条件渲染」，统一以共享槽名常量 + `ctx.slots.inject/register` 的声明式接线表达，不各造 DOM 挂载逻辑；共享包槽名表是唯一字面量来源。
- **自建与采纳**：采纳宿主 `conversation.hero.options`、`shell.overlay`、`Modal` 与前置 `contextMenus.notify`；自建仅限 `HeroArmingSlot`（标准 `sessionId`/`t` 适配）与 `ManagerModalState`（打开态订阅源），不新建全局 store 或通用宿主适配层。
- **简化**：`WorktreePanel` 与 `WorktreeManagerModal` 保持既有组件与样式主体；`ManagerModalHolder` 关闭态返回 `null`，不保留自建 body root、不渲染插件 Toast（前置规格已由 `contextMenus.notify` 承接需求 4）；`fork-entry-actions` 删除退化创建/复用路线；槽名只追加两个常量。
- **版本与文档**：阶段 11 统一目标为 `0.17.0`；`dsh-git-worktree`（五处）与 `dsh-plugin-shared`（四处：`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`，`src/version.ts` 仅版本工厂无字面量）在 spec1 升至该值后保持并逐点核对，不另设更高版本；文档就地在 spec1/spec3 后改写并保留前置条目，不追加补丁段。
- **执行顺序**：严格按 roadmap 的 `20261216-ui-context-menus`（10 条）→ `20261216-prompt-hub-overlay`（11 条）→ 本 spec（13 条）串行；两项前置实现合入后本 spec 再触碰共享 `slot-names.ts`、共享 tests/README/limits、`docs/limits/git-worktree.md` 等共享/同批文件；登记表数据行与 spec1/4/5 顺序合并。
- **设计评审门**：已按 `design-review-gate.md` 完成机械校验（40 条需求 ID 全部可追溯、边界与文件结构完整、无孤立组件）与架构/可执行性评审，通过。

## 设计校验记录（kiro-validate-design）

- **结论**：GO。
- **关键关切（非阻断，实现/实机阶段落实）**：
  1. 层级与点击穿透：`shell.overlay` 的 `.overlayLayer > *` 与宿主 `Modal` body portal 的实际层叠需实机核对；关闭态必须不留下可拦截点击的覆盖节点（条目返回 `null`），并将实测结果写入 `docs/limits/git-worktree.md`。
  2. 前置顺序与共享写面：必须按 roadmap 先实现 `20261216-ui-context-menus` 再实现 `20261216-prompt-hub-overlay`，最后实施本 spec；共享槽名/README/limits 写面严格串行，保留前置 11 条（含 `CONVERSATION_INPUT_OVERLAY_SLOT`），避免同文件覆盖。
  3. 槽标准 props 校验：实机确认 `conversation.hero.options` 向注册组件传入 `sessionId` 与合成 `t`；若宿主版本行为与声明不一致，按 Revalidation Triggers 停下复评，不以 DOM 兜底替代。
- **设计优点**：边界清晰（hero/overlay/旧路线/共享登记分离，前置 Toast 通道不重复实现）；组件薄适配与最小状态源复用既有面板/弹窗，文件面与测试面可执行；风险与回滚点、实机核对项均前置写明。
