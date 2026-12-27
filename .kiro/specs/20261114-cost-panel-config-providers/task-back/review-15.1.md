---
VERDICT: APPROVED
TASK: 15.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 15.1
- MECHANICAL_RESULTS:
  - Tests: PASS — 本评审独立重跑 `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1`，`TEST_RC=0`，`Test Files 61 passed (61)` / `Tests 1419 passed (1419)`，运行时刻 22:57，晚于末次改动（`add-provider-dialog.tsx` 22:53:41、`add-provider-dialog.spec.tsx` 22:53:41），新鲜度成立
  - Typecheck: PASS（`TYPECHECK_RC=0`）
  - Lint: PASS（`LINT_RC=0`，oxlint `--deny-warnings`）
  - Fmt: PASS（`FMTCHECK_RC=0`，618 files）
  - TBD/TODO grep: CLEAN（5 个改动文件零命中）
  - Secrets grep: CLEAN（无密钥/凭据字面量）
  - Boundary: WITHIN_WITH_JUSTIFICATION — 严格边界 `client/settings/add-provider-dialog` 之外另触两处（见 F3），均为强制接线，不是顺手改动
  - Boundary audit: CLEAN（组件内无假样本、无差集推算、无跨边界隐藏依赖）
  - RED phase: VERIFIED（报告含失败项与 RC=1；总数口径有出入，见 F4）
- FINDINGS:

  **F1（已核实，非发现）位置真的在两级选择之下。** `add-provider-dialog.tsx:136-188` 的文档序为：`[data-add-dialog-field="provider"]` → `[data-add-dialog-field="kind"]` → `[data-add-dialog-unavailable]` → `.hint`。说明行挂在 `.body` 内、第二级字段块之后、「通用说明行」之上，不是只「有渲染」。测试 U1 用 `kindField.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING` 断言文档序，把说明行挪到两级之上会转红 —— 这条断言是真判据，不是存在性断言。

  **F2（已核实，非发现）只读、零控件。** 行体是 `<p>` + 两个 `<span>`（`css.unavailableLine` 仅 `display:block`），无 `button` / `a` / `input` / `select` / `[role]` / `tabIndex` / `onClick` / `aria-expanded`。U3 三重覆盖：`interactiveControlsIn`（button / menuitem / option / checkbox / `a[href]`）= 0、`editableControlsIn`（input / textarea / select / contenteditable / `role=textbox`）= 0、追加 `[role="button"], [tabindex], [role="listbox"], [role="option"], [role="menu"]` = 0；并以「整窗仍恰 4 个控件」反向自证说明行没有夹带控件、也没有挤掉原有控件。「不可展开为选项」由零 `role=option|listbox|menu` 覆盖。

  **F3（已核实，非发现）零条不渲染、文案不写死、数据从 props 流。**
  - 零条：`unavailable = props.unavailable ?? []` 后 `unavailable.length > 0 &&`，空数组与键缺席都不出容器；U2 两档分别断言 `querySelector(...) === null`，能抓住「恒渲染空 `<p>`」的实现。
  - 文案：4 个键 `instanceUnavailableLead/Item/ReasonUnsupported/ReasonNoCredentials` 全部经 `t()` 取，插值走既有 `fill()`（`settings-model.ts:110`，未新增插值实现）。组件新增区无裸中文字面量（仅注释中文）；测试断言取 `KEY`/`t()` 常量而非字面量。
  - 数据：`cost-panel-settings-card.tsx:457` 传 `state.providerUnavailable`，该字段由 14.2 从 `/state` 归一层落到 store（`behaviors/api.ts:416` 缺席落 `[]`）。组件内无假样本、不自己推算差集。
  - 两档原因文案**不同**且语义对得上 `design.md:128`：`本面板不支持读数` / `凭据不可解析`（en 侧同样两句分写）。U1 逐条断言第 i 条含**本档**原因、**不含**另一档，写反或串台会转红。
  - 关键键唯一性：`routes/state.ts:buildProviderUnavailable` 用 `seen` 去重，`providerId` 不会重复，故 React `key={entry.providerId}` 安全。

  **F4（Suggestion，不阻断）RED 证据的总数口径与末次绿跑不一致，且 RED 原始输出未留档。** 报告称 RED `Tests 2 failed | 1397 passed (1399)`，而末次为 1419；`1399 = 1419 − 20`，说明 RED 是在缺 20 条他票用例的树上跑的，属于树漂移。`task-back/impl-15.1.log` 只含末次绿跑，RED 输出无 `.red.log` 佐证（14.3 有 `impl-14.3.red.log` 先例）。判为 Suggestion 而非拒绝：失败项恰是本票的 U1/U3（U2 在无实现时恒真，实现者也如实说明了这一点），证据与验收标准相关；且本评审独立重跑到 1419 全绿，行为真实性由读码与本轮实测支撑。建议后续轮次把 RED 输出落盘为 `impl-<任务号>.red.log` 并在同一棵树（本票开工后的树）上跑。

  **F5（Suggestion，不阻断）`reasonKeyOf` 对未知 reason 值静默落到 `no-credentials`。** 契约上只有两档，且服务端构造点封死（`buildProviderUnavailable` 两处 push 只产出 `'unsupported' | 'no-credentials'`），当前无现实风险；若将来 host 版本漂移，未知原因会被显示成「凭据不可解析」这一具体错因。可留到有跨版本 host 兼容需求时再加显式兜底，不必在本票改。

  **F6（FYI）15.2 的两项交付被本票前置完成。** 本票同时登记了 zh 与 en 四键，因此 15.2「新增文案键并在中英两侧登记」在事实上已完成。这是**被强制**的，不是越界自作主张：`tests/client/i18n/locales.spec.ts:62`（`zhKeys` 与 `enKeys` 逐项相等）、`tests/client/i18n/instances-locales.spec.ts:105/128-129`（键集与 `KEY_VALUES` 双向相等）、`tests/client/components/settings/settings.spec.tsx:1099-1100` 三处守卫都要求双侧键集一致，只登记 zh 会直接红；而 `KEY.instanceUnavailable*` 不存在则组件无法编译。另有三条用例同样是本票「可观察完成」明写的三项观测（两条含 label+原因 / 零条不存在 / 行内控件为零），属本票份内。**控制器应据此调整 15.2 的范围声明**：剩余为文案复核（措辞是否达意）与更专门的用例，而不是从零引入文案键。这条是与实现者 CONCERNS 同向的确认，不构成退回理由。

  **F7（FYI）出边界文件两处，理由均成立。** `client/i18n/index.ts` 由 F6 的键集守卫强制；`client/settings/cost-panel-settings-card.tsx` 只有一行 `unavailable={state.providerUnavailable}` —— 不接这一行，说明行在生产路径上永远不会出现（单测直传 props 仍会全绿，正是那种「测试过了、功能没接上」的沉默失败）。因此按 kiro-review「改动溢出边界须有明确理由」判为合规，但提请控制器注意：本仓惯例下，边界票带上调用方一行接线的做法应在票面写明，避免下次评审再次追问。除此之外无其它文件改动（`git status --porcelain` 仅 5 个 M，无 `.log` 误入库）。

- REMEDIATION: 无（APPROVED）。F4/F5/F6/F7 均为建议或信息项，不要求在本票内改动；F4 的执行形态建议纳入后续票的取证模板，F6 的 15.2 范围调整由控制器裁决。
