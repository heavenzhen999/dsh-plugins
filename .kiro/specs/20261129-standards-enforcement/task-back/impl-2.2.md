---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: logs/task-2-2-inject.log, logs/task-2-2-restore.log, logs/task-2-2-inject-rs1-zero.log, logs/task-2-2-inject-rs4.log, logs/task-2-2-inject-rs4-invalid.log, logs/task-2-2-inject-rs4-zero.log, logs/task-2-2-final.log, logs/task-2-2.log
---

## 变更摘要

- `scripts/check-standards.mjs`：新增 S5 段（文件头改为「五组判据（S1–S5）」并补 S5 说明；新增 `readOwnership` 与本地规则插件两个入向；新增 `R-1-CM-RS-1` / `R-1-CM-RS-4` 两个承载条款常量）。S1–S4 的既有逻辑逐字未动，S3 的旧口径豁免（`人工核验` / `机械核验`）未触碰。
- 归属侧：`readOwnership()` 的每行前缀与已标机械的条款做 `clause.id.startsWith(row.prefix)` 前缀对齐；未命中报 `R-1-CM-RS-1`，报告行落该条款的**条款文件 + 标题行**（不是归属表行）。
- 规则侧：以 `import localPlugin from './oxlint-plugin-dsh/index.mjs'` 取规则库 `rules[*].meta.messages` 作权威来源；每条消息至少命中一个 `R-[12]-[A-Z]+-[A-Z0-9]+-\d+`，且每个编号必须在 `readClauses()` 的编号集合内；违规报 `R-1-CM-RS-4`，报告行落**规则源码行**（消息字面量所在行；定位不到时退到该规则名在导出表的行）。
- 零行防护：归属表解析 0 行 → 单条 `R-1-CM-RS-1`（落 `docs/门禁规范.md`，此时不再逐条重复报）；本地规则 0 条、或 0 条消息 → `R-1-CM-RS-4`（落规则源码文件）；三处都不 `return` 空集。
- `docs/standards/1-common-规则集承载.md`：仅 `R-1-CM-RS-1` 的「负例复验」一行改为 `已复核——2026-11-29：机械判据 R-1-CM-RS-5 在归属表找不到前缀命中行。`
- 未触碰：`docs/门禁规范.md`（只在注入期临时删行，已 `git checkout --` 恢复）、`docs/规范维护.md`、其它条款文件、`scripts/lib/clauses.mjs`、`scripts/oxlint-plugin-dsh/*`（只在注入期临时改消息，已恢复）、配置、`tasks.md`。

## 解析面口径（任务要求自己判定的两件事）

1. **规则消息的条款编号取法，与「无编号」的定性**
   - 取法：正则 `R-[12]-[A-Z]+-[A-Z0-9]+-\d+`，对每条消息原文取全部命中（一条消息可有多个编号，逐个核对）。条款集合真源是 `readClauses()` 的 `id` 集合，不另抄一份清单。
   - 判定面只到本地插件：`docs/门禁规范.md` §2 明确「内置与第三方规则的消息不带条款编号——按规则名到归属表 §1 与按组登记找条款」，所以只有本地 `dsh` 规则受「消息必须带编号」约束；内置/第三方规则不判，这不算豁免，而是它们的条款归属走登记表。
   - 本地 `dsh` 规则内**没有**「合法的无编号消息」这档：`1-common-规则集承载.md` 的本地表写明「10 条全部 `error`。每条消息末尾带条款编号」，条款 `R-1-CM-RS-1`/`R-1-CM-RS-4` 也要求新规则「把条款编号写进其消息 / 所属断言」。因此本地规则的消息缺编号 → 记 `R-1-CM-RS-4` 违规，不按「非条款规则」放行。
   - 为什么不静态正则扫源码：消息可以用字符串拼接或模板字面量生成，静态正则会漏判（漏判就是空真）。故以**运行时导入的插件对象**为权威面，行号反向定位回源码（`line.includes(<消息原文>)`），定位不到才退到导出表的 `'<规则名>':` 行——两条都是规则源码行。
2. **零行防护**
   - 归属表 0 行（含表头缺失，`findTable` 返回 `null`）：报 `R-1-CM-RS-1`，落 `docs/门禁规范.md`。此时跳过逐条款循环，避免「表没了」被放大成 N 条同因条目、掩盖问题在表头。
   - 本地规则 0 条、或（有规则但）0 条消息：报 `R-1-CM-RS-4`，落 `scripts/oxlint-plugin-dsh/index.mjs`。单条规则未声明消息也单独报一条（同样的编号，定位到该规则行）。

