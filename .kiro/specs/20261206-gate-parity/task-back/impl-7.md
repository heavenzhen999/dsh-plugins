---
STATUS: DONE
TASK: 6
RC: 0
EVIDENCE: task-back/impl-7.log
---

## 变更摘要

- **Critical ① 形态放宽**：`scripts/lib/clauses.mjs:42` `RETIRED_LINE` 改为 `/^\s*(?:[-*]\s+)?\*\*状态[：:]\s*已作废/`——行首锚定不变，允许行首缩进与列表符，加粗不再要求紧接「已作废」后收尾（原因写进加粗内也认）。`RS-2` 的判定方式行以 `**判定方式**` 开头，不被命中。
- **Critical ② 形态报错**：新增 `RETIRED_MENTION`（`:45`，`状态 + 可选空白 + 冒号 + 可选空白 + 已作废`）。`clauseBlocks()` 仍是只读解析器、不依赖条款编号：围栏外的条款块内某行含关键词却不匹配 `RETIRED_LINE`、也不是 `PREFIX_LINE`（那四行会引述标注做例子）时，收集进返回值的 `retiredFormIssues: [{ id, file, line }]`（`:184` / `:205-208`）。`readClauses()` 返回 `{ clauses, retiredFormIssues }`（`:260`）；编号与文案由 `scripts/check-standards.mjs:473-486` 决定，沿用 `R-1-CM-RS-2`，位置指向违规行，消息为可执行改法。条目按未作废处理：`retired` 保持 `false`，指向它的登记行不会因写错形态而「看起来合法地保留」，而是报形态违规。
- **收口 1**：`docs/规范维护.md:161`（§2.6）补机器契约——作废标注须另起一行、行首为 `**状态：已作废**`（容许缩进与列表符，原因可写在加粗内或紧随其后），判定器只认这一形态，写错即按未作废处理并报形态违规。
- **收口 2**：`.kiro/specs/20261206-gate-parity/design.md:319-338`——识别口径改为行首/另起一行并写明形态违规会报；零集合句改为「由 S3 / S4 各报一条、本支不再逐行放大」（与 `check-standards.mjs` 的 `clauses.length > 0` 守卫一致，代码未动）；`Contracts` 由不存在的 `{ blocks, clauseIds, retiredIds }` 改为实际形状 `readClauses() → { clauses, retiredFormIssues }`，后置条件与不变量同步。同节 `Implementation Notes` 的「S6 比对放在 registryRows 循环内」改为与实现一致：等集/状态在循环内，「对应条款」列与形态违规在该分支之外、不依赖配置启用面。
- **收口 3**：`R-1-CM-RS-2` 的 `**判定方式**` 行（`docs/standards/1-common-规则集承载.md:26`）与 `docs/门禁规范.md:21` 的 `R-1-CM-RS-` 行承载描述各补一句边界——本支只判内置规则表的「对应条款」列；第三方表无该列、本地插件表为「条款」列，不在本支判定面。只声明边界，未声称本地单元格已被 S5 判。
- **读数回填**：`R-1-CM-RS-2` 的 `**负例复验**`（`:28`）就地追加 2026-12-07 三种形态的实测读数与还原后零命中，未新增段落、无新旧口径并存。
- 未提交、未改 `tasks.md`、未碰 `packages/**`；探针改动全部逐字还原（`git diff --check` RC=0）。

## 证据明细

### 1 上一轮问题逐条收口

| 上轮项 | 状态 | 本轮落点 / 证据 |
|---|---|---|
| Critical：写错形态静默当生效，判据无兜底 | **已解决** | ① 放宽：`clauses.mjs:42`。② 形态违规：`retiredFormIssues`（`:184`）→ `check-standards.mjs:473-486` 报 `R-1-CM-RS-2`。下面负例 a/b/c 证明三种形态分别命中，c 不再静默 |
| 收口 1：§2.6 补机器契约 | 已解决 | `docs/规范维护.md:161` 末句 |
| 收口 2：design 三条（行首口径 / 零集合口径 / Contracts） | 已解决 | `design.md:319-338`；`Contracts` 与实际返回形状逐字一致，`retiredIds` 已删 |
| 收口 3：两处承载描述补边界半句 | 已解决 | `1-common-规则集承载.md:26`、`门禁规范.md:21`；同文件「判定器状态」句（`:66`）同步 S6 的形态违规与边界，避免新旧口径并存 |

### 2 负例复验（全部自跑，跑完逐字还原）

