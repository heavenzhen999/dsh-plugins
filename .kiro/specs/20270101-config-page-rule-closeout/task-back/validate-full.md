# 特性级校验 · 20270101-config-page-rule-closeout

> 状态：**已完成**（2027-01-01）。本节在任务 1 的「改动前基线」之上，回填任务 7.1 的三条门禁实测读数、29 条验收标准的实现/测试映射、跨文档核对、设计端到端对齐、实际变更文件与边界比对，并给出 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 结论。

## 改动前基线（任务 1，2027-01-01）

采集时机：`pnpm install --frozen-lockfile` 完成之后、改动任何代码或规则文件之前。工作目录为本 worktree（`git rev-parse --git-dir` 与 `--git-common-dir` 不同，确认为链接 worktree，非主工作区）。

| 项 | 读数 |
| --- | --- |
| 初始 HEAD（全量 SHA） | `8b2ab05956fb628a21200797686c6cbbbd8c8dca` |
| 分支 | `worktree/auto-a86dc23c` |
| `git status --porcelain` | 空（无未提交、无未跟踪产物；符合预期） |
| node | `v24.22.3` |
| pnpm | `12.18.0` |
| 依赖安装 `pnpm install --frozen-lockfile` | **RC=0**（`Done in 2.3s using pnpm v12.18.0`；日志 `/tmp/task1-install.log`） |
| 改动前 `pnpm check:docs` | **RC=0**（`check:docs通过（扫描 12 项）`；日志 `/tmp/task1-check-docs.log`） |

### 收尾需对照的台账基线数字

来源 `docs/todo/20261231-todo项状态汇总.md`（基线时点 29287 字节 / 172 行；简短摘录，不改原句）：

| 位置 | 基线读数 |
| --- | --- |
| §1 结论速览 | 29 份记录中 **17 份已无独立遗留**；其余 **12 份的残留去重后合并为 13 组** |
| §1 当前仍有效残留 | N-02、N-04、N-11、N-05、N-06、N-15；E-01～E-05；P-01～P-02 |
| §3.1 本仓可直接处理 | **6 组**：N-02、N-04、N-05、N-06、N-11、N-15 |
| §3.2 环境 / 真机 / 实测挂账 | **5 组**：E-01、E-02、E-03、E-04、E-05 |
| §3.3 主动延后 / 待产品决策 | **2 组**：P-01、P-02 |
| §4 已实现或已收口 | 5 个小节（4.1～4.5，末节为 `20261231` spec 收口；本 spec 应新增 `### 4.6 规则 02 收口（20270101）`） |
| §5 已过期 / 被取代 | 3 个小节（5.1～5.3） |
| §6 逐文件覆盖表 | 已存在；「未实现 / 待复核残留」列引用 §3 的 N/E/P 编号 |
| §7 建议的处理顺序 | 第 1 项即「**规则 02 · 配置页规则收口**」（N-02、N-04、N-11） |
| §8 依据、边界与验证 | 已有 2027-01-01 记述：`pnpm check:all`「15 项全部通过」（其中 `check:docs` 12 项）、`pnpm smoke` RC=0（8 插件、零未激活条目）。该记述属上一轮收尾读数，本 spec 收尾须按本次实测核对或更新，不得沿用未重测的数字 |

对照口径（收尾时逐项回答，不在本阶段判定）：

- §3.1 与 §1 的组数是否因本 spec 关闭 N-02 / N-04 / N-11 而改变（预期 §3.1 由 6 组降为 3 组，§1 的 13 组相应减少）。
- §4 是否新增 4.6、§5.2 是否新增被取代条目、§6 对应文件行的 N 编号是否移除而 E / P 保留。
- 历史原句是否全部保留，只在日期化附注中追加结论。

### 改动前文件状态

- 本 spec 目录起始只有 `requirements.md`、`design.md`、`tasks.md`、`research.md`、`spec.json` 与空的 `task-back/`。
- 工作树起始干净：`git status --porcelain` 在采集时为**空**，因此本任务新增的两份 `task-back` 产物即为本次全部改动面。

## 命令读数与尾部摘要（任务 7.1，2027-01-01）

