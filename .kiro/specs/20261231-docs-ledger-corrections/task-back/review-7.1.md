---
VERDICT: APPROVED
TASK: 7.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 7.1

- MECHANICAL_RESULTS:
  - 整改复核（本轮独立重跑，不采信回执读数）：
    - N-12 行（`docs/todo/20261231-todo项状态汇总.md:44`）：`git diff -U0` 显示该文件**仅第 44 行 1 处改动**（1 insertion / 1 deletion），无其它行被动。改后「状态」列为「Figma 两级页旧台账与二级页锚点均已按撤回改判」，「证据」列写明三处引用**已**改为稿文件名＋「该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回」并指向替代真源，「后续」列保留「须另立 spec」。
    - 旧口径归零：`grep -c '仍按原样引用'` = **0**、`grep -c '由本 spec 锚点任务承接'` = **0**；改后该行 `待落|未实现|未复核` = **0**。
    - 与任务 6 已落事实一致：`.kiro/specs/20261203-config-migration-mid/ui-design.md` 内 `grep -c '该锚点已失效'` = **3**（SC-01/SC-06/SC-09 三行均在），`#组件详情页|#包详情页` = **0**（原二级页节锚点已不保留）；`docs/todo/20261205-现状四问盘点.md:240` 同口径「SC-01 改为稿文件名加失效标注」。三处表述一致，**无新旧并存**。
  - 判据全量重跑（本轮）：
    - C1 `grep -rn 'Settings 页签、Components 之前'`（`docs/limits docs/projects/配置页整包配置槽契约.md`）= **8 行 / 6 文件** PASS；逐字整句 `由宿主渲染在包详情页 Settings 页签、Components 之前` 同为 **8** PASS。
    - 旧落位句 `描述与行列表之间|简介与行列表之间`：`docs/limits/**` = **0**、`docs/projects/**` = **0** PASS。
    - 六份文档内 `待落|未实现|未复核|待办` = **0** PASS。
    - Connectors 句（`figma-mcp.md:131` vs `open-design-mcp.md:45`）：`DIFF_SEGMENTS=1`，唯一差异 `figma` → `open-design`（包服务名），归一后逐字一致 PASS。
    - 全仓锚点（需求 5.5）：`grep -rn '#组件详情页' docs/ .kiro/specs/` 原始 **53** 行（读数随本回执与评审回执自身复述漂移，非恒定判据），**全部**在 `.kiro/specs/20261231-docs-ledger-corrections/` 前缀内；剔除该前缀与 `**/task-back/**` 后 **0** PASS。
    - `#包详情页 + 配置节`：`docs/todo/` 内 3 处均在 `20261203-配置页迁移差异.md`，本 spec 12 个被改文件内 0。
    - 回归：`node scripts/check/r-docs/index.mjs` → **RC=0**，`check:docs通过（扫描 12 项）` PASS。
    - 交付面/越界：`git status --porcelain` = 1 个 `M`（`20261231-todo项状态汇总.md`，属 12 文件集合内）＋ 2 个 `??`（`task-back/impl-7.1.md`、`task-back/review-7.1.md`）；`git diff --name-only 26f6d28^..HEAD` 剔除本 spec 前缀后仍为 **12 文件**，与 design `File Structure Plan` 一致，`docs/standards/**`、`scripts/**`、`packages/**` 交集为空。
  - TBD/TODO grep（本轮改动面）：CLEAN；Secrets grep：CLEAN；Static checks：N/A（核对型任务）
  - Boundary：WITHIN；Boundary audit：CLEAN；RED phase：N/A

- FINDINGS:
  1. **FYI（已闭环）** 上一轮的 Important 项（N-12 行旧口径「仍按原样引用 / 待本 spec 承接」与任务 6 已落事实并存）已按 REMEDIATION ①就地改写，且与 `20261205:240`、`ui-design.md:17-19` 三处同口径；本轮复算 `grep` 归零，无残留。
  2. **FYI（已闭环）** 上一轮的 Suggestion 项已补登：回执新增 **O-7**（`docs/todo/20261230-0.4.0-限制升级调查.md:24` 的 C1 第 7 处，判定集合外）与 **O-8**（旧落位句残留 4 处：`packages/dsh-figma-mcp/README.md:32`、`packages/dsh-open-design-mcp/README.md:24`、`docs/todo/20261206-补漏清单.md:88`、`docs/todo/20261203-配置页迁移差异.md:149`），并注明按 design 口径不计本 spec 违规。
  3. **FYI（已闭环）** 锚点原始读数已改为可解释形态：回执区分「恒定判据（剔除后 0）」与「展示行（原始命中随回执复述变化）」，不再以一个漂移的数充当判据。
  4. **Suggestion（非阻塞，留待主控统一回填）** `docs/todo/20261231-todo项状态汇总.md:138`、`:146` 的「未实现 / 待复核残留」列仍列 N-12、N-13，`:161` 正文仍把两者读作清理对象，与已回填的 `:44-45` 口径不一。这些行属逐来源文档的汇总列，按 design `:124`「其它编号行留给对应 spec 收口后由主控统一回填」的声明，归主控在特性收尾（8.1）统一回填，不构成本任务驳回项；回执 O-3 已登记，无需在本票内处理。

- REMEDIATION: 无需整改（APPROVED）。仅提示：特性收尾（8.1）统一回填汇总表 `:138`、`:146`、`:161` 三处，使 N-12、N-13 的口径与 `:44-45` 一致。

- SUMMARY: 整改已核实——N-12 行就地改写为已落事实且与任务 6 及 `20261205:240` 三处同口径、旧口径 `grep` 归零，六项机械判据与 `r-docs` 回归经独立重跑全部通过，越界仍为声明的 12 文件集合，任务 7.1 予以通过。
