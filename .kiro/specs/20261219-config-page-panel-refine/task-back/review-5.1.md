---
VERDICT: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/validate-full.md（重跑后版本）；task-back/validate-full.log（重跑后版本：`wc -l`=916，首行 `RC=0 ｜ 失败清单=无（15/15 门禁通过）｜ HEAD=a7f7b6dc… ｜ 完成于 2026-12-28T14:29:30Z`，末行 `# exit: 0`，`grep -c '^ok  '`=15）；docs/todo/20261228-配置页面板收口遗留项.md（2.6 补全后）；`git status --porcelain` 与 `git log --oneline -1`（HEAD `a7f7b6d`，仅 4 个未跟踪新档，无提交）；复核实读 `design.md:113-168`、`design.md:186-215`、`design.md:305-306`、`packages/{dsh-plugin-shared,dsh-figma-mcp,dsh-open-design-mcp,dsh-session-notification,dsh-cost-panel}/src|tests/client/settings`（均不存在）、`packages/dsh-figma-mcp/src/shared/config.ts`（实存）、`packages/{dsh-figma-mcp,dsh-open-design-mcp,dsh-session-notification,dsh-cost-panel}/src/client/components/settings/settings-card.{tsx,module.css}`
---

## FINDINGS

- **F1（上轮 Important，已关闭）**：`docs/todo/20261228-配置页面板收口遗留项.md:52-59` 的 2.6 已就地重写为三类漂移并逐条点名：① 五包目录树与测试路径少一级 `components/`（`design.md:115-117`、`:118-120`、`:124-125`、`:126-127`、`:128-129`，修改文件表 `:136-140`、`:143`、`:148-153`，相关未修改表 `:161-167`）；② 四包卡文件名（`figma-mcp-settings-card.*` / `open-design-mcp-settings-card.*` / `notifications-section.*` / `cost-panel-settings-card.*`）实为 `settings-card.tsx` / `settings-card.module.css`，共享包为 `plugin-config-page.*`；③ Figma 段分隔线选择器改挂在 `.divider` 类。我按行实读核对：`design.md:115-129` 的树、`:136-153` 的修改文件表、`:161-167` 的相关未修改表与该描述逐行对应；五包的 `src/client/settings` 与 `tests/client/settings` 实测均不存在，`src/client/components/settings/settings-card.*` 均存在；`:161` 的 `packages/dsh-figma-mcp/src/shared/config.ts` 确实存在（作者的附注成立）。关闭判据（路径与文件名改写为实现现状、选择器改写为实现形态、不改判据本身）写清，承接方为规格文档收口，登记面与本轮 `validate-full.md` §5 的口径一致。
- **F2（上轮 Important，已关闭）**：`task-back/impl-5.1.md:27` 已改为「§2 覆盖矩阵（27 条需求）」；`validate-full.md` 的 §2 实有 27 行（`grep -c '^| [0-9]\.[0-9] '`=27），与 `requirements.md` 的 27 条验收标准（4+4+8+6+5）、`tasks.md:187` 的 `_Requirements:_` 27 个 ID 三处一致。计数错误不再存在。
- **F3（上轮 Suggestion，已关闭）**：`validate-full.md:89` 与 `docs/todo/…md:34,37` 的引用已统一为 `design.md:305`；三份产物中已无 `:306` 残留（`grep ':306'` 无命中）。实句核验：`:305` 是「校验：…新增断言覆盖 … README 链接与常量一致」，`:306` 为风险段与规则面旧引文那句，指认正确。
- **F4（上轮 Suggestion，已关闭）**：日志行数改为 916（`impl-5.1.md:24` 记为「914 行命令输出 + 首尾证据行」，`validate-full.md:5` 同值），与实测 `wc -l`=916 一致。
- **FYI（上轮新鲜度提示，已消除）**：登记档末次写入 22:27:15，最终全量门禁完成于 22:29:30（UTC 14:29:30），证据自此产生于最后一次文档改动之后；`validate-full.md:6,24` 已如实写明「证据产生于登记档 2.6 补全与路径行范围更正之后重跑」及「门禁后只改证据本文」。`impl-5.1.md:12` 亦改为「全量门禁在文档收口之后跑」并披露三轮读数相同、最终取末轮，三方取值一致（RC=0、15/15、287/5659、`# exit: 0`）。
- **FYI（结论未被整改稀释）**：整改只碰证据与登记档，`validate-full.md:130-134` 的结论仍为 `MANUAL_VERIFY_REQUIRED`，判据仍指向已登记的两项实差异（SC-3 线两侧 18/12、SC-6 空态无稿面样张），与 `.kiro/settings/rules/ui-design-gate.md:97`、`tasks.md:186` 一致；`docs/todo:68-69` 的「本档存在期间结论保持 MANUAL」未被改动。未满足需求 ID 为空的主张仍成立（缺件是 `design.md:305` 的校验项，不是验收标准）。

