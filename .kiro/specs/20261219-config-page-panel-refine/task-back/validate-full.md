# 全量套件与覆盖矩阵（5.1）

- **RC**：`0`
- **失败条数**：`0`（15/15 门禁通过）
- **命令原始输出**：`task-back/validate-full.log`（首行给 RC 与失败清单，末行 `# exit: 0`，全文 916 行 = 914 行命令输出 + 首尾证据行）
- **代码树与时间**：`HEAD=a7f7b6dc`；证据产生于 `2026-12-28T14:29:30Z`（登记档 2.6 补全与路径行范围更正之后重跑）；运行前工作区只有本任务的三份产物（本文件、回执、`docs/todo/20261228-配置页面板收口遗留项.md`），无其它未预期改动；运行后未改任何源码、测试、稿面或 `tasks.md`
- **结论（2026-12-29 收口复核）**：`MANUAL_VERIFY_REQUIRED`（仅剩 2.1：SC-3 线两侧 18 / 12 转全仓共享壳宏观调整；2.2–2.6 已于 2026-12-29 关闭，见 §9）

## 1 全量套件读数

| 门禁 | 结果 | 门禁 | 结果 |
| --- | --- | --- | --- |
| lint | ok | check:client | ok |
| fmt:check | ok | check:config | ok |
| check:repo | ok | check:gov | ok |
| check:pkg | ok | check:rule-cases | ok |
| check:code | ok | typecheck（9 包） | ok |
| check:docs | ok | test（9 包） | ok |
| check:test | ok | build（9 包） | ok |
| check:host | ok | | |

- 测试读数：9 个包、287 个测试文件、5659 个用例全通过（成本面板 2004 / Git工作树 916 / 提示词库 637 / 在编辑器中打开 617 / Figma MCP 488 / 共享 324 / Open Design MCP 293 / 声音提醒 277 / 界面增强 103）。
- 取数方式：读同一份落盘证据，未在任何包里二次重跑；3.1–3.6 与 4.1 / 4.2 的既有证据按各自回执引用（第 6 节）。
- 门禁后的文件面：只改本文件与回执（均为证据本文），登记档与源码、测试、稿面、`tasks.md` 一律未动；登记档属 `check:docs` 面，其结构规则 `R-DOCS-TODO-FILE` / `R-DOCS-TODO-FILE-NAME` 已随本次全量的 `check:docs` 一并通过（RC=0）。

## 2 需求覆盖矩阵（1.1–5.5）

缩写：`SH` = `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx`；`FR` = `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`；`FG` / `FC` / `FL` / `FGS` / `FGR` = `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` / `connection-view.spec.ts` / `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts` / `integration-save.spec.tsx` / `register.spec.ts`；`OD` / `NT` / `CP` = Open Design MCP / 声音提醒 / 成本面板的同名 `settings-card.spec.tsx` · `settings.spec.tsx`；`IPC` / `ICC` / `IFR` = 共享 `plugin-config-page.tsx` / `plugin-config-page.module.css` / `settings-field-row.module.css`；`FTX` / `FCS` / `FI18N` / `FBR` = Figma `settings-card.tsx` / `settings-card.module.css` / `i18n/index.ts` / `src/shared/bridge.ts`；`OCS` / `NCS` / `CCS` = Open Design / 声音提醒 / 成本面板的卡样式模块；`CTX` = 成本面板 `settings-card.tsx`；`4.2` = `task-back/impl-4.2.md`（八屏观感与跨包比对）。

