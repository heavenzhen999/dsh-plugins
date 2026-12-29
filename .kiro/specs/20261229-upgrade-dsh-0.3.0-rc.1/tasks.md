# 实现计划

> 本 spec 不触及用户可见界面结构（`ui_design.required = false`），任务不带 `_UI:` 标注。
> 本次不发版：不改版本号、不写 CHANGELOG、不推送。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 仓内任务回执与证据落盘约定：每任务完成后在 `task-back/` 落盘 `impl-<任务号>.md` 与命令原始输出 `impl-<任务号>.log`，回执只记录结论与路径。

- [x] 1. 基础：执行环境与冒烟前置
- [x] 1.1 安装并切换 Node 24.22.3，完成基线依赖安装
  - 在本机安装并切换到 Node 24.22.3，确认命令输出的版本为 `v24.22.3`
  - 在 worktree 内按现有锁文件完成基线依赖安装，确认重装/解析退出码为 0，并记录基线状态供后续对比
  - 可观察完成：`node -v` 输出 `v24.22.3`；基线依赖安装成功且工作区除本 spec 产物外无新增改动
  - _Boundary: VerificationHarness_
  - _Requirements: 1.2_

- [x] 1.2 修正冒烟脚本的仓库根定位与宿主基线提示
  - 调整冒烟脚本的仓库根计算，使脚本位于仓库下级目录时也能定位到仓库根，而不是落到上一级目录
  - 将脚本中提示宿主最低版本要求的常量更新为新基线区间 `>=0.3.0-rc.1 <0.4.0`，避免残留旧宿主下限提示
  - 在仓库根与脚本所在目录分别执行解析检查，确认都能枚举到仓库根下的 9 个包目录
  - 可观察完成：两种调用目录下解析结果都指向正确仓库根与 `packages/` 下 9 个包；脚本无旧宿主下限提示（完整冒烟验证留给任务 6.2）
  - _Boundary: VerificationHarness_
  - _Requirements: 5.4_

- [x] 2. 基础：兼容基线清单与锁文件
- [x] 2.1 统一 9 个包的引擎、依赖与注入清单
  - 将 8 个插件包顶层 DSH 引擎声明统一为 `>=0.3.0-rc.1 <0.4.0`，且不保留嵌套旧声明；将 9 个包（含共享包）的 Node 引擎声明统一为 `^24.22.3 || >=26.13.1`，仓库 Node 版本文件设为 `24.22.3`
  - 将宿主包开发依赖固定为 `0.3.0-rc.1`，宿主包 peer 声明更新为 `>=0.3.0-rc.1 <0.4.0`；React 与 React DOM 的 peer/开发依赖更新为 `^19.3.1`，对应类型包为 `~19.3`；cordis 为 `~4.2.0`，schemastery 为 `~3.20.0`
  - 清除 9 个包对已删除客户端包（旧客户端运行时与旧设置插件）的依赖、peer 与客户端注入条目；按设计补齐新增的类型/测试开发依赖：渲染器增强包补到 cost-panel、figma-mcp、open-design-mcp、open-in-editor、ui-plus；会话控制类型包补到 session-notification、open-in-editor；语言与配置表单类型包补到 ui-plus；测试用错误类型包补到 cost-panel、figma-mcp、git-worktree、open-in-editor
  - 核对各包客户端注入列表只含新宿主实际存在的客户端平台包，且与客户端值导入保持一致；保持所有包版本号不变
  - 可观察完成：清单静态检查显示 9 包引擎与依赖区间一致、无已删包条目、无嵌套旧引擎字段、所需新增开发依赖齐全且版本号未变
  - _Boundary: CompatBaseline_
  - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.5_

- [x] 2.2 更新工作区覆盖并生成新锁文件
  - 将 schemastery 覆盖更新为 `~3.20.0`，清理旧的发布年龄豁免并按实际安装拦截结果补入本次新 rc 包所需条目
  - 重新安装生成锁文件，核对解析结果为：宿主包 `0.3.0-rc.1`、cordis `4.2.0`、schemastery `3.20.0`、React/React DOM `19.3.1`，且无 `0.2.2-rc.5` 或更早宿主包残留
  - 可观察完成：安装返回 0，锁文件与解析检查输出上述版本且无旧基线残留，未引入双版本测试矩阵或 0.2.2 兼容路径
  - _Boundary: CompatBaseline_
  - _Requirements: 1.4, 7.4_

