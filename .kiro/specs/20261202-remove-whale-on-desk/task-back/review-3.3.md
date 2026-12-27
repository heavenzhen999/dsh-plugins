---
STATUS: APPROVED
TASK: 3.3
COMMIT: a299f8f4
---

## 逐项复核

1. **提交内容面 —— 通过。** `git -c core.quotePath=false show --name-only a299f8f4` 去重后 `wc -l` = **204**；`--diff-filter` 计数 A=0 / D=42 / M=162（204 = 42 删 + 162 改，无新增）。三类面：`历史计划归档` 107（D=39 / M=68）、`docs/todo` 3（D=1 / M=2）、`.kiro/specs` 94（D=2 / M=92，分布在 **17** 个其他 spec 目录）。禁入前缀逐条 grep（`^(\.kiro/specs/20261202-remove-whale-on-desk/|\.kiro/steering/|docs/standards/|docs/limits/|docs/规范维护\.md|packages/|scripts/|pnpm-lock\.yaml)`）→ **零命中**。头桶实测：`107 历史计划归档` + `94 .kiro/specs` + `3 docs/todo`。
2. **提交内容 = 已评审状态 —— 通过（按题面口径）。** `git diff --name-only a299f8f4 -- 历史计划归档 docs/todo .kiro/specs` 输出 **2 条**，均在本 spec 自身目录（`design.md`、`tasks.md`，即题面已归类的故意排除面）；加 `':(exclude).kiro/specs/20261202-remove-whale-on-desk'` 后**零输出**（无行，RC=0）。故提交进去的就是评审通过的那份树，未被夹带后改。
3. **残留检索 —— 通过。** `grep -rIn -i whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → **0 行，RC=1**。下一面核（在提交树上量，避免工作区漂移）：`git grep -I -i whale a299f8f4 -- <面>` → `docs/standards` **4**、`docs/limits` **2**、`docs/规范维护.md` **1**、`README.md` **0**、`.kiro/steering` **0**（roadmap 的 5 处仍在未提交工作区，不在提交树里）。越界核：`git diff --name-only a299f8f4^ a299f8f4 -- docs/standards docs/limits docs/规范维护.md .kiro/steering README.md packages scripts pnpm-lock.yaml` → **空**，下一提交的面原样留着。
4. **提交消息 —— 通过。** 首行 `chore(repo): 清零历史记录里已下线插件的引用` = **28 字符**（≤72），`<type>(<scope>): <subject>` 形态成立，`chore` ∈ `TYPES`、`scope=repo` ∈ 标准允许集（`docs/standards/1-common-GIT.md` R-1-CM-GIT-1）；独立跑 `pnpm check:git` → **RC=0**，且它判的正是该提交（回显主题即本条）。正文三段齐：① 清了哪些面（计划档 107 条 + 既有规格与待办 97 条，实测 107 与 94+3=97 逐项吻合）② 本 spec 自身目录不在范围、未纳入 ③ 规则面（`docs/standards/**`、`docs/limits/**`、`docs/规范维护.md`）留给下一提交；另附门禁与检索读数。
5. **门禁 —— 通过。** 独立 `pnpm check:all` → **RC=0**，935 行，尾部 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` + `check:all 通过（9 项）`。该轮于 **20:41:51** 结束，早于并发任务 4.3 的落盘（`docs/limits/plugin-shared.md`、`docs/limits/ui-plus.md` 20:42:31；`docs/规范维护.md` 20:43:05），故读数对应的是本提交的树，不是 4.3 之后的混合态。`git stash list` **为空**（0 条）。
6. **一次提交只装一件事 —— 通过。** 204 条路径全部落在历史面；`packages/**`、`scripts/**`、`pnpm-lock.yaml`（删包面）、`README.md`、`docs/limits/<存活包>.md`（文档面）、`docs/standards/**`、`docs/规范维护.md`（规则面）、`.kiro/steering/**` 一律零路径。符合需求 6.2 与 `design.md`「交付编排（C8）」的三次提交切分（本提交 = C2 历史清零）。

## 缺陷

无（Critical 0 / Important 0）。任务卡 3.3 的四条可观察面（提交存在且 `check:all` RC=0、历史面检索零命中、暂存范围只含历史面、提交前检索非空逐个补删）与需求 5.1、6.1 全部成立。

## FYI

- **F1 · 5.4 字面执行留下的语病与错位计数（不判缺陷）**：需求 5.4 要求「其余文字与计数保持改动前的取值」，实现者照字面保留，于是留下下列自相矛盾处——`.kiro/specs/20261103-spec-config-face-split/brief.md` 现为「`dsh-figma-mcp` 两包」（只剩一包）；同 spec `research.md` 现为「**2** 包已在任务 6.8 中拆出」「值引用只有 **2** 包（`dsh-figma-mcp`…）」，同 `design.md`「**2 包删除** `src/shared/defaults.ts`：`dsh-figma-mcp`。」；`.kiro/specs/20261101-spec-gate-faces/tasks.md`「命中 **4** 条 —— 只列 2 项」；`历史计划文档`「三者」在 P-01 行删除后只剩 P-02/P-03。均属 5.4 的字面结果。

- **F2 · 反向口径并存（建议补规范、不在本任务整改）**：另一批改动为消除悬空引用，动了**不含包名**的文字——`20261103-spec-config-face-split/design.md`「无法证明 2.5 与 2.6 不重叠」→「各包之间不重叠」；同 spec `tasks.md` 的 `_Depends: … 2.5, 2.6` → `… 2.5`；`20261026-spec-standard-types/tasks.md`「T-B2 … T-B9」→「T-B3 … T-B9」（改后 7 条与「共七次提交」自洽）。与 F1 的「留字面」并存，属 5.4 本身在「删记录 vs 保原文」上的含糊（kiro-review「停止/上报」第 1 条），建议后续在 `docs/规范维护.md` 补一句判定，本轮不整改。

- **F3 · 整条删除抽核（5.3 口径成立）**：`历史计划文档`（11 行，通篇该包设置卡迁移）、`.kiro/specs/20261104-spec-settings-card-migration/task-back/impl-T03.1.md`（28 行）与 `review-T03.1.md`（106 行，除 1 处 `dsh-plugin-shared` 锚点说明外全为该包事实）、`docs/todo/20261103-行内样式残留.md`、两只 `W1-evidence-*-whale.txt` —— 均属只该包存在的记录。删除后其所属目录无悬空引用（在各自目录内 grep `07-report` / `T03.1` 零命中）；`历史计划文档` 是另一个同名文件，仍在，未被误删。

- **F4 · 工作区并发**：复核期间任务 4.3 落盘上述三份规则面文件，提交树内三处仍保留原命中（F1–F3 之外，见第 3 项读数），故「规则面留给下一提交」不受影响；本回执写作时 `git status --porcelain` = **14 条**（6 改 + 8 未跟踪），其中 8 条未跟踪与 3 条故意排除属本任务允许面，其余 3 条属 4.3，均未并入任何结论。

- **F5 · 收尾检索会非零**：`tmp/remove-whale-on-desk/`（`/{.gitignore`:43 的 `/tmp/` 规则忽略，未跟踪）内含 78 处命中，会让需求 6.3 的收尾 `grep -ri whale` 报非零。tracked 树干净（`git grep -I -i whale` 的命中只在被排除的本 spec 目录、`docs/standards` 4 处、`.kiro/steering/roadmap.md` 5 处）。收尾前清掉该临时目录，不靠排除规则掩盖（`design.md` 错误处理已明确此禁令）。

- **F6 · 复选框状态**：`tasks.md` 中 3.3 仍未勾选（本 spec 目录不进本提交），按回执 CONCERN 5 留待评审通过后由控制器处理。

## 结论

APPROVED —— 提交 `a299f8f4` 是 204 条纯历史面改动（plans 107 / todo 3 / specs 94），历史面检索零命中、门禁独立 RC=0、下一面文件一字未动、单一目的且提交消息合规；F1/F2 是需求 5.4 字面与连贯性的固有张力，落在任务卡与需求之外，不阻断本次验收。
