---
VERDICT: APPROVED
TASK: 3.1
RC: 0（独立复跑：改动的 4 个 spec 文件 `npx vitest run … --maxWorkers=1` → 4 files / 110 tests RC=0；6 个改动文件 `oxfmt --check` RC=0、5 个 .ts/.tsx `oxlint --deny-warnings` → 0 warnings / 0 errors RC=0。全包 `test` / `typecheck` / `build` 读同一份落盘证据 `task-back/impl-3.1.log`：90 files / 2142 tests RC=0、RC=0、RC=0，且证据晚于最后一次文件改动）
EVIDENCE: task-back/impl-3.1.log、task-back/impl-3.1.md、`git status --porcelain`、`git diff -- packages/dsh-cost-panel`、`src/client/components/settings/settings-card.tsx`、`src/client/components/settings/settings-card.module.css`、`settings.spec.tsx`、`add-instance-chain.spec.tsx`、`delete-chain.spec.tsx`、`copy-audit.spec.ts`、`ui-design.md`、`design.md`、稿面 `~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html`
---

## FINDINGS

### 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 全包证据 `impl-3.1.log:110-115`（90 files / 2142 tests、RC=0）；新鲜性成立：5 个源/测试文件 mtime 00:32:34–00:36:58，均早于日志 00:38:10，其后 `git status` 无新改动。本评审另做定向复跑：`settings.spec.tsx` / `add-instance-chain.spec.tsx` / `delete-chain.spec.tsx` / `copy-audit.spec.ts` → 4 files / 110 tests，RC=0 |
| 无残留占位标记 | CLEAN | 6 个改动文件 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 无硬编码密钥 | CLEAN | diff 内无凭据 / token / 地址字面量；建议项只含 `providerId` / `label` / `kind` |
| 静态检查 | PASS | `oxfmt --check` 6 文件 RC=0（All matched files use the correct format）；`oxlint --config .oxlintrc.json --deny-warnings` 5 文件 RC=0（140 rules，0 warnings / 0 errors）；`tsc --noEmit` RC=0、`build` RC=0 读 `impl-3.1.log:117-138` |
| 边界遵守 | WITHIN | 实际改动 6 个文件全部在 `packages/dsh-cost-panel` 内：`settings-card.tsx`、`settings-card.module.css`、`settings.spec.tsx`、`add-instance-chain.spec.tsx`、`delete-chain.spec.tsx`、`copy-audit.spec.ts`；`quick-add-dialog.tsx` diff 为空、`add-provider-dialog.tsx` 零改动、`tasks.md` 未动、其它包零改动、未提交；另有未跟踪的 `task-back/impl-3.1.md`。注：后两个 spec 不在派发面清单里，但它们断言的就是 SettingsCard 的实例区 DOM，属同一 `_Boundary: SettingsCard_` 的必然后果（见发现 1） |
| 边界审计 | CLEAN | 依赖方向仍为 `shared ← client behaviors ← client components`：只新增一个同目录组件 import 与一个 `shared/protocol.ts` 类型 import；`api.createInstance` / `store.reload()` 均为既有出向缝，未新增 deps 缝、未新增 host 侧逻辑、未把候选计算搬到 client（候选只做「减去本地成功集合」的显示过滤） |
| RED 阶段证据 | VERIFIED | `impl-3.1.log:140-163`：2 files / 11 failed / 2131 passed；失败集恰为 A1、A2、N1、N2 与 Q1–Q7，失败信息为入口行/快速添加链路缺失。**缺口**：D2 / D3 / D7 的顺序期望更新不在 RED 内（见发现 2） |

### 判断检查

