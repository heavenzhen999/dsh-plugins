---
VERDICT: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2.md
---

## 结论摘要

- 五函数导出名、四个 record 字段名与 design C1 的 TS 契约逐字一致；`NegativeStatus` 三态、`type: null`、`line` 从 1 起、`file` 为 repo 相对路径均成立。
- 独立复算（探针在 `/tmp`，未入仓）：`clauses=142`、`ownership=19`、规则登记 `2+2+10`、`ignorePatterns=5`、`degrade=0`，与 `docs/standards/**` 实况（142 个 `## R-`、28 处立据核查、142 处负例复验）逐项吻合。
- 围栏跳过、块终止、零结果与解析异常可区分（`[]` vs 抛错）三项均以合成仓实测成立；无 `try/catch`、无第三方依赖，只用 `REPO_ROOT` / `readText` / `trackableFiles`。
- 边界：工作区新增仅 `scripts/lib/clauses.mjs` 与 `task-back/impl-1.2.md`；`roadmap.md` 改动 mtime 02:13 早于本任务（任务 1.1 卡已允许）。
- 门禁：`logs/task-1-2.log`（12:10，晚于最后一次代码改动 12:08:22）9 项全 `ok` + 「check:all 通过（9 项）」行，等价 RC=0。
- 唯一实质偏离是块边界放宽到「任意 `##`」，裁决为接受（理由见明细 F1），需由控制器把口径回写 design；无 Critical / Important 发现。

## 核实明细

