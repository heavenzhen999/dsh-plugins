# 特性全量校验：20261216-prompt-hub-overlay

- 校验日期：2026-12-18（收尾修复复验）；工作树基于 `0790c309` + 4.2/5.5 修复提交
- 全量证据：`task-back/validate-full.log`（首行 `RC=0 失败清单=无`，末行 `0`，1149 行；命令 `pnpm check:all`）
- 启动冒烟：`task-back/validate-full-smoke.log`（`pnpm smoke` RC=0；`8 个 bundle 包`、零未激活条目、HTTP 303；宿主 CLI 用开发仓 `0.2.2-rc.5`，临时 `DSH_HOME` 与临时 profile 自清）
- 结论：**GO**（真实宿主 HV-1…HV-9 全部通过，见 `task-back/host-verification-result.md`）
- 需求未满足 ID：无（37/37 满足）。首轮真实宿主核对发现需求 4.2、5.5 两项失败；修复后重跑全量门禁与真实宿主复验均通过：`client/index.ts` 将 `sessions`/`conversation` 改为回焦时惰性读取，Esc 关闭浮层回焦当前会话输入框；`prompt-hub-panel.tsx` 在确认删除成功后等条目行移出再把焦点交给相邻条目的「删除」按钮（列表空则搜索框），需求 5.5 文案同步。逐项实测见 `task-back/host-verification-result.md`

