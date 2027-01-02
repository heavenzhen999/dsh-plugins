# N-04 逐项审计（2027-01-01）

只读审计记录：本文件不改标准、台账、旧档、共享限制与代码。结论标签只取「已被现行条款吸收」「已被后续规格撤回或取代」「仍有效但遗漏」三类；每行给可追溯证据指针（文件 + 行号 / 用例名 / 命令 / 规格编号）与本 spec 的处置或移交。行号取自审计时点的当前树。

2027-01-01 状态：七项结论与 N-11 例外核对均已落地——任务 5（三条条款）与任务 6（总台账、三份旧档注记、共享限制登记）的处置在下列各节标为「已」；审计结论与证据本身未改。

## 1 结论速览

| # | N-04 旧事项（出处） | 结论 | 本 spec 处置 / 移交 |
| --- | --- | --- | --- |
| 1 | `R-CONFIG-SECTION-ORDER` 的迁移占位与拆分 | 仍有效但遗漏 | 任务 5 已按现行两段重写条款（需求 4.1–4.5） |
| 2 | 参数 → 验证 → 状态三段与独立状态段 | 已被后续规格撤回或取代 | 不恢复旧三段；任务 5 已在条款写明取代历史，任务 6 已记入台账 §5.2 |
| 3 | 启用字段的结构、假态文案与负例 | 仍有效但遗漏（结构面已由现行条款吸收） | 任务 2.1 / 2.2 已补齐文案与用例；任务 5 已更新立据核查与负例字段 |
| 4 | 测试与保存的取值来源 | 已被现行条款吸收 | 引用 `R-CONFIG-TEST-SAVE-SOURCE` 两支与 open-design 的取数实现及用例；任务 5 已核引用（需求 4.5） |
| 5 | 配置页文案拼接 | 仍有效但遗漏（open-design 已修，条款面未闭合） | 任务 2.3 已修实现与测试；`R-CONFIG-NO-STRING-CONCAT` 占位与自动化移交规则 03 |
| 6 | 图标按钮命中区 | 仍有效但遗漏（实现面已满足，条款面未闭合） | 实现证据入账；`R-CONFIG-ICON-HIT-AREA` 正文与自动化移交规则 03 |
| 7 | 「保存 / 启用 / 清除后重拉」 | 已被后续规格撤回或取代 | 不写成现行普遍要求；任务 5 已在条款写明，任务 6 已在旧承接簿追加日期化注记 |

## 2 逐项证据

### 2.1 `R-CONFIG-SECTION-ORDER` 的迁移占位与拆分

- 旧口径（占位现状）：`docs/standards/08-配置页.md:397` 写「迁移自旧条款 `R-2-CL-CFG-19`……拆分细则待逐条整理」，`:401` 判定方式为「人工判定。按本原子角度执行；原判定步骤与读数暂见归档条款，待拆分后改为独立判据」，`:403` 负例复验为「未复核——拆分迁移」。
- 现行事实：两条要求由两份后续规格落成——段序与状态承载见 `.kiro/specs/20261215-config-page-form-revision/requirements.md:21-30`（需求 2：状态落在操作行描述行，不另起一行、不显示独立徽章），容器与分隔线见 `.kiro/specs/20261219-config-page-panel-refine/requirements.md:41-44`。
- 证据：`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx:79,97` 两段 `data-config-section="params"` / `"verify"`；`packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx:108,124` 两段 `"parameters"` / `"verify"`；用例 `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:342-354`（`describe('段序与结构：参数段 → 验证段（无提示块）')`，`:350` 断言段清单为 `['params','verify']`、`:351` 断言无 `status` 段）；负例 `task-back/negative-checks.md:31-44`（注入第三段 `status` 后 `RC=1`，实测 `['parameters','verify','status']` 对期望 `['parameters','verify']`）。
- 结论：**仍有效但遗漏**——占位状态本身未被任何现行条款收口，且归档指针 `docs/standards.archive/2-client-配置页形态.md` 在当前树不可达（`git ls-files | grep standards.archive` → 0 命中），无法据归档补细则。
- 处置：任务 5 已以现行两段口径重写本条（段数、段名、顺序、不判边界、旧三段取代历史、负例复验依据 `negative-checks.md`），需求 4.1–4.5。不反向改代码。