收尾起点：HEAD `8a36227`、`git status --porcelain` 为空；依赖沿用任务 1 的安装结果（**未重复安装**）。三条命令按序执行：`check:all` 全程只运行一次（下表第 2 行）；`smoke` 两次（首跑环境失败 + 控制器裁决后同一命令重跑）；`check:docs` 属文档门禁，在每轮文档改动后各重跑一次，故本轮共 5 次（任务 1 基线 + 表中第 1、4、5、6 行），逐行记录。

| 序 | 命令 | RC | 失败清单 | 尾部摘要 / 关键读数 | 日志 |
| --- | --- | --- | --- | --- | --- |
| 1 | `pnpm check:docs` | **0** | 无 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs.log` |
| 2 | `pnpm check:all` | **0** | 无 | `check:all 通过（15 项）`：lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:gov / check:rule-cases / typecheck / test / build 全 `ok` | `/tmp/task-7.1-check-all.log` |
| 3 | `pnpm smoke`（首跑） | **1** | 环境前置缺失（非代码/规则失败） | `[dsh-plugins] 未找到 dsh CLI（ENOENT）`；在任何 boot 步骤之前退出 | `/tmp/task-7.1-smoke.log`（该路径的原始内容**已被下一次重跑覆盖**，首跑读数只留存于本表与 `impl-7.1.md` 的转述，不能按日志复核） |
| 3′ | `PATH="…/runtime/cli/bin:$PATH" pnpm smoke`（控制器裁决后同命令重跑一次） | **0** | 无 | `dsh 0.4.0-rc.2`；`[1/6] 8 个 bundle 包 × lib/index.js`、`[3/6] 8 个包已链入 profile`、`[4/6] 8 个条目均在 roster 中`、`[5/6] 零未激活条目`、`[6/6] HTTP 可达：根路径 303` | `/tmp/task-7.1-smoke.log`（现内容即本次重跑的 RC=0 输出） |
| 4 | `pnpm check:docs`（回填 §8 后） | **0** | 无 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-after.log` |
| 5 | `pnpm check:docs`（最终树复核：本轮整改前的交付树，晚于 `validate-full.md` 与 `impl-7.1.md` 的最后编辑） | **0** | 无 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-final.log` |
| 6 | `pnpm check:docs`（本轮评审整改落地后） | **0** | 无 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-final2.log`（其后的回写只新增本行读数与台账一行，不含其它改动） |

