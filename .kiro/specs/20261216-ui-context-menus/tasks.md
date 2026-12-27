# 实现计划

> 本 spec 将 open-in-editor / git-worktree / plugin-shared 的菜单接入迁至宿主上下文菜单注册式实现，无屏级界面结构变化，故不带 `_UI:` 标注；界面行为与条目形态由既有需求与设计约束。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 本 spec 内共享包 client 入口导出的新增由 2.3 收口、旧契约删除由 5.1 收口；后续 spec 可继续追加导出。2.1–2.2 只新增本特性所需的窄契约类型与槽名常量。

- [x] 1. 执行期前置与基线读数
  - worktree 首次开工安装依赖（`pnpm install --frozen-lockfile`），确认 spec.json 需求、设计、任务均已批准且 `phase` / `approvals` 自洽
  - 跑一次基线全仓门禁与规格门禁，全文落盘 `task-back/baseline.log`，只回退出码与尾部（≤40 行）；记录实现起点提交到 `task-back/baseline.sha`（本地执行材料、不入库）
  - 可观察完成：安装与基线命令 RC=0；`task-back/baseline.log`、`task-back/baseline.sha` 存在，基线失败清单为空或逐条记明归属与承接方
  - _Boundary: 环境与基线_
  - _Requirements: 8.3_

- [ ] 2. Shared 层契约与槽名准备
- [x] 2.1 (P) 新增宿主上下文菜单窄契约类型
  - 在共享包新增只含类型导出的上下文菜单窄契约：贡献、动作、图标、可选服务读取面，以及 `workspace` 与 `sessionHeader` 两种目标值形状；字段与宿主 `ctx.contextMenus` 契约逐项对齐，不使用 `any` / `as never`
  - 类型文件就位、暂不改共享包 client 入口（本 spec 内由 2.3 收口导出）；不新增运行时值导出、不触碰既有 `menu-cell` 与伪槽导出
  - 可观察完成：共享包类型检查通过；两消费包可仅经类型导入获得目标值、动作与贡献类型；共享包测试无新增失败
  - _Boundary: SharedContextMenuContract_
  - _Requirements: 2.3, 3.5, 6.4_

- [x] 2.2 (P) 新增上下文菜单图标槽常量与测试
  - 在共享包槽名常量表新增 `CONTEXT_MENU_ICON_SLOT`（值 `contextMenu.icon`），更新共享包槽名测试钉住新值；暂不删除旧伪槽常量与 `menu-cell`（由 5.1 收口）；暂不改共享包 client 入口（本 spec 内由 2.3 收口导出）
  - 同步共享包 README 导出使用方清单的新常量行（按消费包最终导入状态登记），保证 `R-2-CM-SHARE-4` 有对应测试引用
  - 可观察完成：共享包类型检查与测试通过；槽名测试断言新常量值；共享包 README 使用方清单含新常量行
  - _Boundary: SharedSlotNames_
  - _Requirements: 1.8, 3.1, 4.1, 6.4_

- [x] 2.3 共享包公开入口导出收口与共享测试
  - 本 spec 内共享包 client 入口导出由本任务收口：导出上下文菜单窄契约类型与 `CONTEXT_MENU_ICON_SLOT`；后续 spec 可继续追加导出；不删除既有 `menu-cell` 与伪槽导出（留待 5.1 删）
  - 跑共享包类型检查与槽名测试，输出落盘 `task-back/impl-2.3.log`（只回退出码与尾部），回执 `task-back/impl-2.3.md` 记录命令与 RC
  - 可观察完成：共享包类型检查与测试 RC=0；`task-back/impl-2.3.log`、`task-back/impl-2.3.md` 存在且 RC 一致；两消费包只经共享包 client 入口即可导入新类型与槽名常量
  - _Boundary: SharedContextMenuContract, SharedSlotNames_
  - _Depends: 2.1, 2.2_
  - _Requirements: 1.8, 2.3, 3.1, 3.5, 4.1, 6.4, 8.3_

