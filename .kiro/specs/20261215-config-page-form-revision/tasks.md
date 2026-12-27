# 实现计划

> 本 spec 涉及 3 屏配置节：SC-1 Figma MCP 配置节、SC-2 Open Design MCP 配置节、SC-3 声音提醒配置节；涉及界面的任务均带 `_UI:` 标注。未点名页面（04 / 06 / 07 / 08 / 09）的配置节通过共享形态的默认分支保持零变化。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 共享包公开导出入口（barrel）由 2.4 唯一收口，2.1–2.3 不各自修改该入口。

- [x] 1. 执行期前置与基线读数
  - worktree 首次开工安装依赖（`pnpm install --frozen-lockfile`），并确认 `spec.json` 中需求、UI 契约、设计、任务均已批准且 `phase` / `approvals` 自洽（`ready_for_implementation` 为真），屏清单为 SC-1 / SC-2 / SC-3
  - 跑一次基线 `pnpm check:all` 与 `node scripts/check-repo.mjs spec`，全文落盘为 `task-back/baseline.log`，只回退出码与尾部（≤40 行）
  - 记录实现起点提交：`git rev-parse HEAD > task-back/baseline.sha`（本地执行材料、不入库），供后续未点名页面零改动核对使用
  - 可观察完成：安装与基线命令 RC=0；`task-back/baseline.log`、`task-back/baseline.sha` 本地存在且 SHA 为 40 位；基线失败清单为空（如有既有失败，逐条记明归属与承接方）
  - _Boundary: 环境与基线_
  - _Requirements: 5.1, 5.2_

- [x] 2. Shared 层形态与保存前钩子
- [x] 2.1 (P) 共享动作行新增 split 操作行形态
  - 保留共享动作行现有默认形态不动，确保既有消费方（07 页刷新行与旧断言）行为、结构与样式入口不变
  - 新增 split 形态：在一个操作行容器中呈现左侧标题行、带状态点的描述行与右侧唯一动作按钮；标题、描述、按钮文案 / 禁用位由调用方给出，状态点档位沿用既有四档映射；组件不内建状态文案、不写盘
  - 不触碰共享包公开导出入口（barrel）与共享包内其它组件文件
  - 可观察完成：共享动作行支持 split 与默认两种形态，默认形态渲染结果与改动前一致；本任务边界内类型检查通过
  - _Boundary: 共享动作行_
  - _Requirements: 2.1, 2.4, 2.5, 5.1_
  - _UI: SC-1, SC-2_

- [x] 2.2 (P) 共享字段行新增滑块形态
  - 共享字段规格增加滑块形态，声明默认值、最小 / 最大值与可选取值后缀；草稿解析按数值边界处理，默认值比较与宿主字段转换保持一致
  - 共享字段行直接渲染原生范围输入与当前读数节点；字段容器、标签与说明仍取宿主字段类，滑块控件与读数使用共享层样式；拖动只交草稿值、不写盘；复位沿用既有按钮与默认值判据
  - 不触碰共享包公开导出入口（barrel）与共享包内其它组件文件
  - 可观察完成：滑块规格可被字段表与宿主转换消费；渲染输出包含范围输入、读数与复位按钮；其他字段形态输出不变
  - _Boundary: 共享字段行与滑块形态_
  - _Requirements: 4.1, 4.3, 4.4, 5.2_
  - _UI: SC-3_

- [x] 2.3 (P) 共享配置页包装增加可选保存前准备入口
  - 注册选项与配置页包装增加可选保存前准备入口：未提供时保存流程与现状完全相同；提供时先等待准备结果，成功则先把返回的字段草稿写入表单模型再触发一次宿主保存，失败则跳过宿主保存
  - 包装层用页内在途标志阻止准备阶段重复触发保存；失败文案不写进共享包，由插件自己的状态呈现；不改变宿主保存键的禁用与失败语义
  - 不触碰共享包公开导出入口（barrel）与共享包内其它组件文件
  - 可观察完成：无入口路径行为不变；成功路径先应用返回草稿再调用一次宿主保存；失败路径宿主保存调用计数为 0
  - _Boundary: 共享配置页包装_
  - _Requirements: 3.3, 3.4, 3.5, 5.2_

