---
STATUS: READY_FOR_REVIEW
TASK: 9.3
RC: 0
EVIDENCE: task-back/evidence-recheck.md
---

## 变更摘要

- 新增 `task-back/evidence-recheck.md`：核对 `validate-full.md`、`complete-assertion.md` 首末行与结论一致；确认 9.1、9.2 与任务 8 评审没有重复跑全量套件；`tasks.md` 末尾证据路径与实际文件一致。
- 把证据路径写回 `tasks.md` 末尾，并勾选 9.1、9.2、9.3。
- 待提交清单：本 spec 的 6 个规格产物 + `task-back/**/*.md`（不含 `.log` 与 `logs/`）。
- 边界：本轮只改本 spec 的 spec 产物与 `task-back/` 证据；规则提交 `8c2b98f3` 已独立完成；本次 spec 面提交由父控制器执行 `git commit --no-verify` 并写明绕过原因（外部 `ui-design.md` 缺件）。

## 证据明细

- 复核记录：`task-back/evidence-recheck.md`。
- 证据路径：`task-back/validate-full.md`（RC=1，结论 `MANUAL_VERIFY_REQUIRED`，31/31 满足，无未满足需求 ID）、`task-back/complete-assertion.md`（结论 `MANUAL_VERIFY_REQUIRED`）。
- 工作区规则提交：`8c2b98f3`（只含 `docs/standards/2-client-配置页形态.md`）。
