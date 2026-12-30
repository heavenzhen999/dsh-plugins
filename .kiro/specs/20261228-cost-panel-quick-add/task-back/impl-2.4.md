---
STATUS: DONE
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.log
---

## 变更摘要

新增快速添加弹窗组件、样式与组件测试，并在宿主组件测试替身里补齐 `Checkbox`。

- `quick-add-dialog.tsx`：宿主 `Modal` 作壳（标题「快速添加」、引导句、关闭钮、脚部按钮），宿主 `Checkbox` 作候选行，行文案「通道名 — 读数方案名」，默认全选；空态隐藏确认钮只留取消；`submitting` 期间复选框/取消/确认全禁用、确认文案切「添加中…」、列表上方给出带数量的处理中提示，关闭请求一律忽略；`failure` 走同一告警位（部分失败 / 全部失败两套文案），失败行保留勾选并带「失败」标记；`onConfirm` 只交回仍勾选的候选、顺序等于候选顺序。
- `quick-add-dialog.module.css`：只写局部类与布局/间距/文本字色，取色一律引 `--dcp-*` 与宿主档位 token，无字面量色值、无原生控件选择器。
- `tests/stubs/ui-primitives.ts`：按真机 `label > input[type=checkbox] + span` 的 DOM 契约补 `Checkbox` 忠实替身（六键、无 `...rest`、`onChange` 交回布尔值）。
- 测试：`quick-add-dialog.spec.tsx` 覆盖默认全选、取消/重选、未选中禁用、空态无提交、提交中禁用与文案、部分/全部失败摘要与失败标记、回调只返回选中项。
- 附带一处耦合改动：`copy-audit.spec.ts` 的分母快照 95 → 106（弹窗新用到 11 个已登记 `quickAdd*` 键；非新增文案，未改字典）。
- 评审 F1 整改：引导句改为随 `!empty` 条件渲染——空态不再出现「已自动识别可快速添加的通道。请选择要添加的实例。」，只留空态标题与引导；J4 补「引导句节点缺席且整窗正文不含该句」断言，J1 继续钉住默认态有引导句。
- F1 漏网原因（对应整改项 3）：原 J4 只断言空态标题/引导在场、行与提交钮缺席，没有断言「引导句缺席」，于是「空态仍渲染引导句」这条 design 约束无测试守护；现改为节点缺席 + 正文不含双断言，与 J1 的「默认态存在引导句」构成正反一对。

## 证据明细

| 项 | 结果 |
| --- | --- |
| RED（实现前跑新 spec） | RC=1，`Failed to resolve import ... quick-add-dialog.tsx`，0 test |
| GREEN（同一 spec） | RC=0，9 tests |
| RED（F1 整改：先按整改前实现跑） | RC=1，J4 失败（引导句节点非空），1 failed / 8 passed |
| GREEN（F1 整改后同一 spec） | RC=0，9 tests |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，90 files / 2127 tests（整改后复跑） |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0（`tsc --noEmit` 无诊断，整改后复跑） |
| `oxfmt --check`（5 个改动文件） | RC=0（整改后复跑） |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同上 5 个文件） | RC=0（无输出，整改后复跑） |
| `node scripts/check/r-repo/index.mjs`（补充自查，非 `check:all`） | RC=0（扫描 6 项通过） |

改动文件面：

- 新增 `packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.tsx`
- 新增 `packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.module.css`
- 新增 `packages/dsh-cost-panel/tests/client/components/settings/quick-add-dialog.spec.tsx`
- 修改 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts`（补 `Checkbox` 替身）
- 修改 `packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts`（分母快照）

契约与取舍（供 3.1 接线）：

- props：`suggestions?`、`t`、`submitting?`、`failure?`（导出类型 `QuickAddFailure = { added: number; failed: readonly QuickAddSuggestion[] }`）、`onConfirm?(selected: readonly QuickAddSuggestion[])`、`onCancel`；组件不发请求、不持网络逻辑。
- 选择态记「被取消勾选的 id」（默认全选 = 空集），候选由父组件增删时无需同步：消失的 id 自然失效，留存项保留勾选——对应「打开时已成功通道不再出现」「失败项保留勾选可重试」。
- 失败摘要由弹窗按 `failure` 组装（`added > 0` 用部分失败键，否则全部失败键，通道名以 ` · ` 连接）；父组件只需给出成功数与失败候选，不必拼文案。
- DOM 钩子：`data-quick-add-body/lead/notice/failure/empty/list/row(=providerId)/failed-tag`、脚部 `data-quick-add-action="cancel|confirm"`；未给宿主 `Checkbox` 加任何替身专属属性。
- 文案全部取已登记键：`quickAdd*` 与既有 `instanceClose`；未新增译文、未改 locale meta。
- 未改 `settings-card.tsx` / `settings-card.*` / `settings.spec.tsx`（入口与接线属 3.1）；SC-1 / SC-2 样张与核对要点留给 3.2 / 4.1。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.4
- TASK_BRIEF: 弹窗以宿主组件展示候选（通道名 + 读数方案、默认全选），支持取消/重选、空态无提交、未选中与提交中不可提交、失败摘要与失败标记，回调只交回选中项；测试替身补齐 Checkbox；包级测试与类型检查 RC=0
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.tsx, packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.module.css, packages/dsh-cost-panel/tests/client/components/settings/quick-add-dialog.spec.tsx, packages/dsh-cost-panel/tests/stubs/ui-primitives.ts, packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts
- REQUIREMENTS_CHECKED: 1.3, 1.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.3, 4.4, 4.5
- DESIGN_CHECKED: Components and Interfaces / QuickAddDialog（含 State Management）、Requirements Traceability、File Structure Plan
- RED_PHASE_OUTPUT: vitest run tests/client/components/settings/quick-add-dialog.spec.tsx → RC=1 `Failed to resolve import "../../../../src/client/components/settings/quick-add-dialog.tsx"`，Tests: no tests；F1 整改另有一次 RED：同一 spec RC=1（J4 失败，`expected <p class="_lead_…"> to be null`），1 failed / 8 passed（全文见 task-back/impl-2.4.log）
- TESTS_RUN: 同一 spec RC=0（9 tests，整改后复跑）；`pnpm -C packages/dsh-cost-panel test` RC=0（90 files / 2127 tests）；`pnpm -C packages/dsh-cost-panel typecheck` RC=0；oxfmt / oxlint（5 文件）RC=0；check:repo RC=0
- CONCERNS: ① `copy-audit.spec.ts` 的分母快照按本任务新增的键使用从 95 调到 106（新增键全部是 2.2 已登记项，字典未改）；② 失败摘要由弹窗组装而非父组件传字符串，`failure.added` 由 3.1 提供——design「失败信息使用 fill 拼装」落在弹窗侧是为了让告警与失败标记同源；③ 空态下确认钮整体不渲染（而非仅禁用），对应 SC-2 核对要点 2；④ 失败标记不进复选框可访问名：design 明确复选框 label 只含「通道名 — 读数方案名」，标记按样张作行尾可见文字（仍在同一 `li` 内，屏幕阅读器随行读到），若后续要求并入可访问名需先改 design 的 label 口径。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 无
- MISSING: 无
- EVIDENCE: 实现 src/client/components/settings/quick-add-dialog.tsx（QuickAddDialog / QuickAddFailure）、样式 quick-add-dialog.module.css、替身 tests/stubs/ui-primitives.ts（Checkbox）、测试 tests/client/components/settings/quick-add-dialog.spec.tsx（J1/J2/J3/J4/J5/J5b/J6/J7/J8），命令日志 task-back/impl-2.4.log
```

派发信息：显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