- **需求 1.1 / 1.3 / 1.4（入口并存、开窗、取消无副作用）**：`settings-card.tsx:699-723` 一处 `div.addSlot[data-instance-actions]` 内并排两枚 `Button`（`variant="outline" size="sm"`），手动钮文案仍取 `KEY.instanceAdd`（`:703-714`），快速添加钮取 `KEY.quickAdd`（`:715-722`），两者 `disabled` 同源 `!editable`。Q1（`settings.spec.tsx:2553`）断言两钮同父、入口行是列表末位子节点、文案各归其位、零候选时仍可点、写面关闭时同时禁用；Q2（`:2589`）用挂起的 `reload()` 证明「重读未回来时 `[role=dialog]` 为 null」，resolve 后才出现 `[data-quick-add-list]`，取消后 `created` 长度 0、实例列表仍 1 张。
- **打开前必先重读（需求 1.3 / 2.7）**：`openQuickAdd`（`:504-519`）`await store?.reload()` 之后才 `setQuickAddOpen(true)`，顺序不可绕过；`store.reload()` 走 `pollBalances`（`store.ts:243-248` → `:161-197`），其中 `catch` 把失败落成 `status='error'` 而**不 reject**，故 `void openQuickAdd()` 不会产生 unhandled rejection、也不会出现「闸 permanent 卡死」。
- **需求 4.1 / 4.2 / 3.6（顺序创建、仅选中项、全成关窗刷新）**：`createQuickAdd`（`:521-570`）对 `selected` 顺序 `for…of` + `await api.createInstance({ sourceProviderId, kind })`，单项 `try/catch` 后继续；`added.length > 0` 时只 `store.reload()` 一次；`failed.length === 0` 才 `setQuickAddOpen(false)`。Q3（`:2619`）断言 `created` 逐项等于 `[{deepseek,deepseek},{openrouter,openrouter}]`（取消的第二条一次都没提交）、`createInstance` 恰 2 次、`reloads()===2`（开窗前 + 全成后）、`updateInstance` 0 次、列表 1 → 3 张、既有卡 `outerHTML` 逐字节不变。
- **需求 4.4（部分失败留窗、点名失败项、成功项立即离开候选、可重试）**：成功项在 `reload` 之前就进 `quickAddAdded`（`:539-545`），`quickAddCandidates`（`:604-606`）= `storeState.quickAddSuggestions` 减去该集合；失败时 `setQuickAddFailure({ added: added.length, failed })`（`:568`）。Q4（`:2666`）断言 `role=alert` 文本逐字等于 `fill(zh[KEY.quickAddPartialFailure], {added:2, failed:1, channels:'OpenCode Go'})`、`quickRowIds()` 只剩 `['opencode-go']`、失败行带 `data-quick-add-failed-tag` 且仍勾选、二次确认只再提交 `opencode-go`（累计 `created` = 3 + 1 条）。`QuickAddFailure = { added, failed }` 形状与 `quick-add-dialog.tsx:16-21` 一致，摘要文案仍归弹窗（本任务零改动），与 SC-2 要点 4 的样张文字对齐。
- **需求 4.5（全部失败列表不变并提示）**：`added.length === 0` 分支不 `reload`（`:547` 的注释与 `if`），Q5（`:2722`）断言文案切 `quickAddAllFailed`、三条候选全保留、`reloads()===1`、实例仍 1 张、既有卡逐字节不变、确认钮可再点。
- **需求 4.3 / 重复提交（ref 闸 + disabled）**：`quickAddSubmitRef` 在 `:523-524`、`:560` 成对置位/复位，覆盖「同帧连点」与「重读在飞期间再确认」；弹窗侧 `submitting` 同时禁用勾选/取消/确认（2.4 已测）。Q7（`:2799`）在请求挂起时再点确认，断言确认钮 disabled 且 `created` 仍为 1。
- **刷新失败防重复（需求 4.4 / design 411-412 / 478）**：创建后有成功项时 `snapshot.status === 'error'` 分支只按既有 `instanceReloadFailed` 口径落 `note`（`:550-553`），**不清空**本地集合；只有重读成功才 `setQuickAddAdded(new Set())`（`:556`）。Q6（`:2754`）让 `reload` 落 `status='error'`、候选停在三旧值，断言弹窗里只剩 `['openrouter']`、列表提示含「重读失败：reload-failed」、重试里三条的提交次数为 `[1,1,2]`（成功通道各只一次）。
- **需求 2.7 / 5.1 / 5.2 / 5.3 / 5.4（既有实例不被改写、真实接线）**：`quickAddCandidates` 直接取 `storeState.quickAddSuggestions`（无 `?? []` 兜空态），全文件无 `store.instances` 写入、无 `updateInstance` 调用；Q3 / Q5 用 `cardOf('inst-a').outerHTML` 逐字节相等钉住「不改既有卡」。新实例只经既有 `POST /instances`（host 分配 id/默认名/默认阈值），4.6 与 5.3 由复用同一条创建缝成立；手动路径 `addOpen` + `AddProviderDialog` 未改，`add-provider-dialog.spec.tsx` 与 D1/D4 全绿。
- **手动按钮由「列表直接末位子节点」改为「入口行内第一枚」——合规性裁决**：合规。(a) 授权链：`design.md:409` 把顺序写成「建议放在手动按钮之前…具体 DOM 顺序以 `ui-design.md` 的 SC-1 核对要点为准」，即明示 ui-design 优先；(b) 稿面：`07-cost-panel.html` 的 SC-1 节点 `.spec-btn-row` 实际为 L384–387（浅）/ L639–642（深），两枚按钮顺序都是「新增 Config Provider」在前、「快速添加」在后，实现与稿面逐字同序；(c) 契约：SC-1 要点 1/2/4（`ui-design.md:30-33`）只要求「两枚同处一行、同一层级、在实例列表之后与额度路由段之前、不新增第二主行动」，未规定先后，实现满足。代价是既有「手动钮是列表末位」断言必须改写（设计 425 已预告「新增 DOM 可能触发 A1/A2 断言，应同批更新」）。
- **A1/A2/D2/D3/N1/N2/D7 逐条比对（同义更新，无降强）**：A1（`:1607-1633`）原「`lastElementChild` 是 `data-instance-add` 且文本 = `instanceAdd`」→「`lastElementChild` 是 `data-instance-actions`、其 `firstElementChild` 是 `data-instance-add` 且文本 = `instanceAdd`」，并新增第三档顺序里多一枚 `<quick-add>`；仍能拦住「入口行挪到列表首/标题与列表之间」与「行内先快速添加后手动」，比原断言多钉了一层行内顺序。A2（`:1635`）顺序期望由 2 节点变 3 节点（更严）。D2（`:1837`）/D3（`:1891`）在期望数组末位追加 `<quick-add>`（更严）。N1（`add-instance-chain.spec.tsx:291-293`）把 `order[order.length-2]===created.id` 改为 `length-3`，并保留「新卡在卡片序列末位」的原意；N2（`:330-332`）原「`lastElementChild` 是 add」改为「是 actions 且 `firstElementChild` 是 add」。D7（`delete-chain.spec.tsx:590-594`）原文 `[...list.children]` 精确等于 `[...cards, note, add]` 改为 `[...cards, note, actions]` + `actions.contains(add)` + `note` 仍在 `add` 之前 + `lastElementChild` 为 `actions`，三面合起来与原来等强。**没有删除任何一条既有断言**，只把节点锚点从按钮换成入口行；`it()` 计数可证无删例：`settings.spec.tsx` 72→79、`add-instance-chain.spec.tsx` 2→2、`delete-chain.spec.tsx` 8→8。
- **继承约束（20261219）**：`settings.spec.tsx:1022-1210` 的「卡内恰一个 `[data-action-row]`」「`.card > [data-action-row]` 唯一分隔线」「无 `data-action-row-title/description/result]`」段落零改动；`LAYOUT_CLASSES`（`:1450-1469`）未动且 `addSlot` 仍在白名单，`:1574` 的「声明类集 == 白名单」等值断言与会话里的「无原生控件选择器」断言全绿；CSS 只把 `.addSlot` 从 `width:100%` 单按钮位改成 `flex + wrap + gap: var(--dcp-sp-8)`（token 在同文件 `:181` 定义），未新增字号/圆角/色值，类名集不变（因此 `LAYOUT_CLASSES` 无需增行）。
- **测试质量**：新增 Q1–Q7 断言的是可观察行为（DOM 形状、api 调用序列与载荷、`reload` 次数、文案逐字、卡片 `outerHTML`），不是实现镜像；RED 已证明移除实现即红；store / api 替身只替换 I/O 缝，`QuickAddDialog`、`fill`、`entryOrderOf` 全为真实模块。
- **错误处理**：`createInstance` 的单项异常被捕获后进入 `failed` 并以摘要呈现，非静默吞掉；重读失败沿用既有 `instanceReloadFailed` 文案与 `note` 位；全部失败不 `reload`、不改列表。

