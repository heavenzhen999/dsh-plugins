---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.md
---

## 变更摘要

- `docs/规范维护.md` §6.1 新增「实现进度与验收证据」小节：phase/勾选只表进度、`implementation-complete` 不等于验收通过；验收结论只来自最终记录或 `spec.json.validation`；三规范字段、旧记录缺项不推断、额外键可保留、既有 verdict 不改写；可执行任务计数口径。
- `AGENTS.md`「工作区约定」补一条入口说明：进度与验收分离、phase/勾选不是验收证据、后续收口写入 `spec.json.validation`，链接指向仓内规范维护 §6.1。
- `.kiro/settings/templates/specs/tasks.md` V3 完成条件改为写回 `spec.json.validation` 的 `final_verdict` / `final_closed_at` / `final_closeout`，保留 V1/V2/V3 分离与同一份证据只跑一次，注明勾选只作进度。
- `.kiro/settings/rules/tasks-generation.md` §3.1 同步 V3 口径，并在证据复用段后补「进度与验收分离」段（本仓文件无 §3.3，按现状落在 §3.1 收尾三票相关规则）。
- 新增 Task Brief `task-back/brief-3.md`；未改任务 2 的 §1.4-4/§2.2 等改动、标准/规则文件、`packages/**`、`tasks.md`、`spec.json`、任何 `.kiro/specs/**` 数据或历史快照；未提交。

## 证据明细

- **四处落点**：
  1. `docs/规范维护.md` §6.1（L315 起）新增 `#### 实现进度与验收证据`，5 条覆盖需求 4.1–4.4、6.1–6.2 全部约定（进度语义、验收来源、三字段、缺项不推断、容器/叶子计数）。
  2. `AGENTS.md` L15（工作区约定末条）新增入口说明，仓内相对链接 `docs/规范维护.md`，无本机绝对路径。
  3. `.kiro/settings/templates/specs/tasks.md` L46–L52：V3 三行完成条件更新，文末注释补 V3 定位。
  4. `.kiro/settings/rules/tasks-generation.md` L54（V3 条）与 L60（进度与验收分离段）更新；文件原有章节为 §3.1 收尾三票与 §4，无 §3.3，未新增节号。
- **验证命令（原始输出 `task-back/impl-3.log`，共 15 行）**：
  - `pnpm check:docs` → `RC=0`，`check:docs通过（扫描 12 项）`，失败 0。
  - `pnpm fmt:check` → `RC=0`，`All matched files use the correct format.`，失败 0。
  - `pnpm check:repo` → `RC=0`，`check:repo通过（扫描 6 项）`，失败 0。
- **边界核对**：`git status --porcelain` 仅 4 个既有文件改动 + `task-back/brief-3.md`、`task-back/impl-3.md`（`.log` 被 gitignore 忽略）；`git diff --stat` = 4 files changed, 16 insertions(+), 4 deletions(-)。
