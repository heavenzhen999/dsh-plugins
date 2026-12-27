---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: logs/task-2-3.log, logs/task-2-3-keys.log
REVIEW_ROUND: 第 2 轮整改（F-4 + 静音表五行反查）
---

## 变更摘要

只改 `docs/standards/1-common-规则集承载.md` 的 `## 规则集登记` 一节（六个 hunk 全部落在该节内，条款块 12–58 行零改动）。累计三轮改动都是就地改写，没有新增段落、没有补丁段、没有表格结构变动；本票文档净 `+18 / −4`，-U0 仍是原来的 6 个 hunk。

- 第 1 轮（首轮对齐）：头部真源补 `overrides[*].rules`；判定器状态段改写为 S1–S5 实际覆盖面并指向 2.4 的 S6；§一「覆盖条款族」补 `R-1-HS-LIFE-6` / `R-1-CM-TYPE-9` 两族；§一 表补五条 override 规则；§三 表补 `dsh/no-inline-style`；`ignorePatterns` 由一句式说明改为三列小表。
- 第 2 轮（评审 2.3 整改）：F-1 `**/lib/**`、F-2 S3 描述、F-3 `docs/**` 三行就地改写，S-1 补回 S1/S2 的「前缀一致」两半。
- 第 3 轮（本轮，评审第 2 轮）：F-4 `**/*.d.ts` 行改写；并按同一口径把静音表五行逐行反查，`**/lib/**` 行补上背后的 1 处有意放行命中。

## 第 2 轮整改（F-4 + 静音表五行反查）

### F-4 · `**/*.d.ts` 行的静音理由与覆盖面不符（阻塞 → 已消解）

- **原句**（:126）：声明文件无运行时代码，`dsh/*` 的代码形态条款在此没有判定对象 ／ 对应条款列：`—（无运行时代码，不在判定面内）`
- **新句**（:126）：理由列拆成两类对象——「其一是各包 `lib/`（含 `lib/types/`）下由 `tsc` 生成的 292 个 `.d.ts` 构建产物，无运行时代码，不判」；「其二是 `packages/*/src/client/contracts/css-modules.d.ts` 的 10 个**手写垫片**：CSS Modules 的类型垫片只能以 `export default classes` 暴露类名映射（缺这份垫片时 `typecheck` 会在 `import css from '…module.css'` 处报找不到模块），移除本静音项后这 10 个文件各命中一条 `dsh(no-default-export)`（8 个在 `:8:3`，`dsh-plugin-shared` 与 `dsh-prompt-hub` 因文件头多两行注释在 `:12:3`），属**有意放行**」；补一句「本仓 `.d.ts` 全部即这两类（手写 10 + 产物 292）」；尾句写收窄方向「把静音收窄为 `packages/*/lib/**/*.d.ts`，或对 `contracts/*.d.ts` 加 override；动 `.oxlintrc.json` 超出本票只读范围」。对应条款列改为 `R-1-CM-TYPE-8`（10 个 `css-modules.d.ts` 垫片须 `export default`，属有意放行；产物侧 `.d.ts` 无判定对象）。
- **自验（先跑后写，非照抄结论）**：在仓库根放临时配置 `.oxlintrc.probe5.json`（只有配置副本，规则与 override 与现配置一致，仅删 `**/*.d.ts` 一项），跑 `npx oxlint -c .oxlintrc.probe5.json packages` → **`Found 0 warnings and 10 errors`，`Finished in 713ms on 639 files`**（基线现配置同路径为 `629 files`、`0 errors`，差值恰为 10 个 `.d.ts`）。10 处命中全为 `dsh(no-default-export)`，逐文件行号：`dsh-plugin-shared` 与 `dsh-prompt-hub` 在 `:12:3`，其余 8 个包（`cost-panel` / `figma-mcp` / `git-worktree` / `open-design-mcp` / `open-in-editor` / `session-notification` / `ui-plus`）在 `:8:3`。与评审给的数字一致。临时配置跑完即删，`git status` 无残留。

### 静音表五行反查（同一口径：临时移除 → 数命中 → 定性）

每行都单独删掉一个 `ignorePatterns` 项生成临时配置，跑 `npx oxlint -c <临时配置>`，跑完删除临时配置。基线：`scripts packages` → `643 files / 0 errors`。

