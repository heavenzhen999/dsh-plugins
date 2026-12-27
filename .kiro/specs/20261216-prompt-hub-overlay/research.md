# 差距分析（kiro-validate-gap）

日期：2026-12-16
范围：feature `20261216-prompt-hub-overlay`；对照 `requirements.md` 与现有 `dsh-prompt-hub` / 共享包 / 宿主契约（本仓已安装的 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2`、`@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2`）及既有 `20261113-prompt-hub` 产物。

## 1. 现状与需求—资产映射

| 需求 | 现状资产 | 差距标签 | 结论 |
| --- | --- | --- | --- |
| 1 浮层挂载与几何锚定 | `src/client/components/panels/prompt-hub-launcher.tsx`、`prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`、`behaviors/panel-anchor.ts` | Missing | 面板目前由启动按钮在同一槽内直接渲染（`left` 槽内兄弟），未注册 `conversation.input.overlay`；加载态下 `conversation.input.overlay` 是 session 作用域 list 槽（`ui-conversation` 声明段），渲染在卡片内 `.overlayAnchor`（`height:0; position:absolute; inset:0 0 auto`）。需把面板拆成独立槽条目并保留 portal 到 `document.body` 的 fixed 浮层。 |
| 2 去除私有锚点依赖 | `behaviors/panel-anchor.ts`（`[data-composer-card]` + `--dsh-composer-card-max-width` / `--dsh-chat-content-width` 降级）、`prompt-hub-panel.tsx`（`CHAT_CONTENT_WIDTH_VARIABLE` 与 viewport 兜底）、`prompt-hub-launcher.tsx`（`focusComposerInput` 查卡片） | Missing / Constraint | 锚点、面板宽度与回焦兜底三处都读私有标记/变量。需改为槽条目自身 ref/容器测量；无有效几何时不渲染错位浮层。回焦需改走宿主公开 `focus` 能力或在槽上下文内回退，不得再查 `[data-composer-card]`。 |
| 3 会话隔离与共享状态 | `src/client/index.ts` 的 `createClientShares` 持单一 `createPanelState()`，按钮与面板经同一 shares 共享 | Missing | 当前状态是进程级单例，跨会话共享。需按 session 隔离（打开/筛选/表单态），且 `conversation.input.left` 按钮与 `conversation.input.overlay` 浮层两个条目对同一 session 读同一实例；`inject: (sessionId) =>` 可拿到 session 标识（`ui-slots` README：session 槽 inject 工厂参数为 `sessionId`），需在装配层建立按 session 的 store 并以 slot inject 传入两侧。 |
| 4 焦点、键盘与关闭语义 | `prompt-hub-panel.tsx` `dialogRef`、`useEffect` 聚焦搜索框、`handleKeyDown` Tab 循环/Esc、document 外点监听（`composedPath` 排除面板与触发按钮） | Constraint | 现有焦点循环与外点判定在面板内自管；迁移后外点监听需继续排除槽条目自身与按钮，并处理删除弹窗 portal 到 body 后的路径判定。 |
| 5 删除确认迁宿主 Modal | `prompt-hub-panel.tsx:638-678` 自绘 `modalBackdrop`/`modal` + `role="dialog" aria-modal="true"`；CSS `.modalBackdrop/.modal`；默认焦点取消、Esc 先关弹窗、遮罩取消、焦点回删除按钮 | Missing / Constraint | 宿主 `Modal`（`@deepseek-ai/dsh-client-ui-primitives`）已导出：`open/onClose/title/children/footer/headless/className/backdropBlur/onKeyDownCapture/shortcutModal`；portal 到 `document.body`、root `z-index:1000`；`useModalLayer` 负责 Esc/Tab 循环/初始焦点（`[data-modal-autofocus]`，否则首个可聚焦）与关闭后恢复先前焦点。现有 DOM 顺序为「删除」在前、「取消」在后，若不标 `data-modal-autofocus` 会先聚焦「删除」，须按宿主公开契约标在「取消」，保持按钮顺序不变。 |
| 6 剪藏排除不变 | `panels/clip-action.ts` 从 `panel-anchor.ts` 导入 `COMPOSER_CARD_SELECTOR`，并与 `[data-composer-seat]`、插件面标记一起排除 | Constraint | 删除锚点私有选择器时不得连带删掉剪藏排除；`clip-action` 仍依赖 `[data-composer-card]` 与 `[data-composer-seat]` 两种宿主内部标记。是否收窄以宿主公开替代为准，先保留独立常量/行为并在设计阶段确认替代路径，回归选区行为。 |
| 7 既有功能与配置不回归 | 现有需求 1–9 的测试；`tests/stubs/ui-primitives.ts` 尚无 `Modal`；`docs/limits/prompt-hub.md` 记录锚点/降级；`package.json` / `src/version.ts` 0.16.0；共享包槽名测试 `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`（当前 10 条钉值与计数）、共享 README 导出使用方清单与 `docs/limits/plugin-shared.md`（当前 v0.16.0、上游官方槽名九条清单） | Missing | 需补宿主 `Modal` 测试替身（参照其他包 `tests/stubs/ui-primitives.ts`），更新锚点/弹窗/降级相关测试与 limits 文档，本包五处版本 lockstep 收口到 `0.17.0`；共享包槽名/测试/README/limits/版本按需求 8 在 spec 1 之后同批收口。 |
| 8 共享槽名与版本同批收口 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`src/client/index.ts`、`tests/client/contracts/slot-names.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`、`package.json`、`tests/version.spec.ts`；上游 `20261216-ui-context-menus` 清理后为 10 条，阶段 11 统一版本目标 `0.17.0` | Missing / Constraint | `R-2-CM-SHARE-4` 要求新增共享导出同批提供测试引用与使用方清单；roadmap 规定共享槽名/导出/测试/README/limits 写面严格按 spec 1（清理后 10 条）→ 本 spec（追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条）→ spec 2（追加 hero/shell 两常量后 13 条）串行，不并行改该文件；共享版本四处 lockstep 点位（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`，`src/version.ts` 仅工厂无字面量）同为 `0.17.0`，不设 `0.18.0`。 |