### 2.2 参数 → 验证 → 状态三段与独立状态段

- 旧口径：`docs/todo/20261026-规范落地差距.md:338-343`——标准值为「参数 → 验证 → 状态三段，状态段带四档徽章与说明句」，现状为「`dsh-open-design-mcp` 的展开态顺序是 状态 → 参数 → 验证……`dsh-figma-mcp` 的状态段只有一行纯文本、无徽章与状态点」。
- 被取代的依据：`.kiro/specs/20261215-config-page-form-revision/requirements.md:21-30` 需求 2 逐条要求「以一条操作行呈现：左侧为「连接测试」标题与一行状态描述（圆点加状态句），右侧为「测试」按钮」「不在操作行之外另起一行显示连接状态，也不显示独立的状态徽章」。
- 证据（现行实现只有两段，无状态段）：见 2.1 的实现行号与 `settings-card.spec.tsx:342-354`；另有 `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:632`（`it('各类读数各渲染一次：描述行状态句与状态点档位一致，无独立状态段 / 徽章 / Tag')`）与 `:609`（测试结果不被状态读数刷新覆盖）。
- 结论：**已被后续规格撤回或取代**。旧三段的第三段（独立状态段）由 20261215 的「操作行描述行」口径取代；不恢复。状态档位与其说明句的文案约束仍由 `R-CONFIG-STATUS-ACTION`（`docs/standards/08-配置页.md:444-463`）承担，不属本条处理面。
- 处置：本 spec 只在新条款里写明「两段为现行口径、旧三段与独立状态段已被取代」，并已由任务 6 记入总台账 §5.2；不重写 `R-CONFIG-STATUS-ACTION`。

### 2.3 启用字段的结构、假态文案与负例

- 旧口径：`docs/todo/20261026-规范落地差距.md:298-302`——现状为「`dsh-open-design-mcp` 保存时写死 `enabled: true`……把启用开关与「保存」「测试」放进同一 `.row`……`dsh-figma-mcp` 的启用说明混「桥进程」「注册工具」两面语义」。
- 结构面已由现行条款吸收：`docs/standards/08-配置页.md:166-174`（`R-CONFIG-ENABLE-GATES`）已写明「保存不替用户改写启用字段」「启用字段与其他配置项平级：同形态、同层级、带标签与说明文案，不混进底部操作行或按钮行」，并有立据核查 `:184-195`。
- 文案与负例面由本 spec 补齐（已完成）：figma `packages/dsh-figma-mcp/src/client/i18n/index.ts:63` 的 `hintEnabledOff`（「关闭后本包的工具未注册给模型；打开启用字段并保存后恢复。」）、open-design `packages/dsh-open-design-mcp/src/client/i18n/index.ts:112` 同类键、ui-plus `packages/dsh-ui-plus/src/client/i18n/index.ts:39` 的 `enabledOffHint`；用例 `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:436-486`（常态 / 假态 / 按草稿切换 / 去空白，含 `:452`、`:457`、`:469`）、`packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx:186-250`、`packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts:138`；负例 `task-back/negative-checks.md:14-29`（注入常量 `enabled: true` 后 `RC=1`，输出含 `R-CONFIG-ENABLE-GATES`、`enabled`、草稿 `false`）。
- 结论：**仍有效但遗漏**，且缺口只余条款面——`docs/standards/08-配置页.md:184-195` 的立据核查仍写「2026-12-04 未核过」，`:190` 的旁证「`grep -rn '工具未注册' packages scripts` → 0 行」已被现行字典证伪（同一命令现为 10 行，落在 figma / open-design / ui-plus 三个包），`:182` 的负例复验仍记「未复核」。
- 处置：任务 2.1 / 2.2 已完成实现与用例；任务 5 已依 `task-back/negative-checks.md` 与现行字典读数更新立据核查（正例指到 `hintEnabledOff`）与负例复验字段（日期、注入点、失败结论、撤销后回归）。条款行为要求不变（需求 2.5）。

