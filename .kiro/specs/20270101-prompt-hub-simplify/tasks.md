# 实现计划

> 本规格的改动集中在同一插件包，多个阶段共用 `client/index.ts`、`tests/index.spec.ts` 与文档文件，因此全部任务按顺序执行，不标 `(P)`。任务 5.3 是显式集成任务，承接任务 2、3、4、5.1、5.2 的跨模块接线与集成测试；任务 3、4、5.1、5.2 收口时整包测试/类型检查可因后续任务的旧引用暂时为红，须在回执中列明并由任务 5.3 收敛到全绿。

- [x] 1. 执行前置与基线
  - 在任务 worktree 首次开工时执行 `pnpm install --frozen-lockfile`，确认依赖可用。
  - 运行 `pnpm -C packages/dsh-prompt-hub typecheck`、`pnpm -C packages/dsh-prompt-hub test` 与 `pnpm -C packages/dsh-plugin-shared test`，把基线 RC 与失败清单写入 `task-back/baseline.md`（输出落盘 ≤40 行 + 退出码）。
  - 可观察完成：依赖安装退出码为 0；`task-back/baseline.md` 存在，首行记录三项基线 RC 与失败清单，末行为退出码；基线红项已记录后再进入后续任务。

- [x] 2. 共享槽名常量登记与导出/钉值测试
  - 在共享包槽名常量表新增 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions'`，文件头与导出面计数由 12 更新为 13，并从 client 入口公开导出。
  - 在槽名钉值测试与 client 导出清单测试中补新常量的取值、唯一性与导出断言，既有 12 条常量断言保持。
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` 通过（输出落盘，≤40 行 + 退出码）；新常量可从 `@heavenzhen999/dsh-plugin-shared/client` 导入，既有常量零删改。
  - _Boundary: SlotNames_
  - _Requirements: 7.1, 7.3_

- [x] 3. 配置项收口为两项与设置/字典/单测同步
  - 从配置 schema、共享配置类型与默认值中移除 `clipAnchorDirection`；删除仅服务该配置的四向常量、守卫与类型文件及其导出；设置字段表与读取面只保留 `promptButtonEnabled`、`clipButtonEnabled` 两项布尔。
  - 删除 6 个锚点方向字典键，更新设置页总说明与剪藏入口说明（zh/en：网页端为宿主引用选区胶囊内的动作），保留每项标签、说明与常驻「恢复默认」，不显示「已覆盖」。
  - 更新 host 配置、字段表、开关读取、设置卡与字典键集的单元测试：断言仅两键/两行、旧 `clipAnchorDirection` 键在配置值或注入值中存在时被忽略且不报错、保存后实时生效；`tests/index.spec.ts` 的集成夹具由任务 5.3 统一重写，本任务不承担。
  - 可观察完成：上述单元测试通过、`pnpm -C packages/dsh-prompt-hub typecheck` 中配置/设置相关错误收敛为仅剩后续任务负责的旧引用（回执列明）；源码中不再出现 `clipAnchorDirection` 与 `clip-anchor` 模块引用。
  - _Boundary: ConfigSurface, SettingsFields, Switches_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.5, 6.6_

- [x] 4. 词库浮层槽内锚定迁移与旧定位链删除
  - 浮层条目直接渲染面板（去探针 `div`、`createPanelAnchor`）；面板根节点用 `ref` 接 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)` 并把返回的 `maxHeight` 写到根节点行内样式，删除 `createPortal`、`panelPlacement`、`viewport`/`rect` 状态与 `placement === null` 分支；焦点回归由 `snapshot.open` 驱动。
  - 面板样式改为槽内绝对定位（`position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:90`，低于宿主同槽 slash 菜单的 100），删除探针 CSS 文件与 `panel-anchor.ts`；从 `@deepseek-ai/dsh-client-ui-primitives`（与 `Modal` 同源）导入 `useAnchoredMaxHeight`，在测试替身补同名 hook 替身，`PANEL_MAX_HEIGHT = 10000` 作为不另设上限的 cap 占位。
  - 更新面板/浮层/浮层源码守卫的单元测试，删除 `panel-anchor*.spec.ts`；断言打开即渲染（不依赖几何）、无探针/portal/表面标记/`data-panel-placement`、`maxHeight` 写入、焦点/Esc/外点/回焦保持；`tests/index.spec.ts` 的探针夹具由任务 5.3 统一重写。
  - 可观察完成：面板/浮层相关单元测试与源码守卫用例通过（输出落盘 ≤40 行 + 退出码）；源码不再引用 `panel-anchor`、`createPortal`、`data-prompt-hub-surface` 或 `data-panel-placement`；无几何对象时仍渲染面板（由单测断言）。
  - _Boundary: PromptHubOverlayEntry, PromptHubPanel_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 6.1, 6.6_