### 发现

1. **[FYI] `design.md:409` 的「建议放在手动按钮之前」与稿面 / 实现相反，属规格文本待收口。** 稿面（`.spec-btn-row`，L384–387 / L639–642）是「手动在前、快速添加在后」，实现照稿面落地；同一行的「保持现有手动按钮在列表末尾的断言」因此只能改写（设计 `:425` 只预告了 `settings.spec.tsx`，实际还涉及 `add-instance-chain` / `delete-chain` 两处链路断言）。任务边界是 `SettingsCard_`，实现者无权改 `design.md`；建议控制器在规格收口时就地改 `design.md:409` 为「顺序以 SC-1 稿面为准：手动在前、快速添加在后」，并把 `:425` 的爆炸半径补上这两个 spec。不改判。
2. **[Suggestion] RED 未覆盖 D2 / D3 / D7 三处顺序期望更新。** RED 的 11 条只含 A1、A2、N1、N2 与 Q1–Q7；D2（`:1837`）、D3（`:1891`）、D7（`delete-chain.spec.tsx:590`）三处「多加一枚 `<quick-add>` / 把末位节点换成入口行」的期望是在实现转绿后才改的。方向是收紧而非放松（期望里多钉一个节点），不影响结论，但这三处对 RED 无判别力。建议后续把同批 DOM 断言在跑 RED 前一次改全。另：A1 / A2 的 `it` 标题仍写「…实例卡、新增行」/「只出现空态说明与新增行」，与更新后的「入口行内两枚」不再逐字对应，可一并就地改写。
3. **[Suggestion] 开窗闸 `quickAddOpeningRef`（design 410「刷新期间忽略重复点击」）无测试。** `settings-card.tsx:505-512` 用 `try/finally` 成对置位，行为正确；但只有提交闸有 Q7。建议补一条：重读挂起期间连点两次入口 → `reloads()===1`，且弹窗仍只在 resolve 后出现。这样「刷新闸存在」才有机械证据（目前靠读代码）。
4. **[Suggestion] 重读失败时仍开窗，候选为旧快照且不提示。** `openQuickAdd`（`:514-518`）在 `status === 'error'` 时仍 `setQuickAddOpen(true)`，`quickAddCandidates` 取的是上一次成功的快照，用户看不到「候选可能过期」的任何提示（`note` 只在创建阶段重读失败时落）。需求 2.7 只规定「先刷新并按当时状态重新识别」，未定义刷新失败分支，故不算违约；但可考虑：刷新失败时不放行弹窗并按 `instanceReloadFailed` 口径提示，或在 design 的 Error Handling 补该分支，避免在旧候选上创建出与既有实例重复的条目。
5. **[Suggestion] Q1 的「位于实例列表之后、额度路由段之前」只断言 list 与 route 的兄弟顺序**（`:2573-2576`），入口行相对 route 的位置由「入口行是 list 末位子节点」间接推出。若要直接钉住「入口行在额度路由段之前」，可对入口行与 `[data-route-panel]` 加一条 `compareDocumentPosition` 断言，与 D7 的写法同构。
6. **[FYI] `ui-design.md:16` 的事实源行号漂移。** SC-1 引用稿面 `L445–448` / `L635–638`，实际 `.spec-btn-row` 在 `L384–387` / `L639–642`（`L445–448` 现在是另一组「新增条目」按钮）。节点标识（`.spec-btn-row`）与按钮顺序仍可对上，实现照稿面无误；建议 3.2 的 UI 核对以节点标识而非行号为准，并请控制器决定是否在收口时订正 `ui-design.md`（3.1 边界外）。
7. **[FYI] `design.md:410` 列出的 `quickAddRefreshing` 状态被 ref 取代**（实现者 CONCERN ②）。该值不参与渲染，`ref` 是唯一能拦住同帧连点的形态，行为契约（刷新期间忽略重复点击）一致，且已显式申报；建议收口时把 `design.md:410` 就地改为「刷新闸用 ref，不参与渲染」，避免设计文本与实现两处口径。

