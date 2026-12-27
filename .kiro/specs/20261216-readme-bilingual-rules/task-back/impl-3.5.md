---
STATUS: READY_FOR_REVIEW
TASK: 3.5
RC: 0
EVIDENCE: task-back/scope-check.md
---

## 变更摘要

- 就地回填 `R-1-CM-DOC-5`、`R-1-CM-DOC-10`、`R-1-CM-DOC-2`、`R-1-CM-DOC-8` 与 `R-1-CM-RT-10`、`R-1-CM-RT-11` 的 `**负例复验**` 行为 `已复核——2026-12-17：<消息段>`，消息逐字取自 `task-back/negative-matrix.md` 3.1–3.4 实测输出，保留既有 `上轮回执` 历史段且每条仅一行。
- 未改条款语义、索引、门禁登记、实现或其他文档；未重跑负例注入，未提交。
- 核对自 `df09e04d` 起的规则面改动仅 5 个规则/门禁文件，无 README、`packages/**`、`docs/limits/**`、`docs/plans/**` 或维护者内部文档改动。
- 新增 `task-back/scope-check.md`（规则面清单与 5.4 下游迁移触发项）与本文件。

## 证据明细

- 回填位置：`docs/standards/1-common-注释与文档.md` 第 28、63、97、133 行；`docs/standards/1-common-工程基线.md` 第 108、118 行。
- 六条负例行核验脚本：每条恰有一条 `**负例复验**` 行、无第二个同名前缀行，首状态均为 `已复核——2026-12-17：`，全部消息段在 `task-back/negative-matrix.md` 中逐字存在，校验通过、RC=0。
- `node scripts/check-standards.mjs` → RC=0，零条目。
- `node scripts/check-repo.mjs docs coordinates root package-json packages shared` → RC=0，零条目。
- `pnpm lint` → RC=0；`pnpm fmt:check` → RC=0。
- `git status --porcelain` 仅两个规则文档修改与 `task-back/scope-check.md`、`task-back/impl-3.5.md` 新增（`.log` 被忽略）；`tasks.md` 未改，无注入残留。
- 范围核对证据：`task-back/scope-check.md`。
