# 实现计划

本 feature 把 `dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-git-worktree` 三包的配置页从共享包的聚合入口迁到宿主整包配置槽，统一为「草稿 + 单个保存 + 逐项恢复默认 + 无覆盖徽章」，并为 `dsh-figma-mcp` 补出「参数 → 验证 → 状态」三段与状态四档。不触碰 `packages/dsh-plugin-shared/**`（例外仅两处、都归 7.1：该包 `README.md` 的使用方登记行，以及被 `R-2-CM-SHARE-1` 强制的 `booleanOnlyFieldRowLabels` 抽取——导出、client 入口转出与 2 例 spec）、`docs/standards/**`、`历史计划归档` 与宿主实现；聚合 Tab 与席位模块留末批。

**编排**：字段表 / 配置卡 / 注册点 / 测试 / 随包交付各成一波，波内三包互不共享文件（各自的 `settings/` 目录、`tests/` 目录与包文档），故波内全部标 `(P)`；跨波为顺序依赖，用 `_Depends:` 点出。

**路径归属切分**（同一判据不落在两张票上）：`src/**` 归注册点票（4.x），`tests/**` 归测试改写票（5.x），包 `README.md` 与 `docs/limits/<短名>.md` 归随包交付票（6.x），全仓汇总归 7.1。旧子槽名的判定读数一律用 `grep -rn 'heaven\.plugins\.settings\.item'`（**含注释**）；门禁 `R-1-CL-SLOT-1` 剥离注释后才判、且跳过 `*/slot-contract.ts`、不扫文档，只作辅证，不能替代逐路径检索。

**验收命令形态**：一律 `<cmd> > task-back/logs/<票号>.log 2>&1; echo RC=$?; tail -n 30 <log>`；输出超过 40 行只报 `RC` 与失败条数。`task-back/` 由任务 1 建。全量套件（`pnpm check:all`）在本 feature 生命周期内只跑一次，落点在 8.1；7.1 只跑构建、启动冒烟与仓库门禁。V1/V2/V3 与逐任务复核读同一份落盘证据。

**中间态**：波与波之间包级 `test` / `typecheck` 可能红（旧断言由同包的测试票改写、聚合面断言留末批）。提交按 `docs/规范维护.md` 第 6.4 节处理（`--no-verify` 并在提交说明写明原因与承接票），不为让门禁变绿而越界改后续票的文件。

**UI 门**：本 spec 在册三屏 `SC-01` / `SC-06` / `SC-09`；界面票带 `_UI:` 标注。需求 12 无屏可覆盖（版本与文档点位）。

- [x] 1. 基础：开工前置与改写前读数
  - 首次在本工作树开工先跑 `pnpm install --frozen-lockfile`（worktree 内默认无 `node_modules`），建 `.kiro/specs/20261203-config-migration-mid/task-back/`（含 `logs/`）作为本 feature 的证据落点
  - 核对共享注册器与卡面契约与 design 一致：`registerBundleConfigPage` 的入参（包名 / 命名空间 / 字段表 / 卡）、`ConfigCardProps` 的 `{ state, actions, t }`、`ConfigFieldSpec` 的 `kind` 取值域、`SettingsFieldRow` 的 props 与 `isDraftAtDefault`；签名有变即停并报 BLOCKER，不现场改共享包
  - 取 M1 先例的同形写法：`dsh-cost-panel` 的注册点、字段表、卡与字典键名（`settingsResetDefault` 取值逐字「恢复默认」、`settingsInvalidValue`）；本批三包沿用同名同形，不另立键名
  - 记三包配置键、默认值、命名空间与包名的唯一出处（figma `enabled=false`；open-in-editor 三键全 `true`；git-worktree 四键全 `true`、键序取 `src/shared/worktree-switches.ts`）；需求 3.1 的「键名 / 类型 / 默认值不变」以此为判据
  - 落盘改写前读数：三包旧子槽名逐路径命中清单（`src/**`、`tests/**`、`README.md`、`docs/limits/<短名>.md` 四列，含注释）、聚合 Tab 当前登记的包、`pnpm check:repo` 与三包 `pnpm -C packages/<pkg> test` 的退出码
  - 需求 3.4（已保存配置无法解析 → 回退默认值并给可修提示）属共享层既有行为，本批不新增包内实现，也不改共享层业务文件（7.1 那处 `booleanOnlyFieldRowLabels` 抽取是唯一例外，与本条无关）：读共享实现与既有测试各一次，写明承接位置
  - 可观察完成：`task-back/baseline-T01.log` 内可读到安装 `RC=0`、三包旧子槽名逐路径命中清单（每路径一行）、`check:repo` 与三包测试的 `RC`；核对结论逐项写「一致」或「有变（已停）」
  - _Boundary: 仓库基线, shared 契约（只读）_
  - _Requirements: 3.1, 3.4_

- [x] 2. 字段表与字典键
- [x] 2.1 (P) dsh-figma-mcp 字段表与字典键
  - 新建字段表模块，声明唯一一项布尔字段（`enabled`，默认 `false`）；默认值从包内既有默认值取，不写第二份常量
  - 规格只带取词键（`labelKey` / `hintKey`），成品文案进包字典；`kind` 只用 `boolean`；不声明不可用原因键（本包无联动禁用）
  - 按 M1 先例在包字典 zh / en 两侧各补 `settingsResetDefault`（zh 逐字「恢复默认」，不得写成「重置」或「重置为默认值」）与 `settingsInvalidValue`
  - 字段名与包内配置键逐字一致；字段数 = 配置项数 = 1
  - 可观察完成：字段表默认值表为 `{ enabled: false }`，包内该默认值只剩这一处出处；两个新键在 `KEY` 常量与 zh / en 词条表各存在
  - _Boundary: FIGMA_MCP_FIELDS, figma-mcp i18n_
  - _Requirements: 3.1, 3.3, 5.5, 7.1, 7.2, 11.1_
  - _UI: SC-01_