- [x] 5. 网页端剪藏迁入宿主引用胶囊与双端接线
- [x] 5.1 收窄剪藏建档引擎并删除自绘浮标模块
  - 在 `clip-action-capture.ts` 中收窄 `ClipCaptureShares`：删除 `dismiss`、`clearSelection`、`mountClipAction` 及挂载相关类型；把 `ClipSourceRole`/`ClipTextSelection` 移入并导出；保留标题/截断/来源/提示/在飞去重/刷新回调与 `CLIP_BODY_MAX_LENGTH` 口径，建档成功不再自行清选区或关闭入口。
  - 删除 `clip-action.ts`、`clip-action.spec.ts`、`clip-action-source.spec.ts`；更新 `clip-action.spec.tsx` 只覆盖收窄后的建档打包/来源/保存反馈（成功不自动清选区/dismiss）、提示渲染与面板/草稿不被触碰，不保留浮标/四向定位/mousedown 等用例。
  - 可观察完成：`clip-action-capture` 与提示渲染相关单元测试通过（输出落盘 ≤40 行 + 退出码）；源码与测试不再引用 `createClipAction`、`mountClipAction`、`positionOf`、`PLUGIN_SURFACE_*` 或四向锚点；`clip-action.spec.tsx` 无浮标用例；本任务至 5.2 期间 `client/index.ts` 尚未切换，整包测试/类型检查允许暂时为红并由 5.3 收口。
  - _Boundary: ClipCaptureEngine_
  - _Requirements: 2.3, 2.4, 2.5, 6.2_

- [x] 5.2 注册引用胶囊列表动作与动作组件 selection 变体
  - 新增 `clip-selection-action.ts`：通过共享常量 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 向宿主 list 槽注册 `{ id: 'prompt-hub-clip', order: 200, locale: NS }`，把宿主 owner props `readText/clearSelection/dismiss` 与注入的 `saveClipText`、文案兜底传入 `PromptHubClipAction`；槽不可用/未挂载时静默，返回幂等 disposer。
  - 扩展 `register.ts` 的槽注册窄接口（list 槽 meta/组件；入参 `readText/clearSelection/dismiss` + 可选 `t`）；给 `PromptHubClipAction` 增加 `surface?: 'contextmenu' | 'selection'` 变体（默认桌面流程不变，selection 变体 testid 为 `prompt-hub-selection-clip-action`，沿用同一 `onPointerDown` 防丢选区、点击、busy、成功清选区+关胶囊、失败保留逻辑）；在 CSS module 增加胶囊内 `.pillAction`（沿用宿主胶囊次级动作 token 约定，不新增视觉取值）。
  - 新增 `clip-selection-action.spec.ts`（共享常量/注册 id 与 order/props 透传/fail-open/disposer 幂等），扩充 `prompt-hub-clip-action.spec.tsx`（selection 变体 testid、样式类、成功/失败/防重、onClip 拒绝）；断言 `clip-interaction.ts` 桌面注册与 keyed surface 行为不变。
  - 可观察完成：上述新增/修改单元测试通过；注册元数据中槽名为共享常量且无字面量；selection 变体成功只在 `onClip` 返回 true 时调用宿主 `clearSelection` 与 `dismiss` 各一次，失败保持打开；桌面用例全绿。
  - _Boundary: SelectionClipActionRegistration, PromptHubClipAction_
  - _Depends: 2, 5.1_
  - _Requirements: 2.1, 2.2, 2.5, 3.1, 3.2, 3.3, 4.1, 6.6, 7.1_

