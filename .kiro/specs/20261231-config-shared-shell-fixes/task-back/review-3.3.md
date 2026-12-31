---
VERDICT: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.md
---

## 审查发现

### 机械检查

- Tests：不跑。本任务改动面为 `docs/limits/plugin-shared.md` 一行文字，零源码 / 零用例 / 零 CSS 改动，测试无法观察到该差异；本 spec 的验证证据仍由代码任务（3.1 / 3.2）与收尾全量门禁承担。
- 占位标记（`TBD` / `TODO` / `FIXME` / `HACK` / `XXX`）：`git diff` 新增行 0 命中。
- 密钥模式：新增文字 0 命中。
- 静态检查：`node scripts/check/r-docs/index.mjs` RC=0（`check:docs通过（扫描 12 项）`），独立复跑；该门 `r-docs-text-current-docs.mjs` 明确覆盖 `docs/limits/**/*.md`，且禁止变更史叙述与计划期坐标，新增文字两样都无。
- Boundary：WITHIN。`git status --porcelain` 仅 ` M docs/limits/plugin-shared.md` 与未跟踪的 `task-back/impl-3.3.md`，无源码、CSS、规则载体、`tasks.md` 改动。
- Boundary audit：CLEAN。分句并入既有「字段类靠运行期借用宿主（A-09）」段，未新增列表项 / 小标题 / 说明段，未跨包或跨文档扩散。
- RED phase：VERIFIED。`git show HEAD:docs/limits/plugin-shared.md` 对「开关控件样式来自宿主组件本身」命中 **0**、「与宿主字段类对齐」命中 **0**——改写前分句确实不存在，且禁用字样原本就为零，本任务只做加法。

### 判断检查

1. **可观察完成项逐条成立**
   - 「该档出现该分句」：`docs/limits/plugin-shared.md:57` 命中 **1** 行，`开关控件样式来自宿主组件本身，不借用字段类` 逐字在档。
   - 「同段不出现『与宿主字段类对齐』字样」：全档 `grep -c 对齐` = **0**，开关控件不再被主张类对齐。
   - 「与同段实测读数并列」：分句以分号接在同一句 `实测（3083 隔离实例、1200 宽）：…` 的读数列表之后，与「多行按已定口径只覆盖 height 与纵向内衬」同为该句的并列分句，未另起段落、未另立第二条事实。
2. **事实与实现一致（否决点已核）**：`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:232-239` 渲染宿主 `Switch`，仅挂 `className: css.switchEnd`，无任何宿主字段类；`:213` 的注释同样把开关归入「宿主没有字段组件、用宿主 `Switch`」。故「样式来自宿主组件本身，不借用字段类」不是断言替代、是实况陈述。
3. **需求 3.3 证据链闭合**：需求 3 验收标准 3 要求「缺直接证据的形态不得主张类对齐」。本档 switch 分支由「主张对齐」改为「声明不借用字段类」，select / textarea 已有实测读数与直接断言；设计 Decisions「3.3 证据深度 = A 三层证据」中「类归属断言」由 3.2 落于 `settings-field-row.spec.tsx:1049`（`开关形态：控件只挂共享定位类，不挂宿主字段类（开关样式来自宿主组件本身）`），「档内分句」由本任务落地，「人工量测读数」为档内既有 3083 读数（1.4 / 1.5 的复测读数由后续任务落 `task-back/verify-geometry*.md`），三层各在其位、无同一事实双写。
4. **表述不自相矛盾**：同段 `:56` 的兜底叙述只列标签与下拉 / 多行、滑块走共享样式，本就未把开关算进借用面；新增分句与前后文无冲突。
5. **Suggestion（非阻塞）**：`故无对应读数` 可被读成「开关没有任何读数」。若后续修订该段，可写成「在宿主字段表里无对应的可比读数」，语义更窄；本轮不作为驳回项。