| 静音项 | 移除后新增进入判定的文件 | 移除后命中 | 定性 | 落到哪句 |
| --- | --- | --- | --- | --- |
| `**/node_modules/**` | 0 | 0 | 第三方依赖安装产物，非本仓源码；且 pnpm 的 `node_modules` 条目全是符号链接，oxlint 不跟随，`.gitignore:3` 的 `node_modules/` 另有覆盖——该项与 `.gitignore` 重叠，属防御性重复，不承载任何判定 | :122 未改（原文属实） |
| `**/lib/**` | +8（`651 files`；即 `scripts/lib/**` 的 8 个手写源码。`packages/*/lib` 的 319 个产物仍由 `.gitignore` 的 `lib/` 排除，不进判定） | **1**：`scripts/lib/plan-coordinate.mjs:10:1` → `dsh(no-plan-coordinate)`，承载 `R-1-CM-DOC-2` | **有意放行**：该文件是计划期坐标的形态真源，`:10` 的注释必须列出 `00 §3.1`、`模块 06`、`任务 04`、`P-03`、`波 A` 这些坐标样例来说明 `PLAN_PATTERNS` 判什么；不是违规、不入 `docs/todo/`。判定真空指「改 `scripts/lib/**` 时 `pnpm lint` 绿灯不代表通过」，与这处命中无关 | :123 本轮增补（见下） |
| `**/coverage/**` | 0 | 0 | `vitest` 覆盖率产物，非手写代码；工作区当前无 `coverage/` 目录，`.gitignore:12` 的 `coverage/` 另有覆盖 | :124 未改（原文属实） |
| `docs/**` | 0 | 0（扫 `docs` → `No files found to lint`） | `oxlint` 不解析 `.md`，`docs/` 下无 JS/TS；文档面的坐标由 `check-repo.mjs` 的 `coordinates` 段判（三类宿主） | :125 第 2 轮已改（F-3），本轮复核仍成立 |
| `**/*.d.ts` | +10（`639 files`；全部为 `packages/*/src/client/contracts/css-modules.d.ts`） | **10**：全 `dsh(no-default-export)`（`8` 处 `:8:3`、`2` 处 `:12:3`） | **有意放行**：CSS Modules 类型垫片必须以 `export default classes` 暴露类名映射 | :126 本轮改写（F-4） |

- 结论：五行里只有 `**/lib/**` 与 `**/*.d.ts` 两行属「一个 glob 两种语义、其中一半有真实命中」，现均已如实登记；`**/node_modules/**` / `**/coverage/**` / `docs/**` 三行经反查各自成立（其中 `**/node_modules/**` 的静音与 `.gitignore` 重叠，见 CONCERNS 7）。

### `**/lib/**` 行的本轮增补

- **增量原文**（第 2 轮写入的版本）：……也没有替代判定——改这些文件时 `pnpm lint` 绿灯不代表通过。收窄方向 ／ 对应条款列：`scripts/lib/**` 侧 —（**判定真空**，见 `tasks.md` 实现注记）
- **增量新句**（:123）：在「也没有替代判定」之后插入「该面背后有 1 处命中：`scripts/lib/plan-coordinate.mjs:10` 的 `R-1-CM-DOC-2`，属**有意放行**——该文件是计划期坐标的形态真源，注释必须列出 `00 §3.1`、`模块 06`、`任务 04`、`P-03`、`波 A` 这些坐标样例来说明 `PLAN_PATTERNS` 判什么，不是违规」；对应条款列同步改为 `scripts/lib/**` 侧 `R-1-CM-DOC-2`（1 处有意放行：坐标形态真源）+ **判定真空**（改该面时 `pnpm lint` 绿灯不代表通过，见 `tasks.md` 实现注记）。判定真空那半句原样保留。
- **依据**：`scripts/lib/plan-coordinate.mjs:2`（文件自陈「计划期坐标的形态真源（`R-1-CM-DOC-2`）」）与 `:10`（列出六种坐标样例的注释）；移除 `**/lib/**` 的探针输出为该文件 `:10:1` 唯一命中。该源文件未改。

## 第 1 轮整改（沿用结论）

### F-1 · `**/lib/**` 静音理由与覆盖面不符

