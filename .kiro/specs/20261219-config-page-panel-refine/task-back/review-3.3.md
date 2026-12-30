---
VERDICT: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.md；task-back/impl-3.3.log；`git diff HEAD -- packages/dsh-figma-mcp/README.md packages/dsh-figma-mcp/README.en.md`（2 文件 / +4−4）；复核实测 `node scripts/check/r-docs/index.mjs` → RC=0；`packages/dsh-figma-mcp/src/shared/bridge.ts:14,20`；`package.json:12,15`；`docs/门禁规范.md:26,95`
---

## FINDINGS

1. **F1（Important，规格—任务图缺口；不在 3.3 边界内，无法由本任务修）**：`design.md:306`（Implementation Notes › 校验）明写「新增断言覆盖 … README 链接与常量一致」，但仓内无任何断言比对 README 链接与 `BRIDGE_PLUGIN_RELEASE_URL`：`packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx:353` 只断言卡内不含该常量、`:354` 只断言常量以 `https://` 开头。3.2 的测试清单（`design.md:141-146`、`tasks.md:112`）不含这条，3.3 边界为 `Figma README`（`tasks.md:124`）也不含测试面，故该设计项在任务图里无承载。交主控裁决：登记后续任务，或书面豁免并改 design 该行。**不得**由 3.3 越界补测（会违反机械检查 4）。
2. **F2（Suggestion，边界外相邻陈旧）**：`packages/dsh-figma-mcp/src/shared/bridge.ts:19` 的 TSDoc 仍写「卡上指引段与 README 的链接真源」，而 3.2 已删除卡上指引段，`design.md:285` 定的是常量保留「供 README 文档与测试对照」。该文件既不在 3.2 也不在 3.3 边界，建议统一收口时顺带改成「README 与测试对照」。
3. **F3（Suggestion）**：`README.md:80`「两段之间一条分隔线」/ `README.en.md:93`“a single divider between the two sections” 未点名是哪两段，只能从同句箭头链推断（`enabled` 字段 / 「连接测试」操作行）。语义与需求 3.3、3.2 的落线位置一致，不阻塞；建议写成「『启用』与『连接测试』两段之间一条分隔线」，中英同改（仅改一侧会命中 `r-docs-bilingual`）。
4. **F4（Suggestion）**：`impl-3.3.log` 是人工汇总而非原始输出（第 4 行残留 `}` 与 `Node.js v24.22.2` 片段，第 3 行只记结论）。本次逐项复核结论均属实，但今后 `.log` 宜保留 stderr 首行与 `RC=<n>` 原文，使复核不依赖回执叙述。
5. **F5（FYI）**：任务卡原文门禁命令 `node scripts/check-repo.mjs docs limits` 在本仓不存在（`ls` 无该文件，`git log --all -- scripts/check-repo.mjs` 在 30 个提交内为空），实测 RC=1；实现者改用现役入口正确，等价性见下节 Static checks。建议主控修 `tasks.md:122` 的命令文字，避免后续任务继续照抄。
6. **F6（FYI）**：`docs/standards/08-配置页.md:477` 仍引旧 `testFail` 句（含「使用前置」），`design.md:306` 已明示「不随本功能修改，另案处理」，不在 3.3 边界。

## 已核实成立（逐项）