- [x] 2.4 共享层公开导出收口与测试补充
  - 唯一负责共享包公开导出入口（barrel）的收口：把本层新增的公开类型（动作行 split、滑块规格、保存前准备入口所需类型）按实际使用点导出，确保 2.1–2.3 不各自修改该入口
  - 更新 / 新增共享层测试：split 与默认动作行（覆盖 2.1）；滑块规格解析、范围输入、读数、复位与禁用（覆盖 2.2）；配置页包装的保存前准备成功、失败跳过与无入口回归（覆盖 2.3）
  - 跑共享包全量测试与类型检查，输出落盘 `task-back/impl-2.4.log`（只回退出码与尾部），回执 `task-back/impl-2.4.md` 记录命令与 RC
  - 可观察完成：共享包测试与类型检查 RC=0；`task-back/impl-2.4.log`、`task-back/impl-2.4.md` 存在且 RC 一致；公开导出入口自洽且签名可用；动作行、滑块、保存前准备三组新旧断言均有对应用例通过
  - _Boundary: 共享公开导出入口, 共享动作行, 共享字段行与滑块形态, 共享配置页包装_
  - _Depends: 2.1, 2.2, 2.3_
  - _Requirements: 2.1, 2.4, 2.5, 3.3, 3.4, 3.5, 4.1, 4.3, 4.4, 5.1, 5.2_
  - _UI: SC-1, SC-2, SC-3_

- [x] 3. 三屏配置卡实现
- [x] 3.1 (P) Figma 配置卡：段序、操作行与描述行取句
  - 配置节按「启用字段 → 连接测试操作行 → 使用前置提示块」渲染；不加段落标题，移除独立状态段与状态徽章；使用前置块内容与启用字段说明保持不变
  - 连接测试只用一条 split 操作行：左标题「连接测试」与描述行（状态点 + 状态句），右侧唯一「测试」按钮；描述句按「测试进行中 > 最近测试结果 > 状态读数档位句（含未测试说明）」只取一条；测试中按钮禁用且文案为「测试中…」；成功 / 失败结果按档位显示在描述行，状态读数刷新不覆盖已有结果
  - 字典键按稿面整理，保留启用说明与使用前置键；测试只调用既有探测，不写配置；保存 / 草稿 / 恢复默认仍走宿主表单
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-3.1.log`（只回退出码与尾部），回执 `task-back/impl-3.1.md` 记录命令与 RC
  - 可观察完成：组件渲染与断言显示新段序、无状态段 / 徽章、操作行结构、四态文案与档位、刷新保持、测试不写盘；本包全量测试与类型检查 RC=0，证据与回执落盘
  - _Boundary: Figma 配置卡与连接视图_
  - _Depends: 2.1_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.2, 5.3_
  - _UI: SC-1_

- [x] 3.2 (P) Open Design 配置卡：精简为两段并移除旧入口
  - 配置节只渲染启用字段（仅此字段有恢复默认）、连接测试 split 操作行与宿主底部保存按钮；不渲染配置原文、粘贴说明、端点读数、同步入口、状态段、状态徽章、结果详情或块标题
  - 配置注册字段表保留内部配置原文供宿主保存解析与写入，但不进入渲染树、不计配置项；启用字段的说明、禁用态与不可用态保持既有行为
  - 此任务只做结构精简与旧入口移除，不改变测试与保存的取值链路；不删除旧结果详情组件、样式与结果句键，留待 4.1 统一迁移 / 清理；测试按钮仍可显示既有测试结果句（由描述行承载）
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-3.2.log`（只回退出码与尾部），回执 `task-back/impl-3.2.md` 记录命令与 RC
  - 可观察完成：渲染与字典断言无旧入口 / 旧徽章 / 原文 / 端点 / 同步；仅启用字段带复位；配置节结构只余两段且无段标题；点击测试后既有结果句仍可见；本包全量测试与类型检查 RC=0，证据与回执落盘
  - _Boundary: Open Design 配置卡结构与旧入口移除_
  - _Depends: 2.1_
  - _Requirements: 2.1, 2.2, 2.6, 3.1, 3.2, 3.6, 5.2_
  - _UI: SC-2_