## 2. 关键发现与约束

1. **宿主槽已存在但 `[data-composer-overlay]` 属性在已安装包中未见**：`@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2` 已声明 `conversation.input.overlay: { kind: 'list', scope: 'session' }` 并在卡片内渲染 `overlayAnchor` 容器；其 CSS 出现 `[data-conversation-composer-overlay]` 选择器，但渲染代码未设置该属性，brief 所述 `[data-composer-overlay]` 也未出现。**Research Needed（design 首先核实）**：以目标 DSH 0.2.2-rc.2 实际契约与 DOM 为准；倾向由槽条目自身渲染一个可测量包装节点（在卡片内的槽容器中），用其自身/槽容器 ref 求几何，不依赖未公开 data 属性；若只能依赖宿主标记，须确认其为宿主公开契约并经复验。
2. **槽条目与宿主 Modal 的层级/路径交互**：面板保持 portal 到 `document.body`、`z-index:990`；宿主 `Modal` portal 到 body、`z-index:1000`，高于面板。`Modal` 的遮罩点击/卡片点击在面板 document 外点监听看来位于面板之外，若面板外点逻辑不感知删除弹窗打开态或不在 Modal 子树内放行，会误关整个面板。**设计必须处理**：删除弹窗打开期间，面板的外点判定要把宿主 Modal 的 portal 子树排除或以外点暂停；并确保面板自己的 `handleKeyDown` 不再抢先对 Esc `preventDefault`，把 Esc 交给宿主 `useModalLayer`（其监听挂在 document 上，若面板先 `preventDefault` 则宿主 Esc 失效）。Esc 两段顺序（先弹窗后浮层）需在真实宿主下实测。
3. **焦点恢复归属**：宿主 `useModalLayer` 打开时记录 `document.activeElement` 并在关闭时恢复；现有面板还有 `deleteTriggerRef` 显式回焦。设计需明确唯一焦点恢复点（避免双写冲突）：宿主 Modal 负责恢复时，插件不再重复 `focus`，或保留显式回焦且验证宿主恢复顺序不互相覆盖。
4. **headless 形态**：现有删除确认没有默认标题栏/关闭图标，视觉为居中卡片 + 正文 + 「删除 / 取消」两钮；宿主非 headless 会多出 header 与关闭按钮，改变文案/版式。应使用 `headless` + `className` 保留现有版式与文案键；`title` 仍传现有可访问名（`Modal` 在 headless 下也以 `title` 作 `aria-label`），可评估是否需要新增可访问名文案键（若沿用现有 `KEY.panelDelete` 则无新增 i18n）。
5. **状态隔离要重构共享面**：`createClientShares()` 当前只造一份 `PanelStateApi` 并被按钮与面板共享。改为按 sessionId 取实例（Map/闭包缓存），装配面 API 需同时给按钮槽与浮层槽同源实例；卸载/切换会话不得泄漏未清理的每会话状态（或按会话缓存的可接受生命周期在设计明确），并保证现有 `PromptHubLauncher` / `PromptHubPanel` 单测与装配测试能显式注入。
6. **按钮与面板拆分**：`PromptHubLauncher` 目前自己渲染 `PromptHubPanel`（`<PromptHubLauncher ...><PromptHubPanel .../></>`）。迁移后按钮仍在 `conversation.input.left`，面板改由 `conversation.input.overlay` 条目渲染；两者通过会话状态协作，打开/关闭由按钮与外点/Esc 共同驱动。必须保留：按钮 `aria-expanded`、`aria-haspopup="dialog"`、外点排除按钮、`PromptHubPanel` 的 props/测试可直接驱动的装配能力。
7. **共享槽名常量与同批收口**：`docs/standards/1-client-注册与槽位.md` R-1-CL-SLOT-1 禁止在 `src/client/**` 写槽名字面量；新增 `conversation.input.overlay` 须先把 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'` 加入 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 并从共享 `client/index.ts` 导出，再在注册点引用。按 `roadmap.md` 依赖顺序，共享包写面严格串行：`20261216-ui-context-menus` 清理后 10 条（删伪槽、加 `CONTEXT_MENU_ICON_SLOT`）→ 本 spec 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条 → `20261216-git-worktree-hero-slot` 追加两个常量后 13 条；本 spec 不修改上游产物、不提前写下游常量、不与其它 spec 并行改共享文件。每次均同步共享槽名测试（钉值 + 两两不同计数）、README 导出使用方清单（消费包与消费文件，满足 `R-2-CM-SHARE-4`）与 `docs/limits/plugin-shared.md` 槽名清单/计数。阶段 11 共享版本四次统一按 `0.17.0` 目标（spec 1 从 `0.16.0` 升至 `0.17.0`，本 spec 与 spec 2 保持并核对点位），点位为 `package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md` 四处（`src/version.ts` 仅版本工厂无字面量），不设 `0.18.0`。
8. **剪藏依赖保留**：`clip-action.ts` 的排除集合含 `COMPOSER_CARD_SELECTOR`（从 `panel-anchor.ts` 导入）与 `[data-composer-seat]`。移除 `panel-anchor.ts` 里的锚点查询后，要么把该选择器迁移为 `clip-action` 自己的常量，要么以宿主公开替代替换；无论哪种都须保持既有排除用例全绿，且不把私有锚点查询链带回浮层定位。设计阶段核实宿主 rc.2 是否有公开替代（事件 target / 槽引用）；没有则保留选区排除现状并注明为已知私有依赖。
9. **无 CSS 变量/viewport 兜底**：`prompt-hub-panel.tsx` 还有 `CHAT_CONTENT_WIDTH_VARIABLE` 与 `placement.kind='viewport'` 兜底，面板 CSS 也依赖宽度。需求 2.1/2.3/2.4 要求无私有变量降级、无有效几何不渲染错位浮层；设计需说明无几何时的渲染态（不渲染面板或等有效测量后渲染）与测试替身如何模拟槽容器。
10. **测试与文档成本**：`tests/client/behaviors/panel-anchor.spec.ts`、`prompt-hub-launcher.spec.tsx`、`prompt-hub-panel.spec.tsx`、`clip-action.spec.*`、`tests/client/index.spec.ts` 均可能需要夹具调整（`data-composer-card` 夹具改为槽容器/ref 夹具）；`tests/stubs/ui-primitives.ts` 需新增 `Modal` 忠实替身；`docs/limits/prompt-hub.md` 依赖面表与描述需收口，本包五处版本 lockstep（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/prompt-hub.md`）同步到 `0.17.0`；共享包槽名测试/README/limits 与四处版本点位按需求 8 在 spec 1 之后同批更新并核对。

## 3. 实施方式选项

### 方案 A：扩展现有模块（最小改动）
- 改 `panel-anchor.ts`：保留接口形状的 `PanelAnchorApi`，把测量源从 `document.querySelector('[data-composer-card]')` 改为由面板/槽条目提供的测量元素 ref（`measureElement(element)`），删除 CSS 变量降级；`register.ts` 新增 `registerPromptHubOverlay` 注册 `conversation.input.overlay`，面板组件由该条目渲染；`PromptHubLauncher` 只渲染按钮 + 状态订阅。
- 改 `client/index.ts`：增加按 sessionId 的 `PanelStateApi` 工厂/缓存，两个注册点在 inject 上用 `sessionId` 取同一实例。
- 改 `prompt-hub-panel.tsx`：删除自绘删除弹窗节点，接入宿主 `Modal`（headless + `data-modal-autofocus` + 移除重复 Esc 处理 + 外点排除 Modal）。
- 取舍：改动集中、复用现有面板/表单/测试；但 `panel-anchor.ts`、`prompt-hub-panel.tsx`、`prompt-hub-launcher.tsx` 都会变复杂，状态隔离与两个槽注册需要谨慎处理。

### 方案 B：新建组件/模块
- 新建 per-session 状态管理器模块、新的 overlay 槽条目组件、新的 Modal 封装组件；旧 `PromptHubPanel` 保留大部分内容仅替换弹窗段。
- 取舍：职责更清楚、便于独立测试；但会引入更多文件与胶水层，对「迁移现有实现」而言可能过度设计，且仍要改旧面板与注册点。

### 方案 C：混合（推荐进入 design 评估）
- 保留现有 `PromptHubPanel` 主体与表单/列表逻辑；把「锚点来源」「每会话状态」「删除确认弹窗」三处抽为可注入/可单独测试的小单元：`PanelAnchorApi` 接受槽条目元素测量（改 `panel-anchor.ts` 或等价小模块）；`client/index.ts` 增加 per-session 状态访问器（或 `panel-state.ts` 增加工厂缓存）；新增 `delete-confirm-modal.tsx` 承载宿主 `Modal` 配置与焦点契约；`register.ts` 增加 overlay 注册助手。
- 取舍：比方案 A 多一个小弹窗组件/寄存器，换来宿主 Modal 语义和焦点/Esc 行为可独立验证、不把面板测试与宿主 Modal 测试耦合过深；比方案 B 少一层抽象。

## 4. 工作量与风险

- 工作量：**M（3–7 天当量）** — 涉及两个槽注册、按会话状态、锚点测量重构、宿主 Modal 迁移、剪藏排除保留、测试夹具与文档 lockstep。
- 风险：**中** — 宿主 `conversation.input.overlay` 的实际 DOM 标记与契约在已安装包中与 brief 描述存在差异（`[data-composer-overlay]` 未观察到），且 es/外点/焦点顺序需真实宿主验证；`Modal` 的 `useModalLayer` 与面板自管 Esc/外点/焦点存在交互风险；其余为常规组件与测试改造。

## 5. 面向设计阶段的建议（Research Needed）

1. 以目标 DSH 0.2.2-rc.2 宿主/包为准核实 `conversation.input.overlay` 槽条目的容器形态与可测量契约，决定锚点测量实现（优先槽条目自身 ref/槽容器，不读私有选择器）；明确无几何时的渲染行为。
2. 确定会话 id 在 `conversation.input.left` 与 `conversation.input.overlay` 两个条目上的注入/取得方式，以及按会话状态的缓存与清理策略（含 `apply` 重载/HMR 时释放）。
3. 确定删除确认使用宿主 `Modal` 的具体形态（headless 与否、`title`/可访问名复用、`data-modal-autofocus` 落点），并设计验证「Esc 只关弹窗不关面板」「遮罩/卡片点击不触发面板外点」「取消/确认后焦点回删除按钮」的测试与实测点；明确与面板自管焦点循环/Esc/外点的去重边界。
4. 确定剪藏排除对 `[data-composer-card]` / `[data-composer-seat]` 的处置（保留为独立常量或宿主公开替代），并保留行为回归测试。
5. 确认共享槽名常量新增/导出（`dsh-plugin-shared`）及与本批 spec 1/spec 2 的顺序（上游 10 条 → 本 spec 11 条 → 下游 13 条）、同批测试/README 导出使用方清单/limits 清单计数与共享版本四处 lockstep `0.17.0`；确定本包五处版本点位与 `docs/limits/prompt-hub.md` 同步内容，不改上游产物、不设 `0.18.0`。

（kiro-validate-gap 结论：差距分析完成；未发现需求内部矛盾或缺失到阻塞设计的条目；上述 5 项为设计阶段必须先行调研/决策的项。）

---

## 6. 设计 Discovery 与综合记录（kiro-spec-design）

### 6.1 采用的调研与编码模式

- 类型：扩展既有插件（`design-discovery-light`）；在已安装的 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2`、`@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 源码与类型声明中核实槽声明、会话标准 props、`Modal` 与 `useModalLayer` 契约；参考同仓 `dsh-cost-panel/src/client/components/panels/instance-dialog.tsx` 与 `dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx` 的宿主 `Modal` headless 用法；参考 `dsh-git-worktree/src/client/index.ts` 的 session 作用域槽与 `sessionId` 处理模式。
- 约束核实：
  - `conversation.input.overlay` 声明为 `kind: 'list'`、`scope: 'session'`；平台向严格 session 槽条目提供 `sessionId`、`useInput`、`inputActions` 等标准 props，注册 `inject(sessionId)` 可注入会话绑定面。
  - `Modal` 的 `useModalLayer` 在 document 上监听 Escape/Tab，打开时记录 `document.activeElement`、按 `[data-modal-autofocus]`（缺省首个可聚焦元素）落焦，关闭时若原焦点仍连接则恢复；Escape 与遮罩点击统一走 `onClose`；默认渲染标题栏/关闭钮，`headless` 仅保留卡片、遮罩、Escape 与 `aria-label`。
  - `Modal` root 固定 portal 到 `document.body`、`z-index: 1000`；词库面板 portal 到 body、`z-index: 990`，层级成立。

### 6.2 设计综合（泛化 / 自建与采纳 / 简化）

- **泛化**：按钮与面板的「同一会话绑定」（开放状态、过滤状态、表单目标、触发按钮引用、会话回焦）抽成 `PanelSession`，由槽 `inject(sessionId)` 注入到两个槽条目；库数据（entries/degraded）保留为跨会话共享的库快照，按会话创建的面板状态只持有本地 UI 状态并投影库快照。避免为每个会话复制库数据或为每种槽各造一份共享逻辑。
- **采纳而非自建**：
  - 浮层挂载采纳宿主 `conversation.input.overlay` 槽；删除确认采纳宿主 `Modal` 与 `useModalLayer`（焦点、Esc、遮罩、portal、ARIA 统一由宿主提供），不自建等价弹窗层。
  - 锚点测量不引入新依赖或私有 DOM 选择器：由 overlay 槽条目自身渲染一个零高探针节点并以 `getBoundingClientRect` + `ResizeObserver` 测量；不读取宿主 CSS 变量降级链，也不查询宿主内部 data 选择器。设计不依赖 brief 中未在已安装源码出现的 `[data-composer-overlay]` 属性；目标宿主若提供公开容器是等价替代，但实现统一走自身探针测量。
  - 会话状态管理不引入额外状态库；复用现有 `createPanelState` 的纯 store 形态，在其上增加共享库/会话投影与按 `sessionId` 的惰性缓存（`Map<string, PanelSession>`），生命周期随 `apply` 闭包与槽注册释放。
  - 删除确认弹窗沿用现有文案键、按钮顺序与测试标识；版式继续用现有 token 样式（headless + 自定义 className），不新增视觉设计。
- **简化**：
  - 不新建通用「浮层管理器」抽象；`prompt-hub-overlay.tsx` 只做探针 + 面板接线，`delete-confirm-modal.tsx` 只做宿主 `Modal` 配置与文案/按钮排布。
  - 按钮组件删去随面板迁走的草稿写入、表单保存/删除、锚点持有与回焦逻辑，只保留按钮渲染与开合切换，降低两个槽之间的耦合。
  - 面板内不再保留 viewport 兜底定位与 `--dsh-chat-content-width` 读取；无有效几何时不渲染面板（需求 2.3），单一几何形态。
  - 剪藏排除的选择器依赖不从锚点模块导入，也不在本次改行为：保留为剪藏模块自持的宿主排除集合，待在设计/实现中确认公开替代后再另行收窄；避免把剪藏行为与浮层迁移绑死。

### 6.3 关键设计决策（写入 design.md）

1. 槽注册与共享同批收口：`dsh-plugin-shared` 在 `20261216-ui-context-menus` 清理后的 10 条槽名基础上追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'` 常量（总数 11 条）并从 `client/index.ts` 导出，同批更新槽名测试（钉值 + 11 条两两不同）、README 导出使用方清单（消费包 `dsh-prompt-hub` 与消费文件，满足 `R-2-CM-SHARE-4`）、`docs/limits/plugin-shared.md` 槽名清单/计数与四处版本 lockstep `0.17.0`（不改既有 10 条槽名语义、不改上游/下游产物、不设 `0.18.0`）；`dsh-prompt-hub` 用 `registerPromptHubOverlay` 注册独立浮层槽条目（session list），与按钮槽条目同受「提示词」按钮开关门控，关闭时两个条目一并卸载。
2. 按钮与面板分离：`PromptHubLauncher` 只渲染按钮（记录触发节点到会话绑定）；`PromptHubOverlay` 渲染零高测量探针并承载 `PromptHubPanel`（面板自身仍 `createPortal` 到 `document.body`）。两者经 session `inject` 共享同一会话状态与触发引用。
3. 会话隔离：`ClientShares.sessionOf(sessionId)` 返回缓存的 `PanelSession`（独立 UI 状态、触发引用、绑定会话的保存/删除动词）；库数据快照在 `refresh` 时写入共享库投影，所有会话状态读同一库快照；切换会话不迁移 open/filter/form。
4. 删除确认：改用宿主 `Modal` headless + `className`；标题取现有 `panelDelete` 作为 `aria-label`，正文与按钮文案不变，按钮顺序「删除」「取消」不变，`data-modal-autofocus` 标在「取消」；打开前把焦点同步交给触发删除按钮（保证宿主记录的原焦点为删除按钮并在关闭时恢复）。打开期间面板暂停自身外点关闭与 Esc 处理，Esc/遮罩/焦点循环/恢复全部交给宿主 `useModalLayer`；确认/取消的删除流程与失败提示保持既有行为，删除失败不伪造成功。
5. 回焦：`resolveReturnFocus` 优先使用宿主公开的 `conversation.input.for(session).focus()`；无该能力时回退聚焦当前会话的触发按钮（不再查询 `[data-composer-card]` 或输入框 DOM 选择器），不抛错。
6. 文档与版本：`docs/limits/prompt-hub.md` 更新依赖面表（槽挂载、探针锚点、宿主 Modal、保留的剪藏排除依赖）与版本号，`README.md` 同步功能描述；本包 `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、limits 头部五处 lockstep 到 `0.17.0`；共享包四处 lockstep 点位（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`，`src/version.ts` 仅工厂无字面量）保持并核对为 `0.17.0`，不设 `0.18.0`；不推送远端。