## 机械化检查

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 全量套件 `pnpm check:all` | PASS（RC=0；9 项全绿，9 包 5747 例测试全过） | `task-back/validate-full.log`：shared 329、open-design-mcp 296、figma-mcp 489、prompt-hub 638、open-in-editor 592、cost-panel 2005、ui-plus 209、session-notification 276、git-worktree 913 |
| 运行时冒烟 `pnpm smoke` | PASS（RC=0；8 个 bundle 包产物齐全并真 boot、零 `did not activate`/`failed to import`、根路径 HTTP 303） | `task-back/validate-full-smoke.log`：`[1/6]…[6/6]` 全过；服务端口 63268；token 已脱敏 |
| 仓库门禁 `node scripts/check-repo.mjs` | PASS（RC=0；22 段 / 9 包） | `validate-full.log` |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（0 命中，prompt-hub src/tests 与共享槽名模块） | 本次 `rg` 扫描 |
| 硬编码密钥扫描 | CLEAN（0 命中） | 本次 `rg` 扫描（changed feature src） |
| 版本 lockstep | prompt-hub 五处 `0.17.0`；shared 四处 `0.17.0`；`src/version.ts` 为版本工厂（prompt-hub 版本常量 `definePluginVersion('dsh-prompt-hub','0.17.0')`；shared `src/version.ts` 无字面量） | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/*.md`；`check:repo` RC=0 |
| 共享槽名 | 11 条常量两两不同；使用方清单登记 `dsh-prompt-hub` 与实际 import 等集并过 `R-2-CM-SHARE-4` | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`（11 个 `as const`）、`tests/client/contracts/slot-names.spec.ts`、`README.md:57-58`、`docs/limits/plugin-shared.md`；3.1 第 2 轮评审复核实测 `check-repo shared docs` RC=0 |
| 改动面 | 原特性改动仅 `packages/dsh-prompt-hub/**`（29 文件）、`packages/dsh-plugin-shared/**`（5 文件）、`docs/limits/{prompt-hub,plugin-shared}.md` 与本 spec 目录；2026-12-18 收尾修复追加仅 `packages/dsh-prompt-hub/src/client/index.ts`、`src/client/components/panels/prompt-hub-panel.tsx`、`tests/client/index.spec.ts`、`tests/client/components/panels/prompt-hub-panel.spec.tsx` 与 spec 文档 | 原范围 `git diff a9faa0a9..499976f4` + 本轮修复工作树 diff |

## 需求覆盖矩阵（实现位 / 测试位）

| 需求 ID | 验收点摘要 | 实现位 | 测试位 |
| --- | --- | --- | --- |
| 1.1 | 点击「提示词」按钮在同会话输入框正上方展开浮层 | `prompt-hub-launcher.tsx`（点击切换 open）、`prompt-hub-overlay.tsx`（探针 + 锚点 + 面板）、`prompt-hub-panel.tsx`（portal 定位）、`register.ts` | `prompt-hub-launcher.spec.tsx`（点击切换）；`prompt-hub-overlay.spec.tsx`「打开后把面板 portal 到 body，并以探针矩形为锚点」；`prompt-hub-panel.spec.tsx`「几何：贴卡片上边缘、同宽、水平对齐」；`index.spec.ts`「两个槽条目注入同一状态与触发引用：点按钮开浮层，再点收起」 |
| 1.2 | 宽度与输入框卡片一致（≤2 px）并随缩放/侧栏/折行更新 | `behaviors/panel-anchor.ts`（`createPanelAnchor(target)` 矩形透传 + 订阅）、`prompt-hub-overlay.tsx`（探针）、`prompt-hub-panel.tsx`（锚定宽度） | `panel-anchor.spec.ts`（rect 透传、ResizeObserver/父容器订阅）；`prompt-hub-overlay.spec.tsx`「测量探针挂在槽容器里，未被 hidden 属性或行内样式隐藏」「打开后…以探针矩形为锚点」；`prompt-hub-panel.spec.tsx` 几何组 |
| 1.3 | 浮层位置随窗口缩放/滚动/会话切换更新，贴输入框上沿 | `panel-anchor.ts`（window resize + 捕获阶段 scroll + ResizeObserver 合帧与退订） | `panel-anchor.spec.ts`（订阅回调、合帧、退订、零宽缺失） |
| 1.4 | 内容高度超可用空间时内容区内部滚动、不遮挡输入框 | `prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`（max-height + 内部滚动） | `prompt-hub-panel.spec.tsx` 几何组（极端矩形收口 / 内部滚动） |
| 1.5 | 独立浮层不被裁切、显示在卡片之上、保持 dialog 语义与可读名 | `prompt-hub-panel.tsx`（`createPortal(document.body)`、`role="dialog"`、可读名） | `prompt-hub-panel.spec.tsx`「portal 出口与对话框语义」；`prompt-hub-overlay.spec.tsx` portal 到 body 用例 |
| 2.1 | 仅经宿主公开浮层槽/测量契约取几何，不查私有 DOM 标记、不读内部 CSS 变量 | `panel-anchor.ts`（入参目标元素的 rect）、`register.ts`（`CONVERSATION_INPUT_OVERLAY_SLOT` 注册） | `panel-anchor.spec.ts`；`panel-anchor-source.spec.ts`（源码不含私有选择器/变量）；`register.spec.ts`「槽名不写字面量、不查询输入框 DOM」 |
| 2.2 | 宿主改输入区内部 DOM/CSS 变量后仍按探针实际位置定位 | `panel-anchor.ts`（只依赖元素矩形与尺寸订阅）、`prompt-hub-overlay.tsx` | `panel-anchor.spec.ts` 探针夹具；`prompt-hub-overlay.spec.tsx` 探针矩形驱动锚点 |
| 2.3 | 无有效几何不渲染错位浮层不抛错，取得后正常展示 | `prompt-hub-panel.tsx`（`placement` 为 null 返回 null）、`prompt-hub-overlay.tsx` | `prompt-hub-panel.spec.tsx`「几何：无有效几何不渲染、极端矩形收口」；`prompt-hub-overlay.spec.tsx`「未打开时不渲染面板，浮层槽条目只留探针」 |
| 2.4 | 不保留私有选择器或 CSS 变量降级链 | `panel-anchor.ts`（删除旧查询/变量/来源标记）；`clip-action.ts` 自持排除常量 | `panel-anchor-source.spec.ts`；`clip-action-source.spec.ts`；3.4 静态扫描清零（仅剪藏排除常量按独立依赖保留） |
| 3.1 | 按会话隔离浮层打开状态与过滤状态（搜索词、标签） | `behaviors/panel-state.ts`（`createPanelLibrary` / `createSessionPanelState`）、`client/index.ts`（`sessionOf` 惰性缓存） | `panel-state.spec.ts`「共享库」「按会话状态」「独立状态」；`index.spec.ts`「同一 sessionId 惰性缓存同一绑定，不同会话各自一份 UI 状态」 |
| 3.2 | 切换会话不带入原会话浮层与过滤条件 | `panel-state.ts`（会话独立状态 + 共享库投影）、`client/index.ts`（`sessionOf`） | `panel-state.spec.ts` 两会话隔离用例；`index.spec.ts`「共享库一份：一次 refresh 后两会话读到同一份条目，请求只发一次」 |
| 3.3 | 点击按钮打开该会话浮层，按钮展开态与浮层可见性同源 | `client/index.ts`（同一 session 绑定给两槽）、`register.ts`（两槽按 sessionId 取同一绑定） | `index.spec.ts`「两个槽条目注入同一状态与触发引用：点按钮开浮层，再点收起」；`register.spec.ts`「两个条目都从 sessionOf 取同一会话的状态与触发引用…」 |
| 3.4 | 关闭浮层同步按钮收起、不使用其它会话状态 | `panel-state.ts`（`setOpen`）、`client/index.ts`（`closeAllSessions`）、`register.ts` | `panel-state.spec.ts`（setOpen 关闭清表单、两会话互不影响）；`index.spec.ts`「closeAllSessions 收起所有已创建会话的打开态」；`prompt-hub-launcher.spec.tsx` aria-expanded 随状态 |
| 4.1 | 展开焦点入浮层默认落搜索框；Tab/Shift+Tab 浮层内循环 | `prompt-hub-panel.tsx`（焦点初始化与焦点环）、`prompt-hub-overlay.tsx` | `prompt-hub-panel.spec.tsx`「焦点与关闭语义」；`prompt-hub-overlay.spec.tsx`「打开后把键盘焦点落在搜索框」 |
| 4.2 | 浮层展开按 Esc 关闭并回焦当前会话输入框，不改草稿 | `prompt-hub-panel.tsx`（Esc 处理）、`client/index.ts`（`sessions`/`conversation` 回焦时惰性读取）、`register.ts`（`resolveReturnFocus` 优先宿主输入面 focus、回退触发按钮） | `prompt-hub-panel.spec.tsx`「焦点与关闭语义」（Esc 回焦不改草稿）；`register.spec.ts`「优先调用宿主公开输入面的 focus…」「宿主输入面缺失…回退聚焦当前会话触发按钮」；`index.spec.ts`「回焦在关闭时取会话与输入面…」 |
| 4.3 | 浮层外点击或再点按钮关闭浮层，不改草稿 | `prompt-hub-panel.tsx`（外点监听）、`prompt-hub-launcher.tsx`（点击切换） | `prompt-hub-panel.spec.tsx`「焦点与关闭语义」；`prompt-hub-launcher.spec.tsx`；`index.spec.ts` 同源开合用例 |
| 4.4 | 无删除弹窗时 Esc 直接关浮层；删除弹窗打开时 Esc 先归弹窗 | `prompt-hub-panel.tsx`（弹窗打开期间 `onKeyDown` 立即返回不 `preventDefault`）、`delete-confirm-modal.tsx`（宿主 Modal） | `prompt-hub-panel.spec.tsx`「Esc 只收弹窗…第二次 Esc 才关面板」；`delete-confirm-modal.spec.tsx` Esc 只关弹窗用例 |
| 5.1 | 删除确认用宿主 Modal 保留标题/正文/按钮顺序（删除在前、取消在后）/文案键/测试标识；无自绘遮罩与手写 dialog ARIA | `panels/delete-confirm-modal.tsx`、`prompt-hub-panel.tsx`（调用该组件） | `delete-confirm-modal.spec.tsx` 13 例（dialog 语义、可读名、按钮顺序/文案/测试标识、遮罩取消、Esc、焦点还原）；`prompt-hub-panel.spec.tsx`「条目动作行与零条入口」宿主 Modal 承载用例；3.4 残留扫描零命中 |
| 5.2 | 删除弹窗焦点默认落「取消」，Tab 限于弹窗内循环 | `delete-confirm-modal.tsx`（宿主初始焦点标记）、`prompt-hub-panel.tsx` | `delete-confirm-modal.spec.tsx`「默认焦点落取消」；`prompt-hub-panel.spec.tsx`「Tab 留在弹窗内」 |
| 5.3 | 弹窗打开时 Esc 只关弹窗不关浮层，二次 Esc 关浮层 | `prompt-hub-panel.tsx`（Esc 两段 + 键盘让渡） | `prompt-hub-panel.spec.tsx`「Esc 只收弹窗…第二次 Esc 才关面板」；`delete-confirm-modal.spec.tsx` |
| 5.4 | 点击遮罩视为取消，不删除条目不关浮层 | `delete-confirm-modal.tsx`（宿主遮罩 `onClose`）、`prompt-hub-panel.tsx`（外点期间挂起 + 同一次 click 抑制） | `delete-confirm-modal.spec.tsx` 遮罩取消用例；`prompt-hub-panel.spec.tsx`「遮罩取消不删除不关面板」 |
| 5.5 | 取消/删除失败焦点回原删除按钮；确认删除成功且行移出后焦点落相邻条目的「删除」按钮（下一条优先、上一条兜底），列表空则落搜索框，不停在 body | `prompt-hub-panel.tsx`（打开前焦点交触发按钮、确认删除后待行移出再交接焦点） | `prompt-hub-panel.spec.tsx`「取消/确认后焦点回删除按钮」（失败路径）、「确认删除成功后条目行被刷掉…」「确认删除最后一条后列表为空…」；`delete-confirm-modal.spec.tsx`「关闭后焦点恢复」 |
| 5.6 | 确认删除走既有流程（移除、不可恢复、失败可读错误不伪造成功） | `client/index.ts`（`shares` 会话绑定保存/删除）、`panel-state.ts`、`prompt-hub-panel.tsx` | `index.spec.ts`「删除成功只收起该会话的表单，另一会话表单不动」「删除失败不伪造成功：not-found 回可读键并只收起该会话表单」「保存失败回可读错误键…不刷新词库」；`prompt-hub-panel.spec.tsx` 删除确认失败提示 |
| 5.7 | 删除确认打开期间不同时展开覆盖确认，二者互斥 | `prompt-hub-panel.tsx`（`pendingDelete` 与覆盖确认互斥） | `prompt-hub-panel.spec.tsx`「覆盖/删除互斥」 |
| 6.1 | 聊天消息区选中文字显示剪藏入口并按既有流程保存 | `panels/clip-action.ts`、`clip-action-capture.ts`、`clip-action-toast.tsx` | `clip-action.spec.ts`、`clip-action.spec.tsx`（聊天区选中触发入口） |
| 6.2 | 输入区域（输入框卡片、词库浮层、删除确认弹窗）选中不显示入口、不建档 | `clip-action.ts`（自持 `COMPOSER_CARD_EXCLUSION_SELECTOR` 与 composer-seat 排除集合） | `clip-action.spec.ts` / `clip-action.spec.tsx`（输入区与浮层内选区排除用例）；`prompt-hub-panel.spec.tsx` 弹窗选区测试 |
| 6.3 | 去除锚点依赖过程中剪藏排除不失效 | `clip-action.ts`（不再从 `panel-anchor` 导入，排除常量自持） | `clip-action-source.spec.ts`（不得从 `panel-anchor` 导入、排除行为源码守卫）；`clip-action.spec.ts` |
| 6.4 | 超 8000 字符截断并提示；无选区不显示、不建空条目 | `clip-action.ts`（截断与空选区守卫）、`clip-action-toast.tsx` | `clip-action.spec.ts` / `clip-action.spec.tsx`（8000 截断、无选区不建档） |
| 7.1 | 搜索/标签过滤、空态引导、折行插入、覆盖确认、新建/编辑/删除表单校验与标签上限保持 | `prompt-hub-panel.tsx`、`filter.ts`、`entry-form.tsx`、`entry-form.module.css` | `prompt-hub-panel.spec.tsx`「筛选接线」「条目插入与覆盖」「两种空态」「标签 chip」「条目维护表单」；`entry-form.spec.tsx`；`filter.spec.ts`；`index.spec.ts`「装配面·草稿读面」 |
| 7.2 | 设置卡开关关闭/打开立即移除/挂回按钮并同步浮层，无需重启；默认开 | `client/index.ts`（开关订阅、双槽门控 `registerPromptHubSlots`） | `index.spec.ts`「client 组合根：开关实时挂摘」「装配面·按钮槽与浮层槽同门控」（关闭两槽同时卸载、重开挂回、关前收起打开态不自动弹出） |
| 7.3 | 中英文案随宿主语言切换；新增可访问名走文案字典 | `client/i18n/**`、`prompt-hub-overlay.tsx`（`t` 优先宿主合成文案、缺失回退既有词典） | `prompt-hub-overlay.spec.tsx`「宿主给了合成文案时优先使用它」「宿主没给文案时回退既有键」；i18n 词典用例；`locales`/`i18n` 单测 |
| 7.4 | 词库 JSON 读写、损坏降级与错误提示不变，无新存储格式 | `client/index.ts`（`refresh`/共享库）、`client/behaviors/api.ts` | `index.spec.ts`「取数失败降级为「读取失败」且条目不伪装成空，空词库则不算降级」「首屏 refresh 与剪藏浮标 + 提示面都挂上」；`api.spec.ts` |
| 7.5 | limits/README 更新；本包五处版本 `0.17.0` | `docs/limits/prompt-hub.md`、`packages/dsh-prompt-hub/README.md`、`package.json`、`src/version.ts`、`tests/version.spec.ts` | `tests/version.spec.ts`（0.17.0）；`node scripts/check-repo.mjs` RC=0（22 段） |
| 8.1 | 共享槽名表追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'` 并从 client 入口导出（11 条两两不同，既有 10 条不变） | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`src/client/index.ts` | `tests/client/contracts/slot-names.spec.ts`（11 条钉值 + 两两不同 + 模块导出集）、`client-entry.spec.ts`（入口导出 10→11 条） |
| 8.2 | 共享槽名测试/README 使用方清单/limits 同批更新并满足 `R-2-CM-SHARE-4` | 共享包 `tests/client/contracts/slot-names.spec.ts`、`README.md` 使用方清单（`dsh-prompt-hub` + 实际消费文件）、`docs/limits/plugin-shared.md`（11 条、零消费方清单移除该槽） | 共享包 `test`（326 passed）；`node scripts/check-repo.mjs shared docs` RC=0（3.1 评审实测） |
| 8.3 | 共享包四处版本点位同为 `0.17.0`，`src/version.ts` 不写字面量 | `packages/dsh-plugin-shared/package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`；`src/version.ts` 未改 | `node scripts/check-repo.mjs` RC=0；本次 `rg` 核对四处 `0.17.0` |
| 8.4 | 槽名总数 11、不改上游 spec 产物、不提前加入 hero/slot 常量 | 共享包改动仅 5 文件（`README.md`、`slot-names.ts`、`index.ts`、2 个 spec），无 `git-worktree-hero-slot` 常量 | 本次 `rg -c 'as const' slot-names.ts` = 11；`git diff --name-only` 范围核对（不含 hero/shell 槽与上游 spec 目录） |

## 跨任务一致性核对

- **共享槽名与使用方清单**：`slot-names.ts` 11 条常量唯一来源；`CONVERSATION_INPUT_OVERLAY_SLOT` 经 client 入口导出；共享 `README.md:57-58` 两行消费包列与实际 import 等集（左槽 3 处、浮层 2 处，见 3.1 第 2 轮复核）；`docs/limits/plugin-shared.md` 零消费方表格不再含该槽。`check:repo` RC=0（`R-2-CM-SHARE-4` 零违规）。
- **版本**：prompt-hub 五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/prompt-hub.md`）均为 `0.17.0`；shared 四处（不含 `src/version.ts` 版本工厂）均为 `0.17.0`；未设 `0.18.0`；其它包版本未变。
- **插槽与绑定**：按钮槽（`conversation.input.left`，id `prompt-hub`，order 12）与浮层槽（`CONVERSATION_INPUT_OVERLAY_SLOT`，id `prompt-hub-overlay`，order 12）独立 id/order；`register.ts` 通过 `PromptHubSessionScope`/`PanelSession` 结构面从 `client/index.ts` 取同一会话绑定；`PanelTriggerRef` 单点定义在 `client/index.ts`。
- **删除确认**：`DeleteConfirmModal` 与旧自绘弹窗按钮顺序（删除→取消）、文案键、测试标识一致（2.2 评审逐项比对）；`prompt-hub-panel.tsx` 打开弹窗前把焦点交给触发按钮、宿主 Modal 承担 Esc/Tab/遮罩与焦点还原；外点关闭有同步抑制标记；覆盖与删除互斥。
- **剪藏**：`clip-action.ts` 自持 composer 排除常量，不再从 `panel-anchor` 导入；`panel-anchor-source.spec.ts`、`clip-action-source.spec.ts` 守卫；3.4 残留扫描零命中（仅正当排除常量保留）。
- **降级与错误路径**：`client/index.ts` refresh 失败维持读取失败降级、条目不伪装成空；`deleteEntry` 失败不伪造成功（index.spec + api.spec）；开关门控下两槽实时挂摘且不自动弹出。

## 设计端到端对齐（design.md 组件 → 代码落点）

| 设计组件 / 节 | 代码落点 |
| --- | --- |
| 共享包层 · dsh-plugin-shared 槽名常量与同批收口 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`（11 条）、`src/client/index.ts` 导出、`README.md`、`docs/limits/plugin-shared.md`、`tests/client/contracts/{slot-names,client-entry}.spec.ts` |
| 装配与状态层 · ClientShares / PanelSession | `packages/dsh-prompt-hub/src/client/index.ts`（`PanelTriggerRef`、`PanelSession`、`createClientShares`、`sessionOf`、`closeAllSessions`、`refresh`、`saveEntry`/`deleteEntry`）；`tests/client/index.spec.ts` |
| 装配与状态层 · panel-anchor | `packages/dsh-prompt-hub/src/client/behaviors/panel-anchor.ts`（`createPanelAnchor(target)`、`PanelAnchorRect`、订阅/退订）、`tests/client/behaviors/panel-anchor{,-source}.spec.ts` |
| 装配与状态层 · panel-state 共享库与会话工厂 | `packages/dsh-prompt-hub/src/client/behaviors/panel-state.ts`（`createPanelLibrary`、`createSessionPanelState`、保留 `createPanelState`）、`tests/client/behaviors/panel-state.spec.ts` |
| UI 层 · register.ts | `packages/dsh-prompt-hub/src/client/components/panels/register.ts`（`registerPromptHubButton`、`registerPromptHubOverlay`、`registerPromptHubSlots` 合成卸载口、`resolveReturnFocus`）、`tests/client/components/panels/register.spec.ts` |
| UI 层 · PromptHubLauncher | `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx`（props：state/trigger/t；`PROMPT_HUB_BUTTON_ID`/`ORDER`）、`prompt-hub-launcher.module.css`、`tests/client/components/panels/prompt-hub-launcher{,-source}.spec.tsx` |
| UI 层 · PromptHubOverlay | `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-overlay.tsx`、`prompt-hub-overlay.module.css`、`tests/client/components/panels/prompt-hub-overlay{,-source}.spec.{ts,tsx}` |
| UI 层 · PromptHubPanel | `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`、`tests/client/components/panels/prompt-hub-panel.spec.tsx` |
| UI 层 · DeleteConfirmModal | `packages/dsh-prompt-hub/src/client/components/panels/delete-confirm-modal.tsx`、`delete-confirm-modal.module.css`、`tests/client/components/panels/delete-confirm-modal.spec.tsx`、`tests/stubs/ui-primitives.ts`（宿主 Modal 忠实替身） |
| UI 层 · clip-action | `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts`（自持 composer 排除常量）、`clip-action-capture.ts`、`clip-action-toast.tsx`、`tests/client/components/panels/clip-action*` |
| File Structure Plan vs actual | 计划内新文件（`prompt-hub-overlay.tsx/.module.css`、`delete-confirm-modal.tsx/.module.css`、`panel-state.ts` 改造、`panel-anchor.ts` 改造）均存在；额外新增源码守卫测试（`*-source.spec.ts`）与 `tests/stubs/ui-primitives.ts` Modal 替身属实现所需；无孤儿源码文件。 |
| 依赖方向 | 共享包只提供类型与槽名常量，反向不依赖消费包；`register.ts` 不反向依赖 `client/index.ts` 的运行时值（仅 `import type`）；`PanelTriggerRef` 单点位于 `client/index.ts`。 |
| 对齐观察（非阻断） | ① `register.ts` 导出 `registerPromptHubSlots`（design 的 Service Interface 只列三函数），为在同一开关门控下满足 `R-1-CL-SLOT-5` 的合成卸载口，3.2 评审记录为 Suggestion；② `docs/limits/prompt-hub.md` 个别现状陈述与 README 两处措辞可再收口（3.3 评审 Suggestion）；③ `panel-anchor` 订阅时快照探针节点，节点热替换场景无专门用例（1.4 评审 Suggestion）。均不影响需求成立。 |

## 边界审计

- **改动面**：原特性范围（`a9faa0a9..499976f4`）仅 `packages/dsh-prompt-hub/**`（含测试替身）、`packages/dsh-plugin-shared/**`（槽名常量与测试/README）、`docs/limits/prompt-hub.md`、`docs/limits/plugin-shared.md` 与本 spec 目录；2026-12-18 收尾修复追加仅 `packages/dsh-prompt-hub/src/client/index.ts`、`src/client/components/panels/prompt-hub-panel.tsx`、`tests/client/index.spec.ts`、`tests/client/components/panels/prompt-hub-panel.spec.tsx`、`requirements.md`/`design.md`/`tasks.md` 与 task-back 文档；无其它包、无宿主源码、无依赖版本条目变更、无 `scripts/**` 变更。
- **边界归属**：按任务边界逐项落位——1.2 共享包；1.3 剪藏模块；1.4 锚点模块；1.5 状态模块；2.1 launcher；2.2 删除确认组件+替身；2.3 面板几何；2.4 面板+删除确认集成；2.5 浮层组件；3.1 注册助手+共享使用方清单翻转；3.2 装配面；3.3 文档+版本；3.4 验证清单。中间态红由承接任务顺序收口（1.4→2.1/2.3/2.5→3.1→3.2），最终 3.2 后全包绿。
- **隐藏依赖**：两包未依赖宿主私有 DOM 或输入区内部 CSS 变量；浮层锚点仅用探针元素 Rect；删除确认仅通过宿主 Modal 能力。无新增跨包运行时依赖。

## 真实宿主验证（HV 清单）

`task-back/host-verification-checklist.md` 列出 12 项已机械验证项与 9 条真实宿主待人工验证项：
- HV-1 同宽贴合（1.1/1.2/1.5）、HV-2 缩放与滚动跟随（1.2/1.3）、HV-3 高度受限内部滚动（1.4）、HV-4 Esc 两段顺序（4.2/4.4/5.3）、HV-5 遮罩取消（5.4/5.5）、HV-6 焦点回退与焦点环（4.1/4.2/5.2/5.5）、HV-7 开关挂摘（7.2/3.3/3.4）、HV-8 会话隔离与草稿安全（3.1/3.2/4.3）、HV-9 剪藏排除回归（6.1–6.4）。
- 2026-12-18 已在真实宿主 3081 实例逐项核对并回填 `task-back/host-verification-result.md`：首轮 HV-4、HV-6 不通过（需求 4.2、5.5），修复后复验 HV-1…HV-9 全部通过。据此本次判定为 **GO**。

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all` RC=0，9 项全绿；9 包 5747 例，详见 `task-back/validate-full.log`）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Smoke boot: PASS（`pnpm smoke` RC=0，8 个 bundle 包真 boot、零未激活条目、根路径 HTTP 303；`task-back/validate-full-smoke.log`；宿主 CLI 0.2.2-rc.5 经临时 PATH shim 提供）
- INTEGRATION:
  - Cross-task contracts: PASS（槽名/使用方清单/版本/会话绑定/焦点回退/删除确认/剪藏口径一致）
  - Shared state consistency: PASS（共享库单份投影 + 会话独立 open/filter/form；refresh/delete 错误路径）
  - Boundary audit: PASS（原改动在两包、两份 limits 与 spec 目录；收尾修复仅 prompt-hub 两源码/测试文件与 spec 文档）
- COVERAGE:
  - Requirements mapped: 8 节 37/37 条验收标准均给出实现位与测试位
  - Coverage gaps: 无（需求 4.2、5.5 已随修复与真实宿主复验通过；真实宿主结果见 `task-back/host-verification-result.md`）
- DESIGN:
  - Architecture drift: 组件与边界对齐；非阻断观察：`registerPromptHubSlots` 为设计三函数之外第 4 导出（为满足 `R-1-CL-SLOT-5` 的合成卸载口，建议后续 design 补签名或收进 `client/index.ts`）
  - Dependency direction: 无违规
  - File Structure Plan vs actual: 一致（额外源码守卫测试与 Modal 替身属实现所需）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无
- REMEDIATION: 无（GO）。收尾修复：客户端回焦服务改为惰性读取；确认删除成功后焦点交由相邻条目删除按钮（列表空落搜索框），需求 5.5 文案同步。