### 与上轮一致、本轮重读复核的项

- **全量证据**：916 行日志，首行 RC/失败清单/HEAD、末行 `# exit: 0`；15 项 `ok`（`check:docs` 在 `:904` 亦 `ok`，覆盖本轮改过的登记档）；逐包相加 = 287 文件 / 5659 用例（2004 / 916 / 637 / 617 / 488 / 324 / 293 / 277 / 103），与文档读数逐数吻合。`HEAD=a7f7b6d` 未变，工作树无跟踪文件改动，证据树即最终代码树。
- **需求矩阵与三处对齐**：本轮未改动，上轮已按 27 个 ID 逐条核过并跨包抽读 14 行（1.1–1.4、2.1–2.4、3.1/3.3/3.5/3.6/3.8、4.1–4.3、4.5），行号与断言均实；`_UI:` 八屏集合与 `ui-design.md:151-171` 的屏 / 状态映射不变。
- **登记档格式**：`R-DOCS-TODO-FILE` / `R-DOCS-TODO-FILE-NAME` 由本轮全量的 `check:docs` 覆盖（`validate-full.log:904` ok），文件名 `<YYYY-MM-DD>-<主题>.md` 与头注四段未变。
- **边界**：仅 `task-back/impl-5.1.md`、`task-back/validate-full.md`、`task-back/review-5.1.md`、`docs/todo/20261228-配置页面板收口遗留项.md` 四个未跟踪 `.md`；`.log` 仍不入库；未改源码 / 测试 / 稿面 / `tasks.md` / `design.md`，未提交（`git log -1` 仍 `a7f7b6d`）。三份产物无 `TBD`/`FIXME`/`HACK`/`XXX`，无密钥。
- **规则面旧引文**：仍作已知外置项单列、不计阻断，与 `tasks.md:183`、`design.md:306` 的既定口径一致。

## REMEDIATION

无。上轮四项（F1 登记漏项、F2 需求计数、F3 引用行号、F4 日志行数）全部关闭，且整改未越出本票文件面（登记档 + 两份回执），改后重跑的全量门禁读数与上轮相同。后续承接由 `docs/todo` 第 2 节六项各自的承接方按关闭判据处理，本票不再挂整改。

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.1（全量套件与覆盖矩阵；`_Boundary: 特性级校验_`）
- MECHANICAL_RESULTS:
  - Tests: PASS（读同一份 `task-back/validate-full.log`，未重跑：`RC=0`、15/15 门禁 `ok`、9 包 287 文件 5659 用例、`# exit: 0`、`HEAD=a7f7b6d`）
  - TBD/TODO grep: CLEAN（三份产物 0 处占位符；上轮命中项为规则名 `R-DOCS-TODO-FILE`）
  - Secrets grep: CLEAN
  - Static checks: PASS（本轮 `check:docs` 在 `validate-full.log:904` 为 `ok`；上轮我本地复跑 `node scripts/check/r-docs/index.mjs` → RC=0，12 项）
  - Boundary: WITHIN（四个未跟踪 `.md`；`.log` 未入库；未提交；未改源码 / 测试 / 稿面 / `tasks.md` / `design.md`）
  - Boundary audit: CLEAN（整改只在登记档与回执内，未越界补测、未夹带源码改动）
  - RED phase: N/A（校验票，回执如实标注）
- FINDINGS: F1 登记漏项 → 已补全并经实读核对；F2 需求计数 34→27 → 已修且三处一致；F3 `:306`→`:305` → 已修、无残留；F4 915→916 → 已修；FYI 新鲜度与 MANUAL 判据 → 已消除 / 未被稀释
- REMEDIATION: 无
- SUMMARY: 四项整改全部落地且未越界，最终全量证据（RC=0、15/15、287/5659、`a7f7b6d`、14:29:30Z 重跑）晚于最后一份文档改动，覆盖矩阵 27 条与三处对齐成立，`MANUAL_VERIFY_REQUIRED` 判据仍由两项实差异支撑——可接受。