### 2.4 测试与保存的取值来源

- 旧口径：`docs/todo/20261026-规范落地差距.md:328-332`——现状为「`dsh-open-design-mcp` 的 `postTest()` 无入参、不发请求体……草稿不参与测试」。
- 现行条款：`docs/standards/08-配置页.md:481-494`（`R-CONFIG-TEST-SAVE-SOURCE`）分「编辑区型 / 自动读取型」两支，并要求自动读取型「点「测试」时以当场重新读取的最新配置发起测试」「点「保存」时先重新读取最新配置」。
- 证据（实现）：`packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts:2`（模块头注写明「测试前读取与保存前读取各自调用一次 `postDetect`，不新增路由」）、`:23,25`（`postTest(body?: string)` 已带请求体）、`packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts:153`（测试前 `await api.postDetect()`）、`packages/dsh-open-design-mcp/src/client/components/settings/register.ts:33-38`（`prepareSaveOf` 内先 `await api.postDetect()` 再交保存）。
- 证据（用例）：`packages/dsh-open-design-mcp/tests/client/components/settings/card-model.spec.ts:214`（`it('测试成功路径：postDetect 一次 → postTest 一次，请求体为最新配置格式化体，不是已保存草稿')`）、`packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx:320`（`it('保存前重读最新配置：detect 一次、宿主写入一次，rawConfig 写入最新配置格式化体')`）、`packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:429`。
- 结论：**已被现行条款吸收**。两支的取值来源在条款、实现与测试三处表述一致；本条不再有缺口。该条 `:503-505` 的负例复验仍记「未复核」，属 N-06（负例复核字段与元检查）的范围，不算本项的遗漏。
- 处置：无需新增实现；任务 5 已按需求 4.5 核对引用一致性（`R-CONFIG-SECTION-ORDER` 的「不判测试文案与段序」等交叉引用不得与之矛盾）。

### 2.5 配置页文案拼接

- 旧口径：`docs/todo/20261026-规范落地差距.md:333-337`——现状为「`settings-card.tsx:156` 以模板串把 `translate(KEY.errorPrefix)` 与 `transportError` 拼成一句」；条款面为 `docs/standards/08-配置页.md:297-305`（`R-CONFIG-NO-STRING-CONCAT`，仍是「拆分细则待逐条整理」占位，`:305` 负例「未复核」）。
- 本 spec 已修的部分（任务 2.3）：`packages/dsh-open-design-mcp/src/client/components/settings/connection-view.ts:56` 改为按 `probe.timedOut` 二选一取单条模板（`KEY.testFailedTimeoutSentence` / `KEY.testFailedSentence`，只做占位符填充）；字典 `packages/dsh-open-design-mcp/src/client/i18n/index.ts:122-123`（中）与 `:179-180`（英）；旧拼接键已删——`grep -rn 'MIDDLE_DOT' packages/dsh-open-design-mcp/src` → 0 命中，`connection-view.spec.ts:244-257` 逐键断言 `testFailedTitle` / `testFailedBody` / `testTimedOut` 已不在 `KEY` 内；用例 `packages/dsh-open-design-mcp/tests/client/components/settings/connection-view.spec.ts:166,175`（两条模板各自的占位符逐字断言）、`packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts:148-157`、`packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:540`。
- 结论：**仍有效但遗漏**，缺口只在条款面——`R-CONFIG-NO-STRING-CONCAT` 的条款正文、判定方式与自动化仍是迁移占位，本 spec 不改它（`design.md` 的 Out of Boundary 已列 `R-CONFIG-NO-STRING-CONCAT` 的迁移占位与负例）。
- 另：`docs/standards/08-配置页.md:449` 与 `:477` 的 `R-CONFIG-STATUS-ACTION` 立据核查仍引用已删键 `testFailedBody`（`grep -n 'testFailedBody' docs/standards/08-配置页.md` → 恰两处）。此处为用户已授权的任务 5 最小同步范围：只改这两处键名引用为现行 `testFailedSentence` / `testFailedTimeoutSentence` 口径，不改该条判定语义、不扩散到其他条款。
- 处置：实现与用例已闭合；条款占位与自动化移交规则 03；两处旧键引用已由任务 5 受权最小同步。

