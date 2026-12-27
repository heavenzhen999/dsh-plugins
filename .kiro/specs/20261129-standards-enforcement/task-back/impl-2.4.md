---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
ROUND: 第 1 轮整改（F-1 / F-2 / F-3 + S-1 / S-7 / S-8）
EVIDENCE: logs/task-2-4.log, logs/task-2-4-red.log, logs/task-2-4-green.log, logs/task-2-4-inject-a.log, logs/task-2-4-inject-b.log, logs/task-2-4-inject-d.log, logs/task-2-4-inject-e.log, logs/task-2-4-f1-reverse.log, logs/task-2-4-f1-forward.log, logs/task-2-4-f2-empty.log, logs/task-2-4-f2-badjson.log, logs/task-2-4-f3-short.log, logs/task-2-4-f3-unknown.log, logs/task-2-4-f3-level.log, logs/task-2-4-s2.log, logs/task-2-4-restore.log, logs/task-2-4-parser.log
---

## 变更摘要

- `scripts/check-standards.mjs`：新增 S6 段（`R-1-CM-RS-2` / `R-1-CM-RS-3`）。三件事：三张规则登记表 ⇄ `.oxlintrc.json` 启用面（`rules` ∪ `overrides[*].rules`）双向等集、逐规则逐面状态一致、静音账（`off` / `warn` + `ignorePatterns` 逐项）。头注由「五组判据（S1–S5）」改「六组（S1–S6）」并补 S6 一条；`import` 增三个解析器；通过摘要追加 `20 条规则登记 / 20 条启用`。**S1–S5 判定逻辑一行未动**（`git diff -U0` 只有 `@@ -4`、`@@ -14,0`、`@@ -25`、`@@ -268` 四个 hunk，前三处是头注与 import）。
- `scripts/lib/clauses.mjs`：`readIgnorePatterns()` 重写为「只认小表首列」；新增 `readSilenceLedger()`；`readRuleRegistry()` 的每行从状态列自由文本抽 `overrideMention` / `overrideOnly` 两个字段；`REGISTRY_FILE` 提为常量。
- `docs/standards/1-common-规则集承载.md`：只改「判定器状态」那一句（`+1/−1`，一个 hunk），见下方 S-7。
- `.oxlintrc.json` 一字节未改（C5 只读面）；全部注入以 `/tmp` 备份还原，`git status` 无残留。

## 第 1 轮整改（评审 `review-2.4.md`）

### F-1 · `ignorePatterns` 反向分支已删除

- **原实现**：`registeredPatterns` 里有、`cfg.ignorePatterns` 里没有的项报 `R-1-CM-RS-2`（「已登记，但配置启用面没有它」）。
- **整改**：删掉整段反向比对。现在只判卡面规定的一个方向——配置有而静音账缺 → `R-1-CM-RS-3`。依据：`R-1-CM-RS-2` 的主体是「规则集按来源三组登记……组内规则名清单」，`ignorePatterns` 不在任一组清单内；`R-1-CM-RS-3` 的原文只把「未登记的静音」定为违规，反向（账上有、配置已无）没有条款定义——这是条款缺口，不借编号字面补齐。
- **自验**：删 `"**/lib/**"`（登记表仍有）→ **RC=0、0 条**（整改前 RC=1、1 条 RS-2，见 `task-2-4-f1-reverse.log`）；反向能力未丢，正向仍判：加 `"**/dist/**"` → RC=1、1 条 `R-1-CM-RS-3`（`task-2-4-f1-forward.log`）。
- **欠账**：反向差异交 6.3——需先给 `R-1-CM-RS-3` 补一句「登记而配置无对应静音项同为违规」，再随判据同批加回（CONCERNS S-3 同族）。

### F-2 · 零行守卫改为「看该面是否解析成功」

- **根因**：原守卫只看另一侧集合非空，反向分支只判 `registeredPatterns.length > 0`，配置面解析失败时仍执行 → 1 条守卫放大成 6 条。
- **整改**：四个解析面各自算一个可用标志 `registryOk` / `configOk` / `silenceOk` / `patternsOk`，**只看该面自己解析出的条数**；每条依赖判定同时要求涉及的两面都可用（等集与状态：`registryOk && configOk`；静音逐项：`silenceOk && configOk`；`ignorePatterns`：`patternsOk && configOk`）。任一面归零 → 该面报 1 条，依赖它的判定整体跳过。
- **自验**：`{"rules":{},"overrides":[]}` → **1 条**、RC=1；非法 JSON → **1 条**、RC=1（整改前均 6 条）；恢复后 RC=0。

