# 实现计划

> 本 spec 不触及用户可见界面结构（`ui_design.required = false`），无屏 ID 与 `_UI:` 标注。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 仓内任务回执与证据落盘约定：每任务完成后在 `task-back/` 落盘 `impl-<任务号>.md` 与命令原始输出 `impl-<任务号>.log`，回执只记录结论与路径。
> 规格文本与命令输出纪律：验收/门禁命令输出落盘后只回退出码与尾部（≤40 行）；包测试用 `pnpm -C packages/dsh-prompt-hub test`（`-- <name>` 过滤不生效，恒跑全包）。

- [ ] 1. 基础：共享槽名、剪藏解耦、锚点与状态工厂
- [x] 1.1 执行期前置与基线确认
  - worktree 首次开工安装依赖（`pnpm install --frozen-lockfile`），确认 `spec.json` 的需求、设计与任务审批状态及 `phase` 自洽
  - 跑一次基线门禁并把全文落盘为 `task-back/baseline.log`：只回退出码与尾部（≤40 行）；记录实现起点提交 SHA 供收尾核对
  - 可观察完成：安装与基线命令退出码为 0；基线日志与起点 SHA 落盘；若存在既有失败，逐条记明归属与承接任务
  - _Boundary: 环境与基线_
  - _Requirements: 7.5_

- [x] 1.2 共享包槽名常量同批收口：追加浮层槽名、测试、使用方清单、limits 与版本 lockstep
  - 先决顺序：在 `20261216-ui-context-menus` 完成共享清理后执行（上游迁移后槽名表既有 10 条：删伪槽、已含 `CONTEXT_MENU_ICON_SLOT`）；本任务不修改上游产物、不提前加入后续 `20261216-git-worktree-hero-slot` 的 hero/shell 两个常量；本任务完成后共享槽名总数为 11 条
  - 在 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 追加 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay' as const`，并从 `packages/dsh-plugin-shared/src/client/index.ts` 导出；上游迁移后的既有 10 条槽名语义保持不变，本包不在 `src/client/**` 写槽名字面量
  - 同批更新 `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`：钉住新常量取值并断言 11 条槽名两两不同，使共享包 spec 引用新导出、满足 `R-2-CM-SHARE-4`
  - 同批更新 `packages/dsh-plugin-shared/README.md` 导出使用方清单：登记 `CONVERSATION_INPUT_OVERLAY_SLOT` 的消费包 `dsh-prompt-hub` 与消费文件（如 `packages/dsh-prompt-hub/src/client/components/panels/register.ts` 及实际导入处；消费包列与实际 `import` 等集），并更新槽名表条数说明；同步 `docs/limits/plugin-shared.md` 槽名清单/计数由 10 条改为 11 条（含新常量、保留零消费槽与钉值口径说明）
  - 共享包版本 lockstep 点位为 `package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md` 四处，目标 `0.17.0`：spec 1 已从 `0.16.0` 升到 `0.17.0` 时本任务保持并核对四处同为 `0.17.0`，不设 `0.18.0` 第二目标；`src/version.ts` 仅版本工厂、无字面量，不改写版本号
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared typecheck` 与 `pnpm -C packages/dsh-plugin-shared test` 退出码为 0；槽名表/测试/README/limits 均呈 11 条口径且两两不同，`node scripts/check-repo.mjs` 的 share/deps/docs 相关段无本 spec 报错（`R-2-CM-SHARE-4` 零违规），共享包四处版本点位同为 `0.17.0`
  - _Boundary: dsh-plugin-shared_
  - _Requirements: 2.1, 3.3, 8.1, 8.2, 8.3, 8.4_

- [x] 1.3 (P) 剪藏选区的 composer 排除选择器改由剪藏模块自持
  - 把 `[data-composer-card]` 与既有 `[data-composer-seat]` 排除集合从锚点模块解耦，由剪藏模块自己持有常量；不改变选区判根、排除、截断、无选区不显示与提示流程
  - 剪藏回归测试保持/补齐：输入区、词库浮层内选中不触发剪藏入口；聊天区选中仍触发；8000 字符截断与无选区不建档
  - 可观察完成：剪藏相关测试全绿，剪藏模块不再从锚点模块导入选择器，源码中排除行为与既有测试口径一致
  - _Boundary: clip-action_
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 1.4 锚点测量改为槽条目探针元素并移除私有依赖
  - 锚点 API 接收测量目标元素引用，按目标矩形给出水平起点/宽度/上沿；元素缺失或宽度 ≤0 或数值非有限时返回 `null`；订阅目标与父容器尺寸、窗口缩放及捕获阶段滚动并正确退订
  - 删除 `[data-composer-card]` 查询、CSS 变量读取、降级来源标记与全部兜底链；测试改为探针元素夹具，断言缺失/零宽返回 `null`、rect 透传、订阅回调与退订、源码不含私有选择器/变量名
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub test` 通过；锚点模块无私有选择器/CSS 变量降级且无有效几何时不抛错
  - _Boundary: panel-anchor_
  - _Depends: 1.3_
  - _Requirements: 1.2, 1.3, 2.1, 2.2, 2.3, 2.4_