- [ ] 3. open-in-editor 客户端实现
- [x] 3.1 工作区菜单图标组件与图标槽注册
  - 新增编辑器行普通/默认两套图标组件与复制目录图标组件：图标图像优先、取不到回落既有线稿；默认变体附加现有宿主对勾图标作为可辨认默认态；组件不包含槽注册调用
  - 新增图标槽注册助手，经一次 `slots.inject(CONTEXT_MENU_ICON_SLOT, …)` 循环注册名册全部编辑器普通/默认 key 与复制 key，返回 disposer；不新增图标资源、不改产品文案
  - 可观察完成：本包类型检查通过；图标槽注册助手返回可回收 disposer，测试可断言注册 key 集合覆盖名册编辑器与复制行
  - _Boundary: OpenEditorIcons, OpenEditorIconRegister_
  - _Requirements: 1.2, 1.8, 6.4_

- [x] 3.2 工作区菜单贡献解析与动作执行
  - 新增贡献：id 固定、目标 `workspace`、order 位于宿主官方 rename/delete 之后；`resolve(target, signal)` 按可见编辑器计算（名册顺序、同组去重）生成编辑器动作，末尾追加「复制目录」动作；默认编辑器按记忆与回落规则计算并用默认图标 key 表达
  - 编辑器动作执行打开并仅在成功后写入记忆；打开失败经宿主 `notify` 呈现映射后的本地化错误文案并正常结束；复制动作写入工作区绝对路径，失败以 `failureLabel` 拒绝；探测失败或空表仍只产出复制行；等待后检查取消信号并阻止过期结果
  - 支持 locale 观察源重解析；动作 id 唯一且顺序稳定；不改现有自建打开菜单组件与共享 `openInEditorMenu` 服务行为
  - 可观察完成：以 fake 上下文菜单服务调用贡献的 resolve 可见动作 id/顺序/文案/图标 key 与 `run` 行为符合约定；取消信号下不产出动作；失败路径不产生未处理拒绝
  - _Boundary: OpenEditorWorkspaceContribution_
  - _Depends: 3.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 5.1, 5.2, 5.3, 6.4_

- [x] 3.3 组合根接线、旧注入清理与清单声明
  - 组合根在开关读取后以 `ctx.get('contextMenus')` 可选读取服务并判空；新增图标槽 effect 与工作区菜单 effect（按既有双开关先摘除再注册，注销幂等，effect 清理停止订阅并注销；不把 `contextMenus` 写入客户端必需 `inject`）；保留自建菜单槽、设置卡、服务出口与配置读取不变
  - 删除工作区菜单 DOM 注入目录、样式、旧注入测试与夹具，并同步更新组合根测试中旧注入/伪槽探针断言，使本包测试不再引用旧伪槽或 `menu-cell`；移除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 的再导出与滑槽探针
  - 包清单 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；不新增依赖版本条目；不改旧宿主降级路径，不保留 DOM 回退
  - 可观察完成：本包类型检查通过；客户端 `apply` 在服务存在时注册图标槽与工作区贡献、在服务缺失时跳过菜单贡献但其它注册照常；旧注入目录与引用全无残留
  - _Boundary: PluginWiring, OpenEditorWorkspaceContribution, OpenEditorIconRegister_
  - _Depends: 3.1, 3.2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 5.4, 5.5, 6.2, 7.1, 7.2, 7.3, 8.5_

- [x] 3.4 贡献、图标与降级测试
  - 更新组合根测试：服务存在时贡献与图标槽注册、开关切换重挂无重复抛错、卸载清理、缺服务 fail-open 且自建菜单/设置卡照常；新增降级用例并带 `// degrade: open-in-editor-context-menus` 标记
  - 新增贡献测试覆盖可见编辑器行顺序与默认态、复制目录、打开/复制成功与失败反馈、探测失败仅剩复制行、locale 重解析、取消信号与重复执行保护
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-3.4.log`（只回退出码与尾部），回执 `task-back/impl-3.4.md` 记录命令与 RC
  - 可观察完成：本包测试与类型检查 RC=0；`task-back/impl-3.4.log`、`task-back/impl-3.4.md` 存在且 RC 一致；需求 1.1–1.8、2.1–2.4 的逐条断言均有对应测试通过
  - _Boundary: OpenEditorWorkspaceContribution, OpenEditorIconRegister, PluginWiring_
  - _Depends: 3.3_
  - _Requirements: 2.3, 6.5, 8.3_

- [ ] 4. git-worktree 客户端实现
- [x] 4.1 图标组件、图标槽注册与会话查询取消支持
  - 新增工作区管理与分叉两个图标组件及单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, …)` 注册助手（返回 disposer），复用既有宿主图标不新增资源
  - 会话查询函数支持可选取消信号并透传到请求；取消/失败仍返回无归属结果、不拒绝；既有服务面 `pathOf(sessionId)` 调用行为不变
  - 可观察完成：本包类型检查通过；图标槽注册 key 覆盖工作区管理与分叉；会话查询在取消时不再等待结果并可被 resolve 检查为取消
  - _Boundary: GitWorktreeIcons, GitWorktreeIconRegister_
  - _Requirements: 3.1, 4.1, 5.2, 6.4_

