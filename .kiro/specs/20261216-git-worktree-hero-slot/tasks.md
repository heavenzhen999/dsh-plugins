# 实现计划

> 本 spec 将 dsh-git-worktree 的 hero 武装入口与管理弹窗 holder 迁到宿主 `conversation.hero.options` / `shell.overlay` 槽位，并清理旧世代会话路线；无屏级界面结构变化，故不带 `_UI:` 标注。
> 前置顺序：按 roadmap 本 spec 依赖并排在 `20261216-ui-context-menus`（spec1）与 `20261216-prompt-hub-overlay`（spec3）之后；任务 1 校验二者产物与共享收口，未到位即停下待前置，不在本 spec 补做前置任务。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余按顺序或 `_Depends:` 执行。
> 证据复用：全量测试套件仅在任务 6.1 运行一次并落盘，任务 5.1 只做类型检查、构建、仓库门禁与残留检索，不重复跑测试。

- [x] 1. 执行期前置与基线读数
  - 校验前置规格 `20261216-ui-context-menus` 与 `20261216-prompt-hub-overlay` 产物及共享收口均已到位：spec1 清理后共享槽名表 10 条（删伪槽并含 `CONTEXT_MENU_ICON_SLOT`）、spec3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后为 11 条且共享 tests/README/limits 已同步该常量；共享包与 `dsh-git-worktree` 版本为阶段 11 目标 `0.17.0`；分叉反馈走 `contextMenus.notify` 且 holder 不再渲染 Toast、菜单贡献与图标槽 effect 在组合根生效，并确认分叉动作构造点位置（前置 plan 为 `src/client/components/menu/fork-entry-contribution.ts`，以实际实现为准）；未满足则记录阻塞并停止，不越界实现前置任务
  - 核对 `spec.json`：requirements、design、tasks 均已批准且 phase/approvals 自洽、ui_design 判定记录完整；未批准则停下待批准，不进入实现
  - worktree 首次开工执行 `pnpm install --frozen-lockfile`，记录实现起点提交到 `task-back/baseline.sha`；运行一次基线门禁，全文落盘 `task-back/baseline.log`（只回退出码与尾部，输出不超过 40 行）
  - 可观察完成：前置两项规格产物与共享收口（11 条槽名、`0.17.0`）校验通过；`task-back/baseline.log`、`task-back/baseline.sha` 存在且基线命令带退出码；基线失败项已登记归属，不属于本 spec 的项不夹带修复
  - _Boundary: 环境与基线_
  - _Requirements: 8.3_

- [x] 2. 共享槽名与可独立验证的适配层
- [x] 2.1 (P) 共享槽名常量与导出
  - 在 spec1 清理后 10 条、spec3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条的共享表基础上，于 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 追加 `CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options'` 与 `SHELL_OVERLAY_SLOT = 'shell.overlay'`（最终 13 条），并在 `src/client/index.ts` 转出；保留前置全部 11 条常量（含 `CONTEXT_MENU_ICON_SLOT` 与 `CONVERSATION_INPUT_OVERLAY_SLOT`）与顺序，不覆盖丢失、不改槽语义；共享写面按 spec1 → spec3 → 本 spec 串行，不并行改共享文件
  - 更新共享包 `tests/client/contracts/slot-names.spec.ts` 断言两个常量取值、前置 11 条仍可导入且表内常量两两不同总数为 13；本任务不修改 README/limits（槽名清单由 4.1 统一登记并保留 spec3 条目，版本由 4.2 统一核对 `0.17.0`）
  - 可观察完成：共享包类型检查与测试 RC=0；槽名测试钉住两个取值与 13 条唯一常量并覆盖 `CONVERSATION_INPUT_OVERLAY_SLOT`；客户端入口可导入两个新常量且无既有导出丢失
  - _Boundary: SharedSlotNames_
  - _Requirements: 1.1, 3.1, 6.1_

- [x] 2.2 (P) Hero 武装槽适配组件与样式
  - 新增 `src/client/components/panels/hero-arming-slot.tsx` 与同名 `.module.css`：作为单组件文件接收槽标准 `sessionId`、locale `t` 与注入面 `panelPropsOf(sessionId, t)`，渲染既有 `WorktreePanel`；保留原注入块根布局与 `aria-hidden` 竖线，不修改 `WorktreePanel` 控件与文案
  - 新增 `tests/client/components/panels/hero-arming-slot.spec.tsx`：断言固定 `sessionId`/`t` 透传到 panel props、竖线存在且仅装饰、无 DOM 查询/根挂载副作用；组件不自建 observer 或 body 节点
  - 可观察完成：组件测试与包类型检查 RC=0；同一组件以不同 `sessionId` 渲染时 panel props 按传入会话构造，既有面板样式类不泄漏
  - _Boundary: HeroArmingSlot, WorktreePanel_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 2.3, 2.4, 2.7_

