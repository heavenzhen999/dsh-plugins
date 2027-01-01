# 差距分析：20270101-prompt-hub-simplify

> 生成阶段：`kiro-spec-requirements` 调研 + `kiro-validate-gap`（2027-01-01）。`requirements.md` 仍为 `kiro-spec-init` 初始化模板（需求未定稿，`approvals.requirements.generated=false`）；按 `kiro-validate-gap` 兜底口径「差距分析可反过来为需求修订提供依据」先行落盘，用于回传 **BLOCKER（B-Q5）**，未进入 design / tasks。

## 1. 分析摘要

1. **B-11 可行且边界清楚**：`dsh-prompt-hub` 的输入区浮层已挂在 `conversation.input.overlay`，但自持「探针 + `ResizeObserver` + portal + 无几何不渲染」定位链；DSH 0.4.0-rc.2 的该槽落位在输入卡片内的 `.overlayAnchor`，宿主同槽菜单用纯 CSS 锚定 + `useAnchoredMaxHeight`（本包已依赖的 `@deepseek-ai/dsh-client-ui-primitives/client` 导出），删除自建定位不需要宿主新增能力。
2. **B-12 存在需求级阻断（B-Q5）**：网页端剪藏从「自绘 fixed 浮标 + 四向锚点 + z-index 995」改到宿主 `text-interaction` 后，可见手势与层级由宿主决定，且宿主契约没有唯一答案：
   - 宿主 `text-interaction` 只提供 `selection` / `contextmenu` 两种触发；surface 由宿主放在滚动列内绝对定位、`z-index: 6`、随正文滚动并被滚动容器裁切，插件拿不到方向与层级控制权；
   - 宿主自带的 `message-quotes` 已对 `selection` 触发注册 `quote` 交互并声明 `open()`；注册表按注册顺序取第一个 `open()` 的消费者，单次手势只有一个 surface 生效；其它选区动作的扩展位是 `message-quotes` 声明在 `QuoteSelectionAction` 内的 `conversation.chat.selection-actions` 子槽；
   - 这使网页端剪藏是「self 注册 `selection` 竞争 / 挂进 quote 胶囊的 `selection-actions` / 改 `contextmenu` / 保留自绘浮标」成为**产品行为选择**，并且会使已批准要求（`20261229-prompt-hub-clip-entry` 的网页四向锚点、网页不提供右键入口、方向配置热更新）失效或改变。该裁决不能从现有宿主契约推出，按硬边界停止并回传 `BLOCKER`。
3. **UI 设计门未判定**：`approvals.ui_design.required` 保持 `null`（不得预设 `false`）。B-11 只换定位机制；B-12 的最终手势/呈现方式未定，是否触及可见浮层结构取决于 B-Q5 裁决，需求未定稿前不判定。

## 2. 现状调查

### 2.1 B-11：面板定位现状

- 槽位与条目：`packages/dsh-prompt-hub/src/client/components/panels/register.ts:21-24` 定义 `PROMPT_HUB_OVERLAY_ID='prompt-hub-overlay'`、`PROMPT_HUB_OVERLAY_ORDER=12`；`:160-191` 把浮层注册进 `conversation.input.overlay`（槽名取 `dsh-plugin-shared` 的 `CONVERSATION_INPUT_OVERLAY_SLOT`）。
- 探针与 portal：`src/client/components/panels/prompt-hub-overlay.tsx:61-86` 渲染零高探针 `data-testid="prompt-hub-overlay-probe"` 并创建 `createPanelAnchor(probeRef)`；`src/client/components/panels/prompt-hub-panel.tsx:15, 437` 用 `createPortal` 把面板挂到 `document.body`。
- 定位与观察：`src/client/behaviors/panel-anchor.ts:31-78` 用 `getBoundingClientRect` 测量探针，并以 `ResizeObserver`（探针 + 父容器）、`window resize/scroll`（捕获）经 rAF 重算；宽为 0 或非有限时返回 `null`。
- 无降级面板缺口：`prompt-hub-panel.tsx:412` `placement === null` 时 `return null`（`:137` 产生 `null`），即探针缺失 / 宽度无效时面板整体不渲染；`docs/limits/prompt-hub.md:15-17, 50` 已登记。`panelPlacement`（`prompt-hub-panel.tsx:136-154`）按锚点矩形计算 `left/width/bottom/maxHeight` 行内样式。
- 样式：`src/client/components/panels/prompt-hub-panel.module.css:3-18` 为 `position: fixed; z-index: 990`；`prompt-hub-overlay.module.css` 仅保留探针样式。
- 测试：`tests/client/behaviors/panel-anchor.spec.ts`、`panel-anchor-source.spec.ts`、`tests/client/components/panels/prompt-hub-overlay*.spec.*`、`prompt-hub-panel*.spec.*`、`tests/index.spec.ts` 等与探针/portal/几何计算绑定（具体清单以 `packages/dsh-prompt-hub/tests` 为准）。
- 文档：`docs/limits/prompt-hub.md:15-17, 50`、`docs/projects/internal-contracts/prompt-hub.md`（浮层定位与探针契约段）登记了「槽探针锚点」「浮层无降级面板」。