| 需求 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- |
| 1.1 | `IPC:215-224`（`div[data-config-card]` 包标题与页面节点） | `SH:1096-1107`（卡根唯一、标题+页面在卡内）、`SH:1161-1167`（保存行在卡内）、`4.2` 八屏 | 满足 |
| 1.2 | `IPC:215-224`、`ICC:8-16` | `SH:1102-1106`、`SH:1161-1167`、`4.2`（卡内底部保存 8/8） | 满足 |
| 1.3 | `IPC:212-224`（只包标题与页面节点，不触及其它区块） | `SH:1105-1106`（卡内恰两个子节点）、`4.2`（「包含的组件」「来源信息」在卡外） | 满足 |
| 1.4 | `ICC:8-16`（八页同一共享壳层） | `SH:1169-1185`（类独立、选择器不外溢）、`4.2`（卡边框/底色八屏同值）、稿面 `00`+`01/02/03/04/06/07/08/09` | 满足 |
| 2.1 | `IPC:218-222`（卡内 `h4[data-config-section-title]` 为首子节点） | `SH:1102-1104`、`SH:1137-1153`（恰一处、文案走 `t`、在页面节点之前） | 满足 |
| 2.2 | `ICC:19-24`（独立类、20/28/500，取值按稿面） | `SH:1169-1185`（标题与卡片不同类、规则只命中本类）+ `4.2` 观感；按 `design.md:386` 不再写死旧档位值，与其它小节标题的档位对比落在稿面与观感，无单测（口径见注 A） | 满足 |
| 2.3 | `ICC:19-24`（只有 `.sectionTitle` 一类） | `SH:1174-1185`（共享样式表所有选择器必须是单类，不得外溢） | 满足 |
| 2.4 | `IPC:213-214`（无可显示项早退） | `SH:1121-1129`（无卡片、无标题）、`SH:1131-1135`（只读项仍算可显示） | 满足 |
| 3.1 | `IFR:33`（直接相邻字段行）+ `FCS:7-9`、`OCS:20-22`、`NCS:15-17`、`CCS:15-18`（四类顶层边界） | `FG:357-367`、`OD:262-270`、`NT:473-522`、`CP:1174-1210`；「直接相邻字段行」一支已补断言（字段行 spec 63 例，2.4 已关闭），并保留 `4.2` 逐像素计数 | 满足 |
| 3.2 | 各页规则一律用后继兄弟选择器（`+`），首项前/末项后不命中 | `NT:477-490`、`FG:357-367`（参数段无线）、`OD:262-270`、`CP:1174-1210`（卡内仅一条） | 满足 |
| 3.3 | `FTX:96` + `FCS:7-9`；`OCS:20-22` | `FG:357-367`（验证段挂线、参数段无）、`OD:262-270` | 满足 |
| 3.4 | `IFR:33` 既有规则（本 feature 未改动、未扩容） | 字段行 spec 相邻行规则断言（2.4 已关闭）+ `4.2` 像素计数：界面增强 0 / 在编辑器中打开 1 / Git工作树 4 | 满足 |
| 3.5 | `NCS:15-17`（`.rows > * + *`，三条）+ `:9-11` 组内衬归零 + `:21-26` 尾缝 | `NT:473-522`（5 例：三线、只挂顶层、组内无线、0.5px+边界色、两侧等距） | 满足；缝隙几何见 2.1 登记 |
| 3.6 | `CCS:15-18`（`.card > [data-action-row]`，一条）+ `CTX:544` 结构注释 | `CP:1174-1210`（W8）、`CP:1152-1172`（W7 断言保持） | 满足 |
| 3.7 | 不新增规则；单行结构下 `IFR:33` 与四处顶层规则均不命中 | 字段行 spec 相邻行规则断言（2.4 已关闭）+ `4.2`（提示词库 0 条）、`CP` / `NT` / `OD` 的作用域断言（选择器不外溢） | 满足 |
| 3.8 | 五处声明同为 `0.5px solid var(--dsw-alias-border-l2)` | `FG:363`、`OD:271`、`NT:522`、`CP` W8 规则体；`4.2` 跨包 A 组 5 条逐字同值 | 满足 |
| 4.1 | `FTX`（无 `[data-guide]` 子树）、`FCS`（无 `.guide` 规则）、`FI18N`（guide 键删除） | `FG:317-328`、`FG:345-355`、`FGR:172-184`、`FGS:405-419`、`FL:108-126` | 满足 |
| 4.2 | `FTX`（卡内无 release `<a>`；常量仍留在 `FBR:20`） | `FG:345-355`（卡内无 `a`、innerHTML 不含常量） | 满足 |
| 4.3 | `README.md:18`、`README.en.md:21`（链接逐字等于 `FBR:14,20` 拼出值） | `packages/dsh-figma-mcp/tests/readme-release-link.spec.ts`（2.3 已关闭）+ `check:docs` 通过 | 满足 |
| 4.4 | 插件详情文档与包内说明零改动 | `4.2`（文档内容与排布未变）；`git diff` 仅两份 README 的 2 行 | 满足 |
| 4.5 | `FI18N:66`（zh）、`:90`（en）；组装链 `FC:83` 不变 | `FL:93-106`（占位符锁步、含下一步、不含「使用前置」）、`FC:58-94` | 满足 |
| 4.6 | 状态选择与按钮文案逻辑未改 | `FC:110-183`（四档 + 未测试）、`FG:579-628`（档位与第二份状态禁令） | 满足 |
| 5.1 | `IPC:208-357`（保存 / 草稿 / 只读接线未改，仅新增壳层） | `SH:376-540`（保存、草稿、只读分支）、3.1 共享包 324 例、全量 5659 例 | 满足 |
| 5.2 | `dsh-open-design-mcp` 卡 TSX / 自动读取链路未改 | `OD` 全包 293 例（含自动读取与保存）、`4.2` SC-2 | 满足 |
| 5.3 | 四包只改 CSS 与一处注释，状态机 / 上传 / 实例逻辑未改 | `FG` 488 例、`NT` 277 例、`CP` 2004 例、`OD` 293 例 | 满足 |
| 5.4 | 仅共享包装层新增卡片；卡外节点零改动 | `SH:1105-1106`、`4.2`（卡外区块与文档未变） | 满足 |
| 5.5 | 无字段规格与动作入口新增（diff 中无字段表、无 JSX 动作增删） | `4.2`（各页字段数、动作集合不变）、各包字段规格既有用例 | 满足 |

