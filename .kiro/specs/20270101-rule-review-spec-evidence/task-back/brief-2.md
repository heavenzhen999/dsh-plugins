# Task Brief · 任务 2（规则治理 N-06：人工判定复核字段与已知未复核清单）

## 验收标准

1. `scripts/base/ast/standards.mjs` 为每条条款暴露全部 `**负例复验**` 字段：`negativeFields: { line, value }[]`，按出现顺序、行号 1-based、value 为冒号后原文去外部空白；`negativeStatus` 等既有字段行为不变，规则只消费共享模型。
2. 新增机械条款 `R-GOV-MANUAL-REVIEW`（标准 10 文件）与同名规则 `scripts/check/r-gov/r-gov-manual-review.mjs`：一句综述加四条扁平细则，规则头与标准条款逐字同步，规则文件恰有四个直接位于 `run` 内的 `addViolation` 调用点。
3. 规则判定：人工条款负例复验字段缺失、重复、状态词非两态、已复核格式或真实日历日期非法、未复核说明为空、登记重复；机械条款带负例复验字段；未复核人工条款未登记/重复登记；已知未复核清单条目过期（已复核、不存在、非人工或非未复核）；未知/缺失判定类型不重复报（留给 R-GOV-JUDGEMENT-TYPE）。
4. 已知未复核清单读取 `docs/规范维护.md` 中 `#### 已知未复核的人工判定条款` 小节第一张表格（表头首列为条款编号），缺失时按判定无法执行报出。
5. 规则接入 `scripts/check/r-gov/index.mjs` 的 CHECKS；`pnpm check:gov` 成功摘要输出实际分类计数（基线 38 条：4 已复核、34 已知未复核）。
6. 文档同步：标准 10 新增条款；`docs/规范维护.md` §1.4-4 改负例复验必填、两态与格式、新增已知未复核清单表登记 34 条、§2.2（及同文件现行可选旧句）移除旧口径并写明已复核只表示录下复核记录、不等同当前 HEAD 全绿；`docs/门禁规范.md` 登记 `pnpm check:gov` 覆盖而不新增门禁步骤；07 的 `R-CLIENT-DEPENDENCY-FAILOPEN` 补 `未复核——` 说明；08 两条既有已复核记录归一为 `已复核——2027-01-01：`，其余原文保留；不改判定方式/判据、R-DESIGN-*、R-CONFIG-* 判据、tasks.md 与历史快照。
7. 新增 `scripts/rule-cases/r-gov-manual-review.cases.mjs`，八类违规（人工条款缺字段、状态词非法、非法已复核格式或日期、未复核说明为空、重复字段、机械条款带字段、未登记未复核、过期清单条目）各自命中 `R-GOV-MANUAL-REVIEW`，另覆盖已复核空记录、清单重复登记。

## 完成定义

- 共享模型暴露 `negativeFields`；新规则文件与标准条款、index 接入、文档同步、负例文件全部落盘。
- `pnpm check:gov`、`pnpm check:rule-cases`、`pnpm check:repo`、`pnpm check:docs`、`pnpm fmt:check` 均 RC=0；`check:gov` 摘要含 `人工判定 38 条（已复核 4、已知未复核 34）`。
- 先写负例取得 RED 输出并落盘，再实现转绿；不修改 `packages/**`、`package.json`、门禁 STEPS、tasks.md，不提交。

## 设计约束

- C1 StandardsFieldModel：只在条款块正文收集字段（沿用代码块/注释屏蔽），`negativeFields` 为空数组，不包含阈值/格式/文案。
- C2 ManualReviewCheck：只处理 `type === '人工'` 与 `type === '机械'`；重复字段不再做状态格式判定；机械条款只要字段数 >0 即报；清单缺失或表头不符按判定无法执行；返回 `manualRules` / `manualReviewed` / `manualKnownUnreviewed`。
- C3 RegistryAndGovernanceDocs：清单是唯一登记真源，正文只列条目不加数量；不新增门禁步骤。
- C4 NegativeCaseSuite：每个范例只用 `files` 或 `append`，仓库相对路径；夹具分解后恢复；支持从真实规范维护文档生成「真实登记 + 单条过期/重复」的清单夹具。

## 验证方式

- 先运行 `pnpm check:rule-cases > task-back/impl-2.log` 记录 RED（规则未实现前失败）。
- 实现后依次运行：`pnpm check:gov`、`pnpm check:rule-cases`、`pnpm check:repo`、`pnpm check:docs`、`pnpm fmt:check`，原始输出追加到 `task-back/impl-2.log`，只回关键行与 RC。