- **全量套件读数**：`pnpm check:all` 的 `test` 步骤覆盖 9 个测试工程，`Test Files 307 passed (307)`、`Tests 6284 passed (6284)`，失败 0；`typecheck` 与 `build`（含 8 个包构建）同批通过。按设计「`check:all` 的全量测试步骤即唯一一次全量套件」，未另起包测试或全量测试。
- **smoke 重试说明**：首跑失败原因是本会话 `PATH` 上没有 `dsh`（`which dsh` RC=1），可执行文件存在于 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`，而 `scripts/install/smoke.mjs:14` 自述前置条件即「PATH 上有 dsh CLI」。控制器核实日志与诊断后裁决：不重跑 `check:docs` / `check:all`，只以同一命令注入 CLI 目录重跑一次 smoke。两次读数落同一日志路径 `/tmp/task-7.1-smoke.log`，重跑覆盖了首跑输出，故首跑读数只能以上表第 3 行与 `impl-7.1.md` 的转述为准（不伪造日志，也不把同一路径标成两次不同 RC）。
- **文档门禁的新鲜链**：文档每次改动后按设计重跑 `pnpm check:docs`，本轮依次为任务 1 基线（`/tmp/task1-check-docs.log`）→ 收尾首跑（第 1 行）→ 回填 §8 后（第 4 行）→ 最终树复核（第 5 行）→ 本轮评审整改落地后（第 6 行）；五次均 RC=0。这是文档门禁的重跑，不牵动 `check:all` 的一次性纪律。

## 需求覆盖映射（29 条验收标准）

行号为本 worktree 当前树的实际位置；「证据位」为测试名或 `task-back` 记录。

### 需求 1：启用字段假态说明（1.1–1.4）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 1.1 关闭态显示未注册后果与「打开并保存」恢复动作 | figma `src/client/components/settings/fields.ts` 的 `ENABLED_FIELD_OFF` 与内联导出 `enabledFieldSpecFor`、`src/client/i18n/index.ts:62` `KEY.hintEnabledOff`；open-design `src/client/components/settings/fields.ts:40-45` `enabledFieldSpecFor` + `i18n/index.ts:112` | figma `tests/client/components/settings/settings-card.spec.tsx:449,457`；open-design `tests/client/components/settings/parameters-section.spec.tsx:212,233`；`locales.spec.ts` 的「假态说明键 hintEnabledOff 两侧各一份…」（figma :93、open-design :138） | 满足 |
| 1.2 开启态仍为常态说明、不复用关闭态动作句 | 同上，`hintEnabled`/`KEY.hintEnabled` 路径不变 | figma `settings-card.spec.tsx:436,463`；open-design `parameters-section.spec.tsx:221,240` | 满足 |
| 1.3 说明随草稿切换、不等保存 | figma `settings-card.tsx:70` 传 `enabledFieldSpecFor(enabledDraft.text)`；open-design 卡已传 `enabledField.text` | figma `settings-card.spec.tsx:457`（已保存真 / 草稿假）、`:463`、`:477`（拨到假后保存前即时切换）；open-design `parameters-section.spec.tsx:221,233,240,247` | 满足 |
| 1.4 三包与中英同时成立 | figma / open-design 字典 zh+en 各一份；ui-plus 未改（既有实现） | 两侧 `locales.spec.ts` 键集一致与语义子串断言；ui-plus 由 `check:all` 的 `test` 步骤全绿回归（307 文件 / 6284 用例） | 满足 |

### 需求 2：启用闸负例复验与规则记录（2.1–2.5）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 2.1 注入「保存写常量」后测试失败并指出 `enabled` 与草稿不符 | 共享保存边界 `plugin-config-page.tsx` 的 `FormConfigPage.onSave`（临时注入，已撤销） | `task-back/negative-checks.md`「负例一」：`RC=1`、`1 failed \| 302 passed (303)`，失败句含条款号、`enabled`、草稿 `false` 与常量 `true` | 满足 |
| 2.2 测试不捕获时补最小判据 | `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`「保存前重读最新配置」用例的两处可读失败消息（保留在提交中） | `negative-checks.md` 负例一「补充说明」节（含对既有断言敏感性的静态判定口径） | 满足 |
| 2.3 撤销后测试与门禁恢复通过 | 注入行精确删除、无残留（`git status --porcelain` 仅剩测试断言） | `negative-checks.md`「撤销后回归」：`RC=0`、`24 files / 303 tests`、与基线同读数；本次 `check:all` 全绿再次确认 | 满足 |
| 2.4 条款记录复核日期 / 注入位置 / 失败结论 / 撤销后回归 | `docs/standards/08-配置页.md:182` `R-CONFIG-ENABLE-GATES` 的「负例复验」段（已复核 2027-01-01，含注入点、命令与 RC、撤销方式、残留检查） | 同上 + `negative-checks.md` | 满足 |
| 2.5 既有保存语义、两面互不覆盖与说明位结构要求不被削弱 | `08-配置页.md:168-180` 的条款 / 派生约束 / 判定方式正文**未改动**（本条同批改动为 `:182` 起的负例段替换 + 「立据核查」段整段重写，`git diff` hunk `@@ -179,20 +179,13 @@`；条款、派生约束、判定方式三段在 diff 中仅为上下文行） | figma `integration-save.spec.tsx:435,451,470,489`；open-design `register.spec.tsx:320,411`；`settings-card.spec.tsx` 的字段行形态与复位用例；均由 `check:all` 的 `test` 步骤回归 | 满足 |

### 需求 3：旧配置页与承接事项逐项对账（3.1–3.5）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 3.1 七项旧事项逐项结论 | `task-back/n04-audit.md` §1 结论速览（`:11-17` 七行，含段序占位、三段与独立状态段、启用字段、测试与保存取值来源、文案拼接、图标命中区、重拉子句） | 同文件 §2.1–§2.7 逐项证据节 | 满足 |
| 3.2 归入三类并附现行依据 | 同上，结论列只取「已被现行条款吸收」「已被后续规格撤回或取代」「仍有效但遗漏」 | `n04-audit.md` 各行的证据指针（文件路径 / 行号 / 测试名 / 规格编号） | 满足 |
| 3.3 仍遗漏项在本 spec 补齐或登记范围外 | 条目 1 → `08-配置页.md:388-398` 重写；条目 3 → 需求 1–2；条目 5 → open-design `connection-view.ts:42-60` 单句模板；条目 6 → `n04-audit.md` §4 移交规则 03 | `negative-checks.md`、`parameters-section.spec.tsx`、`connection-view.spec.ts:159`、`n04-audit.md` §4 | 满足 |
| 3.4 台账 / 标准 / 实际证据一致 | 台账 §4.6（新增）、§5.2（:121 被取代条目）、§6（对应行注明已关闭）、§7（:168 已移除规则 02） | 本次收尾逐处检索核对（见「跨文档交叉核对」节） | 满足 |
| 3.5 保留历史可追溯并标出取代 / 关闭 | `docs/todo/20261026-规范落地差距.md:277`、`20261203-配置页迁移差异.md:63`、`20261205-配置页迁移中间批承接.md:57` 三处日期化注记（原句保留） | diff 显示三份旧档均为「仅追加一行 / 一段注记」，无历史正文删除 | 满足 |

### 需求 4：MCP 类配置页段落规则（4.1–4.5）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 4.1 脱离迁移占位、写明现行段数段序 | `docs/standards/08-配置页.md:390`（条款：恰两段、参数段在前、验证段在后；取消「拆分细则待逐条整理」） | 条款文本 + 下方 4.2 的卡片测试 | 满足 |
| 4.2 与现行呈现及相邻条款引用一致 | `08-配置页.md:390` 写明 `data-config-section` 取值两包不同；`:392` 派生约束与 `R-CONFIG-ACTION-WORDS`（`:5-18`）、`R-CONFIG-STATUS-ACTION`、`R-CONFIG-TEST-SAVE-SOURCE` 的分工 | figma `settings-card.spec.tsx:342,510`；open-design `settings-card.spec.tsx:232,344`；`register.spec.tsx:251` 的段清单断言 | 满足 |
| 4.3 重拉子句给出定论与依据 | `08-配置页.md:390` 原口径括注（被 `20261215` / `20261219` 取代，open-design 刷新仅作该包事实）；台账 §5.2；`20261205` §2 注记 | `n04-audit.md` §2.7；三处文本互查 | 满足 |
| 4.4 判定方式与不判边界明确 | `08-配置页.md:392`（判定面与不判边界）、`:394-396`（判定方式：`[data-config-section]` 数量与顺序、恰一条 `split` 操作行、参数段含配置项、无独立状态段） | `08-配置页.md:398` 负例复验（段序注入 `RC=1`，`5 failed \| 298 passed`，失败句点名条款与实测三段清单）；`negative-checks.md` 负例二 | 满足 |
| 4.5 引用处的段数 / 段名 / 适用范围一致 | `08-配置页.md` 的引用同步：`:25`、`:52`、`:85`、`:93`、`:273`、`:312`、`:396`、`:443`、`:459`、`:470`、`:517` 等引用句改为两段口径与条件适用 | 全文检索：现行表述中无「参数 → 验证 → 状态三段」要求（仅 `:8`、`:390`、`:426` 的**原口径括注**保留旧三段作追溯刻度）；`check:docs` RC=0 | 满足 |

### 需求 5：行配置槽按需适用与当前例外（5.1–5.5）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 5.1 行槽与注册/`idPrefix` 限定为「有单行需求时适用」 | `08-配置页.md:422`（整包槽始终适用、行槽条件适用、key 形态） | 条款文本 + `:430` 判定方式 | 满足 |
| 5.2 当前无行槽不判现存整包页违规 | `08-配置页.md:423`、`:430`（行槽注册 / `PLUGINS_ROW_CONFIG_SLOT` / `idPrefix` 各 0 命中为**预期读数**，不算违规） | `:430-431` 判定方式的期望值清单 | 满足 |
| 5.3 例外可检索 | `08-配置页.md:423` + `docs/limits/plugin-shared.md:52`（「不提供行槽注册分支与 `SettingsFieldRow.idPrefix`（N-11，2027-01-01 登记）」） | 两处互查；`check:docs` RC=0 | 满足 |
| 5.4 未来首个单行需求先补能力 | `08-配置页.md:423` 末句（补齐行槽注册 `<包名>#<行 id>` 与字段 id 唯一性能力及验证后才允许注册） | 同上 + `plugin-shared.md:52` 的准入门槛 | 满足 |
| 5.5 整包注册要求不放宽 | `08-配置页.md:422`、`:424`（`plugins.bundle.config`、key 取包名、同一配置项不双槽、一级呈现） | figma `register` 与 open-design `register.spec.tsx:215,230,251` 的整包槽注册断言；`check:all` 全绿 | 满足 |

