RC=0；失败清单：无

# 特性级校验（V1）：全量套件与覆盖矩阵

- 规格：`20270101-rule-review-spec-evidence`（规则 03 · N-06 人工判定复核字段与元检查 / N-15 规格证据口径与回填）
- 任务：6.1 全量套件与覆盖矩阵（`_Boundary: CloseoutVerification_`）
- 校验日期：2027-01-01；工作目录 `worktree/auto-a86b2ea3`；HEAD `711bf2d`；运行前 `git status` 为空
- 原始日志：`task-back/validate-full.log`（858 行，`.gitignore` 忽略，不提交）

## 1. 全量验证证据（唯一一次 `pnpm check:all`）

- 命令：`pnpm check:all`（在 worktree 根运行，依赖安装与改动前基线见 `task-back/baseline-check-all.md`）
- 复跑方法：`pnpm check:all > .kiro/specs/20270101-rule-review-spec-evidence/task-back/validate-full.log 2>&1; echo RC=$?`
- 退出码：**0**；结果：`check:all 通过（15 项）`（日志 L858）；失败清单：**无**（0 条）。
- 15 项逐项 `ok`（日志 L842–L856）：lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build。
- 关键读数：fmt:check 1113 文件格式正确（L8–L10）；check:repo 6 项（L12）；check:docs 12 项（L21）；check:gov `153 条规则、人工判定 38 条（已复核 4、已知未复核 34）`（L36）；check:rule-cases `规则负例 112 个文件`（L39）；test 段 9 个包级 vitest 汇总块共 307 test files / 6284 tests 通过。
- 一次性纪律：本次全量在任务 1–5 全部实现、文档与数据改动之后运行；证据产出后工作树无改动，V1/V2/V3 与后续复核读同一份日志，不另起全量。

## 2. 需求覆盖矩阵（29 个需求 ID：1.1–6.4）