- [x] 3. 基础：共享客户端构建与 React 19 类型准备
- [x] 3.1 对齐客户端构建的平台模块外置表
  - 将共享构建配置的平台模块表对齐 0.3.0-rc.1 宿主的共享模块清单，并移除旧客户端运行时的豁免
  - 保持平台模块外置与“非平台包值导入被拒绝”的纯度门；客户端对基础 UI 包的运行时值导入仍使用包根名
  - 可观察完成：构建配置检查显示平台表与宿主一致、无旧运行时字符串，纯度门仍存在；后续构建产物不内联 React 等平台模块
  - _Boundary: ClientRuntimeSurface_
  - _Requirements: 3.2, 5.3_

- [x] 3.2 迁移共享包 React 19 JSX 类型并清理旧 API
  - 对共享包中使用全局 `JSX.Element` 的文件补齐显式 React JSX 类型导入，保持原写法不变
  - 扫描共享包源码与测试，清理 React 19 已移除 API 与类型（`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、函数组件 `defaultProps`、全局 `JSX.Element`）
  - 可观察完成：共享包类型检查与测试通过；源码/测试扫描无上述旧 API/类型，`JSX.Element` 均由显式导入提供
  - _Boundary: ClientRuntimeSurface_
  - _Requirements: 2.1, 2.3_

- [x] 4. 核心：客户端包逐一迁移（并行）
- [x] 4.1 (P) 迁移 cost-panel 客户端类型与槽位模块
  - 仅改本包文件：把客户端上下文类型入口迁移到宿主 `Context` 与本包所需服务增强，替换会话/配置/槽位类型来源；将本包全局 `JSX.Element` 文件改为显式 React JSX 类型导入
  - 删除本包旧 `settings.plugin.item` 槽位座位镜像文件与相关注释；保留 `sidebar.footer.action` 本地增强并改投新槽位类型模块（owner 仍为 `{ wide: boolean }`）；确认配置页仍注册在宿主按包配置槽且槽位名与文案不变
  - 可观察完成：本包类型检查退出码 0；本包测试失败用例恰为 5.1 承接的两个已知 React 19 失败用例，其余用例全部通过；本包扫描无 `settings.plugin.item` 座位、已删客户端包与 React 19 移除 API，且 `sidebar.footer.action` 增强仍保留
  - _Boundary: ClientRuntimeSurface (dsh-cost-panel)_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 3.4, 4.5_

- [x] 4.2 (P) 迁移 figma-mcp 客户端类型与槽位模块
  - 仅改本包文件：迁移客户端上下文类型入口与服务增强、槽位/语言命名空间模块名到新槽位类型模块，补齐本包 JSX 类型导入
  - 同步本包测试中的类型引用与旧槽位模块导入，保持设置卡注册与既有文案不变
  - 可观察完成：本包类型检查与测试退出码 0；扫描无已删客户端包、旧槽位模块名与 React 19 移除 API
  - _Boundary: ClientRuntimeSurface (dsh-figma-mcp)_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 4.5_

- [x] 4.3 (P) 迁移 git-worktree 客户端类型与槽位模块
  - 仅改本包文件：为本包 JSX 文件补齐显式类型导入；迁移本包槽位类型模块引用并删除旧 `settings.plugin.item` 槽位座位镜像与相关注释
  - 保持既有会话/工作区服务结构面与槽位注册行为不变，更新受影响测试断言
  - 可观察完成：本包类型检查与测试退出码 0；本包扫描无旧槽位座位、旧槽位模块名与 React 19 移除 API
  - _Boundary: ClientRuntimeSurface (dsh-git-worktree)_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 3.4, 4.5_

- [x] 4.4 (P) 迁移 open-design-mcp 客户端类型并接入宿主探测服务
  - 仅改本包文件：迁移客户端上下文类型入口与服务增强，补齐本包 JSX 类型导入（本包无槽位座位镜像，不做槽位迁移）
  - 连接测试的默认探测改为通过宿主上下文惰性读取 MCP 客户端宿主服务并调用其探测能力；为新配置必填字段补齐上游默认值（`toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`）；保留既有测试注入替换接缝、超时/清理宽限、单条日志、不注册工具、不影响已注册连接、日志不含环境变量取值等不变量
  - 为默认探测路径新增单元测试：服务缺席时返回结构化失败且插件仍可加载；服务可用时传入预期配置并返回既有结果分级
  - 可观察完成：本包类型检查与测试退出码 0；新增两条默认探测测试通过；扫描无已删客户端包、React 19 移除 API 与旧探测导出依赖
  - _Boundary: ClientRuntimeSurface (dsh-open-design-mcp), ProbeAdapter_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 4.1, 4.2, 4.5_

- [x] 4.5 (P) 迁移 open-in-editor 客户端类型并适配配置读取
  - 仅改本包文件：迁移客户端上下文类型入口、槽位/语言命名空间模块名与 JSX 类型导入；删除本包旧 `settings.plugin.item` 槽位座位镜像
  - 配置读取改用现行配置快照类型与其服务入口，会话列表改从上下文惰性读取并显式标注回调类型；移除旧类型名与不兼容强转；配置或会话服务缺席时保持按默认值成页、服务先提供、设置卡在早退前注册的失败开放行为；保持开关与菜单语义不变
  - 可观察完成：本包类型检查与测试退出码 0；配置读取、开关判定、可选服务缺席失败开放与菜单相关测试通过
  - _Boundary: ClientRuntimeSurface (dsh-open-in-editor), EditorConfigReader_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 3.4, 4.3, 4.4, 4.5_

- [x] 4.6 (P) 迁移 prompt-hub 客户端 JSX 类型与类型引用
  - 仅改本包文件：为本包 JSX 文件补齐显式 React JSX 类型导入，更新本包受影响的类型引用
  - 扫描本包源码与测试，清理已删客户端包引用与 React 19 移除 API（客户端注入清单清理已在任务 2.1 完成，本任务核对生效）
  - 可观察完成：本包类型检查与测试退出码 0；本包扫描无已删客户端包与 React 19 移除 API
  - _Boundary: ClientRuntimeSurface (dsh-prompt-hub)_
  - _Requirements: 2.1, 2.3, 3.2_

- [x] 4.7 (P) 迁移 session-notification 客户端类型与会话类型
  - 仅改本包文件：迁移客户端上下文类型入口与服务增强；会话摘要与会话列表类型改从宿主会话控制包导入；槽位/语言命名空间模块名迁移到新槽位模块；补齐 JSX 类型导入；删除本包旧 `settings.plugin.item` 槽位座位镜像
  - 移除本包测试中对已删除槽位常量的依赖与相关旧座位断言，保持通知触发、声音与设置页行为不变
  - 可观察完成：本包类型检查与测试退出码 0；本包扫描无已删客户端包、旧槽位常量/座位与 React 19 移除 API
  - _Boundary: ClientRuntimeSurface (dsh-session-notification)_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 3.4, 3.5, 4.5_

- [x] 4.8 (P) 迁移 ui-plus 客户端类型与服务读取
  - 仅改本包文件：迁移客户端上下文类型入口、槽位/语言命名空间模块名与 JSX 类型导入；语言与配置表单读取改走宿主上下文增强类型，移除旧本地强转面
  - 保持配置快照缺席时按默认值成页的失败开放行为，以及样式开关与设置卡注册语义不变
  - 可观察完成：本包类型检查与测试退出码 0；配置服务缺席与正常读取测试通过；脚本扫描无已删客户端包与旧槽位模块名
  - _Boundary: ClientRuntimeSurface (dsh-ui-plus)_
  - _Requirements: 2.1, 2.3, 3.2, 3.3, 4.5_

- [x] 5. 集成：用例修复、共享清理与文档
- [x] 5.1 修复 cost-panel 的两个 React 19 失败用例
  - 仅改本包测试：额度路由面板刷新重读计数用例在挂载前先把 store 预热到就绪状态，使首次加载、轮询与手动刷新分别为 3 次调用
  - 设置卡保存成功态定时回落用例用 `act` 包裹假定时器推进，保证 1960 ms 仍在、2020 ms 后清除；不改组件实现与断言语义
  - 可观察完成：本包类型检查与测试退出码 0，两个用例转绿且调用次数与 2 秒边界断言保持
  - _Boundary: VerificationHarness_
  - _Depends: 4.1_
  - _Requirements: 5.2_

- [x] 5.2 清理共享包旧槽位常量与类型导出
  - 删除共享包中 `settings.plugin.item` 的槽名常量、所属类型与镜像导出，移除对应独立座位定义文件
  - 更新共享包槽名台账测试与客户端入口导出断言，使槽名集合只保留其余官方槽位
  - 核对全仓源码、测试与清单无 `SETTINGS_PLUGIN_ITEM_SLOT`、对应类型名、`settings.plugin.item` 及旧座位镜像残留
  - 可观察完成：共享包类型检查与测试退出码 0；全仓扫描上述旧槽位标识与文件的结果为空
  - _Boundary: ClientRuntimeSurface_
  - _Depends: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_
  - _Requirements: 3.4, 4.5_

- [x] 5.3 同步 README、limits 与内部契约文档
  - 更新根 README 与 9 个包 README（中英）：Node 要求为 `24.22.3` / `^24.22.3 || >=26.13.1`，DSH CLI 兼容区间为 `>=0.3.0-rc.1 <0.4.0`，移除所有旧区间与旧 Node 要求
  - 更新与本次升级相关的 limits 条目：宿主版本区间、已删除客户端包、连接测试改走宿主探测服务、配置快照现行类型、共享槽名表移除旧槽位、cost-panel 旧样式来源改为历史/自持说明、ui-plus 旧客户端运行时描述收口
  - 同步受影响的内部契约文档中的探测、共享槽位与配置页现行描述；只改描述现行事实的段落，不改历史版本记录与 CHANGELOG；若 6.x 真机验证结论与文档事实冲突，只增量修正对应段落并重跑文档检查
  - 可观察完成：文档扫描无旧基线区间、无把已删客户端包或 `settings.plugin.item` 描述为现行能力的条目；相应文档静态检查通过
  - _Boundary: DocsSync_
  - _Depends: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2_
  - _Requirements: 4.5, 6.1, 6.2, 6.3_

- [x] 6. 验证：构建、真实宿主、界面检查与交付边界
- [x] 6.1 完成全仓构建并确认平台模块外置
  - 在冒烟前运行全仓构建，确认 9 个包全部构建成功，8 个插件包产物齐全（含客户端半区的包同时具备客户端产物）
  - 检查客户端产物保持宿主平台模块外置、不内联 React 等平台模块；将构建结果、产物清单与检查结论落盘为 `task-back/verify-build.md`
  - 可观察完成：全仓构建退出码 0；`task-back/verify-build.md` 存在并记录 9 包成功、产物齐全与平台模块外置检查通过
  - _Boundary: ClientRuntimeSurface, VerificationHarness_
  - _Requirements: 5.3_

- [x] 6.2 运行真实 0.3.0-rc.1 宿主启动冒烟
  - 准备真实 0.3.0-rc.1 宿主 CLI：若 PATH 上没有 `dsh`，在临时目录安装对应版本并提供可执行路径，解析 `dsh --version` 输出版本串并确认其等于 `0.3.0-rc.1`（允许前导 `v` 等语义化版本包装）后才继续；将 CLI 解析路径与版本记入证据
  - 在临时 `DSH_HOME` 中使用该 CLI 与修正后的冒烟脚本启动 profile，确认 8 个插件条目全部激活、零未激活、HTTP 服务可达，并确认宿主兼容性校验接受各插件
  - 将启动、检查项与结果落盘为 `task-back/verify-smoke.md`；若环境不可用或版本不符，记录阻断原因并停止，不伪造通过
  - 可观察完成：`task-back/verify-smoke.md` 存在并记录 CLI 路径与 `0.3.0-rc.1` 版本、8 个条目激活、零未激活、HTTP 可达与失败清单（如有）
  - _Boundary: VerificationHarness_
  - _Depends: 6.1_
  - _Requirements: 1.5, 5.4_

- [x] 6.3 在真实宿主 Web GUI 中逐面验证
  - 在临时 profile 的真实 Web GUI 中核对配置页、侧栏面板、会话/工作区菜单、上下文菜单、输入区浮层与通知功能可操作，浏览器控制台无 React 19 错误或警告
  - 在真实 profile 中验证 open-design-mcp「测试连接」：记录宿主是否提供 MCP 客户端宿主服务；服务缺席时确认插件仍加载且返回结构化失败并注明需启用对应服务；同时验证 open-in-editor 配置读取与菜单入口符合需求 4
  - 将逐面检查清单、连接测试与配置读取结果落盘为 `task-back/verify-gui.md`；无法验证的项标记 `MANUAL_VERIFY_REQUIRED`，不得伪造通过
  - 可观察完成：`task-back/verify-gui.md` 存在并记录各界面面、控制台结果、连接测试与 open-in-editor 验证结论
  - _Boundary: VerificationHarness, ProbeAdapter, EditorConfigReader_
  - _Depends: 6.2_
  - _Requirements: 2.2, 4.1, 4.2, 4.3, 4.4, 5.5, 5.6_

- [x] 6.4 核对交付边界与解耦
  - 核对变更文件不含包版本号变化、changeset、发布或推送相关改动
  - 核对规则面文件（标准、仓库 lint 配置、项目结构、门禁规范、规范维护与仓库代理说明）未被修改；除本 spec 外既有 spec 产物保持原样
  - 核对不存在面向旧宿主 `0.2.2-rc.5` 的兼容分支或双版本测试矩阵
  - 将逐项核对结果与文件面清单落盘为 `task-back/verify-boundary.md`
  - 可观察完成：`task-back/verify-boundary.md` 存在并列出检查文件面、版本号与兼容分支结果，全部无违规
  - _Boundary: CompatBaseline_
  - _Depends: 6.3_
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 7. 收尾：特性级校验
- [x] 7.1 全量套件与覆盖矩阵
  - 跑一次全量门禁与全量验证（`pnpm check:all`，含全仓类型检查、构建与全部单元测试），输出落盘为验证证据 `task-back/verify-full.md`：首行给出 `RC` 与失败清单，末行为退出码
  - 同一次运行内据上述证据产出 `task-back/validate-full.md`：逐条给出需求 ID 的实现位与测试位，列出未满足项；核对跨任务一致性（同一契约在实现、测试、文档三处无矛盾）与设计端到端对齐（design.md 的组件与契约在代码中均有落点）
  - 可观察完成：`task-back/verify-full.md` 与 `task-back/validate-full.md` 均存在且来自同一次运行；后者结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一并点名全部未满足需求 ID
  - _Boundary: VerificationHarness_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4_

- [x] 7.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 7.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 7.1、7.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- `pnpm-workspace.yaml` 的 overrides 必须同批精确钉 `@deepseek-ai/cordis: 4.2.0`、`@deepseek-ai/cordis-plugin-loader: 1.2.0`、`@deepseek-ai/schemastery: 3.20.0`：宿主 0.3.0-rc.1 的 peer 下界为 `~4.2.0`/`~1.2.0`/`~3.20.0`，只钉后两者会放任 loader 1.2.1 把下界抬到 `4.2.1`/`3.20.1`；`minimumReleaseAgeExclude` 本轮无拦截，整键移除。
- R-HOST-OPTIONAL-SERVICE：经 `ctx.get` 惰性读取并 fail-open 的服务不得写进 `export const inject`。open-in-editor 因此从 `inject` 移除 `configForms`/`sessions`，其设置卡注册传显式结构对象 `{ slots, configForms, locale }`（属性读会要求服务在 inject），测试按真实 Cordis 语义改为 fail-open 断言。ui-plus 曾同样移除 `locale`/`configForms`，但真机验证（6.3）证明 `apply` 会早于服务就绪执行、配置卡落入不可用回退分支，故最终恢复 `inject = ['slots', 'locale', 'configForms']` 并按属性读取（属性读不触发该规则），保留命名空间快照缺席时的默认值回退。
- 两个 React 19 失败用例按设计在测试面修复：R10 在挂 store 与 render 前 `await store.reload()` 预热到 `ready`；W8 用 `act` 包裹假定时器推进。
- 共享镜像文件删除后，`scripts/check/r-pkg/r-pkg-mirror-register.mjs` 头部的 `slot-contract.ts` 登记条目须按规则自身移除条件删除（仅删登记四字段，判据未动）；`R-CLIENT-SLOT-CONTRACT-FILE` 判据去留待规则面另立规格。
- 通知完成事件（0.3.0-rc.1 形态）：宿主把 `sessionStatus` 暴露为独立 Cordis 子服务 `uiSession.sessionStatus`；`dsh-session-notification` 的 `inject` 补该服务名后，真实会话完成才触发引擎发声（第 5 轮真机发现未发声、修复后第 6 轮实测通过；测试补真实 `Service` tracker 形态装配回归）。

## Verification Evidence

- 全量门禁与需求覆盖矩阵（7.1，同一次最终运行）：`task-back/verify-full.md`、`task-back/validate-full.md`（原始日志 `task-back/verify-full.log`）→ 结论 `GO`
- 最终 HEAD 运行时冒烟重跑（7.2）：`task-back/verify-smoke-final.md`（原始日志 `task-back/verify-smoke-final.log`）
- 完成断言（7.2）：`task-back/verify-completion.md` → 结论 `GO`
- 证据落盘与复核（7.3）：`task-back/verify-recheck.md`
- 前置证据：`task-back/verify-build.md`（6.1）、`task-back/verify-smoke.md`（6.2 首轮）、`task-back/verify-gui.md`（6.3 第 4 轮）、`task-back/verify-gui-r5.md`（6.3 第 5 轮：通知缺陷 RC=1）、`task-back/verify-gui-r6.md`（6.3 第 6 轮：修复后 RC=0）、`task-back/verify-boundary.md`（6.4，含 §6 用户批准的规则面例外）
- 复跑：`pnpm check:all`（预期 RC=0，15/15）；`PATH=/tmp/dsh-cli-rc1/node_modules/.bin:$PATH pnpm smoke`（Node 24.22.3、CLI 0.3.0-rc.1，预期 RC=0）
