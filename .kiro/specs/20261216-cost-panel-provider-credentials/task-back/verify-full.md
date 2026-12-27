RC=0 ｜ 失败清单：0 条

# 全量验证证据（20261216-cost-panel-provider-credentials）

本文件是全 feature 共用验证证据：6.1（全量套件与覆盖矩阵）、6.2（完成断言）与后续逐任务复核都读这一份，不各跑一次。判据：证据产生后代码无改动（HEAD=25ba132f，工作区仅有本任务新落的 `task-back/*.md` 与 `*.log`）。

## 命令与环境

- 命令：`pnpm check:all`（仓库 9 项全量门禁：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-11829294`（链接 worktree，git-dir 与 common-dir 不同）
- 基线提交：`25ba132f`（5.2 已提交）；本 feature 起点 `0f1586d7^` 起共 11 个提交
- 原始日志：`task-back/verify-full.log`（1048 行）

## 结果段位

| 门禁段 | 结果 |
| --- | --- |
| lint / fmt:check / check:repo / check:standards / check:gate / check:git | ok |
| typecheck | ok |
| test | ok |
| build | ok |

末行汇总：`check:all 通过（9 项）`。

## 本包测试面

`packages/dsh-cost-panel`：Test Files **85 passed (85)**，Tests **1903 passed (1903)**（日志 616–617 行）。

## 冒烟（单独记录，不计入本份 RC）

- `pnpm smoke` → RC=1，输出：`未找到 dsh CLI（ENOENT）`，脚本以 `spawnSync('dsh', ['--profile', …, '--dump-config'])` 启动，而本机 PATH 无 `dsh`（`command -v dsh` 为空；应用包内只有桌面可执行文件，无 `dsh` CLI）。
- 结论：环境阻断（与 5.1 记录同一事实），非本特性代码缺陷；原始输出 `task-back/verify-full-smoke.log`。恢复条件：在 PATH 上装好 `dsh >=0.1.5-rc.1` 后重跑 `pnpm smoke`。

RC=0
