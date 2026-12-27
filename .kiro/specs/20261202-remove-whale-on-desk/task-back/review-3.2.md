---
STATUS: CHANGES_REQUESTED
TASK: 3.2
---

## 逐项复核

1. **边界：通过（零越界）**。我自己跑 `git -c core.quotePath=false status --porcelain` = **210 条**，拆分：实现者面 **97**（`94 M` / `3 D`，17 个其他 spec 目录 + `docs/todo`）；`历史计划归档` **107**（`68 M` / `39 D`，任务 3.1 的面，`review-3.1.md` 第 1 条已核 68M/39D，原样保留）；本 spec 目录 `2 M`（`tasks.md` / `design.md`，lead 所为）；`.kiro/steering/roadmap.md` `1 M`（lead）；`task-back/` 3 个未跟踪回执（impl-3.1 / impl-3.2 / review-3.1）。除 `历史计划归档`、`.kiro/steering/**`、本 spec 目录外无第三条路径，**越界 0 条**。`97 + 107 + 2 + 1 + 3 = 210` 逐数闭合。
2. **完成判据：通过**。`grep -rIln -i whale .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → **无输出（rc=1）**；不加 `-i` 亦无输出。基线我自己复算过（`git grep -I -i` 对 HEAD）：`.kiro/specs` **441 行 / 94 文件**、`docs/todo` **15 行 / 3 文件**，与回执一致（派发说明里的「206 行 / 72 文件」确属错数，回执 CONCERNS#1 的判定正确）。
3. **三份整份删除：全部合规**（逐一给结论，见下「整份删除判定」节）。
4. **行内片段改写：基本合规，1 处连坐 + 2 处遗留**。抽样 = 改动行数最多的 6 件全量 diff（`standards-enforcement/task-back/fix-6.md` 60、`settings-card-migration/design.md` 49、`package-survey.md` 45、`research.md` 44、`tasks.md` 39、`src-faces/tasks.md` 37）+ `docs/todo` 现存 2 件全量 diff；另把 94+2 件里**全部「不含 `whale` 的删除行」（共 274 行，分布在 14 件保留文件 + 3 件整份删除文件）**逐文件看过（其中结构性行用 `^-` + 排除 `whale` + 匹配行首 `#`/`|`/空行 的脚本专扫过一遍，只捞出 `research.md` 那一处与各 whale-only 节/表自身的表头）。他包包名、他包事实、表项、审批状态、复选框、任务编号未发现消失或改变。
5. **在飞规格：未动不该动的字段**。逐 diff 看过 `gate-faces`(3)、`shell-path-write`(6)、`session-notification-voice-only`(1)、`figma-tools-context-slim`(3)、`plugin-config-unified`(10)：复选框状态、任务编号、`_Depends_`、`_Boundary_`、`_Requirements_`、审批 / 结论段均无「非提及删除」的改写；`shell-path-write` 只删了需求 7 第 3 条整条（该条通篇为该包）与枚举项。但两处**编辑后自相矛盾**的遗留见 D3、D4。
6. **悬空指针：18 处未清（缺陷 D2 + D3）**，按 3.1 口径属缺陷（3.1 的 D4 即同类，已整改）。枚举见下「悬空指针枚举」。
7. **门禁：通过**。我独立跑 `pnpm check:all > /tmp/rv32-gate.log 2>&1` → **RC=0**，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），尾行 `check:all 通过（9 项）`。
8. **中文口径：无假陈述（FYI）**。`.kiro/specs`+`docs/todo` 内 `鲸` **0** 处、`桌宠` **2** 处：`plugin-config-unified/task-back/fix-counts-cfg.md:130`、`task-back/fix-2.7.md:67`，两条都是「九页界面数 0/0/0/1/1/2/2/4/5」的历史读数记录（另注 05 页=桌宠浮层），属历史完成记录，不是现况断言 → 记 FYI。但注意这两个读数引用的「05 页」已从 `ui-design.md` 删除，与 D3 同源。

### 整份删除判定（3 件）