- **注 A（2.2 的测试口径）**：仓内无法自动比较「配置」标题与宿主详情页小节标题的档位（后者由宿主渲染，不在本仓）。`design.md:386` 把旧档位断言改为共享模块结构与稿面口径断言，本节按该口径判满足；档位差由 `ICC:19-24` 的 20/28/500 与 `4.2` 的逐屏观感承载。

## 3 UI 门三处对齐（SC-1–SC-8）

对照物：`ui-design.md` 屏明细与覆盖矩阵 × `tasks.md` 的 `_UI:` 标注 × 已改动的实现 / 稿面文件（判定口径按 `.kiro/settings/rules/ui-design-gate.md` §八，只判覆盖与结构，不做像素比对）。

| 屏 | `ui-design.md` 状态与要点 | `tasks.md` 带该屏 `_UI:` 的任务 | 已改动的实现 / 稿面文件 | `4.2` 逐屏结论 | 对齐 |
| --- | --- | --- | --- | --- | --- |
| SC-1 | 默认（要点 1–7）、加载中（4.6、5.3）、错误（4.5、4.6、5.3） | 2.1、2.2、2.10、3.1、3.2、4.2、5.1 | `IPC`、`ICC`、`FTX`、`FCS`、`FI18N`、两份 README、`01-figma-mcp.html` | 过（1/1 线；无提示块与链接；标题与保存在卡内） | 覆盖无缺口 |
| SC-2 | 默认（要点 1–7）、加载中、错误 | 2.1、2.3、2.10、3.1、3.4、4.2、5.1 | `IPC`、`ICC`、`OCS`、`02-open-design-mcp.html` | 过（1/1 线；仅启用字段有恢复默认；失败句给下一步） | 覆盖无缺口 |
| SC-3 | 默认（要点 1–7）、加载中、错误 | 2.1、2.4、2.10、3.1、3.5、4.2、5.1 | `IPC`、`ICC`、`NCS`、`03-session-notification.html` | 过（3/3 线；组内无线）但线两侧留白 18 / 12 与稿面 12 / 12 不等值 | 覆盖无缺口；几何差异登记 2.1 |
| SC-4 | 默认（要点 1–6） | 2.1、2.5、2.10、3.1、4.2、5.1 | `IPC`、`ICC`、`04-ui-plus.html`（1 字段 0 线，2026-12-28 收口） | 过（0/0） | 覆盖无缺口 |
| SC-5 | 默认（要点 1–6） | 2.1、2.6、2.10、3.1、4.2、5.1 | `IPC`、`ICC`、`06-open-in-editor.html`（2 字段 1 线，同日收口） | 过（1/1） | 覆盖无缺口 |
| SC-6 | 默认（要点 1–7）、加载中、空（3.6）、错误 | 2.1、2.7、2.10、3.1、3.6、4.2、5.1 | `IPC`、`ICC`、`CCS`、`CTX`（仅结构注释）、`07-cost-panel.html` | 过（1/1 线；复合块外观不变；空态实机在场） | 覆盖无缺口；空态稿面样张已补（2.2 已关闭，2026-12-29） |
| SC-7 | 默认（要点 1–5） | 2.1、2.8、2.10、3.1、4.2、5.1 | `IPC`、`ICC`、`08-prompt-hub.html` | 过（0/0） | 覆盖无缺口 |
| SC-8 | 默认（要点 1–6） | 2.1、2.9、2.10、3.1、4.2、5.1 | `IPC`、`ICC`、`09-git-worktree.html` | 过（4/4 线；五行顺序与说明在位） | 覆盖无缺口 |