- [x] 4.2 工作区管理菜单贡献
  - 新增 `workspace` 目标贡献（id 固定、order 位于宿主官方 rename/delete 之后），resolve 返回「Worktree 管理」单动作，沿用既有词典文案与文件夹图标 key；动作执行时以捕获的 `workspaceId`、`path`、`displayTitle` 打开对应工作区管理弹窗
  - 不再由动作手动派发键盘 Escape 关闭宿主菜单；失败/异常留给宿主反馈，不产生未处理拒绝；动作运行不影响其它插件贡献
  - 可观察完成：以 fake 上下文菜单服务调用 resolve 断言动作文案、图标 key 与 run 触发管理回调的路径参数正确；贡献注销后不再可解析
  - _Boundary: GitWorktreeWorkspaceContribution_
  - _Depends: 4.1_
  - _Requirements: 3.1, 3.2, 5.1, 5.2, 5.3, 5.4, 5.5, 6.4_

- [x] 4.3 (P) 会话头分叉两行贡献
  - 新增 `sessionHeader` 目标贡献：resolve 以捕获的 `sessionId` 异步查询 worktree 归属，等待后检查取消信号；命中时按「分叉新会话」在前、「分叉会话」在后返回两行动作（沿用既有词典文案与分叉图标 key），未命中/失败/取消返回空动作列表
  - 两行动作分别调用既有分叉新会话与分叉会话动作逻辑；成功与失败提示改用宿主上下文菜单 `notify`（复用既有文案键），不再依赖 holder 自渲染 Toast；提供异常兜底失败文案；不改分叉动作的业务流程
  - 可观察完成：以 fake 上下文菜单服务与桩会话查询断言命中/未命中/失败/取消输出、动作顺序与 run 调用；成功/失败通知文案符合既有键值与语言
  - _Boundary: GitWorktreeForkContribution_
  - _Depends: 4.1_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 6.4_