### 2.2 B-11：宿主 0.4.0-rc.2 可用契约（DSH 宿主源码调查）

- `packages/client/ui-conversation/src/client/skeleton/InputBar.tsx:470` 在输入卡片内渲染 `<div className={css.overlayAnchor} data-composer-overlay>{renderSlot('conversation.input.overlay', {})}</div>`；`InputBar.module.css:54-56` `.card { position: relative }`，`:155-159` `.overlayAnchor { position: absolute; inset: 0 0 auto; height: 0 }`。
- 同槽宿主菜单 `packages/client/ui-input-trigger/src/client/MenuView.module.css:1-9`：`position: absolute; bottom: calc(100% + 4px); left: 0; right: 0; z-index: 100`；`MenuView.tsx:9, 53` 用 `useAnchoredMaxHeight(listRef, MAX_HEIGHT, state, TOP_MARGIN)` 收口高度上限；`index.ts:48-49` 以 `id: 'slash-menu', order: 0` 注册同槽。
- `packages/client/ui-primitives/src/client/useAnchoredMaxHeight.ts:28-45` 从 `@deepseek-ai/dsh-client-ui-primitives/client` 导出；`packages/dsh-prompt-hub/package.json` 已把该包列为 devDependency / client inject。
- `packages/client/ui-commands/src/client/index.ts:55-56` 也以同槽条目承载 `popupSelect` 壳，说明槽内条目自持 CSS 锚定是宿主既有模式。

### 2.3 B-12：当前两条剪藏路径

- 环境分流：`src/client/index.ts:239-292` 用 `isDesktopRuntime()`（`src/client/behaviors/environment.ts`：`'dshDesktop' in globalThis`）二选一挂载，桌面注册交互，网页挂自绘浮标，两者互斥。
- 桌面路径：`src/client/components/panels/clip-interaction.ts:13, 43-89` 通过可选服务 `uiConversation.interactions.register({ id: 'prompt-hub-clip', onInteraction })` 只接受 `trigger === 'contextmenu'` 且 `readText()` 非空，调用 `preventDefault()` + `open()`；同 key `prompt-hub-clip` 注册 keyed 槽 `conversation.chat.text-interaction` 的 `PromptHubClipAction`。
- 网页路径：`src/client/index.ts:275-290` 调 `mountClipAction`（`clip-action-capture.ts:178-208`）→ `createClipAction`（`clip-action.ts:218-333`）：
  - 在 `document.body` 插入 `<button data-prompt-hub-surface>`，`position: fixed`、`z-index: 995`（`:33-34, 232-244`）；
  - 监听 `document` 的 `selectionchange` 与捕获阶段 `scroll`；
  - 选区三点须落在 `[data-conversation-scroll]` 内，排除 `[data-composer-seat]`、`[data-composer-card]` 与自身 `[data-prompt-hub-surface]`（`:11-24, 276-296`）；
  - `positionOf` 按 `clipAnchorDirection` 四向落点 + 对侧回退 + 视口夹取（`:128-215`）；配置变化由 `index.ts:283-285` 调 `recompute()`。
- 配置与文档：`src/shared/types/config.ts` / `src/shared/config.ts` 三键含 `clipAnchorDirection`（`up/down/left/right`，默认 `down`）；`docs/limits/prompt-hub.md:25-32, 51-53` 与 `docs/projects/internal-contracts/prompt-hub.md:58, 74-76` 把网页四向浮标、桌面右键、锚点方向仅网页生效写为现行契约。
- 已批准需求基线：`.kiro/specs/20261229-prompt-hub-clip-entry/requirements.md` 需求 3、4、5、7 规定：网页端选中非空文本显示剪藏浮标并支持四向上/下/左/右锚点与保存后热更新（4.1–4.4）、网页端不提供右键剪藏入口（4.6）、桌面端不显示网页浮标且方向不产生可见效果（3.7、5.2）、网页端三项配置均生效（5.3）；其 `spec.json` 的 `ui_design.required=false`。

### 2.4 B-12：宿主 0.4.0-rc.2 文本交互契约

- `packages/client/ui-conversation/src/client/contract/text-interaction.ts:5-35`：
  - `TextInteractionTrigger = 'selection' | 'contextmenu'`；
  - `TextInteractionGesture { trigger; hasSelection; readText(); preventDefault() }`；`TextInteractionRequest` 追加 `sessionId` 与 `open()`；
  - `TextInteractionSurface { trigger; dismiss(); readText(); clearSelection() }` 是 keyed surface 的宿主 props。
- 手势派发：`packages/client/ui-chat/src/client/chat/text-interaction.ts`
  - `selection`：`selectionchange` / 非拖拽 `pointerup` / Shift 键盘选区 `keyup` 后对命中文本的消费者派发（`:360-386, 398-413`）；宿主负责选区解析、跨来源判定与排除（`:161-176, 417-419`）；
  - `contextmenu`：在文本源根内右键时派发，命中已有选区才带文本，否则 `text=null`；键盘 contextmenu（`clientX===0 && clientY===0`）按点处理（`:414-441`）；
  - 派发回调里只有同步调用 `open()` 才生效，否则返回 `null`（`:349-359`；`ui-conversation/src/client/conversation/interaction-registry.ts:27-41`）。
