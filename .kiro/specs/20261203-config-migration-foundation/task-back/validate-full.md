# 任务 5.1 验证回执 · 全量套件与覆盖矩阵

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 5.1（_Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 7.1, 8.1, 9.1, 10.1, 11.1, 12.1, 13.1_）
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`
- 证据文件：`.kiro/specs/20261203-config-migration-foundation/task-back/logs/validate-full.log`（749 行；首行 `RC=0 | 失败清单：无`，末行 `EXIT_CODE=0`，中间是同一次运行的原始输出；路径按任务的 `task-back/logs/` 取，相对 spec 目录）。本轮为**整改后重跑**的那一次（10.5 修复与 S6/S7/S8 落地之后），5.2 的「新鲜证据」以同一次为准。
- **结论：`MANUAL_VERIFY_REQUIRED`**
- 未满足需求 ID：**6.1、7.3、7.5、8.5**（4 条验收标准，落在需求 6 / 7 / 8 三组；10.5 已在 5.1 整改轮就地收口，见 §5.1 尾注）；未覆盖屏：**0 屏**

---

## 0 首部：命令、时间、原始计数

### 0.1 跑的是哪一条命令、为什么

选了根级 `pnpm test`（= `pnpm -r test`），没有跑 `node scripts/check-all.mjs`。理由：

1. **跑 check-all 会把全量套件跑第二遍**：`scripts/lib/gates.mjs` 的 `STEPS` 共 9 项，其中就有 `test: pnpm -r test` 与 `lint`。本任务要求「只跑一次」，同时又要拿到 `check-repo` 与 `lint` 的读数，所以唯一不重跑的组合是：`pnpm test` 一次 + 两道门禁单独跑。
2. **证据面要干净**：本任务的证据文件只承载「全量套件」这一件事（首行 RC 与失败清单、末行退出码）。check-all 的输出是 9 项门禁混排，`lint` / `fmt:check` / `typecheck` / `build` 的输出会一起进日志，且它自己的落盘目录是仓库根 `logs/`（`check-all.mjs:31,57`），不是 `task-back/logs/`。
3. **另外 8 项与 5.1 的证据面不重叠**：`lint`、`fmt:check`、`check:repo`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`build`。其中 `check-repo` / `lint` 按要求单独跑并写在本文件 §6（两者 `RC=0`）；`fmt:check` / `typecheck` / `build` / 另外三个 check 属提交前全量门禁，由控制器统一跑。

全量套件在本轮**只跑了一次**（`22:44:02` 起，最后一包 `dsh-git-worktree` 的 `Duration 46.22s`、日志落盘 `22:44:50`，wall-clock ≈ 48s）。首轮跑于 `22:04:25`（当时 cost-panel 2062 条）；10.5 修复后重跑为本次，读数以本次为准，首轮日志已被本次覆盖。

### 0.2 原始计数

| 项 | 读数 |
| --- | --- |
| 命令 | `pnpm test`（根级，`pnpm -r test`；NODE v24.22.2 / PNPM 11.28.5） |
| 起始 / 结束 | `2026-12-03T14:44:02Z` 起（+08:00 22:44:02）／ `14:44:50Z` 落盘（+08:00 22:44:50；最后一包 `Duration 46.22s`） |
| RC | **0** |
| 失败清单 | 无（0 个测试文件失败 / 0 条用例失败） |
| 汇总 | **9 包 / 268 个测试文件 / 5698 条用例全绿** |

| 包 | test files | tests passed |
| --- | --- | --- |
| `dsh-plugin-shared` | 23 | 323 |
| `dsh-figma-mcp` | 18 | 457 |
| `dsh-open-design-mcp` | 25 | 323 |
| `dsh-prompt-hub` | 20 | 535 |
| `dsh-open-in-editor` | 31 | 638 |
| `dsh-cost-panel` | 82 | 2065 |
| `dsh-ui-plus` | 13 | 192 |
| `dsh-session-notification` | 17 | 260 |
| `dsh-git-worktree` | 39 | 905 |
| **合计** | **268** | **5698** |

> 日志里出现的 `Error: Uncaught [Error: Objects are not valid as a React child …]`（`dsh-git-worktree` 段）是错误边界负例用例**故意打出的 jsdom stderr**，同文件 `39 files / 905 tests passed`，不计失败。汇总口径以各包的 `Test Files N passed` / `Tests N passed` 两行为准（`grep` 读数：9 行 files、9 行 tests）。

---

## 1 需求覆盖矩阵（13 组逐条）

「测试位」全部是本次实读到的用例（文件:行 + 用例名要点），不是按任务号推的；查不到断言的写「未核到」并说明查了哪里。

| 需求 ID | 验收标准摘要 | 实现位（文件:行） | 测试位（文件:行 · 用例要点） | 判定 |
| --- | --- | --- | --- | --- |
| **1** 配置落点改为按包槽 | 1.1 包详情页描述后、条目列表前 ／ 1.2 只在本包页出现一次 ／ 1.3 期间聚合 Tab 仍可用 ／ 1.4 两处同源 | `dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:81`（注册入口）、`:98-106`（注入 `plugins.bundle.config`，key=包名）；三包注册点 `cost-panel/src/client/components/settings/register.ts:79`、`open-design-mcp/src/client/components/settings/register.ts:48`、`session-notification/src/client/index.ts:286`；槽名 `shared/src/client/contracts/slot-names.ts:21` | ① `shared/tests/client/behaviors/plugins-config-slot.spec.ts:109`「槽 key 取包名、取数用 profile 条目 id、无排序字段」、`:130`「重复注册不产生第二条」、`:167`「两包不串台」；② `cost-panel/tests/client/components/settings/settings.spec.tsx:1163`（G1 落宿主按包槽）、`:1268`（G4 聚合子槽零注册+零读声明）；③ `open-design-mcp/tests/client/components/settings/register.spec.tsx:202`（注册进 bundle 槽、locale=NS、无卡序）、`:219`（同提交卸旧）；④ `session-notification/tests/client/components/settings/settings.spec.tsx:248`、`tests/client/client-inject.spec.ts:451`（G1b 聚合子槽与宿主 Tab 席位零注册）；⑤ 1.3 五包：`figma-mcp/tests/client/components/settings/register.spec.ts:65`、`git-worktree/tests/client/components/settings/settings-register.spec.tsx:230`、`open-in-editor/tests/client/client-index.spec.ts:381`、`prompt-hub/tests/client/index.spec.ts:758`、`ui-plus/tests/client/components/settings/register.spec.ts:131`（同一 harness 内「聚合侧一条 / 按包槽零」） | **满足**（1.1 的渲染位置由宿主 `PluginManagerPage.tsx:819-823` 的渲染序保证，本 spec 可判面是注册；实机截图不在 5.1 面内） |
| **2** 卡壳与注册点的职责边界 | 2.1 经宿主按包槽注册、无卡序 ／ 2.2 键名映射在注册点 ／ 2.3 用宿主字段体系 ／ 2.4 不同时给两套注入面 | `plugins-config-slot.ts:62-79`（options 只有 packageName/namespace/fields/card，无 `order`）、`:81-111`；`settings/plugin-config-page.tsx:284-289`（view 分支）、`:298-330`（把 model 派生成卡自有 props，宿主注入面不外泄） | `plugins-config-slot.spec.ts:109`（注册项无排序字段）、`:196`「包装组件 state 取自 scope，编辑只进草稿」；`plugin-config-page.spec.tsx:296`「卡只拿 state/actions/t（宿主 key 不外泄）」、`:254`「摘要只一行」、`:436`「注册入口落地的就是包装组件」；`open-design-mcp/tests/client/components/settings/register.spec.tsx:257`「宿主只给 view/t，卡经共享页拿到 state/actions」；`settings-field-row.spec.tsx:351`（宿主字段收到 `overridden:false`） | **满足**（布尔/下拉/多行的标签与说明是字段行自绘且无类，属几何面问题，记在 8.5 / D-05） |
| **3** 旧配置兼容读取 | 3.1 旧配置读得到 ／ 3.2 宿主位优先、无值回退 ／ 3.3 不删旧值 ／ 3.4 不可解析回退默认并提示 | `plugins-config-slot.ts:90`（`configForms.get(namespace)`，命名空间沿用 profile 条目 id，零搬迁）；`plugin-config-page.tsx:287`、`:307-309`（不可用 → 默认值分支）、`:338-372`（`DefaultValuesPage`）；`config-field-specs.ts:265`（`defaultValuesOf`）；`plugin-config-page.tsx:264-278`（mutate 只把编辑过的单段 op 展开成深路径，不整组清除） | `plugin-config-page.spec.tsx:347`「快照不可用不早退、按字段默认值成页+范围说明」、`:370`「注册期无 configForms 同样成页」、`:382`「不整页只读」；`cost-panel/.../settings.spec.tsx:1188`（G2 缺命名空间仍成页、按默认值）、`:1238`（G2d 已保存值 900000 覆盖默认 300000）、`:721`（W1b 复位只改草稿、全程零写入）；`session-notification/.../settings.spec.tsx:465`「复位后保存只写该行深路径 unset」 | **满足**（3.1/3.2 按「零搬迁」成立——同一命名空间下键与形态不变，没有两处取值可冲突，依据 `design.md:495`；3.2 的层间优先级由宿主 `value` 合成承担，本 spec 不重写解析） |
| **4** 每项配置带「恢复默认」 | 4.1 逐项文字按钮、标签数=按钮数 ／ 4.2 默认态禁用 ／ 4.3 偏离态可点 ／ 4.4 只改草稿 ／ 4.5 文案逐字 | `settings-field-row.tsx:499-506`（行根 + 同级复位按钮，`disabled` 由 `isDraftAtDefault` 算）；`settings-reset-button.tsx:36`（宿主 `Button` ghost/sm）、`:39`（`data-settings-reset` 计数标记）；`config-field-specs.ts:250`（`isDraftAtDefault`） | `settings-reset-button.spec.tsx:61`（文案原样、形态是宿主 ghost）、`:70`（计数标记常驻）、`:80`（默认禁用）、`:86`（偏离可点、回调一次）、`:95`（禁用点击不回调）；`settings-field-row.spec.tsx:351`、`:370`、`:409`（只读项不出按钮也不计数）、`:428`（标签数=按钮数）；`cost-panel/.../settings.spec.tsx:1390`（P1 六行字段 = 六枚按钮）、`:721`；`session-notification/.../settings.spec.tsx:417`（4=4）、`:425`（默认全禁用 / 偏离逐行可点）、`:438`（点复位只改草稿）；`open-design/.../settings-card.spec.tsx:261`（两行各一枚）、`:291`、`:298` | **满足** |
| **5** 不出现覆盖徽章 | 5.1 无「已覆盖/已更新」类徽章 ／ 5.2 无空徽章节点 ／ 5.3 只用复位启用态表达偏离 | `settings-field-row.tsx:465`（宿主字段 `overridden: false`，抑制 badges 块）、`:499`（行根不带 `data-tone` 等徽章位） | `open-design/.../settings-card.spec.tsx:341`「偏离态下字段行内不出现徽章/Tag」；`cost-panel/.../settings.spec.tsx:1414-1417`「字段行内 `[data-tone]` 零命中」；`settings-field-row.spec.tsx:351`（`overridden:false`） | **满足** |
| **6** 写入模型 | 6.1 改动先进草稿、点保存才写 ／ 6.2 底部只有「保存」、无「放弃修改」 ／ 6.3 失败文案在底部左侧、已保存值不变 | `plugin-config-page.tsx:320-330`（唯一保存行由宿主 `SettingsForm` 渲染，`onSave → actions.save`；宿主 `SettingsForm.tsx:8` 明写「不提供放弃控件」，`onDiscard` 只在卸载时调用）；`config-field-specs.ts:142`（`parseDraft` 越界不进草稿） | `plugin-config-page.spec.tsx:278`「全页只有一枚保存键、底部行来自宿主表单」、`:321`「失败文案在保存键左侧且仍只有一枚」；`cost-panel/.../settings.spec.tsx:934`「卡内没有第二枚保存/放弃键」；`open-design/.../register.spec.tsx:272`「只改原文 → 保存入参只有 `rawConfig`」；`session-notification/.../settings.spec.tsx:277`「编辑只进草稿、保存后才写一条」 | **未满足（6.1）**：成本面板实例子项（实例名 / 三窗口阈值 / 限制模式）仍即时写——`cost-panel/src/client/components/settings/config-provider-card.tsx:15-19` 自述「失焦或选中即写」，宿主 `validatePaths` 不认数组下标，数组元素接不进字段路径 ⇒ 同页两套写入模型（D-11）。6.2 / 6.3 满足 |
| **7** 两层启用开关 | 7.1 行开关与启用字段独立 ／ 7.2 保存不改启用字段 ／ 7.3 行关且启用真→禁用+就地提示 ／ 7.4 启用字段平级带说明 ／ 7.5 停用态仍可打开读值 | `open-design-mcp/src/client/components/settings/fields.ts:39`（`ENABLED_FIELD`）、`:66`（`enabledFieldSpecFor`）；`open-design-mcp-settings-card.tsx:79`、`:134`、`:159`（`pluginRowEnabled` 入参）；`session-notification/src/client/components/settings/notifications-section.tsx:89-100`（事件行 `path:[kind,'enabled']`）；`cost-panel/src/client/components/settings/config-fields.ts:43-60` | `open-design/.../parameters-section.spec.tsx:328`「行关+启用真：启用字段禁用、说明位换「先在插件列表里启用」」、`:345`、`:356`；`open-design/.../register.spec.tsx:272`（保存入参不含 enabled）、`:292`（保存后 enabled 仍 true）、`:278`（切换只交草稿）；`plugin-config-page.spec.tsx:300`「启用为假仍成页」、`:317`「`writable` 仍为真（停用不锁只读）」、`:536`「宿主不可写 → writable 假」；`cost-panel/.../settings.spec.tsx:1238`（停用态读已保存值、非启用字段可编辑）；`session-notification/.../settings.spec.tsx:523`（只读部署全禁用） | **未满足（7.3、7.5）**：两条只在组件级成立。实机里宿主 `PluginConfigViewProps` 只有 `view`/`form`、不下发行启用态（D-10 点名的 `pluginRowEnabled` 由桩喂）；行关后该包 browser half 不加载，配置节整节消失（D-01）。7.1 / 7.2 / 7.4 满足 |
| **8** 字段形态与几何统一 | 8.1 八形态封闭集 ／ 8.2 有限集合用下拉 ／ 8.3 不可编辑给原因 ／ 8.4 分组标题仅 >5 字段 ／ 8.5 几何等于宿主字段声明 ／ 8.6 标签在上 | `config-field-specs.ts:39`（八形态）、`:70-88`（规格联合类型）、`:181`（`toHostFieldSpec`）；`settings-field-row.tsx:304-380`（`nativeFieldOf`：宿主 `Switch` / 原生 `select` / `textarea`）、`:446`（`SettingsSecretField`）、`:459`（`SettingsValueField`）、`:363`（标签在控件上方） | `config-field-specs.spec.ts:87`「八形态可构造」、`:189`「数字越界返回 undefined」、`:272`/`:278`「0x / 指数不进草稿」、`:292`「文字面一律按取词键」；`settings-field-row.spec.tsx:581`/`:589`/`:602`/`:616`（数字/布尔/下拉/多行分派）、`:512`/`:522`（渲染期取词、en 不含中文）；`cost-panel/.../settings.spec.tsx:1419`（P2 分组标题 >5 才出现）、`:549`（刷新频率是下拉）；`session-notification/.../settings.spec.tsx:269`（音量是宿主数字字段）、`:289`（越界不落草稿） | **未满足（8.5）**：布尔 / 下拉 / 多行三形态由字段行直接渲染宿主 `Switch` / 原生 `select` / 标签与说明自建节点，宿主既没导出字段类也没这三种字段组件 ⇒「等于宿主字段声明」在这三形态上**无对齐对象**（D-02 / D-05）。8.1–8.4、8.6 满足 |
| **9** MCP 类配置页的三段与状态 | 9.1 三段固定 ／ 9.2 测试与状态分两行、结果只在点后 ／ 9.3 测试用草稿 ／ 9.4 失败不改配置 ／ 9.5 四档 ／ 9.6 徽章与状态点同档着色 ／ 9.7 首分句+动作 ／ 9.8 状态读数在打开/保存/启用/清除后重拉 | `open-design-mcp-settings-card.tsx:285-354`（三段 `data-config-section=parameters/verify/status`）、`:346-350`（宿主 `Tag`/`StateDot`）；`card-model.ts:95`（四档映射只再导出、不另写）、`:109`（`TIER_OF_TONE`）、`:123`（`tierOf`）、`:165`（`badgeOf`）、`:192`（`summaryOf`）；`src/routes/test.ts:140-155`（有体按草稿探测 / 无体回退 / 不可解析 400）；状态重拉四处：`open-design-mcp-settings-card.tsx:162`（挂载首拉）、`:168`（保存落定）、`:224`（启用）、`:276`（清除） | `settings-card.spec.tsx:209`（恰三段）、`:218`（按 `data-config-section` 渲染顺序真判）、`:232`（无段标题）、`:239`（按钮与状态分两行）、`:253`（未点测试无结果行）、`:390`（请求体=草稿）、`:425`（失败只更新结果区）、`:438`（状态不被测试回填）、`:618`（徽章 tone 与状态点 state 同档）、`:639`（首分句无分隔符）、`:656`（只出现四档）；`status-tone.spec.ts:162`/`:174`（五名→四档）、`:197`（每支有档）；`card-model.spec.ts:174`（POST /test 用草稿原文）、`:184`；`draft-invalid-route.spec.ts:147`（半截 JSON → 字典键、探测零调用、配置逐字段不变）、`:176`；`routes/index.spec.ts:307`（400 不改配置）、`:432`（按草稿探测）、`:459`（无体回退）；`shared/.../status-tier.spec.ts:26`（满键）、`:45`（同档同色）。**9.8 的「打开页面首拉」未核到用例**：保存 / 启用 / 清除三处有桩计数断言（`register.spec.tsx:308`、`parameters-section.spec.tsx:278`、`:305`），挂载期首拉只有实现（`open-design-mcp-settings-card.tsx:162` 的 `useEffect` → `refreshStatus()`），查了 `settings-card.spec.tsx`、`card-model.spec.ts`、`parameters-section.spec.tsx` 三处均无「挂载即拉一次」的计数断言 | **满足**（9.8 的实现四处齐备；「打开页面首拉」这一半只有实现、没有用例，已在上列标注） |
| **10** 成本面板的运行期界面 | 10.1 额度条落侧栏底槽 ／ 10.2 详情用宿主弹窗、不在配置条子树 ／ 10.3 无复位文案 ／ 10.4 命中区 ≥24×24 ／ 10.5 三档原因各自可见 ／ 10.6 状态点与徽章同档 | `cost-panel/src/client/components/panels/register.ts:90-94`（`SIDEBAR_FOOTER_ACTION_SLOT`）；`panels/instance-dialog.tsx:59`、`:284-340`（宿主 `Modal`）；`settings/add-provider-dialog.tsx:48`、`:135-216`；`panels/instance-strip-card.tsx:433-483`（整条是一个 `<button>`，命中区 250×48）、`:287-294`（非 ok 但有旧窗口位时保留窗口位**并把 reason 一并带出**）、`:327-331`（次行在同排渲染原因段） | `panels/runtime-surface.spec.tsx:122`（命中区 250×48、两轴 ≥24）、`:159`（三档各出本档文案、互不顶替）、`:185`（状态位与着色值同档）、`:272`（条上无「恢复默认」）、`:281`（详情弹层同样无）；`panels/instance-strip-card.spec.tsx:634`（S6 纯函数层：旧窗口位 + 原因时 reason 不丢）、`:651`（S7 次行：窗口位保留且原因可见）、`:670`（S8 三档原因三句不同文案）；`panels/sidebar-strip-panel.spec.tsx:638`（D4 层级交宿主 `Modal`）、`:588`（D1 详情入口）；`panels/instance-dialog.spec.tsx:664`（M1 渲染树里是宿主弹窗）、`:677`（M2 挂在配置条目里渲染、弹窗仍门户到条目之外）、`:446`（损坏段控件数 0）、`:207`（状态点取宿主 `StateDot`）；`settings.spec.tsx:1617`（A7 额度条不在配置页 DOM 子树）、`:1600`（A5 新增弹窗不在配置条子树）、`:1645`（A6 Esc/遮罩各关一次） | **满足**（10.5 于 5.1 整改轮收口：非 `ok` 且仍带上次成功窗口位时，窗口位保留而原因同排渲染，三档文案各自可见；判据 S6/S7/S8，变异复核实测「去掉原因即红」）。10.1–10.4、10.6 满足 |
| **11** 文案取自字典 | 11.1 本包文案逐条可查 ／ 11.2 未覆盖文案只限两类且以「。」结尾 ／ 11.3 不拼句 | 三包 `src/client/i18n/index.ts`（`KEY` / `zh` / `en`）；`shared/src/client/i18n/plugin-config-page-text.ts:24-`（`CONFIG_PAGE_KEY` 5 键 + 中文兜底） | 三包 `tests/client/i18n/copy-audit.spec.ts`：`cost-panel:611`（分母 94）、`:619`（94/94、en 齐备）、`:631`（扫描面口径）、`:646`（11.2 两类+句号）、`:659`（11.3 拼句数相等）；`open-design-mcp:630`（分母 59）、`:633`（59/59）、`:645`（扫描面）、`:660`（11.2）、`:673`（11.3）；`session-notification:616`（分母 25）、`:619`（25/25）、`:631`（扫描面）、`:646`（11.2）、`:659`（11.3）。框架 5 键：三包 `tests/client/i18n/config-page-keys.spec.ts:59`（5 键逐一同源）、`:69`（5×2=10 条）、`:82`（en 五句无中文） | **满足**（读数：成本面板 94/94、open-design 59/59、session-notification 25/25；框架键 5×3×2=30 条） |
| **12** 凭据遮蔽 | 12.1 命中密钥模式默认遮蔽+切换 ／ 12.2 键值集合概览只列键名 ／ 12.3 整段原文编辑器不遮蔽 | `settings-field-row.tsx:239-263`（`isCredentialShaped` 机械判据：`:242` 取值信号、`:246` 引用名分支）、`:436`（判定同时看已保存取值与草稿）、`:446`（`SettingsSecretField`）、`:392`（只读项同样遮蔽）、`:258`（仅 `kind:'text'` 参与） | `settings-field-row.spec.tsx:707`（`apiKey` 只靠字段名也遮蔽可切换）、`:720`（`tokenUsage` 走计量限定词出路）、`:727`（`fontSizeToken`）、`:734`（`secretName` 连字符仍命中）、`:741`（`apiKeyEnv` 双读法）、`:751`（`Bearer` 开头即命中）、`:758`/`:765`（多行原文不遮蔽）、`:781`（只读遮蔽+切换不触发 `onEdit`）、`:801`（机械判据表）；`cost-panel/.../settings.spec.tsx:618`（卡内无密钥/网关输入框） | **满足**（12.2 **无判面**：三包字段规格里没有键值集合类配置——成本面板为数字/有限集合/文本，open-design 为布尔+多行原文，session-notification 为数字+布尔；差异簿 §2.3 ④ 已按同口径记「符合（无判面）」） |
| **13** 随包交付的一致性 | 13.1 五处版本逐字相同（+根 `README.md` 卡头举例一位）／ 13.2 沿革性表述不被改写 | `cost-panel/src/version.ts:13`（0.13.0）、`open-design-mcp/src/version.ts:20`（0.2.0）、`session-notification/src/version.ts:13`（0.8.0）；三包 `package.json`、`README.md:3`、`docs/limits/{cost-panel.md:3, open-design-mcp.md:3, session-notification.md:3}`；根 `README.md:134`（`费用面板（CostPanel）v0.13.0`） | `cost-panel` / `session-notification` 的 `tests/version.spec.ts:17`「常量与 package.json.version 一致」、`:26`「版本字面量回归」；`open-design-mcp/tests/version.spec.ts:25`、`:34`（同构两项）+ `:38`「包 README 第 3 行为 v0.2.0」、`:44`「docs/limits 第 3 行为 v0.2.0」。**cost-panel / session-notification 的 README 与 limits 两处未核到测试**（查了 `packages/<pkg>/tests/version.spec.ts` 全文 29 行与 `tests/**` 内与版本有关的文件，只有 open-design 做了这两处读盘断言），只有人工读数 | **满足**（逐项读数：三包各 5 处逐字相同——`package.json` / `src/version.ts` / `tests/version.spec.ts` / `README.md:3`（v0.13.0 / v0.2.0 / v0.8.0）/ `docs/limits/<pkg>.md:3`（同上）；根 `README.md:134` 卡头举例 = cost-panel v0.13.0。13.2 沿革句仍在：`cost-panel/README.md:105`（v0.4.0 口径）、`:134`（v0.10.0 之前）、`docs/limits/cost-panel.md:14`（v0.4.0 新增）） |

**判定汇总**：13 组中 **满足 10 组**（1、2、3、4、5、9、10、11、12、13）、**未满足 3 组**（6、7、8，共点名 4 条 AC：6.1 / 7.3 / 7.5 / 8.5）、**未覆盖 0 组**。

> 说明一处不属 13 组 AC 的口径：spec 边界声明的「聚合配置页一律废除」（条款 `R-2-CL-CFG-1`）在本 spec 后仍不成立，但它是 `requirements.md` 引言与边界里写明的**有意中间态**（聚合 Tab 与席位模块留末批删除），不是 13 组验收标准中的任何一条，故不进矩阵、不记未满足。

---

## 2 跨任务一致性核对（7 组契约）

判据：同一契约在「实现位 / 测试位 / 文档位」三处是否同口径。发现矛盾的如实记并给归属。

| # | 契约 | 实现位 | 测试位 | 文档位 | 三处同口径？ |
| --- | --- | --- | --- | --- | --- |
| C1 | **保存入参不含启用字段** | 保存走宿主模型，只写编辑过的路径（`plugin-config-page.tsx:320-327`）；open-design 的两项规格见 `fields.ts:37-41` | `open-design/.../register.spec.tsx:272`（`ops[0].map(op=>op.path[0])` 不含 `enabled`）、`:292`（保存后 `enabled` 仍 true） | `design.md:454`（「保存只写 `rawConfig`；启用字段走同一草稿模型，保存时只写编辑过的 `enabled`」）、`requirements.md` 7.2、`tasks.md` 2.6 | ✅ 一致 |
| C2 | **测试入参 = 编辑区草稿**（缺省回退已保存配置） | `card-model.ts:174`（`runTest` 收草稿原文）；`src/routes/test.ts:140-155`（有体按草稿探测 / 无体回退 / 不可解析 400 `draft-invalid`） | `card-model.spec.ts:174`、`settings-card.spec.tsx:390`、`:405`（空草稿不发体）；`draft-invalid-route.spec.ts:147`；`routes/index.spec.ts:432`（探测桩读到的是草稿条目）、`:459`（无体回退） | `design.md:451-472`（2.11 就地补的请求体契约：形态 / 取哪一份 / 错误面 / 零写入）、`requirements.md` 9.3 | ✅ 一致（服务端半区由 2.11 补齐，客户端半区 2.6 已发） |
| C3 | **字段行传草稿文本**，`state.value` 仍是已保存叶值 | `plugin-config-page.tsx:318`/`:369`（`field()` 投影）、`settings-field-row.tsx:424-427`（控件渲染 `text ?? draftTextOf(value)`）、`:436`（遮蔽看两侧）、`:500-506`（复位按草稿判） | `settings-card.spec.tsx:362`（原文行渲染草稿）、`:371`（启用行渲染草稿）、`:377`（编辑只经 `actions.edit`）；`settings-field-row.spec.tsx:644`、`:653`、`:663`/`:669`（复位按草稿判） | `design.md:363`（两个面「不互相替代」）、差异簿 §4.2（1.7 收口的结论） | ✅ 一致 |
| C4 | **四档映射唯一来源** | `shared/src/client/components/settings/status-tier.ts:25`（`TAG_TONE_OF_TIER`）、`:37`（`DOT_STATE_OF_TIER`）；open-design `card-model.ts:95`（只再导出）、`:109`/`:123`（`TIER_OF_TONE`/`tierOf`）；cost-panel `behaviors/status-tier.ts:34`（再导出）、`:42`（读数档→四档） | `shared/.../status-tier.spec.ts:26`（两张表键集恰四档）、`:45`（灰/绿/黄/红取值）；`open-design/.../status-tone.spec.ts:180`、`settings-card.spec.tsx:618`/`:656`；`cost-panel/.../runtime-surface.spec.tsx:185` | `design.md:510-513`（五名→四档、色载体改宿主 `Tag`/`StateDot`、包内不写色值） | ✅ 一致 |
| C5 | **凭据遮蔽按草稿文本判；空值只免取值信号** | `settings-field-row.tsx:239-263`（`:242` `text !== '' && hasCredentialValueSignal(text)`；`:246` 引用名分支同门，字段名信号独立判）、`:436`（已保存与草稿任一命中即遮蔽） | `settings-field-row.spec.tsx:684`（两侧都看）、`:741`（`apiKeyEnv` 双读法）、`:801`（机械判据表） | **缺口**：条款 `R-2-CL-CFG-16`（`docs/standards/2-client-配置页形态.md:196-204`）只写「取值为空串时不进遮蔽判定」，没区分「取值信号」与「字段名信号」；差异簿 §4.1 记为**待裁定（未收口）** | ⚠️ 实现与测试同口径，**文档位缺该口径**。归属：规则面（一条只装规则修改的 spec），本 spec 不改条款 |
| C6 | **槽 key = 包名；取数命名空间 = profile 条目 id**（映射只出现一次） | `plugins-config-slot.ts:81-111`（唯一映射；注册项 `{name,key,locale}` 无 order）；三包注册点各传一对常量 | `plugins-config-slot.spec.ts:109`、`:167`（两包不串台）；`cost-panel/.../settings.spec.tsx:1268`（`locale` 写成字面量 `heavenzhen999-dsh-cost-panel`）、`open-design/.../register.spec.tsx:202`、`session-notification/.../settings.spec.tsx:248` | `design.md:487-496`（Data Models 表；「映射只在调用参数里出现一次」在 `:495`）、`tasks.md` 1.1 | ✅ 一致 |
| C7 | **字段标签数 = 复位按钮数**（只读项两边都不计） | `settings-reset-button.tsx:36` / `:39`（宿主 ghost 文字按钮 + `data-settings-reset` 计数标记）、`settings-field-row.tsx:499-506`（同级常驻）、只读分支不出按钮 | `settings-field-row.spec.tsx:409`（只读项不出按钮不计入）、`:428`（标签数=按钮数）；`cost-panel/.../settings.spec.tsx:1390`（6=6）；`session-notification/.../settings.spec.tsx:417`（4=4） | `design.md:404-410`（后置条件「标签节点与复位按钮节点数量相等，只读项两边都不计」）、`requirements.md` 4.1 | ✅ 一致 |

**不一致合计 1 处**：C5 的文档位（条款文本没写入口径），与差异簿 §4.1 的「待裁定」同源，归属规则面。其余 6 组三处同口径。

---

## 3 设计端到端对齐：design.md 的组件与契约 → 代码落点

| # | design.md 组件 / 契约 | design 位置 | 代码落点 | 判定 |
| --- | --- | --- | --- | --- |
| D1 | `registerBundleConfigPage`（一次调用完成取 scope、造 model、包组件、注册） | `design.md:281-347` | `shared/src/client/behaviors/plugins-config-slot.ts:81`（入口）、`:90`（`configForms.get`）、`:93`（`new SettingsFormModel`）、`:98`（`slots.inject`） | 落地 |
| D2 | `PluginConfigPage`（view 分支 + 注入面 → 卡自有 props） | `design.md:358-393` | `settings/plugin-config-page.tsx:284`（view 分支）、`:320`（宿主 `SettingsForm` 包卡）、`:338`（默认值回退分支） | 落地 |
| D3 | `ConfigCardState.field()` 与深路径投影（单段 op ↔ 深路径 op） | `design.md:349-357`（字段路径投影）、`:363-367`（`state.value` 与 `state.field` 两个面 / `ConfigCardState`） | `plugin-config-page.tsx:242`（`projectConfigScope`）、`:318`（`field` 投影）、`:264-278`（mutate 展开）、`config-field-specs.ts:231`（`fieldPathOf`） | 落地 |
| D4 | `SettingsFieldRow`（一行 = 宿主字段 + 常驻复位） | `design.md:396-428` | `settings/settings-field-row.tsx:380`（组件）、`:304-380`（四类控件分派）、`:499-506`（复位同级） | 落地 |
| D5 | `SettingsResetButton`（宿主 ghost 文字按钮，不内建文案） | `design.md:429-441` | `settings/settings-reset-button.tsx:36` | 落地 |
| D6 | `config-field-specs`（`isAtDefault` / `toHostFieldSpec` / `fieldPathOf` / `isDraftAtDefault` / `defaultValuesOf`） | `design.md:442-448` | `settings/config-field-specs.ts:216` / `:181` / `:231` / `:250` / `:265` | 落地 |
| D7 | `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'` 与导出面 | `design.md:128`（Directory Structure）、`:286`（Requirements 行） | `contracts/slot-names.ts:21`；`shared/src/client/index.ts:48`、`:57` | 落地 |
| D8 | 「字段规格与宿主 model 的对应」八形态表 | `design.md:497-509` | `config-field-specs.ts:39`（八形态封闭集）、`settings-field-row.tsx:304-380`（Switch / select / textarea）、`:446`/`:459`（宿主要员） | 落地（布尔/下拉/多行的**几何**无对齐对象，见 §1 需求 8 与 D-05） |
| D9 | 状态档位：五名 → 四档，色载体换宿主 `Tag`/`StateDot` | `design.md:510-513` | `shared/.../status-tier.ts:25`/`:37`；open-design `card-model.ts:109`；cost-panel `behaviors/status-tier.ts:42` | 落地 |
| D10 | `POST /api/dsh-open-design-mcp/test` 请求体契约 | `design.md:451-472` | `src/routes/test.ts:130-156` | 落地 |
| D11 | 三包注册点切槽（去 `order`、保留 `configForms`） | `design.md:154` / `:164` / `:173`（三包注册点三条 Modified Files） | `cost-panel/src/client/components/settings/register.ts:79`、`open-design-mcp/src/client/components/settings/register.ts:48`、`session-notification/src/client/index.ts:286`；三包 `inject` 均含 `configForms` | 落地 |
| D12 | 成本面板两处弹窗改宿主 `Modal`（门户到 frame 根） | `design.md:473-479` | `panels/instance-dialog.tsx:59`/`:284`、`settings/add-provider-dialog.tsx:48`/`:135` | 落地 |
| D13 | File Structure Plan 里的 `settings/settings-field-row.module.css`（标注「新」） | `design.md:134` | **不存在**：`packages/dsh-plugin-shared/src/client/components/settings/` 下只有 `settings-card-shell.module.css`；`settings-field-row.tsx` 全文零 CSS import，行根仅 `data-settings-field-row`（`:499`） | **未落地（承接：D-04）**。根因：共享包 CSS 份数被守卫钉死三份（`shell-css-consistency.spec.ts:37-54`、`classes.ts` 导出映射、`docs/limits/plugin-shared.md:5,14,18`），新增第四份属规则面 |
| D14 | 「登记三项差异」这句交付物说明 | `design.md:180` | 实际交付物是 **13 条**（`docs/todo/20261203-配置页迁移差异.md` 的 D-01–D-13，另含待裁定项） | **落地（已收口）**：5.1 整改轮已把该句改为按差异簿实况描述（首批十一项 + 逐屏追加两项 + 待裁定项），差异簿 D-13 已追加「已收口」结论 |

**设计对齐结论**：design 的组件与契约共 14 项核对，**13 项有代码落点**；**1 项未落地**（`settings-field-row.module.css`，D-04）；**0 项文档表述漂移**（D14 的「三项差异」已在 5.1 整改轮改为按差异簿实况描述）。

---

## 4 UI 门三处对齐（`ui-design-gate.md` §八：屏清单 × `_UI:` 标注 × 实现文件）

判据：每屏三列都在册即「覆盖」；任缺一列记「未覆盖（承接：…）」，且必须在 `docs/todo/20261203-配置页迁移差异.md` 有对应登记行。

| 屏 | `ui-design.md` 核对要点 | `tasks.md` 的 `_UI:` 标注（任务 → 行号） | 已改动的实现文件 | 三列结论 |
| --- | --- | --- | --- | --- |
| **SC-02** open-design-mcp · 配置页 | `ui-design.md:25-32`，核对要点 8 条（`:32`） | 1.6 → `tasks.md:58`（SC-02, SC-03, SC-07）；2.5 → `:122`；2.6 → `:135`；2.7 → `:143`；4.4 → `:246`；4.5 → `:257` | `open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`、`fields.ts`、`card-model.ts`、`card-api.ts`、`probe-result.tsx`、`parse-preview.tsx`、`src/routes/test.ts`、`src/client/i18n/index.ts` | **覆盖**。逐条：①差异（只剩 D-04 的「右侧」位未落；D-13 的组件映射行已改为共享字段行 + 宿主 `Tag`/`StateDot`）②–⑧符合（§2.1 已逐条给实现位与用例） |
| **SC-03** session-notification · 配置页 | `ui-design.md:34-41`，核对要点 6 条（`:41`） | 1.6 → `:58`；2.8 → `:154`；2.9 → `:163`；4.4 → `:246`；4.5 → `:257` | `session-notification/src/client/components/settings/notifications-section.tsx`、`src/client/index.ts`、`src/client/i18n/index.ts` | **覆盖**。6 条全符合（④ 字典命中为抽核，完整读数归 4.4：25/25） |
| **SC-07** cost-panel · 配置页 | `ui-design.md:43-50`，核对要点 7 条（`:50`） | 1.6 → `:58`；2.1 → `:80`；2.2 → `:91`；4.4 → `:246`；4.5 → `:257` | `cost-panel/src/client/components/settings/cost-panel-settings-card.tsx`、`config-fields.ts`、`config-provider-card.tsx`、`src/client/i18n/index.ts` | **覆盖**。5 条符合 + 2 条无判面（③ 本包无凭据字段；④ 本包无键值集合类配置） |
| **SC-13** cost-panel · 运行期界面 | `ui-design.md:52-59`，核对要点 5 条（`:59`） | 2.4 → `:112`；4.5 → `:257` | `cost-panel/src/client/components/panels/instance-strip-card.tsx`、`sidebar-strip-panel.tsx`、`panels/register.ts` | **覆盖**。4 条符合 + 1 条无判面（④ 本屏只有状态点、无徽章）——其中 ③ 三档原因可见由 S6/S7/S8 三柄咬住（D-12 已收口）；⑤ 图标按钮命中区由 `runtime-surface.spec.tsx:122` 判 |
| **SC-14** cost-panel · 实例详情 | `ui-design.md:61-68`，核对要点 5 条（`:68`） | 2.3 → `:102`；4.5 → `:257` | `cost-panel/src/client/components/panels/instance-dialog.tsx`（含 `.module.css`）、`settings/add-provider-dialog.tsx`、`panels/sidebar-strip-panel.tsx` | **覆盖**。5 条全符合（新增实例弹窗的落位并入本屏，其稿面缺节点已登记 D-03） |

**汇总**：5 屏全部三列在册，**未覆盖屏 0 屏、0 屏空缺**，因此本轮**没有出现 `未覆盖（承接：…）` 这一取值**，也没有「未覆盖屏但差异簿缺行」的情形——差异簿未追加新条目（追加条件不成立，理由见 §7）。

**逐屏备注（三处对齐中核到的、需要点名承接的两处）**：

1. **SC-02 第三列的契约漂移（D-13，已收口）**：`ui-design.md:31` 的组件映射原写「字段面取项目字段类一套（`cfg-*`）」「徽章与状态点取宿主 `.badge`/`.dot`」「说明块取 `.notice`」，而实现已是宿主 `Tag`/`StateDot`（`open-design-mcp-settings-card.tsx:346-350`）+ 包内 `.note`（`:306`），`cfg-*`/`.badge`/`.dot`/`.notice` 在该模块 CSS 里零命中。5.1 收尾轮由控制器就地改为「共享字段行 `SettingsFieldRow` + 宿主 `Tag`/`StateDot` + 字段行说明位」，差异簿 D-13 已追加「已收口」结论；同批把 `design.md:180` 的「登记三项差异」改为按差异簿实况描述。
2. **SC-13 第三列的实缺口（D-12，已收口）**：三档原因在「非 ok 但仍带旧窗口位」的形态下原被破折号顶掉（`instance-strip-card.tsx` 的 non-ok 分支），需求 10.5 的可见性只在不带窗口位的形态成立。5.1 整改轮改为「窗口位保留 + 原因同排渲染」（`:287-294`、`:327-331`），并补 S6/S7/S8 三条判据（`instance-strip-card.spec.tsx:634/651/670`）；变异复核实测去掉原因即红。

---

## 5 未满足项清单与结论理由

### 5.1 未满足项（4 条 AC，3 组需求）

| AC | 缺口（一句） | 承接（差异簿 / 归属） | 可否在本 spec 内闭合 |
| --- | --- | --- | --- |
| **6.1** | 成本面板实例子项（实例名 / 三窗口阈值 / 限制模式）即时写，不走草稿；同页存在两套写入模型 | **D-11**：实例是 `configProviders` 数组元素，宿主 `volatileForm` 只沿对象字典递归、`validatePaths` 不认数组下标 ⇒ 字段路径接不住 | 否。修法要动宿主（数组项寻址）或共享面的数组草稿，属规则面/上游 |
| **7.3** | 「行关且启用为真 → 启用字段禁用 + 就地提示」只在组件级（桩喂 `pluginRowEnabled`）成立；实机拿不到行启用态 | **D-10**：宿主 `PluginConfigViewProps` 只有 `view`/`form`，`PluginRowRef.enabled` 在 `plugins.detail.*` 面，三包未声明 remote | 否。需宿主在按包配置槽注入行启用态 |
| **7.5** | 「停用态仍可打开并读到已保存取值」只在组件级快照成立；实机行关后该包 browser half 不加载，配置节整节消失 | **D-01**：宿主按已注册 key 集合决定是否渲染，配置槽的生命周期要改成「行关闭后条目保留」 | 否。属宿主/上游 |
| **8.5** | 布尔 / 下拉 / 多行三形态的「几何等于宿主字段声明」无对齐对象：宿主没导出字段类，也没有这三种形态的字段组件 | **D-02 + D-05** | 否。需宿主导出字段类映射或补三种字段组件 |

> 尾注：10.5 原也在本表内（判「承接面在 spec 之外」），经 `review-5.1.md` F1 指出为误判——可达链是 `scheduler.ts:733-738` 保留上次成功窗口位、`instance-strip-card.tsx` 的 non-ok 分支丢弃 `reason`，修法就在本 spec 已改的同一文件里。5.1 整改轮已就地收口（详见 §4 备注 2、矩阵需求 10 行），故本表剩 4 条。

补充**不进 AC 未满足、但影响结论**的已知项：

- **条款口径未收口**：`R-2-CL-CFG-16` 的空值口径（差异簿 §4.1 待裁定）——实现与用例同口径，条款文本缺该口径，属规则面（见 §2 C5）。
- **契约 / 交付物文档漂移（已收口）**：`ui-design.md:31`（D-13）与 `design.md:180`（原写「三项」）已在 5.1 整改轮就地改为与实现/差异簿一致（D14 行即本条）。

### 5.2 结论为什么是 `MANUAL_VERIFY_REQUIRED`

两条理由，逐条给证据：

1. **4 条 AC 未满足，且承接面都在本 spec 之外**（上表）。它们不是「实现写错了可以当场改」的缺陷，而是「宿主注入面 / 宿主导出面 / 条款文本 / 下游 spec」的缺口。已在差异簿逐条登记、字段齐全、承接明确。本任务的结论三选一口径里，这类缺口对应的取值就是「需人工／实机核验才能判定」，不是 GO。
2. **UI 门 §八的收尾要求还没做**：`ui-design-gate.md` §八 写明「收尾含一次部署后的观感对照：插件装进宿主后按屏逐屏人工看图对照稿子，这是唯一能看到真实渲染的点，须在宣称特性完成之前做一次」。本任务是开发中的 worktree 校验，插件不在运行宿主里、没有可截图的界面，这一步无法由 5.1 完成。三处对照片只能判到结构面（组件来源、状态分支、文案字典命中、几何取值），SC-02 的「右侧」位（D-04）与 D-02/D-05 的几何面正好都落在观感对照能补、结构核对补不了的那一段。

为什么**不是 `NO-GO`**：全量套件 RC=0（268 文件 / 5698 用例全绿，含整改后 cost-panel 2065 条），`check-repo` 与 `lint` 也 RC=0；没有任何实现级回归或本 spec 内可修而未修的错误。4 条未满足项均有登记与承接，不需要在本 spec 内返工代码。

为什么**不是 `GO`**：4 条 AC 未满足（承接面在宿主/上游）+ §八 收尾观感对照未做（worktree 内不可做）。两条独立成立，任一都足以不支持 GO。

### 5.3 硬规则应用：`未覆盖屏 ⇒ MANUAL_VERIFY_REQUIRED`

- 该硬规则**本轮未触发**：三处对照表 5 屏全部三列在册，未覆盖屏 0 屏、0 屏空缺（§4）。
- 结论仍是 `MANUAL_VERIFY_REQUIRED`，依据是 §5.2 的两条，与「未覆盖屏」无关。这两件事不互相替代：0 屏空缺只说明「结构面覆盖齐全」，不等于「可判 GO」。
- 反向自证：若按「0 屏空缺 ⇒ 可 GO」推，就得同时否认 4 条 AC 未满足与 §八 未执行，与 §1 / §5.1 的证据冲突。

---

## 6 两道门禁读数

| 门禁 | 命令 | RC | 尾行 / 读数 |
| --- | --- | --- | --- |
| 仓库形态 | `node scripts/check-repo.mjs` | **0** | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| 静态检查 | `pnpm lint`（`oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`） | **0** | 除命令行回显外**零诊断**（`--deny-warnings` 下零条目） |

两道门禁在**本次全量套件跑完之后**执行；此后再无对 `src/**` / `tests/**` / `scripts/**` 的改动（整改轮对模型与用例的改动都发生在这次重跑之前，见 §7）。这一条满足 5.2 要的「证据产生之后代码无改动」。

---

## 7 边界声明

- **新增**：`.kiro/specs/20261203-config-migration-foundation/task-back/validate-full.md`（本文件）、同目录 `logs/validate-full.log`（749 行；`git check-ignore -v` 读数 = `.git/info/exclude:11:logs/`，即该 `logs/` 目录被本地排除、不入库，读数已写进本文件 §0.2 / §6）。
- **本轮（评审后整改轮）改了什么**：① `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx`（10.5：非 ok 且带旧窗口位时保留原因）；② `packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx`（S6/S7/S8 三条判据）；③ `.kiro/specs/20261203-config-migration-foundation/ui-design.md:31` 与 `design.md:180`（契约行与差异条目数的表述收口，spec 内文档面）；④ 差异簿 D-12 / D-13 追加「已收口」结论。**未改**：`scripts/**`、`docs/standards/**`、`docs/limits/**`、`tasks.md`（勾选由控制器打）。
- **差异簿未追加条目的理由**：追加的触发条件是「发现未覆盖屏但差异簿没有对应条目」。本轮未覆盖屏为 0；4 条未满足 AC 分别已有 D-11 / D-10 / D-01 / D-02+D-05 的登记行，条款口径落在差异簿 §4.1（D-12 已收口，行仍在）。没有「无主」的缺口需要新开编号，故不改差异簿（避免同义重复条目）。
- **未提交、未推送、未建分支**；未回退既有两个未推送提交（`aed525a0`、`ed7cdb81`）。
- **测试位核不到的如实标注**：需求 13 的 `cost-panel` / `session-notification` 两包 README 与 `docs/limits` 两处**未核到断言**（查了 `packages/<pkg>/tests/version.spec.ts` 全文 29 行与 `tests/**` 中与版本相关的文件，只有 `open-design-mcp` 的 `version.spec.ts:38`/`:44` 做了读盘断言），这两处以人工读数入矩阵。