- [x] 2.3 (P) 管理弹窗打开态状态源
  - 新增 `src/client/components/panels/manager-modal-state.ts`：提供 `getSnapshot()`（关闭为稳定 `null`，打开为稳定目标对象）、`subscribe`、`open(path)`、`close()`；无 DOM、无定时器、无网络，`close()` 幂等
  - 新增 `tests/client/components/panels/manager-modal-state.spec.ts`：覆盖初始态、打开/关闭通知、重复关闭不通知、退订后不通知、快照引用稳定
  - 可观察完成：状态源单测与包类型检查 RC=0；关闭态快照恒为 `null`，打开态携带目标工作区 path
  - _Boundary: ManagerModalState_
  - _Requirements: 3.5, 3.6_

- [x] 3. 客户端组合根接线
- [x] 3.1 管理弹窗迁至根级浮层并按打开态条件渲染
  - 将 `src/client/components/panels/manager-modal-holder.tsx` 改为 `shell.overlay` 条目组件：用 `useSyncExternalStore` 订阅 `ManagerModalState`，无打开目标返回 `null`，打开时渲染既有 `WorktreeManagerModal`，`OpenInAppMenu` 每次渲染惰性解析；不渲染 Toast、不向 `document.body` 自建 root、不派发 Escape
  - 在 `src/client/index.ts` 创建打开态状态源并让 `openManagerFor` 只写状态（供前置工作区管理贡献调用）；移除常驻 body root 的 manager holder effect，改为受 `ctx.effect` 持有的 `ctx.slots.inject(SHELL_OVERLAY_SLOT, () => ctx.slots.register({ name: SHELL_OVERLAY_SLOT, id: 'worktree-manager-modal', order: 100, locale: NS, inject: () => ({ state, resolveOpenInAppMenu }) }, ManagerModalHolder))`；保留前置菜单贡献、图标槽、徽章、设置卡与服务出口
  - 更新 `tests/client/client-index.spec.ts` 涉及 holder/body root/Toast/弹窗入口的断言与 `tests/client/components/panels/manager-modal.spec.tsx`：断言关闭态无 `role="dialog"` 且底层按钮点击仍命中监听、打开态出现宿主动弹并可通过 `onClose` 关闭、再次打开无残留、`data-dsh-git-worktree-modal` body 节点不存在、槽注册 meta/id/order/locale/inject 与卸载清理幂等；保留 `manager-modal.spec.tsx` 中 `// degrade: git-worktree-open-in-editor-menu` 标记用例
  - 可观察完成：本包类型检查与测试 RC=0；前置工作区管理动作经 `openManagerFor` 打开弹窗；关闭后不拦截点击；没有插件自渲染 Toast
  - _Boundary: ManagerModalState, ManagerModalHolder, PluginWiring_
  - _Depends: 2.1, 2.3_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.3, 8.3, 8.4_

- [x] 3.2 Hero 武装槽注册与旧注入移除
  - 在 `src/client/index.ts` 将 hero 注入 effect 改为槽注册 effect：按 `showArmingPanel` 门控，开关订阅变化先释放旧注册再按新值挂载，返回 disposer；注册 meta 使用 `CONVERSATION_HERO_OPTIONS_SLOT`、id `worktree-arming-panel`、order `100`、locale `NS`，注入按槽 `sessionId` 构造的 `panelPropsOf`，由 `HeroArmingSlot` 渲染 `WorktreePanel`
  - 新增按 `sessionId` 的 cwd/blank 读取与武装、复用、解除动作闭包（读 `sessions.list` 快照的 `byId[sessionId]` 和该 session 的 `binding().session`），不读取快照「当前会话」反查；`showArmingPanel` 守卫仍经既有 `readWorktreeSwitches`，四开关默认值与保存语义不变
  - 删除 `src/client/components/legacy/hero-arming-injection.ts` 与样式及 `tests/client/legacy-hero-arming.spec.tsx`（若目录已空则目录消失）；更新 `tests/client/client-index.spec.ts`：断言 hero 注册槽名/id/order/locale/inject、开关关→开→关重挂无重复与卸载清理、传入 `sessionId` 与快照当前会话不同仍操作传入会话、无 MutationObserver/createRoot/DOM 注入残留；把原依赖 `mountHeroArming` 捕获面板 props 的 `armWorktreeMode`/`armReuseMode`/失败提示路径及 store 分片用例迁到 `panelPropsOf(sessionId, t)` 注入面，不以 `panel.spec.tsx` 受控 stub 作为需求 2.3–2.6 的唯一证据；保留前置 `// degrade: git-worktree-context-menus` 与 `// degrade: git-worktree-open-in-editor-menu` 标记用例
  - 可观察完成：本包类型检查与测试 RC=0；hero effect 注册与回收可测；面板按传入会话分片读写；源码/测试无旧注入 marker 与 `mountHeroArming` 引用
  - _Boundary: HeroArmingSlot, WorktreePanel, PluginWiring_
  - _Depends: 2.1, 2.2_
  - _Requirements: 1.1, 1.2, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 8.1, 8.4_