- **原句**（:123）：`tsc` 的构建产物，与 `src/**` 同源；源码已判，产物再判只会把同一处问题报成两条。
- **新句**（:123）：拆成两类对象——各包 `lib/` 的构建产物（与 `src/**` 同源）；`scripts/lib/**` 的 8 个**手写源码**（`clauses.mjs`、`gates.mjs`、`plan-coordinate.mjs`、`repo.mjs`、`report.mjs`、`src-scan.mjs`、`tsdown.base.ts`、`vitest.base.ts`），该面无「同源 `src/**`」可回指、也没有替代判定，改这些文件时 `pnpm lint` 绿灯不代表通过；尾句写收窄方向「把 `scripts/lib/**` 移出静音面，或把 glob 收窄为 `packages/*/lib/**`（动 `ignorePatterns` 属 `.oxlintrc.json` 一侧，本票只读）」。对应条款列拆两半。
- **依据**：`.oxlintrc.json` 的 `ignorePatterns` 含 `**/lib/**`；实测 `npx oxlint scripts/lib/repo.mjs` → `No files found to lint`；`ls -1 scripts/lib` 恰为 8 项；`tasks.md:359`（任务 1.2 评审发现）已记录「改 `scripts/lib/*.mjs` 时 `pnpm lint` 绿灯不代表通过」。未改 `.oxlintrc.json`。

### F-2 · 判定器状态段的 S3 描述与代码相反

- **原句**（:66）：S3 首句二择一（只判已带 `机械判定。` / `人工判定。` 首句的条款，「缺首句即报」半边待落）
- **新句**（:66）：S3 判「`**判定方式**` 首句以『机械』/『人工』开头的条款必须逐字为 `机械判定。` 或 `人工判定。`」（旧口径词 `机械核验` / `人工核验` 视为未加首句；不以二者开头的同样按未加首句处理、本波次不报，「缺首句即报」半边待落）
- **依据**：`scripts/check-standards.mjs:129-134` 的 `isIllegalFirstSentence`（`:131` 首字符门、`:132` 旧口径豁免、`:133` 非法值报出）；与本文件 `R-1-CM-RS-5` 负例（:58「机械算吧。」）自洽。

### F-3 · `docs/**` 一行把 `coordinates` 段的判面写窄

- **原句**（:125）：文档侧的计划期坐标只在 `docs/limits/**` 一面由 `check-repo.mjs` 的 `coordinates` 段判。
- **新句**（:125）：该段判三类宿主——包内样式表（`*.css`）、各包 `README.md`、`docs/limits/**`；`docs/` 内只有 `docs/limits/**` 落在这一判面上（前两类不在 `docs/**` 下，不受本静音项影响），其余 docs 面不在任何规则判定面内。对应条款列同步。
- **依据**：`scripts/check-repo.mjs:1142-1146` 的 `targets` 三类（函数注释 `:1135-1138` 同款）；`docs/standards/1-common-注释与文档.md:26`；`docs/门禁规范.md:18`。

### S-1 · 补回 S1 / S2 的「前缀一致」两半

- **原句**（:66）：S1 索引双向等集、S2 条款区间与序号连续
- **新句**（:66）：S1 索引双向等集与文件头前缀一致、S2 条款前缀、区间与序号连续
- **依据**：`scripts/check-standards.mjs` 头注 `:5`（S1）与 `:7`（S2）逐条对应。

## 对齐口径

**`overrides` 五条的定性：已启用未登记，落组一（按来源），不另起第四表。**

- 组别按来源定：`oxlint --rules` 的 `Source` 列对这五条均为 `eslint`，属组一「oxlint 内置（命名空间 `eslint`）」。
- 不另设「override 表」：`R-1-CM-RS-2` 的原文只要求「按来源分三组、每组写明覆盖哪一族条款、组内规则名清单，登记与实际启用不符即违规」，**没有「按文件面分组」这一维**。另起一表会让同一条规则在两组各出现一次，等于把「组内规则名清单」拆成两处事实源。故作用域写进状态列（`error`，仅 `overrides` 文件面 <glob>），比对口径为「规则键 + 级别 + 作用域文本」。
- `no-debugger` / `no-unused-vars` 虽在 `Correctness` 默认集（`--rules` 的 `Default` 列 ✅），但 `.oxlintrc.json` 的 overrides 里显式写了 `error`，属配置里出现的键。2.4 的 S6 若按配置解析等集，略去它们会立刻报「登记未启用」；登记里因此同时写明「默认集已带该规则，override 显式固定为 `error`」。
- `no-console` 只对 `packages/*/src/**` 生效，故理由列写明「脚本与测试面不受此限」。

