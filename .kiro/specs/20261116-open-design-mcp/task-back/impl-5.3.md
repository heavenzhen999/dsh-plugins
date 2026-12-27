---
STATUS: READY_FOR_REVIEW
TASK: 5.3
RC: 0
EVIDENCE: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968/.kiro/specs/20261116-open-design-mcp/task-back/evidence-index.md
---

# 任务 5.3 回执：证据落盘与复核（收尾票）

## 变更摘要

四件事全部落地，未碰代码 / 测试 / 设计稿 / `tasks.md` 任务行，未提交，未重跑全量。

1. **证据自洽核对**：`task-back/validate-full.md` 首行 `:1` = `RC=0　失败清单：无（…九项全 ok）`，末行 `:167` = `退出码：0`；`task-back/logs/validate-full.log` 与之口径一致——`:762–770` 九行 `ok`、`:772` 末行 `check:all 通过（9 项）`。日志无字面 `RC=` 行（`rg -c 'RC=' <log>` 零命中，exit 1），按 5.2 已记的「由 9 ok + 末行闭合推得」照实记录，未编造 RC 行。
2. **同一份证据的复核**：`rg --hidden -l 'validate-full\.log' task-back -g '!review-5.3.md'` → 6 处、`rg --hidden -l 'validate-full' task-back -g '!review-5.3.md'` → 8 处（`--hidden` 必需：`.kiro` 为隐藏目录，仓根裸跑得 0；`-g '!review-5.3.md'` 排除随评审轮次改写的本轮评审文件，使口径稳定）；HEAD 时点为 4 / 6，差值只来自本票落盘的 2 个 md。逐处记录「谁读 / 读哪份 / 有无另起一份」，全指向同一份 `logs/validate-full.log`（经 `validate-full.md` 索引）。唯一性旁证：`rg -l 'check:all 通过'` 与 `rg -l '^ok   lint'` 在 `task-back/logs/*.log` 中均只命中该文件。
3. **路径写回**：`spec.json` 新增 `verification_evidence` = `task-back/validate-full.md`（+ `updated_at`），`phase` 与 `approvals` 未动；未写 `tasks.md`（二者择一）。
4. **可复跑性**：路径 `test -r` 均通过；复跑命令按仓根 `pnpm check:all`（= `node scripts/check-all.mjs`）完整写进索引，预期 `RC=0`。不重跑的依据：`f4cc1fe..HEAD` 两个提交 9 个文件全为 `.md`，`src/` / `tests/` / `scripts/` / 配置类扩展名零命中；`git status --porcelain -uall` 的输出全部落在 `.kiro/specs/20261116-open-design-mcp/` 内，`packages/` / `src/` / `tests/` / `scripts/` 与配置文件零命中（瞬态量只给判据、不写项数）——代码与测试面零改动。

产出位置选择：新建 `task-back/evidence-index.md` 而非在 `validate-full.md` 末尾追加——追加会把该文件的末行从「退出码：0」挤开，违反票面第 1 条的不变量，并使 `review-5.1/5.2` 已核对的 `:1` / `:167` 行号失效。写回值取**报告**而非日志的理由：只有报告同时满足「首行 RC + 末行退出码」，且报告被 git 跟踪，而 `logs/` 被 `.git/info/exclude:11` 排除（写回一个 clone 后不存在的路径会失真）。

## 证据明细

- 落盘文件：`task-back/evidence-index.md`（证据路径表 / 复跑命令与预期退出码 / 引用处逐条核对表 6 行——对应索引 §三 的 6 / 8 检索口径与拆账 / 结论）。
- 改动文件：`spec.json`（`verification_evidence`、`updated_at`）；`task-back/evidence-index.md`（新建）；本回执。
- 只读核对命令（均零副作用）：`rg --hidden -l 'validate-full' task-back`、`rg -c 'RC=' <log>`、`sed -n '760,772p' <log>`、`git log/diff/ls-files/check-ignore`、`test -r`。
- 未跑门禁：`pnpm check:all` 全量与任何测试命令均未执行（硬约束）；RC=0 是既有证据的复核结论，不是本次运行结果。
- 仍待人工裁决（本票不代裁）：要件 2 运行期冒烟（需求 3.1）、要件 5 设计对齐 7 条 —— 见 `task-back/completion-assertion.md`。