| 需求 | 实现位（文件 / 函数 / 条款 / 文档段落） | 验证位（证据 / 测试 / 命令读数） | 未满足项 |
| --- | --- | --- | --- |
| 1.1 | `scripts/base/ast/standards.mjs` 序 45–46 契约 + L490、L514 `negativeFields`（全部 `**负例复验**` 字段行）；`scripts/check/r-gov/r-gov-manual-review.mjs` `manualFieldIssue`（L50–L85，缺失/重复分支）；`docs/standards/10-规则治理与提交.md` L65–L76 条款 | `check:gov` 通过并显示人工判定 38 条（日志 L36）；`check:rule-cases` 通过（L39），缺字段/重复字段夹具由载体命中 `R-GOV-MANUAL-REVIEW`（`scripts/rule-cases/r-gov-manual-review.cases.mjs`；`task-back/impl-2.md` §证据） | 无 |
| 1.2 | `r-gov-manual-review.mjs` `manualFieldIssue` L52–L60（缺字段）、L81–L84（非法状态）；`run` L134 `addViolation(RULE_NAME, rule.file, message, line)` 带违规条款文件/行，按设计 C2 条款列填 `R-GOV-MANUAL-REVIEW`、清单类消息内嵌违规条款编号 | `check:rule-cases` 通过（L39）；缺字段、重复字段、非法状态（如「待复核」）三类负例各自命中新规则（`impl-2.md` §证据） | 无 |
| 1.3 | `r-gov-manual-review.mjs` L26 `REVIEWED` 正则、L38–L43 `isRealDate`、L62–L72 格式/真实日历日期校验、L126–L129 已复核计数；`docs/规范维护.md` L54–L59 两态格式表；`docs/standards/08-配置页.md` L182/L398 两条已复核归一为 `已复核——2027-01-01：` | `check:gov` 通过、已复核 4（L36）；非法已复核格式与不真实日期（2026-02-30）夹具判红（`impl-2.md`）；`git diff` 核对 08 仅替换两条格式前缀 | 无 |
| 1.4 | `r-gov-manual-review.mjs` `manualFieldIssue` L62–L72（缺合法日期/空记录/格式不合规）、L75–L79（未复核空说明） | rule-cases 中已复核缺日期、空记录、未复核空说明夹具判红（`impl-2.md`；L39） | 无 |
| 1.5 | `r-gov-manual-review.mjs` `run` L137–L141 仅当机械条款 `negativeFields.length > 0` 报错；标准中机械判定条款（含新增条款 L76「机械判定。」）不写负例复验 | `check:gov` 全量通过（L36）；真实标准无机械条款带该字段（规则运行时全条扫描通过） | 无 |
| 1.6 | `r-gov-manual-review.mjs` L137–L141 `addViolation(RULE_NAME, rule.file, '机械判定条款不得写「负例复验」字段', rule.negativeFields[0].line)`；`standards.mjs` L490/L514 暴露机械条款字段行供判定 | rule-cases 中「机械判定条款带字段」夹具判红（`impl-2.md`；L39） | 无 |
| 2.1 | `r-gov-manual-review.mjs` `readKnownUnreviewedList`（L87–L115，按 `#### 已知未复核的人工判定条款` 定位首表）；`docs/规范维护.md` L72 起该小节表 34 行 | `check:gov` 通过并输出 `人工判定 38 条（已复核 4、已知未复核 34）`（L36）；`impl-2.md` 清单 34 行与真实未复核集合逐条相等 | 无 |
| 2.2 | `r-gov-manual-review.mjs` `run` L143–L150（小节/表缺失走 `addUnableToJudge` 报判定无法执行）、L151–L156 未登记未复核、L157–L174 清单重复与过期条目（不存在/非人工/已复核），消息均带条款编号 | rule-cases 未登记未复核、清单重复登记、过期清单条目（已复核/删除/非人工）判红（`impl-2.md`；L39）；`check:gov` 通过（L36） | 无 |
| 2.3 | `r-gov-manual-review.mjs` L27 `UNREVIEWED = /^未复核——(\S.*)$/`、L75–L79 空说明/缺分隔报错 | rule-cases 未复核说明为空夹具判红（`impl-2.md`；L39） | 无 |
| 2.4 | `r-gov-manual-review.mjs` `run` L177–L181 返回 `manualRules` / `manualReviewed` / `manualKnownUnreviewed`；`scripts/check/r-gov/index.mjs` L26 注册、L84–L88 摘要拼接；违规由 `report()` 退出 1 | `check:gov` 摘要 `人工判定 38 条（已复核 4、已知未复核 34）`（L36）且 RC=0；非法夹具逐例命中并退出 1 由 rule-cases 框架校验（`impl-2.md`） | 无 |
| 3.1 | `docs/standards/10-规则治理与提交.md` L65–L76 新增机械条款（编号/标题/4 条细则/范围/判定方式）；`r-gov-manual-review.mjs` L1–L15 规则头逐字同步；`scripts/check/r-gov/index.mjs` L16、L26 导入注册；门禁 `pnpm check:gov` 执行 | `check:gov` 通过，规则头契约由既有 `R-GOV-RULE-FILE` 校验（L36）；`check:rule-cases` 通过（L39） | 无 |
| 3.2 | `docs/规范维护.md` §1.4-4 L50–L70（负例复验必填、两态格式、已复核含义、已知缺口清单登记纪律）；§2.2 L151/L174/L189 改为必填并移除旧可选句；`docs/门禁规范.md` L34 登记 `pnpm check:gov` 的 `R-GOV-MANUAL-REVIEW` 覆盖且不新增步骤 | `check:docs` 通过（L21）；`git diff 13a125b9..HEAD` 逐段核对；旧句「复核状态没有门禁判据」在 `docs/规范维护.md` 0 命中 | 无 |
| 3.3 | `scripts/rule-cases/r-gov-manual-review.cases.mjs` 12 个夹具（L60–L123）覆盖八类违规：缺字段、非法状态词、非法已复核格式/日期、空说明、重复字段、机械条款带字段、未登记未复核、过期清单条目，另加已复核空记录与清单重复登记两类 | `check:rule-cases` 通过（规则负例 112 个文件，L39）；框架逐例校验载体命中 `R-GOV-MANUAL-REVIEW`（`impl-2.md`） | 无 |
| 3.4 | `docs/standards/07-客户端运行时与界面.md` L23 只为 `R-CLIENT-DEPENDENCY-FAILOPEN` 补 `未复核——` 说明；`docs/standards/08-配置页.md` L182/L398 只把两条 `已复核（2027-01-01）。` 改为 `已复核——2027-01-01：`，其余原文与判据保留；其余 33 条未复核仅核对登记 | `check:gov` 通过，人工 38 / 已复核 4 / 未复核 34 与基线一致（L36）；`git diff` 07 仅 +1 负例行、08 仅 2 行前缀替换（`impl-2.md`） | 无 |
| 3.5 | 规则、条款、文档、负例同批落地；由既有 `pnpm check:gov` 承载，未改 `scripts/check-all/**` 或 `STEPS` | `check:gov` RC=0（L35–L36）；`pnpm check:all` RC=0、15 项全过（L842–L858） | 无 |
| 4.1 | `docs/规范维护.md` §6.1 `#### 实现进度与验收证据` L315–L321；`AGENTS.md` L15；`.kiro/settings/templates/specs/tasks.md` L49/L53；`.kiro/settings/rules/tasks-generation.md` L54/L58/L60 | `check:docs` 通过（L21）；四处文本 `git diff` 逐句核对一致（`impl-3.md`） | 无 |
| 4.2 | `docs/规范维护.md` L317（`implementation-complete` 不等于验收通过，可与 `NO-GO` / `MANUAL_VERIFY_REQUIRED` 并存）；审计台账 §3 保留 `NO-GO` 规格行（如 `20261229-session-notification-host-playback`） | `impl-5.md`：回填该规格 phase 为 `implementation-complete`，既有 `validation`（`NO-GO`、2026-12-31、`task-back/closeout-20261231.md`）未改写；台账 §3 读数 70 份 `implementation-complete`、verdict 分布 GO 62 / NO-GO 7 / 旧键 GO 1 不变 | 无 |
| 4.3 | `docs/规范维护.md` L318（验收结论只来自明确的最终校验/收尾记录或据其写入的 `validation`；无记录即「验收结论未登记」，不从 phase/勾选推断） | 台账 §3、§4：18 份缺结论日期登记为「验收结论未登记」并保持原样不补造；`impl-4.md` / `impl-5.md` 逐份记录所查证据与原因 | 无 |
| 4.4 | `docs/规范维护.md` L321（叶子 `N.M` 与无子任务顶层 `N.` 计入可执行任务，带子任务顶层 `N.` 只是容器）；`.kiro/settings/rules/tasks-generation.md` 同口径 | 台账 §3：可执行任务 1286/1287、未勾容器 92 不计数；`impl-4.md` / `impl-5.md` 独立只读脚本重算与台账逐行一致 | 无 |
| 5.1 | `docs/todo/20270101-规格证据口径与回填台账.md` §2 审计台账（L16 起 70 行，每份应审规格一行六列，排除本规格自身） | `impl-4.md`：临时只读脚本重扫 `ledgerRows=70` 与 `scannedSpecs=70` 一致、逐行字段与证据路径核对 errors 为空；台账 §3 汇总 | 无 |
| 5.2 | 台账 L57 `20261211-config-page-basics-rules`（可执行 10/11、未勾项处置「待验收」）；台账 §3 补充说明 L112 登记原因 | `impl-4.md`：唯一未勾可执行任务为顶层任务 8，归「待验收」保持未勾；`impl-5.md`：未修改任何 `tasks.md` | 无 |
| 5.3 | 30 份审计范围 `spec.json` 中 12 份 `phase` 由 `tasks-generated` 回填为 `implementation-complete`（其中 6 份同时补 `validation`）；容器标题未勾不构成未完成 | `impl-5.md` 只读重算：`implementation-complete=70` / `tasks-generated=0`，70 份 `spec.json` 全部可解析；本任务独立 `git diff` 核对：phase 迁移仅 12 份、方向全为 `tasks-generated→implementation-complete` | 无 |
| 5.4 | 24 份按原记录明确三要素补记 `validation`（`final_verdict` 均取原 `GO`，日期与 `final_closeout` 逐行取自台账）；旧键 1 份（`20261111-figma-tools-context-slim`）缺日期保持原样；17 份无 validation 缺日期不补造 | `impl-5.md`：规范三字段 52 + 旧键 1 / 无 17，`final_closeout` 缺失 0 且路径均存在；本任务独立核对 30 份变更 `spec.json` 的既有 `final_verdict` 变化 0 | 无 |
| 5.5 | 台账与实际树一致；所有 `spec.json` 合法；既有验收结论取值不改写；本规格自身按需求 6 收口 | `impl-4.md` / `impl-5.md` 重算与台账差异 0、`verdictDiff=0`；本任务独立复核 30 份 `spec.json` 仅 `phase` / `validation` 键变化、其他键变化 0；`check:docs` / `check:repo` 通过（L12/L21） | 无 |
| 5.6 | 全部实现、文档与数据改动完成后由本任务运行一次 `pnpm check:all` 并落盘同一份证据 | 本文件首行 `RC=0；失败清单：无`、末行 `exit=0`；`task-back/validate-full.log` L842–L858 显示 15 项全 `ok` 且 `check:all 通过（15 项）` | 无 |
| 6.1 | `docs/规范维护.md` L319（后续规格收口把结论、日期、证据路径写入 `spec.json.validation`，不以 phase/勾选替代）；`AGENTS.md` L15；模板 `tasks.md` L49/L53；`tasks-generation.md` L54/L60 | `check:docs` 通过（L21）；四处口径逐条一致（`impl-3.md`）；本任务复核 4 处均含 `final_verdict` / `final_closed_at` / `final_closeout` 与「不以 phase/勾选替代」 | 无 |
| 6.2 | `docs/规范维护.md` L319–L320（枚举、真实日期、相对规格目录且位于 `task-back/` 下存在的路径、旧记录缺项不推断、额外键可保留）；本期 24 份补记与既有 52 份规范记录符合字段形状 | `impl-5.md`：52 份规范三字段全部通过类型/日期格式/路径存在校验；18 份缺项在台账登记不推断；本规格自身 `validation` 由任务 6.3 按同一口径写入（模板 `tasks.md` L49） | 无（本规格自身 validation 由任务 6.3 承接） |
| 6.3 | 汇总台账 `docs/todo/20261231-todo项状态汇总.md` 当前保留 N-06 / N-15 未关闭（L34–L35）与 N-05 另立规格（L33）；`tasks.md` 任务 6.3 规定在 V1/V2 形成后按收口证据改判 N-06/N-15 并指向本规格 `task-back/validate-full.md`、`spec.json.validation`，保留未复核缺口与 N-05 另立事实，随后只重跑 `pnpm check:docs` | V3 收口动作，**由任务 6.3 承接**；本任务核对 `git diff 13a125b9..HEAD -- docs/todo/20261231-todo项状态汇总.md` 为空（尚未改判符合先 V1/V2 后 V3 的顺序），未列为未满足功能项 | 无（由任务 6.3 承接） |
| 6.4 | 本 feature 未新增或改写 `R-DESIGN-*` / `R-CONFIG-*` 的机械判定、判定方式、判据与适用范围；未重放人工条款；07/08 仅复核字段补全与格式归一 | 本任务 `git diff 13a125b9..HEAD -- docs/standards` 核对：`**条款**` / `**判定方式**` 变更仅为 10 新增 `R-GOV-MANUAL-REVIEW`（L65–L76），`R-DESIGN-*` / `R-CONFIG-*` 判定与范围 0 改动；`check:gov` 人工 38 / 已复核 4 / 未复核 34 与基线一致（L36） | 无 |