**`ignorePatterns` 五项：排除面，不是降级，另起小表。**

- 三列定为「静音项 / 理由 / 对应条款」，正对 `R-1-CM-RS-3` 的三要素。
- 对应条款列写「该排除面把判定让给谁」：`**/lib/**` 拆两半（产物侧 `—`；`scripts/lib/**` 侧 `R-1-CM-DOC-2` + 判定真空）；`docs/**` 写 `R-1-CM-DOC-2` 并限定 `docs/limits/**`；`**/*.d.ts` 写 `R-1-CM-TYPE-8`（有意放行的 10 个垫片）；其余两项 `—`。

## 证据明细

- **RED 基线（首轮，先证伪）**：探针跑 HEAD 版文档 + 同一 `.oxlintrc.json` → `登记规则键 14 条`、`启用未登记 = ["dsh/no-inline-style","eqeqeq","no-console","no-debugger","no-unused-vars","no-var"]`、`ignorePatterns 静音账登记 0 项`、结论 `FAIL`。
- **双向等集（本轮改后复跑）**：`启用规则键 20 条 / 登记规则键 20 条`；两方向差集均 `[]`；`ignorePatterns 5 项 / 静音账登记 5 项`，两方向均 `[]`，五项行三列齐备；`状态列不一致 []`；结论 `PASS`（`logs/task-2-3-keys.log`）。
- **表结构**：五张表列数逐行配对，`表1 4列/7行`、`表2 4列/2行`、`表3 2列/11行`、`表4 3列/4行`、`表5 3列/5行`，不一致行 0；占位标记 0 命中。
- **静音五行反查**：见上表（`logs/task-2-3-keys.log` 同文记录）。临时配置仅在仓库根出现并在跑完后删除，`git status` 无残留。
- **门禁**：`pnpm check:standards` → `check:standards通过（19 个族登记、143 条条款）`，RC=0；`pnpm fmt:check` → `All matched files use the correct format.`（740 files），RC=0；`pnpm check:all` → 9 项全 ok（`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`），直跑捕获真实退出码 `exit=0`（`logs/task-2-3.log`，14:13:45 与 14:15:30 两段）；日志时间晚于文档最后一次改动。
- **改动面**：`git diff -U0` 的 6 个 hunk 起始行为 `@@ -64`、`-66`、`-70`、`-75,0 +76,5`、`-99,0 +105`、`-112 +118,9`，全部在 `## 规则集登记`（62 行）之后；三轮改写均未新增 hunk。
- **工作区（本轮实测）**：
  - `git status --porcelain` = `M .kiro/specs/20261129-standards-enforcement/tasks.md`、`M docs/standards/1-common-规则集承载.md`、`?? …/task-back/impl-2.3.md`、`?? …/task-back/review-2.3.md`
  - `git diff --numstat` = `3 0 .kiro/…/tasks.md`、`18 4 docs/standards/1-common-规则集承载.md`；本票文档 `1 file changed, 18 insertions(+), 4 deletions(-)`。
  - **`tasks.md` 的那 3 行不是本票写的**：内容是把评审 S-2（静音表 `off`/`warn` 四行补「对应条款」列）与第 2 轮相关注记挂到 6.3，由 controller 本轮写入（14:10 之后、14:13 之前）。本票对 `tasks.md` 零改动。
  - `git diff --cached` 空；`/tmp` 下探针脚本与日志不入仓，仓库根无临时配置残留。

## 未触碰面