### 2.6 图标按钮命中区

- 旧口径：`docs/todo/20261026-规范落地差距.md:349-353`——现状为「会话徽章的复制按钮 `.badgeCopy` 只有 `padding: 0`、无宽高声明，按声明几何算 0 + 0 + 12 = 12」。
- 现行实现已满足：`packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:207-213`（`.badgeCopy` 明写 `width: 24px`、`height: 24px`、`padding: 0`）；该角度另有跨包用例如 `packages/dsh-cost-panel/tests/client/components/panels/runtime-surface.spec.tsx:96-114`（`describe('runtime-surface · 命中区（需求 10.4）')`，`it('H1 侧栏条与空态按钮的命中区：宽跟随槽位、高取设计变量 48，且两轴都不小于 24')`）。注意：`.badgeCopy` 本身没有专项命中区用例，`worktree-badge` 侧的用例只钉 `flex: none` 布局契约（`packages/dsh-git-worktree/tests/client/components/badge/badge.spec.tsx:641-649`）。
- 条款面仍是迁移占位：`docs/standards/08-配置页.md:264-272`（`R-CONFIG-ICON-HIT-AREA`）——`:266` 「拆分细则待逐条整理」、`:270` 「待拆分后改为独立判据」、`:272` 负例「未复核」。
- 结论：**仍有效但遗漏**，且只遗留在条款与自动化面；旧代码差距已由现行实现修复。
- 处置：本 spec 只记录上述实现证据，不重写该条款；其条款正文、判定方式与负例自动化明确登记为范围外挂账，承接为规则 03（N-05 机械判定面 / N-06 负例复核），并已在任务 6 的总台账 §4.6 与相关计数中写明不属于本 spec 的遗漏。

### 2.7 「保存 / 启用 / 清除后重拉」

- 旧口径：`docs/todo/20261205-配置页迁移中间批承接.md:56`——「`R-CONFIG-SECTION-ORDER` 的「保存 / 启用 / 清除后重拉」子句仍未满足（卡内没有保存信号，宿主持有）」；同源的旧读数见 `docs/todo/20261026-规范落地差距.md:340`（「且只在挂载时拉一次读数，保存 / 启用 / 清除后不回拉」）。
- 被取代的依据：「重拉」这条旧要求的载体是独立状态段与卡内自持保存信号，两处都已不存在——独立状态段由 `.kiro/specs/20261215-config-page-form-revision/requirements.md:21-30` 取消（状态改由操作行描述行承载），保存入口只由宿主 `SettingsForm` 承担（`docs/standards/08-配置页.md:511-517` 的 `R-CONFIG-WRITE-MODEL`）。
- 现行事实（仅作实现记录，不作现行普遍要求）：
  - open-design 确有「挂载拉一次 + 保存落定后重拉 + 切启用位重拉」三处——`packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx:54-56`（挂载）、`:58-63`（`saving` 由真转假后 `refreshStatus`）、`:90-93`（切启用位后 `refreshStatus`，只交草稿、不写盘）。
  - figma 只「挂载拉一次」（`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx:43-50`）与「探测后重拉」（同文件 `:52-62`），没有保存后重拉通道。
  - 不存在「清除」配置入口，现行判据是按钮集合断言（`packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:664`：`it('无 chevron、「查看」按钮与面包屑；卡内按钮只有复位键与「测试」')`）；旁证 `grep -rn '清除' packages/*/src/client` → 27 行，逐条看为「清除保存读取失败态」的注释（如 `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx:49,99`、`save-gate.ts:2`）、复位语义的注释（`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts:128`）与 `dsh-git-worktree` 的记录删除文案，无一为配置页「清除配置」入口。