### 6.4 风险与未决项

- 目标宿主 rc.2 实际 `conversation.input.overlay` 槽容器的布局尺寸需在实现/部署后复验探针 rect 是否覆盖卡片宽度与上沿（已安装 0.1.1-rc.2 的 `overlayAnchor` 为 `position:absolute; inset:0 0 auto; height:0`，探针宽 100% 可继承卡片宽高）；若真实宿主槽容器宽度为 0，则需在设计允许范围内改用宿主公开测量契约或调整探针布局，不改需求。
- 宿主 `Modal` 与面板 `document` 外点监听/Esc 的时序需在真实宿主与测试替身两侧验证（Esc 两段顺序、遮罩点击不连带关面板、取消/确认后焦点回删除按钮）；`useModalLayer` 监听挂在 document，面板不得在冒泡前 `preventDefault` 其 Escape。
- 共享槽名文件/测试/README/limits 的并发修改风险由顺序约束排除：本 spec 必须在 `20261216-ui-context-menus` 完成后、`20261216-git-worktree-hero-slot` 之前执行；实现前先确认上游清理后槽名表为 10 条，不满足则停下报 blocker。共享版本目标固定 `0.17.0`，不得由任一后续 spec 改成 `0.18.0`。


---

## 7. 设计评审与校验记录

