---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests: N/A（零代码改动；`check:docs` 落盘证据 `/tmp/i32-docs4.log`（20:44:05，晚于改动 20:43:34）= `check:docs通过（扫描 12 项）`，本轮复评**现场重跑**同门亦 `RC=0`；`fmt:check` 证据 `/tmp/i32-fmt4.log`（20:44:05）= `All matched files use the correct format.`（1111 文件）。首轮 `/tmp/i32-docs.log`／`i32-fmt.log`（20:39）已被整改后日志取代，不再是判据）
  - TBD/TODO grep: CLEAN（0 命中）
  - Secrets grep: CLEAN（无密钥/凭据；无本机绝对路径）
  - Static checks: SPOT_CHECKED（纯文档；无运行期面）
  - Boundary: WITHIN（`git status --porcelain` 仅 `M docs/projects/internal-contracts/ui-plus.md` + 两份回执；`design.md`／`research.md`／`tasks.md`／`docs/limits/ui-plus.md`／CSS／测试均未动；未 commit）
  - Boundary audit: CLEAN（spec 面偏差只登记在回执，未越界私改）
  - RED phase: N/A（文档任务）
- FINDINGS:
  1. **[已修复]** 上轮 Important：`ui-plus.md:27` 原「三条规则复合特异度均为 (0,3,0)」及「只列三项、否认 `button`」的构成说明已就地改写为逐条数字——logo 行 **(0,3,0)**（`.armed` + `[class*='logoRow']` + `:not()` 内属性选择器）、New Session **(0,3,1)**（同上再加命中段 `button` 元素选择器，第三位 +1）、脚部槽排布 **(0,3,0)**（`.armed` + `:has()` 取括号内 `[data-slot='sidebar.footer.action']` 参数 + `:not()` 内属性选择器）。三处与按 Selectors L4 重算结果逐条相符；「均」「三条…均」字样已消失，与本表印出的 `button` 不再自相矛盾，亦与本 spec `verify-b14-slot-occupants.md:101`、`limits/ui-plus.md:28`（`button[...]`=(0,1,1)）的计法一致 → 票面「特异度数字…与样式表逐字一致」与需求 4.1 成立。
  2. **[已落实]** 上轮需裁决项：spec 面 S2 数字勘误已在 `impl-3.2.md`（「规格勘误（待上报…）」条）登记，指明 `design.md` C1 S2 行与 `research.md`「三条几何规则 (0,3,0)」两处，并声明未改 spec 面；经 `git status` 核实确未改。勘误结论交控制器裁决，本票不再阻断。
  3. **[FYI，上轮遗留]** `design.md:216`「声明条数恒为 5」与实际 7 条声明不符（文档列 7 条正确）；`docs/limits/ui-plus.md:21-22`「标签限定：logo 行 = `div`」在样式表中不存在（属 3.1 面）。两项均不在 C4 边界，留待设计侧/3.1 面订正。
  4. **[FYI]** 「取值来源文件」表述现状已是 `ui-plus.module.css`（`git log -S` 仅首提交），整改未动该行，无回归。
- REMEDIATION: 无（本票通过）。
- SUMMARY: 整改后特度逐条为 (0,3,0)/(0,3,1)/(0,3,0) 且构成说明含 `button` 元素选择器，其余三项（三行状态、四字段、选择器与 7 条声明逐字对齐、失效后果仅引用、取值来源文件）未削弱，门禁有整改后新鲜证据，准予通过。

## 证据明细

复评核对（第二轮，只读，不改实现面）：

| 核对项 | 方法 | 结果 |
| --- | --- | --- |
| 整改范围 | `git status --porcelain` + 文件 mtime | 仅 `docs/projects/internal-contracts/ui-plus.md`（`M`，20:43:34）与两份回执；spec 面/limits/CSS/测试零改动 |
| 特异度重算 | 三条选择器按 Selectors L4 逐段计 | S3 (0,3,0) ✓、S2 (0,3,1)（含 `button`）✓、S1 (0,3,0)（`:has()` 取参数）✓ → 文档逐条相符 |
| 未削弱项 | 重读 `ui-plus.md:13-31` | 3 行 × 4 字段结构不变；选择器仍逐字抄自 `ui-plus.module.css:7/12/23`；声明 7/7；`已迁移`=1、`未迁移`=2；`footArea`/`footerActions`/`(0,4,0)` = **0**；§1 内 `静默`/`无任何报错`/`回到上游` = 0，失效后果仅由 `ui-plus.md:25` 单句引用登记面 |
| 4.4 跨文档一致 | 表 vs `docs/limits/ui-plus.md:9/12/15` | 脚部已迁移 ↔ 槽锚点条、两项未迁移 ↔ 「未迁移」：一致，无「一处已迁移一处未迁移」 |
| 2.7 一致 | 表 vs `verify-b14-slot-occupants.md` §三 | 记录结论＝保留支、未证实 ↔ 表写「槽内占用者形态未证实」：一致 |
| 门禁新鲜度 | 日志 mtime vs 文件 mtime | `i32-docs4.log`／`i32-fmt4.log` @20:44:05 > 改动 @20:43:34 → 证据覆盖改后状态；本轮现场重跑 `node scripts/check/r-docs/index.mjs` → `check:docs通过（扫描 12 项）`、`RC=0` |
| 回执勘误登记 | `impl-3.2.md`「规格勘误」条 | 已列 `design.md` C1 S2 行、`research.md`「三条几何规则 (0,3,0)」，并声明未改 spec 面（与 `git status` 相符） |