条款块（`## R-1-CM-RS-1` ～ `-5` 的条款 / 判定方式 / 负例复验文字）、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/standards/` 其它 16 份、`scripts/**`（含 `scripts/lib/plan-coordinate.mjs`，一字节未改）、`.oxlintrc.json`（一字节未改）、`tasks.md`（外部改动，非本票）、`docs/todo/**`；未 `git add`、未 commit。

## CONCERNS

1. **§三 的「10 条全部 `error`」与新表 11 行临时不符**——按票面「不动标题里的条数、留给 6.3」执行，不是漏改；6.3 收口时该句随计数一并处理，并把「`no-inline-style` 属既有规则、不在新增 10 条之内」写进说明。
2. **`docs/standards/1-host-生命周期.md` 的 LIFE-6 判定方式写作 `dsh(no-console)`**，实际是内置 `no-console`（经 `overrides` 启用；`docs/门禁规范.md` 同族行写「`oxlint` 内置 `no-console`」）。在本票改面外，`tasks.md` 4.7 已含「六条判定方式按实际载体重写」，建议 controller 把该串点名进 4.7。
3. **2.4 的 S6 需要分流两种表形**：既有四行（首格是规则键）与本票新增五行（首格是路径通配）。需按「首格是否命中 `cfg.ignorePatterns`」分流；这是设计 C7「表格列位变动会破坏解析」首次实际出现的位置。
4. **override 作用域不在机器可解析的列位**：以自由文本写在状态列。若 S6 只判「规则键等集 + 级别一致」够用；若要判作用域一致，须把 glob 提成独立列，属改列，本票未擅自加列。
5. **`no-debugger` / `no-unused-vars` 的 override 行在行为上冗余**：实测默认集报 `warning`，override 抬到 `error`；`lint` 带 `--deny-warnings` 故成败不变，仅报告级别变化。是否清冗余属 C5 面，本票只读。
6. **非阻塞项处理**：S-2 已由 controller 挂进 6.3（即上文 `tasks.md` 那几行），本票不动那张表；S-3（EVIDENCE 落仓库根 `logs/`）按指示不在本票重构日志目录；S-4 由 2.4 派发时点名分流，本票不加机器标记。
7. **`**/node_modules/**` 与 `.gitignore` 重叠（新发现，不阻断）**：该项移除后 0 新增文件、0 命中——pnpm 的 `node_modules` 全是符号链接，oxlint 不跟随，`.gitignore:3` 又有 `node_modules/`。它属防御性重复而非载荷判定；是否收敛进 6.3 的配置收口，由 controller 定，本票只读 `.oxlintrc.json`。

## BLOCKER

无。

## MISSING

无。

---

## 给控制器的回执

- STATUS: READY_FOR_REVIEW
- TASK: 2.3
- TASK_BRIEF: 把三张规则表、静音账与判定器状态段对齐到 `.oxlintrc.json` 当前启用面，只补已启用未登记的项、不启用任何新规则。
- FILES_CHANGED: `docs/standards/1-common-规则集承载.md`（仅 `## 规则集登记` 节，6 个 hunk，+18/−4）；`.kiro/specs/20261129-standards-enforcement/task-back/impl-2.3.md`（本回执，就地重写）。
- REQUIREMENTS_CHECKED: 8.4（三表与 `.oxlintrc.json` 实际启用逐条一致，含已启用未登记项）。
- DESIGN_CHECKED: C7 行（「三张规则表」「静音账补 `ignorePatterns` 五项逐项」）；C7 Implementation Notes「S5 / S6 直接解析这些表格，列位即接口」与「表格列位变动会破坏解析；改列须与判据同批改」（本票未改列）。
- REVIEW_REMEDIATION_ROUND2: F-4 → `1-common-规则集承载.md:126`（原句 → 新句 → 依据见「第 2 轮整改」）；静音表五行反查 → `:122`/`:123`/`:124`/`:125`/`:126`，其中 `:123` 增补 1 处有意放行命中。
- RED_PHASE_OUTPUT: HEAD 版文档跑同一探针 → `启用未登记 6 条`、`ignorePatterns 未登记 5 项`、`FAIL`。
- TESTS_RUN: `node /tmp/t23-keys.mjs .` → PASS（20/20、5/5、状态列 0 不一致）；五张表列数配对；五行反查各自实测（`+0/+8/+0/+0/+10` 新增文件，命中 `0/1/0/0/10`）；`pnpm check:standards` RC=0；`pnpm fmt:check` RC=0；`pnpm check:all` 9 项 ok、直跑 `exit=0`。
- CONCERNS: 7 条，均不阻断。
- BLOCKER: 无。
- BLOCKER_REMEDIATION: N/A。
- MISSING: 无。
- EVIDENCE: `logs/task-2-3.log`（门禁实测，含直跑退出码）、`logs/task-2-3-keys.log`（等集探针 + 表结构 + 五行反查 + `.d.ts` 命中明细）。两文件均在仓库根 `logs/`，已被 `.git/info/exclude` 忽略；按 S-3，下一票起改落 `{spec}/task-back/`。
