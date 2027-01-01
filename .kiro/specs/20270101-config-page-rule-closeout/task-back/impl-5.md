---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.md
---

## 变更摘要

- 只改 `docs/standards/08-配置页.md` 一个文件（另加本回执）：`R-CONFIG-ENABLE-GATES` 的负例复验与立据核查、`R-CONFIG-SECTION-ORDER` 整条重写、`R-CONFIG-SLOT-BUNDLE` 条件化与判定/负例措辞、`R-CONFIG-STATUS-ACTION` 两处失效引用（用户明确授权的范围扩展）。
- 三条条款的**条款正文行为要求**（ENABLE-GATES）与其余条款正文未动；SECTION-ORDER 的旧三段与「保存/启用/清除后重拉」只以 `R-CONFIG-SECTION-ORDER′` 修订括注保留原口径。
- 两包参数段属性名按实际分别书写（figma `params`、open-design `parameters`），并在立据核查里显式记为按需求 4.2 对规格 design 字面量的展开，不是静默替换；未改代码统一段名。
- 检索：`拆分细则待逐条整理` 11 → 10（只关 SECTION-ORDER 一条）；`testFailedBody` 2 → 0；三段/双槽/「仓内尚无按包配置页」在本文件只剩原口径括注与两条待移交的别条款旧读数，详见 §5。
- 门禁：`pnpm check:docs` RC=0、`pnpm check:gov` RC=0；两包测试为立据读数各实跑一次（figma 494、open-design 303，均 RC=0）。未跑 `pnpm check:all`（收尾专用），未提交 git，未改 `tasks.md`。

## 证据明细

### 1 改动条款与关键文本（行号取改后当前树）

| 条款 | 位置 | 改动 |
| --- | --- | --- |
| `R-CONFIG-ENABLE-GATES` | `docs/standards/08-配置页.md:182` | 负例复验：`未复核` → `已复核（2027-01-01）`，写注入点（共享 `plugin-config-page.tsx` 的 `FormConfigPage.onSave`，254–275 行，`actions.save()` 前新增 `actions.edit('enabled', 'true')`）、实际失败（RC=1、`1 failed \| 302 passed (303)`，消息含条款号 + `enabled` + 草稿 `false` + 实际常量 `true`）、撤销方式与撤销后回归（RC=0、24 files/303 tests）、原示例位置失效的适配理由、证据指针 `task-back/negative-checks.md` |
| 同上 | `:184-188` | 立据核查整体替换：旧「2026-12-04 未核过」+ 配置源 awk 记录 + 「文案仍无实现面/重放 ⑤ 不符」全删；改为 2027-01-01 三包实测（ui-plus 既有 `enabledOffHint` `:39` + 选键 `settings-card.tsx:33`；figma `hintEnabledOff` `i18n:63` + `enabledFieldSpecFor` `fields.ts:24-26` + 用例 `settings-card.spec.tsx:449-476`、英文 `:701`；open-design `i18n:112` + `fields.ts:42-46` + 用例 `parameters-section.spec.tsx:186-250`）、文案检索 10 行、两包测试读数，并注明判定方式 ①②③ 各自载体与「① 第一轮无独立用例」这一残余（不写成已重放） |
| `R-CONFIG-SECTION-ORDER` | `:388-400` | 整条重写：条款（MCP 类范围=有连接测试操作行的插件配置页、当前 figma/open-design；恰两段=参数段→验证段；参数段配置项与 open-design 隐藏 `rawConfig` 不计；验证段恰一条 `split` 操作行含标题/带状态点状态句的描述行/唯一「测试」按钮；两包段属性值分写；宿主底部保存行不计；非 MCP 不判；六条违规形态）+ `R-CONFIG-SECTION-ORDER′` 修订括注（旧三段、独立状态段、旧「清除」入口、「保存/启用/清除后重拉」被 `20261215`/`20261219` 取代；open-design 刷新仅为该包现行实现事实）+ 派生约束（段/行取值口径、不判边界与三处相邻条款分工）+ 判定方式（`[data-config-section]` 数量与顺序、`status` 段 0、`[data-action-row-variant="split"]` 1 条、`[data-settings-field-row]` ≥1 + 两包具名用例行号）+ 负例复验（2027-01-01 注入第三段 `status`、RC=1、实测 `['parameters','verify','status']`、撤销后 RC=0、figma 侧同口径断言 350–354）+ 立据核查（两包段位行号、`SECTION_ATTR` 定义 `:30`、两包测试读数、`params`/`parameters` 展开说明） |
| `R-CONFIG-SLOT-BUNDLE` | `:422-426` | 条款：整包槽无条件适用（key 取包名、不得双槽并存、只在包详情页一级呈现、无第二层入口）；`plugins.row.config`、其注册器与 `SettingsFieldRow.idPrefix` 收窄为「存在单行配置需求时适用」；写明当前无单行需求、不提供 `PLUGINS_ROW_CONFIG_SLOT`/行槽注册分支/`idPrefix` 三项已登记例外（指向 `docs/limits/plugin-shared.md` 的「已知功能缺口（不修的理由）」）、不得据此判现存整包页违规；首个单行需求的补齐门槛（key `<包名>#<行 id>` + 字段 id 唯一性能力及验证）；违规形态同步条件化；保留两条旧 `R-CONFIG-SLOT-BUNDLE′` 原口径注释并新增第三条记录本次收窄 |
| 同上 | `:430-431` | 判定方式：删「当前无对象可判：仓内尚无按包配置页」，改为「行槽注册/`PLUGINS_ROW_CONFIG_SLOT`/`idPrefix` 各 0 命中为当前预期读数、不算违规」并点名现存整包配置页所在包 |
| 同上 | `:433-434` | 负例复验措辞：注入目标改为「整包槽之外的槽名 + 整包槽 key 写成 `<包名>#<行 id>`」，并写明本条仍待重放、行槽负例待能力补齐后再补 |
| `R-CONFIG-STATUS-ACTION` | `:443`、`:470-471` | 仅引用/例子/行号同步（授权扩展，见 §2）：`testFailedBody` → `testFailedSentence`/`testFailedTimeoutSentence`；`open-design` `testRunningTitle` `:114` → `:120`、`testFail` figma `:74` → `:69`、旧 `testFailedBody` `:119` → `testFailedSentence :122` 与超时支 `:123`，并换成现行词典原文。条款与判定语义、负例复验、派生约束一字未改 |