- [x] 2.2 (P) dsh-open-in-editor 字段表与字典键
  - 新建字段表，三个布尔字段（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`），默认全 `true`，键序沿用包内既有顺序
  - 第三项只把联动判据留给卡，字段表不声明静态不可用原因键
  - 包字典 zh / en 各补三键：`settingsResetDefault`（逐字「恢复默认」）、`settingsInvalidValue`、第三项联动禁用原因（说明「工作区菜单关闭时该选项不可用」并给出恢复动作）
  - 可观察完成：默认值表三键全 `true`、键序与屏 SC-06 的字段顺序一致；三个新键在 `KEY` 与 zh / en 两侧各存在
  - _Boundary: OPEN_IN_EDITOR_FIELDS, open-in-editor i18n_
  - _Requirements: 3.1, 3.3, 5.5, 7.1, 7.2, 11.1_
  - _UI: SC-06_

- [x] 2.3 (P) dsh-git-worktree 字段表与字典键
  - 新建字段表，四个布尔字段（`showSessionBadge` / `showForkEntries` / `showArmingPanel` / `showWorkspaceMenuRow`），默认全 `true`，键序逐位取 `src/shared/worktree-switches.ts`，不自重排
  - `dirName` 不进配置页（不登记进字段表）
  - 包字典 zh / en 各补 `settingsResetDefault`、`settingsInvalidValue` 两键
  - 可观察完成：默认值表四键全 `true`，键序与包内开关表逐位一致；两个新键在 `KEY` 与 zh / en 两侧各存在
  - _Boundary: WORKTREE_FIELDS, git-worktree i18n_
  - _Requirements: 3.1, 3.3, 5.5, 7.1, 7.2, 11.1_
  - _UI: SC-09_

- [x] 3. 配置卡
- [x] 3.1 (P) dsh-figma-mcp 卡骨架：三段结构与草稿接线
  - props 换成共享卡面 `{ state, actions, t }`，另由注册点注入 `api`；卡内不出现 `scope.set` / `scope.mutate`、不出现 `fetch`（取数只经 `api`）
  - 参数段：启用字段行经 `SettingsFieldRow`（`spec` / `value` / `text` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset` 全传；`onEdit` 把 `'true' | 'false'` 还原成布尔再交 `actions.edit`），后接使用前置指引用说明位；`disabled` 取 `!state.writable || state.saving`
  - 段序固定为「参数 → 验证 → 状态」，恰三段、不加段标题，不增减不换序；验证段与状态段各占一个独立行容器
  - 卡不渲染卡头、版本行、保存行与「已覆盖」「已更新」类文案，也不渲染空徽章容器；底部操作行与失败文案由宿主 `SettingsForm` 承担
  - 行停用信号缺席（D-01 已登记）：启用字段的不可用态只在 `writable=false` 时出现，行关闭时按已保存取值渲染，不造第二套注入面；需求 10.2 由此票之外的 7.2 记承接，本票不实现、不在本票 `_Requirements` 里声明
  - 可观察完成：同一快照下字段标签数 = 复位按钮数 = 1；编辑字段与点「恢复默认」都不发保存调用（`actions.save` 0 次）；页面节点里无「已覆盖」类文案与空徽章容器
  - _Boundary: FigmaMcpSettingsCard_
  - _Depends: 2.1_
  - _Requirements: 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.3, 7.4, 7.5, 7.6, 8.1, 8.9, 10.1, 10.3, 10.4, 11.1, 11.3_
  - _UI: SC-01_

- [x] 3.2 dsh-figma-mcp 卡：测试按钮与状态四档
  - 验证段：「测试」按钮单独一行，用编辑区草稿发起 `api.runProbe()`（本包草稿不含连接参数，空请求体属合法例外），`loading` 期间不重复触发
  - 点测试不触发保存、不改已保存配置；测试失败只写本地状态；测试前后配置逐字段相等
  - 状态段：徽章与说明句分两行，且与「测试」按钮不同属一个行容器；档位**只由桥档读数**与「测试在飞」决定（`R-2-CL-CFG-19`）——`ready`→绿、`plugin-disconnected`→黄、`dependency-missing`→红、`unmounted` 且已启用→红（桥未启动）/ 未启用→灰、无状态面或快照未就绪→灰、测试在飞→灰；先枚举桥档 `state` 的全部取值再给码表，未归类的分支落灰档，不新增第五档；测试结果只在验证段结果行，不替换状态段
  - 徽章文案取状态句首分句（按「：」「，」「（」最早出现处切），余下作说明句且须给出一个用户可执行的下一步动作；徽章与状态点同档取色（`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER`）；依赖未安装与桥未启动各自可见但同归红档；说明句动作与「桥未启动」独立文案随状态句双键化落地（3.5 承接），本票不新增字典键
  - 可观察完成：四档各渲染一次时徽章色与状态点同档、徽章文本等于状态句首个分句；点「测试」前后 `state.value` 逐字段相等且 `actions.save` 0 次；点「测试」后状态段取值为重拉的桥档读数（不是探测结果）；未点测试前页面不出现测试结果节点
  - _Boundary: FigmaMcpSettingsCard, card-api（只读消费）_
  - _Depends: 3.1_
  - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 11.2_
  - _UI: SC-01_

