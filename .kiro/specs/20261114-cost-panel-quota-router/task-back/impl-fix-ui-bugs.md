---
STATUS: READY_FOR_REVIEW
TASK: spec 外修 bug（bug-5）：① 思考等级改下拉，选项取该模型真实 efforts；② 新增条目弹窗遮罩改半透明
RC: typecheck 0 / test 0（71 files, 1816 passed；基线 1806 + 新增 10）/ oxlint 0 / oxfmt --check 0；新用例先红（3 failed | 56 passed）后绿
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-fix-ui-bugs-test.log
---

## 变更摘要

- 类型面（`src/shared/types.ts`）：`ModelCandidate` 增**可选** `efforts?: ModelEffortOption[]` 与 `defaultEffort?: string`（缺失即「无推理等级」），其余字段不动；`tests/shared/route.spec.ts` 的「恰为两键」类型断言同步为四键。
- 宿主（`src/routes/route.ts` + `routes/shared/route-face.ts` + `src/index.ts`）：`GET /route` 组装时经新增依赖 `getModelCatalog()` 取 `sessionController.modelCatalog()`，由 `attachReasoningEfforts()` 按 `(provider, model)` 精确匹配（group id 先过 `HARNESS_TO_PANEL`）后附 efforts；目录缺失/读失败 → 候选不带 efforts、端点仍 200（内层 try 降级，不落外层 500）。
- 客户端（`route-panel.tsx`）：思考等级改原生 `<select>`，首项「默认（不指定）」（value `''`，确认时 `reasoningEffort` 整键不出现）；该模型无 efforts → 只剩该项且控件禁用；换实例/换模型即清空等级，不退回自由文本。
- 遮罩（`route-panel.module.css` 的 `.overlay`）：`var(--dcp-bg)`（不透明面板底 = 整屏黑）→ `color-mix(in srgb, var(--dcp-text) 32%, transparent)`，与 `add-provider-dialog.module.css` 的 `.overlay` 同一口径，且不引入 hex/rgb 字面量（tokens 扫描用例约束）。
- 勘误：任务卡说的第二处 `add-provider-dialog.module.css:113` 实为 `.foot` 的底栏底色，不是遮罩；该文件 `.overlay`（:20）早已是 `color-mix(... 32%, transparent)`。故第二处**未改**，只改 route-panel 一处。
- 文案：新增 1 键 `routeEffortDefault`（zh「默认（不指定）」/ en「Default (unspecified)」）；`tests/client/i18n/route-locales.spec.ts` 的设计清单快照按「本轮明确不动 design.md」补该条并注明来源，26 → 27。
- 用例：宿主 2 条（efforts 精确匹配 + 目录读失败降级）、客户端 3 条（下拉选项与载荷、无 efforts 只留默认且禁用、已存等级不在选项时行上原样显示），另 locale 参数化 +5。
- 未改 `tasks.md` / `spec.json` / `requirements.md` / `design.md`，未提交。

## 证据明细

| 步骤 | 命令 / 落点 | 结果 |
| ---- | ----------- | ---- |
| 先红 | `vitest run tests/routes/route.spec.ts tests/client/components/settings/route-panel.spec.tsx --maxWorkers=1` | `RC=1`，`Tests 3 failed \| 56 passed`：catalog efforts 未透传、等级字段仍是 `<input>`、无 efforts 时 `select.options` 不存在 |
| 转绿（相关面） | 同上 + `locales.spec.ts` | `RC=0`，`3 files / 566 passed` |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0`（`tsc --noEmit` 无输出）→ [impl-fix-ui-bugs-typecheck.log](impl-fix-ui-bugs-typecheck.log) |
| 全包测试 | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，`Test Files 71 passed (71)` / `Tests 1816 passed (1816)` → [impl-fix-ui-bugs-test.log](impl-fix-ui-bugs-test.log) |
| 静态检查 | `oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` / `oxfmt --check <改动 11 文件>` | 均 `RC=0`（格式检查曾报 2 文件，已 `oxfmt` 修好并复验） |
| 红态留档 | 先红那一轮的完整输出 | [impl-fix-ui-bugs-red.log](impl-fix-ui-bugs-red.log) |

改动文件（11 个，全部在 `packages/dsh-cost-panel/` 内）：`src/shared/types.ts`、`src/routes/route.ts`、`src/routes/shared/route-face.ts`、`src/index.ts`、`src/client/components/settings/route-panel.tsx`、`src/client/components/settings/route-panel.module.css`、`src/client/i18n/index.ts`、`tests/routes/route.spec.ts`、`tests/client/components/settings/route-panel.spec.tsx`、`tests/client/i18n/route-locales.spec.ts`、`tests/shared/route.spec.ts`。
