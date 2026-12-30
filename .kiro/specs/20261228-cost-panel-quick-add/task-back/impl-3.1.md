---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

实例区新增快速添加入口，并由设置卡承接「先重读 → 开窗 → 按候选顺序逐条创建 → 本地剔除成功项 → 全成关窗 / 有失败留窗重试」的完整编排；手动新增路径与其两级选择语义未动。

- `settings-card.tsx`：入口行改为手动新增 + 快速添加两枚同款按钮（`data-instance-actions` 行，行内顺序照 SC-1 稿面）；新增 `openQuickAdd`（先 `store.reload()` 再开窗，重读期间 ref 闸忽略重复点击）、`createQuickAdd`（顺序 POST、单项失败继续、成功项立即进本地集合、成功≥1 才重读一次、全成关窗、有失败留窗并交 `QuickAddFailure`）、`quickAddCandidates`（`storeState.quickAddSuggestions` 减去本地成功集合，真实接线、不靠 `?? []` 兜空态）；提交期间 ref 闸忽略重复触发。
- `settings-card.module.css`：`.addSlot` 由「铺满宽度的单按钮位」改为入口行（flex + wrap + `--dcp-sp-8` gap），类名集不变，`LAYOUT_CLASSES` 白名单未动。
- `quick-add-dialog.tsx` 一行未改：`QuickAddFailure = { added, failed }` 与现有 props 已够用，失败摘要（部分/全部两套文案与「失败」行标记）仍归弹窗，设置卡只交成功数与失败候选。
- 测试：`settings.spec.tsx` 新增 Q1–Q7（入口并存与实例区位置、打开前刷新、顺序创建且仅选中项、部分失败与重试、全部失败、重读失败防重复、连点不重复），并随入口行更新 A1/A2/D2/D3 的 DOM 顺序断言（未删断言、判据同义）；`add-instance-chain.spec.tsx` N1/N2、`delete-chain.spec.tsx` D7 同步同一入口行形态；`copy-audit.spec.ts` 分母 106 → 107（新增 `t(KEY.quickAdd)` 一处取词）。

## 证据明细

| 项 | 结果 |
| --- | --- |
| RED（实现前整包） | RC=1；2 files / 11 tests failed（A1、A2、N1、N2、Q1–Q7），2131 passed |
| `pnpm -C packages/dsh-cost-panel test`（终态） | RC=0；90 files / 2142 tests passed |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0（`tsc --noEmit` 无诊断） |
| `pnpm -C packages/dsh-cost-panel build` | RC=0（`lib/index.js` 203.28 kB、`lib/client.js` 247.02 kB） |
| `oxfmt --check`（6 个改动文件） | RC=0（All matched files use the correct format） |
| `oxlint --deny-warnings`（5 个 .ts/.tsx） | RC=0（无输出） |
| 日志 | `task-back/impl-3.1.log`（含 test / typecheck / build 三段与 RED 段） |

改动文件面（6 个，均在包内，未越界、未改 `tasks.md`、未提交）：

- `src/client/components/settings/settings-card.tsx`
- `src/client/components/settings/settings-card.module.css`
- `tests/client/components/settings/settings.spec.tsx`
- `tests/client/components/settings/add-instance-chain.spec.tsx`
- `tests/client/components/settings/delete-chain.spec.tsx`
- `tests/client/i18n/copy-audit.spec.ts`

观察点（逐条对需求与 SC 核对要点）：