- 仲裁：`interaction-registry.ts:27-41` 按注册顺序遍历所有已注册 `definition`，第一个在回调中 `open()` 的消费者胜出；单次手势只激活一个 keyed surface（`{ entryKey: active.id }`，`ui-chat/src/client/chat/ChatView.tsx:308-312`）。
- 宿主定位与层级：`ui-chat/src/client/chat/ChatView.tsx:247, 308-312` 把 surface 渲染在 `.column` 内的固定容器（`.textInteraction`）；`ChatView.module.css:533-540`：`position: absolute; z-index: 6; visibility: hidden; width: max-content`，注释写明位于 sticky 输入卡片之下，随滚动列滚动；`text-interaction.ts:270-327` 宿主计算位置：`selection` 以选区端点行水平居中，按空间自动放上方或下方（`above` 放不下优先下方 / 反向选区优先上方），`contextmenu` 用指针坐标；按 `visibleBounds`（含滚动容器与 composer 座位）夹取并设置 `maxWidth/maxHeight`；无有效交集时隐藏。插件组件无法指定方向、层级或逃出滚动列裁切。
- 宿主自带消费者：`packages/session/message-quotes/src/client/index.ts:36-46` 注册 `id: 'quote'`，仅 `trigger === 'selection'` 且 `readText() !== null` 时 `open()`；`QuoteSelection.tsx:33-62` 渲染选区浮动胶囊（「引用」按钮）并 `renderSlot('conversation.chat.selection-actions', owner)`；`packages/experimental/client-ui-sidechat/src/client/mount.ts:152` 以 `id: 'sidechat.selection'` 占用该子槽。`packages/bundle/web-app/package.json:179` 依赖 `@deepseek-ai/dsh-message-quotes`，属 web-app 内置装配。

## 3. 差距与约束映射

| 需求面 | 现状资产 | 差距标记 | 说明 |
| --- | --- | --- | --- |
| B-11 面板留在 `conversation.input.overlay` | `register.ts` 槽注册、共享槽常量 | Constraint | 槽名/条目 id/order 保持；无需新增槽 |
| B-11 CSS 锚定 + `useAnchoredMaxHeight` | 宿主 `.overlayAnchor`、`MenuView` 先例、`useAnchoredMaxHeight` 已可导入 | Missing | 面板外壳由 `fixed` 行内几何改为槽内 `absolute` 锚定；高度上限交宿主 hook |
| B-11 删除探针 / `ResizeObserver` / portal / 无降级缺口 | `prompt-hub-overlay.tsx`、`panel-anchor.ts`、`prompt-hub-panel.tsx:136-154,197-228,412,437`、`prompt-hub-overlay.module.css` | Missing | 需删除测量链与相关测试，改写面板渲染；同步 limits 与内部契约文档 |
| B-12 网页端迁宿主 `text-interaction` | 桌面已有 `clip-interaction.ts` + keyed surface；网页为 `clip-action.ts` 自绘 | **Blocked（B-Q5）** | 手势、surface 承载方式、层级与四向锚点配置的处置均需用户裁决（见 §4） |
| B-12 跨节点/代码块/表格选区与手势层级 | 宿主 `text-selection.ts` / `text-interaction.ts` 已有选区与位置逻辑，但本包仅消费桌面 `readText()` | Unknown / Constraint | 必须真实 GUI 验证，不以单元测试替代；源码行为只是待验证假设 |
| B-12 不新增 `/` 或 `/prompt` | 本包现无 `inputTriggers` / `commands` 注册 | Constraint | 方案不得引入 `ctx.inputTriggers`、`ctx.commandUi` 或 `#` 入口 |
| B-12 桌面右键入口与宿主互斥边界 | `clip-interaction.ts` 已注册 `id/key: prompt-hub-clip` | Constraint | 任何网页方案不得改变桌面右键行为与现有互斥语义 |
| 配置 `clipAnchorDirection` | schema/设置卡/四向定位/文档/已批准需求 20261229 | **Conflict** | 宿主 selection/contextmenu 定位均不接受方向参数；迁宿主后该配置在网页端必然失去可见效果，去留属产品裁决 |
| 真实 GUI 验证 | `docs/limits/prompt-hub.md:7,53`、`20261229-prompt-hub-clip-entry/task-back/host-verification-result.md` 均为 `MANUAL_VERIFY_PENDING` | Constraint | 任务须包含真实宿主的手动验证步骤与记录 |

## 4. BLOCKER：B-Q5（网页端剪藏手势与层级）

**结论：无法从现有宿主契约唯一确定，且与已批准需求冲突，需用户裁决后再写需求与设计。**

### 4.1 宿主契约给出的硬事实

1. 只有两种手势可选：`selection` 或 `contextmenu`；`onInteraction` 可按 `trigger` 自行取舍。
2. 单次手势只有一个 surface：消费者按注册顺序竞争，第一个 `open()` 者胜出。
3. `selection` 手势已有内置占用者 `message-quotes`（`id: 'quote'`），并把次级动作扩展位限定在其胶囊内的 `conversation.chat.selection-actions` 子槽（该槽仅在 `quote` surface 挂载时存在；现有占用者 `sidechat.selection`）。
4. surface 的定位与层级由宿主固定：滚动列内 `absolute`、`z-index: 6`、单列居中、按空间上/下自动选择、被滚动容器与 composer 座位裁切；插件不能指定四向方向，也不能使用 `fixed` 高层级。
5. 宿主不提供「独立网页端浮标」的等价能力；`contextmenu` 分支在网页端与桌面端同样可用，但网页右键入口与已批准需求 4.6 相反。