## REMEDIATION

无。3.1 无 Critical / Important 级缺陷；发现 1–7 均为 FYI / 建议项，不阻塞接受。发现 1、6、7 属规格文本对齐（`design.md` / `ui-design.md`），任务边界为 `SettingsCard_`，实现者无权修改，留给控制器收口。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.1 设置卡快速添加入口与创建编排（_Boundary: SettingsCard_；_UI: SC-1, SC-2_）
- MECHANICAL_RESULTS:
  - Tests: PASS（本评审定向复跑 4 个改动 spec → 4 files / 110 tests，RC=0；全包证据 `impl-3.1.log:110-115` → 90 files / 2142 tests，RC=0，晚于最后改动 00:36:58）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（0 matches）
  - Static checks: PASS（`oxfmt --check` 6 文件 RC=0；`oxlint --deny-warnings` 5 文件 0 warnings / 0 errors RC=0；`tsc --noEmit` / `build` 读证据 RC=0）
  - Boundary: WITHIN（6 个文件全在 `packages/dsh-cost-panel`，`quick-add-dialog.tsx` / `add-provider-dialog.tsx` / `tasks.md` / 其它包零改动，未提交）
  - Boundary audit: CLEAN（无新依赖、无 host 逻辑上移、无客户端复制匹配规则；创建与刷新只走既有缝）
  - RED phase: VERIFIED（`impl-3.1.log:140-163`：2 files / 11 failed / 2131 passed；D2/D3/D7 未纳入 RED，见发现 2）