- [x] 1.5 (P) 拆分共享库快照与按会话 UI 状态工厂
  - 在状态模块提供共享库（entries/degraded 的读写与订阅）以及按会话创建面板 UI 状态（open/filter/form 独立，快照投影共享库，`setEntries` 委托库写入）的工厂；保留 standalone 状态既有接口与关闭清表单语义
  - 单测覆盖：两个会话的 open/query/tags/form 互不影响；库刷新写入被两会话同时读到；`setOpen(false)` 清表单不变；无库共享时的独立状态不回归既有行为
  - 可观察完成：状态相关测试全绿，两会话状态互不串、库数据共享，且状态模块不导入界面层类型
  - _Boundary: panel-state_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 7.1, 7.4_

- [ ] 2. 核心组件：按钮、宿主弹窗、面板几何与确认迁移、浮层槽条目
- [x] 2.1 入口按钮组件收缩为仅渲染提示词按钮
  - 组件只接收会话状态、触发引用与文案，渲染按钮并保持 `aria-haspopup`/`aria-expanded`/`aria-label` 与既有测试标识/图标/文案；写触发节点引用并在卸载时仅当仍指向自身才清理；点击仅切换开放状态
  - 移除随面板迁走的草稿/表单/保存删除/锚点持有/回焦逻辑；组件测试覆盖按钮状态、点击切换与触发引用写入/清理
  - 可观察完成：按钮组件测试通过，左槽条目不渲染面板、不读草稿/锚点/回焦
  - _Boundary: PromptHubLauncher_
  - _Requirements: 1.1, 3.3, 3.4, 4.3, 7.2_

- [x] 2.2 (P) 新增宿主 Modal 删除确认组件、样式与测试替身
  - 以宿主 `Modal` 的 headless 形态封装删除确认：传入标题作为可访问名与取消回调；保留既有正文与「删除」「取消」按钮顺序、文案键与测试标识；「取消」带宿主初始焦点标记；新样式以既有 token 还原卡片版式
  - 在测试替身中补充宿主 `Modal` 忠实替身（覆盖 open/onClose、遮罩点击、role dialog/aria-modal/可读名、初始焦点标记、Esc 与关闭后焦点恢复）
  - 组件测试验证：对话框语义与可读名、默认焦点落取消、按钮顺序与文案、遮罩取消不调用确认删除
  - 可观察完成：组件与替身测试通过，确认按钮顺序/文案/测试标识与改造前一致，无自绘遮罩节点残留
  - _Boundary: DeleteConfirmModal_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 7.3_

- [x] 2.3 面板几何改接槽探针并移除视口/CSS 变量兜底
  - 面板只有锚点返回有效矩形时才渲染浮层；几何仅保留锚定形态，删除内容宽度变量读取、视口兜底分支与相关降级样式
  - 保留 portal 到 body、`role="dialog"` 与 `aria-modal="false"`、可读名、内部滚动、Tab 焦点循环、外点/再点按钮/Esc 关闭与既有列表/筛选/插入/覆盖/表单行为
  - 面板测试更新锚点夹具并覆盖：无有效几何返回空、宽度/位置/内部滚动、焦点循环、外点/重复点击/Esc 关闭不改草稿、既有表单/列表/空态/降级回归
  - 可观察完成：面板测试全绿；源码中无 `--dsh-chat-content-width` / 私有选择器兜底；无几何时不渲染错位节点
  - _Boundary: PromptHubPanel_
  - _Depends: 1.4_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.3_