- [x] 5.3 组合根双端接线与集成测试重写
  - `client/index.ts`：删除 `clip-action`/`PLUGIN_SURFACE_ATTRIBUTE` 与 `mountClipAction` 依赖及网页 `scope.subscribe(...recompute)`；两端共用 `createClipCapture({ create, notify, t, onSaved })` 与 `saveClipText`；`isDesktopRuntime()` 为真挂 `mountDesktopClipInteraction`，否则挂 `mountSelectionClipAction`；提示渲染器容器不再写 `data-prompt-hub-surface`；`attachGatedSlot` 仍只按 `clipButtonEnabled` 实时挂摘，`promptButtonEnabled` 门控按钮/浮层不变，不引入 `inputTriggers`/`commandUi`。
  - 重写 `tests/index.spec.ts` 集成用例（去 `stubProbeRect`、浮标触发与方向用例）：网页端注册 `conversation.chat.selection-actions` 动作、无自绘浮标节点、无 `selectionchange`/scroll 自持重算、点击动作保存并以宿主 props 收尾、成功/失败提示与开关挂摘；桌面端只注册右键交互与 keyed surface、无 selection-actions、成功清选区关 surface；`uiConversation` 缺失 fail-open；旧配置含 `clipAnchorDirection` 与两布尔非法时回落正确；刷新 `tests/client/behaviors/smoke.spec.ts` 两键夹具（该文件归本任务，不属任务 3 边界）。
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 全绿（输出落盘 ≤40 行 + 退出码）；`tests/index.spec.ts` 无探针/浮标/方向断言；`clip-interaction.spec.ts` 桌面回归保持通过；`tests/client/behaviors/smoke.spec.ts` 通过。
  - _Boundary: CompositionRoot（含 tests/client/behaviors/smoke.spec.ts 集成夹具）, DesktopClipInteraction_
  - _Depends: 2, 3, 4, 5.1, 5.2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.2, 4.3, 4.4, 5.3, 6.1, 6.2, 6.3, 6.6_

- [x] 6. 真实宿主 GUI 验证
- [x] 6.1 词库浮层锚定、高度与共槽的真实验证
  - 在 DSH 0.4.0-rc.2 真实宿主输入区打开词库浮层：核对浮层在输入卡片上方同宽锚定、内容超高时仅内容区滚动且不遮挡输入框、窗口缩放/滚动/输入框收展时随动、无横向溢出、关闭/Esc/外点/回焦保持。
  - 同时打开宿主 slash 菜单与词库浮层（或先后触发），核对两者显示/关闭与操作不被对方阻断、浮层不被输入卡片裁切，确认 `useAnchoredMaxHeight` 在真实宿主可导入运行。
  - 把逐项结果（通过/未通过/未验证）、环境版本与证据路径写入 `task-back/host-verification-result.md`；不通过或无法实测时如实登记为限制，不得以单测替代。
  - 可观察完成：`task-back/host-verification-result.md` 存在并逐项给出结论；未通过项已同步写入限制/回执，不宣称未验证项通过。
  - _Boundary: PromptHubPanel_
  - _Depends: 5.3_
  - _Requirements: 1.1, 1.3, 1.4, 1.5_

