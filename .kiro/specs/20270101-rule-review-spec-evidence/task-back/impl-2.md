---
STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.md
---

## 变更摘要

- 扩展 `scripts/base/ast/standards.mjs`：`rule.negativeFields` 暴露全部 `**负例复验**` 字段行号与去外部空白的冒号后原文，既有 `negativeStatus` 等字段行为不变。
- 新增 `R-GOV-MANUAL-REVIEW` 条款（10-规则治理与提交.md）与规则 `scripts/check/r-gov/r-gov-manual-review.mjs`：恰四个 `addViolation` 调用点，覆盖人工字段缺失/重复/状态/格式/真实日期、机械条款带字段、未登记未复核、清单重复与过期条目；清单缺失按 `addUnableToJudge` 报判定无法执行。
- `scripts/check/r-gov/index.mjs` 接入 CHECKS，并在成功摘要输出 `人工判定 38 条（已复核 4、已知未复核 34）`。
- 同步 `docs/规范维护.md` §1.4-4（负例复验必填、两态与格式、已复核含义）、§2.2/§2.3/§2.7 旧可选句，新增 `#### 已知未复核的人工判定条款` 表登记 34 条真实未复核条款；`docs/门禁规范.md` 登记现有 `pnpm check:gov` 覆盖不新增步骤。
- `07-客户端运行时与界面.md` 的 `R-CLIENT-DEPENDENCY-FAILOPEN` 补基于原判定步骤的 `未复核——` 说明；`08-配置页.md` 两条已复核记录归一为 `已复核——2027-01-01：`，其余原文保留；不改判定方式、判据、R-DESIGN-*、R-CONFIG-*。
- 新增 `scripts/rule-cases/r-gov-manual-review.cases.mjs`：12 个夹具，覆盖任务要求的八类违规，另加已复核空记录、清单重复登记两类；夹具在 `files` 内基于真实规范维护文档生成过期/重复行，可被运行器恢复。
- 新增 Task Brief `task-back/brief-2.md`；未修改 `packages/**`、`package.json`、门禁 STEPS、`tasks.md`、历史快照文档；未提交。
- 新增规则与负例文件已按 `oxfmt` 格式化，`docs/项目结构.md` / `.repo-lint.yaml` 经 `pnpm check:repo` 验证无需同步。

## 证据明细

- **RED（实现前）**：仅落盘负例文件时运行 `pnpm check:rule-cases` → `RC=1`，1 处失败：`scripts/rule-cases/r-gov-manual-review.cases.mjs:1: R-GOV-RULE-CASE-FILE: 负例文件找不到同名规则文件：R-GOV-MANUAL-REVIEW`（`impl-2.log` L1–L5）。
- **GREEN · `pnpm check:gov`**：`RC=0`，摘要 `check:gov通过（153 条规则、人工判定 38 条（已复核 4、已知未复核 34）、最近提交…）`（log L28–L30）。
- **GREEN · `pnpm check:rule-cases`**：`RC=0`，摘要 `check:gov通过（规则负例 112 个文件、…）`；12 个新增范例均由载体命中 `R-GOV-MANUAL-REVIEW`（规则负例框架逐例校验退出码非 0 且输出含规则编号）；框架同时校验规则文件恰 4 个 `addViolation` 调用点与条款 4 条细则一致、规则头与标准条款逐字同步（log L31–L33）。
- **GREEN · `pnpm check:repo`**：`RC=0`，`check:repo通过（扫描 6 项）`（log L34–L36）。
- **GREEN · `pnpm check:docs`**：`RC=0`，`check:docs通过（扫描 12 项）`（log L37–L39）。
- **GREEN · `pnpm fmt:check`**：`RC=0`，`All matched files use the correct format.`（`1113` 文件，log L40–L45）；首次检查曾报新规则与新负例两个文件格式问题（log L18–L27），格式化后复验通过。
- **共享模型复核**：`readStandardStructure()` 读取人工判定条款 38 条、已复核 4、未复核 34（07 为 1、08 为 26、09 为 7）；`R-CLIENT-DEPENDENCY-FAILOPEN` 在补齐字段前为零字段，补齐后全量通过；`08` 两条只改 `已复核（2027-01-01）。` → `已复核——2027-01-01：`。
- **清单核对**：`docs/规范维护.md` 清单表 34 行与真实未复核人工条款集合相等；规则无违规时摘要返回计数，缺失清单小节/首表时走 `addUnableToJudge` 报判定无法执行；未知或缺失判定类型未在本规则报出（留给 `R-GOV-JUDGEMENT-TYPE`）。
- **规则文件形态**：`scripts/check/r-gov/r-gov-manual-review.mjs` 恰 4 处直接位于 `run` 内的 `addViolation` 调用（另 1 处 `addUnableToJudge` 用于清单不可解析）；未用数组收集带 `message` 的报错项（仅对未复核条款集合做成员跟踪）。
- **完整日志**：`task-back/impl-2.log`（RED → GREEN → FINAL 共 45 行；.log 由 `.gitignore` 忽略，未入库）。
