---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/negative-matrix.md
---

## 变更摘要
- 本任务为集成验证：不改任何实现、文档、README、`package.json` 或 `tasks.md`，不新增测试文件，不提交；所有临时注入均已当场还原。
- 仅新增证据文件 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`（含 `# README 规则负例注入矩阵` 与 `## 3.1 双语成对与一致性` 全量实测记录，供 3.5 逐字回填）与 `.kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.1.md`；完整注入过程日志为 `task-back/impl-3.1-inject.log`（`*.log` 被 `.gitignore` 忽略，不纳入提交）。
- 覆盖情形：缺默认中文 README；顶部切换行缺失/指向错误/方向写反/位置错误；标题层级序列多/少/层级不同/顺序不同；围栏代码块语言标记/内容/顺序不同及围栏内 `#` 行不当作标题；英文版本 blockquote 缺失/格式错误/与中文不一致；中文版本改错或缺失时 `docs` 与 `deps` 的 `R-2-CM-DEP-2` 分工；根 README 成对时的结构一致性/标题层级/代码块/切换行。共 27 项注入（含 P0 夹具基线）。
- 全部情形按预期命中 `R-1-CM-DOC-10` 或既有 `R-1-CM-DOC-8` / `R-2-CM-DEP-2`，并指向实际违规文件；未发现消息缺失、错误归属、应报未报或误报的实现偏差。

## 证据明细
- 注入矩阵：`.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`（27 项，每项含注入配方、复现命令、退出码、逐字实测输出与还原后结果）；完整日志：`task-back/impl-3.1-inject.log`。
  - 包夹具成对基线 P0：`node scripts/check-repo.mjs docs` RC=0，`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
  - 缺默认中文 P1：`docs` RC=1，命中 `packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: README.en.md 存在但缺少默认中文 README.md`；附加 `R-1-CM-DOC-8` 死链 2 条（既有 `docs/limits/cost-panel.md:5` 与英文切换行指向被移走的 `README.md`），如实记录。
  - 顶部切换行 P2a–P2e：缺失（英文/中文）、指向错误、方向写反、移至首个二级标题之后均命中 `R-1-CM-DOC-10` 并指向对应文件（写反时两个文件各 1 条），给出期望精确文本；`docs` RC=1。
  - 标题层级 P3a–P3d：英文多、少、层级不同、深度顺序对调均命中 `packages/dsh-cost-panel/README.en.md:<行>: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致`；`docs` RC=1。
  - 围栏代码块 P4a–P4d：语言标记 `sh`→`bash`、内容改动、代码块顺序互换均命中 `packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致`；P4d 在围栏内加 `# fake heading` 仅报代码块不一致、未报标题层级不一致，证明围栏内 `#` 行不当作标题。
  - 版本 P5a–P5c：英文 blockquote 缺失（无行号，期望格式 `> Current version: **vX**`）、格式错误（行 3）、与中文不一致（`英文 v9.9.9，中文 v0.16.0`，行 3）均命中 `packages/dsh-cost-panel/README.en.md` 的 `R-1-CM-DOC-10`；`docs` RC=1。
  - 版本分工 P5d：中文改 `v9.9.9` 且英文与中文一致 → `node scripts/check-repo.mjs docs` RC=0 零条目（不重复报）；`node scripts/check-repo.mjs deps` RC=1，仅 `packages/dsh-cost-panel/README.md: R-2-CM-DEP-2: README 的版本 blockquote 与 0.16.0 不一致`。P5e：中文版本 blockquote 缺失、英文正确 → `docs` RC=0 零条目；`deps` RC=1，仅 `packages/dsh-cost-panel/README.md: R-2-CM-DEP-2: README 缺少版本 blockquote（判定无法执行：首段写 > 当前版本：**v0.16.0**）`。
  - 根 README 成对 R0、R1–R4、R5a–R5b：仅临时创建/改写根 `README.en.md`（不改根 `README.md`）。R0 未出现 `R-1-CM-DOC-5`，亦无标题/代码块不一致；因既有根 README 尚未迁移而命中 `README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）`，且既有 `sh` 首行历史文案 `# 仓库根：装进隔离环境`（块行 54）与 `# 仓库根（递归全量）`（块行 97）按 `R-1-CM-DOC-8` 对中英两份命中，属 design.md Implementation Notes 已登记的既有风险，按要求不修改根 README。R1/R2/R3 的英文切换行缺失/指向错误/写反命中 `README.en.md` 的 `R-1-CM-DOC-10`（R2 另有既有死链 `README.en.md:3: R-1-CM-DOC-8: 死链：README.zh.md`）；R4 标题层级命中 `README.en.md:7`；R5a/R5b 代码块语言/内容命中 `README.en.md:30`；均如实记录全部附加命中。
- 还原后结果：每项注入后立即还原原 `README.md`、删除临时 `README.en.md`，再运行 `node scripts/check-repo.mjs docs`，27/27 项均 RC=0、`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；全量结束后的还原验证同一结果（日志 `task-back/impl-3.1-docs-restored.log`）。
- 最终工作区核对：无临时 `README.en.md` 残留（`find` 仅无匹配）；`git diff --stat HEAD` 无已跟踪文件改动；`git status --porcelain` 仅新增证据文件 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 与 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.1.md`。
- `node scripts/check-repo.mjs docs`（最终还原状态）：RC=0，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `task-back/impl-3.1-docs-restored.log`。
- `pnpm lint`：RC=0；日志 `task-back/impl-3.1-lint.log`。
- `pnpm fmt:check`：RC=0（`All matched files use the correct format.`）；日志 `task-back/impl-3.1-fmt.log`。