- 结论：**已被后续规格撤回或取代**。作为普遍要求不成立（无独立状态段、无清除入口、figma 无保存信号）；open-design 的三处刷新是现行实现事实，不写成跨包要求。
- 处置：任务 5 已在 `R-CONFIG-SECTION-ORDER` 写明「重拉」被取代的依据与不再作为现行普遍引用；任务 6 已在 `20261205-配置页迁移中间批承接.md` §2 该条追加日期化注记（保留原句），不复活旧要求。

## 3 N-11 当前例外核对

| 核对项 | 现状 | 证据 |
| --- | --- | --- |
| 全仓无 `plugins.row.config` 注册或常量 | 无 | `grep -rn 'plugins.row.config' packages --include=*.ts --include=*.tsx`（排除 `lib/`）→ 0 命中；全仓检索（含 md）命中只在 `docs/**` 与 `.kiro/specs/**` 的论述文字 |
| 共享注册器只有整包槽 | 是 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:8` 只导出 `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'`（12 条常量中无行槽）；`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:60,72` 的 `registerBundleConfigPage` 只 `inject(PLUGINS_BUNDLE_CONFIG_SLOT, …)` |
| `SettingsFieldRow` 无 `idPrefix` | 是 | `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:226`（`const controlId = spec.field`，DOM id 直接取字段名）；`grep -rn 'idPrefix' packages/*/src` 的唯一命中是 `dsh-session-notification` 自己的 `quiet-hours-editor.tsx:70` 组件入参，与字段行无关 |
| 共享限制档是否已登记该缺口 | 审计时未登记；任务 6 已登记 | 审计时读数：`docs/limits/plugin-shared.md:47-53` 的「已知功能缺口」四条为消费包不必自带 CSS（`:49`）、`Switch` 不导出（`:51`）、`exports` 仅两条（`:52`）、字段类运行期借用（`:53`），无行槽注册分支 / `idPrefix` 条目。任务 6 登记后该节为五条：N-11 条目占 `:52`，原 `exports`、字段类两条顺移到 `:53`、`:54` |
| 旧档对该缺口的建议 | 建议补 `idPrefix`，与本次裁决不同 | `docs/todo/20261203-配置页迁移差异.md:55-62`（D-06）写明「字段行补 `idPrefix` 入参……由紧随的迁移 spec 或本 spec 末批落地」，同时记录「`grep -rn 'plugins.row.config' packages/*/src` → 零命中，冲突目前不可达」 |

- 结论：现行 `R-CONFIG-SLOT-BUNDLE`（`docs/standards/08-配置页.md:423-440`）把行槽与 key 形态写成无条件要求，与「仓内无行槽消费方」的现行事实不符，属**仍有效但遗漏**（条款条件化缺失 + 例外未登记），不属新增能力。
- 处置：任务 5 已把该条的行槽要求改为「存在单行配置需求时适用」并写明当前例外与未来补齐门槛（需求 5.1–5.5）；任务 6 已在 `docs/limits/plugin-shared.md` 的「已知功能缺口」新增不提供 `plugins.row.config` 注册分支与 `SettingsFieldRow.idPrefix` 的登记，并已在 D-06 末尾追加日期化注记（当前无单行需求、不补 `idPrefix`），不删改历史正文。

## 4 移交规则 03 的范围外挂账

下列事项在本 spec 边界外，明确不以「删除历史记录或制造门禁绿灯」代替结论；承接为规则 03（`design.md` Out of Boundary 与需求 6.5、6.4 的依据）。

