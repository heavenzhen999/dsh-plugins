---
STATUS: READY_FOR_REVIEW
TASK: 12.2
RC: 0
EVIDENCE: task-back/impl-12.2.log
---

## 变更摘要
- `tasks.md:138`（仅 6.1 条目的描述行）：旧口径就地替换为「第一级候选来自 14.1 的候选表，弹窗不自行过滤」，原口径降为括注「（原口径：不按本插件能否读取过滤）」。复选框状态与其它任务条目未动。
- `tests/client/components/settings/add-provider-dialog.spec.tsx`：C4 用例标题、fixture 注释、① 段注释由旧口径措辞同步为候选表口径；未新增/删改用例，断言本体（候选逐项落成菜单项、第二级不按 provider 收窄）未动。
- `task-back/remap-batch2.md`：§1 落点表与 §2.2 缺口清单中 1.4 / 4.6 的状态改为「已移交 13 / 14.3+16.2」；§2.2 标题与新增计数行给出清零后 **0 项**。
- 未创建提交，未执行 `git add`。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 12.2
- TASK_BRIEF: 6.1 条目候选过滤口径就地替换；按 12.1 缺口清单补齐断言（经父裁决，1.4/4.6 改挂 13 / 16.2，本票只回写标注）；同步测试侧旧口径措辞。
- FILES_CHANGED: `.kiro/specs/20261114-cost-panel-config-providers/tasks.md`；`packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx`；`.kiro/specs/20261114-cost-panel-config-providers/task-back/remap-batch2.md`；新增 `task-back/impl-12.2.md`、`task-back/impl-12.2.log`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.7, 1.8, 1.9, 1.10, 1.11 —— 逐条比对 `requirements.md`：1.1/1.2（弹窗+两级手选）、1.7（缺项点名并禁用确认）与 6.1 条目其余分句一致，未改；1.8/1.9/1.10/1.11（实例卡、命名、provider 只读）属 6.2/6.3 与 5.x，本票零触碰。需求 1.3/1.4/1.5/1.6 的候选过滤/账号排除/不可选说明/跟随，按裁决归 13、14.1–14.3、15.1、16.2。
- DESIGN_CHECKED: `research.md` 两层分离决策（known = 面板成员 ∩ DSH 存在；selectable = known ∩ 凭据可解析，唯一产出点 14.1）与 `requirements.md` 1.3 三条件交集。旧口径「不按本插件能否读取过滤」与 1.3 冲突（过滤责任在候选表产出点，不在弹窗），新口径与 1.3 对齐。
- RED_PHASE_OUTPUT: 口径对齐票无 RED。理由：本票不改实现代码、不新增断言；C4 断言本体在改动前后均断言「候选表逐项落成菜单项」，无需先红后绿。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → **RC=0**，Test Files 57 passed (57)，Tests 1357 passed (1357)。终态（含注释收尾）复跑一次，结果同上。
- CONCERNS: 除父裁决清单外，`remap-batch2.md` §1 落点表 17/40 行的「状态」列同写「需补断言」，为使缺口清单与落点表一致，一并改为已移交；未新增判定内容。4.6 处置保留「14.3（判定口径）+ 16.2（集成断言）」，承接任务仍为 16.2。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: task-back/impl-12.2.log

## 证据明细
1. 终态测试（全包，日志含两次运行的尾部覆盖）：`RC=0`；`Test Files 57 passed (57)`；`Tests 1357 passed (1357)`。
2. 自查 `rg -n '不按本插件能否读取过滤|能否读取' packages/dsh-cost-panel/tests/` → `NO_MATCH`（测试侧不再有旧口径字样）。
3. 自查 `rg -n '不按本插件能否读取过滤' {spec}/tasks.md` → 仅 `tasks.md:138` 的括注命中；`tasks.md:265` 是本票任务原文（不可改），非 6.1 条目。
4. 改后 C4 标题：「C4 第一级按候选表直传逐项落成菜单项、第二级不按 provider 收窄」；断言三处（options 逐项相等、长度为 2、第二级前后集合相等）未变。
