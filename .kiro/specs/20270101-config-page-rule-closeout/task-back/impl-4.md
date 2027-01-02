---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/n04-audit.md
---

## 变更摘要

- 新建 `task-back/n04-audit.md`：N-04 七项逐行结论（结论标签只取三类）+ 每行的文件行号 / 用例名 / 命令证据 + 本 spec 处置或移交；七项依次为 `R-CONFIG-SECTION-ORDER` 占位（仍有效但遗漏）、三段与独立状态段（已被取代）、启用字段（文案面遗漏，条款面待任务 5）、测试与保存取值来源（已被现行条款吸收）、文案拼接（实现已修，条款面移交规则 03）、图标命中区（实现已满足，条款面移交规则 03）、保存/启用/清除后重拉（已被取代）。
- 另立 N-11 现例核对表（无 `plugins.row.config`、注册器只有整包槽、字段行无 `idPrefix`、共享限制未登记）与规则 03 范围外挂账表（含 11 条仍占位的 `R-CONFIG-*`、其中本 spec 只关闭 `:397`）。
- 记入三处审计附带事实：`docs/standards.archive/` 指针当前树不可达；figma 与 open-design 的段名字面量不同（`params` vs `parameters`）；`R-CONFIG-ENABLE-GATES` 立据核查的旧读数（`工具未注册` 0 行）已被现行字典证伪（现 10 行）。
- 写明任务 5 受权最小同步：`docs/standards/08-配置页.md:449,477` 的 `testFailedBody` 旧键引用（仅改键名引用、不改 `R-CONFIG-STATUS-ACTION` 判定语义）。
- 未改标准、台账、旧档、共享限制与代码；未提交 git；未跑 `pnpm check:all`。

## 证据明细

- 文档门禁：`pnpm check:docs > /tmp/task-4-docs.log 2>&1; echo RC=$?; tail -n 20 /tmp/task-4-docs.log` → `RC=0`（`check:docs通过（扫描 12 项）`）。注意其范围不含 `.kiro/**`（`scripts/check/r-docs/r-docs-link-reference.mjs:7` 与 `r-docs-link-target.mjs:7` 均写 `!/.kiro/**`），故该读数只证明仓库文档门禁未被本任务破坏；`task-back/*.md` 自身按模板自检（首段四行 YAML + 两节、行号指针抽查复核）。
- 只读检索逐条读数见 `task-back/n04-audit.md` 第 6 节；其中 `standards.archive` 0 命中、`plugins.row.config` 0 命中、`拆分细则待逐条整理` 11 条、`工具未注册` 10 行、`清除` 27 行。
- 用例指针（片段级核对，未重跑包测试）：`packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:342-354`（`['params','verify']`、无 `status` 段）、`:436-486`（启用说明随草稿切换）、`:609,632`（描述行承载状态、无独立状态段）；`packages/dsh-open-design-mcp/tests/client/components/settings/connection-view.spec.ts:166,175,244-257`（两条失败模板 + 旧键已删）、`card-model.spec.ts:214`、`register.spec.tsx:320`（取数来源）。
- 测试读数沿用 `task-back/negative-checks.md:20,50`（注入前基线 `24 files / 303 tests`、`RC=0`；撤销后回归同读数），本任务不改代码故不重跑。