- [x] 3.3 rc.2 会话路线与分叉动作收敛（组合根 + 分叉贡献 + 动作模块同批）
  - 在 `src/client/index.ts` 删除会话快照的旧 `current` 字段读取与 `currentSessionIdOf` 的旧分支，只按列表行 `retainedBy.mainView > 0` 取首个匹配；删除 `openSession` 对 `sessions.open` 的回退、`SessionsServiceLite.create` 类型与 `uiWorkspace` 可选读取，改按 `inject` 后的必需 `uiWorkspace` 直接访问 `openWorkspace`/`openSession`
  - 同批修改 `src/client/components/menu/fork-entry-actions.ts`：删除 `sessions.create` 依赖、`uiWorkspace?` 可选形态、`reuseOrCreateBlank`/`open` 回退分支，并从 `sessions.list` 快照类型删除残留 `current?: string`；`uiWorkspace` 必填并始终走 `openWorkspace` 回调，`forkSession` 始终经传入 `openSession`；保留成功/失败提示回调、文案键、manifest 名校正与 store 三态写入（提示由前置规格 `contextMenus.notify` 外接，不新增插件 Toast）
  - 同步更新前置分叉贡献构造点：按任务 1 确认的实际位置（前置 plan 为 `src/client/components/menu/fork-entry-contribution.ts`）更新 `createForkEntryActions` 构造入参为必填 `uiWorkspace`、无 `sessions.create`/`open` 回退；保持其 `contextMenus.notify` 适配器、resolve 与开关注册语义不变，并在 `client/index.ts` 侧提供同一必需依赖
  - 更新 `tests/client/client-index.spec.ts` 中旧世代优先级、旧字段、旧方法回落与 `// degrade: git-worktree-ui-workspace` 用例：改为断言 `current` 字段存在也不影响结果、只调用 `uiWorkspace.openSession`、旧字段/方法零调用，移除旧降级标记；更新 `tests/client/components/menu/fork-entry-actions.spec.ts`：删除退化路线与 `sessions.create`/空白会话复用用例，构造必填 `uiWorkspace` 依赖，断言主路线与失败路径、成功/失败提示各一次文案键不变、`create`/`open` 零调用、未回调时静默放弃；同步前置分叉贡献测试（独立测试文件或 `client-index.spec.ts` 中贡献用例）为必填依赖夹具并断言 notify 成功/失败文案；保留前置两个 degrade 标记用例
  - 可观察完成：本包类型检查与测试 RC=0；源码与测试检索 `list.current`、`ISessions.open`、`sessions.create`、`reuseOrCreateBlank` 与 `git-worktree-ui-workspace` 零命中；徽章/命令/工具/服务与端点行为无回归；分叉贡献构造点与测试通过
  - _Boundary: PluginWiring, ForkEntryActions, 前置 Menu/ForkEntryContribution_
  - _Requirements: 4.1, 4.2, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 8.2_

