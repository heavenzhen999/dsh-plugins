---
STATUS: CLOSED
TASK: 14
RC: 1
EVIDENCE: git log master..HEAD --oneline / --name-only; git log 25cda692..HEAD --numstat; git show --stat 92f4395c b044024e; node scripts/check-standards.mjs (RC=0); node scripts/check-repo.mjs (RC=1，唯一红点=基线 R-1-CM-RT-14)
---

# 任务 14 · 收口：范围一致性与提交边界核对

> 核对口径：本 worktree 的 `HEAD=19b226d7` 以 `next`（`8eb635a3`）为基线，`master` 是它的 25 笔祖先（`git merge-base master HEAD` = `5e9748dc` = master tip）。因此 `master..HEAD` 含 **25 笔分支基线** + **10 笔 12-06 簿记** + **3 笔 S1 范围重算** + **18 笔本 spec 提交**（`25cda692..HEAD`）。凡涉及「`packages/**` / `历史计划归档` 零改动」的判据，本文件同时给两个口径的读数（`master..HEAD` 与 `25cda692..HEAD`），不以宽口径冒充窄口径。
> 只读核对：本文件之外无任何文件改动；`task-back/review-15.md` 属并行评审者，未触碰。

## 一、任务 → 提交 → 文件对照

13 条交付任务的提交全部落在 `25cda692..HEAD`（18 笔 = 规格落库 1 + 交付 13 + 整改 4）。「非簿记文件」列已剔除 `.kiro/specs/**`（规格与回执）与 `*.log`；行内 `+a/-b` 为 numstat。

| 任务 | 提交 | 非簿记文件（+/-） |
| --- | --- | --- |
| 1 存量清理① | `92f4395c` | `packages/dsh-cost-panel/src/client/index.ts`(1/1)、`packages/dsh-figma-mcp/src/client/i18n/index.ts`(1/1)、`packages/dsh-open-in-editor/src/client/index.ts`(1/1) |
| 2 判据 A1 | `e14dae7a` | `docs/standards/1-common-规则集承载.md`(3/3)、`docs/门禁规范.md`(1/1)、`scripts/check-standards.mjs`(30/2) |
| 3 判据 A3 | `e324b86c` | `docs/standards/2-common-插件包骨架.md`(2/2)、`docs/门禁规范.md`(1/1)、`scripts/lib/src-scan.mjs`(162/7) |
| 4 判据 A4 | `a643cb9a` | `docs/standards/1-host-配置与设置.md`(2/2)、`docs/门禁规范.md`(1/1)、`scripts/check-repo.mjs`(1/1)、`scripts/lib/cfg-ast.mjs`(210/19) |
| 5 判据 A9 | `21cd6303` | `docs/standards/1-host-配置与设置.md`(2/2)、`docs/门禁规范.md`(2/2)、`scripts/check-repo.mjs`(166/57) |
| 6 判据 A2 | `f78be2be` | `docs/standards/1-common-规则集承载.md`(4/3)、`docs/todo/20261202-规则编号与作废清理判据缺口.md`(19/0)、`docs/规范维护.md`(1/1)、`docs/门禁规范.md`(1/1)、`scripts/check-standards.mjs`(81/12)、`scripts/lib/clauses.mjs`(537/21) |
| 7 判据 A17 | `450eced4` | `docs/standards/1-common-命名与目录.md`(2/2)、`docs/todo/20261026-规范落地差距.md`(2/2)、`docs/todo/20261206-S1范围重算.md`(2/2)、`docs/门禁规范.md`(2/2)、`scripts/check-repo.mjs`(106/45)、`scripts/lib/src-scan.mjs`(1/61，删 `valueExportNames()`) |
| 8 判据 A5 | `92c66973` | `docs/standards/1-host-配置与设置.md`(2/2)、`docs/todo/20261202-规则编号与作废清理判据缺口.md`(2/1)、`docs/门禁规范.md`(1/1)、`scripts/check-repo.mjs`(30/2)、`scripts/lib/cfg-ast.mjs`(378/19) |
| 9 判据 A10 | `b3eb1700` | `docs/standards/1-host-配置与设置.md`(2/2)、`docs/门禁规范.md`(1/1)、`scripts/check-repo.mjs`(129/4) |
| 10 判据 A18 | `0e9326cb` + 整改 `822a6849`/`7a53d001`/`133628b9`/`19b226d7` | `1-host-配置与设置.md`（分别 2/2、2/2、2/2、3/3、2/2）、`docs/门禁规范.md`（各 1–2 行）、`scripts/check-repo.mjs`（100/18、52/20、74/17、19/12、46/6）、`scripts/lib/cfg-ast.mjs`(78/1)、`docs/todo/20261026-规范落地差距.md`(2/2) |
| 11 存量清理② | `b044024e` | `packages/dsh-open-design-mcp/src/index.ts`(1/1)、`packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts`(2/2) |
| 12 判据 A15① | `ccdc1f3b` + `7a53d001`（A15① 两处误报） | `docs/standards/1-common-注释与文档.md`(2/2)、`docs/门禁规范.md`(1/1)、`scripts/check-repo.mjs`(13/3) |
| 13 条款口径 | `684a7288` + `133628b9`（CFG-3 标题同步） | `1-common-注释与文档.md`(1/1)、`1-host-配置与设置.md`(2/2+3/3)、`docs/门禁规范.md`(2/2+1/1) |

