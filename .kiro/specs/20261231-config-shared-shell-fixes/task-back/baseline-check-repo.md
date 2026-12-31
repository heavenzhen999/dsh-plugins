# 基线：依赖安装与仓内快速自查

> 记录时间：2026-12-31T19:58:24+0800
> 执行位置：任务 worktree `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-84ccc78b`（`git rev-parse --git-dir` = `…/.git/worktrees/auto-84ccc78b`，与 `--git-common-dir` = `…/.git` 不同，确认为链接 worktree）。
> 命令原始输出：`task-back/impl-1.log`（12 行，不入库；其中 pnpm store 的本机路径已按 `~/...` 形式脱敏）。

## 1. 依赖安装

| 项 | 值 |
| --- | --- |
| 命令 | `pnpm install --frozen-lockfile` |
| 退出码 | **0** |
| 关键读数 | `Scope: all 10 workspace projects`；`Lockfile is up to date, resolution step is skipped`；`✓ Lockfile passes supply-chain policies`；`Done in 34ms using pnpm v12.18.0` |

结论：依赖可用。`Done in 34ms` 说明父控制器先行执行的那次安装已落盘，本次复跑为幂等确认（非首次冷装）。

## 2. 仓内快速自查

| 项 | 值 |
| --- | --- |
| 命令 | `pnpm check:repo`（= `node scripts/check/r-repo/index.mjs`） |
| 退出码 | **0** |
| 关键读数 | `check:repo通过（扫描 6 项）` |

结论：快速自查通过，扫描面 6 项，无违规项。仓规整改（本机绝对路径改写为 `~/...`）后同命令复跑仍为 RC=0、`check:repo通过（扫描 6 项）`，读数不变。

## 3. 边界留痕

- 未运行 `pnpm check:all`。全量门禁按 `tasks.md` 的共享资源约定，本 feature 生命周期内只在收尾 7.1 跑一次；本次任务期间刻意未产生任何全量门禁证据（无 `check:all` 日志、无 9 项读数）。
- 未改 `tasks.md`，未创建提交。
- 本次写入的文件只在本文件与 `task-back/impl-1.md`、`task-back/impl-1.log` 三处（均在 `task-back/` 下）。