- [x] 2.4 面板删除确认切到宿主 Modal 并让渡键盘与外点
  - 用宿主 Modal 包装组件替换面板自绘遮罩/弹窗并移除旧弹窗样式；打开前把焦点交给触发删除按钮，让宿主记录原焦点并在关闭时恢复；确认删除成功后条目行随词库刷新移除时把焦点交给相邻条目的删除按钮，列表为空则回搜索框；弹窗打开期间面板 `onKeyDown` 立即返回且不 `preventDefault`（Tab/Esc 全归宿主），外点关闭挂起并用同步抑制标记挡住遮罩关闭同一次 click 冒泡
  - 保留 Esc 两段顺序（先关弹窗再关面板）、取消/遮罩不删除、确认后调用会话删除且失败提示可读、覆盖与删除确认互斥、弹窗默认落焦取消与按钮顺序/文案不变
  - 面板测试覆盖：role/ARIA/可读名、默认焦点取消、Tab 留在弹窗内、Esc 只收弹窗、第二次 Esc 关面板、遮罩取消不删除不关面板、弹窗内点击不误判外点、取消/删除失败后焦点回删除按钮、确认删除成功且行移除后焦点落相邻条目删除按钮（空列表落搜索框）、确认删除失败提示、覆盖/删除互斥
  - 可观察完成：面板与宿主 Modal 相关测试全绿；无自绘 dialog/遮罩节点与自绘焦点循环残留，Esc/Tab 由宿主掌管
  - _Boundary: PromptHubPanel, DeleteConfirmModal_
  - _Depends: 2.2, 2.3_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 2.5 新增浮层槽条目组件并接线探针与草稿面
  - 新建浮层条目组件：渲染宽度铺满、高度 0、不拦截指针且不隐藏的探针节点并创建锚点实例；把会话状态、触发引用、保存/删除、回焦与宿主标准输入面（实时草稿或空串兜底、插入动作）接到面板；`t` 优先使用宿主合成文案
  - 组件测试/浮层测试覆盖：探针保持布局、面板经 portal 挂到 body、打开聚焦搜索框、草稿 props 适配与文案回退
  - 可观察完成：浮层条目测试通过，探针矩形成为面板锚点且不遮挡输入区交互
  - _Boundary: PromptHubOverlay_
  - _Depends: 2.3_
  - _Requirements: 1.1, 1.2, 1.5, 2.1, 2.3, 3.3, 7.1_

- [ ] 3. 集成装配、文档收口与验证
- [x] 3.1 注册按钮与浮层两个槽条目并注入会话绑定
  - 按钮沿用输入框左侧槽与既有 id/order，浮层用新共享槽名常量与独立 id/order 注册到输入区浮层槽；两个条目都按 sessionId 从装配面取同一会话绑定（状态、触发引用、保存/删除、回焦）
  - 回焦优先调用宿主公开输入面 `focus`，缺失时回退聚焦当前会话触发按钮，不查询输入框 DOM 且不抛错；`sessions` / `conversation` 在每次回焦时惰性读取、不在 `apply` 时快照；注册助手仅在函数体内访问 slots，无顶层副作用，槽名不写字面量
  - 槽注册测试覆盖：两槽条目元数据/顺序、按会话注入取同一实例、回焦公开面优先与回退、缺输入面不抛错、装配时服务未就绪而回焦前就绪仍落到宿主输入面；若 `.tsx` 出现槽注册调用项则判失败
  - 可观察完成：注册助手相关测试全绿，两个槽条目按 sessionId 注入一致绑定，无私有选择器与硬编码槽名
  - _Boundary: register.ts, PromptHubLauncher, PromptHubOverlay_
  - _Depends: 1.2, 1.5, 2.1, 2.5_
  - _Requirements: 1.1, 2.1, 3.3, 4.2, 7.2_

- [x] 3.2 装配会话绑定、共享库刷新与双槽开关门控
  - 装配面提供按 sessionId 惰性缓存的会话绑定（独立 UI 状态、触发引用、绑定该会话的保存/删除）、共享库刷新与关闭所有会话打开态；刷新失败维持读取失败降级且条目不伪装成空；删除失败不伪造成功
  - 把按钮槽与浮层槽纳入同一配置开关门控：关闭时先卸载两个槽条目并关闭各会话打开态，重开不自动弹出；两槽随开关实时挂摘
  - 装配测试覆盖：两槽同时注册/释放、开关关闭移除两槽且重开收起、两会话切换状态隔离且共享库数据一致、按钮/浮层共享同一会话开放状态、刷新/删除错误路径与既有剪藏装配不回归
  - 可观察完成：装配与全包测试通过，跨会话状态不串、开关实时挂摘两槽且无自动弹出、降级/错误与剪藏流程保持
  - _Boundary: ClientShares, PanelSession, dsh-prompt-hub client apply_
  - _Depends: 1.5, 2.4, 3.1_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.2, 5.6, 7.1, 7.2, 7.4_