- 规格落库 `25cda692`（10 文件 / 1441 行，全在 `.kiro/specs/`)：brief/research/requirements/design/tasks/spec.json，不属交付任务，属本 spec 自身。
- 整改 4 笔的归属：`822a6849`(A18 A′ 裁决) + `7a53d001`(A′ 尾边界 + A15① 两处误报) + `133628b9`(A′ 整形状匹配 + CFG-3 标题) + `19b226d7`(回退表达式续接/ASI) → 均落在任务 10 / 12 / 13 的同一判据面，无第 14 条范围单元。

## 二、任务 → A 编号 → 重算表行

重算表 = `docs/todo/20261206-S1范围重算.md`（`research.md:3` 指定为范围唯一来源）；行号为该文件的行号。

| 任务 | 范围单元 | 重算表行 | 判定列（原文摘） | 追到 |
| --- | --- | --- | --- | --- |
| 1 | A9 前置（类型键改计算属性名） | `:22` | 仍在；落点含「3 处类型键改写即清零」 | ✔ |
| 2 | A1 | `:14` | 仍在（S5 / `R-1-CM-RS-4`） | ✔ |
| 3 | A3 | `:16` | 仍在 | ✔ |
| 4 | A4 | `:17` | 仍在 | ✔ |
| 5 | A9 | `:22` + §3 `:77` | 仍在；影子读数 3 包各 1 处 | ✔ |
| 6 | A2 | `:15` | 仍在 | ✔ |
| 7 | A17 | `:30` | **已关闭（2026-12-07）**（由本任务落地后回填关闭） | ✔ |
| 8 | A5 | `:18` | 仍在 | ✔ |
| 9 | A10 | `:23` + §3 `:78` | 仍在 | ✔ |
| 10 | A18 | `:31` + §3 `:84` | 仍在（2026-12-06 重审新增） | ✔ |
| 11 | A15① 前置 | `:28` + §3 `:79` | 拆两条：A15① 仍在 | ✔ |
| 12 | A15① | `:28` | 仍在；落点写明「首段是包短名并入形态违规」 | ✔ |
| 13 | A6 / A16③④ | `:19`、`:29`、§2 `:57-59` | A6 已关闭（转条款修订）；A16 已关闭（③④ 不建判据） | ✔ |

**结论：13/13 全部追到重算表的一行；任务级未追到项 = 0。** 范围单元计数与 §2 `:45-47` 的「10 条判据 + 1 条条款口径 + 2 笔存量清理」逐条对齐，无多无少。

## 三、存量清理与边界核对（表）