### 需求 6：一致性、范围与门禁闭环（6.1–6.5）

| 需求 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 6.1 三 N 项结论入规则 / 登记 / 证据 | `08-配置页.md` 三条条款；`docs/limits/plugin-shared.md:52`；台账 §4.6 | 本文件 + `n04-audit.md` + `negative-checks.md` | 满足 |
| 6.2 全量门禁与冒烟通过 | —（命令证据） | `check:docs` RC=0、`check:all` RC=0（15 项）、`smoke` RC=0（8 插件 / 零未激活 / HTTP 303） | 满足 |
| 6.3 既有结构、注册、草稿保存、测试不写盘、连接状态承载不变 | 变更仅限：figma `fields.ts` 增 `enabledFieldSpecFor`、`settings-card.tsx` 一行改传草稿、两道字典键；open-design `fields.ts` 选词分支、`connection-view.ts` 句子来源；open-design 卡与两段结构文件**未改** | figma `settings-card.spec.tsx:342,510`、`integration-save.spec.tsx:383,403,418,434,590,604`；open-design `settings-card.spec.tsx:232,282,344,428`、`register.spec.tsx:251,291,303` | 满足 |
| 6.4 无法闭合项登记为范围外挂账 | `n04-audit.md` §4（`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-NO-STRING-CONCAT` 交接规则 03）；台账 §4.6 闭口摘要（`:102`）；`08-配置页.md:433` 的 `R-CONFIG-SLOT-BUNDLE` 负例仍标「未复核」（属 N-06 复核字段面，已登记范围外） | 三处文本互查 | 满足 |
| 6.5 不夹带 N-05 / N-06 / N-15 与其它批次 | 实际 diff 无相关文件：无 `plugins.row.config` 实现、无 `PLUGINS_ROW_CONFIG_SLOT`、无 `idPrefix`、无共享包改动、无新增依赖 | 见「实际变更文件与边界比对」节 | 满足 |

