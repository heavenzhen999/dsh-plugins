---
VERDICT: APPROVED
TASK: 2.2
RC: 0（独立复跑：i18n 目录 + locale-meta 8 文件 / 567 例、增量 spec 6 例、本包 typecheck、oxfmt、check:repo 均 RC=0）
EVIDENCE: task-back/impl-2.2.log（RED 5 failed @23:18:18 / GREEN 5 passed @23:19:10 / 全量 88 files·2057 tests @23:19:48 / 增量 RED 4 failed·2 passed @23:26:15 → GREEN 6 passed @23:26:29 / 补键后全量 88 files·2066 tests @23:26:39 / tsc 无输出 / oxfmt 通过）、task-back/impl-2.2.md、`git diff` 与新增测试全文
---

## FINDINGS

### 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 读落盘证据 `impl-2.2.log:259-262`（88 files / 2057 tests）与 `:400-402`（补键后 88 files / 2066 tests）；独立复跑 `vitest run tests/client/i18n tests/locale-meta.spec.ts --maxWorkers=1` → `Test Files 8 passed` / `Tests 567 passed`，增量 spec → `6 passed`，均 RC=0 |
| 占位标记 | CLEAN | 两文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` 零命中 |
| 硬编码密钥 | CLEAN | 改动全文（`git diff` 增量 + 93 行新测试）逐行读过，纯字典文案与测试字面量，无凭据形态 |
| 静态检查 | PASS | `tsc --noEmit` RC=0；`oxfmt --check` 两文件 RC=0（「All matched files use the correct format.」）；`node scripts/check/r-repo/index.mjs` RC=0 |
| 边界 | WITHIN | `git status --porcelain` 仅 `M src/client/i18n/index.ts` + `?? tests/client/i18n/quick-add-locales.spec.ts`；`tasks.md` 未改；工作区未提交；`locale/zh.json`、`locale/en.json` 未动 |
| 边界审计 | CLEAN | 新键无 `src/client` 消费点（2.3/2.4 才接线），未向上游推行为、未引入隐藏依赖；界面文案只进本包 `KEY` 字典，未进 locale meta |
| RED 阶段 | VERIFIED | `impl-2.2.log:1-30`：`Tests 5 failed (5)` @23:18:18，失败形态为键缺失导致 `undefined.matchAll` / `undefined.replace`（TypeError），与「先写用例后写字典」一致，实现后 `5 passed` @23:19:10；补键增量 `impl-2.2.log:274-293`：`4 failed \| 2 passed (6)` @23:26:15 → `6 passed` @23:26:29（2 passed 为既有部分/全部失败填充例，与新键无关） |

### 判断检查

1. **[FYI] 文案覆盖与 ui-design 逐字一致。** `src/client/i18n/index.ts:151-162` 的 10 键完整覆盖任务点名的类别：入口 `quickAdd`「快速添加」、标题 `quickAddTitle`「快速添加」、引导 `quickAddLead`「已自动识别可快速添加的通道。请选择要添加的实例。」、空态 `quickAddEmptyTitle`/`quickAddEmptyHint`「暂无可快速添加的通道」/「请通过手动添加配置实例。」、`quickAddCancel`「取消」、`quickAddConfirm`「添加选中项」、`quickAddSubmitting`「添加中…」、部分失败、全部失败。前九项与 `ui-design.md:47-49`（SC-2 要点 1–3）及 `ui-design.md:30`（SC-1 要点 1）逐字相同；`quickAddPartialFailure`（`:311`）填入 `{added}=2`/`{failed}=1`/`{channels}=OpenRouter` 后与 SC-2 要点 4 样张（`ui-design.md:50`）逐字相同，测试 Q4 已锁该等式，不是近似。

2. **[FYI] 双语成对是编译期真锁，不是声称。** `KEY` 以 `as const` 收口（`:192`），`CostPanelKey = (typeof KEY)[keyof typeof KEY]`（`:195`），`zh`（`:340`）与 `en`（`:490`）各以 `satisfies Record<CostPanelKey, string>` 收口——漏键、多键都会编译失败；新增键的 en 侧（`:450-462`）语义与 zh 侧一致（`Added {added}, {failed} failed: {channels}` 对 `已添加 {added} 项，{failed} 项失败：{channels}`；`Nothing was added: {failed} failed ({channels})` 对 `添加失败：{failed} 项全部未添加（{channels}）`），占位符两侧齐备由既有 `locales.spec.ts` L2/L3（en≠zh、无 CJK、占位符集合一致）自动覆盖新键。

3. **[Suggestion] 测试 Q2/Q4 属镜像断言，只防漂移，不独立证明与 ui-design 一致。** `quick-add-locales.spec.ts:10-30` 的 `DESIGN_KEYS` 与 `:69-92` 的期望串都是测试内联字面量，与实现字典同源复制；若当初两边抄同一个错字，用例仍绿。RED 先行的时序（测试先写、实现后补）给了它「来源是 ui-design」的一次性背书，但文件头 JSDoc（`:1-5`）只写「清单逐条相等」，未记来源。建议在该文件头补一句「字面量取自 ui-design.md SC-1/SC-2 核对要点」，并注意这与同目录 `instances-locales.spec.ts` 的契约式写法（键集 / 占位符，不抄文案）不同——本任务要求逐字锁定，采用镜像式可接受，但后续键越多维护成本越高。

4. **[已收口] SC-2 要点 3/4 的两项文案已按控制器裁决补齐。** 原缺口是「列表上方处理中提示」（`ui-design.md:49`）与失败行「失败」标记（`:50`）无承载键、且 2.4 的 `_Boundary: QuickAddDialog_` 不含 i18n；增量后有两键（`:164`/`:166`），2.4 可直接取 `KEY.quickAddCreatingNotice` / `KEY.quickAddFailedTag`，详见下节「增量复评」。

5. **[FYI] 全部失败摘要省略 `{added}` 是有理由的偏离，且已披露。** `design.md:436` 的括号句字面可读作「两条摘要都用已成功数/失败数/失败通道名三种占位」，实现按「成功数恒为零」只在部分失败侧给 `{added}`，理由写在 `impl-2.2.md:12` 与 `index.ts:159-161` 的键注释里，`{failed}`/`{channels}` 齐备（`ui-design.md:44` 允许全部失败复用同一告警位与失败文案口径，未点名占位）。建议在 `design.md:436` 或 2.4 的接线注释里收口一句，避免 3.1 集成验证把「缺 `{added}`」读成缺陷。

6. **[FYI] 插值实现等价。** 测试从共享层取 `fmt`（`quick-add-locales.spec.ts:6`），生产链用 `fill = fmt`（`src/client/components/settings/settings-model.ts:80`），当前同一函数、`{name}` 语法与既有键一致；若日后 `fill` 换实现，本测试不会跟着红，属可接受的弱耦合。

7. **[FYI] 验证证据形态。** `impl-2.2.log:265-272` 的 typecheck / oxfmt 两段未回显 `RC=$?`，只有「无错误输出」与「All matched files use the correct format.」；我独立复跑两项均 RC=0，读数与回执一致（88 files / 2057 tests、typecheck、oxfmt）。后续回执建议照 `session-hygiene` 的命令输出门显式打 RC。

### 增量复评（补键裁决后）

- 键位：`src/client/i18n/index.ts:164`（`quickAddCreatingNotice`）/ `:166`（`quickAddFailedTag`）落在 `quickAdd*` 组内，`zh` `:317-318`、`en` `:469-470` 各原位补齐，分组注释写明 `{count}` 插值与「无插值」，`satisfies Record<CostPanelKey, string>` 仍锁键集（typecheck RC=0）。
- 文案：`quickAddCreatingNotice` zh「正在创建选中的 {count} 个实例，请稍候…」/ en 「Creating the {count} selected instances, please wait…」，对应 `ui-design.md:49`（要点 3 列表上方处理中提示）；`quickAddFailedTag` zh「失败」/ en「Failed」，对应 `ui-design.md:50`（要点 4 失败行标记，短标记形态无插值）。中英占位一致（`{count}` 两侧、失败标记两侧皆空集），en 无 CJK 且不等于 zh（既有 `locales.spec.ts` L2/L3 自动覆盖新键）。
- 测试：`quick-add-locales.spec.ts:27-28`（`DESIGN_KEYS` 增两行）、`:35-36`（占位契约 `['count']` 与 `[]`）、`:87-92`（Q4 新增一例，中英各两条断言）。共 6 例；Q1 的键集清单同步扩到 12 键后仍双向相等，Q3 对 `quickAddFailedTag` 断言空占位集合，防日后误加占位。
- 证据：`impl-2.2.log:274-293` 增量 RED `4 failed | 2 passed (6)` @23:26:15（2 passed 恰为既有部分/全部失败填充例，与新键无关，符合预期）→ GREEN `6 passed` @23:26:29；补键后全量 `88 files / 2066 tests` @23:26:39（较 2057 增 9 例，含新 spec 一例与既有 i18n 用例对该 spec 的计数），`tsc --noEmit` 无输出，oxfmt「All matched files use the correct format.」。我独立复跑该 spec → `6 passed` RC=0，本包 typecheck RC=0，oxfmt RC=0。
- 边界不变：仍只有 `src/client/i18n/index.ts` 与新增测试文件；`locale/*.json`、组件、其它包、`tasks.md` 未动，未提交。
- **[FYI] 英文单数不匹配。** `count=1` 时 en 得「Creating the 1 selected instances」；仓库既有 `instanceCount` en（`index.ts:451`「{count} instances」）是同样的复数不敏感写法，本仓不设复数机制，属既有口径，不构成本任务缺陷；若 2.4 需要单数措辞，应作为新决策处理。

## REMEDIATION

无需整改（APPROVED）。第 4 项已收口（补键完成）；第 3、5 项属建议，处置留给 2.4 / 3.1 与 design 收口，不在本任务内补做。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.2
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm exec vitest run tests/client/i18n tests/locale-meta.spec.ts --maxWorkers=1` → 8 files / 567 tests，RC=0；增量 spec 6 例 RC=0；落盘证据 88 files / 2057 tests，补键后 88 files / 2066 tests）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（0 matches，改动全文为字典文案）
  - Static checks: PASS（tsc --noEmit RC=0；oxfmt --check RC=0；check:repo RC=0）
  - Boundary: WITHIN（仅 `src/client/i18n/index.ts` 与新增 `tests/client/i18n/quick-add-locales.spec.ts`；未提交）
  - Boundary audit: CLEAN（未进 locale meta，未改组件 / 其它包 / tasks.md，未引入隐藏耦合）
  - RED phase: VERIFIED（5 failed @23:18:18；补键增量 4 failed / 2 passed (6) @23:26:15 → 6 passed @23:26:29）
- FINDINGS:
  1. 10 键完整覆盖任务点名类别，中文逐字对得上 SC-1 要点 1 与 SC-2 要点 1–4，部分失败模板填充后与样张逐字相同。
  2. 双语成对由 `as const` + `satisfies Record<CostPanelKey, string>` 编译期锁定，运行时 Q1 再双向比对。
  3. Q2/Q4 为镜像断言，只防漂移；建议在测试文件头注明字面量来源为 ui-design。
  4. SC-2 要点 3「处理中提示」与要点 4「失败行标记」已按裁决补齐（`quickAddCreatingNotice` 含 `{count}`、`quickAddFailedTag` 无占位），中英成对并有占位符契约断言。
- REMEDIATION: 无
- SUMMARY: 文案键覆盖、双语锁与占位符填充均达标，边界干净、证据真实，建议性发现不影响接受。