### F-3 · `overrideOnly` 改为 fail-closed

- **原实现**：正则 `仅\s*`?overrides`?` 认不出「仅在」等写法即当普通行，作用域判据静默失明（评审实测 RC=0 全绿）。
- **整改**（三段，缺一不可）：
  1. **放宽但仍 fail-closed**：状态单元格抽出 `overrideMention`（是否提到 `overrides`）与 `overrideOnly`（是否「仅 / 只 / 限 … overrides」）两个字段。`overrideMention && !overrideOnly` → 报 `R-1-CM-RS-2`「状态列提到 overrides 但认不出作用域形态，作用域无法判定」并 `continue`。判据是「认不出就报」，不是「多列几个同义词」。
  2. **级别认不出按不一致**：`levelOf` 返回 `null` 时不再 `continue` 跳过——键存在即算启用，`null` 参与比对，消息写「无法识别的级别」。
  3. `overrideOnly` 行仍要求主 `rules` 面无同名键（原断言保留）。
- **自验**：`no-var` 状态列改「仅**在** overrides」+ 主 `rules` 加 `no-var: error` → RC=1、1 条（整改前 RC=0）；改成「在 overrides」（提到、无作用域词）→ RC=1 的「认不出作用域形态」；override 值改 `true` → RC=1 的「无法识别的级别」。

### S-1（+ S-2 同处消解）· 取行限定在表格数据行

- 原实现取「文档里首次带反引号出现」，会指到前文举例（`no-var` 报 `:70`）。现改为只在前置计算好的**表格数据行**（`trim().startsWith('|')`）里找，实测 `no-var` → `:77`、`no-console` → `:76`。
- 同一行代码的取行入参由 `row.rule` 改为报告用的展示键：本地组因此也能定位（`dsh/no-any` → `:98`），S-2 随之消解（见 CONCERNS 表）。

### S-7 · 「三处」改为实况「四处」

- **原句**（本票第 1 轮写入）：`…，三处解析任一为零行即按本组编号各报一条。`
- **新句**：`…，四处解析面（三张规则表、`.oxlintrc.json` 启用面、静音账、`ignorePatterns` 小表）任一为零行即按本组编号各报一条。`
- 仍是同一行就地改写，该文件净变更 `+1 / −1`、一个 hunk。卡面原文的「三处」属卡面欠账，未动 `tasks.md`，记 CONCERNS。

### S-8 · 证据落点

- 日志全部落在 `.kiro/specs/20261129-standards-enforcement/logs/`，front matter 的 `EVIDENCE` 列 17 项与该目录实际文件**一一对应**（路径按 `{spec}/` 相对解析）。仓库根 `logs/` 下不再留同名副本。

## 解析面口径（整改后）

### 一、三张规则登记表

- 靠表头列名 + 列位认表（复用 `findTable`）：组一 `规则 / 状态 / 理由 / 对应条款`（7 行）、组二 `规则 / 来源插件 / 状态 / 理由`（2 行，状态在第 3 列）、组三 `规则 / 条款`（11 行，状态取本节「N 条全部 `<状态>`」统一声明）。列名或列序一变即视为找不到表，不猜列义。
- **规则键归一**：组三登记时已去掉 `dsh/` 前缀，比对前由 `configKeyOf(row)` 补回；其余组按原文键比对。

### 二、静音账与 `ignorePatterns` 小表

- **静音账主表**（`规则 / 静音形态 / 移除条件`）：只取**首列规则键**，四行。
- **`ignorePatterns` 小表**（`静音项 / 理由 / 对应条款`）：只取**首列 glob**。自检：`parsed=["**/node_modules/**","**/lib/**","**/coverage/**","docs/**","**/*.d.ts"]`、`sameOrder=true`；`**/lib/**` 行理由里的 `scripts/lib/**`、`src/**`、`packages/*/lib/**` 不再混入。
- 两表同段、首列语义不同（规则键 vs glob），靠表头区分。