**未满足项：无。**

## 跨文档交叉核对

| 核对项 | 方法 | 结论 |
| --- | --- | --- |
| `R-CONFIG` 相关引用 | 全文检索 `08-配置页.md` 对 `R-CONFIG-SECTION-ORDER` / `R-CONFIG-SLOT-BUNDLE` 的引用句（`:5`、`:12`、`:18`、`:52`、`:85`、`:94`、`:273`、`:406`、`:449`） | 一致：引用处一律两段口径 / 「条件适用」，无旧三段或双槽必填的**现行**要求；旧口径只出现在带「原口径」标记的括注（`:8`、`:390`、`:426`）内，属追溯刻度 |
| 条款与负例记录 | `08-配置页.md:182` / `:398` 与 `negative-checks.md` 两条记录逐字段对照（注入位置、命令、RC、失败条数、撤销方式、回归读数） | 一致（`1 failed \| 302 passed (303)`、`2 failed \| 22 passed` / `5 failed \| 298 passed`、撤销后 `24 files / 303 tests`） |
| 台账计数 | §1「29 份中 17 份无独立遗留、12 份合并 10 组」对照 §3.1 3 组 + §3.2 5 组 + §3.3 2 组 | 一致（3+5+2=10）；§1 当前残留只列 N-05 / N-06 / N-15 与 E / P |
| 台账结构位 | §4 存在 `### 4.6 规则 02 收口（20270101）`；§5.2 含被取代的三段 / 独立状态段 / 重拉条目（`:121`）；§6 对应行只写「N-02/N-04/N-11 已由规则 02 关闭（第 4.6 节）」而不再列为待处理；§7 首项已换为规则 03（`:168`） | 一致，无过期下一步 |
| 旧档注记 | `20261026:277`、`20261203:63`、`20261205:57` 三处注记与 `n04-audit.md` §2.2 / §2.7 结论对照 | 一致，且三份旧档历史原句全部保留 |
| 提交与台账引用 | 台账 §4.6 引用的 `301d3a2`、`5b11def`、`ed5a9f9` 与 `git log 8b2ab05..HEAD`（8 个提交）核对 | 三个 SHA 均存在且主题与内容相符 |
| 旧字典键 | 检索 `testFailedTitle` / `testFailedBody` / `testTimedOut` / `MIDDLE_DOT`（open-design 包内 4 处命中） | 4 处命中全在「旧键已移除」的**反向断言**用例（`connection-view.spec.ts:252-254`、`locales.spec.ts:174`），实现与字典中 0 命中 |