- 覆盖矩阵（`ui-design.md:151-171`）中八屏的每种状态都能追到屏明细要点与 `4.2` 的实机核对；矩阵无孤立屏 ID，也无「只在矩阵出现、屏明细缺失」的状态。
- SC-4 / SC-5 的原稿面条数差已由 2026-12-28 用户裁决按代码现状收口（契约、`design.md:398`、`tasks.md` 2.5/2.6/4.2 与 04 / 06 正式屏同轮对齐），不作为差异；本表按收口后口径判定。
- 该节剩余差异仅 `2.1`（SC-3 线两侧 18 / 12，转全仓共享壳宏观调整）；`2.2` 的 SC-6 空态样张已补（2026-12-29）→ 按 §八 维持 `MANUAL_VERIFY_REQUIRED`。

## 4 跨任务一致性（实现 / 测试 / 文档三处）

| 契约 | 实现 | 测试 | 文档 | 结论 |
| --- | --- | --- | --- | --- |
| 卡片容器 + 卡内唯一「配置」标题 | `IPC:215-224` | `SH:1096-1107`、`SH:1137-1153` | `design.md:189-196`、`ui-design.md` 八屏要点 1 | 三处一致 |
| 分隔线 0.5px + `--dsw-alias-border-l2`，只落顶层后继块 | 五处声明（`IFR:33`、`FCS:7-9`、`OCS:20-22`、`NCS:15-17`、`CCS:15-18`） | 四包 CSS 规则断言 + `4.2` A 组 5 条同值 | `design.md:197-204`、`ui-design.md` 各屏要点 | 三处一致 |
| Figma 两段 + 段间一条线 + 无提示块 | `FTX:78,96`、`FCS:7-9` | `FG:357-367`、`FGS:405-419`、`FGR:172-184` | `README.md:80`、`README.en.md:92-93`、`design.md:285-306` | 三处一致 |
| Figma 失败句自包含、两语言锁步 | `FI18N:66,90` | `FL:93-106`、`FC:58-94` | `design.md:289,299` | 三处一致 |
| README 下载链接 == `BRIDGE_PLUGIN_RELEASE_URL` | `README.md:18`、`README.en.md:21`、`FBR:14,20` | `readme-release-link.spec.ts`（两 README 发布链接逐字等于常量；2.3 已关闭） | `design.md:305` 要求新增断言 | 三处一致 |
| 直接相邻字段行分隔线 | `IFR:33` | `FR` 63 例含相邻行规则断言（2.4 已关闭） | `design.md:155`、`:387` 称有「共享字段行测试」 | 三处一致 |
| 发布地址常量的用途 | `FBR:20` 保留、卡内已无引用 | `FG:353` | `FBR:19` TSDoc 已改为「README 与测试对照的链接真源」（2.5 已关闭）；`design.md:288` 为「README 与测试对照」 | 三处一致 |
| `docs/standards/08-配置页.md` 旧失败句引文 | 实现已按新句（`FI18N:66,90`） | `FL:93-106` | 标准 :477 仍引旧句（`design.md:40` / `tasks.md:183` 记的 `:334` 已漂移） | 已知外置项（规则面独立维护，不阻断） |
| 2026-12-20 的 04 / 06 字段口径 | 04 一字段、06 两字段 | `OD` / 稿面截图 | `ui-design.md:78-101`、`:184` 已按 2026-12-28 裁决收口 | 已被取代，非差异 |
| design.md 的落点表述 | `FTX:96` 用 `.divider` 类；四包实际文件为 `settings-card.*`、路径在 `src/client/components/settings/` | `FG:357-367`、`NT:473-522` | `design.md` 目录树 / 文件表路径与卡文件名已对齐，`:199` 改为 `.divider` 类（2.6 已关闭） | 三处一致 |

