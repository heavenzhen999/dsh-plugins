---
STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.md
---

## 变更摘要

- 只改 `docs/todo/20261231-todo项状态汇总.md` 的第 44 行（N-12）与第 45 行（N-13），其它行逐字未变（脚本内断言差异行集恰为 `[44, 45]`）。
- N-12（整改后）：事项列「已标注被撤回」+「二级页锚点标注由本 spec 锚点任务承接」；证据列 = C6 三要素（已被 `20261211-config-page-basics` 撤回 / 现行口径一级整包卡 `registerBundleConfigPage` 加卡内 `enabled` 字段 / 须另立 spec），另记锚点现状为「`.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19` 三处仍按原样引用，失效标注由本 spec 锚点任务承接」；整行不再出现 `#组件详情页` 字样，也不含 `待落|未实现|未复核`。
- N-13：按 C7/C8 回填——`figma-mcp.md:120-121` 黄档已于 2026-12-08 实测取到、绿档待 E-01 一次真机读数；`cost-panel.md:131-133` 额度条卡 `width: 100%` 跟随槽位、无 `max-width` 护栏。
- 未触碰同文件其它编号行、未改 tasks.md / spec 文档、未提交。

## 证据明细

改前（RED，`/tmp/impl-5.3-red.log`）：

- `anchor_total=1`（唯一命中在第 44 行 N-12 证据列「部分 `ui-design.md` 仍引用已不存在的 `#组件详情页`」）。
- `red_c6_in_44_45=1`、`red_date=1`、`red_n13_maxwidth=1`（N-13 行内 `max-width: 100%`）。
- 依赖面口径核对：`docs/limits/figma-mcp.md` 含「黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数。」；`docs/limits/cost-panel.md:132` 含「额度条卡按 `width: 100%` 跟随槽位、无 `max-width` 护栏」。

整改轮次 1（评审 REJECTED → 已整改）：

- 复核评审指出的越界声称：`grep -rn '#组件详情页' .kiro/specs/20261203-config-migration-mid/ui-design.md` 命中 `:17`、`:18`、`:19` 三行仍原样引用；剔除本 spec 文档与 `task-back/**` 后全仓残留 `repo_anchor_total=3` —— 任务 6（需求 5.4/5.5）未落地，故第 44 行原句「锚点按失效标注改写，不再指向不存在的节点」属提前声称，已删除该完成口径。
- 整改取「备选」：改为承接口径「其失效标注由本 spec 锚点任务承接」，同处记明三处锚点仍按原样引用，不把锚点面读作已纠偏；未用 `待落|未实现|未复核`。

改后（GREEN，`/tmp/impl-5.3-green-r2.log`）：

- `anchor=0`（`grep -c '#组件详情页'` 归零）；`line44_c6=1`；`line44_forbidden=0`（`待落\|未实现\|未复核`）；`line44_badclaim=0`（`已失效\|已改写\|不再指向`）；`line44_carry=1`；`line44_need_spec=1`。
- `line45_date=1`、`line45_maxwidth100=0`（第 45 行本轮未再改动）。
- `git diff --stat`：`1 file changed, 2 insertions(+), 2 deletions(-)`；`git diff -U0` 仅 1 个 hunk `@@ -44,2 +44,2 @@`（第 44–45 两行）。
- 其它编号行未变核对：改前脚本留存原文、改后按行比对，两轮差异行集合均断言为 `[44, 45]`（本轮为 `[44]`）；N-01（第 33 行）、N-14（第 46 行）、N-16（第 48 行）逐字未动。
- 工作区仅本票两件产物：`docs/todo/20261231-todo项状态汇总.md`（改动）与 `task-back/impl-5.3.md`（新增）；`task-back/review-5.3.md` 为评审方产物，非本票写入。

改动位置：

- `docs/todo/20261231-todo项状态汇总.md:44`（N-12，整行重写）
- `docs/todo/20261231-todo项状态汇总.md:45`（N-13，整行重写）

## 备注（越界外的既有引用，未改）

- 同文件 `:110`（第 5 节旧台账复述）、`:138`、`:146`（第 6 节逐文件覆盖）、`:161`（第 7 节「再清理」优先级）仍以「N-12 / N-13 待处理」口径引用这两组事项；这些行不在本票边界，留给主控在对应 spec 收口时统一回填。
- 第 3.1 节标题「本仓可直接处理（16 组）」的计数与分组同理未动。