## 设计端到端对齐

| design.md 组件 / 契约 | 代码或文档落点 | 结论 |
| --- | --- | --- |
| FigmaEnabledHint（`enabledFieldSpecFor(draft)`、`KEY.hintEnabledOff`） | `packages/dsh-figma-mcp/src/client/components/settings/fields.ts`（`ENABLED_FIELD_OFF` + 导出纯函数）、`settings-card.tsx:70`、`i18n/index.ts:22,63,88` | 落点齐全，签名与设计 §Service Interface 一致；`labelKey` / `kind` / `field` / `defaultValue` 未变 |
| OpenDesignEnabledHint（`enabledFieldSpecFor(pluginRowEnabled, draft)` 两段选择 + `disabledReasonKey` 优先） | `packages/dsh-open-design-mcp/src/client/components/settings/fields.ts:40-45`、`i18n/index.ts:49,112` | 落点齐全；行关 + 草稿偏离默认才叠加 `disabledReasonKey`，与设计「假态与行关不互相改写」一致 |
| OpenDesignTestCopy（两条自包含模板，删 `MIDDLE_DOT` 与拼接） | `connection-view.ts:42-60`（按 `probe.timedOut` 选键、只填 `{stage}` / `{message}`）、`i18n/index.ts:122,123` | 落点齐全；`openDesignConnectionViewOf` 返回形态与 `statusTier: 'red'` 未变 |
| StandardClauses（三条条款） | `docs/standards/08-配置页.md`：`R-CONFIG-ENABLE-GATES:182`、`R-CONFIG-SECTION-ORDER:388-398`、`R-CONFIG-SLOT-BUNDLE:420-433` | 落点齐全；未改动 `R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-CUSTOM-COPY`、`R-CONFIG-ICON-HIT-AREA` 等条款正文 |
| N04AuditAndLedger | `task-back/n04-audit.md`、台账 §4.6 / §5.2 / §6 / §7、三份旧档注记、`docs/limits/plugin-shared.md:52` | 落点齐全 |
| NegativeCheckEvidence | `task-back/negative-checks.md` + 保留的两处可读失败消息 | 落点齐全 |
| CloseoutVerification | 本文件 + 台账 §8 | 落点齐全 |
| 依赖方向 / 无新增共享 API | `packages/<插件>` → `dsh-plugin-shared`，插件包内新增函数不外溢；共享包零改动 | 无向上导入、无接口变更 |

## 实际变更文件与边界比对

`git diff --name-only 8b2ab05956fb628a21200797686c6cbbbd8c8dca..HEAD` 为 **40 个已跟踪文件**（8 个提交，`528d5b7` → `8a36227`），另加本轮新增的未跟踪文件 `task-back/impl-7.1.md`，变更面合计 **41 个文件**：

