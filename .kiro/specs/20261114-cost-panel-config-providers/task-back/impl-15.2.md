---
STATUS: READY_FOR_REVIEW
TASK: 15.2
RC: 0
EVIDENCE: task-back/impl-15.2.md
---

## 变更摘要
- 本票只补测试、不动实现：15.1 已把 4 个文案键（`instanceUnavailableLead` / `Item` / `ReasonUnsupported` / `ReasonNoCredentials`）连同 zh / en 双侧一起登记（本包三条双侧键集守卫 `instances-locales` D1/D2、`locales` L1 强制两侧同存，15.1 无法只登中文侧），故本票无键可增，只做核对。
- `add-provider-dialog.spec.tsx`：新增 U4「两档原因各自映射到不同文案：同一 label 下逐档核对，且互不串台」；U3 增补任务点名的六个选择器零计数断言。
- 四条覆盖落点：**条目集合 = U1**（条数 = 传入长度、逐条含自身 label）、**两档原因文案 = U4**（同 label 下两档逐字不同）、**零条不渲染 = U2**（空数组与键缺席两档）、**行内零控件 = U3**（六选择器 + 角色/可聚焦位计数为 0，整窗仍恰 4 个）。
- 文案断言全部经 `t(KEY.*)` 取常量（U4 还用组件同一 `fill()` 拼期望全文），测试里没有中文句子字面量与译文比对。
- TDD：**不适用：补全既有实现的覆盖**（15.1 已实现说明行，四条用例在现状下即应通过，未刻意造 RED）。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 15.2
- TASK_BRIEF: 核对文案键双侧齐备、组件无裸字面量；补齐说明行的四条专门用例（条目集合 / 两档原因文案 / 零条不渲染 / 行内零可交互控件），文案断言取常量而非字面量。
- FILES_CHANGED: `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx`（唯一改动；`task-back/impl-15.2.md` 与 `.log` 为回执与原始输出，按约定不提交）
- REQUIREMENTS_CHECKED: 1.5（「存在但未列为候选的 provider → 在弹窗说明不可选原因，不得静默省略」）
- DESIGN_CHECKED: `design.md:128`（说明行逐条 provider + 两档原因口径、键缺席时不出现）、`design.md:202-207`（`ProviderUnavailableView` 的 `label` / `reason` 字段）
- RED_PHASE_OUTPUT: 不适用（见上「TDD」）。判别力由断言形态保证：U4 用同一 `label`、仅原因码不同，若实现把两档写反或映射到同一文案，条目全文逐字比对与「两档文本不同」立刻转红；只断言「出现了一段原因文本」抓不住这类实现。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test` RC=0（`Test Files 61 passed (61)` / `Tests 1420 passed (1420)`，较 15.1 的 1419 多 U4 一条）；`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm run lint` RC=0；`pnpm exec oxfmt <改动文件>` RC=0 且其后 `pnpm run fmt:check` RC=0。单文件先行验证：`vitest run tests/client/components/settings/add-provider-dialog.spec.tsx` RC=0（16 tests）。
- CONCERNS: ① U1 与 U4 在「两档原因」上有重叠断言（U1 按序成对防串台、U4 同 label 隔离防同值/写反），属刻意双防线，不是重复用例；② U3 新增的 `[role=button]` / `[tabindex]` 与本用例原有的角色位断言有交叠，同样是收紧而非冗余；③ 若评审期望 15.2 首次引入 en 侧文案，那与 15.1 的双侧守卫冲突，已在评审注意项中说明。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-15.2.md`（本文件）+ `task-back/impl-15.2.log`（五条命令原始输出，未提交）

## 证据明细
- 文案键双侧齐备（核对，非重做）：`src/client/i18n/index.ts:116-119` 为 `KEY` 声明，`:245-248` 为 zh 四值，`:351-354` 为 en 四值；`instanceUnavailableItem` 两侧插值模板互相对齐（zh `{label}（{reason}）` ↔ en `{label} ({reason})`）。守卫测试：`tests/client/i18n/instances-locales.spec.ts` D1（两侧键集合逐项相等）/ D2（KEY 与字典互覆）、`tests/client/i18n/locales.spec.ts` L1（键集相同）与 L3（占位符集合一致）——本票全量测试 RC=0 即这些守卫对四键成立。
- 组件无裸字面量（核对）：`add-provider-dialog.tsx:176-188` 说明行四类文案全部 `t(KEY.instanceUnavailable*)`；条目内容只用传入的 `entry.label` 与 `reasonKeyOf(entry.reason)`，无写死中文、无写死原因文案；`reasonKeyOf`（`:96-100`）按 `unsupported` / 否则 `no-credentials` 映射，与 `design.md:128` 两档口径一致，未发现两档同文案或写反等真缺陷。
- 四条用例落点（`tests/client/components/settings/add-provider-dialog.spec.tsx`）：U1「两条不可选条目：说明行逐条含 label 与各自原因，且位于两级选择之下」（`:483` 起）——条数 = `UNAVAILABLE.length`、第 i 条含自身 label 且不含另一档原因；U4（`:546` 起）——两条条目同 label、原因码不同，逐条全文 = `fill(t(KEY.instanceUnavailableItem), {label, reason: t(KEY.*Reason*))}`，且两档常量不相等、两条文本不相等、互不含另一档；U2（`:514` 起）——`unavailable: []` 与键缺席均 `null`；U3（`:525` 起）——`interactiveControlsIn` / `editableControlsIn` 为空、`button, a, input, select, [role="button"], [tabindex]` 计数 0、角色位与列表框计数 0、整窗可交互控件恰 4。
- 无 `any` / 无 `TBD|TODO|FIXME`：改动文件为 `.tsx` 测试，新增代码只用 `ProviderUnavailableView` 显式类型与既有 helper（`noteOf` / `fill` / `t`）。
- 契约与 14.x 产出端未动：`git status` 仅 `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx` 一个 `M`，无 `git add`、无提交、未改 `tasks.md`。