- [x] 3.3 已知限制文档、README 与五处版本 lockstep 收口
  - 就地更新 `docs/limits/prompt-hub.md`：依赖面表反映输入区浮层槽、槽探针锚点与宿主 Modal；降级/现状说明删除已移除的私有选择器/CSS 变量锚点链，保留剪藏排除依赖说明与已知限制；不保留新旧两套口径
  - 更新 `README.md` 功能描述中浮层挂载/锚点与删除确认说明；同步本包清单、版本常量、版本测试、README、limits 头部五处版本号为 `0.17.0`（共享包版本保持 `0.17.0` 及其四处点位不动，不设 `0.18.0`）
  - 可观察完成：本包五处版本号一致且共享包四处点位仍为 `0.17.0`，限制文档与 README 不再描述已删除的私有锚点链，`node scripts/check-repo.mjs` 的文档/lockstep/门禁相关段退出码为 0
  - _Boundary: docs/limits/prompt-hub.md, README.md, tests/version.spec.ts, package.json, src/version.ts_
  - _Depends: 2.4, 3.2_
  - _Requirements: 7.5_

- [x] 3.4 全包回归与真实宿主验证清单
  - 跑 `pnpm -C packages/dsh-prompt-hub test`、`pnpm -C packages/dsh-prompt-hub typecheck`、必要时 `pnpm -C packages/dsh-prompt-hub build` 与 `node scripts/check-repo.mjs`，输出落盘 `task-back/impl-3.4.log`（只回退出码与尾部，≤40 行）
  - 静态核查源码中无 `[data-composer-card]`/`--dsh-composer-card-max-width`/`--dsh-chat-content-width` 浮层定位引用、无自绘删除弹窗/遮罩/手写 dialog ARIA、无 `.tsx` 槽注册调用；整理真实宿主验证项（同宽贴合、缩放/滚动跟随、Esc 两段顺序、遮罩取消、焦点回退、开关挂摘）为可执行清单并在无法运行宿主时记录为待人工验证项
  - 核对共享包槽名表/测试/README/limits 为上游清理后 11 条口径且共享包四处版本点位均为 `0.17.0`（`src/version.ts` 无字面量），`node scripts/check-repo.mjs` 无 `R-2-CM-SHARE-4` 报错
  - 可观察完成：包测试、类型检查与仓库静态检查退出码为 0；私有锚点链与自绘弹窗残留扫描清零（剪藏排除常量按其独立依赖保留）；共享槽名 11 条与共享版本 `0.17.0` 四处点位一致；真实宿主验证清单落盘（通过/待验证项逐条列明）
  - _Boundary: dsh-prompt-hub 全包回归与验证清单_
  - _Depends: 3.3_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4_

- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4_

- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 4.1、4.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 任务 1.2 后 `CONVERSATION_INPUT_OVERLAY_SLOT` 在共享包 README 使用方清单与 `docs/limits/plugin-shared.md` 的消费包列登记为「无」（门禁等集与实际 import 一致，提前登记会报 `R-2-CM-SHARE-4`）；任务 3.1 在 `dsh-prompt-hub` 实际导入该常量时，必须同步把该常量对应的使用方清单行与 limits 消费说明翻转为 `dsh-prompt-hub` 及实际消费文件。
- 2026-12-18 收尾：真实宿主发现 4.2（客户端插件早于宿主激活时把 `sessions`/`conversation` 快照成 undefined 导致回焦落触发按钮）与 5.5（确认删除成功后行卸载令焦点落 body）。`client/index.ts` 改为每次回焦惰性读取两个服务；`prompt-hub-panel.tsx` 在确认删除成功后等行移出列表，把焦点交给相邻条目的「删除」按钮（列表空则搜索框），需求 5.5 文案同步更新。详见 `task-back/host-verification-result.md` 与 `task-back/complete-assertion.md`。

## 验证证据

- 全量套件证据：`task-back/validate-full.log`（命令 `pnpm check:all`，1211 行，末行 `check:all 通过（9 项）`；RC=0）
- 启动冒烟证据：`task-back/validate-full-smoke.log`（`pnpm smoke` RC=0，8 个 bundle 包真 boot、零未激活条目、根路径 HTTP 303；token 已脱敏）
- 覆盖矩阵与 Validation Report：`task-back/validate-full.md`
- 完成断言：`task-back/complete-assertion.md`（`FEATURE_GO` → `GO` / `VERIFIED`，37/37 满足）
- 真实宿主验证清单：`task-back/host-verification-checklist.md`（12 项机械证据 + HV-1…HV-9）
- 真实宿主验证结果：`task-back/host-verification-result.md`（2026-12-18 3081 实例；HV-1…HV-9 全部通过，含首轮 4.2/5.5 修复复验）
