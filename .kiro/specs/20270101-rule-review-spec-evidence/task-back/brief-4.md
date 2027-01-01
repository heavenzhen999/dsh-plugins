# Task Brief · 任务 4（N-15：逐份审计现存规格并落审计台账）

## 验收标准

1. 重新列举 `.kiro/specs/` 下除本规格 `20270101-rule-review-spec-evidence` 自身外全部现存规格（基线 70 份，审计时点以重扫为准），逐份读取 `spec.json`、`tasks.md` 与 `task-back/` 证据。
2. 可执行任务计数口径：顶层项识别 `N.` 与存量 `N `；有同号 `N.M` 子项的顶层 `N.` 是容器（不计数、不要求回勾）；全部叶子 `N.M` 与无子任务的顶层项是可执行任务；`[x]`/`[X]` 计完成。每份记录原 `phase`、可执行任务完成/总数与未勾项处置（漏勾/豁免/待验收）及证据。
3. 验收结论只写「已明确记录」的原 verdict 与证据来源（文件/日期），或「验收结论未登记」并列出已查证据文件名；不把中间报告、`phase`、勾选或文件时间当最终结论。
4. 记录每份的计划动作（任务 5 的回填/归一/保持原样/待验收）；逐一核对 12 份 `tasks-generated` 是否可回填 `implementation-complete`（须有明确最终验证/收尾记录，verdict 可为 `GO`/`NO-GO`/`MANUAL_VERIFY_REQUIRED`，不改 verdict）、29 份有 `validation` 的旧键/额外键与三字段确认情况、41 份无 `validation` 的规格在 `task-back/` 中是否有同时含结论、日期与证据路径的明确最终记录可回填三字段。
5. 台账写到 `docs/todo/20270101-规格证据口径与回填台账.md`：写明审计日期（2027-01-01）、审计时点（当前 HEAD 与重扫时间/口径）、范围（除本规格自身外的全部现存规格）、判定规则；每份应审规格一行（覆盖审计时点全部规格），表头六列：`规格 | phase 前→后 | 可执行任务（完成/总数） | 未勾可执行任务处置 | 验收结论与证据 | 本轮动作`；汇总段记录规格总数、phase 各类数量、`validation` 有/无不含本规格的读数、可执行任务与未勾容器读数、待处置数量（待回填 phase、可补勾、可补记/归一 validation、验收未登记等）。
6. 用一次临时只读统计（脚本放 `/tmp` 或 heredoc，不提交）复核台账任务计数与未勾项，逐行与重算一致；复核汇总写入 Task 4 证据文件。
7. 本任务只写审计台账与 `task-back/` 回执文件（含 Task Brief 与日志）；**不修改任何 `.kiro/specs/**` 数据**（不改 `spec.json`、`tasks.md`、既有 `task-back` 报告），不改 `docs/todo/20261231-todo项状态汇总.md` 或历史快照文档，不改其他文件、不改 `packages/**`；`git status --porcelain` 确认其他规格无改动。

## 完成定义

- 新文档 `docs/todo/20270101-规格证据口径与回填台账.md` 存在，六列表格覆盖审计时点全部 70 份应审规格且每行字段齐全，计划动作可被任务 5 直接执行且不超范围。
- 台账汇总读数与只读重算一致：规格总数、phase 各类数量、`validation` 有/无及旧键/额外键、可执行任务完成/总数、未勾可执行任务 1（`20261211-config-page-basics-rules` 顶层任务 8）及其漏勾/豁免/待验收归因、未勾容器数。
- 回执 `task-back/impl-4.md` 按固定四行头 + `## 变更摘要` + `## 证据明细` 落盘；原始验证输出写 `task-back/impl-4.log`（不提交 `.log`）。

## 设计约束

- C6 AuditLedgerAndBackfill：基线从实现时重扫；任务计数与未勾处置口径；`phase` 回填不改既有 `implementation-complete`、不回退 `NO-GO`/`MANUAL_VERIFY_REQUIRED` 的实现阶段回填；`validation` 回填只收原记录明确具备的结论、日期、相对规格目录且位于 `task-back/` 下存在的证据路径，缺项不推断；验收栏在无明确最终记录时写「验收结论未登记」+ 已查证据文件名。
- Data Models：审计台账行六列与 `SpecAuditRow` 字段一致；`validation` 规范 JSON 三字段 `final_verdict` / `final_closed_at` / `final_closeout`。
- Testing Strategy N-15：台账行数 = 现存规格数 − 1（排除本规格自身）；逐份 phase 与「全完成且有最终记录」条件一致；人工抽查有代表性的规格（NO-GO、legacy validation、`tasks-generated`+GO、`tasks-generated`+NO-GO、唯一未勾可执行任务）。
- Migration Strategy 第 3 步：本任务只生成审计台账，不回填规格数据；回填由任务 5 执行。

## 验证方式

- 依次运行 `pnpm check:docs`、`pnpm fmt:check`、`git status --porcelain`，原始输出追加到 `task-back/impl-4.log`，只回 RC、失败条数与关键行；确认 `.kiro/specs/**` 在本任务无数据改动（仅本规格 `task-back/` 新增回执与 brief）。
- 临时只读 Node 统计脚本（`/tmp` 下，不提交）复核任务计数、未勾项、容器数、phase 与 `validation` 读数，与台账逐行对照。