### M1 回归与门禁
- 判据：9 项门禁、退出码 0。
- 命令：读 `logs/task-1-2.log`（不重复跑全量）。
- 输出摘要：首行 `$ node scripts/check-all.mjs`；末段 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` + `check:all 通过（9 项）`。核对 `scripts/check-all.mjs` 尾部：通过行只在 `failed.length === 0` 时打印，否则 `process.exit(1)` ⇒ 该行等价 RC=0。
- 新鲜度：`scripts/lib/clauses.mjs` mtime 12:08:22 < 日志 12:10，证据晚于最后一次代码改动。

### M2 占位标记 / 密钥
- `grep -nwE 'TODO|FIXME|HACK|XXX|TBD' scripts/lib/clauses.mjs` → RC=1（零命中）。
- `grep -niE 'secret|token|password|api[_-]?key'` → 零命中。

### M3 边界遵守
- `git status --porcelain` → ` M .kiro/steering/roadmap.md`、`?? .../impl-1.2.md`、`?? scripts/lib/clauses.mjs`。
- `git show --stat HEAD`（bd762764，任务 1.1）→ 只含 spec 目录 8 文件，`grep -c clauses.mjs` = 0：本任务未混入 1.1 提交。
- `roadmap.md` mtime = 02:13:04，早于本任务开工（12:08），内容为「阶段 7」roadmap 文案（规格期产物），且 tasks.md 1.1 明列「只允许 `roadmap.md` 与本 spec 目录」。
- 未改 `check-standards.mjs` / `check-repo.mjs` / 条款 / 登记表 / 配置 / tasks.md。

### M4 静态面
- 模块经 `node` 直接 import 成功（两次探针均正常执行）⇒ 语法与顶层 import 无运行期敏感问题。
- 导入只有 `node:path` 的 `join` 与 `./repo.mjs` 的 `REPO_ROOT` / `readText` / `trackableFiles`；与 `check-standards.mjs:12-14` 同法（既有脚本一律直连 `node:path`，不构成 design.md:59「经 repo.mjs 间接使用」的偏离）。
- `fmt:check` 在门禁内为 ok。
- FYI：`.oxlintrc.json` 的 `ignorePatterns` 含 `**/lib/**`，`scripts/lib/**` 不在 oxlint 判定面，`pnpm lint` 绿不构成对该文件的检查；本任务不改配置（越界），登记备查。

### M5 契约逐字比对（design.md:275-315）
- 导出恰 5 个：`readClauses` / `readOwnership` / `readRuleRegistry` / `readIgnorePatterns` / `readDegradeRegistry`（`grep -c '^export function'` = 5），均无参。
- `ClauseRecord` 7 字段全对：`id` / `file` / `line` / `type` / `hasJudgeLine` / `hasEvidence` / `negativeStatus`。
- `type` 取值实测只出现 `'机械' | '人工' | null`（当前 142 条全 `null`，与需求引言「无一条标明类型」一致）；`hasJudgeLine` 用布尔区分「无判定方式行」与「有行但首句不合契约」，与 design 注释「null = 首句缺失（范围外旧态）」的读法一致（142 条均有行、均无合法首句 ⇒ null）。
- `negativeStatus` 三态：实测 `{'未复核':142}`，无第四态。
- `OwnershipRow` / `RuleRegistryRow` / `DegradeRow` 字段名、类型、`clause: string | null`、`source: 'ctx-get' | 'other'` 全对。
- `line` 从 1 起、指向标题行：逐条复核 142 条，`badLine=0`（比对每条的 `file` 第 `line` 行确以 `## <id> ` 开头）；`badFile=0`（全部存在、非绝对路径）；`dupId=0`。
- 值域微偏（F2）：`carriers` / `commands` / `status` 设计注释为「列原文」，实现经 `cellText` 去反引号。

### M6 计数复算（我的探针 `/tmp/probe-rv12.mjs`，RC=0）
- `clauses=142`，覆盖 19 份文件：与 `grep -c '^## R-' docs/standards/[12]-*.md` 合计 142 一致；唯一含围栏的 `1-client-locales与样式.md`（4 行围栏、2 块）块内无 `## R-`，故两种统计口径同值。
- `ownership=19`，前缀清单 = `门禁规范.md` §1 表 15-34 行中的 19 个前缀行；第 20 行「维护层」按 `CLAUSE_PREFIX` 正确排除。
- 规则登记 `builtin=2 / thirdParty=2 / local=10`：与 `1-common-规则集承载.md` 三表实际行数一致；`thirdParty` 行的 `warn` 取到（`typescript/no-this-alias`），本地 10 行取统一声明 `error`，规则名去 `dsh/` 前缀。
- `ignorePatterns=5`：`**/node_modules/**`、`**/lib/**`、`**/coverage/**`、`docs/**`、`**/*.d.ts`，与文档 102 行「现有五项」逐项一致。
- `degrade=0`：`2-common-能力降级.md` 尚无「降级点登记」节（任务 5.7 建），返回 `[]` 即调用方信号，符合任务卡。

### M7 字段真值抽查（4 条，跨 4 文件，含带/不带立据核查与围栏块）
- `R-1-CL-I18N-6` @ `1-client-locales与样式.md:64`：标题行对；判定方式行为散文（无首句）⇒ `type=null, hasJudgeLine=true`；负例复验行首 `未复核` ⇒ `未复核`；块内无立据核查（块到文件末）⇒ `hasEvidence=false`；该条之后有两个围栏块，未干扰字段。
- `R-2-CM-DEP-3` @ `2-common-包间依赖矩阵.md:50`：判定方式行 `人工核验：…` ⇒ `type=null`；58 行 `**立据核查**` ⇒ `hasEvidence=true`（全仓 28 处之一，需求 4.3 指定保留的那条）。
- `R-1-CM-RS-4` @ `1-common-规则集承载.md:42`：46 行 `pnpm check:standards 无 …` ⇒ `type=null`；48 行 `未复核——` ⇒ `未复核`；块在 52 行 `## 规则集登记` 处终止 ⇒ `hasEvidence=false`（登记节 102 行前无四前缀行，故两种边界口径同值）。
- `R-1-CM-GIT-1` @ `1-common-GIT.md:12`：块 12–21（`---` 不截断），无立据核查 ⇒ `hasEvidence=false`；无误报。
- 全量对照：`grep -c '^\*\*立据核查\*\*'` 合计 28 = 探针 `hasEvidence` 28；`^\*\*判定方式\*\*` 142、`^\*\*负例复验\*\*` 142 = 探针 `hasJudgeLine` 142 / `negativeStatus` 142。

### M8 围栏跳过与块边界（合成仓 `/tmp/rv12-fake`，git 仓 + 2 份 `[12]-*.md`，RC=0）
- 围栏内 `## R-9-CM-FAKE-1 · …` + `**判定方式**：人工判定。` + `**立据核查**：…` ⇒ 不产出记录（只读出 2 条），且不污染上一条（`R-1-CM-A-1` 保持 `type=机械`、`hasEvidence=false`）。
- `### 三级子标题` 不截断块（`R-1-CM-A-2` 仍读到其后的 `**立据核查**`，`hasEvidence=true`）。
- 块边界反证：条款 `R-2-CM-B-1` 之后是 `## 登记节` + `**立据核查**`，实现口径下 `hasEvidence=false`。若按 design.md:262 字面（只认 `## R-`）该行会外溢到 B-1，`hasEvidence` 由 false 变 true ⇒ 机械族会产生 S4 误报。这是 F1 裁决的关键证据。