### 4.2 可选方案（供裁决，不代选）

| 方案 | 做法 | 影响 / 取舍 |
| --- | --- | --- |
| W1 自有 `selection` 消费者 | 网页端注册自己的 interaction，`trigger==='selection'` 且文本非空时 `open()` | 与内置 `quote` 按注册顺序竞争单一 surface；`quote` 先注册则网页剪藏可能永远不出现；`clipAnchorDirection` 失效；与 20261229 的独立浮标不同 |
| W2 嵌入 quote 胶囊 | 网页端向 `conversation.chat.selection-actions` 注册动作 | 依赖宿主启用 `message-quotes` 且选区被其接纳；入口变为 quote 胶囊内一项，不再独立悬浮；`clipAnchorDirection` 失效 |
| W3 改用右键菜单 | 网页端也走 `contextmenu`，与桌面同一入口形态 | 去掉网页端选区浮标与四向锚点，推翻已批准需求 4.1–4.6；与 20261229 的「网页无右键入口」相反 |
| W4 保留网页自绘浮标 | B-12 只做桌面既有路径的验证，网页继续自持并如实保留限制 | 与 brief 的 In scope（网页端迁宿主 text-interaction）及 0.4.0 调查的「定位与剪藏都改」方向不一致，需用户明确缩小范围 |

另需裁决：`clipAnchorDirection`（四向锚点）配置在 W1–W3 下是否删除、保留为无效项或在网页端隐藏；以及「手势层级」验证口径（宿主固定层级是否接受）。

### 4.3 BLOCKER 对流程的影响

- 需求阶段：网页端剪藏的触发手势与可见层级属用户可观察行为，B-Q5 未裁决前无法写出无歧义、可测试的 EARS 要求；按 `kiro-spec-requirements`「若草稿暴露出真实范围歧义或矛盾，停下来请用户澄清，不猜」停止。`requirements.md` 保持 init 模板，不置 `generated=true`。
- 差距分析：按 `kiro-heaven-custom` batch 内 `kiro-validate-gap` 规则，发现需求缺口/矛盾时停该 feature 并回执，不进入 design；本文件即回传依据。
- UI 设计门：`approvals.ui_design.required` 保持 `null`。B-Q5 的裁决决定是否触及可见浮层/组件结构（若落到 W2/W3 或宿主 surface 替换独立浮标），届时须在 requirements 定稿步骤按 `ui-design-gate.md` §三判定，不得预设 `false`。

## 5. 实施方式选项（仅 B-11，B-12 待裁决）