## 5 设计端到端对齐（`design.md` 组件与契约 → 代码落点）

| `design.md` 组件 / 契约 | 代码落点 | 结论 |
| --- | --- | --- |
| `PluginConfigPage`（卡片 + 唯一标题 + 早退） | `IPC:208-225` | 有落点 |
| `plugin-config-page.module.css`（卡片壳 + 标题档位） | `ICC:8-24` | 有落点 |
| Shared 顶层分隔线契约（四类结构 + 直接相邻） | `IFR:33`、`FCS`、`OCS`、`NCS`、`CCS` | 有落点 |
| `FigmaMcpSettingsCard` + i18n（去提示块 / 新失败句） | `FTX:78-120`、`FCS`、`FI18N:66,90` | 有落点 |
| Figma README（前置三条 + 下载链接） | `README.md:15-20,80`、`README.en.md:18-23,92-93` | 有落点 |
| `OpenDesignMcpSettingsCard` 样式 | `OCS:20-22`（TSX 零改动，符合设计） | 有落点 |
| `NotificationsSection` 样式 | `NCS:9-26`（TSX 零改动） | 有落点 |
| `CostPanelSettingsCard` 样式 | `CCS:15-18`、`CTX:544` 注释（逻辑零改动） | 有落点 |
| Open Design 正式屏 + `ui-design.md` | 稿面 `00`–`09`、`screens.md`（2.1–2.10 回执）、`ui-design.md` | 有落点 |
| State / DOM 契约（props 与注册接口不变、DOM 钩子 `[data-config-card]` / `[data-config-section-title]`） | `IPC:208-225`；各包 TSX 的 props 与注册零改动 | 有落点 |
| 追溯表选择器（Figma 属性选择器、成本属性选择器） | Figma 改用 `.divider` 类（同结果）；成本 `.card` 与 `[data-cost-panel-card]` 同节点 | 等价落点；Figma 表述漂移登记 2.6 |

## 6 引用的既有证据（不重复装载、不重复观察）

- **八屏观感核对**：`task-back/impl-4.2.md` 的逐屏结论表（L26-35，八屏全「过」，分隔线 1/1/3/0/1/1/0/4，浅/深卡边框与线像素八屏同值）、证据明细（L61-73）；原始数据 `task-back/impl-4.2.log` 的八屏像素段（L459-474）与 3.5 F1 量测段（L475-481）。
- **跨包线样式比对**：`task-back/impl-4.2.md` L39-60（A 组顶层 5 条逐字同值、B 组成本面板复合块 3 条按需求 3.6 保留、C 组配置节外 7 条不计）；原始扫描 `task-back/impl-4.2.log` L482-500。
- **截图与像素数据**：4.2 的 16 张截图与 `pixels.json` / `cardborder.json` / `collect3.json` 落在系统临时目录（`shots42/`），未落 Open Design 项目目录——原因是 4.2 期间该目录写入被文件沙箱拒绝、OD MCP 运行时 `bootstrap-unavailable`（环境限制，非页面不可用，见 `impl-4.2.md:18`）。
- **包级测试与类型检查**：`task-back/impl-3.1.md`（共享 324）、`impl-3.2.md`（Figma 488）、`impl-3.4.md`（Open Design 293）、`impl-3.5.md`（声音提醒 277）、`impl-3.6.md`（成本面板 2004）、`impl-4.2.md`（未改源码四包 2273）；构建与启动冒烟取 `impl-4.1.md`（`pnpm -r build` 与 `pnpm smoke` 均 RC=0，零降级条目）。
- 本任务未重跑上述任何包级测试，也未重新装载页面或重新截图。

## 7 未满足项与登记