| 核对项 | 口径 | 读数 | 结论 |
| --- | --- | --- | --- |
| 清理①独立提交、只改 3 行 | `git show 92f4395c -- packages/` | 3 文件各 1 行（`'heavenzhen999-dsh-cost-panel': CostPanelKey` → `[NS]: CostPanelKey` 等三处同形改写），无其它源码/规则面改动 | ✔ 源码面 3 行 |
| 清理①是否混判据 | 同提交全量 numstat | 另含 `impl-1.md`(25/0)、`review-1.md`(40/0)、`tasks.md`(1/1 勾选) | ⚠ 未混判据；但 `--stat` 是 6 文件 / 69 行，与 `tasks.md:34` 的「只有这 3 个文件」字面不符（回执按 kiro-heaven-custom「task-back 随任务提交」并入，属簿记） |
| 清理②独立提交、只改 3 行 2 文件 | `git show b044024e -- packages/` | `dsh-open-design-mcp/src/index.ts`(1/1)、`dsh-plugin-shared/.../menu-cell.ts`(2/2) = 2 文件 3 行，恰为 `tasks.md:125` 点名的 `:14`、`:23`、`:24` | ✔ |
| 清理②是否混判据 | 同提交全量 numstat | 另含 `impl-11.md`(31/96，回执重写) | ⚠ 未混判据；`--stat` 3 文件 / 34+99 行，同上口径差 |
| `packages/**` 除两笔外零改动 | `git log 25cda692..HEAD -- packages/` | **2 笔**（`92f4395c`、`b044024e`） | ✔（spec 窗口） |
| `packages/**` 除两笔外零改动 | `git log master..HEAD -- packages/` | **7 笔**：另 5 笔为 `next` 基线（`a8f15386`、`88dfc5ff`、`92d8ffe3`、`a02a8cc5`、`456e5e97`） | ✘（`master` 宽口径为假，原因=分支基线取自 `next`，非本 spec 改动） |
| `历史计划归档` 零改动 | `git log 25cda692..HEAD -- 历史计划归档` | **0 笔** | ✔（spec 窗口） |
| `历史计划归档` 零改动 | `git log master..HEAD -- 历史计划归档` | **1 笔**（`88dfc5ff` 下线 whale-on-desk，107 个路径） | ✘（宽口径为假，同一基线原因；`research.md:37` 已声明本 spec 不改计划面） |

两笔清理均**未与判据提交混**：两笔都不含 `scripts/**` 与 `docs/standards/**`；判据提交也不含 `packages/**`。

## 四、已关闭条目未复开证据

条件分支与占位标记在 `25cda692..HEAD` 的 `scripts/**` 新增行中逐词计数（`git diff 25cda692..HEAD -- scripts/ | grep '^+'`）；「0」即无新增行命中。

| 已关闭条目 | 应从哪个面缺席 | 新增行命中 | 结论 |
| --- | --- | --- | --- |
| A7 / A8（CFG-2 片纯度） | 反向面已由 `R-1-HS-CFG-2` 承接 | `volatile` 新增 2 处：① `check-repo.mjs` 的 import 行（`volatileShapeHits`，既有导出）② `defaultTokensOf()` 注释引 `z.string().default(X).volatile()`；`docs/standards` 新增 1 处为 CFG-3 的说明句。CFG-2 段落 diff 命中 0 | ✔ 未复开 |
| A11（写入口整片跳过） | 写入口判定已整片退役 | `写入口` = 0 | ✔ 未复开 |
| A12（`verbatimModuleSyntax`） | 汇编开关面既有判据，未扩 | `verbatimModuleSyntax` = 0 | ✔ 未复开 |
| A13（`exports` 多键） | 反向分支既定 | `exports` = 0 | ✔ 未复开 |
| A14（跨行 import） | 折行解析既定（`parseImports()`） | `scripts/lib/repo.mjs` 在 spec 窗口 0 笔提交；`from ` 的 4 处新增全是 import 语句本身（含一条折行 import 的写法），不是新的折行判定分支 | ✔ 未复开 |
| A15②（`...` 模板路径） | 含 `...` 的 token 仍静默跳过 | `'...'` 新增命中 **0** | ✔ 未复开（判定面与条款同宽） |
| A16③（行号不判） | 只校验文件存在 | `行号` 新增 11 处，全部是「归一化偏移→原行号」的映射与 JSDoc（A2 的标注定位），无一处对 `路径.ext:N` 的 N 做判定 | ✔ 未复开 |
| A16④（语义指向不判） | 关键字比对不建 | 新增 0 处语义比对分支 | ✔ 未复开 |
| 占位标记 | `TODO`/`FIXME`/`XXX` | `scripts/` 全量 4 处，全部是 `R-1-CM-DOC-7` 自身的判定对象与注释（`check-repo.mjs:3936/3980/4039/4041`）；spec 窗口新增 = **0** | ✔ 无占位标记 |