- [x] 3.3 (P) dsh-open-in-editor 卡：三字段与联动禁用
  - props 换共享卡面；三个布尔字段行经 `SettingsFieldRow`，标签在上、右侧常驻「恢复默认」（等于默认值时禁用），编辑与复位只动草稿
  - 第三项联动：`showWorkspaceMenu` 草稿为假时第三项行 `disabled`，并在说明位给字典原因（该原因为 `{field}` 模板，经 shared 的 `fmt` 注入工作区菜单行的标签，不在字典里写第二份标签原文）；重新打开即恢复可编辑，草稿文本不被清空；判据按草稿文本判，缺草稿时回落已保存取值
  - 卡不渲染卡头、版本行、保存行与覆盖徽章（既有卡头的版本展示随迁移移除）
  - 可观察完成：标签数 = 复位按钮数 = 3；关菜单后第三项 `disabled` 且原因可见、未触发 `actions.edit`；重开后第三项可编辑且草稿与关闭前相同；页面无「已覆盖」「已更新」节点与空徽章容器
  - _Boundary: OpenInEditorSettingsCard_
  - _Depends: 2.2_
  - _Requirements: 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.3, 7.4, 7.5, 7.6, 9.1, 9.2, 11.1, 11.2, 11.3_
  - _UI: SC-06_

- [x] 3.4 (P) dsh-git-worktree 卡：四字段草稿面
  - props 换共享卡面；四个布尔字段行经 `SettingsFieldRow`，键序与字段表逐位一致
  - 标签在上、右侧常驻「恢复默认」（默认态禁用）；编辑与复位只动草稿
  - 卡不渲染卡头、版本行、保存行与覆盖徽章
  - 可观察完成：标签数 = 复位按钮数 = 4；四行键序与字段表逐位一致；页面无「已覆盖」「已更新」节点与空徽章容器
  - _Boundary: WorktreeSettingsCard_
  - _Depends: 2.3_
  - _Requirements: 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.3, 7.4, 7.5, 11.1, 11.2, 11.3_
  - _UI: SC-09_

