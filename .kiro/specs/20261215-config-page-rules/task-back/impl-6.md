---
STATUS: READY_FOR_REVIEW
TASK: 6
RC: 0
EVIDENCE: task-back/impl-6.md
---

## 变更摘要

- 仅改 `docs/standards/README.md` §1：`R-2-CL-CFG-` 行「回答什么」改为「字段形态（含滑块）与写入、操作行（状态由描述行承载）」；`R-2-CL-DESIGN-` 行补「字段几何（含滑块）」。
- 两条索引行的区间字符串保持 `R-2-CL-CFG-1` – `R-2-CL-CFG-24` 与 `R-2-CL-DESIGN-1` – `R-2-CL-DESIGN-12` 不变。
- 表下 `> 已作废的条款：无。` 替换为登记 `R-2-CL-CFG-21`：原因「连接状态改由操作行描述行承载、不再渲染状态徽章，本条无判定对象」、替代 `R-2-CL-CFG-19`、`R-2-CL-CFG-20`，与任务 4 在 `docs/standards/2-client-配置页形态.md` 内的作废标注一致。
- 未改其他两个标准文档、scripts/**、packages/**、任务文档；未创建提交。

## 证据明细

### 1. 门禁与检查

| 命令 | RC | 结果 | 日志 |
| --- | --- | --- | --- |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）` | `task-back/logs/impl-6-standards.log` |
| `node scripts/check-repo.mjs spec` | 1 | 唯一命中为无关既有红点 `.kiro/specs/20261215-config-page-form-revision/ui-design.md`（`ui_design.required 为 true 时该契约必须存在`）；本 spec 零命中 | `task-back/logs/impl-6-repo-spec.log` |
| `git diff -- docs/standards/README.md` | 0 | 仅 §1 三条摘要/登记行改动，区间未变 | `task-back/logs/impl-6-diff.log` |

### 2. 人工核对

- `docs/standards/README.md` §1 表仍为 19 个族行，CFG 与 DESIGN 区间与 HEAD 逐字相同。
- `已作废的条款` 行含 `R-2-CL-CFG-21`、原因与替代条款 `R-2-CL-CFG-19`、`R-2-CL-CFG-20`。
- `docs/standards/2-client-配置页形态.md` 中任务 4 的 `**状态：已作废**` 标注仍在同一工作区状态中，索引登记与条目标注同批成立。
- 未使用 `subagent` 的模型参数（本任务为子代理执行）。