## 五、回填核对（逐条）

承载条款位置为 HEAD 行号；「判定方式」列给关键词命中，「负例复验」列给本 spec 的复验日期与例数。

| 任务 | 承载条款 | 条款行 / 判定方式 / 负例复验 | 判定方式回填 | 负例复验回填 |
| --- | --- | --- | --- | --- |
| 2 | `R-1-CM-RS-4` | `1-common-规则集承载.md:43` / `:47` / `:49` | 句末括注形态 + 括注集合逐字比对 ✔ | 2026-12-06 读数 ✔ |
| 6 | `R-1-CM-RS-2` | `1-common-规则集承载.md:22` / `:26` / `:28` | 对应条款列 ∈ 生效集合、作废退出集合、形态四段 ✔ | 2026-12-06 + 2026-12-07（含 2080 格变体矩阵）✔ |
| 3 | `R-2-CM-PKG-7` | `2-common-插件包骨架.md:109` / `:119` / `:121` | 位置参数式工厂实参路径字面量 ✔ | 2026-12-06 ✔ |
| 4 | `R-1-HS-CFG-6` | `1-host-配置与设置.md:66` / `:70` / `:72` | 出口形态按成员链、`?.` 与 `.` 一视同仁、派生绑定 ✔ | 2026-12-07 三例 + hop4 + `ctx.emit` 反例 ✔ |
| 8 | `R-1-HS-CFG-3` | `1-host-配置与设置.md:36` / `:40` / `:42` | 参数映射单跳 + disposer 闭包 + 不判面 ✔ | 2026-12-07 四例 ✔ |
| 5 | `R-1-HS-CFG-4` | `1-host-配置与设置.md:46` / `:50` / `:52` | 值比对面 + 计数面（每包 ≤1）✔ | 「2026-12-07 出现计数」两处命中后还原 ✔ |
| 9+10 | `R-1-HS-CFG-5` | `1-host-配置与设置.md:56` / `:60` / `:62` | 读值锚点并集 + 同源 token 逐字放行 + 组合入口 ✔ | 2026-12-07：A10 组合入口、A18 三例（`DEFAULT_DIR_NAME`/`FALLBACK`/`'worktree'`）、折行五例、探针 35 例 ✔ |
| 7 | `R-1-CM-NAME-5` | `1-common-命名与目录.md:58` / `:74` / `:76` | 值导出名按语法树全量取名、多声明符 ✔ | 2026-12-07 ✔ |
| 11+12 | `R-1-CM-DOC-6` | `1-common-注释与文档.md:62` / `:66` / `:68` | 首段包短名并入形态违规、行号不判（「判定只到文件级」）✔ | 2026-12-07 ✔ |
| 13 | `R-1-HS-CFG-3` 正文 + `R-1-CM-DOC-6` 判定方式 | 标题 `:36` 已改为行为句「读取当前值当次现取，或每次调用重新快照」；CFG-3 说明句明写「本句为说明，不构成要求」 | 原口径以括注保留（`R-1-HS-CFG-3′`）✔；DOC-6「判定只到文件级」✔ | 条款口径无负例（`tasks.md:149` 已声明）✔ |

- **没有新写条款**：`docs/standards` 的 `## R-` 编号集合 base（`25cda692`）与 HEAD 完全相等——各 143 条、`comm -3` 0 行；`check:standards` 报 143 条、31 登记 / 31 启用，与基线一致。`log -p` 里唯一的 `+## R-` 是 `133628b9` 把 `R-1-HS-CFG-3` 标题改写（同名同号），净新增条款 = 0。
- **判定方式均以「机械判定。」起句**（S3 通过），9 条承载条款各 1 行判定方式、1 行负例复验，无缺行。

## 六、未追到项与处置

**任务级（13 条交付任务）：0 条未追到、0 条需移出。**

范围内但未在 `tasks.md` 声明的改动，共 4 类（均可追到重算表某行，不属「追不到的改动」，列出供控制器处置）：

