---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 整份删除 39 个文件：专档目录 2 个（`历史计划文档` 26 份、`历史计划文档` 10 份）、`cost-panel-v0.4.0/tasks/W1-evidence/` 下 2 个 `*-shared-whale.txt`、鲸包任务专属回执 `plugins-settings-tabs-20260919/tasks/07-report.md`。
- 行级处理 68 个保留文件：整行删除 95 处、行内片段删除 209 处（改写落盘 180 行）；`历史计划归档` 内该包名命中由 107 文件 / 854 行清零到 0 文件 / 0 行。
- 判为「整条只为该包」而整条删掉的：95 行 + 39 份整份文件（随文件消失 543 行命中）；表格行、列表项与专节（`10_docs-and-root.md` §3.1、`W1-merge.md` §4.1、`03_migrate-cards.md` 任务 07 节、`06_docs-and-release.md` 第 5 条身份位）整段消失，未留空壳。
- 判为「含其他事实」的按句子/片段删：同行的其他包名与「5 个消费包」「合计 32」「= **24 文件**」等数字与计数按口径保持改动前取值，未重算。
- 仅动 `历史计划归档`（`.md` 与 1 个证据 `.txt`）；未改 `tasks.md`、未 `git add` / `git commit`。

## 复评整改（round 1）

> 范围：评审 `review-3.1.md` 的 D1、D4 与本 spec design 一行；D2、D3 按领队裁决未动。

### D1 · 3 行残留（位置 → 改前 → 改后）

1. `历史计划文档`：改前「④ `register.ts:48` 泛型 `S` —— 被 `binder.bind<WhaleSettings>` 消费（TS2558）」→ 改后「④ `register.ts:48` 泛型 `S` —— 被消费方的 `binder.bind<…>` 显式类型实参消费（TS2558）」。保留「删类型形参触发 TS2558」这一技术事实，类型名换成不指名的 `<…>`，无「该包」类悬空指称。
2. `历史计划文档`：改前「`binder.bind<WhaleSettings>({ namespace: NS })` 显式类型实参」→ 改后「`binder.bind<…>({ namespace: NS })` 显式类型实参」。
3. `历史计划文档`：改前「泛型 `S`（`binder.bind<WhaleSettings>` 显式类型实参）」→ 改后「泛型 `S`（`binder.bind<…>` 显式类型实参）」。

### D4 · 5 处悬空指针

1. `历史计划文档`：「除 §3.1–§3.3 列出的 shared 文件」→「除 §3.2–§3.3 列出的 shared 文件」。
2. `历史计划文档`：「| 仓级回滚逐点清单 | 模块 10 `docs-and-root` | §3.1–§3.3 |」→ 末列改「§3.2–§3.3」。**同文件 `:222`**（模块 05 `session-usage-tool` 行的 §3.1–§3.3）指向另一模块的小节，不在本次删除面，未改。
3. `历史计划文档`：「P 任务（03–07）」→「P 任务（03–06）」（P 任务实为 03/04/05/06/07，仅 07 被删；评审建议的 03–05 不成立）。
4. `历史计划文档`：F3 整条删除（含行首 `- **F3（低，报告口径）**：`），其唯一事实主体是已整份删除的 `tasks/07-report.md`。
5. `历史计划文档`：「阶段 3（P2/W3）：06/07 同上。」→「阶段 3（P2/W3）：06 同上。」

**D4-4 的直接连带（同文件、同一指向，非评审另列项）**：删掉 F3 后 `W3-merge.md` 内两处指向随之悬空，同一处就地收口——`:45` 末列「一致 ✅（口径小偏差见 F3）」→「一致 ✅」（口径偏差已写在同一行左列）；`:52`「07 报告 F3 所述『替身补 `spec`、缺则真 seat 抛错』」→「07 报告所述『…』」（`07-report.md` 已整份删除，F3 编号不再存在；该句自身的技术事实「经 `:253-255` 注释与装配路径实测成立」原样保留）。

### design 追溯表 5.1（`design.md:228`，仅此一行）

- 改前：`grep -rIl whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` 无输出
- 改后：`grep -rIl -i whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` 无输出
- 命令其余部分与期望结果未动；该行正是大小写敏感漏检 30 行的成因。全文件 diff 实测 1 行（`1 insertion(+), 1 deletion(-)`）。

### 本轮验收读数