## 证据明细

- **单项（最终代码）**：`pnpm check:standards` RC=0，`check:standards通过（19 个族登记、143 条条款）`（`logs/task-2-2-final.log`）。
- **注入 A（RS-1 正例，任务要求的可观察完成）**：临时删掉 `docs/门禁规范.md` §1 的 `| R-1-CM-RS- |` 归属行 → RC=1，命中 1 条：
  `docs/standards/1-common-规则集承载.md:52: R-1-CM-RS-1: 机械判据 R-1-CM-RS-5 在归属表找不到前缀命中行`
  → 落 `logs/task-2-2-inject.log`（`:52` 正是 `R-1-CM-RS-5` 的标题行，`grep -n '^## R-1-CM-RS-5'` 同值）。
- **恢复复跑（RS-1 负例）**：`git checkout -- docs/门禁规范.md` → RC=0 零命中（`logs/task-2-2-restore.log`）。
- **注入 B（RS-1 零行防护）**：临时删掉归属表表头 `| 编号前缀 | 承载载体 | 判定命令 | 状态 |` → RC=1，命中 1 条：`docs/门禁规范.md: R-1-CM-RS-1: 归属表解析到 0 行：S5 无从判定机械判据的承载行`（`logs/task-2-2-inject-rs1-zero.log`）；恢复后随 A 一并归零。
- **注入 C（RS-4 无编号）**：临时把 `dsh/no-any` 消息里的 `（R-1-CM-TYPE-1）` 删掉 → RC=1，命中 1 条：`scripts/oxlint-plugin-dsh/index.mjs:137: R-1-CM-RS-4: 本地规则「dsh/no-any」的消息未带条款编号`（`logs/task-2-2-inject-rs4.log`；该次消息段落盘备 2.5 使用）。
- **注入 D（RS-4 编号不存在）**：把同一条消息的编号改成 `R-1-CM-TYPE-99` → RC=1，命中 1 条：`scripts/oxlint-plugin-dsh/index.mjs:137: R-1-CM-RS-4: 本地规则「dsh/no-any」的消息引用了条款集合里没有的编号 R-1-CM-TYPE-99`（`logs/task-2-2-inject-rs4-invalid.log`）。
- **注入 E（RS-4 零规则）**：临时把插件导出改成 `{ ...plugin, rules: {} }` → RC=1，命中 1 条：`scripts/oxlint-plugin-dsh/index.mjs: R-1-CM-RS-4: 本地规则库解析到 0 条规则：S5 无从核对规则消息的条款编号`（`logs/task-2-2-inject-rs4-zero.log`）。C/D/E 各自恢复后均 `git checkout --`，工作区无残留。
- **`startsWith` 与「族名相等」的等价验证**（单条机械条款下无法用表格注入区分，改判据级核对）：`node -e` 探针读 `readOwnership()` 与 `readClauses()` 实测 `机械条款 1 | 等值命中 0 | 前缀命中 1`——若按族名相等实现，今天这仓会假报 `R-1-CM-RS-1`；按 `startsWith` 命中 1 条，与代码 `clause.id.startsWith(row.prefix)`（check-standards.mjs:219）一致。
- **RS-1 负例复验回填**：`grep -c "已复核——2026-11-29：机械判据 R-1-CM-RS-5 在归属表找不到前缀命中行。"` = 1；同段文字在 `logs/task-2-2-inject.log` 里 `grep -F` 命中（单行、已复核形态）。
- **全量**：`pnpm check:all` RC=0，9 项全 ok（`ok lint / ok fmt:check / ok check:repo / ok check:standards / ok check:gate / ok check:git / ok typecheck / ok test / ok build`），落 `logs/task-2-2.log`。
- **工作区**：`git status --porcelain` 三项已跟踪改动 = `scripts/check-standards.mjs`、`docs/standards/1-common-规则集承载.md`（本任务应改）、`.kiro/steering/roadmap.md`（开工前已存在的改动，未触碰），另加本回执一份（未跟踪）；`git diff` 只含这两处 + roadmap。两个改动文件里待办占位标记 0 命中（正则自查）。