**未满足需求 ID：无。** 需求 6.3 的汇总台账回写按任务边界记为「由任务 6.3 承接」，不列为未满足功能项；除该 V3 收口动作外未用此口径放过任何实现缺口。

## 3. 跨任务一致性核对

- **条款 ↔ 规则头**：`docs/standards/10-规则治理与提交.md` L65–L76 与 `scripts/check/r-gov/r-gov-manual-review.mjs` L1–L15 的标题、4 条细则、范围逐字一致；`check:gov` 中 `R-GOV-RULE-FILE` / `R-GOV-CLAUSE-*` 现行规则通过（L36）。
- **规范维护**：§1.4-4 L50–L70（必填、两态、已知缺口清单与复核后移出纪律）、§2.2 L151/L174/L189（可选旧句已改）、§6.1 L315–L321（规格进度/验收分离与三字段）；清单 34 行与条款真实状态一致（L36）。
- **门禁说明**：`docs/门禁规范.md` L34 登记 `pnpm check:gov` 包含 `R-GOV-MANUAL-REVIEW` 及摘要输出，未新增步骤；`scripts/check-all/**` 无改动。
- **模板/约定四处口径**：`docs/规范维护.md` §6.1（L315–L321）、`AGENTS.md` L15、`.kiro/settings/templates/specs/tasks.md` L49/L53、`.kiro/settings/rules/tasks-generation.md` L54/L58/L60 一致写明 phase/勾选只表示进度、验收结论只来自明确最终记录、收口写回 `spec.json.validation` 三字段、缺项不推断，并保留 V1/V2/V3 分离与「同一份证据只跑一次」。
- **总台账口径**：`docs/todo/20261231-todo项状态汇总.md` 在本 feature diff 中 0 改动，N-06/N-15 仍为开放项、N-05 仍另立、34 条已知未复核缺口事实可见（L13、L33–L35）；仅待任务 6.3 按收口证据改判 N-06/N-15，未发现其他口径冲突。历史快照 `docs/todo/20261205-现状四问盘点.md` 0 改动。