- **kiro-validate-design（2026-12-16）**：**GO**
  - 评审摘要：设计以宿主槽与宿主 `Modal` 为集成边界，完整覆盖 `requirements.md` 的 1.1–8.4（含 2026-12-17 跨规格修订新增的需求 8）；Boundary Commitments、File Structure Plan、组件契约与依赖方向清晰，可拆为有边界任务。已识别并纳入：Modal portal 经 React 树冒泡对面板 `onKeyDown` 的 Esc/Tab 影响（面板在弹窗打开时整体让渡）、遮罩点击同一次 click 冒泡到 document 的外点误关守卫、按钮开关关闭时关闭各会话打开态。
  - 关键问题：无阻断性焦点；保留风险（宿主 rc.2 实际探针布局、真实宿主焦点/ Esc 时序）已在 `research.md` §6.4 与测试/人工验证点中列明。
  - 优势：批准宿主公开能力而非自建弹窗/锚点契约；按会话状态与共享库分层清楚；测试策略覆盖焦点、遮罩、剪藏回归与装配门控。


---

## 8. 任务计划评审记录

- **Task Plan Review Gate（2026-12-16）**：通过（2026-12-17 跨规格修订后复跑）。37 个需求 ID 全部至少映射到一个任务（脚本核对 0 缺失、0 未知名，含 8.1–8.4 映射到任务 1.2/3.4/4.1）；设计组件、契约、集成点、开关门控、文档/版本与验证关注点均有任务承接；隐含前置（依赖安装/基线、共享槽名常量、剪藏解耦先于锚点移除、宿主 Modal 组件先于面板迁移、会话绑定先于装配）已显式化；并行标记仅用于边界与文件互不重叠的任务（1.3 clip-action、1.5 panel-state、2.2 DeleteConfirmModal）。
- **任务图合理性评审（2026-12-16，inline）**：PASS。任务图无隐藏前置、无依赖环、边界无重叠；收尾三票按模板固定为 4.1 特性级校验、4.2 完成断言、4.3 证据落盘与复核，未标 `(P)`、未标可选、未合并。
- 任务计数：21 个复选任务（4 个主任务 + 17 个子任务/票）；任务 1.2 扩为共享包槽名常量同批收口（含测试/README 导出使用方清单/limits 清单计数/共享版本四处 lockstep），仍为 1 个执行单元。


