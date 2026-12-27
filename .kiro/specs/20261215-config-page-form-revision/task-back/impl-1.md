---
STATUS: DONE
TASK: 1
RC: 0
EVIDENCE: task-back/baseline.log
---

## 变更摘要

- 确认 `spec.json` 中 requirements / ui_design / design / tasks 均已批准且 `ready_for_implementation: true`；屏清单为 SC-1 / SC-2 / SC-3。
- 执行 `pnpm install --frozen-lockfile`（RC=0），再跑基线 `pnpm check:all`（9/9 通过，RC=0，日志 `task-back/baseline.log`）。
- 跑 `node scripts/check-repo.mjs spec`（RC=0，日志 `task-back/impl-1-repo-spec.log`）。
- 记录实现起点提交 `task-back/baseline.sha`：`d1a98a81f7061491ad44e24a13e9a21cf9636bac`（本地材料，不入库）。

## 证据明细

- 安装日志：`task-back/impl-1-install.log`（RC=0）
- 全量基线：`task-back/baseline.log`（RC=0，失败清单为空，9 项全 ok）
- 规格门：`task-back/impl-1-repo-spec.log`（RC=0）