## 4. 设计端到端对齐

| 设计组件 | 实现落点 | 核对结果 |
| --- | --- | --- |
| C1 StandardsFieldModel | `scripts/base/ast/standards.mjs` L45–L46、L490、L514（`negativeFields`，既有 `negativeStatus` 保留） | 已落点；规则只消费共享模型（`r-gov-manual-review.mjs` L19 `readStandardStructure`） |
| C2 ManualReviewCheck | `scripts/check/r-gov/r-gov-manual-review.mjs`（`manualFieldIssue`、`readKnownUnreviewedList`、`run`，恰 4 个直接 `addViolation` 调用点 L134/L139/L154/L173 + 1 个 `addUnableToJudge` L145）；`scripts/check/r-gov/index.mjs` L16/L26/L84–L88 | 已落点；`check:gov` 通过（L36） |
| C3 RegistryAndGovernanceDocs | `docs/standards/10-规则治理与提交.md` L65–L76、`docs/standards/07-客户端运行时与界面.md` L23、`docs/standards/08-配置页.md` L182/L398、`docs/规范维护.md` L50–L70/L72/L151/L315–L321、`docs/门禁规范.md` L34 | 已落点；`check:docs` 通过（L21） |
| C4 NegativeCaseSuite | `scripts/rule-cases/r-gov-manual-review.cases.mjs` L60–L123（12 个夹具，含八类必需违规 + 已复核空记录/清单重复两类） | 已落点；`check:rule-cases` 通过（L39） |
| C5 SpecEvidenceConvention | `docs/规范维护.md` §6.1 L315–L321、`AGENTS.md` L15、`.kiro/settings/templates/specs/tasks.md` L48–L53、`.kiro/settings/rules/tasks-generation.md` L51–L60 | 已落点；四处一致，`check:docs` 通过（L21） |
| C6 AuditLedgerAndBackfill | `docs/todo/20270101-规格证据口径与回填台账.md`（124 行，§2 台账 70 行、§3 汇总、§4 执行结果）、30 份 `spec.json` 回填、`docs/todo/20261231-todo项状态汇总.md`（收尾改判由任务 6.3 承接） | 已落点；台账与重算一致（`impl-4.md`/`impl-5.md`），V3 回写按设计留待 6.3 |

