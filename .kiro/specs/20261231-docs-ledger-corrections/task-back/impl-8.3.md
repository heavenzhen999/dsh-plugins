---
STATUS: DONE
TASK: 8.3
RC: 0
EVIDENCE: task-back/verify-8.3.md
---

## 变更摘要

- 复核 8.1 / 8.2 与逐任务评审的证据归属：8.1 之后全量门禁只有 `21:43` 一份落盘证据，8.2、`review-8.1`、`review-8.2` 全部读该份，未各跑一次。
- 归因厘清：任务 7.2 自跑（`21:25`）属任务验收口径、早于 8.1 证据；`e43e367`（8.2）提交的 pre-commit 钩子自动运行一次（`/tmp/auto-ae25c4e5-commit.log`，15 项 `ok`、`RC=0`），均不计为复核重跑。
- 轻量复跑 `node scripts/check/r-docs/index.mjs` → `RC=0`（12 项）；C1–C9 与需求 7.3 回归形态逐条复跑，与 `validate-full.md` 读数逐项相符。
- 边界复跑：改动面 12 文件全为 `M`、敏感面交集 0、`insert=54 delete=59`、`git status --porcelain` 空。
- `tasks.md` 末尾追加 `## 验证证据` 小节（三份证据路径 + 复跑命令），未动 8.3 勾选与其它内容；未改 `spec.json`、未改既有文档/代码、未提交。

## 证据明细

- 首行 / 末行：`RC=0 ｜ 失败清单：本 spec 文件面 = 无（0 项）；他 spec 中间态 = 无（0 项）`；`exit code: 0`。
- 全量门禁（读，不重跑）：`/tmp/check-all-8.1.log` mtime `12-31 21:43`、`ok` 15 条、尾行 `check:all 通过（15 项）`；`8.1` 与 `8.2` 提交钩子各 1 次同类运行，`ok` 15 条、`RC=0`。
- 变更面：`git -c core.quotepath=false diff --name-only 6df4c53..HEAD` 剔除本 spec 前缀后 12 行；`--name-status` 全 `M`；敏感面（`docs/standards/**`、`scripts/**`、`packages/**`、`docs/projects/internal-contracts/**`）交集 0。
- 契约计数：C1 `8`/旧句六份 `0`；C2 `1/0/2`；C3 `1/1`；C4 `1/1`、`1/3`、`0/0`；C5 `1`；C6 `9/3/4/2`、`9/3/4/1`；C7 `1/1/0`；C8 `1/0`；C9 `9/1/1/1` 与 `ui-design` 3 行指针。
- 证据链与复跑命令全文见 `task-back/verify-8.3.md`（§一 归属链 / §二 复跑表 / §三 逐契约计数），不在此重复。
