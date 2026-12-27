STATUS: READY_FOR_REVIEW
TASK: 1
RC: 0
EVIDENCE: task-back/verify-baseline.md

## 变更摘要

- 在 worktree 执行 `pnpm install --frozen-lockfile`，退出码 0。
- 采集改写前基线：`check-repo` RC=1（仅既有外部项：迁移 spec 缺 `spec.json`）、`check:standards` RC=0、`lint` RC=0、`fmt:check` RC=0、`test` RC=0（9 包 284 文件 / 5559 用例全过）。
- 新增 `task-back/verify-baseline.md`（基线读数、失败清单、既有改动、后续区分口径）与 `task-back/impl-1.md`；全量原始输出落 `task-back/impl-1.log`。
- 未改已跟踪文件、未改 `tasks.md`、未建规则文件或清理既有红点、未提交。

## 证据明细

- `task-back/verify-baseline.md`：首行 `RC=1` 与失败清单（迁移 spec 缺 `spec.json`，既有外部项），末行 `EXIT=0`（本任务取证执行退出码）；任务状态 RC=0。
- `task-back/impl-1.log`：install 与五条基线命令全文及各自 RC（`impl-1.log` 被 `.gitignore:15 *.log` 忽略）。
- 基线前后 `git status --porcelain` 一致：仅 ` M .kiro/steering/roadmap.md`、`?? .kiro/specs/20261216-directory-structure-migration/`、`?? .kiro/specs/20261216-directory-structure-rules/`；本任务新增仅 `task-back/` 下未跟踪文件。
- 关联规格章节：需求 7.2；设计 `Error Handling`（未初始化迁移规格）、`Testing Strategy`（验证协议第 4 条）、`实施切片与提交原子性`。