- `grep -rIln -i 'whale' 历史计划归档` → **无输出**（0 文件）。
- `git -c core.quotePath=false status --porcelain -- 历史计划归档 | wc -l` → **107**（68 改 + 39 删；本轮 7 个文件本就在这 68 个之内，故总数不变。领队口径中的 109 疑为 68+39+2 的算错，实测两类相加即 107，无缺失件）。
- `... | grep -c '^ D'` → **39**，一处未再删。
- `pnpm check:all` → **RC=0**，9 项全绿；输出已追加到 `task-back/impl-3.1.log`（保留 round 0 内容）。
## 复评整改（round 2）

> 范围：领队更正 D4-3 的任务编号口径 + 3 处对已删 `07-report.md`／F3 的残留指称 + 1 处读感。D2、D3 仍未动。

1. `历史计划文档`：改前「P 任务（**03–06**）」→ 改后「P 任务（**03–05**）」。更正依据：提交 `4753f450` 已删 `tasks/06-report.md` 并从 `queue-status.md` 去掉「06 subsession-plus 卡迁移」，故当时四个 P 任务是 03/04/05/07，删 07 后仅剩 03/04/05；「模块 06」（任务 11/12）与 P 任务编号是两套体系，round 1 以模块 06 尚在为由写 `03–06` 是错的。
2. `历史计划文档`（W3 findings 行）：改前「findings：F1（…）、F2（…）、**F3（07 回执文件数口径小偏差）**、F4（…）」→ 改后删除该 F3 段，保留「findings：F1（…）、F2（…）、F4（…）」。其余 F1/F2/F4 一字未动，编号不重排。
3. `历史计划文档`（表格第 7 行）：改前「F2（limits 五包/6 包口径）已收口为 5/6；**F3（07 报告文件数口径小偏差）属实但无影响**；F4 只能实机」→ 改后「F2（limits 五包/6 包口径）已收口为 5/6；F4 只能实机」，同格 F1/F2/F4 结论与末列「✅ 全部如实」原样保留；该行首列 `W3-merge F1 / F2 / F3 / F4` 的编号清单按「其余原样保留、不重排」未动。
4. `历史计划文档`：改前「被**消费方**的 `binder.bind<…>` 显式类型实参**消费**」→ 改后「被 `binder.bind<…>` 的显式类型实参**消费**」（「消费」叠用消除，TS2558 事实不变）。

5. **（主控 lead 补改，非实现者所为）** `历史计划文档` 首列：改前「W3-merge F1 / F2 / F3 / F4」→ 改后「W3-merge F1 / F2 / F4」。原因：第 3 条只清到了结论格，同一行首列的编号清单仍列着已删的 F3，属同一悬空指针的残留。改后 `grep -rn 'F3' final-review.md queue-status.md` 的其余命中均为 W4 / W2 各自命名的其它 F3，与已删项无关。

**明确未动**：`queue-status.md:33` 的「阶段 3（P2/W3）：06 同上。」（该 `06` 悬空在 `4753f450` 已存在，非本任务造成）；`03_migrate-cards.md:3`「4 个任务」、`:5`「5 个任务共享」、`00_总体规划.md:84`「P2 (2 路)」等「删了枚举项、数量词没动」类属 D2/D3 口径，本轮与 D2/D3 的全部 29 处一律未碰。

### 本轮验收读数