**File Structure Plan 逐项落点**：`scripts/base/ast/standards.mjs`（已改，L490/L514）；`scripts/base/ast/markdown.mjs`（按计划复用不改，规则经 `parseMarkdown` 使用）；`scripts/check/r-gov/index.mjs`（已改）；`scripts/check/r-gov/r-gov-manual-review.mjs`（新增）；`scripts/rule-cases/r-gov-manual-review.cases.mjs`（新增）；`docs/standards/07`（已改 L23）、`08`（已改 L182/L398）、`10`（已改 L65–L76）；`docs/规范维护.md`（已改）；`docs/门禁规范.md`（已改 L34）；`docs/todo/20270101-规格证据口径与回填台账.md`（新增）；`docs/todo/20261231-todo项状态汇总.md`（按计划待任务 6.3 收尾改判，当前未改）；`AGENTS.md`（已改 L15）；`.kiro/settings/templates/specs/tasks.md`（已改 L48–L53）；`.kiro/settings/rules/tasks-generation.md`（已改 L51–L60）；`.kiro/specs/*/spec.json`（30 份已回填）；`.kiro/specs/*/tasks.md`（按证据 0 份需补勾，未改）；`docs/项目结构.md` / `.repo-lint.yaml`（按计划仅在布局门禁要求时同步；`check:repo` 通过扫描 6 项（L12）且 `impl-2.md` 已记录既有模式覆盖，确认无需改动）。

