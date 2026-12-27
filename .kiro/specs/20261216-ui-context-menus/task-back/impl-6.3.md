---
STATUS: DONE
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.log
---

## 变更摘要

- `dsh-open-in-editor` 五处版本点位升至 `0.17.0`：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` 版本 blockquote（及配置片段标题）、`docs/limits/open-in-editor.md`。
- `dsh-git-worktree` 五处版本点位升至 `0.17.0`：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` 版本 blockquote（及 patch 片段标题）、`docs/limits/git-worktree.md`。
- `dsh-plugin-shared` 四处版本点位升至 `0.17.0`：`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`；`src/version.ts` 为版本工厂、未改。
- 其它六包版本与 `docs/limits/*.md` 保持 `0.16.0` 不动；未改功能源码/测试行为、未改 `tasks.md`、未创建提交。
- 改动文件经 `npx oxfmt` 格式化，`oxfmt --check` 与 `oxlint` 通过。

## 证据明细

| 阶段/命令 | RC | 失败条数（未通过项） | 日志（相对 spec 目录） |
| --- | --- | --- | --- |
| 基线 `node scripts/check-repo.mjs deps` | 0 | 0 | `task-back/impl-6.3.log` |
| 基线三包 `vitest run tests/version.spec.ts`（3 包） | 0 / 0 / 0 | 0 / 0 / 0 | `task-back/impl-6.3.log` |
| RED 三包 `vitest run tests/version.spec.ts`（3 包） | 1 / 1 / 1 | 1 / 1 / 1 | `task-back/impl-6.3.log` |
| GREEN `node scripts/check-repo.mjs deps` | 0 | 0 | `task-back/impl-6.3.log` |
| GREEN `pnpm -C packages/dsh-open-in-editor test` | 0 | 0（34 文件 / 591 用例通过） | `task-back/impl-6.3.log` |
| GREEN `pnpm -C packages/dsh-git-worktree test` | 0 | 0（44 文件 / 901 用例通过） | `task-back/impl-6.3.log` |
| GREEN `pnpm -C packages/dsh-plugin-shared test` | 0 | 0（23 文件 / 325 用例通过） | `task-back/impl-6.3.log` |
| GREEN `npx oxfmt --check`（改动 14 文件） | 0 | 0 | `task-back/impl-6.3.log` |
| GREEN `npx oxlint --config .oxlintrc.json`（改动 ts） | 0 | 0 | `task-back/impl-6.3.log` |
| GREEN `node scripts/check-repo.mjs`（全段） | 0 | 0 | `task-back/impl-6.3.log` |
| GREEN `rg -n '0\.16\.0|0\.17\.0'` 点位核对 | 0 | 0（三包及三份 limits 全为 `0.17.0`，其它六包保持 `0.16.0`） | `task-back/impl-6.3.log` |

model: deepseek-v4.1-flash
reasoning_effort: 未在派发上下文中提供（计时 2026-12-17T13:58:20+08:00 起）
