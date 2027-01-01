---
STATUS: DONE
TASK: 1
RC: 0
EVIDENCE: task-back/baseline-check-all.md
---

## 变更摘要

- 新建 `task-back/baseline-check-all.md`：记录初始 HEAD `13a125b9637dc132cb0c25db322af385b73144a9`、分支 `worktree/auto-a86b2ea3`、开工时 `git status --porcelain` 为空、`pnpm install --frozen-lockfile` RC=0、改动前 `pnpm check:all` RC=0（15 项全过、失败清单为空）。
- 用一次性只读 Node 脚本复核现状重扫：71 个规格目录（含本规格），审计对象 70 份；`implementation-complete` 58 / `tasks-generated` 12；可执行任务完成 1286 / 1287（顶层识别 `N.` 与存量 `N ` 两种写法，纳入 `20261116-session-notification-frame-scope`），唯一未勾可执行任务为 `20261211-config-page-basics-rules` 顶层任务 8；未勾容器标题 92 不计入；`validation` 有 29 / 无 41，旧键记录 1。
- 复核人工判定条款：38 条，`已复核` 4、`未复核` 33、缺 `**负例复验**` 字段 1（`R-CLIENT-DEPENDENCY-FAILOPEN`）。
- 与 `design.md` C6 基线对照：phase 与任务读数一致；`validation` 计划表述为 28 / 42，实测实现时树与 `2bdd946` 均为 29 / 41（28 份规范三字段 + 1 份旧键；计入本规格自身则无 validation 为 42），已在基线文档注明以实测为准。
- 仅新增 `task-back/baseline-check-all.md` 与本回执；未改代码、规则、`tasks.md`，未提交，未创建入库日志文件。

## 证据明细

- 初始状态：`git rev-parse HEAD` = `13a125b9637dc132cb0c25db322af385b73144a9`；`git branch --show-current` = `worktree/auto-a86b2ea3`；开工时 `git status --porcelain` 为空；`git rev-parse --git-dir` 与 `--git-common-dir` 不同，确认位于链接 worktree。
- 依赖安装（父控制器执行，原始日志留存临时目录、不入库）：`pnpm install --frozen-lockfile` RC=0，日志末尾 `Done in 2.8s using pnpm v12.18.0`，无 error / failed 行。
- 改动前门禁（父控制器执行，原始日志留存临时目录、不入库）：`pnpm check:all` RC=0，日志含 15 条 `ok`（lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build）与 `check:all 通过（15 项）`，失败清单为空。
- 规格重扫（只读脚本，未入库）：71 个目录均含 `spec.json`；排除本规格后 70 份审计对象。`phase`：`implementation-complete` 58、`tasks-generated` 12。可执行任务口径：顶层项识别 `N.` 与存量 `N `，有同号 `N.M` 子项即容器不计数，无子任务的顶层项与叶子 `N.M` 计入；完成 1286、总数 1287；未勾可执行项仅 `20261211-config-page-basics-rules/tasks.md:60` 的 `- [ ] 8. 门禁、文本回归与提交`；容器未勾 92。`20261116-session-notification-frame-scope` 已纳入：可执行 9/9、未勾容器 3（顶层 2、3、5）。
- validation：有 29、无 41。29 份中 28 份含 `final_verdict` / `final_closed_at` / `final_closeout`，其中 `20261110-qoder-builtin` 另含 7 个额外键（`full_suite_evidence` / `validation_report` / `assertion_report` / `requirements_covered` / `verdict` / `pending_manual_checks` / `previous_verdict`）；旧键记录 `20261111-figma-tools-context-slim` 为 `result` / `evidence` / `assert` / `audit`（`result=GO`）。
- 人工判定条款（`readStandardStructure()` 取 `type === '人工'`）：共 38；`已复核` 4、`未复核` 33、`缺失` 1。分布：`05-测试与能力降级.md` 2（已复核 2）；`07-客户端运行时与界面.md` 1（缺失 1，`R-CLIENT-DEPENDENCY-FAILOPEN`）；`08-配置页.md` 28（已复核 2、未复核 26）；`09-设计稿.md` 7（未复核 7）。与 `grep` 直接计数一致（`已复核` 4 行、`未复核` 33 行，缺字段 1 条）。
- 基线对照：逐份比对 `2bdd946` 与当前树的 70 份对象集合，无新增或删除；两处 `validation` 有无分布均为 29 / 41。`design.md` C6 的 28 / 42 与实际树不符，属计划基线的计数口径差异，已按实测记录并在基线文档说明。
- 本任务为文档 / 基线任务，无代码测试；按要求未重跑 `pnpm check:gov`、`pnpm check:docs`（本任务仅只读重扫与落盘文档）。

## 评审整改（review-1）

- Finding 1：放宽顶层项匹配为 `N.` 与存量 `N ` 两种写法（有同号 `N.M` 子项即容器），只读重扫 RC=0：可执行 1286 / 1287（原 1284 / 1285 漏计 `20261116-session-notification-frame-scope` 顶层任务 1、4），未勾容器 92（原 89 漏计该份顶层 2、3、5）；该份 9/9 可执行、3 未勾容器；唯一未勾可执行任务不变；人工判定 38 / 已复核 4 / 未复核 33 / 缺失 1 不变。
- Finding 2：`baseline-check-all.md` 的 validation 摘要补记 `20261110-qoder-builtin` 额外 7 键。
- 仅改 `task-back/baseline-check-all.md` 与本文件，未改 `tasks.md`，未提交。