- **`settings-card-migration/task-back/impl-T03.1.md`（28 行）：合规**。通篇是该包的设置卡迁移事实（`whale-settings-card.tsx` / `WhaleTranslateKey` / `birthday` / 本包 typecheck+test 读数），无他包事实、无跨包结论；该 spec 的任务 3.1 就是该包任务，回执随任务消失。
- **`settings-card-migration/task-back/review-T03.1.md`（106 行）：合规**。同为该任务评审记录；其中引用的 `dsh-plugin-shared/.../settings-card-shell.tsx` 行号只作对照位，不是 shared 侧的独立事实来源（该壳行只在 3.1 回执里被举证，非全仓唯一记录）。
- **`docs/todo/20261103-行内样式残留.md`：合规（判为「整条只为该包」）**。我用 `git show HEAD:` 读了原文全文：§1 三行 + §2 一行，四条登记项的位置列**全部**是 `packages/dsh-whale-on-desk/src/client/components/overlay.tsx`（`HOVER_CARD_STYLE` / `BUBBLE_STYLE` / `:422,428`）与 `packages/dsh-whale-on-desk/tests/client/components/overlay.spec.tsx:153`，没有一行指向他包文件；删完只剩前言与两个空标题，成空壳，满足需求 5.3 的删除条件。**关于「是否丢失条款缺口结论」——我按两个候选逐条核过，均未丢失**：① 「`dsh(no-inline-style)` 判据只到对象字面量一层，故 `style={CONST}` 不报」= `docs/standards/1-client-locales与样式.md:58` 的「边界（四类）」第①条（连 whale 实例都写在里面），另在 `scripts/oxlint-plugin-dsh/index.mjs:643-648` 的规则注释里逐字登记；② 「含动态值即整体放行、静态声明随之逃逸」= 同文件 `:58` 判定方式句「含标识符、成员访问、条件表达式、调用、模板字面量或二元运算的动态数值一律放行」+ `:56` 的「静态样式不得借『动态数值』名义写进行内」两条组合可直接推出。故不构成需求 5.4 意义上的「其余文字丢失」，判合规；唯一可补的洞见见 FYI-3。

## 缺陷

### D1（阻断·Important）`settings-card-migration/research.md` 连坐删除了与本包无关的两个小节与一张表

- **位置**：`.kiro/specs/20261104-spec-settings-card-migration/research.md`，删除块原在 `### whale 的 t 签名` 之后、`### 决策 1` 之前。
- **事实（`git diff` 逐行核）**：随 `### whale 的 t 签名` 一起去掉的还有 —— `## 架构模式评估` 标题、其下 5 行表（表头 + 分隔行 + **A/B/C 三个方案行**：A 单点替换「原设计采用的假设，被实测推翻」、B 前置补落点「**采纳**」、C 两套读面并存「**采纳**，只在 git-worktree」）、以及 `## 设计决策` 标题。三行方案行**不含** `whale`、不含该包任何文件名，是全 spec 的取舍结论；两个标题本来框住 `### 决策 1`–`### 决策 5`，现在 5 条决策直接挂在 `## 调研日志` 之下（当前 `grep -n '^## \|^### 决策'` 读数：`14 ## 调研日志` 紧跟 `55 ### 决策 1`），文档结构断裂。
- **违反**：任务 3.2 原文「对既有规格与待办登记做同样的**行级**删除：**只删含该包名的句子**」；需求 5.4「如果某条历史记录还包含其他事实，那么含该包名的句子或行应当被删除，**其余文字与计数应当保持改动前的取值**」。回执 CONCERNS#3 自述的删除口径也只覆盖「整条只属该包」的块，这三行表与该两标题不属此列。
- **建议改法**：从 `git show HEAD:` 取回 `## 架构模式评估` + 5 行表 + `## 设计决策` 原样恢复（这三段本身零命中，不需要任何改写），保留其余已完成的删改。

### D2（阻断·Important）18 处悬空指针未清（按 3.1 已定口径）

- **违反**：任务 3.2「本 spec 自身…只删含该包名的句子」的对偶约束 —— 删块后不得留下指向已删对象的指针；主控在 3.1 定下的口径（`review-3.1.md` D4 同类缺陷，已在 3.1 整改）与本轮派发第 6 条一致：**只许删该半句或改指向，不许重排全局编号**。回执 CONCERNS#8 自报 4 处，实际 18 处（下表）。
- **建议改法**：逐条按「删该半句 / 把指向改成仍存在的对象」处理；**不要**重排编号（与需求 5.4 相抵）。

