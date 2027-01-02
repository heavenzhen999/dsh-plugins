---
VERDICT: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/review-5.2.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 5.2
- MECHANICAL_RESULTS:
  - Tests: PASS（`node scripts/check/r-docs/index.mjs` → RC=0，check:docs 12 项通过）
  - TBD/TODO grep: CLEAN（两份改动文件）
  - Secrets grep: CLEAN
  - Static checks: PASS（r-docs 即本任务回归项，复评重跑 RC=0）
  - Boundary: WITHIN（`git status --porcelain` 仅两份台账；20261205 改动行仍为 141-142 / 219-220 / 240，20261206 改动行 77、84-87、214-222 全在 A-01 / B-01 条目内，未溢出到其它编号条目）
  - Boundary audit: CLEAN（A-01 已无任何以「删字段 / row 槽注册器 / 字段退场 / 7 → 6 字段 / 最小单元=实现 spec」表达的待落计划；判据与终态一致）
  - RED phase: N/A（文档任务）；基线 `git show HEAD:<file>` 与首轮一致（anchor 0/2、compound 1/1、basics 0/0、unimpl 1/0、a01_title 1）
- FINDINGS:
  1. 已消解（前轮 Important）— `20261206-补漏清单.md` A-01 的「依赖」（删 `config.enabled`、桥懒挂载、新增 `plugins.row.config` 注册器、`BridgeStatusSnapshot` 7→6 字段退场）与「最小单元（一张实现 spec … 搬到 row 槽）」整段删除，改为一行「口径（2026-12-31 定稿）：`enabled` 是卡内终态字段，本条目下不再排待办；后续如要再做两级页须另立 spec」；条目内 `删字段|row.config 注册器|字段退场|7 → 6 字段` 计数实测 0，条目不再可被读作待落（需求 5.2、7.1 满足）。
  2. 已消解（前轮 Important）— A-01 判据改为 `grep -rn 'config.enabled\|values.enabled' packages/dsh-figma-mcp/src` ≥ 1（实测 3 处，实测复核 = 3：`host/index.ts:2`、`:123`、`:137`），与卡内 `enabled` 终态口径一致，方向不再自相矛盾。
  3. 已核实（整改 ③）—「结论（2026-12-08）：已落」行逐字保留，且其内容（bundle 单卡、参数段只有 `enabled`、草稿与保存行归宿主、桥仍懒挂载）与现行实现一致。
  4. 任务可观察完成项复测全绿 — 20261205：`#组件详情页` 0、`#包详情页 + 配置节` 0、`两级详情页未实现` 0、`20261211-config-page-basics` 5、`须另立 spec` 3；20261206：`#组件详情页` 0、`#包详情页 + 配置节` 0、`20261211-config-page-basics` 8、`须另立 spec` 4、`已裁：改实现` 0（A-01 标题已改判）。
  5. 仍开放（越界，需 controller 裁决，非本票整改面）— `20261205-现状四问盘点.md:20`、`:22`、§4.2 表 `:207` 仍把「figma 两级页」列为真实缺口/实质不同步；本票 `_Boundary` 与 design `:23`、U6 行 119-121 未认领这三处，实现者按边界未动是对的，但需求 7.1 在该文件内仍有两套口径，须 controller 决定扩边界另票或确认以本票边界为准。
  6. FYI — 「口径（2026-12-31 定稿）」行与同条目「应然」在「须另立 spec」上有一句重复；属轻度冗余，不影响判据，可不改。
- REMEDIATION: 无（APPROVED）。仅建议 controller 就 FINDINGS 5 给出裁决（扩边界另票处理 `20261205:20/:22/:207`，或确认以本票边界为准）。
- SUMMARY: 首轮两项 Important 已按要求就地整改并被实测复核，五处点名位置与全部可观察计数、r-docs 回归均达标，A-01 条目内不再有已撤回方案的待落痕迹，准予通过。
