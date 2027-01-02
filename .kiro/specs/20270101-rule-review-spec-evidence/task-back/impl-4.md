---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.md
---

## 变更摘要

- 新增审计台账 `docs/todo/20270101-规格证据口径与回填台账.md`：审计日期 2027-01-01，审计时点 HEAD `a15ed7c2b14a8c3307ea25c8a80a8ecb701c0778`，覆盖除本规格自身外全部 70 份现存规格（每份一行六列）。
- 汇总读数：70 份；phase `implementation-complete` 58 / `tasks-generated` 12（计划全部回填为 `implementation-complete`，共 70/0）；可执行任务 1286/1287；未勾可执行任务 1（`20261211-config-page-basics-rules` 顶层任务 8，归「待验收」，保持未勾）；未勾容器标题 92（不计数）。
- `validation`：有 29（规范三字段 28 + 旧键 1）/ 无 41；计划补记 24 份规范三字段（含 6 份 `tasks-generated` 同步回填 phase），旧键归一 0，17 份无 validation 因缺结论日期保持原样；`20261111-figma-tools-context-slim` 旧键保持原样、不补三字段。
- 唯一未勾可执行任务：`20261211-config-page-basics-rules` 任务 8，因现有证据只记收口门禁通过，未明确证明任务 8 的提交/三条门禁/文本回归完成，按「待验收」处理（不补勾）。
- 新增 Task Brief `task-back/brief-4.md`；本任务只写审计台账与 `task-back/` 回执文件，未修改任何 `.kiro/specs/**` 数据（不改 `spec.json`、`tasks.md`、既有 `task-back` 报告），未改总待办台账或历史快照，未改 `packages/**`。
- 未提交。

## 证据明细

- **台账**：`docs/todo/20270101-规格证据口径与回填台账.md`，112 行；审计台账表 70 行，表头恰为六列（`规格 | phase 前→后 | 可执行任务（完成/总数） | 未勾可执行任务处置 | 验收结论与证据 | 本轮动作`）；每行均含规格、任务计数、验收结论与证据、本轮计划动作。
- **独立只读复核**（临时 Node 脚本放 `/tmp`，未提交，重新扫描 `.kiro/specs` 并与台账逐行比对）：
  - `ledgerRows=70` 与 `scannedSpecs=70` 一致；error 列表为空（行数、逐行可执行任务完成/总数、phase 前值、未勾处置、补记路径存在性全部一致）。
  - `phaseCounts`：`implementation-complete=58`，`tasks-generated=12`。
  - 可执行任务：`1286/1287`；未勾可执行任务仅 `20261211-config-page-basics-rules:60 task 8`（1 个）；未勾容器标题 92（容器总数 357，不计数）。
  - `validation`：有 29（规范三字段 28 + 旧键 1）/ 无 41；台账计划补记 24 份（均 GO，路径逐份复核存在且记录内含对应日期与 verdict）后为规范三字段 52 + 旧键 1 / 无 17。
  - 逐份补记路径复核：24/24 记录的原文均包含台账填写的日期与 verdict；旧键 1 份无日期，按缺项不推断保持原样。
  - 台账验收结论分布：70 份均有明确最终记录的原 verdict（GO 62 / NO-GO 7 / 旧键 GO 1）；17 份无 validation + 1 份旧键因缺结论日期不补 validation。
- **验证命令**（原始输出 `task-back/impl-4.log`，`.log` 不提交）：
  - `pnpm check:docs` → RC=0，`check:docs通过（扫描 12 项）`，失败 0。
  - `pnpm fmt:check` → RC=0，`All matched files use the correct format.`（1113 文件），失败 0。
  - `git status --porcelain` → 仅新增 `task-back/brief-4.md`、`docs/todo/20270101-规格证据口径与回填台账.md`、`task-back/impl-4.md`；`.kiro/specs/**` 中除本规格 `task-back/` 新增回执/brief 外无任何改动（`.kiro/specs/` 过滤后为空）。
- **边界**：未修改 `spec.json`、`tasks.md`、既有 `task-back` 报告、`docs/todo/20261231-todo项状态汇总.md`、历史快照文档或 `packages/**`。
