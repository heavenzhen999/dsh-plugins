---
VERDICT: APPROVED
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 5
- 轮次：第 2 轮（第 1 轮 REJECTED，阻塞项 F1 已修并复核通过）
- MECHANICAL_RESULTS:
  - Tests/gates: `node scripts/check/r-gov/index.mjs R-GOV-RETIRED-ANNOTATION` RC=0；`R-GOV-RULE-FILE` RC=0（152 条规则面）；`node scripts/check/r-docs/index.mjs` RC=0（12 项）；oxlint 140 规则 0 warning/0 error；`oxfmt --check` RC=0
  - TBD/TODO grep: CLEAN（0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Boundary: WITHIN（仍为任务声明的 5 个文件；`scripts/base/**` 零改动，条款文本未改）
  - Boundary audit: CLEAN（修后 `index.mjs` diff 仍只含一行 import 与 `CHECKS` 成员）
  - RED phase: N/A（规则面任务，负例代替 RED）
- FINDINGS: 阻塞 0 条；非阻塞 1 条（S1，Suggestion）
- SUMMARY: 掩码已改为与 `standards.mjs` 同口径的 CommonMark 配对与跨段落引述掩码，第 1 轮两条误报消除且正例命中不变，可接受。

## 第 1 轮阻塞项复核

### F1（原 Important，已消除）行内代码与跨行引述的误报面

修复后实现（`scripts/check/r-gov/r-gov-retired-annotation.mjs`）：先 `maskHtmlComments`，再按空行分段调用 `maskInlineSpans`（`codeSpans` 按「长度 N 的反引号串只由下一个长度同为 N 的串收尾」配对，`maskRanges` 抹成等长空格并保留换行，`「…」` 在段内可跨行匹配），最后按行定位标题。

复现（临时 git 仓 + 仓库同版脚本，只读仓库；`node scripts/check/r-gov/index.mjs R-GOV-RETIRED-ANNOTATION`）：

| 输入（`docs/standards/99-a.md`） | 第 1 轮 | 复核 |
| --- | --- | --- |
| ``## 附注 ``**状态：已作废**`` `` | RC=1，1 条误报 | RC=0，0 条 |
| `「引述 **状态：已作废**` 换行 `## 附注` 换行 `」` | RC=1，1 条误报 | RC=0，0 条 |
| `## 附注 `**状态：已作废**`` （单反引号） | RC=0 | RC=0（未回归） |

结论：与 `standards.mjs` 的掩码口径一致，需求 4.4 与 `docs/规范维护.md` §2.6「引述…中的文字不参与作废识别」恢复成立，F1 关闭。

## 回归复核（第 2 轮全量输入）

| 输入 | 结果 |
| --- | --- |
| 负例 1 原文（标题行内标注） | RC=1，1 条，报告行 1，位置「行内」 |
| 负例 2 原文（标注行 + 标题） | RC=1，1 条，报告行 1，位置「紧邻上方」 |
| HTML 注释内标注紧邻上方 | RC=0 |
| 围栏代码块内 `## 附注 **状态：已作废**` | RC=0 |
| 标注与标题间空一行 | RC=0 |
| 条款块末尾标注 | RC=0（新检查），`readStandardStructure()` `retired=true`（语义未变） |
| 两个非条款标题各带行内标注 | RC=1，2 条（各 1 条，行号 1/3） |
| CRLF + 半角冒号变体 | RC=1，1 条（正确行号） |
| `docs/standards/**`（排除 README）全量 | RC=0，`## 降级点登记` 等非条款标题零误报 |

## 非阻塞意见

- S1（Suggestion，沿用第 1 轮）「紧邻上方」按「上一行任意位置出现完整形态」判定，比 `docs/规范维护.md` §2.6 的合法标注形态（另起一行、行首为该标注）宽松；设计原文是「该标题的紧邻上一行出现该形态」，当前实现不违规，若要收窄须同步改条款措辞，否则建议在条款里点明「任意位置」。
- 已解决：第 1 轮 S2（同一文件两次 `readText`）随本次修复消除，现为单次读取（第 103 行）。
- FYI：`hits` 数组先收集再循环 `addViolation`；`R-GOV-RULE-FILE` 的数组禁令机械面只认 `.push({ message })`，本文件通过，且与设计「只做一个 addViolation 调用点」的取舍一致，不建议改结构。
- FYI：条款标题行内的标注仍属静默无效（本规则按设计跳过条款标题）；需求 4 的范围是非条款标题，留给后续条款面裁决。

## 证据明细

### 需求覆盖（requirements 4.1–4.4、6.1–6.4）

| 项 | 实测 | 结论 |
| --- | --- | --- |
| 4.1 行内 | 报出文件与行号，消息含「行内」与标题；标注在标题行不进条款 body，前一条款不退休 | 通过 |
| 4.2 紧邻上方 | 报出文件与标注行，消息含「紧邻上方」与标题 | 通过 |
| 4.3 条款内 | 新检查 0 条；该条款 `retired=true`；规则未 import 标准解析、未调用退休 API，`scripts/base/**` 零改动 | 通过 |
| 4.4 无误报 | 仓库全量 RC=0；单/双反引号代码、跨行与同行引述、HTML 注释、围栏代码块、空行分隔、无标注标题均 0 条 | 通过 |
| 6.1–6.4 | 条款按名称排序插在 `R-GOV-JUDGEMENT-TYPE` 与 `R-GOV-RULE-CASE-FILE` 之间（10 文件 diff 仍为新增 10 行）；规则头「规则名称/条款/范围」与条款逐字一致（`R-GOV-RULE-FILE` RC=0）；负例与规则同名成对；归属由既有 R-GOV 行覆盖 | 通过 |

### 其它核对

- 边界：改动面 = `r-gov-retired-annotation.mjs`、`r-gov/index.mjs`、`r-gov-retired-annotation.cases.mjs`、`10-规则治理与提交.md`、`docs/规范维护.md`；`docs/standards/04-文档与注释.md`、`r-docs-comment-references*` 等属任务 6.1/6.2，未计入。
- 负例机制：按派单未跑 `check:rule-cases`（写共享夹具），两个 `files` 范例在临时仓原样复现，各自恰好 1 条命中且位置类别正确；实现方报 `check:rule-cases` RC=0。
- 文档一致性：`docs/规范维护.md` §2.6 的标注写法条目就地改写，指向 `R-GOV-RETIRED-ANNOTATION` 且写明「不退休该标题之前的条款」，与新检查消息一致。
