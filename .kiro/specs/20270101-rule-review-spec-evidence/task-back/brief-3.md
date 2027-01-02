# Task Brief · 任务 3（规则治理 N-15：规格实现进度与验收证据分离约定与后续收口模板）

## 验收标准

1. `docs/规范维护.md` §6.1 新增「实现进度与验收证据」小节，写明：`spec.json.phase` 与 `tasks.md` 勾选只表示实现进度；`implementation-complete` 只表示实现任务完成、不等于验收通过，可与 `NO-GO` / `MANUAL_VERIFY_REQUIRED` 并存；验收结论只来自明确的最终校验/收尾记录或据其写入的 `spec.json.validation`，无记录即「验收结论未登记」，不得从 `phase` 或勾选推断。
2. 同节写清 `validation` 规范字段：`final_verdict`（`GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED`）、`final_closed_at`（真实 `YYYY-MM-DD`）、`final_closeout`（相对规格目录、位于 `task-back/` 下且存在的证据文件）；旧记录缺三要素且无法确认时不推断补齐；旧记录额外键可保留、既有 verdict 不改写。
3. 同节写清可执行任务计数口径：叶子 `N.M` 与无子任务的顶层 `N.` 计入；带子任务的顶层 `N.` 只是容器，不计入完成度，也不要求为凑勾选而改写。
4. `AGENTS.md`「工作区约定」补一两句入口说明：进度与验收分离、`phase`/勾选不是验收证据、后续规格收口把结论/日期/证据路径写入 `spec.json.validation`；仓内路径，无本机绝对路径。
5. `.kiro/settings/templates/specs/tasks.md` 的 V3 完成条件与 `.kiro/settings/rules/tasks-generation.md` 的收尾/证据复用规则同步同一口径：已有最终结论、日期与证据路径写入 `spec.json.validation` 的 `final_verdict`、`final_closed_at`、`final_closeout`，不以 `phase` 或任务勾选替代，任务勾选只作进度；保持 V1/V2/V3 分离与「同一份证据只跑一次」。

## 完成定义

- 四处落点（规范维护 §6.1、`AGENTS.md`、`tasks.md` 模板、`tasks-generation.md`）全部落盘且口径一致。
- 只修改上述四处及任务回执/日志；不改任务 2 已改的 §1.4-4/§2.2 等内容，不改标准/规则文件、`packages/**`、`tasks.md`、`spec.json`、任何 `.kiro/specs/**` 数据与历史快照。

## 设计约束

- C5 SpecEvidenceConvention：`phase` 是进度语义而非无意义；`validation` 不写成会令旧规格大面积失败的门禁强制字段；`AGENTS.md` 补充保持简短，不复制整段规范。
- Data Models validation 规范形状：`final_verdict` / `final_closed_at` / `final_closeout`；`final_closeout` 相对规格目录指向 `task-back/` 下存在的文件。
- Testing Strategy N-15：四处口径一致，链接/标题/路径存在。
- Migration Strategy 第 3 步：本步只做 N-15 的约定与后续收口模板（C5），不做逐份审计与回填。

## 验证方式

- 依次运行 `pnpm check:docs`、`pnpm fmt:check`、`pnpm check:repo`，原始输出追加到 `task-back/impl-3.log`，只回 RC、失败条数与关键行。