---

## 9. 跨规格评审 NEEDS_FIX 整改记录（2026-12-17）

- **来源**：lead 转发跨规格评审 NEEDS_FIX，仅修订 `.kiro/specs/20261216-prompt-hub-overlay/` 下产物，不改 roadmap、上游 `20261216-ui-context-menus` 或其它 spec。
- **关键修正**：
  1. `dsh-plugin-shared` 同批收口（`R-2-CM-SHARE-4`）：`requirements.md` 新增需求 8（8.1–8.4）明确上游迁移后 10 条基础上追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后总数 11 条、不改既有 10 条槽名语义、同批更新 `slot-names.spec.ts`（钉值 + 11 条两两不同）、共享 `README.md` 导出使用方清单（登记 `dsh-prompt-hub` 与消费文件）与 `docs/limits/plugin-shared.md` 槽名清单/计数；`design.md` 补充共享包层组件、文件清单、追溯表、测试与校验；`tasks.md` 任务 1.2 扩为同批收口并加入顺序前提与验证命令；`research.md` 更新映射、约束、决策与风险。
  2. 共享包版本 lockstep 点位明确为 `package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md` 四处，目标 `0.17.0`、不设 `0.18.0`（`src/version.ts` 仅版本工厂无字面量）；本包五处点位同为 `0.17.0`。
  3. 顺序明确为 `20261216-ui-context-menus`（清理后 10 条）→ 本 spec（追加 1 条后 11 条）→ `20261216-git-worktree-hero-slot`（追加两个常量后 13 条）；本 spec 不改上游产物、不提前写下游常量。
  4. `design.md` 将「不修改既有 10 条槽名或语义」修正为「不改上游迁移后的既有 10 条槽名语义，追加 1 条后总数 11」，并同步 File Structure Plan、Modified Files、Architecture/边界、测试与风险中的数量/文件/顺序说明。
  5. `spec.json` 将 `ready_for_implementation` 由 `false` 置为 `true`（phase=`tasks-generated`，requirements/design/tasks 三项 approvals 均为 true，ui_design.required=false），同步 `updated_at`。
  6. 降级登记（`docs/standards/2-common-能力降级.md`）：本 spec 不涉及登记数据行变更，未改条款正文或其他产物。
- **任务计划复核**：需求覆盖脚本核对 37 个需求 ID 零缺失、零未知名；任务图合理性仍为 PASS（inline）；任务数 21 不变。规格文本为修订后版本，批准状态沿用已批准（未强置审批、未修改其它 spec/roadmap）。
