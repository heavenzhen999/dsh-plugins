---
VERDICT: APPROVED
TASK: T01
RC: 0
EVIDENCE: task-back/baseline-T01.log
---

## 变更摘要

- 边界：`git status --porcelain` 只有 `.kiro/specs/20261205-config-migration-tail/` 未跟踪；`packages/**`、`docs/**`、根 `README.md` 零改动，与 `_Boundary: 仓库基线, shared 契约（只读）_` 相符。
- 机械复核（控制器独立实测，非转述回执）：26 个 `module.css` / `font-size` 109 条 / `border-radius` 51 条，与 [2] 一致；`R-2-CL-DESIGN-9` 在 `docs/standards/2-client-设计稿.md:102`、`-10` 在 :116，与 [9.2] 一致；契约三处行号（plugins-config-slot.ts:62-69、settings-field-row.tsx:83-112、config-field-specs.ts:70-87）逐行核对与 [5] 一致；`check:repo`、两包测试 `RC=0` 见 [6]/[7]/[8]。
- 旧子槽名读数复核：`rg -F`（忽略未跟踪产物）13 命中 / 12 文件成立；`grep -rn`（含未跟踪 `packages/*/lib/**`）为 30 命中 / 22 文件，差额 17 处在 `lib/` 构建产物。
- RED_PHASE_OUTPUT：N/A（读数任务，无行为改动）。
- 票面差异（B5 三组互不相等、条款号重排 `R-2-CL-DESIGN-9/-10`、A9/A10/D5 出处）已按 [9] 落盘并给出「后续票按实测判」的处置，符合任务第 5 条。

## 证据明细

- FINDINGS
  1. Suggestion：`task-back/baseline-T01.log` 的 [3]/[10] 只写「13 命中 / 12 文件」，未写明该数是 `rg` 忽略未跟踪 `lib/**` 后的口径；而 `tasks.md` 第 7 行的判定读数写作 `grep -rn 'heaven\.plugins\.settings\.item'`，同一仓库下会得到 30 / 22。后续票若按票面字面执行「零命中」判定，会被可重生成的 `lib/` 产物判红。
- 处置（不进本票整改，控制器已落入后续票约束）：旧子槽名的一切「零命中」判据统一按**已跟踪源码面**（`git grep` 或 `rg`，即排除 `packages/*/lib/**`）执行；票面 `grep -rn` 的命令行属笔误口径，按此口径校正，不改 `tasks.md` 正文。
- SUMMARY：读数真实、逐项可复现、边界未溢出，差异项已按「不照票面数字」落盘，放行进入字段表票。