- [x] 4.4 组合根接线、旧注入/探针/Toast 清理与清单声明
  - 组合根以 `ctx.get('contextMenus')` 可选读取并判空；新增图标槽 effect、工作区贡献 effect、分叉贡献 effect（各按对应开关先摘除再注册、注销幂等、卸载清理；不把 `contextMenus` 写入客户端 `inject`）；保留徽章、hero 武装、设置卡、服务出口与字典注册不变
  - 删除工作区菜单 legacy 适配器与会话头分叉 DOM 注入、对应 CSS、模块级会话 id 探针与会话头 utilities 槽注册；删除旧注入测试与夹具并更新组合根/管理弹窗测试中旧探针、Toast 与 legacy 断言；管理弹窗 holder 去掉 Toast 状态与渲染只保留常驻 Modal；管理弹窗打开不再依赖宿主菜单 DOM
  - 包清单 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`；不新增依赖版本条目；不改旧宿主降级路径，不保留 DOM 回退
  - 可观察完成：本包类型检查通过；客户端 `apply` 在服务存在时注册三类贡献与图标槽、服务缺失时跳过菜单贡献但其它注册照常；旧注入/探针/Toast 接线与引用无残留
  - _Boundary: PluginWiring, GitWorktreeWorkspaceContribution, GitWorktreeForkContribution, GitWorktreeIconRegister_
  - _Depends: 4.1, 4.2, 4.3_
  - _Requirements: 3.3, 3.4, 3.5, 3.6, 4.5, 4.6, 4.7, 5.4, 5.5, 6.2, 7.3, 8.5_

- [x] 4.5 贡献、开关生命周期与降级测试（替换旧注入测试）
  - 新增工作区管理与分叉贡献测试，覆盖注册 id/target/order、resolve 输出、动作执行与通知、开关切换重挂无重复抛错、卸载清理、取消信号（准备阶段）与注销后不执行（动作阶段）
  - 补齐组合根与管理弹窗测试：服务存在/缺失两路、自建徽章与 hero 武装照常、holder 不再渲染自渲染 Toast、探针槽注册已删除；新增降级用例并带 `// degrade: git-worktree-context-menus` 标记
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-4.5.log`（只回退出码与尾部），回执 `task-back/impl-4.5.md` 记录命令与 RC
  - 可观察完成：本包测试与类型检查 RC=0；`task-back/impl-4.5.log`、`task-back/impl-4.5.md` 存在且 RC 一致；需求 3.1–3.6、4.1–4.7 的逐条断言均有对应测试通过
  - _Boundary: GitWorktreeWorkspaceContribution, GitWorktreeForkContribution, PluginWiring, GitWorktreeIconRegister_
  - _Depends: 4.4_
  - _Requirements: 3.5, 4.1, 4.2, 4.3, 4.4, 6.5, 8.3_

- [ ] 5. Shared 层旧契约清理与跨包收口
- [x] 5.1 删除共享包旧菜单契约与伪槽并收口导出面
  - 删除共享包 `menu-cell` 实现与其测试；槽名常量表删除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 并更新共享包槽名测试；共享包 client 入口删除对应导出与类型；确认两消费包已在 3.3 / 4.4 清理全部引用
  - 共享包 README 导出使用方清单删除旧导出行并按最终状态登记新常量行；不保留旧导出、不保留旧测试夹具
  - 可观察完成：共享包类型检查与测试 RC=0；全仓检索 `menu-cell`、`borrowCellClasses`、`classToken`、`OfficialCellClasses`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 与旧注入 marker 属性为零命中；共享包公开导出面与测试/README 一致
  - _Boundary: SharedSlotNames, SharedContextMenuContract_
  - _Requirements: 6.1, 6.3, 6.5_

- [ ] 6. Integration：跨包收口、验证与实机确认
- [x] 6.1 降级点登记与门禁收口
  - `docs/standards/2-common-能力降级.md` 仅增删/校正本 spec 的 `contextMenus` 登记数据行（指向两包客户端入口与对应带 `// degrade:` 标记的用例），不改条款正文，属登记数据维护而非规则面条款改动；与其它 spec 顺序合并，最后由收口方复核行号并运行 `node scripts/check-repo.mjs degrade`
  - 核对共享包导出使用方清单与两包实际导入一致；运行仓库门禁的降级段、共享段、槽位段与 imports 段，输出落盘 `task-back/impl-6.1.log`，只回退出码与尾部
  - 可观察完成：相关门禁段 RC=0（含 `node scripts/check-repo.mjs degrade`）；降级登记两行均能对应到读取口与带标记用例；收口方已复核登记行号；共享导出使用方清单无漂移
  - _Boundary: DegradeRegistry_
  - _Depends: 3.4, 4.5, 5.1_
  - _Requirements: 2.3, 3.5, 6.1, 6.3, 8.3_

- [x] 6.2 文档口径收口
  - 就地改写三包 `docs/limits/*.md`：删除 DOM 注入、伪槽探针、文案/aria 反查、menu-cell 借用与同址注入/行内错误保持菜单打开等旧条目，改写为上下文菜单注册式接入、失败经宿主提示、holder 仅持 Modal 等迁移后事实；不追加与新口径冲突的补丁段、不放宽其它未变条目
  - 同步三包 README 与根 README 包表描述中的菜单接入说明；不改配置开关语义与文案内容
  - 可观察完成：三份 limits 三节结构完整且无旧注入/伪槽/类名借用描述；三包 README 与根 README 描述与迁移后实现一致；`node scripts/check-repo.mjs docs limits` RC=0
  - _Boundary: DocsAndVersion_
  - _Depends: 4.4, 5.1_
  - _Requirements: 7.4, 8.1_