| 分组 | 数量 | 与设计 `File Structure Plan` 的关系 |
| --- | --- | --- |
| spec `tasks.md` + `task-back/`：`impl-*` 8 个（`impl-1`、`impl-2.1`、`impl-2.2`、`impl-2.3`、`impl-3`、`impl-4`、`impl-5`、`impl-6`）+ `n04-audit.md`、`negative-checks.md` 2 个 + `review-*` 8 个（`review-1`、`review-2.1`、`review-2.2`、`review-2.3`、`review-3`、`review-4`、`review-5`、`review-6`）+ `validate-full.md` 1 个 = 19 个已跟踪，加 `tasks.md` 1 个 = 20 个已跟踪；另加本轮新增的 `impl-7.1.md` | 21 | 设计允许「交付时在 `task-back/` 保留必要验证 markdown」；`tasks.md` 勾选由父控制器持有 |
| `docs/`：`standards/08-配置页.md`、`limits/plugin-shared.md`、`todo/20261026`、`todo/20261203`、`todo/20261205`、`todo/20261231` | 6 | 与设计的 Directory Structure / Modified Files 六项**逐项命中** |
| `packages/dsh-figma-mcp`（src 3：`fields.ts`、`settings-card.tsx`、`i18n/index.ts`；tests 3：`settings-card.spec.tsx`、`integration-save.spec.tsx`、`i18n/locales.spec.ts`） | 6 | 与设计列出的源/测试文件**逐项命中** |
| `packages/dsh-open-design-mcp`（src 3：`fields.ts`、`connection-view.ts`、`i18n/index.ts`；tests 5：`parameters-section.spec.tsx`、`settings-card.spec.tsx`、`connection-view.spec.ts`、`register.spec.tsx`、`i18n/locales.spec.ts`） | 8 | 与设计列出的源/测试文件**逐项命中**（open-design 的 `settings-card.tsx` 按设计**未改**） |

范围外事项确认（需求 6.5）：

- **零改动**：`packages/dsh-plugin-shared/**`（无共享 API / 槽契约变更）、所有 `package.json` 与 `pnpm-lock.yaml`（无新增依赖、无版本发版）、`packages/dsh-ui-plus`（仅由 `check:all` 作回归）。
- **无 `plugins.row.config` 实现**：无 `PLUGINS_ROW_CONFIG_SLOT` 常量、无行槽注册分支、无 `SettingsFieldRow.idPrefix`（与需求 5 一致）。
- **未碰 N-05 / N-06 / N-15**：无机械判据新增、无负例复核元检查、无 `spec.json` 状态回填（`tasks.md` 勾选由父控制器负责）。
- **未碰其它批次**：diff 中无其它 spec 目录、无其它包、无 `scripts/` 与 `.repo-lint.yaml` 改动。
- **既有行为保持**：两段结构与 `[data-config-section]`、整包槽注册、草稿 + 保存模型、字段复位键、测试不写盘、连接状态描述行耦合均未变（对应测试全绿）。

## 阻塞 / 未验证项

- **无阻塞项**：`check:docs`、`check:all`、`smoke` 三条门禁最终读数均为 RC=0。
- **一次性纪律保留的痕迹**：`pnpm smoke` 首跑因会话 `PATH` 缺 dsh CLI 失败（RC=1，未进入 boot），经控制器裁决后以同一命令注入 PATH 重跑一次通过。该失败**未触发** `check:all` 与 `check:docs` 的重跑：`check:all` 全程唯一一次；`check:docs` 的重跑只由文档改动驱动（回填 §8、最终树复核），与 smoke 无关。
- **未纳入验证面的项（按设计范围外）**：`R-CONFIG-SLOT-BUNDLE` 负例仍为「未复核」（N-06 面）；`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-NO-STRING-CONCAT` 条款自动化归规则 03（N-05 / N-06）；E 组环境 / 真机读数不在本 spec。
- **环境侧事实**：本次 smoke 用 `PATH` 注入 `dsh` CLI 目录，未安装或修改宿主 profile；`smoke` 使用临时 `DSH_HOME`，与仓内 profile 隔离。

## 最终结论

- **结论：`GO`**
- 未满足需求 ID：**无**（29 条验收标准 1.1–1.4、2.1–2.5、3.1–3.5、4.1–4.5、5.1–5.5、6.1–6.5 全部满足）。
- 证据：本文件（命令读数、29 条映射、跨文档核对、设计对齐、边界比对）+ `task-back/n04-audit.md` + `task-back/negative-checks.md` + `/tmp/task-7.1-{check-docs,check-all,smoke,check-docs-after,check-docs-final,check-docs-final2}.log`（其中 `smoke` 日志现内容为重跑读数，首跑读数见命令表第 3 行）。