- [x] 3.3 (P) 声音提醒：音量滑块与移除冗余入口
  - 音量字段改用共享滑块形态（范围 0–100、读数带百分号、保留恢复默认），不再渲染音量说明句与音量区独立试听动作行；拖动只改草稿读数，保存前不写盘
  - 三个事件行保持开关加「试听 / 上传」小动作同排、无说明句，上传 / 试听行为与错误行不变；清理不再渲染的音量说明与独立试听字典键及样式
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-3.3.log`（只回退出码与尾部），回执 `task-back/impl-3.3.md` 记录命令与 RC
  - 可观察完成：配置页断言显示滑块范围与读数、无说明句、无独立试听行、三行动作同排与草稿不落盘；本包全量测试与类型检查 RC=0，证据与回执落盘
  - _Boundary: 声音提醒配置段_
  - _Depends: 2.2_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.2_
  - _UI: SC-3_

- [x] 4. Integration：跨包接线、回归与文档口径
- [x] 4.1 Open Design 测试与保存前读取集成（显式跨边界集成票）
  - 测试动作先调用一次最新安装信息读取；读取成功则以最新配置格式化体调用既有测试路由且不写配置；读取失败或安装信息不可识别时直接显示失败原因与下一步，不发测试、不写配置
  - 注册期创建保存读取失败状态容器与读取动作；保存前准备入口每次保存读取一次最新安装信息：成功清除失败并返回最新配置原文草稿交宿主保存，失败置失败状态、跳过宿主保存；卡片订阅该状态，在描述行按优先级显示保存读取失败句直到下一次测试 / 保存尝试或重新进入
  - 清理卡片模型中不再使用的同步 / 自动填充状态与徽章字段键，保留状态读数与测试结果数据并补上读取失败状态；对齐请求通道的注释与错误键（不新增路由）；删除 3.2 已不再渲染的旧结果详情组件 / 样式与旧结果句键（结果句统一由连接视图产出）；描述行取句集中在纯函数：测试进行中 > 保存读取失败 > 测试读取失败 / 测试错误 / 测试结果 > 状态读数档位句
  - 测试中按钮文案「测试中…」并禁用，其余为动作词；状态刷新不覆盖测试结果或读取失败
  - 跑本包全量测试与类型检查，输出落盘 `task-back/impl-4.1.log`（只回退出码与尾部），回执 `task-back/impl-4.1.md` 记录命令与 RC
  - 可观察完成：测试成功路径发一次最新读取、一次测试，测试请求体为最新配置且写入调用 0 次；测试读取失败不发测试且不写；保存成功写入一次最新配置原文、保存读取失败写入 0 次且描述行显示失败句；本包全量测试与类型检查 RC=0，证据与回执落盘
  - _Boundary: Open Design 连接测试与保存读取集成（跨配置卡、卡片模型、注册点、共享保存前准备入口，含旧结果详情与结果句键清理）_
  - _Depends: 2.3, 3.2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.3, 3.4, 3.5, 5.2_
  - _UI: SC-2_

- [x] 4.2 三屏集成回归与未点名页面核对
  - 三包（figma / Open Design / 声音提醒）与本包共享层的包级测试 / 类型检查证据直接复用 2.4、3.1、3.2、3.3、4.1 已落盘的 `task-back/impl-2.4.log`、`task-back/impl-3.1.log`、`task-back/impl-3.2.log`、`task-back/impl-3.3.log`、`task-back/impl-4.1.log`（回执 `.md` 同号），不重复跑；只为未点名但复用共享动作行的 `dsh-cost-panel` 跑一次全量测试与类型检查，确认默认形态未受影响，输出落盘 `task-back/impl-4.2.log`，只回退出码与尾部
  - 对未点名五屏对应的五包（`dsh-cost-panel`、`dsh-ui-plus`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-git-worktree`）核对源码与测试相对实现起点零改动：执行 `git diff --name-only "$(cat task-back/baseline.sha)" -- packages/dsh-cost-panel packages/dsh-ui-plus packages/dsh-open-in-editor packages/dsh-prompt-hub packages/dsh-git-worktree` 输出为空，并执行 `git status --porcelain -- packages/dsh-cost-panel packages/dsh-ui-plus packages/dsh-open-in-editor packages/dsh-prompt-hub packages/dsh-git-worktree` 输出为空（补查未跟踪新文件）；这五包的运行回归由 5.1 的 `pnpm check:all` 全量门禁承接
  - 对照 `ui-design.md` 的 SC-1 / SC-2 / SC-3 逐屏核对用途、主行动、状态覆盖、不覆盖项与核对要点，确认实现与测试逐条对上；保存 / 草稿 / 恢复默认语义三屏无回退
  - 可观察完成：五个复用证据路径（`task-back/impl-2.4.log` 等）存在且 RC=0；`task-back/impl-4.2.log` 落盘且 cost-panel 测试 / 类型检查 RC=0；未点名五包两条核对命令输出均为空并有记录；三屏 UI 核对表逐项有结论（证据落盘到 `task-back/impl-4.2.md`）
  - _Boundary: 三屏集成核对, 共享层回归_
  - _Depends: 2.4, 3.1, 3.2, 3.3, 4.1_
  - _Requirements: 5.1, 5.2, 5.3_
  - _UI: SC-1, SC-2, SC-3_