未改：`R-CONFIG-ACTION-WORDS`、`R-CONFIG-CARD-ORDER`、`R-CONFIG-CARD-REGISTER`、`R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-CUSTOM-COPY`、`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-COPY-DICTIONARY` 及其余条款正文；文档标题、`**条款**`/`**派生约束**`/`**范围**`/`**判定方式**`/`**负例复验**`/`**立据核查**` 结构与条款间 `---` 分隔线保持原样。

### 2 授权扩展记录（`R-CONFIG-STATUS-ACTION` 两处引用）

- 授权来源：用户明确原话「允许顺带把 R-CONFIG-STATUS-ACTION 里这两处引用同步成现行键/文案（或删掉失效例子并校正行号），只改引用、不改该条款的判定语义」，由控制器写入本次任务派发文本（`task-back/review-4.md` 的 Finding 1 曾指出该授权在 spec 内无书面记录，故在此登记以补足可追溯性）。
- 事实面：本 spec 任务 2.3 删除了 open-design 的 `testFailedTitle`/`testFailedBody`/`testTimedOut` 三键（`grep -rn 'testFailedBody' docs` 由 2 命中降为 0），旧条款例句因此失效；岔开不改会让标准引用一个仓内不存在的键。
- 改动边界：只改这两处（`:443`、`:470-471`）的键名、例句文本与行号；同句内的 `testRunningTitle :114→:120`、`testFail figma :74→:69` 属同一句的行号校正，一并记录以免看起来像未经声明的额外改动。
- 未处理（留给后续批次，见 §5）：该条款 `立据核查` 里 `statusIdleHint`…`statusFailedHint` 的 `open-design i18n :92-97` 与 figma `:75-82` 整体已偏移（现分别为 `:97` 起与 `:70` 起），不在本次授权范围，未改。

### 3 检索确认（范围：`docs/standards`、`docs/limits`、`docs/门禁规范.md`、`.repo-lint.yaml`，只改 `08-配置页.md`）

