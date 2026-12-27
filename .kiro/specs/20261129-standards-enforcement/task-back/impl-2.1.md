## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.1（第 1 轮整改：3 项判错/漏写 + §4 数值同步）
- TASK_BRIEF: 按评审结论整改 `inventory.md`：① `R-1-CM-RT-7` 的现有载体改为 `deps` 段、缺口清空、差异改写为「与 `R-2-CM-DEP-2` 共用实现，报出编号为 DEP-2」；② §4 汇总三处数值同步（波次 3: 31→30、合计: 55→54、无缺口: 53→54）；③ `R-1-CM-RT-12` 差异列补「归属表状态列记已落地，实际无判据（状态不符）」。其余 54 条缺口与 41 条差异保持原样，只改 `inventory.md`。
- FILES_CHANGED: `.kiro/specs/20261129-standards-enforcement/inventory.md`, `.kiro/specs/20261129-standards-enforcement/task-back/impl-2.1.md`（回执）
- REQUIREMENTS_CHECKED: 需求 1.1, 1.2, 1.3, 1.4（§1 验收标准 1–4；本条整改落在 1.3 / 1.4 的「清点结果与归属表不一致须以清点为准并登记」）
- DESIGN_CHECKED: C8 `inventory.md` 整节、「判据分配（族 → 载体）」表、「This Spec Owns」清点表条、「Migration Strategy」五波次
- RED_PHASE_OUTPUT: N/A（spec 产物，无测试面）
- TESTS_RUN: `grep -c '^| R-' inventory.md`=143；脚本复算 §2 明细（`/tmp/verify-2-1.mjs`，不入仓）：在范围 108 行 / 范围外 35 行，缺口非空 54 条、留空 54 条，按波次 {1:5, 2:5, 3:30, 4:14}，与 §4 四行的「条数 + 条款清单逐条比对」全等；19 族逐族 `grep -c '^## R-'` 与本表条数全等（108/35/143）；`grep -n 'TBD\|TODO'` 无命中（RC=1）；`pnpm check:all` RC=0（9 项全 ok，日志 logs/task-2-1.log）
- CONCERNS: 本轮只做指派的三处改动，未扩散；`R-1-CM-RT-7` 复核依据 `scripts/check-repo.mjs:899-922`（`checkDeps()`，段名 `deps`，五处 lockstep：`package.json` version ↔ `src/version.ts` ↔ README blockquote ↔ limits blockquote），错误编号确实报 `R-2-CM-DEP-2`，整改成立。§4 数值经明细复算自洽（108 = 54 有缺口 + 54 无缺口）。原报告的两项判断仍待裁决、本轮未动：① 「缺口头数」明细里波次 3 仍有 `RT-12`、`RT-1/2/6`、`SLOT-5/6`、`NAME-2` 等；② 控制器已就地扩的三张任务卡（`3.2` 的 `locales` / `4.1` 的 `artifacts` / `4.8` 的 `SLOT-5/6`）承接关系按指示未在 `inventory.md` 复述。
- BLOCKER: 
- BLOCKER_REMEDIATION: 
- MISSING: 
- EVIDENCE: .kiro/specs/20261129-standards-enforcement/inventory.md + logs/task-2-1.log