- [x] 4.3 (P) 三包 README 与四份 limits（含共享包）现状说明同步
  - 就地改写 figma / open-design / 声音提醒三包 README 与四份 limits 文档（figma / open-design / 声音提醒 / 共享包）中描述配置页形态、测试 / 保存流程与共享件契约的旧段落，使其与本次实现一致；不追加补丁段、不保留新旧两套口径，不改版本号、规则文档与其它包文档
  - 可观察完成：四份 limits（含共享包）与三包 README 的配置页现状描述与三屏实现一致（旧三段 / 状态徽章 / 配置原文 / 同步 / 独立试听行的现状描述已就地改写）；`node scripts/check-repo.mjs docs limits` RC=0
  - _Boundary: 三包 README 与四份 limits 文档_
  - _Depends: 2.4, 3.1, 3.2, 3.3, 4.1_
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 4.4 构建全部插件包并跑启动冒烟（运行时冒烟前置）
  - 在实现完成后的同一代码树上执行全仓构建与启动冒烟：`pnpm -r build` 后运行 `pnpm smoke`，命令原始输出落盘 `task-back/impl-4.4.log`（本地原始输出、不入库），只回退出码与尾部
  - 断言每个插件条目均已激活、启动输出打印可访问的 URL、日志无 `did not activate` / `failed to import` 降级；断言结果与 RC 写入回执 `task-back/impl-4.4.md`；若 PATH 无 dsh CLI 或无法 boot，记录阻断并保留原始输出，不得宣称冒烟通过，5.2 按缺件如实报 `MANUAL_VERIFY_REQUIRED`
  - 可观察完成：`pnpm -r build` 与 `pnpm smoke` RC=0；`task-back/impl-4.4.log` 存在且首行给出 RC 与失败清单、末行为退出码，`task-back/impl-4.4.md` 记录断言结果；无未激活 / 导入失败条目（或按阻断如实登记）
  - _Boundary: 全仓构建与启动冒烟证据_
  - _Depends: 2.4, 3.1, 3.2, 3.3, 4.1_
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 5. 收尾：特性级校验
- [x] 5.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - UI 门三处对齐核对：把 `ui-design.md` 的 SC-1 / SC-2 / SC-3 逐屏与本文 `_UI:` 标注、已改动的实现文件做三列对照，输出对照表；发现未覆盖项或差异时逐条登记到 `docs/todo/<YYYY-MM-DD>-<主题>.md`（写明差异与承接方），且 5.1 结论只能为 `MANUAL_VERIFY_REQUIRED`
  - 部署后逐屏观感对照：用 `pnpm install:local --profile web`（显式设置隔离 `DSH_HOME`，如 `~/.dsh-plugins-workspace`）把三包装载到本机 web profile，启动该 profile 的 DSH web 服务并记录可访问 URL，用浏览器按 SC-1 / SC-2 / SC-3 逐屏人工看图对照 Open Design 稿面 01 / 02 / 03 的对应屏，记录每屏观感对照结论，完成后关闭实例；若本机无 dsh CLI、无法安装或无法访问页面，记录阻断 / 缺件与承接方，5.1 / 5.2 结论不得为 `GO`，按 `MANUAL_VERIFY_REQUIRED` 处理
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID；三屏观感对照逐屏有记录或按缺件登记；存在未覆盖项或三处对齐差异时结论为 `MANUAL_VERIFY_REQUIRED` 且 `docs/todo/` 有对应登记行
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3_
  - _UI: SC-1, SC-2, SC-3_