| 检查项 | 命令 | 改前 | 改后 |
| --- | --- | --- | --- |
| 迁移占位 | `grep -c '拆分细则待逐条整理' docs/standards/08-配置页.md` | 11 | 10（只关 `R-CONFIG-SECTION-ORDER` 一条，其余 10 条按审计留给规则 03） |
| 失效键 | `grep -rn 'testFailedBody' docs \| wc -l` | 2 | 0 |
| 「三段」现行要求 | `grep -rn '三段' <范围>` | — | 5 命中，均非现行要求：`:8`、`:390` 为「原口径/已被取代」括注，`:345` 是 `R-CONFIG-RESET-DRAFT` 判定步骤的「分三段」（与段落结构无关），`:398` 是负例注入描述（「使段清单变为三段」），`docs/limits/figma-mcp.md:24` 为「三段式」拼接描述 |
| 双槽必填句 | `grep -rn '双槽' <范围>` | 1（`R-CONFIG-SLOT-BUNDLE` 判定方式） | 1（`:431`「同一配置项双槽并存零处」，为禁止并存读数，不是必填要求） |
| 「当前无按包配置页」 | `grep -rn '尚无按包配置页\|无按包配置页' <范围>` | 4 | 4：`:426` 为本条 `R-CONFIG-SLOT-BUNDLE′` 原口径括注；`:25`、`:312`、`:517` 属别条款旧读数，未改（见 §5） |
| 行槽字面量 | `grep -rn 'plugins.row.config' <范围>` | 5 | 5：`:422/423/426/430` 为本条，`:85` 属 `R-CONFIG-CARD-REGISTER`（把落槽判定显式委托给本条） |

另核对：`docs/limits/**`、`docs/门禁规范.md`、`.repo-lint.yaml` 对本条三个条款 ID 无现行引用需同步；`docs/todo/**` 与旧档仍有三段/双接旧句，属历史档，按审计留待任务 6 追加日期化注记。

### 4 命令与读数

| 命令 | RC | 读数 / 日志 |
| --- | --- | --- |
| `pnpm check:docs` | 0 | `check:docs通过（扫描 12 项）`，`/tmp/task-5-docs.log` |
| `pnpm check:gov` | 0 | `check:gov通过（152 条规则…）`，`/tmp/task-5-gov.log` |
| `pnpm -C packages/dsh-figma-mcp test --maxWorkers=1` | 0 | `Test Files 21 passed (21)`、`Tests 494 passed (494)`，`/tmp/task-5-figma.log`（立据读数） |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | `Test Files 24 passed (24)`、`Tests 303 passed (303)`，`/tmp/task-5-od.log`（立据读数） |

`pnpm check:all` 未运行（按任务要求留给收尾的唯一一次全量门）；未执行任何 git 提交；`tasks.md` 未改。起始 HEAD `5b11def`，改动前 `git status --porcelain` 为空，结束后仅 `M docs/standards/08-配置页.md` 与本回执。

### 5 CONCERNS / 移交（本任务边界外，供控制器与任务 6 处置）

1. **别条款仍写「仓内尚无按包配置页」**（现行事实已不成立：figma、open-design、ui-plus 等包已有包详情页配置页）：`08-配置页.md:25`（`R-CONFIG-ACTION-WORDS` 立据核查）、`:312`（`R-CONFIG-REGISTER-MAPPING` 判定方式）、`:517`（`R-CONFIG-WRITE-MODEL` 判定方式）。本任务被限定只改三条条款，故未动；建议单开一次引用同步（与 §2 的 STATUS-ACTION 行号偏移可合并为一批）。
2. **`R-CONFIG-CARD-ORDER` / `R-CONFIG-CARD-REGISTER` 仍以「两处按包配置槽」并列表述**（`:52`、`:85`、`:93`）。二者把落槽判定显式委托给 `R-CONFIG-SLOT-BUNDLE`，收窄后不构成矛盾，但字面仍读作两槽并列；建议随第 1 项一并统一为「整包槽 + 条件适用的行槽」。
3. **`R-CONFIG-STATUS-ACTION` 立据核查的词典行号整体过期**（open-design `:92-97` → 现 `:97` 起；figma `:75-82` → 现 `:70` 起），本次只按授权改 `:443`/`:470-471`，其余未动。
4. **`R-CONFIG-NO-COVERED-BADGE` 的引用边界已偏**：`:280` 写「连接状态由验证段操作行的描述行状态点与状态句承载（形态与档位归 `R-CONFIG-SECTION-ORDER`）」，而档位句须含动作归 `R-CONFIG-STATUS-ACTION`；本条重写后 SECTION-ORDER 只判段结构，建议后续把这半句的归属改为 `R-CONFIG-STATUS-ACTION`。
5. **`R-CONFIG-ENABLE-GATES` 判定方式 ① 的第一轮（未编辑启用字段时入参不带 `enabled`）仍无独立用例**：条款与判定方式按需求 2.5 保持不动，本任务只如实记录，未降级措辞；若要闭合，应在后续任务补一条保存用例（属代码面，非本任务边界）。
6. **任务 6 待补**：`docs/limits/plugin-shared.md` 的「已知功能缺口（不修的理由）」新增行槽注册分支与 `idPrefix` 两项登记——本条条款已指向该处，登记未落地前该指针为前向引用。