### 三、`overrides` 自由文本怎么抽级别、判到哪一层

- 级别：字符串直取；`["warn", {…}]` 取首项；数字档 `0/1/2` 归一；**认不出记 `null` 并按「不一致」报**。
- 作用域：`overrideMention` / `overrideOnly` 两字段；提到但认不出 → fail-closed 报错。现命中 5 行（`no-console` / `no-var` / `eqeqeq` / `no-debugger` / `no-unused-vars`），两字段集合相同。
- 判定层次：启用面 = 主 `rules` 键 ∪ 全部 `overrides[*].rules` 键（同键多处出现只算一次，级别用 Set 去重后逐个比对）；`overrideOnly` 行要求主 `rules` 面无该键且 override 级别等于登记状态；其余行要求该键**在每个出现面**的级别都等于登记状态。
- 不判：状态列里 glob 与 `overrides[*].files` 是否一致（自由文本无列位，改列才判，2.3 CONCERNS 4 已定）。

### 四、零行防护（四处，各 1 条）

| 解析面 | 标志 | 零行时 | 依赖判定 |
| --- | --- | --- | --- |
| 三张规则登记表 | `registryOk` | `R-1-CM-RS-2`（落登记文档） | 等集 + 状态 |
| `.oxlintrc.json` 启用面（含坏 JSON） | `configOk` | `R-1-CM-RS-2`（落 `.oxlintrc.json`） | 等集 + 状态 + 静音逐项 + `ignorePatterns` |
| 静音账主表 | `silenceOk` | `R-1-CM-RS-3`（落登记文档） | `off` / `warn` 逐项 |
| `ignorePatterns` 小表 | `patternsOk` | `R-1-CM-RS-3`（落登记文档） | `ignorePatterns` 逐项 |

## 红绿证据明细

注入一律 `/tmp` 备份还原（评审教训：不对未提交的 tracked 文档用 `git checkout`）；`node scripts/check-standards.mjs` 直跑取真实退出码。

| 项 | 注入 | RC | 条 | 首条输出 / 结果 |
| --- | --- | --- | --- | --- |
| RED | HEAD 代码 + 主 `rules` 加未登记规则（第 1 轮，S6 未落地） | **0** | 0 | `check:standards通过（19 个族登记、143 条条款）` → S6 缺失已证伪 |
| A | 主 `rules` 加 `"unicorn/no-array-for-each": "error"` | 1 | 1 | `docs/…: R-1-CM-RS-2: 规则 unicorn/no-array-for-each 已启用，但三张登记表未登记` |
| B | `dsh/no-change-history` 由 `error` 改 `off` | 1 | 2 | `docs/…:101: R-1-CM-RS-2: …登记状态 error 与配置 rules 面的 off 不一致`；`.oxlintrc.json:13: R-1-CM-RS-3: …静音（rules 面 off）未在静音账登记` |
| D | 删 `ignorePatterns` 小表表头 | 1 | **1** | `docs/…: R-1-CM-RS-3: \`ignorePatterns\` 小表解析到 0 行：S6 无从判定静音项的登记` |
| E | 五张表头全删 | 1 | 3 | `docs/…: R-1-CM-RS-2: 三张规则登记表解析到 0 行…`（另两条 RS-3，每面各 1） |
| F-1a | 删 `"**/lib/**"`（登记表仍有） | **0** | 0 | `check:standards通过（…20 条规则登记 / 20 条启用）`——反向分支已删，不再伪造 RS-2 |
| F-1b | `ignorePatterns` 加 `"**/dist/**"` | 1 | 1 | `.oxlintrc.json:40: R-1-CM-RS-3: ignorePatterns 项 **/dist/** 未在静音账登记` |
| F-2a | 配置改 `{"rules":{},"overrides":[]}` | 1 | **1** | `.oxlintrc.json: R-1-CM-RS-2: 配置启用面解析到 0 条规则…` |
| F-2b | 配置改成非法 JSON | 1 | **1** | 同上（整改前两者均 6 条） |
| F-3a | `no-var` 状态列改「仅**在** overrides」+ 主 `rules` 加 `no-var: error` | 1 | 1 | `docs/…:77: R-1-CM-RS-2: 规则 no-var 登记为仅 overrides 文件面启用，但主 rules 面也启用了`（整改前 RC=0） |
| F-3b | `no-var` 状态列改「在 overrides」（提到、无作用域词） | 1 | 1 | `docs/…:77: R-1-CM-RS-2: 规则 no-var 的状态列提到 overrides 但认不出作用域形态，作用域无法判定` |
| F-3c | override `"no-console": true`（级别认不出） | 1 | 1 | `docs/…:76: R-1-CM-RS-2: 规则 no-console 的登记状态 error 与配置 overrides 面的 无法识别的级别 不一致` |
| S-1/S-2 | 删 `dsh/no-any`（登记而未启用） | 1 | 1 | `docs/…:98: R-1-CM-RS-2: 规则 dsh/no-any 已登记，但配置启用面没有它`（整改前无行号；`no-var` 曾误指 `:70`） |