- [x] 6.3 三包版本 lockstep 收口
  - 三包版本统一由 `0.16.0` 升至 `0.17.0`（阶段 11 统一目标 `0.17.0`）：`dsh-open-in-editor` 与 `dsh-git-worktree` 各更新五处版本点位（`package.json`、`src/version.ts` 版本常量、`tests/version.spec.ts`、包 `README.md` 版本 blockquote、`docs/limits/*.md` 版本 blockquote）；`dsh-plugin-shared` 更新四处版本点位（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`），其 `src/version.ts` 是版本工厂、无版本字面量、不改
  - 不提升其它六包版本；三包联合改动在同一分支同一实现序列内交付，不留下中间断链版本
  - 可观察完成：`node scripts/check-repo.mjs deps` 与三包 `tests/version.spec.ts` RC=0；两插件包各五处点位与共享包四处点位同值 `0.17.0`
  - _Boundary: DocsAndVersion_
  - _Depends: 6.2_
  - _Requirements: 8.2_

- [x] 6.4 全仓构建、包级验证与旧契约残留检索
  - 依次执行三包类型检查与测试，并执行全仓构建；命令全文落盘 `task-back/impl-6.4.log`，只回退出码与尾部；逐条核对本特性涉及的构建产物可加载
  - 全仓检索旧共享导出、旧 DOM 注入 marker/选择器、旧适配器与旧注入目录，断言零命中；确认未修改宿主代码且无旧 DOM 回退路径
  - 可观察完成：三包类型检查、测试与全仓构建 RC=0；残留检索零命中；`task-back/impl-6.4.log` 首行给出 RC 与失败清单、末行为退出码
  - _Boundary: SharedContextMenuContract, OpenEditorWorkspaceContribution, GitWorktreeForkContribution, GitWorktreeWorkspaceContribution, DocsAndVersion_
  - _Depends: 3.4, 4.5, 5.1, 6.1_
  - _Requirements: 6.3, 6.5, 8.3, 8.5_

- [x] 6.5 真实宿主实机确认
  - 本地构建三包并装入隔离 profile 的 DSH web（显式隔离 `DSH_HOME`，不污染默认 profile），启动后记录可访问 URL 与实例信息；完成后关闭实例
  - 按需求 8.4 逐项人工核对：工作区行菜单中编辑器行/默认态/图标/「复制目录」/「Worktree 管理」存在且顺序正确、点击打开/复制/管理弹窗正常；会话头「⋯」菜单在归属 worktree 会话出现两行分叉入口且无归属会话不出现、点击分叉流程与提示正常；开关关开时条目即时显隐；会话头自建「打开方式」按钮外观与行为不变；停用/卸载后菜单无残留、页面无旧注入节点；模拟失败时宿主提示可见且无未捕获错误
  - 记录实机确认证据到 `task-back/impl-6.5.md`（含条目清单、开关/失败核对结果与阻断登记）；若本机缺少可运行宿主或无法启动，不得宣称通过，记录缺件与承接方并按 `MANUAL_VERIFY_REQUIRED` 处理
  - 可观察完成：`task-back/impl-6.5.md` 存在且逐项记录核对结论；确认项全部通过或按缺件如实登记；不虚报实机通过
  - _Boundary: 三包插件与真实宿主实机确认_
  - _Depends: 6.4_
  - _Requirements: 8.4_

- [x] 7. 收尾：特性级校验
- [x] 7.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 7.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 7.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## 验证证据

- 全量套件证据：`task-back/validate-full.log`（首行 `RC=0 失败清单=无`，末行 `0`，842 行；对应命令 `pnpm test`，9 包 5747 例）
- 覆盖矩阵与 Validation Report：`task-back/validate-full.md`（`GO`）
- 完成断言：`task-back/complete-assertion.md`（`GO` / `VERIFIED`，44/44 覆盖，无未满足需求 ID）
- 真实宿主实机确认：`task-back/impl-6.5.md` / `task-back/impl-6.5.log`（3081 实例，需求 8.4 全部通过）
- 全仓构建与残留检索：`task-back/impl-6.4.md` / `task-back/impl-6.4.log`；修复后 `pnpm check:all` 9/9 项通过
