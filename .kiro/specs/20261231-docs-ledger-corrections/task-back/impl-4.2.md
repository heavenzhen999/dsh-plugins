---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要
- `docs/limits/cost-panel.md:132` 一处就地改写：宽度口径由「已加 `max-width:100%` 自家护栏」改为契约 C8 口径「额度条卡按 `width: 100%` 跟随槽位、无 `max-width` 护栏」。
- 折叠态说明、`a-05` 不提供折叠入口的裁决引用（`2026-12-06 裁，A-05`）、`docs/todo/20261117-cost-panel-strip-collapsed.md` 与 `20261117-cost-panel-strip-width.md` 指针均保留原样。
- 同节其它条目（含 1.2 已改的落位句、「不修的理由」句）未改动；未改 tasks.md、spec 文档、其它文件；未提交。

## 证据明细
RED（改前，`HEAD:` 版本）：`mw=1 w=0`；节内条目（105-186 行 `^- \*\*`）=22；`不修的理由` 计数=17。
GREEN（改后工作区）：`mw=0 w=1`；节内条目=22；`不修的理由` 计数=17。
命中行：`132: ...宽度口径（设计 250 vs 槽位实宽 248，额度条卡按 \`width: 100%\` 跟随槽位、无 \`max-width\` 护栏）见 docs/todo/20261117-cost-panel-strip-width.md。`
`git diff -- docs/limits/cost-panel.md` 仅 1 行 -/+（行 132）；`git diff --check` RC=0。
依据核实：`packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:7` 为 `width: 100%;`，该文件无 `max-width`。