- [x] 6.2 网页端跨节点/代码块/表格选区与手势层级、桌面右键回归的真实验证
  - 在启用宿主 `message-quotes` 的真实网页端验证：单节点、跨多个文本节点、代码块、表格、跨来源（应不出现）选区；「存为提示词」动作在引用胶囊中的位置/顺序、与引用及其它次级动作并存可点、长文本/滚动/取消/Esc/外点关闭与清理、点击保存的正文与标题/截断/采集时间、成功清选区关胶囊并提示刷新、失败保留胶囊与选区并提示、开关实时挂摘、禁用 `message-quotes` 时静默缺席无报错、无独立浮标与网页右键入口。
  - 在真实桌面端回归既有右键路径（出现/保存/成功清选区关 surface/失败保留/空选区与跨来源不出现/无浮动或胶囊动作）。
  - 把逐项结果、宿主版本与证据路径追加到 `task-back/host-verification-result.md`；任一目标项失败或有异常时如实登记为限制/未通过，不得宣称通过或伪造结果。
  - 可观察完成：`task-back/host-verification-result.md` 覆盖上述全部验证项并给出结论；失败/未验证项已列入 limits 或回执；网页端无自绘浮标/右键入口、桌面端无 selection-actions 动作。
  - _Boundary: SelectionClipActionRegistration, PromptHubClipAction, DesktopClipInteraction_
  - _Depends: 6.1_
  - _Requirements: 2.1, 2.3, 2.5, 2.7, 3.1, 3.2, 3.4, 3.5, 4.1, 4.2_

- [x] 7. 文档、限制与共享使用方清单同步
- [x] 7.1 同步 prompt-hub README、limits、内部契约与配置页契约
  - 更新 `packages/dsh-prompt-hub/README.md` 与 `README.en.md`：简介/剪藏入口/设置卡/配置表删除网页浮标与 `clipAnchorDirection`，写明桌面右键与网页引用胶囊动作、两项配置与恢复默认。
  - 更新 `docs/limits/prompt-hub.md`：删「槽探针锚点」「浮层无降级面板」与网页自持标记/浮标/方向条目；新增槽内 CSS 锚定 + `useAnchoredMaxHeight` 的宿主依赖与失效后果；网页端入口依赖宿主引用胶囊（宿主未提供/未接纳时不显示）、两端来源角色不可判定（仅采集时间）、桌面右键与网页动作环境互斥、真实 GUI 验证结论/限制。
  - 更新 `docs/projects/internal-contracts/prompt-hub.md`（§3 两键配置与文件、§4 组合根/建档/动作注册/去浮标、§5/§6 源码测试清单）与 `docs/projects/配置页整包配置槽契约.md`（`dsh-prompt-hub` 仅两开关，删锚点方向）；同步删旧口径，不留新旧并存。
  - 可观察完成：上述文档无 `clipAnchorDirection`、网页浮标/四向锚点、探针/`ResizeObserver`/portal 定位、「无降级面板」旧口径残留（被取代旧规格文件与本规格历史记录除外）；中英文 README 与实现配置/入口一致；真实验证结论与 limits 一致。
  - _Boundary: Docs_
  - _Depends: 6.2_
  - _Requirements: 5.5, 6.4, 6.5_

- [x] 7.2 同步共享包 README 与内部契约的槽名计数和使用方清单
  - 更新 `packages/dsh-plugin-shared/README.md` / `README.en.md` 的「槽名常量表」数量/列表/使用方表/使用点清单，加入 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 与 `dsh-prompt-hub`；更新 `docs/projects/internal-contracts/plugin-shared.md` 的 12→13 计数与 `dsh-prompt-hub` 消费常量清单。
  - 可观察完成：中英文 README 与内部契约的计数一致为 13、使用方清单包含新常量与 `dsh-prompt-hub`，既有槽名条目未丢；文档中无过期「12 条」或旧消费清单。
  - _Boundary: Docs_
  - _Depends: 7.1_
  - _Requirements: 6.4, 7.2_

- [x] 8. 收尾：特性级校验
- [x] 8.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3_

- [x] 8.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 8.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，同一份证据只跑一次，没有各跑一次
  - 将已有最终结论、日期与证据路径写入 `spec.json.validation` 的 `final_verdict`、`final_closed_at`、`final_closeout`；不以 `phase` 或任务勾选替代验收证据，任务勾选只作进度
  - 可观察完成：`spec.json.validation` 的 `final_closeout` 指向 `task-back/` 下存在的证据文件（相对规格目录），且能按该路径复跑得到相同退出码
