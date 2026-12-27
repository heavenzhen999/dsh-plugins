---
STATUS: READY_FOR_REVIEW
TASK: 1
RC: 0
EVIDENCE: task-back/verify-baseline.md
---

## 变更摘要

- 在 worktree 运行 `pnpm install --frozen-lockfile`（RC=0）。
- 逐包运行 8 个插件包 typecheck 与 test（串行、全包），全部 RC=0；合计 261 测试文件 / 5229 用例。
- 记录所检 HEAD `4d5ee47b2405fd156d4594bd23147dcfebb02f8f` 与 `git status --porcelain` 开工前状态。
- 采集 8 包 `src/index.ts` 转出说明符与导出名集合、`check-repo` 存量红点分类计数（283 处）。
- 采集 `git ls-files` 的 `src/`/`tests/` 布局、13 个 `src` 二级目录（40 文件）与 5 个 `tests` 二级目录（14 文件）及 `commands/`、`tools/`、`routes/` 存在情况。
- 核对根 `.gitignore` 覆盖 7 份包级 `.gitignore` 的全部条目（4/4 唯一条目命中）。
- 只新增未跟踪证据文档与原始日志；不改已跟踪文件、不删包级 `.gitignore`、不提交、不跑全量 `pnpm check:all`。

## 证据明细

| 项 | 命令 | RC / 结果 | 证据 key |
| --- | --- | --- | --- |
| 依赖安装 | `pnpm install --frozen-lockfile` | RC=0 | 2026-12-17 20:33 +0800 |
| 8 包类型检查 | `pnpm -C packages/<pkg> typecheck` | 8/8 RC=0 | `task-back/verify-baseline.md` §1–§2 |
| 8 包测试 | `pnpm -C packages/<pkg> test --maxWorkers=1`（逐包串行） | 8/8 RC=0；261 文件 / 5229 用例全通过 | 失败 0；`task-back/impl-1.log` |
| 仓库基线红点 | `node scripts/check-repo.mjs` | RC=1，283 处 | `R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7 |
| HEAD / 状态 | `git rev-parse HEAD`、`git status --porcelain` | HEAD=`4d5ee47b2405fd156d4594bd23147dcfebb02f8f`；仅预存 `M .kiro/steering/roadmap.md` | 非本任务改动 |
| 布局枚举 | `git ls-files` | 13 个 src 二级目录 40 文件；5 个 tests 二级目录 14 文件；commands 仅 git-worktree；tools 3 包；routes 7 包 | `task-back/verify-baseline.md` §5–§6 |
| gitignore 覆盖 | 读 7 份包级 `.gitignore` + `git check-ignore -v` | 4/4 唯一条目被根 `.gitignore` L3/L5/L9/L29 覆盖 | `task-back/verify-baseline.md` §7 |
| 产物路径 | 新增未跟踪文档 | `task-back/verify-baseline.md`、`task-back/impl-1.md`；原始日志 `task-back/impl-1.log`（不提交） | `tasks.md` 未改动 |

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 1
- TASK_BRIEF: 只读记录迁移前基线（install/8 包 typecheck+test/HEAD/index.ts 转出集/check-repo 存量红点/布局与 13 个二级目录/根 .gitignore 覆盖），不改已跟踪文件、不提交。
- FILES_CHANGED: `.kiro/specs/20261216-directory-structure-migration/task-back/verify-baseline.md`、`.kiro/specs/20261216-directory-structure-migration/task-back/impl-1.md`（另未跟踪原始日志 `task-back/impl-1.log`，不提交）
- REQUIREMENTS_CHECKED: 1.3, 5.2, 6.2, 7.1
- DESIGN_CHECKED: Testing Strategy（基线行）、File Structure Plan（验证证据落点）
- RED_PHASE_OUTPUT: N/A（只读基线勘察任务，无代码实现，TDD RED 阶段不适用）
- TESTS_RUN: `pnpm install --frozen-lockfile` RC=0；8 包 typecheck 8/8 RC=0；8 包 test 8/8 RC=0（261 文件/5229 用例全通过，失败 0，逐包串行）；`node scripts/check-repo.mjs` RC=1（存量 283 处：NAME-6 128/TEST-1 113/CFG-1 16/NAME-5 11/PKG-1 8/PKG-2 7）；`git rev-parse HEAD`=4d5ee47b2405fd156d4594bd23147dcfebb02f8f；`git status --porcelain` 无本任务已跟踪改动
- EVIDENCE: `.kiro/specs/20261216-directory-structure-migration/task-back/verify-baseline.md`（实测快照）；原始输出 `.kiro/specs/20261216-directory-structure-migration/task-back/impl-1.log`
