# Brief: 20261216-prompt-hub-overlay

## Problem

dsh-prompt-hub 的词库浮层靠私有 `[data-composer-card]` 选择器测量输入框卡片矩形，再以 CSS 变量（`--dsh-composer-card-max-width` / `--dsh-chat-content-width`）做降级；宿主内部结构或变量名一改，浮层就会错位。面板还以 `position: fixed` + `createPortal` 手工定位。删除确认弹窗则是自绘遮罩与 `role="dialog" aria-modal="true"`，没有使用宿主 Modal 的焦点/遮罩能力。rc.2 已提供 `conversation.input.overlay` 槽与宿主 `Modal`。

## Current State

- 锚点：`src/client/behaviors/panel-anchor.ts` 查询 `[data-composer-card]` 并用 `ResizeObserver` 量矩形，失败时回退到两个 CSS 变量；`panels/prompt-hub-launcher.tsx` 以 `useState(createPanelAnchor())` 持有锚点并管理打开状态；`panels/prompt-hub-panel.tsx` 用 `createPortal` 到 body，固定定位并按 rect 计算 left/bottom/width。
- 剪藏/排除：`panels/clip-action.ts` 仍使用 `COMPOSER_CARD_SELECTOR` / `[data-composer-seat]` 判定排除面；这是选区剪藏的行为依赖，不能当作锚点代码一并删掉。
- 删除确认：`prompt-hub-panel.tsx` 用 `modalBackdrop` + `role="dialog" aria-modal="true"` 自绘确认弹窗。
- 宿主 rc.2：`conversation.input.overlay` 为 session 作用域 list 槽，渲染在 composer 卡片内的 `[data-composer-overlay]`；宿主契约要求 fixed 浮层 portal 到 document.body；宿主 `Modal` 提供 portal、遮罩、焦点与 Esc/关闭行为。
- 既有 spec `20261113-prompt-hub` 的需求 1 定义了同宽（≤2px）、贴近上沿、视口内滚动、焦点循环、Esc/外点关闭、`role="dialog"` 等可验收行为；`docs/limits/prompt-hub.md` 记录当前锚点与弹窗实现。

## Desired Outcome

- 词库浮层作为 `conversation.input.overlay` 槽成员渲染，入口按钮仍在 `conversation.input.left`；浮层锚定在 composer 浮层/卡片位置，宽度与输入框一致（≤2px），贴近上沿，视口内可滚动。
- 移除浮层锚点对 `[data-composer-card]` 与两个 CSS 变量的查询/降级链；仍按宿主契约将 fixed 浮层 portal 到 document.body（或使用槽提供的位置/契约），不依赖私有选择器。
- 删除确认弹窗改用宿主 `Modal`：保留现有标题、正文、取消/删除按钮与关闭结果，补齐宿主焦点/Esc/遮罩语义，不再自绘遮罩与手写 dialog ARIA。
- 既有全部交互（打开/关闭、搜索/标签过滤、插入/覆盖、选中文本剪藏、外点/Esc 关闭、焦点回退）保持不变；删除弹窗的视觉与文案不重设计。

## Approach

- 用 `conversation.input.overlay` 注册浮层，按钮与浮层共享一个按 session 隔离的开放/过滤状态；浮层测量定位改从槽容器/ref 或宿主公开的 composer overlay 容器取得，不再扫描 `[data-composer-card]`，也不再用 CSS 变量兜底。
- 保留 portal 到 body 的 fixed 浮层以满足宿主 `fixed overlays must portal to document body` 契约；由槽容器提供锚点测量（或宿主公开的锚定契约），处理窗口变化与输入框尺寸变化。设计阶段核对 `[data-composer-overlay]` 契约与 z-index 层叠。
- 删除确认改用宿主 `Modal`（如保持现有弹窗版式可用 headless 形态），从面板状态传入 onCancel/onConfirm；删除 `modalBackdrop` 样式与手写 dialog 节点。焦点回退与 Esc 顺序需实测。
- `clip-action.ts` 的选区排除逻辑保留；若其选择的 composer 标记也属于应清理的私有依赖，先在 design/实现期确认宿主公开替代（如事件 target/槽 ref），验证行为不变后再改，不盲目删除。
- 更新测试夹具与 `docs/limits/prompt-hub.md`、版本 lockstep。

## Scope

- **In**：浮层迁 `conversation.input.overlay`；删除锚点的私有选择器/CSS 变量降级链；删除确认弹窗迁宿主 `Modal`；相关样式、测试、i18n（若新增可访问名）、limits 与版本 lockstep。
- **Out**：不改词库 JSON 存储/CRUD 路由/数据格式；不新增提示词功能（AI 润色仍不在本包）；不改面板列表/标签/搜索/插入/覆盖/剪藏的交互语义；不改按钮位置（`conversation.input.left`）；不做视觉重设计。

## Boundary Candidates

- 浮层挂载与锚点几何（槽注册、portal、尺寸与关闭）。
- 入口按钮与浮层的共享状态/焦点回退。
- 删除确认弹窗的宿主 `Modal` 化。
- 仍依赖 composer 私有选择器的剪藏排除逻辑（是否收窄由设计确认）。

## Out of Boundary

- 不改宿主 `conversation.input.overlay` 或 `Modal` 的实现/声明。
- 不改提示词 JSON 格式、存储位置、导入导出或与上游数据的关系。
- 不把浮层改造成屏级页面或新的侧边栏/面板。
- 不把 `dsh-prompt-hub` 与上游 `@sunjuntao/dsh-prompt-library` 合并。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.2 的 `conversation.input.overlay` 槽、`[data-composer-overlay]` 契约与宿主 `Modal`；既有 `20261113-prompt-hub` 已实现的数据与交互。
- **Downstream**：后续输入框浮层类插件可参考本 spec 的槽锚点方式；词库数据面维持现状，不作破坏性变更。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261113-prompt-hub` 需求 1（同宽/贴近/滚动/焦点循环/Esc/外点/role）与删除确认行为必须保持；该 spec 已 `implementation-complete`，本 spec 是新边界，不改写其 requirements/design/tasks，但在 requirements 中重述这些不变量；`docs/limits/prompt-hub.md` 的锚点与弹窗/降级说明同步收口。

## Constraints

- 项目启用 UI 设计门：requirements 阶段按 `ui-design-gate.md` 判定 `ui_design.required`；若删除确认弹窗或浮层锚点构成屏级结构变化则走 UI 门，否则留 `required: false` 理由。
- 宿主契约：fixed 浮层必须 portal 到 document.body；`conversation.input.overlay` 在 session 作用域内渲染，切换 session 时浮层与状态不能串。
- 不得依赖未导出的宿主 DOM 私有标记；若测量仍需读取槽容器，使用槽 props/ref 或宿主公开的 measure 契约；`clip-action` 的既有行为作为回归重点。
- 宿主 `Modal` 的可访问名、焦点管理、Esc/遮罩关闭按宿主契约；删除确认的文案与按钮顺序不变。
- 版本 lockstep 与 `docs/limits/prompt-hub.md` 同批；验收输出 ≤40 行且带退出码；非部署不推远端。
