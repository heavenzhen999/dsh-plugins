---
VERDICT: APPROVED
TASK: 6
RC: 0
EVIDENCE: task-back/review-6.md
---

## 评审结论

**通过理由（无阻塞意见）**

1. **跨包短名 fixture 以目标分支为唯一命中**：按 TS 规则与样式规则的实际调用形态分别驱动 `scanCommentReferenceFormat` / `scanCommentReferenceContent` 与 `findCommentReferenceFormatFacts` / `findCommentReferenceContentFacts`，两条 fixture 各只产出一条 `package-path` 事实（`dsh-cost-panel/src/shared/config.ts`），存在性（`missing-path`）、`relative-path`、`bare-file`、`up-ref`、`machine-path` 均为 0。进一步在仓外隔离沙箱（临时目录复制 `docs/standards/**` 与本包 fixture，`git init` 后作为 `cwd`）实跑载体：`oxlint` 对该 TS fixture 只报出一条 `R-DOCS-COMMENT-REFERENCES`，消息为「注释里的仓内路径须基于仓根写全路径：dsh-cost-panel/src/shared/config.ts → packages/dsh-cost-panel/src/shared/config.ts」；`node scripts/check/r-docs/index.mjs R-DOCS-COMMENT-REFERENCES-STYLE` 只报出一条同样指向 `packages/<包>/…` 的 `R-DOCS-COMMENT-REFERENCES-STYLE`。即需求 5.1、5.3 与任务 6.1 的「目标唯一命中」成立，不是靠无关违规让载体失败。
2. **一行多声明符 fixture 合法基座与唯一定点均成立**：同一沙箱内以 `packages/dsh-rule-case` 为唯一包跑 `node scripts/check/r-pkg/index.mjs R-PKG-ENTRY-INDEX-FILE`；对照组（`export const inject = []` 合法入口 + `apply` + `Config` + 合法根入口 `src/index.ts`）RC=0、零违规，证明 fixture 不靠缺失导出或缺根入口让载体失败；换成本任务新增 fixture（`export const inject = [], extra = 2`）后唯一违规为 `packages/dsh-rule-case/src/host/index.ts:1: Node 入口只允许导出 inject / apply / Config，发现「extra」`，无重复导出、无 inject 形态、无 Config 来源等附带报错。
3. **fixture 对判据有真实回归力**：把 `scripts/base/scans/module-shape.mjs` 的声明符循环临时改成只取首个声明符（即 A17 原缺陷形态）后，同一 fixture RC=0、零违规——负例门禁会判「载体未报违规」。故该 fixture 确实守住了「逐个声明符读取」，满足评审的测试质量项。
4. **条款与规则头逐字一致且不动判据**：`docs/standards/04-文档与注释.md` 只改 `R-DOCS-COMMENT-REFERENCES` 的「格式」细则一条，`范围`、`判定方式` 未动；`scripts/oxlint-plugin-dsh/r-docs-comment-references.mjs` 的 diff 仅头注释同一条款行（判据实现零改动）。`node scripts/check/r-gov/index.mjs` RC=0（152 条规则），其 `R-GOV-RULE-FILE` 对条款块只做空白归一后比对，等于逐字一致；条款细则项数与 `addViolation` 调用点计数仍对齐。
5. **A15/A17 回填准确、旧依据清零**：`docs/todo/20261206-S1范围重算.md` 的 A15①/A17 已不含 `check-repo.mjs`、`facadeValueExports()`、`valueExportNames()` 字样。引用可核：`scripts/base/core/comment-references.mjs` 的 `package-path` 分支（首段 `dsh-<包>`、`dsh-plugins` 除外、报错给出 `packages/<local>`）与 `scripts/base/scans/module-shape.mjs:51`（正是 `declarationList.declarations` 循环）均实测属实；引用的两份负例文件、两条规则文件、`docs/standards/02-包与发布.md` 与 `docs/standards/04-文档与注释.md` 全部存在；A15② 的「含 `...` 整条跳过」与代码一致。需求 5.2、5.4 成立。
6. **边界干净**：改动恰为设计 `Modified Files` 中 N-16 的 6 个文件，无越界；`docs/门禁规范.md`、`docs/规范维护.md` 的改动经 diff 检索不含 N-16/注释引用/多声明符内容，属任务 3～5。新负例仅在既有 `files` 字段内追加，无 `append`、无绝对路径、无外部依赖。

**非阻塞意见（不要求整改）**

- Suggestion：A15「判定」行仍带「不再记「仍在」」这一自反括注。结论已改为「已覆盖」，不构成旧口径并存；若想彻底清掉「仍在」字面量，可简化为「A15① 已覆盖（2026-12-31 核实）」。
- FYI：条款新增「短名 `dsh-<包>/...` 属非全路径」，而实现把仓名 `dsh-plugins` 排除在上报面外。这是防误报的词汇例外，条款是行为要求而非判据细则，A15 条目已写明该例外，不算条款与判据脱节。
- FYI：`docs/todo/20261231-todo项状态汇总.md` 的 N-16 行仍写「还没核实」。该文件的单写者由 `20261231-docs-ledger-corrections` 设计声明，N-16 行留给主控在本 spec 收口后统一回填，不属任务 6.2 越界。
- FYI：`impl-6.1.md` 证据把「`pnpm lint` RC=0」与「TS 短名负例命中」写在同一句。lint RC=0 经复核属实，但负例命中实际发生在 `check:rule-cases`，措辞可更精确。
- FYI：TS fixture 在 oxlint 全量配置下另会命中 `R-DOCS-MODULE-JSDOC`／`R-CODE-NAMING-CASE`／`R-DOCS-EXPORT-TSDOC`（既有同类负例同形）。负例门禁只要求目标规则 ID 出现在输出中，故不影响判定。

## 证据明细

- 载体实跑（仓外隔离沙箱，不写仓内夹具）：`oxlint` TS fixture → 1 条 `R-DOCS-COMMENT-REFERENCES`（package-path 消息）；`r-docs/index.mjs R-DOCS-COMMENT-REFERENCES-STYLE` → 1 条目标违规，RC=1；`r-pkg/index.mjs R-PKG-ENTRY-INDEX-FILE` 合法对照组 RC=0、新 fixture RC=1（唯一「extra」）。
- 变异验证：声明符循环改为只取首个 → 同 fixture RC=0（负例会失败），证明回归力。
- 纯函数驱动：两条短名 fixture 的格式事实均为单条 `package-path`，内容与其它分支事实为空数组。
- 仓内只读门禁（本次实跑）：`scripts/check/r-gov/index.mjs` RC=0（152 条规则）；`scripts/check/r-docs/index.mjs` RC=0（12 项）；`scripts/check/r-pkg/index.mjs` RC=0（25 项）；`oxlint --deny-warnings` RC=0；`oxfmt --check` RC=0（1112 files）。
- 未跑项：`pnpm check:rule-cases` 会向仓内写共享夹具，与并行任务 5 的评审/验证冲突，按派发约束未执行；该门禁的 `RC=0（111 个负例文件）` 取自 `impl-6.1.md`／`impl-6.2.md`，其结论由上述三条载体实跑与变异验证独立佐证。
- RED 阶段：N/A（负例与文档任务，无生产行为变更），以载体实跑替代。