- 打开前刷新：Q2 用挂起的 `reload()` promise 断言「重读未回来时无弹窗」，resolve 之后才出现候选列表——「先开窗、后补读」会转红；`reload` 只计一次。
- 顺序与范围：Q3 断言 `api.createInstance` 调用顺序等于候选顺序、取消勾选的第二条一次都不提交（2 次调用 / 2 条载荷）、经 `onCreate` 落库后列表 1 → 3 张。
- 全部成功：Q3 断言重读恰好两次（开窗前 + 全部成功后）、关窗后既有实例卡 `outerHTML` 逐字节不变、`updateInstance` 零调用。
- 部分失败：Q4 断言弹窗仍在、`role=alert` 文案逐字等于 `quickAddPartialFailure`（added=2 / failed=1 / 通道名）、成功项离开当前候选、失败行带「失败」标记且仍勾选；重试只再提交失败项。
- 全部失败：Q5 断言文案切 `quickAddAllFailed`、候选三条全保留、实例列表与既有卡逐字节不变、创建后不重读（`reload` 仍为 1）、确认钮可再点。
- 重读失败防重复：Q6 让 `reload` 落 `status='error'` 且候选停留在旧值，断言当前候选只剩失败项（本地集合剔除成功项）、重试里成功通道各只提交一次、列表级提示沿用 `instanceReloadFailed` 口径。
- 重复提交：Q7 在确认请求挂起时再点确认，仍只创建一条；实现侧另有 ref 闸覆盖「同帧连点」与「重读在飞期间再次确认」。
- 入口形态（SC-1）：Q1 断言两枚按钮同父（`data-instance-actions` 行）、行是实例列表末位子节点、文案各取 `instanceAdd` / `quickAdd`、位于额度路由段之前、零候选时仍可点、写面关闭时与手动入口同时禁用；按钮沿用 `variant="outline" size="sm"` 与其既有 token（无新字号 / 圆角 / 间距 / 色值）。
- 手动路径未变（需求 1.2）：`AddProviderDialog` 与 `createInstance` 零改动；`add-provider-dialog.spec.tsx`、`6.1 确认新增链路` D1/D4、`E1/E2` 全绿。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.1
- TASK_BRIEF: 实例区保留手动添加入口并新增快速添加入口；点快速添加先刷新状态再开窗，取消不创建；确认后按候选顺序逐个创建选中项、记录本轮成功项并立即从候选剔除，全成关窗刷新、部分失败留窗提示且可重试、全失败列表不变并提示、刷新失败仍靠本地成功集合防重复、全程忽略重复提交；保持手动弹窗两级选择与不预填语义；补入口并存 / DOM 布局 / 打开前刷新 / 顺序创建 / 仅选中项 / 部分与全部失败 / 刷新失败防重复 / 既有实例不被改写测试；包级测试、类型检查与构建 RC=0
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx, packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css, packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx, packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx, packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx, packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4
- DESIGN_CHECKED: System Flows / 快速添加识别与创建流程（含「本地剔除成功项」流程决策）、Components and Interfaces / SettingsCard 接线四条 Responsibilities、Error Handling（创建阶段聚合、提交互斥、刷新失败）、Requirements Traceability 相关行、Testing Strategy 的 settings.spec 集成项；ui-design.md SC-1 核对要点 1–8、SC-2 要点 7–8（弹窗本体由 2.4 承接，本任务只接线）
- RED_PHASE_OUTPUT: `pnpm -C packages/dsh-cost-panel test` → RC=1；2 files / 11 tests failed（A1、A2、N1、N2、Q1–Q7），2131 passed；失败均因入口行与快速添加链路尚未实现（如 `expected [ '<empty>' ] to deeply equal [ '<empty>', '<add>', '<quick-add>' ]`、`快速添加入口未渲染`），全文见 task-back/impl-3.1.log 的 RED 段
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test` RC=0（90 files / 2142 tests）；`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm -C packages/dsh-cost-panel build` RC=0；`oxfmt --check` 6 文件 RC=0；`oxlint --deny-warnings` 5 文件 RC=0
- CONCERNS: ① 实例列表末位子节点由手动新增按钮变为入口行 `[data-instance-actions]`，手动按钮是行内第一枚（顺序照 SC-1 稿面 L445–448）；A1/A2/D2/D3/N1/N2/D7 因此改断言而保留同一判据（入口行仍是列表末位、行内仍有手动入口），未删除任何既有断言，但评审需确认这个 DOM 位移可接受；② 重读闸与提交闸用 ref 而非 design 列出的 `quickAddRefreshing` 状态——该值不参与渲染，用 ref 才能拦住同帧连点，行为契约（刷新期间忽略重复点击）一致；③ 本地成功集合在「重读成功（snapshot 非 error）」时清空、失败时保留：既满足刷新失败防重复，又不把后来删除的通道永久藏住；其作用域是设置卡实例生命周期，跨页面会话以 `/state` 为准；④ 新增文案键 0 个（全部复用 2.2 的 `quickAdd*`），SC-2 要点 7 的「未选中…」不需要文案（确认钮禁用即可），故无缺键阻断；copy-audit 分母 +1 仅因新增 `t(KEY.quickAdd)` 一处取词。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 无
- MISSING: 无
- EVIDENCE: 实现 settings-card.tsx / settings-card.module.css；测试 settings.spec.tsx（Q1–Q7 与 A1/A2/D2/D3）、add-instance-chain.spec.tsx（N1/N2）、delete-chain.spec.tsx（D7）、copy-audit.spec.ts（106→107）；命令日志 task-back/impl-3.1.log
```

派发信息：显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