- **恢复**：上表 12 次注入逐条还原后复跑，`task-2-4-restore.log` 13 行全部 `RC=0` + `通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）`；13 行对应 12 个用例——F-3a 首次注入的配置锚点写错（`no-inline-style` 实为 `dsh/no-inline-style`）未生效，按正确锚点重跑一次，两次还原均 RC=0。A / B / D / E / F-1a / F-1b / F-2a / F-2b / F-3a / F-3b / F-3c / S-2 各复现一次。
- **基线绿**：`task-2-4-green.log` RC=0；**解析器**：`task-2-4-parser.log`（`parsed` 5 项、`sameOrder=true`、`silence` 4 项、`registryRows=20`、`overrideMention` = `overrideOnly` = 5 行）。
- **全量门**：`task-2-4.log` = `check:all 通过（9 项）`、RC=0，时间 14:46 晚于最后一处代码改动（14:45 之前）。
- **工作区**：`git status --porcelain` = 3 个 `M`（文档 + 两个脚本）+ 2 个 `??`（本回执与 `review-2.4.md`）；`git diff --cached` 空；未 `git add`、未 commit；仓库根无临时配置残留。

## 未触碰面

- `.oxlintrc.json`（C5 只读）、S1–S5 判定逻辑与 S3 旧口径豁免、`scripts/oxlint-plugin-dsh/**`。
- `docs/standards/1-common-规则集承载.md`：条款块 `R-1-CM-RS-1`～`-5`、三张规则表、静音账与 `ignorePatterns` 小表的单元格文字，均未动；只改「判定器状态」一句。
- `docs/门禁规范.md`、`docs/规范维护.md`、`docs/todo/**`、`docs/standards/` 其余 16 份、`tasks.md`：未动。

## CONCERNS（整改后实况，按评审编号）