- **未满足需求 ID**：无（1.1–1.4、2.1–2.4、3.1–3.8、4.1–4.6、5.1–5.5 逐条见 §2，全部判满足）。
- **未覆盖项**：无。SC-6「空」状态稿面样张已补（2.2 已关闭）；直接相邻字段行分隔线断言已补（2.4 已关闭）。
- **三处对齐差异**：仅剩 2.1（SC-3 线两侧 18 / 12，转全仓共享壳宏观调整，见 §9）。
- **登记档**：`docs/todo/20261228-配置页面板收口遗留项.md` 的 2.2–2.6 已关闭、2.1 开放（转全仓共享壳宏观调整）；规则面旧引文见该档 §3 的已知外置项。
- 3.3 F1 的裁决：已补测（`readme-release-link.spec.ts`，2.3 关闭）。

## 8 结论

`MANUAL_VERIFY_REQUIRED`

判据：全量套件 RC=0、构建与冒烟 RC=0、需求逐条满足、设计契约均有落点、八屏观感与跨包线样式一致（8/8）；2.2–2.6 已关闭（见 §9），剩余唯一开放项为 2.1（SC-3 线两侧 18 / 12，转全仓共享壳宏观调整），按 `tasks.md:186` 与 `.kiro/settings/rules/ui-design-gate.md` §八，存在对齐差异时维持 `MANUAL_VERIFY_REQUIRED`，不得宣称特性完成。

解除条件：2.1 按关闭判据关闭后复跑全量门禁并更新本文件与 5.2 断言。

## 9 收口复核（2026-12-29）

- **全量门禁（2026-12-29 收口）**：`pnpm check:all` RC=0，15/15 项通过，9 包 293 测试文件 / 5830 例全绿（含 2.3 新增 README 链接断言与 2.4 相邻行规则断言）；日志 `task-back/validate-closeout.log`（本地，不提交）。
- 3081 工作区重测（`DSH_HOME=~/.dsh-plugins-workspace`，headless CDP）：8 页配置卡 DOM / 截图核对（分隔线 1 / 1 / 3 / 0 / 1 / 1 / 0 / 4、标题与保存均在卡内、无横向溢出；浅 / 深截图与量测在 Open Design 项目 `dsh-plugins` 的 `assets/reports/_/20261229-live-verify/`：`sweep2.json`、`shots/`、`sheet-*.png`）；声音提醒 SC-3 实测线上 18.0px（滑块底 → 线）、线下标签盒顶 16.75px（12 内衬 + 行高 leading）。
- 2.1 开放（转全仓共享壳宏观调整，待办清单见 `docs/todo/20261228-配置页面板收口遗留项.md` 2.1）；本次不改共享壳。
- 2.2 已关闭：Open Design run `e701a864-5abc-4049-9d8c-57d661983ec1` 更新 `07-cost-panel.html`：新增「浅色 · 无供应商实例」「深色 · 无供应商实例」两张整页画布（`配置` → `刷新频率 5 分钟` → `额度刷新 / 刷新` → `尚无实例` → `新增 Config Provider` / `快速添加` → 额度路由段 → `保存`）；「删除失败提示行（样张）」标注改为紧贴样张、位置说明改作样张下方图注；1379 → 1541 行；几何表 21 行不变（溢出按 `screens.md` §4 冻结口径）；报告 `assets/reports/_/07-cost-panel-empty-state.md`。备注：实现空态为本地虚线框、稿面沿用共用 `.empty` 居中形态，差异已记 `screens.md` 07 行。
- 2.3 已关闭：新增 `packages/dsh-figma-mcp/tests/readme-release-link.spec.ts`（两份 README 的 Figwright Release 链接逐字等于 `BRIDGE_PLUGIN_RELEASE_URL`；figma 包 21 文件 / 489 例全绿）。
- 2.4 已关闭：`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` 新增相邻行规则断言（`border-top: 0.5px solid var(--dsw-alias-border-l2)`；字段行 spec 63 例、共享包 22 文件 / 326 例全绿）。
- 2.5 已关闭：`packages/dsh-figma-mcp/src/shared/bridge.ts` 常量 TSDoc 改为「README 与测试对照的链接真源」。
- 2.6 已关闭：`design.md` 目录树 / 文件表路径补 `components/`、卡文件名改 `settings-card.*`、Figma 段选择器改 `.divider` 类、成本面板选择器改 `.card > [data-action-row]`、常量落点改 `src/shared/bridge.ts`。
- 结论：维持 `MANUAL_VERIFY_REQUIRED`（仅剩 2.1）；状态同步见 `docs/todo/20261228-配置页面板收口遗留项.md`。