- [x] 3.5 (P) dsh-figma-mcp 状态句双键化：徽章键与说明键
  - 状态段每条状态句拆成「徽章」与「说明」两个独立字典键（zh / en 各一套）：徽章是短标签，说明句是完整句且自带一个用户可执行的下一步动作；卡直接按键取值，不再从整句按分隔符切分（删 `splitStatusClause`）
  - 覆盖全部分支：快照未就绪 / 无状态面 / 状态未知、桥可用、插件未连、依赖未安装、已停用（未启用）、**桥未启动（新增独立句，与「已停用」区分）**、测试在飞；未归类仍落灰档
  - `ready` 与 `dependency-missing` 的说明句必须含动作，且动作写在字典文本自身——禁止两键拼接成一句，禁止卡内拼句，禁止占位符借用别的标签原文
  - 字典键仍落 `packages/dsh-figma-mcp/src/client/i18n/index.ts` 的 `KEY` 单一真源；zh / en 键集相等；徽章取值不含「：」「，」「（」「:」「,」「(」等分隔符
  - 一并清掉双键化后必然失效的过渡产物：删 `splitStatusClause` 时连带删 `cut <= 0` 回落整句（会把句首分隔符留在徽章里）与空 `data-status-badge` 容器的守卫；测试结果行 `.testResultOk` / `.testResultFail` 改中性取色、不再自持红绿（结果行不是档位载体，与档位并排时不得读成第二个档位）
  - 可观察完成：zh / en 两语言下每种状态各渲染一次，徽章文本逐字等于该分支徽章键值、说明句逐字等于说明键值；徽章不含分隔符、无空徽章节点；本包 `src/**` 的 `splitStatusClause` 0 命中；字典 zh / en 键集相等且无新增未使用键
  - _Boundary: figma i18n, FigmaMcpSettingsCard_
  - _Depends: 3.2_
  - _Requirements: 8.7, 8.8, 11.1, 11.2, 11.3_
  - _UI: SC-01_

- [x] 4. 注册点与接线
- [x] 4.1 dsh-figma-mcp 注册点改接宿主整包槽
  - 注册调用换成 `registerBundleConfigPage`，注册项只含包名、命名空间（沿用包内既有 NS）、字段表与卡；不传卡片标识、排序字段、Tab 归属
  - 座位只做「卡自有面 + `api`」一次拼装，`getApi()` 惰性建实例（页面未打开不建）；卡不解构宿主注入对象
  - 包名常量逐字等于 `package.json` 的 `name`，由注册点导出、`index.ts` 转出；命名空间不变，迁移前已保存的取值因此可读
  - 删除 `src/client/contracts/slot-contract.ts`（三个旧导出随迁移作废）；`src/client/components/settings/register.ts` 去掉 `scope` 形参与 `scope === undefined` 守卫（这道守卫才是「缺 `configForms` 即不注册」的唯一出处），`index.ts` 去掉 `?? (() => {})` 兜底、无条件注册并在 `ctx.effect` 内持有 disposer；注释里对该子槽的表述一并改写
  - 可观察完成：按包槽恰一条以包名为 key 的注册；本包 `src/**` 旧子槽名 0 命中（含注释）；缺 `configForms` 时仍有注册调用；`pnpm check:repo` 的槽名常量与汇合点判据在本包绿
  - _Boundary: figma 注册点, slot-contract_
  - _Depends: 3.1, 3.2_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.2_

- [x] 4.2 (P) dsh-open-in-editor 注册点前移与接线
  - 注册调用改经 `registerBundleConfigPage`，只传包名 / 命名空间 / 字段表 / 卡；删卡片标识、排序字段与 Tab 归属，删座位对旧注入面的键名映射（卡改吃宿主卡面）
  - 注册移到「缺配置服务即早退」之前；早退只保留其后的菜单注入段，行为不变
  - 命名空间不变（旧配置因此可读）；包名常量由注册点导出
  - 本包 `contracts/slot-contract.ts` 是官方 `settings.plugin.item` 槽的类型座位，**不在删除面**；只解除注册引用与随之无人消费的常量 re-export
  - 可观察完成：有 `configForms` 时菜单注入与改造前一致；缺 `configForms` 时配置页仍注册；本包 `src/**` 旧子槽名 0 命中（含注释）
  - _Boundary: open-in-editor 注册点_
  - _Depends: 3.3_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.2_

- [x] 4.3 (P) dsh-git-worktree 注册点改写与接线
  - `register-settings-card.ts` 去掉 scope 形参、改收上下文并调 `registerBundleConfigPage`；不再返回 `undefined`
  - `index.ts` 无条件调注册器（顶层 scope 读取保留给行为侧使用），替代原来的「缺 scope 不注册」
  - 删卡片标识、排序字段、Tab 归属与座位内的 scope 透传；命名空间不变，包名常量由注册点导出
  - 本包 `contracts/slot-contract.ts` 同为官方槽类型座位，不在删除面；只解除注册引用
  - 可观察完成：按包槽恰一条以包名为 key 的注册；缺配置服务时仍注册；本包 `src/**` 旧子槽名 0 命中（含注释）
  - _Boundary: git-worktree 注册点_
  - _Depends: 3.4_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.2_

- [x] 5. 测试改写
- [x] 5.1 (P) dsh-figma-mcp 测试改写
  - 注册断言反转：按包槽恰一条、key = 包名、locale = 命名空间、无 `order` / `id` / `tab`；缺 `configForms` 时仍注册（与 `dsh-cost-panel` 同侧）
  - 字段表单测：键与默认值与包内 schema 同源、`kind` 只有 `boolean`、新增字典键在 zh / en 两侧命中
  - 前置：`tests/stubs/ui-primitives.ts` 补 `SettingsFormModel` 导出（照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:749`）；4.1 后按新契约传 `configForms`，缺该类必撞 `SettingsFormModel is not a constructor`
  - 卡测试传 `state` / `actions` 桩，覆盖：编辑不写盘、复位只改草稿（只调 `actions.reset`）、标签数 = 复位按钮数、无覆盖徽章与空徽章节点、三段齐全且无段标题、测试行与状态行分两行、点测试不改 `state.value`、四档徽章与状态点同档、徽章文本逐字等于该分支的徽章键值、说明句逐字等于说明键值（3.5 双键化后不再从整句按分隔符切分）
  - 状态段只认读数：点测试后状态段取重拉的桥档读数（探测结果不回填、不替换）；`dependency-missing` 与 `unmounted` + 已启用两支红各渲染一次且文案可分辨
  - `card-api` 的 fail-open 断言只保留既有用例（卡内不出现 `fetch`、探测异常与错误信封同形），不新增用例——本票已贴 3 小时上限
  - 删掉随迁移失效的旧断言，不留 `skip` / `todo` 标记；本包 `tests/**` 旧子槽名 0 命中（含测试名与注释）
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp test` 与 `typecheck` 的 `RC=0`，读数落 `task-back/logs/T5.1.log`
  - _Boundary: figma-mcp tests_
  - _Depends: 4.1_
  - _Requirements: 4.5, 5.2, 5.4, 6.1, 6.2, 8.2, 8.4, 8.5, 8.6, 8.7, 11.1_
  - _UI: SC-01_

- [x] 5.2 (P) dsh-open-in-editor 测试改写
  - 注册断言反转（同上四项）；保留并核对早退之后的菜单注入断言仍绿
  - 卡测试：三项字段数、复位只改草稿、联动禁用与恢复且草稿保留、无覆盖徽章
  - 删除随卡头移除而失效的版本展示断言（`tests/client/components/settings/settings-card.spec.tsx` 内那两条），使旧断言不悬空；本包 `tests/**` 旧子槽名 0 命中（含测试名与注释）
  - 承接 2.2 回退后留下的红点：`tests/client/i18n/locales.spec.ts` 的 L1d 是键集闭集锁，字典新增 `settingsResetDefault` / `settingsInvalidValue` / 联动禁用原因三键后须把这三键补进其白名单（2.2 按路径归属不得动 `tests/**`）
  - 可观察完成：`pnpm -C packages/dsh-open-in-editor test` 与 `typecheck` 的 `RC=0`
  - _Boundary: open-in-editor tests_
  - _Depends: 4.2_
  - _Requirements: 4.5, 5.2, 5.4, 6.1, 9.1, 9.2_
  - _UI: SC-06_

- [x] 5.3 (P) dsh-git-worktree 测试改写
  - 注册断言反转（同上四项）；保留 fail-open 与并存校验的有效部分
  - 卡测试：四项字段数、复位只改草稿、无覆盖徽章、键序与字段表逐位一致
  - 本包 `tests/**` 旧子槽名 0 命中（含测试名与注释）
  - 可观察完成：`pnpm -C packages/dsh-git-worktree test` 与 `typecheck` 的 `RC=0`
  - _Boundary: git-worktree tests_
  - _Depends: 4.3_
  - _Requirements: 4.5, 5.2, 5.4, 6.1_
  - _UI: SC-09_

- [x] 6. 随包交付
- [x] 6.1 (P) dsh-figma-mcp 版本 lockstep 与文档口径
  - 本包独立升版，版本在 lockstep 点位逐字相同：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/figma-mcp.md`，以及包内其他版本字面量（`src/behaviors/bridge-client.ts` 的 `CLIENT_INFO`）与仍生效的既有版本文案断言
  - 改版前 `grep -rn '<旧版本号>' packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md`（含根 `README.md`）复核命中，逐处判定是 lockstep 点位还是沿革性表述（「vX.Y.Z 起」「vX.Y.Z 实测」不改）；判定结论写进 `task-back/impl-T6.1.md`
  - `docs/limits/figma-mcp.md` 内仍按聚合口径描述配置页的段落就地改写为按包槽口径，与版本行同批，不追加补丁段
  - 包 `README.md` 与 `docs/limits/figma-mcp.md` 内旧子槽名归零
  - 可观察完成：五处版本取值逐字相同；两份文档旧子槽名 `grep -c` 各 0；`pnpm -C packages/dsh-figma-mcp test` 的 `RC=0`
  - _Boundary: figma 版本点位, docs/limits/figma-mcp.md_
  - _Depends: 5.1_
  - _Requirements: 2.3, 12.1, 12.2, 12.3_

- [x] 6.2 (P) dsh-open-in-editor 版本 lockstep 与文档口径
  - 版本点位：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/open-in-editor.md`，以及仍生效的既有版本文案断言（随卡头移除的两条已由 5.2 删除，不回填）
  - 同 6.1 的 `grep` 复核与沿革性表述豁免
  - `docs/limits/open-in-editor.md` 内聚合口径段落就地改写；该文档旧子槽名归零
  - 包 `README.md` 的配置页口径段落同批就地改写（不留新旧两版）：「设置卡……各自实时写入、无保存按钮」改为草稿 + 宿主底部单保存 + 逐项「恢复默认」；「跨包设置卡契约」那条里「卡头必须展示 `名称（PluginName）v版本`」与本包不再自渲染卡头/版本行的事实冲突，改写为指向新的按包配置页形态（根 `README.md` 的同名契约节不属本票边界，另行记账）
  - 可观察完成：五处版本逐字相同；文档旧子槽名 `grep -c` = 0；`pnpm -C packages/dsh-open-in-editor test` 的 `RC=0`
  - _Boundary: open-in-editor 版本点位, docs/limits/open-in-editor.md_
  - _Depends: 5.2_
  - _Requirements: 2.3, 12.1, 12.2, 12.3_

- [x] 6.3 (P) dsh-git-worktree 版本 lockstep 与文档口径
  - 版本点位：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/git-worktree.md`，以及仍生效的既有版本文案断言
  - 同 6.1 的 `grep` 复核与沿革性表述豁免
  - 包 `README.md` 与 `docs/limits/git-worktree.md` 内聚合口径段落就地改写，旧子槽名归零
  - 可观察完成：五处版本逐字相同；两份文档旧子槽名 `grep -c` 各 0；`pnpm -C packages/dsh-git-worktree test` 的 `RC=0`
  - _Boundary: git-worktree 版本点位, docs/limits/git-worktree.md_
  - _Depends: 5.3_
  - _Requirements: 2.3, 12.1, 12.2, 12.3_

- [x] 7. 集成
- [x] 7.1 旧子槽字面量归零与自动门禁
  - 逐路径检索（每路径一行计数，含注释）：三包 `src/**`、三包 `tests/**`、三包 `README.md`、三包 `docs/limits/<短名>.md`；聚合面自身的契约文件是唯一例外，需标注原因
  - 门禁只作辅证：`R-1-CL-SLOT-1` 只扫包 client 源码、跳过 `*/slot-contract.ts`、也不扫文档，故其 0 命中不能替代上面的逐路径检索
  - 三包 `src/**` 注释里残留的聚合口径表述逐条裁决并收口：`packages/dsh-git-worktree/src/client/i18n/index.ts:44` 仍写「聚合 Tab 席位与…」，须就地改写（4.3 只改了注册点文件，这处漏在 i18n 注释里）；`packages/dsh-open-in-editor/src/client/components/settings/register.ts:8` 的「不再参与聚合 Tab 的席位协商」属正确表述，不改。其余命中（`ctx.effect` 聚合、名册是唯一聚合）与槽位无关，不动
  - 构建产物核对：三包 `lib/**`（gitignored）里仍留着旧版本号与旧槽名快照（review-T62 / impl-T63 / review-T61 实测 `lib/client.js`、`lib/client.js.map`、`lib/types/version.d.ts`），`pnpm -r build` 之后须复跑本票的逐路径检索（含 `lib/**`）确认归零，再交 7.2 安装；不重建就装会把旧产物带进宿主，属假验收
  - 顺手修掉 figma 包文档里与本票同面的一处失效路径：`packages/dsh-figma-mcp/README.md:171` 写「`src/host/config.ts` 的 schema 默认值」，该路径在 HEAD 即不存在（实际是 `src/behaviors/config.ts`），属 review-T61 S5 登记的既有失真，就地更正、不追加说明
  - 跑 `pnpm -r build`、`pnpm smoke`（判据是「零未激活条目」，不是「能启动」）与 `pnpm check:repo`，读数落 `task-back/logs/T7.1.log`
  - 可观察完成：逐路径检索表命中数全 0（例外行标注原因），`build` / `smoke` / `check:repo` 三者 `RC=0`
  - 读数以派发当日实测为准，不得复用 4.1 / 4.2 / 4.3 回执里的旧读数（三次分别是 14 / 17 / 29 处，随注册入口迁移递增）；本票开始时先重跑一次再对表
  - shared 包 `README.md` 的「使用方登记」行由本票收口（`R-2-CM-SHARE-1` / `-4`）：4.1–4.3 改注册入口后 `registerBundleConfigPage` 的新增导入方与 `registerPluginsSettingsCard` / `PluginsSettingsTab` 的移出方同时变化，只能在本票一次修完；只改该文件的使用方清单行。`R-2-CM-SHARE-1` 判出跨包逐字相同的常量集时，本票的追加授权面 = 在 shared 新增 `booleanOnlyFieldRowLabels`（`src/client/components/settings/settings-field-row.tsx`）、`src/client/index.ts` 转出、`tests/client/components/settings/settings-field-row.spec.tsx` 2 例，并让三包改用它；除此之外 shared 代码零改动，shared 版本号不随之 bump（沿用 `config-migration-foundation` 连续五改未 bump 的先例）
  - _Boundary: 全仓门禁, 构建产物, shared README 使用方登记行, shared 新增导出与用例_
  - _Depends: 4.1, 4.2, 4.3, 6.1, 6.2, 6.3_
  - _Requirements: 2.3_

- [x] 7.2 装进宿主：落位、并存、读写与停用面
  - 用 7.1 的构建产物装宿主：`pnpm install:local` 需显式 `DSH_HOME`（不静默回落 `~/.dsh`），装完重启宿主后才读到新页（已装 `lib/` 可能落后于源码）；重装与重启属用户环境动作，不可得时按「未核过」记并附重放命令，不得据此判 GO
  - 落位与并存：三包配置卡在各自包描述之后、条目列表之前（1.1）；各包配置项只在自己页出现一次（1.2）；聚合 Tab 仍可打开且只列 `dsh-ui-plus` / `dsh-prompt-hub`（1.3）
  - 读写：改动进草稿、点「保存」才写盘，保存后重开读到相同取值（1.4）；底部只有「保存」一个按钮（4.3）；保存失败文案在底部左侧且已保存取值不变（4.4）
  - 停用面：1.5 拆两半记——「其余字段仍可编辑」以组件级快照判，「页仍可打开并读到已保存取值」在行停用场景不可达（条目随 browser half 消失），按 D-01 记未核过 + 重放命令，不得记通过；10.3 以组件级快照判；启用字段不可用 + 就地提示（10.2）缺行状态信号，本批不造第二套注入面，按 D-01 记承接
  - 可观察完成：`task-back/verify-host.md` 逐项一行结论（通过 / 未核过 + 重放命令）；1.5 前半与 10.2 明写承接出处（`docs/todo/20261203-配置页迁移差异.md`）且进 8.1 未满足清单；1.5 后半与 10.3 有组件级快照读数
  - _Boundary: 宿主运行实例_
  - _Depends: 7.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.3, 4.4, 10.2, 10.3_
  - _UI: SC-01, SC-06, SC-09_

- [x] 7.3 三屏核对要点逐条对照
  - 按 `ui-design.md` 三屏核对要点逐条核对：SC-01 八条、SC-06 六条、SC-09 五条，共 19 条；每条给「通过 / 未核过 + 证据」（截图、DOM 快照或命令）
  - 未通过项与未覆盖屏写明承接去处（`docs/todo/20261203-配置页迁移差异.md` 或后续批），不在本批补设计
  - 不做像素比对、不做设计稿与实现的视觉回归、不做稿子与 `ui-design.md` 的文本一致性比对
  - 可观察完成：`task-back/ui-screens.md` 内三屏 × 19 条逐条有结论，0 条空缺
  - _Boundary: 宿主运行实例, ui-design 核对_
  - _Depends: 7.2_
  - _Requirements: 1.1, 5.1, 6.1, 7.3, 8.1, 8.2, 8.7, 9.1_
  - _UI: SC-01, SC-06, SC-09_

- [x] 8. 收尾：特性级校验
- [x] 8.1 全量套件与覆盖矩阵
  - 跑一次 `pnpm check:all`（本 feature 生命周期内唯一一次全量），输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出 12 条需求（1.1–12.3 共 53 条验收标准）的实现位与测试位，列出未满足项
  - 承接项与未核过项一律进未满足清单：10.2（随 D-01 承接）与 7.2 / 7.3 记「未核过」的验收标准逐条点名；3.4 按「共享层承接实现」记通过并附共享层证据
  - 证明力边界：5.1 与 5.2 的「无覆盖徽章 / 空徽章节点」断言在卡侧结构性恒真——两包的字段都是布尔字段（figma `kind` 只有 `boolean`，open-in-editor 三字段同为 `boolean`），共享字段行把 `boolean` 归原生分支（`isNativeFieldSpec` → `nativeFieldOf`，`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:456-457` / `:318-329`），该分支既不渲染 `Tag` 也不消费 `overridden`（`overridden: false` 那处 `:465` 属另一分支 `SettingsValueField`，与布尔行无关，它自己也在注释里写明「徽章分支恒关」）；故卡侧这两条不得在 8.1 里记为独立证据，真实护栏在 shared 的布尔原生分支无徽章（`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:351-357`），8.1 引用时须写明这一点
  - 未满足清单固定包含 `R-2-CL-CFG-19` 的「保存 / 启用 / 清除后重拉」子句：卡内没有保存信号（宿主持有），宿主与共享面均未提供通道，本 feature 只做到「挂载与测试结束各重拉一次」，须点名并由后续票承接，不得记作已满足
  - 未满足清单同时包含 figma 包 `readBridgeStatus` 的零断言：5.1 票面限「不新增用例」，该函数的 status 请求 URL、错误信封 → `null`、抛错 → `null` 三处在 `packages/dsh-figma-mcp/tests/**` 已无任何守卫（基线承担其中两条的状态用例已被重写为 api 桩用例），8.1 不得记「已覆盖」（`runProbe` 有间接覆盖，该函数没有），须点名并记由后续票承接
  - 未满足清单非空时结论不得为 `GO`：记 `MANUAL_VERIFY_REQUIRED` 或 `NO-GO`，并列明各自承接出处
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾（注册项形状、卡 props 面、字段表键序各查一次）
  - 设计端到端对齐核对：design.md 的组件、契约、集成点、运行时前置条件与 `Revalidation Triggers` 在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Depends: 7.3_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 9.1, 9.2, 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3, 12.1, 12.2, 12.3_

- [x] 8.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟（7.1 的 `smoke` 零未激活条目）、需求覆盖、跨任务集成（三包按包槽注册 + 聚合面并存）、设计对齐
  - 10.2 与 3.4 的承接项须在断言里写明：未落地项不得表述成「已满足」
  - 要件缺一即返回 `MANUAL_VERIFY_REQUIRED`，不得降级为 `GO`；五项要件各自附一线证据，缺证据与缺要件同等处理
  - 可观察完成：断言结论落盘 `task-back/validate-go.md`；`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 8.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐需求与逐条款计数按需附上
  - 确认 8.1、8.2 与逐任务复核读的是同一份证据，没有各跑一次
  - 可观察完成：证据路径写回 `spec.json` 或 `tasks.md` 末尾，且按该路径复跑能得到相同退出码

## 验证证据

- 全量套件与覆盖矩阵：`.kiro/specs/20261203-config-migration-mid/task-back/validate-full.md`
- 完成断言：`.kiro/specs/20261203-config-migration-mid/task-back/validate-go.md`
- 证据落盘与复核：`.kiro/specs/20261203-config-migration-mid/task-back/validate-evidence.md`
- 命令原始输出（本地排除、不入库）：`.kiro/specs/20261203-config-migration-mid/task-back/logs/`
- 复跑：`pnpm check:all`

## 评审记录

**任务计划评审门（自评）**

- 覆盖评审：12 条需求逐条有承载票——1→4.1/4.2/4.3、7.2；2→4.1/4.2/4.3、6.1–6.3、7.1；3→2.1–2.3、4.1–4.3、1；4→3.1–3.4、7.2；5→2.1–2.3、3.1–3.4；6→3.1–3.4；7→2.1–2.3、3.1–3.4；8→3.1、3.2、3.5、5.1、7.3；9→3.3、5.2；10→3.1、7.2；11→2.1–2.3、3.1–3.4；12→6.1–6.3。
- 覆盖评审：design.md 的 6 个组件、5 类契约、3 个集成点、4 项运行时前置条件、7 条错误处理与 5 类验证关注点均有落点，见下方「设计覆盖对照」。
- 可执行性评审：逐票 1–3 小时；每票至少一条可观察完成；`_Depends:` 只标跨边界非显然依赖；`(P)` 票之间不共享任何文件（各自包内 `settings/`、`tests/`、包文档）。
- 收尾三票：8.1 / 8.2 / 8.3 顺序固定，均未标 `(P)`、未标 `- [ ]*`、未并入其它任务；8.1 出结论、8.2 判能否说成 GO、8.3 核证据复用，形态照 `.kiro/settings/templates/specs/tasks.md`。
- 结论：三项通过。

**评审门处置（7 条）**

1. 需求 3.4 无实现票（共享层既有行为）→ 并入 1 号票，要求读共享实现与测试并写明承接，8.1 覆盖矩阵必须把它记为承接项。
2. 需求 2.3 的判据分散在 `src/**`、`tests/**`、包文档三处 → 按路径切分归属（4.x / 5.x / 6.x），7.1 只做汇总与门禁，避免同一判据两票各自声明。
3. 需求 10.2 在无行状态信号时写成实现票即为越界 → 改为 D-01 承接，票面写明「不造第二套注入面」，8.2 断言明令不得把它说成已满足。
4. 7.2 依赖构建产物与宿主重启（隐性前置）→ 显式化为 7.1 先 `build` / `smoke` / `check:repo`，7.2 再 `install:local`；重启不可得时记「未核过 + 重放命令」。
5. `dsh-figma-mcp` 的卡原本一票含三段 + 四档 + 徽章（超 3 小时）→ 拆为 3.1（骨架与草稿接线）与 3.2（测试与状态四档），同一组件边界内顺序依赖。
6. 5.2 删除版本展示断言与 6.2 改版本号都碰 `tests/` → 明确 5.x 只删随卡头失效的断言、6.x 只动 `tests/version.spec.ts`，不回填。
7. `dsh-open-in-editor` / `dsh-git-worktree` 的 `contracts/slot-contract.ts` 是官方 `settings.plugin.item` 槽的类型座位（不含 `heaven.` 前缀）→ 明确不在删除面，避免执行者按「删旧子槽文件」一并误删；只有 `dsh-figma-mcp` 的那份是自建聚合子槽座位，随迁移删除。

**独立合理性评审（模式 `independent`，3 轮；评审对象为本稿草稿 `notes/tasks-draft-generated.md`，评审者亲读 `requirements.md` / `design.md` / 草稿 / 任务生成规则，不采信自评）**

- 第 1 轮 `NEEDS_FIXES`（5 条必修）。采纳 4 条：① 3.1 的 `_Requirements` 撤掉 10.2——票面写「本票不实现」却声明该条，自相矛盾；8.1 / 8.9 同时从 3.2 移回 3.1（段序与使用前置指引实做在 3.1）。② 8.2 补「要件缺一即返回 `MANUAL_VERIFY_REQUIRED`，不得降级为 `GO`」。③ 8.1 补「承接项与未核过项一律进未满足清单；清单非空时结论不得为 `GO`」。④ `design.md` 的「命名空间不可用」分支原写 `writable: false`、控件全禁用，与共享实装相反（实装 `DefaultValuesPage` 给 `writable: true`，注释明写「取真，字段才保持可编辑」）→ 已就地改写 `design.md` 的 Error Handling 首条，各票判据以修正后的设计为准。驳回 1 条并附证据——评审称宿主底部可能渲染「放弃修改」、4.3 不可达、需加 BLOCKER 判据；实测宿主 `packages/client/ui-primitives/src/settings-form/SettingsForm.tsx` 的 `footer` 只渲染保存按钮，文件头明写「offers no discard control」，`onDiscard` 仅在卸载时调用，4.3 由宿主结构性满足，不加 BLOCKER。采纳 1 条建议——5.1 的 `card-api` fail-open 只保留既有断言、不新增用例（该票已贴 3 小时上限）。覆盖复核用脚本比对：`requirements.md` 53 条验收标准与本稿 `_Requirements` 并集 = 53 条，缺 0 多 0。
- 第 2 轮 `NEEDS_FIXES`（4 处局部缺陷；第 1 轮 5 条与驳回项均被复核判为已解决 / 驳回正确）。① 4.1 把早退位置写错：`index.ts` 本无该分支，「缺 `configForms` 即不注册」的唯一出处是 `src/client/components/settings/register.ts` 的 `scope === undefined` 守卫 → 票面改为「`register.ts` 去掉 `scope` 形参与该守卫；`index.ts` 去掉 `?? (() => {})` 兜底」。② 7.2 把 1.5 整条记为「有组件级快照读数」，而 1.5 前半「页仍可打开并读到已保存取值」在行停用场景不可达（条目随 browser half 消失）→ 1.5 拆两半记，前半按 D-01 记未核过并进 8.1 未满足清单，`design.md` 同一段同步限定。③ `design.md` 原写「不再有『缺 `configForms` 即早退』分支」，与 `dsh-open-in-editor/src/client/index.ts` 仍保留的菜单注入早退冲突（照设计删会回归）→ 限定为「设置卡注册不再受门控；菜单注入早退保留、位置前移」。④ 3.3 的可观察完成漏「空徽章容器」（3.1 / 3.4 都查了，3.3 声明 6.2 却只查「已覆盖」「已更新」节点）→ 已补。
- 第 3 轮 `PASS`：四处均判改对，无新问题。非阻断备注一条——`design.md` 目录树注释仍把该守卫记在 `index.ts`，已改为 `register.ts`（4.1 票面本就指向 `register.ts`）。
- 第 3 轮实测读数：需求覆盖 53/53，缺 0 多 0；8.1 票面的 `_Requirements` 同为 53 条，缺 0 多 0。

**设计覆盖对照**

| design 项 | 承载票 |
| --- | --- |
| 三张字段表 `FIGMA_MCP_FIELDS` / `OPEN_IN_EDITOR_FIELDS` / `WORKTREE_FIELDS` | 2.1 / 2.2 / 2.3 |
| `FigmaMcpSettingsCard` | 3.1、3.2、3.5、4.1 |
| `OpenInEditorSettingsCard` | 3.3、4.2 |
| `WorktreeSettingsCard` | 3.4、4.3 |
| 三个注册点（`BundleConfigPageOptions` 入参面） | 4.1 / 4.2 / 4.3 |
| `card-api.ts`（`FigmaMcpCardApi`，唯一 fetch 点、fail-open 不变） | 3.2（只读消费）、5.1（断言） |
| 共享契约 `ConfigCardProps` / `ConfigFieldSpec` / `SettingsFieldRow` / `isDraftAtDefault` / `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` | 1（核对）、3.1–3.4（消费） |
| 集成点：`plugins.bundle.config` 槽 | 4.1–4.3、7.2 |
| 集成点：宿主 `SettingsForm` 底部操作行与失败文案位 | 3.1–3.4（不自渲染）、7.2（核对） |
| 集成点：`configForms.get(NS)` scope 与缺服务回退 | 4.1–4.3（仍注册）、3.1（`writable=false`） |
| 运行时前置：`pnpm install`、build 后再装、`DSH_HOME` 与重启 | 1、7.1、7.2 |
| 错误处理 7 条（命名空间不可用 / 保存失败 / 配置不可解析 / 测试失败 / 联动禁用 / 行停用 / 旧子槽残留） | 3.1、3.2、3.3、4.1–4.3、7.1、7.2、1 |
| 验证关注点：单元 / 组件 / 注册面 / 门禁 / E2E | 5.1–5.3、3.1–3.4、4.1–4.3、7.1、7.2、7.3 |
| `Revalidation Triggers`（共享签名、槽形状、条款改判、配置键变化） | 1（开工核对一次；触发即停并报 BLOCKER） |

## Implementation Notes

- 旧子槽名计数口径：`tasks.md` 正文的单 token `heaven.plugins.settings.item` 改写前实测 13 行（src 5 / tests 4 / README 4）；1 号票基线日志里的 28 是四 token 并集（含 `heaven.plugins.settings`、`heaven.plugins.settings.tab` 等前缀变体），另 `docs/limits` 3 行。7.1 的归零判据以单 token 为准，对表时不要混用两种口径。
- 三包字典当前都没有 `settingsResetDefault` / `settingsInvalidValue`：2.1–2.3 属新增，不是改写；键名与取值照 `dsh-cost-panel` 同形，取值逐字「恢复默认」。
- 边界外待办（2026-12-05 review-T71 S4 记）：`packages/dsh-plugin-shared/README.md` 的「能力概览」表（`:41`）既未列 `SettingsFieldRow`，也未列本 feature 7.1 新增的 `booleanOnlyFieldRowLabels`；`R-2-CM-SHARE-4` 只判使用方清单、不判概览表，故不违规，属既有欠账，交后续共享包文档票补。
- 边界外待办（2026-12-05 记）：根 `README.md` 的「设置卡视觉契约」节仍写「卡头必须展示 `名称（PluginName）v版本`」，与本 feature 三张卡不再自渲染卡头、版本行的事实冲突；该文件不属本 spec 任何票边界（规则面单独立项），须另立票收口，8.1 / 8.2 不得据此判「文档已一致」。
- 边界外已知缺陷（2026-12-05 review-T41 实测，shared 业务面本批不改——7.1 的 `booleanOnlyFieldRowLabels` 抽取除外——且不属任何票边界）：`packages/dsh-plugin-shared` 的 `registerBundleConfigPage` 去重分支 `return existing` 返回的是裸 inject disposer，而首次调用返回的是包装闭包，实测 `a === b` 为 `false`，与该函数自身文档「同一包重复调用返回同一个注销函数」相反；同包重复注册时 `model.dispose()` 与去重表清理会错位。本 feature 三包各只注册一次，故不触发；须另立缺陷票，8.1 / 8.2 不得把它记作已处理。

- `packages/dsh-git-worktree/src/shared/worktree-switches.ts` 的行号会漂：`WORKTREE_SWITCH_KEYS` 与 `WORKTREE_SWITCH_DEFAULTS` 按符号名定位，不按基线日志里的行号。
