---
STATUS: DONE
TASK: T3.2
RC: 0
EVIDENCE: task-back/impl-T3.2.log
---

## 变更摘要

- 三条保留判据（保存两轮 / 两面互不覆盖 / 平级同形态带标签说明）原文一字未动，与 3.1 前原文逐句相等。
- 「各自独立生效」在 3.1 已随标题换成「串联」，块内与全文现 0 命中，故 3.2 对该措辞无新增改动（仅核验）。
- 条款栏新增判据：启用字段为假时说明位须表达「工具未注册给模型」并给恢复注册的可执行动作（点名「把启用字段打开并保存」，状态词按缺动作判）；违规形态追加对应一条。
- 判定方式补第 ④ 条读法：组件快照（`enabled` 为 `false`）+ 按 `hintKey` 在 `i18n/` 做文案检索；期望读数追加两项 100% 与「只含状态词 0 处」。
- 负例复验零改动：仍是一个人工注入形态（保存写常量 `enabled: true`），期望点名 `R-2-CL-CFG-11`。
- 未动：立据核查栏（归 4.1）、派生约束、标题、定位句、`-7` 块、`-23` 块、`tasks.md`、其它 `.md`、源码。

## 证据明细

- RC：`pnpm check:standards` RC_GATE=0（19 族 / 143 条条款 / 31 条规则登记）。
- hunk 数：`git diff -U0` HUNKS=2（L132 条款、L136 判定方式各一处），`1 file changed, 2 insertions(+), 2 deletions(-)`。
- 条数：三判据 verbatim_equal=True ×3；「各自独立生效」0；「宜/建议/尽量」0；违规形态条目 5；判定方式序号 ①–④；负例「人工注入」1、`R-2-CL-CFG-11` 1；块内 `R-2-CL-CFG-7` 0。
- 路径：`docs/standards/2-client-配置页形态.md`；读数 `.kiro/specs/20261204-client-config-gate/task-back/impl-T3.2.log`。
