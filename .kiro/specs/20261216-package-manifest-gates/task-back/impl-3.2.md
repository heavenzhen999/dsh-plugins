---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- `docs/standards/README.md` §1 的 `R-1-CM-RT-` 行：区间末位更新为 `R-1-CM-RT-16`，范围描述追加「package.json 发布结构、文件与资产扫描」。
- `docs/门禁规范.md` §1 的 `R-1-CM-RT-` 行：状态说明补充「`R-1-CM-RT-16` 已落在 `package-json` / `root` 段」；承载载体、判定命令与其他族未改，未新增行。
- 未改 `docs/standards/1-common-工程基线.md`、`scripts/**`、`packages/**`、tasks.md，未创建提交；仅目标两文件有 diff。
- `node scripts/check-standards.mjs` 由 RED（RC=1，区间末位 RT-15 不一致）转为 GREEN（RC=0）。

## 证据明细

- RED 阶段（改写前，输出落 `task-back/impl-3.2.log`）：`node scripts/check-standards.mjs` RC=1，报 `docs/standards/README.md: -: 1-common-工程基线.md 的区间末位 R-1-CM-RT-15 与实际末条 R-1-CM-RT-16 不一致`（1 处）。
- GREEN 阶段（改写后，输出落 `task-back/impl-3.2.log`）：`node scripts/check-standards.mjs` RC=0，输出 `check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`。
- 登记 grep：`grep -n 'RT-16\|R-1-CM-RT-16' docs/standards/README.md docs/门禁规范.md` 命中两处——`docs/standards/README.md:23`（区间 `R-1-CM-RT-1` – `R-1-CM-RT-16` 与发布结构/文件与资产扫描描述）、`docs/门禁规范.md:15`（状态说明含 `R-1-CM-RT-16` 已落在 `package-json` / `root` 段）；两行全文见日志。
- 范围复核：`git diff --stat` 仅 `docs/standards/README.md` 与 `docs/门禁规范.md` 各 1 行改动；`git diff --check` RC=0。
- 原始输出：`task-back/impl-3.2.log`（不提交）。