### M9 零结果与解析异常可区分
- 在 `/tmp`（非 git 仓）import 后调 `readClauses()` → 抛 `git ls-files 不可用，无法确定 docs/standards 的可入库文件面`（非返回 `[]`）。
- `readDegradeRegistry()` 在真仓节缺席时返回 `[]`（零结果信号）。
- 模块内无 `try/catch`（`grep -nE '\btry\b|catch'` 仅命中 JSDoc 规则陈述）。
- 结构异常上抛：本地表有表而缺「N 条全部 `<状态>`」声明时 `throw`（clauses.mjs:253-255），符合 design.md:591「不吞异常」。

### F1 块边界偏离（disclosed；裁决：接受，需回写设计口径）
- 设计原文 `design.md:262`：块到下一个 `## R-` 或文件末。
- 实现 `clauses.mjs:20-21, 144-155`：块到下一个任意 `## `（`LEVEL_TWO_HEADING = /^## /`）。
- 事实：19 份条款文件里非条款二级标题仅 1 个（`1-common-规则集承载.md:52 ## 规则集登记`），其 52–102 行无四前缀行 ⇒ 当前 142 条记录的字段在两口径下完全相同（M7 已逐条对照）。合成仓反证见 M8：字面口径会把登记节前缀行算进末条条款。
- 裁决：属对设计意图（条款块只含条款正文；design.md:39 降级点登记节、:188 登记面后续扩充都在条款之后）的忠实细化，且已由实现者在 `impl-1.2.md:10` 显式登记，不是静默替换 ⇒ 不阻断。
- 遗留风险：若将来条款块内出现二级子标题，块被提前截断，判定方式/立据核查行会被丢弃 → S3/S4 漏报（漏判侧）；当前 0 例（`###` 共 9 处，都不终止块）。建议控制器把该口径回写 `design.md` C1（本任务边界内不得改设计）。

### F2 归属表三个文本字段非严格「原文」（Suggestion）
- 位置：`clauses.mjs:59-61, 217-220`。`cellText()` 去反引号后再赋值；design.md:290-293 注释为「列原文」。
- 影响：字段名与类型逐字一致；下游 S5 只用 `prefix.startsWith(row.prefix)`，S6 用规则名/状态，`status` 比对 `已落地` 也不含反引号 ⇒ 无功能影响。仅当后续要原文回显/逐字比对时需注意。

### F3 单行丢弃与声明条数未校验（Suggestion）
- `clauses.mjs:238-249`：状态单元格解析不到 `off|warn|error` 的行被静默跳过（非「零结果」信号），可能掩盖结构错误。
- `clauses.mjs:50, 250-259`：本地表统一声明的 `\d+ 条全部` 中的数字被忽略，声明 10 条而表 9 行不会在解析层报错。
- 当前数据无影响（2/2/10 与文档一致）；建议在 C2 的 S6 补「声明条数 = 行数」与「每行状态可解析」。

### F4 跨任务说明（FYI）
- `ClauseRecord` 只带标题行号（design.md:282），不含判定方式行原文/行号；任务 1.3 的 S3「以机械/人工开头但整体不等于」三段判别与「违规行落判定方式行」需 C2 自行重读文件，存在解析逻辑重复风险。属设计契约本身的口径，不是本任务偏离。
- 整份条款文件缺席（未被 git 跟踪或文件名不合 `[12]-*.md`）时 C1 不报错、仅少记录；design.md:319 的不变量实际由 C2 的 S1/S2 索引等集兜住，建议 1.3 保持该双边等集。

### 测试质量 / RED
- design.md:611 与 Non-Goals 明确「本 spec 不建判定器常驻测试」，故 RED 阶段 N/A；验收由一次性探针 + 全量门禁构成。实现者探针不入仓、不可复跑，我以 `/tmp` 独立探针复现了全部计数与两项合成用例，结论一致。