## 5. 实际变更文件与边界核对

基线 `13a125b9..HEAD`（`git diff --stat`）共 59 个文件、+1189/−53：

- **N-06 规则与文档（13 个非 spec 文件）**：4 个脚本（`scripts/base/ast/standards.mjs`、`scripts/check/r-gov/index.mjs`、`scripts/check/r-gov/r-gov-manual-review.mjs`、`scripts/rule-cases/r-gov-manual-review.cases.mjs`）；3 份标准（07/08/10）；`docs/规范维护.md`、`docs/门禁规范.md`；`docs/todo/20270101-规格证据口径与回填台账.md`（N-15 审计台账）；`AGENTS.md`；`.kiro/settings/templates/specs/tasks.md`、`.kiro/settings/rules/tasks-generation.md`（N-15 约定与模板）。
- **N-15 规格元数据回填（30 份）**：30 份审计范围 `spec.json`，独立核对仅 `phase`（12 份 `tasks-generated→implementation-complete`）与 `validation`（24 份补记三字段）键变化，其他键变化 0，既有 `final_verdict` 改写 0。
- **本规格自身（16 个）**：`tasks.md` 仅任务 1–5 勾选进度；`task-back/` 为任务 1–5 回执、review 与 brief（证据文件）。
- **边界**：`packages/**`、`package.json`、`pnpm-lock.yaml`、`scripts/check-all/**`（含 `STEPS`）、`docs/todo/20261231-todo项状态汇总.md`、`docs/todo/20261205-现状四问盘点.md`、`docs/项目结构.md`、`.repo-lint.yaml` 均 0 改动；无历史快照文档改动；`R-DESIGN-*` / `R-CONFIG-*` 判定方式与判据未被改动（07 仅补未复核说明，08 仅两条格式归一）；N-05 未被吸收进本规格。

## 6. 结论

- **V1 结论：`GO`**（最终 GO 由后续 V2 完成断言确认）
- 未满足需求 ID：**无**（29 个需求 ID 均已覆盖；需求 6.3 汇总台账改判由任务 6.3 承接）
- 证据：本文件 + `task-back/validate-full.log`（`pnpm check:all` RC=0，15 项全过，失败 0 条）+ `task-back/impl-2.md`、`impl-3.md`、`impl-4.md`、`impl-5.md`、`baseline-check-all.md`
- 复跑：`pnpm check:all`；证据产生后无代码/文档/规格数据改动，复用同一份日志。

exit=0
