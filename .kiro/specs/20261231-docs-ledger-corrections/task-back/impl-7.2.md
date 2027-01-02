---
STATUS: DONE
TASK: 7.2
RC: 0
EVIDENCE: task-back/impl-7.2.md
---

## 变更摘要

- 越界集合为空：`git diff --name-only 6df4c53..HEAD` 剔除本 spec 自身产物前缀后恰为 12 个被改文件，与 design `File Structure Plan` 去重集合逐一相同。
- 敏感面交集为空：与 `docs/standards/**`、`scripts/**`、`packages/**`、`docs/projects/internal-contracts/**` 交集 0 项。
- `node scripts/check/r-docs/index.mjs` RC=0（扫描 12 项通过）。
- `pnpm check:all` RC=0（15 项全部通过，失败项 0）；无他 spec 并行中间态失败需按 §6.4 登记。
- 本 spec 文件面门禁失败 = 0。
- 「不修的理由」「后果」登记形态：六份 limits 文件逐文件计数基线=HEAD，无条目被新增并列段落替代。
- 只新增本回执，未改任何既有文档、未改 tasks.md、未提交。

## 证据明细

### 1. 越界核对

命令：`git -c core.quotepath=false diff --name-only 6df4c536017c96d37e271238e86d198f3329d578..HEAD | grep -v '^\.kiro/specs/20261231-docs-ledger-corrections/'`

读数：12 行。逐条与 design.md `File Structure Plan` 去重后的 12 个被改文件比对（全部命中，无多无少）：

| # | 实际被改文件 | design 表内单元 |
| --- | --- | --- |
| 1 | `docs/limits/cost-panel.md` | U1 `:135`、U9 `:131-133` |
| 2 | `docs/limits/figma-mcp.md` | U1 `:130`、U4 `:126`、U5 `:115`、U8 `:120-121` |
| 3 | `docs/limits/git-worktree.md` | U1 `:20` |
| 4 | `docs/limits/open-design-mcp.md` | U1 `:34`/`:43`、U4 `:39` |
| 5 | `docs/limits/open-in-editor.md` | U1 `:12`/`:77`、U3 `:30` |
| 6 | `docs/limits/prompt-hub.md` | U2 `:57` |
| 7 | `docs/projects/配置页整包配置槽契约.md` | U1 `:10` |
| 8 | `docs/todo/20261126-配置聚合待迁移.md` | U6 `:198`、U6+U7a `:222` 起 §7 |
| 9 | `docs/todo/20261205-现状四问盘点.md` | U6 `:141`、`:219-220`、U6+U7a `:240` |
| 10 | `docs/todo/20261206-补漏清单.md` | U6 `:77` 起 A-01、U6+U7a `:223`/`:228` |
| 11 | `docs/todo/20261231-todo项状态汇总.md` | U6+U8 `:44`/`:45` |
| 12 | `.kiro/specs/20261203-config-migration-mid/ui-design.md` | U7b `:17-19` |

剔除的自身产物前缀（不计入改动面，属交付物）：`.kiro/specs/20261231-docs-ledger-corrections/tasks.md` 与 `task-back/impl-*.md`、`task-back/review-*.md` 共 27 个路径（13 个提交）。

敏感面交集命令：`grep -cE '^(docs/standards/|scripts/|packages/|docs/projects/internal-contracts/)'`
读数：`0`（交集为空）。

单一 worktree、无他人提交（`git log --oneline 6df4c53..HEAD | wc -l` = 13 次提交，全部为本 spec 任务 1.1–7.1），无需按文件面归属剔除他 spec 改动。

工作区：`git status --porcelain` 唯一输出为未跟踪的本回执 `.kiro/specs/20261231-docs-ledger-corrections/task-back/impl-7.2.md`。

### 2. r-docs 门禁

命令：`node scripts/check/r-docs/index.mjs > /tmp/r-docs-7.2.log 2>&1; echo RC=$?`

读数：`RC=0`，尾部摘要 `check:docs通过（扫描 12 项）`。失败项 0。

### 3. 全量门禁

命令：`pnpm check:all > /tmp/check-all-7.2.log 2>&1`（全文落盘 `/tmp/check-all-7.2.log`）

读数：`RC=0`，尾部摘要 `check:all 通过（15 项）`，逐项：`ok check:rule-cases` / `ok typecheck` / `ok test` / `ok build`，九个扫描项（repo 6 / pkg 25 / code 3 / docs 12 / test 5 / host 7 / client 8 / config 1 / gov 152 条规则 + 负例 111 个文件）全部「通过」。

失败归属：失败项 0，故本 spec 文件面失败 = 0，亦无他 spec 并行中间态失败需按 `docs/规范维护.md` §6.4 登记。

### 4. 「不修的理由」「后果」形态复核

命令：对六份 limits 文件逐文件比较 `git show 6df4c53:<file>` 与工作区 HEAD 的计数（`grep -c '不修的理由'` / `grep -c '后果'`）：

| 文件 | 不修的理由 base→HEAD | 后果 base→HEAD |
| --- | --- | --- |
| `docs/limits/cost-panel.md` | 17 → 17 | 12 → 12 |
| `docs/limits/figma-mcp.md` | 7 → 7 | 18 → 19 |
| `docs/limits/git-worktree.md` | 7 → 7 | 17 → 17 |
| `docs/limits/open-design-mcp.md` | 3 → 3 | 9 → 10 |
| `docs/limits/open-in-editor.md` | 1 → 1 | 10 → 10 |
| `docs/limits/prompt-hub.md` | 0 → 0 | 12 → 12 |

结论：无任何条目丢失「不修的理由」登记；`后果` 计数 +1 只出现在 `figma-mcp.md` 与 `open-design-mcp.md`，对应 design U4「新增一条 Connectors 口径」这两条**新增条目**各自携带的 `后果`，不是对既有条目的并列段落替换。

diff 逐行核对：`docs/limits` 全域含 `不修的理由`/`后果` 的 `-` 行共 3 行，均就地改写并有配对 `+` 行——① `cost-panel.md:135` 落位句；② `figma-mcp.md:120-121` 状态判据句（原句保留，句末追加「黄档已于 2026-12-08 实测取到；绿档待 E-01 一次真机读数」）；③ `open-design-mcp.md:34` 列宽条的落位句（宿主席位改「包详情页 Settings 页签、Components 之前」）。余下 2 处含上述字样的 `+` 行为 figma-mcp 与 open-design-mcp 的 U4 新增 Connectors 条目本身（各带自己的 `后果`），非对既有条目的并列替换。全库无「原句被删、另起段落」的形态。

### 5. 汇总判据

- 越界集合为空：12 个被改文件 = design 去重后 12 个，敏感面交集 0。满足。
- 门禁：r-docs RC=0、check:all RC=0，本 spec 文件面失败 0。满足。
- 形态保持：满足（见第 4 节）。