- **就地改写**：两处都是在原句内替换，未新增段落、未留补丁式说明（`git diff` 仅 +4−4）。
- **下载链接与常量逐字一致**：`README.md:18`、`README.en.md:21` 均为 `https://github.com/awdr74100/figwright/releases/tag/v0.6.0`；`bridge.ts:14` `BRIDGE_VERSION = '0.6.0'`、`:20` `BRIDGE_PLUGIN_RELEASE_URL = \`https://github.com/awdr74100/figwright/releases/tag/v${BRIDGE_VERSION}\``，展开后与两处 Markdown 链接逐字相同（含版本号 `v0.6.0`）。
- **旧表述 0 命中**：两份 README 上 `提示块|hint block|使用前置提示` 无命中；改动前 HEAD 版为 `README.md:80`「→ 使用前置提示块」与 `README.en.md:93`“→ the usage prerequisites hint block”，且当时 `figwright/releases` 0 命中（与 `impl-3.3.md:41` 的红基线一致）。
- **保留项**：`README.md:15-20` / `README.en.md:18-23` 仍是「使用前置」标题 + 三条步骤（桌面版 / 下载并导入 v0.6.0 / 在目标文件中运行）；版本要求 Node `>=24.9.0`、pnpm 11.x、dsh CLI `>=0.2.2-rc.2 <0.3.0`、Figwright v0.6.0 未动；`docs/limits/figma-mcp.md` 不承载卡段结构描述、全文无「使用前置 / 提示块」（grep 复核），故无同步义务，与 `impl-3.3.md:13` 一致。
- **中英同构、无新旧并存**：两处改动逐句镜像；`r-docs-bilingual`（结构块级一致性）在本次实测通过。
- **边界与提交面**：`git status --porcelain` 只有 2 个已跟踪 README 被改（`git diff HEAD --stat`：2 files, 4 insertions(+), 4 deletions(-)）；`tasks.md` 零改动（3.3 仍为 `[ ]`，勾选留主控）；未提交（HEAD 仍 `1f72e1d`）；`.log` 未跟踪（命中 `*.log` 忽略，符合本层「只提交 `.md`」）。
- **需求 4.3**：README 提供下载链接与使用前置说明，满足。
- **需求 4.4**：三条步骤、版本要求与文档其余正文原样保留；唯一变化是按任务原文（`tasks.md:121`）与 design 契约（`design.md:302`「在该处提供与 `BRIDGE_PLUGIN_RELEASE_URL` 一致的 Markdown 下载链接」）把第 2 条里原本纯文本的版本串改成同名链接文本，无删减、无改写其它内容，判定满足。
- **design 一致性**：`design.md:147`（文件清单 README 行）、`:207-208`（追溯表 4.3 / 4.4）、`:300-306`（契约：保留三条步骤 + 该处给链接；常量仍在共享模块供 README 与测试对照）、`:389`（文档核对）均对上。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.3
- MECHANICAL_RESULTS:
  - Tests: PASS（纯文档任务；复核实测 `node scripts/check/r-docs/index.mjs` → `RC=0`、末行 `check:docs通过（扫描 12 项）`，与 `impl-3.3.log:7-8` 一致；按派发要求未跑 `check:all`）
  - TBD/TODO grep: CLEAN（两份 README `TBD|TODO|FIXME|HACK|XXX` 0 命中）
  - Secrets grep: CLEAN（改动行无凭据；唯一 `secret` 命中是 `README.en.md:129` 既有散文“secret surface”，不在本次改动行）
  - Static checks: PASS（docs 组 12 项含 `R-DOCS-BILINGUAL`、`R-DOCS-LINK-TARGET`、`R-DOCS-LINK-REFERENCE`、`R-DOCS-TEXT-CURRENT-DOCS`；`oxfmt --check` 对两份 md 无格式要求（提示所有匹配文件被忽略规则排除、RC=0），markdown 不设格式门。**入口等价性核实**：`package.json:15` `check:docs` = `node scripts/check/r-docs/index.mjs`，`docs/门禁规范.md:26`（R-DOCS 组 ← `scripts/check/r-docs/` + `pnpm check:docs`）与 `:95`（单项命令清单）记为现役入口；`r-docs-text-current-docs.mjs` 头注的范围含 `README*.md`、`packages/*/README*.md` 与 `docs/limits/**/*.md`，故旧「docs limits」两段面都被该组覆盖 → 确为现役等价；`scripts/check-repo.mjs` 全历史无此路径）
  - Boundary: WITHIN（`packages/dsh-figma-mcp/README.md`、`packages/dsh-figma-mcp/README.en.md`）
  - Boundary audit: CLEAN（未触碰源码、`i18n`、测试、`docs/**`、其它包与 `tasks.md`；未新增跨边界依赖；未提交）
  - RED phase: N/A（纯文档任务；改动前红基线可复核：HEAD 版 `README.md:80` / `README.en.md:93` 含旧提示块表述、`figwright/releases` 0 命中）
- FINDINGS: 见上 F1–F6。F1 为 design 要求的自动断言无任务承载（规格—任务图缺口，3.3 边界外），F2 为边界外陈旧 TSDoc，F3/F4 为措辞与日志形态建议，F5/F6 为陈旧文字与已登记的另案引文。
- REMEDIATION: 本任务无必改项。F1 交主控裁决（登记后续任务补「README 链接 == `BRIDGE_PLUGIN_RELEASE_URL`」断言，或书面豁免并改 `design.md:306`）；F2/F5/F6 建议统一收口处理；F3/F4 可提交前顺手改。
- SUMMARY: 两处就地改写到位、下载链接与常量逐字一致（含 `v0.6.0`）、旧提示块表述 0 命中、三条前置与版本要求及详情文档内容保留、中英同构、边界零外溢且未提交，RC=0 证据复核属实，接受本任务。