| 事项 | 现状证据 | 移交 |
| --- | --- | --- |
| `R-CONFIG-ICON-HIT-AREA` 的条款正文 / 判定方式 / 负例自动化 | `docs/standards/08-配置页.md:264-272` 全为迁移占位 | 规则 03（N-05 机械判定面、N-06 负例复核字段） |
| `R-CONFIG-NO-STRING-CONCAT` 的自动化 | 同文件 `:297-305` 迁移占位；实现面已由本 spec 任务 2.3 修复 | 规则 03 |
| 其余仍在占位的 `R-CONFIG-*` 条款（共 11 条写「拆分细则待逐条整理」） | `grep -c '拆分细则待逐条整理' docs/standards/08-配置页.md` → 11，行号 `156 201 213 225 237 266 299 361 373 385 397`；本 spec 只关闭其中 `:397`（`R-CONFIG-SECTION-ORDER`） | 规则 03 |
| `R-CONFIG-SLOT-BUNDLE` 的负例复验字段仍记「未复核」 | `docs/standards/08-配置页.md:438-440` | 本 spec 任务 5 改写负例措辞与判定方式（需求 5.3）；实测注入不属于本 spec |
| N-05 / N-06 / N-15 三项规则面 | `requirements.md:10` 的范围外清单 | 后续批次 |

本 spec 的闭合面是：`R-CONFIG-SECTION-ORDER` 的现行化、`R-CONFIG-SLOT-BUNDLE` 的条件化、`R-CONFIG-ENABLE-GATES` 的证据更新，加 open-design 失败句整改与两条负例记录；其余 `R-CONFIG-*` 占位与自动化不在此列。

## 5 审计时发现的其他事实（不作为本 spec 结论）

- 归档指针不可达：`docs/standards/08-配置页.md:397`、`docs/standards/09-设计稿.md:36`、`docs/standards/README.md:3` 均指向 `docs/standards.archive/`，而 `git ls-files | grep standards.archive` → 0 命中，当前树内无该目录。因此「据归档补齐拆分细则」在本 spec 不成立，占位只能按现行实现/用例现行化（2.1 已按此处置）。
- 段名在两包并不逐字相同：figma 为 `params` / `verify`，open-design 为 `parameters` / `verify`（`design.md` 的简介写作 `params → verify`）。任务 5 写条款时须按两包实际取值表述，不应把段名字面量写成跨包唯一值。
- `R-CONFIG-ENABLE-GATES` 的立据核查（`:184-195`）除 2.3 已列的过期读数外，还记录「说明位机制已有……该字典值为「开启后把 Open Design 的 MCP 工具注册给模型……」」——该取值来自 2.2 整改前的 `hintEnabled`，现行假态位取 `hintEnabledOff`（`packages/dsh-open-design-mcp/src/client/i18n/index.ts:112`）。

## 6 复核方式

只读复核，供任务 5 / 6 与收尾复用（输出门：命令输出落盘，只回退出码与尾部）：

```sh
# 仓库根
git ls-files | grep -c standards.archive; grep -rn 'plugins.row.config' packages --include=*.ts --include=*.tsx | grep -vc '/lib/'; grep -c '拆分细则待逐条整理' docs/standards/08-配置页.md; grep -rn '工具未注册' packages scripts | wc -l; grep -rn '清除' packages/*/src/client | wc -l
```

- 已由本审计实测的读数：`standards.archive` 0 命中、`plugins.row.config` 在 `packages/**/*.ts(x)` 0 命中、`拆分细则待逐条整理` 11 条、`工具未注册` 10 行、`清除` 27 行（构成见 2.7）。
- 用例侧读数取自本文件第 2、3 节的用例名与行号；本任务未重跑包测试（文档审计任务，不改代码），测试结论沿用 `task-back/negative-checks.md:20,50` 的实测读数（注入前基线 `24 files / 303 tests`、`RC=0`；撤销后回归同读数）。
