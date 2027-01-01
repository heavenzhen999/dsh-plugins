---
STATUS: DONE
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.md
---

## 变更摘要

- 本规格 `spec.json`：`phase` 由 `tasks-generated` 改为 `implementation-complete`，更新 `updated_at`，按规范三字段新增 `validation`（其余键顺序与 `approvals` / `ui_design` 未动）。
- 总待办台账 `docs/todo/20261231-todo项状态汇总.md`：N-06、N-15 按收口证据改判关闭并指向本规格证据；N-05 明确仍另立规格、未关闭；34 条已知未复核缺口保留可见；新增 §4.7 规则 03 收口节，同步 §1/§3/§5/§6/§7/§8 口径，历史部分与快照文档未改。
- 落盘本回执与 `task-back/impl-6.3.log`（`.log` 被忽略、不提交）；未改 `tasks.md`、`validate-full.md`、源码、规则、模板、审计台账、其它规格或历史快照；未提交。
- 收口复核只在编辑完成后运行一次 `pnpm check:docs`（RC=0），未重跑 `pnpm check:all`（沿用 V1 唯一一份全量证据）。

## 证据明细

- **同一份全量证据确认**：V1 证据 `task-back/validate-full.md` 首行 `RC=0；失败清单：无`、末行 `exit=0`（未改动，本次未写入）；原始日志 `task-back/validate-full.log`（858 行，L858 `check:all 通过（15 项）`，L842–L856 15 项 `ok`）由 V1 落盘，V2 `task-back/feature-go.md`（`FEATURE_GO` 断言 `VERIFIED`）、`task-back/review-6.1.md`、`task-back/review-6.2.md` 与逐任务评审 `task-back/review-1.md`～`review-5.md` 均读同一份证据（全部 `VERDICT: APPROVED`），没有各跑一次；本任务未重跑 `pnpm check:all`。复跑方法见 `validate-full.md` L13。
- **`spec.json.validation`**：`final_verdict = "GO"`、`final_closed_at = "2027-01-01"`、`final_closeout = "task-back/validate-full.md"`；`final_closeout` 相对本规格目录且位于 `task-back/` 下，文件存在可读，复跑入口为 `pnpm check:all`（证据记于 `validate-full.md` L13）。`spec.json` 读回为合法 JSON（2 空格缩进、末尾换行），`approvals`、`ui_design` 等未改。
- **总待办台账改判**（`docs/todo/20261231-todo项状态汇总.md`）：
  - N-06、N-15 已由“未完成/待处理”改判为已完成并引用收口证据：§4.7 指向 `.kiro/specs/20270101-rule-review-spec-evidence/task-back/validate-full.md`、`task-back/feature-go.md`、`task-back/review-6.1.md` / `review-6.2.md` 与 `spec.json.validation`；§3.1 仅保留 N-05（1 组，组数由 10 改为 8），§1/§5/§6/§7 相关残留描述同步。
  - 未复核缺口保留：台账 §1、§3.1、§4.7 与 §8 均明确 34 条已知未复核人工判定条款缺口仍在 `docs/规范维护.md` 清单与 `pnpm check:gov` 输出中（人工判定 38 条：已复核 4、已知未复核 34），未改写为已复核。
  - N-05 仍明确为另立规格、未关闭（§1、§3.1 行、§7 注与第 1 项、§4.7），本规格未吸收 N-05。
  - 开头状态行、§1 结论速览（残留组数/当前残留）、§4.7 收口节、§6 表（`20261026` 与 `20261205` 行）、§7 顺序与 §8 验证/变更边界同形更新；历史事实与历史快照文档（如 `docs/todo/20261205-现状四问盘点.md`）未动。
- **`pnpm check:docs` 复核读数**：命令 `pnpm check:docs`（worktree 根运行，输出落盘 `task-back/impl-6.3.log`）→ `RC=0`，唯一关键行 `check:docs通过（扫描 12 项）`；仅此一次重跑。
- **写面与边界**：仅改 `.kiro/specs/20270101-rule-review-spec-evidence/spec.json`、`docs/todo/20261231-todo项状态汇总.md`，新增本回执（`task-back/impl-6.3.md`）与忽略日志（`task-back/impl-6.3.log`）；未改 `tasks.md`、`validate-full.md`、审计台账、其它规格、源码、规则、模板或历史快照；未提交。