- [x] 5.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判；运行时冒烟取 4.4 的 `task-back/impl-4.4.md`（断言结论）与 `task-back/impl-4.4.log`（原始输出）同一份证据（若 4.4 登记阻断，则按缺件写明，不得以测试通过代替）
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 5.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 5.1、5.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 把证据路径写回 `tasks.md` 末尾，并把 `tasks.md` 勾选、`task-back/*.md` 证据与本 spec 的 spec 产物随实现收尾提交；只提交 `.md` 证据与回执，`task-back/*.log` 与 `task-back/baseline.sha` 为本地执行材料，保持不入库、不得 `git add -f`
  - 可观察完成：证据路径写回 `tasks.md` 末尾且能按该路径复跑得到相同退出码；收尾提交文件面只含 `.kiro/specs/20261215-config-page-form-revision/**` 下的 `.md` / `spec.json`（不含 `.log` 与 `baseline.sha`）

## Implementation Notes

- 任务 3.1 / 3.2 分别移除 figma / open-design 对 `TAG_TONE_OF_TIER` 的导入后，`check:repo` 的 `R-2-CM-SHARE-4` 报共享包 README 使用方清单漂移；已同批同步 `packages/dsh-plugin-shared/README.md` 该行（消费包仅余 `dsh-cost-panel` 等 6 处）。

## Evidence

- 全量校验：`task-back/validate-full.md`、`task-back/validate-full.log`（`pnpm check:all`；首行 `RC=0 ｜ FAILURES=无`，末行 `0`，1134 行；9/9 项通过，9 包 284 files / 5559 tests；日志为本地执行材料，不入库）
- 完成断言：`task-back/complete-assertion.md`（`GO`，`FEATURE_GO` 已断言）
- 运行时冒烟：`task-back/validate-upload-state-smoke.md`、`task-back/validate-upload-state-smoke.log`（`pnpm -r build` / `pnpm smoke` RC=0；8 插件条目激活、零降级、URL 可达；日志为本地执行材料，不入库）
- 上传中态补丁：`task-back/impl-upload-state.md`、`task-back/review-upload-state.md`（方案 A；SC-3 上传中态实机截图 `task-back/verify-shots/sc3-uploading-dark.png`，本地材料不入库）
- 任务回执：`task-back/impl-1.md`、`task-back/impl-2.1.md`、`task-back/impl-2.2.md`、`task-back/impl-2.3.md`、`task-back/impl-2.4.md`、`task-back/impl-3.1.md`、`task-back/impl-3.2.md`、`task-back/impl-3.3.md`、`task-back/impl-4.1.md`、`task-back/impl-4.2.md`、`task-back/impl-4.3.md`、`task-back/impl-4.4.md`、`task-back/impl-5.1.md`、`task-back/impl-5.2.md`、`task-back/impl-5.3.md`
- 任务评审：`task-back/review-2.1.md`、`task-back/review-2.2.md`、`task-back/review-2.3.md`、`task-back/review-2.4.md`、`task-back/review-3.1.md`、`task-back/review-3.2.md`、`task-back/review-3.3.md`、`task-back/review-4.1.md`、`task-back/review-4.2.md`、`task-back/review-4.3.md`、`task-back/review-4.4.md`、`task-back/review-5.1.md`、`task-back/review-5.2.md`、`task-back/review-5.3.md`（任务 1 为基线前置，未单独设 `review-1.md`）
- 差异登记：`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`（状态 `已完成`）
- 复核记录：`task-back/evidence-recheck.md`