| # | 内容 | 量 | 可追溯性 | 处置建议 |
| --- | --- | --- | --- | --- |
| 1 | `docs/规范维护.md` §2.6 一行（`f78be2be` 携带） | 1/1 | 可追 A2（重算表 `:15`）：四处判定面契约同步，属该判据的判定面 | 补登到任务 6 的回填行；不必移出 |
| 2 | 缺口账追加结论：`docs/todo/20261202-…`(19/0、2/1)、`2026-10-26-…`(2/2 ×2)、`20261206-S1范围重算.md`(2/2) | 4 文件 | 重算表表头 `:5` 明写「判据补齐后在本文件追加结论，不删条目」，属条款允许的登记面 | 保留；建议在 `tasks.md` 各任务回填行注明「缺口账追加结论」，免下次核对误判越界 |
| 3 | `f78be2be` 一次性入库 27 个 `task-back` 文件（任务 2–6 的回执与 `probes/`） | 27 | 簿记，无判据内容 | 与「task-back 随任务提交」口径不符（时序问题，非范围污染）；建议流程上重申，不回改历史 |
| 4 | 工作区 6 个未跟踪评审回执 `review-9…14.md` | 6 | 簿记，未入库 | 交回控制器决定是否补提交；本任务按指令只暂存 `closeout.md`，未纳入 |

**分支基线类（不属本 spec 改动，但使 `master..HEAD` 口径的两条边界判据为假）**：

| # | 内容 | 量 | 处置建议 |
| --- | --- | --- | --- |
| 5 | `next` 基线提交 `c4d3a0a0`…`8eb635a3`（25 笔，含 5 笔改 `packages/**`、1 笔改 `历史计划归档` 107 路径） | 25 | 交回控制器：核对口径应以 `25cda692..HEAD` 为准（本文件已按该口径给读数）；不建议 rebase 掉基线历史 |
| 6 | 12-06 簿记 10 笔（`46d1d01c` 四问报告、`176cfee7` spec 验收回填、`26ca7111` I18N 标签、`a3c39da7`/`e6964220`/`99e614c8`/`f7f6de7b`/`af4064d8`/`70451bcd`/`18810526` 补漏清单 A–E 组 31 条及 E-0x 裁定） | 10 | 与本 spec 无判据关联，属前序簿记；合入时按主题剥离或在 PR 说明里标注「前序」，不计入本 spec 交付面 |
| 7 | S1 范围重算 3 笔（`02ade191`、`d49a52d0`、`39ca1579`） | 3 | 本 spec 的范围唯一来源（重算表文件本身），保留为依据，不并入判据提交 |

## 七、读数表（命令 + RC）

| 命令 | 读数 | RC |
| --- | --- | --- |
| `node scripts/check-standards.mjs` | `check:standards通过（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）` | 0 |
| `node scripts/check-repo.mjs` | 1 处：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出`（基线红点，`research.md:36` / `design.md:795` 已列容忍，非本 spec 引入） | 1 |
| `git log master..HEAD --oneline \| wc -l` | 45 | 0 |
| `git log 25cda692..HEAD --oneline \| wc -l` | 18（规格 1 + 交付 13 + 整改 4） | 0 |
| `git log 25cda692..HEAD -- packages/` | 2 笔（两笔清理） | 0 |
| `git log 25cda692..HEAD -- 历史计划归档` | 0 笔 | 0 |
| `git grep '^## R-' 25cda692 -- docs/standards \| wc -l` / HEAD 同 | 143 / 143 | 0 |
| `comm -3 <base_ids> <head_ids>` | 0 行（编号集合相等） | 0 |
| `git log 25cda692..HEAD -p -- docs/standards \| grep -c '^+## R-'` | 1（`133628b9` 的 CFG-3 标题改写，同号同名） | 0 |
| `grep -rn 'TODO\|FIXME\|XXX' scripts/ \| wc -l` | 4（全为 DOC-7 判定对象/注释） | 0 |
| `git diff 25cda692..HEAD -- scripts/ \| grep '^+' \| grep -c 'TODO\|FIXME\|XXX'` | 0 | 1（无匹配） |

**收口结论**：13/13 任务追到重算表；任务级未追到项 0、未回填项 0；两笔存量清理均为独立提交、源码面各 3 行、未与判据混；已关闭条目 A7/A8/A11/A12/A13/A14/A15②/A16③④ 均未复开、无占位标记；条款编号集合 143→143 未新增。唯一红点为基线 `R-1-CM-RT-14`（非本 spec 引入），任务 15 的全量证据按同一读数承接。