| 编号 | 状态 | 说明与去向 |
| --- | --- | --- |
| F-1 | 已消解 | 反向分支删除；反向差异交 6.3（需先补 `R-1-CM-RS-3` 条款句再随判据加回） |
| F-2 | 已消解 | 守卫改为「各面自身是否解析成功」，坏 JSON / 空配置各 1 条 |
| F-3 | 已消解 | `overrideMention` + `overrideOnly` 双字段、认不出即报、级别 `null` 按不一致 |
| S-1 | 已修 | 取行限定表格数据行；`no-var` `:77`、`no-console` `:76` |
| S-2 | 已随 S-1 消解 | 取行入参改为展示键；`dsh/no-any` → `:98`（同一行代码，未另开改动面） |
| S-3 | 交 6.3 | 单张表表头丢失不触发零行守卫，会放大成 N 条「已启用，但三张登记表未登记」；属「三处」口径的边角，本票未改判据 |
| S-4 | 交 6.2 | `docs/门禁规范.md:21` 的状态描述在 S6 落地后已过期；另：本卡 `_Requirements: 8.4, 8.3_` 与 `tasks.md:305`（8.3 由 6.2 承接）不一致，建议控制器校正 2.4 卡面的 Requirements 归属 |
| S-5 | 交 `tasks.md` 校正 | 本卡 `_Boundary: C2, C5, C7_` 未含 C1，但 S6 必须改 `scripts/lib/clauses.mjs`（C1）。改动正当（design C1 拥有解析层，2.3 评审 S-4 已把「首列为唯一 glob 入口」交 2.4），边界行缺 C1 需补 |
| S-6 | 交 6.3 | 本地表缺「N 条全部 `<状态>`」统一声明时 C1 抛异常、无条款行；design C1 允许异常上抛，属既有口径 |
| S-7 | 已修（卡面欠账留 6.3） | 文档句改「四处」并点名第四处；代码注释同口径；**卡面原文仍写「三处」**，未动 `tasks.md` |
| S-8 | 已处理 | 日志落 `{spec}/logs/`，`EVIDENCE` 17 项与文件 1:1 |
| C-1 | 待评审确认 | `clauses.mjs` 是加法扩展：新增 `readSilenceLedger()` 导出、`RuleRegistryRow` 增 `overrideMention` / `overrideOnly`。设计 C1 清单原为 5 个导出，理由：静音账主表是零行防护要求的**独立解析面**（需单独报 1 条），override 作用域只存在于状态列自由文本；不扩接口只能在 C2 重复解析，违反「C1 只做解析」 |
| C-2 | 交 6.3 | `docs/todo/20261026-规范落地差距.md:60` 仍把 `R-1-CM-RS-2/3/4` 的元断言记为「未落地」，实际全已落地；删该行超出本票允许改的文字 |
| C-3 | 待评审确认 | 静音账「静音形态」列不参与判定：只判「是否在静音账」；级别一致性由登记表状态列 ⇄ 配置这条链覆盖（两侧同源）。票面只要求「有登记」 |

## BLOCKER

无。

## MISSING

无。

---

## 给控制器的回执

- STATUS: READY_FOR_REVIEW
- TASK: 2.4
- TASK_BRIEF: 落地 S6——三张规则登记表与 `.oxlintrc.json` 启用面双向等集且状态一致（`R-1-CM-RS-2`）、`off` / `warn` 与 `ignorePatterns` 逐项在静音账登记（`R-1-CM-RS-3`）、解析面零行各报一条；`.oxlintrc.json` 只读。
- FILES_CHANGED: `scripts/check-standards.mjs`（+189/−3）、`scripts/lib/clauses.mjs`（+71/−21）、`docs/standards/1-common-规则集承载.md`（+1/−1，只改判定器状态句）、本回执。
- REMEDIATION: F-1 删 `ignorePatterns` 反向分支（反向交 6.3）；F-2 守卫改「各面自身解析成功」四标志、坏 JSON / 空配置实测各 1 条；F-3 `overrideMention` + `overrideOnly` fail-closed、级别 `null` 按不一致；S-1 / S-2 取行限定表格行且用展示键（`:77` / `:98`）；S-7 文档句改「四处」；S-8 日志与 `EVIDENCE` 落 `{spec}/logs/` 并 1:1 对齐。
- REQUIREMENTS_CHECKED: 8.4（登记面与启用面等集且状态一致）、8.3（静音必须登记）。
- DESIGN_CHECKED: C2 的 S6 行（判什么 / 报出编号 / 违规落点）；C1（解析与判定分层、零结果不伪造）；C7（判定器状态段就地改写为已落地）。
- RED_PHASE_OUTPUT: HEAD 代码注入 `"unicorn/no-array-for-each": "error"` → `check:standards通过（19 个族登记、143 条条款）`、RC=**0**，S6 缺失已证伪。
- TESTS_RUN: 基线 `check:standards` RC=0（20/20）；12 次注入各自 RC=1（F-1a 预期 RC=0）、编号与落点如证据表；12 次恢复复跑全 RC=0；解析器自检通过；`pnpm check:all` 9 项 ok、RC=0（`logs/task-2-4.log`，晚于最后一次改动）。
- CONCERNS: S-3 / S-4 / S-6 / C-2 交 6.2 / 6.3，S-5 交 `tasks.md` 校正，C-1 / C-3 待评审确认，均不阻断。
- BLOCKER: 无。
- BLOCKER_REMEDIATION: N/A。
- MISSING: 无。
- EVIDENCE: `.kiro/specs/20261129-standards-enforcement/logs/`（17 个 `.log`，含全量门、红、绿、注入 12 份、恢复汇总、解析器自检）。