| # | 位置 | 指向对象 | 该对象是否已删 |
| --- | --- | --- | --- |
| 1 | `20261103-spec-config-face-split/tasks.md:72` | `_Depends: 2.1, …, 2.6` 中的任务 2.6 | 已删（该任务块整块消失） |
| 2 | `20261103-spec-config-face-split/tasks.md:182` | 「2026-11-03 · 任务 2.6：…」 | 已删 |
| 3 | `20261103-spec-config-face-split/tasks.md:183` | 「2026-11-03 · 任务 2.6：…」 | 已删 |
| 4 | `20261103-spec-config-face-split/tasks.md:189` | 「解法与 2.6 一致」 | 已删 |
| 5 | `20261103-spec-config-face-split/design.md:113` | 「否则无法证明 2.5 与 2.6 不重叠」 | 已删 |
| 6 | `20261026-spec-standard-comments/design.md:539` | 台账 C-B6 的「前置 `C-B5`」 | 已删（C-B5 行整行删除） |
| 7 | `20261026-spec-standard-comments/design.md:551` | 「C-B4 与 C-B5 相差 1 块…」 | 已删 |
| 8 | `20261026-spec-standard-comments/tasks.md:340` | 读数链「C-B5 后 61 / 0」 | 已删 |
| 9 | `20261026-spec-standard-comments/tasks.md:346` | 「后续批次（C-B5…C-B10）」 | 已删 |
| 10 | `20261026-spec-standard-comments/tasks.md:432` | 评审统计「C-B5 ×3」 | 已删 |
| 11 | `20261026-spec-standard-types/tasks.md:3` | 「T-B2 … T-B9 … 共七次提交」的批号起点 | 已删（T-B2 任务块 + 台账行） |
| 12 | `20261026-spec-standard-types/tasks.md:501` | 「与 T-B2 的反查同理」 | 已删 |
| 13 | `20261026-spec-standard-types/tasks.md:690` | 「T-B2 的三分法在这里指向加前缀一路」 | 已删（T-B2 教训小节整节删除，该三分法已无落点） |
| 14 | `20261026-spec-standard-types/tasks.md:743` | 「T-B1/T-B2/T-B3/T-B6/T-B7 五批无此类失真」 | 已删（且「五批」现只剩四批） |
| 15 | `20261026-spec-standard-types/design.md:807` | mermaid 节点 `TB2["T-B2 与 T-B3 最小批"]` | 已删 |
| 16 | `20261026-spec-standard-structure/tasks.md:144 / 155 / 166 / 177 / 191` | 「与 5.2–5.5 / 5.1–5.3、5.5 可并行」与 `_Depends: 5.1, …, 5.5` 中的任务 5.5 | 已删（任务 5.5 整块消失） |
| 17 | `20261104-spec-settings-card-migration/research.md:136` | 选项 B「需求 1.1/1.4/1.5/1.6/**1.8** 移出范围」中的需求 1.8 | 已删（需求 1 第 8 条整条删除） |
| 18 | `20261104-spec-settings-card-migration/sanity-review.md:23` | 「列入下方**矛盾 4**、5」 | 已删（矛盾 4 整节删除） |
| 19 | `20261125-spec-plugin-config-unified/ui-design.md:205 / 212` | 覆盖矩阵的 `SC-05` / `SC-11` 两行 | 屏已删（见 D3） |

> 编号 16 一行含 5 处、17/18 各 1 处、19 见 D3；按「行」计 18+ 处。

### D3（阻断·Important）`plugin-config-unified/ui-design.md` 覆盖矩阵仍列已删的两屏，与同一文档的屏清单自相矛盾

- **位置**：`.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md:205`（`| SC-05 | 默认 | 1、2、…、13 |`）、`:212`（`| SC-11 | 默认 | 14 |`）。
- **事实**：`## 屏清单`（`:13` 起）与 `## 屏明细`（`:35` 起）里的 SC-05 / SC-11 已随本次改动删除，但 `## 覆盖矩阵`（`:190` 起）仍保留这两行——同一文件里同一屏既「不存在」又「有覆盖行」。回执 CONCERNS#6 只报了「屏清单两行 + 两屏整节」，漏了覆盖矩阵。
- **违反**：任务 3.2「行级删除」要求删到「该包名零命中」之外不得留指向已删对象的表项；需求 5.4「其余文字保持改动前的取值」不能解释为「保留指向不存在对象的表项」。这两行本身零 `whale` 文本，属漏检而非有意保留。
- **建议改法**：删掉这两行（与屏清单同口径，属「整行只属该屏」），`覆盖矩阵` 的其余行、需求 ID 列与屏号**不改不重排**。

### D4（阻断·Important）`plugin-config-unified/task-back/review-2.7.md:159` 编辑后变成假陈述

- **位置**：`.kiro/specs/20261125-spec-plugin-config-unified/task-back/review-2.7.md:159`。
- **现状原文**：「文件名前缀：00-base.html、01-figma-mcp、02-open-design-mcp、03-session-notification、04-ui-plus、**06**-open-in-editor、07-cost-panel、08-prompt-hub、09-git-worktree —— **00–09 连续**」。枚举里 05 已被删掉，但「00–09 连续」原样保留 → 该句现在自证不成立（05 缺位）。
- **违反**：任务 3.2「只删含该包名的句子，**不改其结论**」的执行对偶 —— 删掉枚举项后必须删/改随之失效的那半句，否则「按现状读会变成假陈述」（3.1 驳回理由「臆造的现状断言」同口径）。回执 CONCERNS#8 已自识别「语义变弱」，但未处理。
- **建议改法**：删掉「 —— 00–09 连续」这半句，或改为「—— 00–09 中 05 已随删包缺席」。**不要**重排页面编号（`brief.md:19` 的现行编号已按「不复用」保留 05 空位，与本条同向）。

## FYI（不阻断）

1. **「删枚举项、留原计数」类**（回执 CONCERNS#3/#4 自报，主控已裁定本轮不改）：我另外找到的同类处（行号均实测）—— `settings-card-migration/sanity-review.md:10`「四条…」实列 3 条、`:65`「2 包有（figma-mcp）」；`package-survey.md:303`「6 包里 **4 个**（…3 个）」；`settings-card-migration/design.md:575`「B（2 包并行）」列 1；`standard-config-base/tasks.md:85/102/121`「八个包 / 其余 6 个包 / 其余 7 个包」分别列 7 / 5 / 6 个；`standard-structure/tasks.md:186`「恰好 10 条搬移记录 / 第 11 处搬移」；`standard-types/research.md:47`「19 文件 / 45 处」列 15 项、`tasks.md:353`「`scripts/` 两文件 **4 处**」列 1、`:354`「差的 2 个文件」列 1；`gate-faces/{design.md:150,research.md:56,tasks.md:85}` 与 `src-faces/{design.md:172,research.md:46,requirements.md:103}`「命中 4 条」列 2；`shell-path-write/requirements.md:29`「四个包」列 3、`:40`「6 个包」花括号列 5、`tasks.md:5`「4 个包」列 3；`session-notification-voice-only/validate-full.md:19`「包数 8」列 7；`figma-tools-context-slim/{complete-assert.md:28,evidence-audit.md:54}` 合计 169/3358 与逐包列表不再相加；`prompt-hub/task-back/review-7.4.md:33`「5 个兄弟包同构」列 4；`plugin-config-unified/task-back/review-2.5.md:95`「9 个消费包」列 8、`fix-counts-common.md:62`「9 个包名单」列 8；`docs/todo/20261126-配置聚合待迁移.md:15`「9 个包的注册点…→ 9 行」列 8 项、`:22`「10 个目录（9 个消费包 + 共享包本身）」列 8 个消费包。**承接**：等主控对需求 5.4 的裁定，本轮不动。
2. **「实际消息原文（逐字）」列已非逐字**：`standards-enforcement/task-back/fix-4.md`、`fix-5.md`、`fix-6.md`、`fix-7.md`、`recheck-3.md`、`fix-3.md` 等处把 `packages/dsh-whale-on-desk/…:` 路径前缀抠掉、保留消息正文与 RC（保留部分是原文的逐字子串），但同表他包行（P16 / P18 / N-CFG3）仍带完整路径，列内不一致、列名也不再成立。**承接**：文档收口票在该列加注「包路径前缀已随删包去除」，本轮不改（改列名属改写、越出 3.2 的「只删」）。
3. **`docs/todo` 该文件的第 3 条结论未进 standards 边界清单**：`docs/standards/1-client-locales与样式.md:58` 的「边界（四类）」列了变量引用、一元负号、JSX 字符串属性、`!important` 文本扫描，**未**列「静态声明与动态数值同处一个对象时，静态部分一并放行」这一形态（判据行为在 `index.mjs:643-648` 有、条款边界清单里没有）。**承接**：建议并入 `20261129-standards-enforcement` 的条款收窄票（`inventory.md` 的 `R-1-CL-I18N-5` 行正在补边界登记），不属 3.2 面。
4. **跨面悬空指针（3.2 无权改）**：`历史计划文档` 仍把 `2026-11-03-行内样式残留.md` 当「同构样例」引用，该文件已由本任务删除。`历史计划归档` 属 3.1 已完成面、按边界不得由 3.2 触碰。**承接**：建议并入 3.3 的残留检索或由主控授权一行改指向（`20261114-cost-panel-rail-colors.md` 仍在，同构样例可换它）。
5. **`plugin-config-unified/task-back/impl-3.4.md:57`** 留有按屏命中计数串（`SC-05:1 … SC-11:1`，19 屏）；屏已从 `ui-design.md` 删除。属历史证据读数（回执正文），改写会动证据，**无需处理**。
6. **`standard-types` 的 T-B2 教训小节整节删除**：其中「删类型参数必然级联 + 四个前提」是可复用到其它批次的规程，但该节以该包批次为题、按需求 5.3「整条只为该包」可删；若希望长期留存，另立文档票，本轮不计缺陷。
7. **`standard-shared-surface` 的两处结论随该包父句消失**：`design.md:40`「因此 `shell.overlay` 不进槽名常量表，见 §Components·C1 的残留清单」与 `research.md:79` 同向句被整段删掉。其对象（该包 `slot-contract.ts` 多出的 `shell.overlay` 座位）已随包删除，故不判缺陷；但「`shell.overlay` 是否进槽名表」现于两份文本均无陈述，**承接**：由该 spec 收口票或 `20261129-standards-enforcement` 的 `SLOT-*` 登记决定。
8. **`standard-types/design.md` 目录树删掉 `scripts/whale-scan-sheet.mjs` 一行**：该脚本属 2.1 已删的包专属资产，删除该行合规（同处 `scripts/check-repo.mjs` 的「未使用导入 1 处」保留）。
9. **`ui-design.md` / `docs/todo` 的「05 页」编号空位**：删 SC-05 后 `brief.md:19` 的现行编号（01/02/03/04/06/…）与 `review-2.7.md` 的文件名清单都保留 05 空位 —— 与「不重排编号」口径一致，**无需处理**（但 D4 的「00–09 连续」半句必须随之处理）。
10. **历史读数中的「桌宠」**：见逐项复核第 8 条，两处均为历史完成记录，非假陈述。
11. **跨文件行号漂移（非悬空指针，不处理）**：`docs/todo/20261126-配置聚合待迁移.md` §3 的行首引用仍是 `ui-design.md:20 / :22 / :23 …`，而 `ui-design.md` 因删掉 SC-05 / SC-11 两行后其后各屏整体上移 1–2 行，这些**行号引用**已偏 1–2 行（指向的对象仍在，只是行号不中）。按 3.1 口径（不许重排、只许删半句或改指向）与「历史行号不作判定依据」的仓规，本轮不改；若收口票要统一校正，属改写而非删改。

## 结论

CHANGES_REQUESTED —— 边界、完成判据、三份整份删除、门禁四项均通过，但 `research.md` 有一处与本包无关的连坐删除（D1）、18 处指向已删对象的悬空指针未清（D2/D3）、一处编辑后自证不成立的陈述（D4），四项均能落到任务 3.2 原文与需求 5.4 上，改法都是「恢复原样 / 删该半句 / 删该行」，不需要重排任何编号。