### 方案 A：扩展现有浮层槽条目与面板组件（B-11 推荐候选）
- 改动点：`prompt-hub-overlay.tsx` 去掉探针并直接渲染 `PromptHubPanel`；`prompt-hub-panel.tsx` 去掉 `createPortal`、`PanelPlacement`/`viewport` 状态与 `rect===null` 分支，改用 `useAnchoredMaxHeight` 与槽内 CSS 锚定；删除 `panel-anchor.ts` 与探针样式；同步测试、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`。
- 取舍：改动集中、贴合宿主同槽菜单的既有模式；需核对 `z-index` 与官方 slash 菜单共槽层级、输入卡片圆角/裁切，以及 `useAnchoredMaxHeight` 的 `signal` 参数取值（打开态/内容变化）。

### 方案 B：新建独立锚定容器组件
- 把槽内锚定壳封装为新组件供 `PromptHubPanel` 复用。取舍：便于单测，但当前只有一个消费者，增加一层无收益。

### 方案 C：混合（先壳后互操作）
- 同时改 B-11 与 B-12。取舍：在 B-Q5 未裁决前不可排期；B-11 与 B-12 无共享源码依赖（除同包 `client/index.ts` 槽门控），可分开推进。

**工作量与风险**：B-11 S–M / 低-中（模式成熟，风险在真实宿主共槽层级与裁切验证）；B-12 M–L / 高（宿主选区仲裁、内置 quote 竞争、配置语义变更与真实 GUI 验证）；整 feature 当前被 B-Q5 阻断。

## 6. 面向设计阶段的建议

1. 先由用户裁决 B-Q5（W1–W4 与 `clipAnchorDirection` 处置、可接受的层级），再补写 requirements 的网页端剪藏行为条款与 UI 门判定。
2. B-11 设计可直接复用宿主 `MenuView`/`.overlayAnchor` 模式与 `useAnchoredMaxHeight`，不引入新抽象。
3. 选区跨节点、代码块、表格与手势层级的验证必须是真实宿主 GUI 手动步骤；单测只覆盖几何/分流/组件契约，不替代真实验证（`docs/todo/20261230-0.4.0-限制升级调查.md` §3 已指出新选区手势视觉与层级由宿主控制）。
4. 若裁决结果使网页端行为变化，需同步更新已批准需求基线 `20261229-prompt-hub-clip-entry` 的相邻期望说明、limits 与内部契约文档；本 spec 不得在未裁决前自行改写这些需求。

---

# 差距分析更新与设计调研（2027-01-01，B-Q5 用户裁决后）

## 1. 用户裁决（B-Q5 关闭）

- **网页端剪藏采用 W2**：在宿主 `message-quotes` 引用选区胶囊声明的 `conversation.chat.selection-actions` 列表槽注册「存为提示词」动作；不再保留独立网页浮标；桌面端既有右键路径与双端互斥边界保持不变。
- **删除 `clipAnchorDirection`**：四向锚点配置项连同 schema、类型、默认值、设置字段、字典、测试、文档与 limits 影响一并在实现阶段移除（本阶段只写规格）。
- **显式取代**：用户确认这是对已批准 `20261229-prompt-hub-clip-entry` 网页端四向浮标 / 三项配置 / 网页无右键入口相关口径的显式取代；跨规格一致性评审后补列对 `20261216-prompt-hub-overlay` 需求 1.5、2.3、6.1–6.3（及 2.1/2.2/2.4 的测量职责）的取代，新对应条款见本规格需求 1.1、1.2、1.5、2.1、2.2、2.7、3.2、3.3；两旧 spec 文件均不修改，取代关系写入本规格 requirements 边界上下文与 design。
- **B-11 按原 brief**：面板留在 `conversation.input.overlay`，CSS 锚定 + `useAnchoredMaxHeight`，删除探针 / `ResizeObserver` / portal / 无降级面板缺口。
- **UI 设计门重判**：`ui_design.required = false`（理由已写入 `spec.json` 与 `requirements.md` 评审记录）：B-11 只换既有浮层的定位机制；B-12 删除既有自绘浮标，把本包自有动作组件（新增 selection 变体与 `.pillAction` 样式，文案取本包字典）注册进宿主既有引用选区胶囊的次级动作列表槽，按钮沿用宿主胶囊 token，不新增屏级页面、浮层、面板或弹窗，也不新增独立视觉取值；配置只删除既有设置卡一行下拉项；按 `ui-design-gate.md` §三 属「只改交互行为而布局不变」「只增删既有设置卡里的条目」，不新增或改动屏级页面/面板/浮层结构或既有屏区块划分与组件构成。

## 2. 更新后的差距映射

| 需求 ID | 现状资产 | 差距 | 设计落点 |
| --- | --- | --- | --- |
| 1.1–1.4 | 浮层条目在 `conversation.input.overlay`；宿主 `.overlayAnchor` 为 `position: absolute; inset: 0 0 auto; height: 0`（`InputBar.module.css:155-159`），同槽 `slash-menu` 用 `position:absolute; bottom: calc(100% + 4px); left/right:0; z-index:100` + `useAnchoredMaxHeight`（`MenuView.module.css:1-9`、`MenuView.tsx:9,53`） | Missing：面板外壳由 fixed + portal + `panelPlacement` 改为槽内 absolute 锚定 + `useAnchoredMaxHeight`；高度上限需要一个设计 cap 常量并接 `signal` | `prompt-hub-panel.tsx` / `prompt-hub-panel.module.css` |
| 1.2, 1.6 | `prompt-hub-overlay.tsx:61-86` 探针 + `panel-anchor.ts:31-78` 测量/订阅；`prompt-hub-panel.tsx:412` `placement === null` 不渲染；`prompt-hub-overlay.module.css` 仅探针样式；`panel-anchor*.spec.ts`、overlay/panel 测试大量断言几何 | Missing / 删除：删 `panel-anchor.ts`、overlay 探针 CSS、探针元素、`rect===null` 分支、`data-panel-placement`/`data-prompt-hub-surface` 标记（剪藏排除不再需要）与相关测试；`PromptHubOverlay` 直接渲染面板 | 同左 + `tests/client/**` |
| 1.5, 1.7 | 面板内容/焦点/Esc/外点关闭/回焦逻辑在 `prompt-hub-panel.tsx:255-406` | Constraint：只换定位与入口渲染，不改现有交互逻辑；`focusMovedRef` 不再等待 rect | `prompt-hub-panel.tsx` |
| 2.1–2.2, 2.4–2.5 | 宿主 `conversation.chat.selection-actions` 为 `message-quotes` `QuoteSelectionAction` 声明的 list 槽（`slot-catalog.ts:799-826`，仅 quote surface 挂载时存在），owner props 为 `readText()` / `clearSelection()` / `dismiss()`（**无 role/trigger**）；宿主胶囊 `.bar` 内先「引用」按钮，再 `renderSlot('conversation.chat.selection-actions', owner)`；`sidechat.selection` 以 id `sidechat.selection`、order 100 占用该槽（`client-ui-sidechat/src/client/mount.ts:150-158`） | Missing：新增 `clip-selection-action.ts` 注册该 list 槽（`id: 'prompt-hub-clip'`，order 200，排在 sidechat 100 之后），组件复用 `PromptHubClipAction` 的点击流程并增加胶囊内动作样式；无 `message-quotes` 或未接纳选区时不注册/不呈现（fail-open） | 新 `src/client/components/panels/clip-selection-action.ts`（或并入既有 clip 注册模块）、`register.ts` 窄接口扩展、`prompt-hub-clip-action.tsx/.module.css` |
| 2.3, 2.5 | `clip-action-capture.ts:104-175` 建档/截断/标题/提示/在飞去重；`client/index.ts:243-291` 两端共用 `createClipCapture`；桌面 surface 成功时调宿主 `clearSelection`/`dismiss`，引擎侧传 no-op | Constraint：网页动作复用同一 `createClipCapture` 与通知渲染；成功清选区+关胶囊只由动作组件调宿主能力一次；失败保留并提示；两端均 `role: null`（动作面不提供角色）；删除 capture 的 `clearSelection`/`dismiss`/`mountClipAction` 默认清理与 `ClipActionMount*` | `clip-action-capture.ts`、`prompt-hub-clip-action.tsx`、`client/index.ts` |
| 2.6, 2.7 | `clip-action.ts:218-333` 自绘 fixed 浮标、`selectionchange`/`scroll` 监听、DOM 标记 `[data-conversation-scroll]`/`[data-composer-seat]`/`[data-composer-card]`/`[data-prompt-hub-surface]`、四向 `positionOf`；`client/index.ts:275-291` 网页挂 `mountClipAction` + scope 订阅 `recompute` | 删除：删 `clip-action.ts`、`clip-action.spec.ts`、`clip-action-source.spec.ts`、`mountClipAction` 相关测试与四向定位；删 `PLUGIN_SURFACE_ATTRIBUTE`/`PLUGIN_SURFACE_LAYER`/选择器常量；提示渲染器不再打表面标记 | 同左 + `client/index.ts`、`tests/**` |
| 3.1–3.5 | 宿主 `text-selection.ts` 负责跨节点/代码块/表格选区解析与跨来源返回 null；`selection-actions` 仅接收被 quote 接纳的选区 | Unknown / 验收：源码行为只是待验证假设，必须真实网页端 GUI 验证并记录；验证失败如实登记 | design Testing Strategy + tasks 的実机验证任务（不经单测替代） |
| 4.1–4.4 | `clip-interaction.ts:43-89` 桌面 `uiConversation.interactions.register` 固定 id `prompt-hub-clip`，仅 `contextmenu` 且 `readText()` 非空时 `preventDefault`+`open`，同 key keyed surface `PromptHubClipAction`；`isDesktopRuntime()` 分流 | Constraint：桌面分支不改行为；网页分支不再调用 `mountDesktopClipInteraction`；两端各自只挂一路 | `clip-interaction.ts`（保持）、`client/index.ts` |
| 5.1–5.5 | 配置三键：`shared/config.ts`、`shared/types/config.ts`、`host/behaviors/config.ts`、`shared/clip-anchor.ts`、`shared/types/clip-anchor.ts`、`client/components/settings/fields.ts`、`switches.ts`、i18n 6 个锚点键 + `settingsDescription`/`settingsClipButtonHint` 文案、README 中英文、配置页契约文档、`docs/limits`/内部契约；测试 `host/behaviors/config.spec.ts`、`settings/{fields,switches,settings-card}.spec.*`、`smoke.spec.ts`、`index.spec.ts` | 删除/改：schema、类型、默认值、字段表、读取逻辑、四向常量/守卫/类型文件、i18n 键、文档与测试；历史残留键按 schema 默认 `merge` 语义留在配置对象中但读取面只读两布尔、表单只渲染两行、忽略旧键且不报错 | 见 design File Structure Plan 的配置组与文档组 |
| 6.1–6.6 | 既有建档/词库/浮层行为与文档 `docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`、包 README 中英文、`docs/projects/配置页整包配置槽契约.md:44` | 同步更新：删除网页浮标/四向锚点/探针/无降级/三项配置等旧口径；保留桌面右键、既有词库与建档口径；新增网页引用胶囊动作契约与限制；不新增 `ctx.inputTriggers`/`ctx.commandUi`（现无） | 文档组 |
| 7.1–7.3 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`（12 条常量，注释计数）、`src/client/index.ts:45-59` 导出面与注释、`tests/client/contracts/{slot-names,client-entry}.spec.ts`、共享包 README 中英文槽名表与使用方、`docs/projects/internal-contracts/plugin-shared.md:19,36` | Missing：新增 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions'`，同步唯一字面量落点注释、导出面、钉值与导出清单测试、共享包文档计数/使用方与消费点 | shared 包小改（4 个源码/测试点 + 文档） |

## 3. 关键设计发现与决策（Design Synthesis）

### 3.1 B-11：复用宿主槽内锚定，不新建定位组件
- **泛化/采纳**：宿主同槽 `slash-menu` 已解决「输入卡片上方弹出、随卡片宽度、按视口收口高度」同一问题；本仓库直接采纳 `.overlayAnchor` 的 CSS 锚定方式（槽内绝对定位、`bottom: calc(100% + gap)`、`left/right:0`）与 `@deepseek-ai/dsh-client-ui-primitives` 的 `useAnchoredMaxHeight`，不保留探针/`ResizeObserver`/portal，不新建通用定位器。
- **接口**：`PromptHubPanel` 去掉 `anchor: PanelAnchorApi` props；组件内部 `panelRef` 挂根节点，`const maxHeight = useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)` 并写到根节点 `style={{ maxHeight }}`；间距常量 `PANEL_GAP = 8` 保留为 CSS `bottom: calc(100% + 8px)`；设计高度上限 `PANEL_MAX_HEIGHT`（常数，写进设计并在测试/真机中核对）用于 hook 的 `cap`；视口安全边距走 hook 默认顶边距（与宿主菜单一致），不再自行计算 `left/width/bottom`。
- **导入路径**：与同文件既有 `Modal` 一致，从 `@deepseek-ai/dsh-client-ui-primitives` 导入 `useAnchoredMaxHeight`（包 `exports["."].types` 指向 client 导出面，宿主模块加载器按插件 client 依赖映射；若实现期实测根导出运行期缺该 hook，则在测试替身 `tests/stubs/ui-primitives.ts` 补齐并按宿主 `./client` 导出核对后改用 `/client`，属实现验证点非设计分叉）。测试替身新增同名 hook 替身（返回 clamp 后的 maxHeight 或 cap，供面板测试断言）。
- **层级**：面板改为槽内 `position:absolute` 后不再 `fixed; z-index:990`；取 `z-index:90`，低于宿主同槽 slash 菜单的 `100`（菜单打开时在其上，不被面板阻断；面板仍在卡片内容之上；同槽共存的真实层叠由真实宿主验证）。`data-panel-placement` 与 `data-prompt-hub-surface` 均可删除（无定位分支、无网页剪藏排除需求）。

### 3.2 B-12：W2 的落点与复用
- 新网页挂载模块 `clip-selection-action.ts`：`slots.inject(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT, () => slots.register({ name, id: 'prompt-hub-clip', order: 200, locale: NS }, component))`，返回 disposer；槽未声明/未挂载（`message-quotes` 不可用或未接纳选区）时静默不显示，不抛错；不注册 `uiConversation.interactions`（网页不碰右键文本交互）也不请求 `dshDesktop` 反值。
- 组件复用：`PromptHubClipAction`（`prompt-hub-clip-action.tsx`）承担两端动作按钮的同一点击流程（busy 守卫、以 `readText()` 取文本、调用注入的 `onClip`、成功才调宿主 `clearSelection()` + `dismiss()`、失败保持打开）；增加 `surface?: 'contextmenu' | 'selection'`（默认 `'contextmenu'`）选择样式类与 `data-testid`：桌面保持 `prompt-hub-clip-action-desktop`，网页胶囊动作 `prompt-hub-selection-clip-action`；`PromptHubClipSurfaceHostProps` 仅桌面使用，网页 seat props 取 `readText` / `clearSelection` / `dismiss` + 标准 `t?`；`onClip` 与文案兜底由挂载模块闭包注入（与桌面一致）。胶囊内样式新增 `.pillAction`，沿用宿主 `sidechat.selection` 的胶囊次级动作 token 约定（`--dsw-font-xs-13`、`--dsw-alias-label-primary`、`--dsw-alias-border-l3` 分隔、`--dsw-alias-button-floating-hover` hover/focus），不加圆角/高度覆盖，由宿主 `.bar` 的胶囊外形承接——不发明新视觉取值。
- 登记：`register.ts` 的 `PromptHubSlotRegistry` 增加 list 槽注册重载（`PromptHubSelectionActionSlotMeta`：`name`=新共享常量、`id`、`order`、`locale`；组件入参为 `readText/clearSelection/dismiss` + `t?`）；复用新共享常量零字面量。

### 3.3 建档面收窄
- `clip-action-capture.ts` 删除 `mountClipAction` 与 `ClipActionMountShares`/`ClipActionMount`、`ClipActionHandle`/`ClipActionShares` 依赖；`ClipSourceRole`/`ClipTextSelection` 类型移入或保留在本模块；`ClipCaptureShares` 去掉 `dismiss` 与 `clearSelection`（成功收尾只由两端 surface 组件调宿主能力，避免双重清理）；`buildClipDraft` / `buildClipCapture` / `createClipCapture` 的文本/截断/标题/来源时间口径不变。`client/index.ts` 两端共用 `createClipCapture({ create, notify, t, onSaved: refreshLibrary })` + `saveClipText(text) => capture.save({ text, role: null }).then(ok)`；`notify` 渲染器仍用 `createClipNoticeRenderer`，去表面属性后为普通容器 + `ClipActionToast`（保留 `data-testid="prompt-hub-clip-toast"` 与 `role`）。
- 桌面分支保持 `mountDesktopClipInteraction({ slots, uiConversation: optionalService(ctx,'uiConversation') }, { t, saveClipText })`；网页分支 `mountSelectionClipAction({ slots }, { t, saveClipText })`；`scope.subscribe` 不再用于网页 `recompute`，只保留 `attachGatedSlot` 对 `clipButtonEnabled` 的实时挂摘。

### 3.4 `clipAnchorDirection` 收口与旧值
- 删除：`shared/clip-anchor.ts`、`shared/types/clip-anchor.ts`、`types/index.ts` 的相关导出；`shared/config.ts` 默认值仅两布尔；`shared/types/config.ts` 去掉方向字段；`host/behaviors/config.ts` schema 两字段；`settings/fields.ts` 删 `CLIP_ANCHOR_FIELD` 与选项；`settings/switches.ts` 只读两布尔；i18n 删除 6 个 `settingsClipAnchor*` 键并更新 `settingsDescription`、`settingsClipButtonHint`（zh/en：网页端为引用选区胶囊内的动作，不再是浮标）；文档/README/契约/limits/测试同步。
- 旧值处置：schemastery `z.object` 非 strict 解析会保留额外键（`vendor/schemastery/src/index.ts:812-822`），宿主 config 的 `merge` 不报错；本包 `Config` 不再声明该键、`readPromptHubConfig` 不读取、`FIELDS` 不渲染，历史 profile 中残留值被静默忽略且不影响两项布尔。无需数据迁移脚本。

### 3.5 测试策略要点
- 面板：改写 `prompt-hub-panel.spec.tsx`（去掉 anchor 几何/portal 断言，改为 open 即渲染、无有效几何仍渲染、`maxHeight` 来自 hook 替身、关闭/焦点/关闭语义保持）；更新 overlay/overlay-source/launcher-source/register 测试与 `tests/stubs/ui-primitives.ts`（新增 hook 替身；去除探针相关 fixture）；删除 `panel-anchor*.spec.ts`。
- 剪藏：删除 `clip-action.spec.ts`、`clip-action-source.spec.ts`；保留并改 `clip-action.spec.tsx` 的建档/截断/标题/来源/通知用例（按收窄后的 `ClipCaptureShares` 调整清理断言为「引擎不清选区/不 dismiss」）；新增 `clip-selection-action.spec.ts`（网页注册共享常量、id/order、槽未声明/未接纳时静默、组件 props 映射、disposer 幂等）与扩充 `prompt-hub-clip-action.spec.tsx`（selection 变体 testid/样式/成功清理/失败保留/busy）；`client/index.spec.ts` 网页分支断言不再创建浮标 DOM、不监听 `selectionchange`/`scroll`、注册 selection-actions、开关实时挂摘、桌面对照；`clip-interaction.spec.ts` 桌面用例保持。
- 配置：`config.spec.ts`/`fields.spec.ts`/`switches.spec.ts`/`settings-card.spec.tsx`/`smoke.spec.ts`/`index.spec.ts` 改两项配置、旧键忽略、字典键集；`i18n/locales.spec.ts` 锁键集自动校验。

## 4. 集成风险与缓解

- 真实宿主中 `selection-actions` 仅在 `message-quotes` 启用且选区被接纳时存在；若用户 profile 禁用 message-quotes，网页剪藏动作静默缺席。验收与 limits 如实写明「网页端本入口随宿主引用胶囊存在，宿主未提供时不显示」；不伪造独立浮标兜底。
- 网页端来源角色：`selection-actions` owner props 不含角色/选区锚点，故网页动作也传 `role: null`（仅采集时间），与桌面一致；这改变旧网页「沿用来源角色采集」行为，写入 requirements 2.4 / 6.2 与 limits，不实现 DOM 角色探测。
- 面板与宿主 `slash-menu` 共槽同现的层叠/裁切、`useAnchoredMaxHeight` 根导入运行期可用性、以及网页胶囊跨节点/代码块/表格选区表现均须真实宿主 GUI 验证；失败如实登记，不以单测替代。
- 删改跨包（shared 槽名表）须同步其钉值/导出清单测试与文档计数；不改其它包的运行时代码与版本号。
- 不可触碰旧 spec 文件；取代关系仅在本规格记录并在实现期同步旧口径涉及的当前文档与测试。

## 5. 参考资料

- DSH 0.4.0-rc.2 宿主源码（本地宿主 checkout，相对路径）：`packages/client/ui-chat/src/client/chat/text-interaction.ts`、`ChatView.tsx`、`ChatView.module.css`、`packages/client/ui-conversation/src/client/contract/text-interaction.ts`、`conversation/interaction-registry.ts`、`skeleton/InputBar.tsx/.module.css`、`packages/client/ui-input-trigger/src/client/MenuView.tsx/.module.css`、`packages/client/ui-primitives/src/client/useAnchoredMaxHeight.ts`、`packages/session/message-quotes/src/client/{index.ts,QuoteSelection.tsx,QuoteSelection.module.css}`、`packages/experimental/client-ui-sidechat/src/client/{mount.ts,views.tsx,views.module.css}`、`packages/extensions/cordis-client-runner/src/client/slot-catalog.ts`。
- 本仓：`packages/dsh-prompt-hub/**`、`packages/dsh-plugin-shared/**`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/{prompt-hub,plugin-shared}.md`、`docs/projects/配置页整包配置槽契约.md`、`.kiro/specs/20261229-prompt-hub-clip-entry/{requirements,design,research,limits 引用}.md`。
- 咨询指引：`kiro-heaven-custom`（UI 门与轮次）、`kiro-spec-design`、`design-discovery-light`、`design-synthesis`、`design-review-gate`、`design-principles`、`session-hygiene`。