| # | 临时写进 `R-1-HS-LIFE-6` 的形态 | 命令 | RC | 读数 |
|---|---|---|---|---|
| a | `**状态：已作废**（原因：临时验证；替代：无）`（另起一行、规范原文形态） | `pnpm check:standards` | 1 | 恰 1 条：`docs/standards/1-common-规则集承载.md:76: R-1-CM-RS-2: 规则 no-console 的「对应条款」列指向 R-1-HS-LIFE-6 不在生效条款集合内（编号不存在或条目已作废）；改为生效条款编号` |
| b | `**状态：已作废（原因：临时验证；替代：无）**`（原因写进加粗内） | 同上 | 1 | 与 a 逐字相同的 1 条 |
| c | 行内同句 `…等）。**状态：已作废**（原因：临时验证；替代：无）` | 同上 | 1 | 恰 1 条形态违规：`docs/standards/1-host-生命周期.md:70: R-1-CM-RS-2: 条款 R-1-HS-LIFE-6 的作废标注须另起一行、行首为「**状态：已作废**」（可带缩进或列表符，原因可写在加粗内或紧随其后）；本条按未作废处理`——不是「按生效静默通过」 |
| 补充 1 | 列表符 `- **状态：已作废**（原因：临时验证；替代：无）` | `readClauses()` + `pnpm check:standards` | 1 | 总 143 / 作废 1 / 形态违规 0，作废条目标识为 `R-1-HS-LIFE-6`；恰 1 条登记行命中 |
| 补充 2 | 冒号前多空格 `**状态 ：已作废**（原因：…）` | `pnpm check:standards` | 1 | 恰 1 条形态违规（同一行号 `1-host-生命周期.md:70`），未静默 |
| 还原 | 三次 a/b/c 与两次补充均 `git checkout` 或逐字删行 | 同上 | 0 | 最终基线 `19 个族登记、143 条条款、31 条规则登记 / 31 条启用`、0 条命中 |
| 保留约束 | 内置组负例：`no-console` 的「对应条款」列 → `R-1-CM-RS-9` | `pnpm check:standards` | 1 | 恰 1 条「指向 R-1-CM-RS-9 不在生效条款集合内」；逐字还原后 RC=0 |
| 保留约束 | 临时作废未被引用的 `R-1-CM-RS-5`，看汇总行 | `pnpm check:standards` | 0 | 汇总行仍 `143 条条款`（作废条目不从 `clauses` 删除）；还原后 0 条 |
| 计数探针 | 现状 | `node --input-type=module -e "readClauses()"` | — | 总条款 143 / 作废 0 / 形态违规 0 |

### 3 门禁复验（最终态）

| 命令 | RC | 读数 |
|---|---|---|
| `pnpm check:standards` | 0 | 19 族 / 143 条条款 / 31 条规则登记 / 31 条启用 |
| `pnpm fmt:check` | 0 | 719 文件格式正确（32ms） |
| `pnpm lint` | 0 | 无输出、零 warning |
| `node scripts/check-repo.mjs config` | 0 | 通过（扫描 1 段 / 9 包：插件包 8 + 源码直出共享库 1） |
| `pnpm check:repo` | 1 | 仅基线 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14` 一条，无新增 |
| `git diff --check` | 0 | 无空白错误、无探针残留；`git status` 仅 6 个改动文件 + 两份回执 |

### 4 与实现一致的文档面

- `规范维护.md` §2.6：行首 + 另起一行 + 形态违规报出，三段可执行口径。
- `R-1-CM-RS-2` 判定方式：S6 判等集/状态、内置「对应条款」列、作废形态违规三面，再接边界句（第三方表无该列、本地插件表「条款」列不属本支）。
- `design.md`：`readClauses()` 返回 `{ clauses, retiredFormIssues }`，作废条目保留在 `clauses` 里供编号区间统计；零集合由 S3/S4 报，本支不逐行放大。
- `check-standards.mjs` 模块头 S6 契约句同步「形态违规按该编号报出、条目按未作废处理」。

STATUS: DONE / FILES_CHANGED: scripts/lib/clauses.mjs, scripts/check-standards.mjs, docs/规范维护.md, docs/standards/1-common-规则集承载.md, docs/门禁规范.md, .kiro/specs/20261206-gate-parity/design.md, .kiro/specs/20261206-gate-parity/task-back/impl-7.md(+impl-7.log) / TESTS_RUN: pnpm check:standards RC=0（19 族 / 143 条 / 31 登记 / 31 启用）；负例 a RC=1 恰 1 条（LIFE-6 不在生效集合）；负例 b RC=1 恰 1 条（同 a）；负例 c RC=1 恰 1 条形态违规；列表符形态 RC=1 恰 1 条（作废 1、总 143）；冒号多空格 RC=1 恰 1 条形态违规；R-1-CM-RS-9 负例 RC=1 恰 1 条；临时作废 R-1-CM-RS-5 RC=0 且汇总仍 143 条；pnpm fmt:check RC=0（719 文件）；pnpm lint RC=0；node scripts/check-repo.mjs config RC=0；pnpm check:repo RC=1（仅基线 R-1-CM-RT-14）；git diff --check RC=0 / CONCERNS: readClauses() 返回形状由数组改为 { clauses, retiredFormIssues }（唯一调用点已同步、design Contracts 已对齐）；形态关键词覆盖空白/半全角冒号变体，其它非常规错写（如「已 作废」插空格、繁体）不在判定面；条款标题之前的孤立标注不归属任何条款块，既不报形态也不作废；本地插件表「条款」列仍无存在性判据（任务明确不属本次范围，边界句只声明不在本支判定面）。
