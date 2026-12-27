---
STATUS: READY_FOR_REVIEW
TASK: 9.2
RC: 1
EVIDENCE: task-back/complete-assertion.md
---

## 变更摘要

- 新增 `task-back/complete-assertion.md`：按用例 `FEATURE_GO` 逐项核对全量套件、运行时冒烟、需求覆盖、跨任务集成与设计对齐，结论 `MANUAL_VERIFY_REQUIRED`。
- 新鲜证据：9.1 全量证据产生于 2026-12-16 10:35 +0800，之后无已跟踪代码/条款改动，HEAD 仍为 `8c2b98f3`；复用 9.1 证据，不重跑全量套件。
- 需求覆盖 31/31 满足（含需求 2.2 已满足、需求 7 的 7.1–7.5 满足）；未满足项 0；缺件仅为外部 `20261215-config-page-form-revision/ui-design.md` 未生成（导致 `check:repo` 红、全量 RC=1）。
- 边界：只新增/更新本 spec 的 `task-back/` 文件，未改已跟踪标准文档、`scripts/**`、`packages/**`，未创建提交。

## 证据明细

- 断言文件：`task-back/complete-assertion.md`（首行含 RC=1、失败清单、`结论=MANUAL_VERIFY_REQUIRED`；末行 `退出码：1`）。
- 一线证据：`task-back/validate-full.md`、`task-back/logs/impl-9.1-check-all.log`、两次规则提交 `5b6c5972` / `8c2b98f3`。
- 新鲜性：HEAD `8c2b98f3`，无新提交；9.1 证据之后无代码或条款改动。