- `grep -rIln -i 'whale' 历史计划归档` → **无输出**。
- `git -c core.quotePath=false status --porcelain -- 历史计划归档 | awk '{print $1}' | sort | uniq -c` → **39 D / 68 M**（未变；本轮 4 处全在既有改写件内，不新增文件计数）。
- `pnpm check:all` → **RC=0**，9 项全绿；输出已追加到 `task-back/impl-3.1.log`（round 0 与 round 1 内容保留）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.1
- TASK_BRIEF: 计划档与专档的历史清零——逐文件删掉含该包名的句子或行；仅属于该包的过程档目录与证据文件整份删除；完成判据 = `历史计划归档` 内该包名零命中、专档目录不存在。
- FILES_CHANGED: `历史计划归档` 共 107 个（68 改写 + 39 删除；逐文件清单 = `git -c core.quotePath=false status --porcelain -- 历史计划归档`），分布：`whale-on-desk-v0.1.0/`(26 删)、`whale-on-desk-v0.2.1/`(10 删)、`cost-panel-v0.4.0/`(13 改 + 2 证据删)、`plugins-settings-tabs-20260919/`(19 改 + 1 删)、`plugins-polish/`(18 改)、`figma-mcp-v0.1.0/`(10 改)、`figma-mcp-v0.2.0/`(4 改)、`cost-panel-config-provider-feedback/`(1 改)、`dsh-ui-plus-v0.1.0/`(1 改)、`git-worktree-v0.11.0/`(1 改)、`git-worktree-v0.12.0/`(1 改)。round 1 复评整改在其中的 7 个文件里改了 10 处，round 2 再改 4 处（均在既有改写件内就地修正，不新增文件计数）；另 `.kiro/specs/20261202-remove-whale-on-desk/design.md:228` 改 1 行（5.1 追溯命令加 `-i`）。
- REQUIREMENTS_CHECKED: 5.1, 5.2, 5.3, 5.4
- DESIGN_CHECKED: tasks.md 任务 3.1（`_Boundary: C7_`、`_Requirements: 5.1–5.4_`）
- RED_PHASE_OUTPUT: 不适用——文档清零面无测试可先行；改前基线 = `grep -rIln 'whale' 历史计划归档` 107 文件 / 854 行。
- TESTS_RUN: `grep -rIln -i 'whale' 历史计划归档` → 无输出（0 文件）；`git -c core.quotePath=false status --porcelain -- 历史计划归档 | awk '{print $1}' | sort | uniq -c` → 39 D / 68 M（合计 107，与 round 1 一致）；`test ! -d 历史计划文档` → DIR_GONE_OK；`test ! -d 历史计划文档` → DIR_GONE_OK；`ls 历史计划文档*whale*` → 0；`git diff --numstat -- .kiro/specs/20261202-remove-whale-on-desk/design.md` → 1/1；`pnpm check:repo` RC=0；`pnpm check:all` → RC=0（9 项全绿：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build；round 0/1/2 三次读数均已追加进 `task-back/impl-3.1.log`）。
- CONCERNS:
  1. 该包专档目录实际有两处（`whale-on-desk-v0.1.0/`、`whale-on-desk-v0.2.1/`），任务卡只点名 v0.1.0；v0.2.1 全部记录（规格 / 调查报告 / 00–02 / tasks 5 份）均为该包专属，按「仅属于该包的过程档目录整份删除」一并删除。
  2. 证据文件实际只有 2 个 `W1-evidence-*-whale.txt`（任务卡写 3 个）；该目录下 `W1-evidence-grep-cost-panel.txt` 属 cost-panel 证据，按行删去 23 行该包路径命中 + 1 处消费包清单片段后保留。
  3. `plugins-settings-tabs-20260919/tasks/07-report.md` 是鲸包任务专属回执（4 条记录全部含该包名），整份删除；同名的 `plugins-polish/tasks/07-report.md` 属他包记录，仅删行内片段。
  4. 契约/依据类表格中「证据列」仅由该包提供的行（`plugins-polish/04_ui-plus-switch.md` 7 行、`plugins-settings-tabs-20260919/04_ui-plus-settings-card.md` 1 行）按「只删片段」留了空单元格，未整行删，以免连坐同行的其他事实。
  5. 工作区内 `.kiro/specs/20261202-remove-whale-on-desk/tasks.md`、`.kiro/steering/roadmap.md` 存在**非本次**改动（mtime 18:42 / 16:26，超出本任务边界），我未触碰、未回退。
  6. **D2、D3 未处理**（评审所列 29 处「删了加数、留了合计」）：按领队裁决待需求 5.4「计数保持改动前取值」与 design「不改写历史句语义」的口径裁决后再动；本轮未触碰任何 `合计`／计数句（本轮 10 处改动全部是不含计数的残留名与章节指针）。
  7. `design.md` 自身多处含该包名（Purpose、删除对象路径清单、验收命令、收尾 grep），它是「删除该包」的规格档，`grep -i whale design.md` 结构上不可能为零；本轮只按指示改 5.1 那一条命令加 `-i`，其余一字未动（全文件 diff = 1 行）。
  8. `W3-merge.md` 内 `:45`、`:52` 两处对 F3／`07 报告 F3` 的指称随 D4-4 的删除而悬空，已在同文件就地收口（见「复评整改」节），属 D4-4 的直接连带而非新问题；若评审认为该两处不应动，可单点回退，不影响 D4 其余各项。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 不适用
