---
STATUS: READY_FOR_REVIEW
TASK: 15.1
RC: 0
EVIDENCE: task-back/impl-15.1.md
---

## 变更摘要
- `add-provider-dialog.tsx`：新增 `unavailable?: readonly ProviderUnavailableView[]` prop（缺席 = `[]`），在两级选择之下、通用说明行之上渲染一条 `data-add-dialog-unavailable` 只读说明行；逐条渲染 `data-add-dialog-unavailable-item` 条目段（`{label}（{reason}）`，经 `fill()` 插值）；`reasonKeyOf` 把两档原因映射到文案键。
- 说明行零可交互控件（纯 `p` + `span`），零条（空数组 / 键缺席）时不渲染该行。
- `i18n/index.ts`：新增 4 键 `instanceUnavailableLead` / `instanceUnavailableItem` / `instanceUnavailableReasonUnsupported` / `instanceUnavailableReasonNoCredentials`，zh 与 en 双侧齐备（D1/L1 键集守卫要求双侧相等，故本票一并落 en；15.2 只需做文案复核与四条专门用例）。
- `add-provider-dialog.module.css`：`.unavailable`（沿用 `.hint` 的 fs-12 / muted / 1.65）+ `.unavailableLine{display:block}`，全部引 `--dcp-*` token。
- `cost-panel-settings-card.tsx`：`<AddProviderDialog … unavailable={state.providerUnavailable} />`（数据真从 store 投影流进来）。
- 测试：三条（U1 两条成对含 label+原因且位于第二级之下 / U2 空数组与键缺席均不渲染 / U3 行内控件计数为 0 且整窗仍恰 4 个）。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 15.1
- TASK_BRIEF: 弹窗在两级选择之下追加一条只读说明行，逐条列出不可选条目与原因；行内零可交互控件；零条不渲染。
- FILES_CHANGED: `packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx`、`packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.module.css`、`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx`、`packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx`
- REQUIREMENTS_CHECKED: 1.5（「存在但未列为候选 → 在弹窗说明不可选原因，不得静默省略」）
- DESIGN_CHECKED: `design.md:128`（说明行两档原因口径、键缺席时不出现）、`design.md:202-207`（`ProviderUnavailableView` 字段）、`design.md:218`（唯一数据源，client 不推算差集）、`requirements.md` 需求 1.5
- RED_PHASE_OUTPUT: 仅加测试、未改实现时 `pnpm -C packages/dsh-cost-panel test` → `RC=1`，`Tests 2 failed | 1397 passed (1399)`；失败项 `U1 两条不可选条目…`、`U3 有内容时行内可交互控件数量为零…`（U2 此时因「行本就不存在」恒真，实现后仍守住「空数组/键缺席不渲染」）。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test`（全包）`RC=0`，`Test Files 61 passed (61)` / `Tests 1419 passed (1419)`；`pnpm -C packages/dsh-cost-panel typecheck` `RC=0`；`pnpm run lint` `RC=0`；`pnpm exec oxfmt <5 个改动文件>` 后 `pnpm run fmt:check` `RC=0`（618 files 全绿）。测试在 oxfmt 之后重跑一次，同上，`RC=0`。
- CONCERNS: 15.2 的「另一语言」实际已按 D1/L1 守卫需要在本票落地 en 四键，15.2 只需复核措辞并补齐四条专门用例；若 15.2 期望由它首次引入 en 文案，请在评审时确认这份分工表述。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-15.1.md`（本文件）+ `task-back/impl-15.1.log`（命令原始输出，未提交）

## 证据明细
- 说明行 DOM：`[data-add-dialog-unavailable]`（`<p class="…unavailable">`）内含 `<span class="…unavailableLine">` 引导语 + 每条 `<span data-add-dialog-unavailable-item>` 条目；无 `button/input/select/[contenteditable]/[role=textbox]/[role=button]/[tabindex]/[role=listbox|option|menu]`，无 `a[href]`。
- 位置可观察：U1 用 `compareDocumentPosition` 断言说明行位于 `[data-add-dialog-field="kind"]` 之后（失败实现把行放到两级之上即转红）。
- 逐条成对：U1 按序核对第 i 条目的 label 与自身原因，并断言其**不**含另一档原因（两档写反或串台即红）；非空实现用空 `<p>` 充数时 U2 抓到。
- 文案来源：全部经 `t()` 取 4 个新键；`fill()` 插值 `{label}`/`{reason}`（`settings-model.ts` 既有 helper，未新增插值实现）。
- 数据来源：props ← `cost-panel-settings-card.tsx` 的 `state.providerUnavailable`（14.2 已下发），组件内无假样本、无差集推算。
