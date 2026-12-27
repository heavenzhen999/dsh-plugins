---
STATUS: READY_FOR_REVIEW
TASK: 1.5
RC: 0
EVIDENCE: logs/task-1-5-inject-s3.log, logs/task-1-5-inject-s4.log, logs/task-1-5-restore-s3.log, logs/task-1-5-restore-s4.log, logs/task-1-5-standards.log, logs/task-1-5.log
---

## 变更摘要

- `docs/standards/1-common-规则集承载.md` 的 RS-5「负例复验」由 `未复核——` 注入配方改为单行 `已复核——2026-11-29：` 实证，含 S3、S4 两段消息；其余条款零改动。
- 注入 A：临时把 RS-5 判定方式首句改为 `机械算吧。`（其余文字不动）→ `pnpm check:standards` 报 `R-1-CM-RS-5`、RC=1 → `git checkout --` 恢复 → 复跑 RC=0 零命中。
- 注入 B：RS-5 块内临时加 `**立据核查**：` 行（首句保持 `机械判定。`）→ 报 `R-1-CM-RS-5`、RC=1 → 恢复 → 复跑 RC=0 零命中。
- `scripts/check-standards.mjs` 未改动，与开工前逐字节相同（md5 一致、`git diff` 为空）；S3 旧口径豁免逻辑未触碰。

## 证据明细

- 注入 A（S3）：RC=1；消息段 `判定方式首句「机械算吧。」不是「机械判定。」或「人工判定。」（R-1-CM-RS-5）`；日志 `logs/task-1-5-inject-s3.log`；`grep -F` 命中 1。
- 注入 B（S4）：RC=1；消息段 `已标机械判据的条款出现「立据核查」（R-1-CM-RS-5）`；日志 `logs/task-1-5-inject-s4.log`；`grep -F` 命中 1。
- 恢复复跑：A 后 RC=0 零命中（`logs/task-1-5-restore-s3.log`，两段消息 `grep -F` 各 0）；B 后 RC=0 零命中（`logs/task-1-5-restore-s4.log`，各 0）。
- 回填后：`pnpm check:standards` RC=0（`logs/task-1-5-standards.log`）；RS-5 块内 `**立据核查**` 行 0、首句仍 `机械判定。`、负例复验为单行已复核形态。
- 全量：`pnpm check:all` RC=0，9 项通过（`logs/task-1-5.log`）。
- 工作区：仅 `docs/standards/1-common-规则集承载.md`（回填）与 `task-back/impl-1.5.md`；`.kiro/steering/roadmap.md` 为开工前已存在的改动，本任务未触碰。