- [x] 4. 文档、降级登记与版本收口
- [x] 4.1 文档口径、降级登记与共享槽名清单收口
  - 就地改写 `docs/limits/git-worktree.md`：把 hero DOM 注入与 marker、常驻 body holder、双世代当前会话/打开会话、legacy 目录退役条件改为 `conversation.hero.options`、`shell.overlay`、`retainedBy.mainView` 与必需 `uiWorkspace` 的现状与失效表现；同步「已知功能缺口」「共存与冲突结论」中旧注入/双世代描述；保留前置规格菜单/通知/宿主反馈条目，删除不再适用的旧条目
  - 改写 `packages/dsh-git-worktree/README.md`：替换 hero 注入/body holder/旧世代升级说明为槽位与根级浮层接入；在 spec3 已同步的共享包 `README.md` 与 `docs/limits/plugin-shared.md` 槽名使用方清单基础上加入本特性两常量及消费包 `dsh-git-worktree`，保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 与全部既有条目与口径一致性，不改开关名称/默认值/语义；版本行由 4.2 统一保持/核对
  - `docs/standards/2-common-能力降级.md` 属登记数据维护：仅增删/校正本 spec 的登记数据行与引用（删除 `git-worktree-ui-workspace` 行，更新仍存在的 `git-worktree-open-in-editor-menu` 与前置 `git-worktree-context-menus` 行所指向的客户端入口/测试位置），不改条款正文；与 spec1/4/5 对同一登记表的改动按序合并、不并行编辑；最后由本收口任务复核实际行号并运行 `node scripts/check-repo.mjs degrade`；确认测试中的前置 degrade 标记保留
  - 可观察完成：`node scripts/check-repo.mjs degrade` 与文档/limits 相关门禁段 RC=0；`docs/limits/git-worktree.md` 与包 README 无 hero marker/body root/双世代旧口径；`git-worktree-ui-workspace` 登记与标记零命中；共享 README/limits 槽名清单含两常量且保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 等前置条目；登记表未改条款正文
  - _Boundary: DocsAndVersion, DegradeRegistry_
  - _Depends: 3.3_
  - _Requirements: 6.3, 7.1, 7.2_

- [x] 4.2 两包版本 lockstep 核对收口（阶段 11 目标 `0.17.0`）
  - 核对 `dsh-git-worktree` 与 `dsh-plugin-shared` 的阶段 11 统一目标 `0.17.0`：前置规格已升至该值则保持并逐点核对，不另设更高目标；`dsh-git-worktree` 五处点位 `package.json`、`packages/dsh-git-worktree/src/version.ts`、`tests/version.spec.ts`、包 README 版本 blockquote/补丁示例注释、`docs/limits/git-worktree.md` blockquote；`dsh-plugin-shared` 四处点位 `package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`（`src/version.ts` 仅版本工厂、无字面量）；仅将仍为旧值的点位改到 `0.17.0`，不改其它七包版本
  - 跑两包版本测试与版本/依赖门禁，确认 git-worktree 五处、shared 四处点位逐包同值 `0.17.0`；锁文件如因 workspace 包版本无变化保持不更新（若工具要求更新再按 lockfile 流程核对）
  - 可观察完成：两包 `typecheck` 与 `tests/version.spec.ts` RC=0；相关版本门禁 RC=0；所有版本点位均为 `0.17.0` 且其它七包版本未变
  - _Boundary: DocsAndVersion_
  - _Requirements: 6.2_

- [x] 5. Integration：验证与真实宿主确认
- [x] 5.1 类型检查、构建、仓库门禁与残留检索（不含全量测试段）
  - 运行仓库门禁除 `test` 外的八项：`pnpm lint`、`pnpm fmt:check`、`pnpm check:repo`、`pnpm check:standards`、`pnpm check:gate`、`pnpm check:git`、`pnpm typecheck`、`pnpm build`；不运行 `pnpm test` / `pnpm -r test` / `pnpm check:all`（`test` 段由任务 6.1 唯一执行）。命令输出落盘 `task-back/impl-5.1.log`，回执 `task-back/impl-5.1.md` 记录命令与退出码，回执只展示尾部且不超过 40 行
  - 全仓检索旧实现残留：hero marker/`data-phase="hero"`/`data-composer-seat`/`mountHeroArming`、`data-dsh-git-worktree-modal`/body root/`createRoot`、`list.current`/`ISessions.open`/`sessions.create`/`reuseOrCreateBlank`、`git-worktree-ui-workspace` 标记；确认旧夹具删除且测试改为槽注册/组件渲染路径
  - 静态核对测试覆盖：槽注册 meta 与开关重挂清理、按槽 sessionId 的武装/复用/解除、弹窗关闭态点击穿透/打开交互/重复打开、分叉成功失败提示、旧世代字段/方法零读取；可观察完成：八项门禁（lint/fmt:check/check:repo/check:standards/check:gate/check:git/typecheck/build）RC=0，残留检索零命中，日志与回执落盘且不产生第二份全量测试证据
  - _Boundary: PluginWiring, HeroArmingSlot, WorktreePanel, ManagerModalState, ManagerModalHolder, ForkEntryActions, SharedSlotNames, DocsAndVersion, DegradeRegistry_
  - _Depends: 4.2_
  - _Requirements: 5.4, 7.3, 7.4, 8.2, 8.4_

