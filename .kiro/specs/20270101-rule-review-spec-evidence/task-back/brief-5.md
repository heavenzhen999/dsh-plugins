# Task Brief · 任务 5（N-15：按台账回填规格状态与证据摘要并复核）

## 验收标准

1. 按审计台账 `docs/todo/20270101-规格证据口径与回填台账.md` 回填 `.kiro/specs/` 内除本规格 `20270101-rule-review-spec-evidence` 自身外 70 份规格的 `spec.json`。
2. `phase`：只对可执行任务全部完成且台账有明确最终验证/收尾记录的 12 份 `tasks-generated` 规格改为 `implementation-complete`；`NO-GO` / `MANUAL_VERIFY_REQUIRED` 不阻止回填，也不改回既有 `implementation-complete`；容器标题未勾不算未完成。
3. `validation`：只对台账确认同时具备「最终结论、真实日期、存在且位于 `task-back/` 下的最终证据路径」的 24 份规格写入/归一 `final_verdict`（只取原 verdict）、`final_closed_at`（YYYY-MM-DD）、`final_closeout`（相对规格目录、`task-back/` 下且存在的路径）；保留额外键与既有 verdict；旧键 `20261111-figma-tools-context-slim` 与 17 份无 validation 缺三要素者保持原样，不推断补造；无法确认者在台账写明「验收结论未登记」及原因。
4. `tasks.md`：唯一未勾可执行任务 `20261211-config-page-basics-rules` 顶层任务 8 保持未勾（待验收）；预计不修改任何 `.kiro/specs/*/tasks.md`，绝不重写正文，不凭空补勾。
5. 修改面仅限：审计范围内规格 `spec.json`（及确有必要且有证据的 `tasks.md` 勾选）、审计台账 `docs/todo/20270101-规格证据口径与回填台账.md`、本规格 `task-back/` 回执与 brief。不改本规格自身 `spec.json`/`tasks.md`，不改 `docs/todo/20261231-todo项状态汇总.md`、历史快照、requirements/design/task-back 既有报告、`packages/**`、其他 docs/scripts。
6. 修改后重跑只读统计：70 份全量覆盖、phase 回填 12 份（58/12→70/0）、可执行任务 1286/1287 与未勾仅 1 项、validation 规范三字段 52 + 旧键 1 / 无 17、所有修改后 `spec.json` 可解析、所有 `final_closeout` 路径存在、既有 verdict 未改写、`.kiro/specs/**` 改动仅限审计范围 `spec.json`（和必要勾选）。
7. 将执行结果（回填 phase 清单/数量、validation 补记清单/数量、未登记清单与原因、仍待验收项、重算读数与台账一致说明）写回台账（更新 phase 前→后、验收结论/本轮动作与汇总段），并写入 `task-back/impl-5.md`。
8. 保留原 `spec.json` 格式风格（2 空格缩进、末尾换行、键顺序与额外键）；逐份核对最终路径存在。
9. 验证命令：`pnpm check:docs`、`pnpm fmt:check`，原始输出落 `task-back/impl-5.log`（不提交 `.log`）；`git status --porcelain` 与 `git diff --name-only -- .kiro/specs` 自查改动面；不跑全量 `pnpm check:all`。

## 完成定义

- 12 份 `spec.json` 的 `phase` 已回填为 `implementation-complete`；24 份 `spec.json` 已补记 `validation` 三字段；其余 34 份审计范围 `spec.json` 保持原样。
- 台账逐行 phase 前→后、本轮动作、验收结论、汇总段更新为实际执行后读数，且与独立只读重算逐行一致。
- 回执 `task-back/impl-5.md` 按固定四行头 + `## 变更摘要` + `## 证据明细` 落盘；摘要写入 `task-back/impl-5.md`，原始输出写 `task-back/impl-5.log`。

## 设计约束

- C6 AuditLedgerAndBackfill：phase 回填不覆盖既有 `implementation-complete`、不因 `NO-GO` 回退；validation 仅取原记录明确三要素，缺项不推断；审计用只读脚本不提交；不得改写既有 verdict 或 requirements/design/task-back 既有报告。
- Data Models：`validation` 规范 JSON 形状为 `final_verdict` / `final_closed_at` / `final_closeout`，保留额外键。
- Migration Strategy 第 3 步：以 C6 台账逐份回填现存规格 `spec.json` 与 `tasks.md`；N-06/N-15 汇总台账改判留任务 6.3。
- 需求 5.3–5.5、6.2：证据不充分的未勾项保持未勾并登记原因；未登记项在台账说明。

## 验证方式

- 临时只读 Node 脚本（`/tmp` 下，不提交）解析台账、重算全部 70 份规格的 phase、可执行任务、validation、closeout 路径存在性、verdict 不变性，与台账逐行比对。
- 运行 `pnpm check:docs`、`pnpm fmt:check`，原始输出落 `task-back/impl-5.log`，只回 RC、失败条数与关键行；`git status --porcelain` 与 `git diff --name-only -- .kiro/specs` 核对改动面。
