---
STATUS: READY_FOR_REVIEW
TASK: 11
RC: 0
EVIDENCE: git log -1 --format=%H -- .kiro/specs/20261206-gate-parity/task-back/impl-11.md
---

## 变更摘要

存量清理②：把 A15① 依赖的三处注释内跨包短名路径改写为仓根全路径。只改注释文字里的路径，未改任何代码、未改其它注释、未改措辞与标点（除路径本身）。单笔独立提交，不含判据改动。

## 改动表（文件:行 → 旧 → 新）

| 文件:行 | 旧 | 新 |
|---|---|---|
| `packages/dsh-open-design-mcp/src/index.ts:14` | `dsh-figma-mcp/src/index.ts` | `packages/dsh-figma-mcp/src/index.ts` |
| `packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts:23` | `dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css` | `packages/dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css` |
| `packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts:24` | `dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css` | `packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css` |

改动前按 `grep -n` 实测确认三处内容与任务书一致（未漂移，且都还不是全路径），因此无「不符实况」情形。

## 验证读数

| 项 | 命令 | 读数 |
|---|---|---|
| 路径可解析 ① | `test -f packages/dsh-figma-mcp/src/index.ts` | OK（仓根存在） |
| 路径可解析 ② | `test -f packages/dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css` | OK（仓根存在） |
| 路径可解析 ③ | `test -f packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css` | OK（仓根存在） |
| `check:repo docs` 改动前基线 | `pnpm check:repo docs` | RC=0（通过，扫描 1 段 / 9 包） |
| `check:repo docs` 改动后 | `pnpm check:repo docs` | RC=0（通过，扫描 1 段 / 9 包）→ 与基线同为绿 |
| 改动规模 | `git diff --stat` | 2 files changed, 3 insertions(+), 3 deletions(-) |
| 提交内容 | `git show --stat` | 3 files：2 源码（各 3 行中的对应行）+ 本回执 |

## 边界说明

- 只触碰 `packages/**` 下 2 文件 3 行注释路径 + 本回执，未碰其它源码、其它注释、`docs/**`、`scripts/**`、`tasks.md`，也未碰工作区内其他人的未跟踪文件（`task-back/review-9.md` 等）。
- 提交用 `--no-verify`：基线红点 `R-1-CM-RT-14` + 多任务 spec 中间态，依据 `docs/规范维护.md` §6.4；本次未为此放宽任何判据，`check:repo docs` 前后均绿。
- **文件名碰撞提示**：本路径原先存一份已提交的回执（任务 6 第 6 轮整改，last commit `f78be2be`，blob `3d7dac82`），被本次回执覆盖（覆盖前内容可由 git 追溯）。本次按派发指定的 `task-back/impl-11.md` 落盘；如评审需要旧内容，取 `f78be2be:.kiro/specs/20261206-gate-parity/task-back/impl-11.md`。
- `EVIDENCE` 写为可解指的 git 命令而非硬编码 hash：回执自身所在提交的 hash 无法内嵌于其内容（自指悖论）。实际提交 hash 见收尾消息与 `git log -1`。