- [x] 5.2 真实宿主实机确认
  - 在本地隔离 `DSH_HOME` / profile 中装入构建产物并启动 DSH web，记录可访问 URL、实例信息与构建/启动退出码；完成后关闭实例，不污染默认 profile
  - 按需求逐项核对并记录到 `task-back/impl-5.2.md`：hero 右侧选项区显示武装面板且无 marker DOM、控件顺序/禁用/回填/复用/基准分支正常、`showArmingPanel` 关闭/开启即时显隐；工作区菜单「Worktree 管理」与前置入口打开管理弹窗，弹窗在所有列之上不被裁切、Escape/关闭/遮罩交互正常、关闭后底层界面可点击、再次打开正常；分叉成功/失败提示按既有文案显示并正常关闭；四开关语义不变；停用/卸载后无残留弹窗/提示/覆盖节点/监听；控制台无未捕获错误
  - 若本机缺少可运行宿主或无法启动，记录缺件、原因与承接方，结论标记 `MANUAL_VERIFY_REQUIRED` 并说明未完成项，不以单测代替实机通过
  - 可观察完成：`task-back/impl-5.2.md` 存在且逐项有结论与证据；全部通过或如实登记缺件，无虚报
  - _Boundary: 真实宿主与实机确认_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 7.5, 8.1, 8.3_

- [x] 6. 收尾：特性级校验
- [x] 6.1 全量测试套件与覆盖矩阵
  - 跑一次最终全量测试套件（根 `pnpm test` 即 `pnpm -r test`，或等价全量命令，唯一一次；实现期各任务的包级测试只作该任务交付判据，不替代本最终证据），输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码；回执展示不超过 40 行与退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项；汇总任务 5.1 的八项门禁/类型/构建证据与任务 5.2 的实机证据，确认同一份证据被 V1/V2/V3 读取
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4_

- [x] 6.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 6.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 前置规格生成的菜单/分叉贡献 `run` 守卫曾读取 resolve 期 `AbortSignal`，单测假体未模拟宿主「dispose 先于 run」的派发顺序，导致任务 3.1/3.2/3.3 全绿而实机点击静默 no-op；任务 5.2 实机确认暴露该缺口（详见 `task-back/debug-5.2.md`）。该缺口已在 `20261216-ui-context-menus` 修复（动作 `run` 仅受贡献注销守卫，commit `d5cb5181`），5.2 解阻；后续同类贡献须用宿主真实顺序夹具并保留实机点击验证。
- 移交验证阶段补齐三处既有缺口（commit `9fe77ceb`）：2.6 因宿主 `session.command()` 只有 admission 语义而漏报 handler 级失败，`runWorktreeCommand` 改为可选读取 `remote.commands` 完整回执并回退原路径（新增降级登记行 `git-worktree-remote.commands`）；`forkInherit` 开启时宿主普通分叉的 `api-session/added` 不带父会话，`forkSession` 按开关与父 worktree 归属经既有 `/activate` 幂等补记；2.6/4.2 的实机证明更新在 `task-back/impl-5.2.md`。

## 验证证据

- 最终全量套件（整改后重跑）：`task-back/validate-full.log` — 首行 `RC=0 | 失败清单：无 | … | HEAD=9fe77cebf601967ae5e822609a62920a886c39a9 | 2026-12-18T19:22:32+08:00`，末行 `EXIT_CODE=0`；共 1126 行，段 1 为 9/9 包、299 文件/5755 用例全绿（失败 0），段 2 为八项门禁 8/8 `RC=0`。
- 覆盖矩阵与判定：`task-back/validate-full.md` — `GO`，40 条需求全部通过（0 部分 / 0 未满足），§7 为复跑方式。
- 完成断言：`task-back/complete-assertion.md` — `FEATURE_GO` / `GO`，五要件逐项成立，无缺件。
- 实机证据：`task-back/impl-5.2.md` — 整改后 25 行逐项全部通过（含 2.6 面板错误提示、4.2 两路失败 Toast、4.3 淡出/指针释放、1.4 宿主 DOM 改动对照、8.1 `forkInherit` 开/关）；manifest 恢复 2 条、开关恢复 `true`。
- 证据落盘复核：`task-back/impl-6.3.md` — 首末行、段边界与计数、路径一致性、新鲜度与口径统一（与最终日志一致）。
- 历史评审：`task-back/review-*.md` 为整改前各轮评审记录（含 `review-5.2.md`/`review-6.1.md`/`review-6.2.md`），其旧结论已由本轮整改与最终校验覆盖，不改写历史文件。
- 复跑：`pnpm --workspace-concurrency=1 -r test`（段 1，期望 `RC=0`）与 `validate-full.md` §7 的八项门禁循环（期望 8/8 `RC=0`）；九个脚本在根 `package.json` 均有定义。