- FINDINGS:
  1. 入口行 `[data-instance-actions]` 内「手动在前、快速添加在后」与 SC-1 稿面逐字同序，满足 SC-1 要点 1/2/4；`design.md:409` 的相反措辞属规格文本待收口（发现 1）。
  2. A1/A2/D2/D3/N1/N2/D7 为同义更新且无降强（`it()` 计数 72→79 / 2→2 / 8→8，无删例），改后仍拦住入口行位移与行内换序。
  3. 打开前 `reload()` → 开窗的顺序被 Q2 的挂起 promise 钉住；取消/关闭零创建零变更。
  4. 顺序创建、仅选中项、全成关窗且 `reload` 恰两次，部分失败留窗点名叫 `quickAddPartialFailure` 并只重试失败项，全部失败不 `reload` 且列表逐字节不变，刷新失败靠本地成功集合防重复（Q3–Q6 逐条对应 4.1–4.5）。
  5. 需求 2.7 / 5.1–5.4 成立：`quickAddSuggestions` 真实接线、无 `updateInstance`、既有卡 `outerHTML` 不变、手动两级路径零改动。
  6. 继承约束未弱化：W1/W5–W8、`LAYOUT_CLASSES`、顶层唯一 `[data-action-row]` 与单一分隔线断言全部原样通过。
  7. 非阻塞改进：RED 覆盖缺口（发现 2）、开窗闸无测试（3）、重读失败仍开窗（4）、Q1 位置断言可加硬（5）。
- REMEDIATION: 无
- SUMMARY: 快速添加入口与创建编排按 SC-1 稿面与 design 的 SettingsCard 合约落在既有实例区，顺序创建 / 本地剔除 / 失败留窗 / 刷新失败防重复均有用例且 RED 可复现，改动面在 `SettingsCard_` 边界内，判通过。
