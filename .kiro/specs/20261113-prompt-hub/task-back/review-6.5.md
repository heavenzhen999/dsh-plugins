---
TASK: 6.5
VERDICT: APPROVED
REVIEWER: rev-6-5
ROUND: 1（首评）
PROTOCOL: ~/.agents/skills/kiro-review/SKILL.md
---

# 6.5 条目插入与覆盖 — 首评

## 一、范围与证据面

- 票面：`tasks.md:198–206`（含 202 行的两块承接：列表项渲染 + 两种空态、降级显式标记）；承接登记：`tasks.md:341`（6.4 评审裁决）。
- 必核章节：`requirements.md:43–47`（需求 3.1–3.5）、`:35–36`（需求 2.4/2.5，空态与引导态）；`design.md:232`（插入回落与提示）、`:439–462`（PanelAnchor 契约与降级链）、`:469–479`（PromptHubPanel 职责）。
- 证据：回执 `task-back/impl-6.5.md`；日志 `impl-6.5-red.log`（RC=1）、`impl-6.5-green1/green2.log`、`impl-6.5-mut1..4.log`、`impl-6.5.log`。
- 改动面（`git status --porcelain` + `git diff --stat`，5 文件，+733/−30）：`src/client/behaviors/panel-anchor.ts`、`src/client/components/panels/prompt-hub-panel.tsx`、`.../prompt-hub-panel.module.css`、`tests/client/behaviors/panel-anchor.spec.ts`、`tests/client/components/panels/prompt-hub-panel.spec.tsx`。三份 spec 文档零改动（`tasks.md` / `design.md` / `requirements.md` 均不在 diff 内），`task-back/impl-6.5.md` 为新增回执。

## 二、机械检查（自跑 + 读落盘）

| 检查 | 结果 |
|---|---|
| Tests | PASS。定向自跑 `vitest run tests/client/components/panels/prompt-hub-panel.spec.tsx tests/client/behaviors/panel-anchor.spec.ts --maxWorkers=1` → 2 files / 39 passed / RC=0；全量读落盘 `impl-6.5.log:28–32`（16 files / 540 passed / RC=0），不重复跑 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（diff 新增行 0 命中） |
| Secrets | CLEAN（无密钥模式；新增批注与常量均为几何/文案键） |
| 静态检查 | PASS。自跑 `oxfmt --check`（5 改动文件，RC=0）、`oxlint --config .oxlintrc.json packages/dsh-prompt-hub`（0/0，RC=0）、`tsc -b packages/dsh-prompt-hub`（RC=0） |
| 中文裸串 | PASS。`rg "['\"\`][^'\"\`]*[一-龥]" src/client --glob '!**/i18n/**'` → 0；全量汉字命中仅注释 |
| 裸 `§数字` | CLEAN（diff 新增行 0 命中，`describe`/`it` 标题同 hunk 复核） |
| Boundary | WITHIN（见核实点 6） |
| Boundary audit | CLEAN（未把 6.6/6.7/7.x 的行为推进本票；未新增跨边界依赖） |
| RED phase | VERIFIED（见核实点 2 末） |

## 三、六项独立核实

### 1. 回落路径不关浮层 — 判为**合理细化**，三条件齐备

- **冲突来源**：票面 200 行「动作完成后关闭浮层、焦点回输入框、光标落末尾」与 `design.md:232`「仍失败则回落到 `setDraft(现有 + '\n' + 文本)` 并**提示**已改为整段写入」在同一条降级路径上相抵。提示的唯一渲染面是面板内容区（`prompt-hub-panel.tsx:449–455` 的 `prompt-hub-notice`，`role="status"`）；关掉浮层即销毁提示，design 的「并提示」将不可观察。故回落路径留面板、成功/覆盖路径照票面关闭，是对两条要求的**最小一致读法**，不是放宽。
- **判据留痕**：代码侧 `prompt-hub-panel.tsx:347–356`（appendEntry 文档注释，写明「那是唯一会挪动光标位置的路径，用户有权知道」）+ 模块头注释 `:44–56`；回执 `impl-6.5.md:80–82`「一处裁决记录」给出理由（无面板外通知通道）。判据在，非事后辩解。
- **没有顺手让成功路径也不关**：`appendEntry` 两次 `insertText` 成功均走 `close(true)`（`:361`、`:365`）；`requestOverwrite`/`confirmOverwrite` 亦 `close(true)`（`:379`、`:386`）。夹具双向钉死：成功路径断言 `dialogEl() === null` + `focusCalls === 1`（`prompt-hub-panel.spec.tsx:821–822`、`:877–878`、`:906–907`）；回落路径断言 `dialogEl() !== null` + `focusCalls === 0`（`:856–857`）。变异 2（去二次确认）与变异 1 也未出现「顺带不关」的连带绿。
- **结论**：接受该细化。**需控制器补一步**：本票在实现者边界内不得改 spec 文档，故该裁决目前只在回执与代码注释里；请在 `tasks.md` 的 Implementation Notes 或 `task-back/decisions.md` 登记一句，否则后续按需求 3.1 字面复核者会把它误判成缺项。

### 2. 四条插入/覆盖路径 — 各自成立，断言到草稿内容与光标

| 路径 | 用例 | 断言强度 |
|---|---|---|
| ① 追加成功 | `:803` | `drafts()` 为空（证明确实走插入面而非整段重填）、`inserts()` 一次、草稿 `已有的一句话\n请用中文回答`、`caret === draft.length`、浮层关、回焦 1、`submits()===0` |
| ② 守卫拒后重取成功 | `:826` | `captures()===2`、`inserts()===2`、两次 span 的 `draftRev` 不相等（证明第二次是**新的** `captureInsertion()`，不是复用旧 span）、`drafts()` 为空、草稿正确、光标在末尾 |
| ③ 重取仍失败回落 | `:842` | `captures()===2`、`drafts() === ['草稿\n正文']`（逐字）、提示节点文本 = `KEY.panelInsertFallback`、光标在末尾、`submits()===0`、面板仍开 |
| ④ 覆盖确认取消 | `:911` | `drafts()`/`inserts()` 为空、草稿与光标逐字不变（`写了一半` / 长度 5）、确认条收起、面板不关、`focusCalls===0` |

- 实现侧对应：重取用的是 `inputActions.captureInsertion()` 再做一次 `insertText`（`:357–371`），与票面「重取一次 span」逐字一致；回落用 `setDraft(`${existing}${payload}`)` 且非空时 `payload` 自带前置 `\n`（`:358–359`）。
- 覆盖两条另有用例：空草稿直接 `setDraft`（`:861`）、非空先展开确认且确认前草稿零改动（`:882–899`），确认前的 `drafts()` 为空是「未确认不动手」的有效断言。
- **RED 断言级**：`impl-6.5-red.log` 的 14 条失败全为 `AssertionError`（`grep -c AssertionError` = 14，`grep -cE 'SyntaxError|Cannot find module|is not a function'` = 0），失败清单即本票新增/更新的 14 条（4 条锚点 `toEqual` 缺 `source`、8 条面板新用例、2 条降级形态），全部落在票面验收面内，无一条是导入/语法错误。

### 3. `submit` 零调用 — 真的针对 `submit`

- 类型面：`PromptDraftActions`（`:132–143`）只有 `captureInsertion` / `insertText` / `setDraft`；回执声明「5 条插入/覆盖用例各断言 `submits()===0`」经核为 `:823`、`:858`、`:879`、`:908`、`:933` 五处。
- 替身面：`makeComposer()` 的写入面类型是 `PromptDraftActions & { submit(): void }`（`prompt-hub-panel.spec.tsx:118`、`:152–180`），`submit` 计数器独立于 `setDraft` 日志（`:177–179`），因此 `submits()===0` 不是「没调 `setDraft`」的替身说法。
- 其他口子排查：面板 `prompt-hub-panel.tsx` 的 import 面只有 react/react-dom、`KEY`、`PromptEntry` 类型、`PanelAnchor*` 类型、`resolveListState`、`PanelStateApi`、CSS；`src/client/behaviors/api.ts` 未被本票引入，面板内无 fetch、无宿主 `submit`、无自定义事件派发 → 「不发送消息」在调用面上无第二条路径。
- 宿主契约交叉核对（DSH 主线 `packages/client/ui-conversation/src/client/contract/input.ts:271–292`）：`captureInsertion(): TokenSpan`、`insertText(text, span): boolean`、`setDraft(text): void`、`submit(): void` 并存——即宿主面上确有 `submit`，面板与其只做结构子集，`submit` 不进面板类型是正确的隔离方式。`TokenSpan`（`contract/draft-editor.ts:8–12`）为 `{start, end, draftRev}`，与 `PromptInsertionSpan`（`:121–130`）逐字段同形，「结构兼容」成立；`insertText` 文档「draft changed or submission locked」正是重取 span 的语义依据。

### 4. 两种空态互斥 — 判定归 `filter.ts`、清除走 `panel-state`

- 判定单源：`const listState = resolveListState(entries, snapshot.filter)`（`prompt-hub-panel.tsx:420`），组件内不做 `entries.length`/匹配数的二次判断；`resolveListState`（`filter.ts:94–98`）先判零条给 `no-entries`，再判命中数给 `no-match`，二者是同一枚举的不同值，互斥由构造保证。
- 渲染为单条三元链（`:456–524`）：`no-match` → `prompt-hub-empty-no-match` + 「清除筛选」；`no-entries` → `prompt-hub-empty-no-entries`；否则列表。不存在同时挂两个空态的路径。
- 「清除筛选」走 `state.clearFilter()`（`:466`），不是本地 setState；用例 `:944–964` 断言点后 `state.getSnapshot().filter.query === ''`、`tags.length === 0`、列表恢复 1 行、空态消失、面板不关。
- 文案全取 `empty.*`：`KEY.emptyNoMatch → 'empty.noMatch'`（`i18n/index.ts:125`）、`KEY.emptyNoEntries → 'empty.noEntries'`（`:123`）；用例断言文本等于该键。
- 零条用例（`:966–975`）反向断言 `prompt-hub-empty-no-match` 与 `prompt-hub-clear-filter` 都不存在——互斥是**双向**断言的，不是单向。
- 变异 3（两态判反）使这两条同时转红（`impl-6.5-mut3.log`），证明用例咬住了判定方向。

### 5. 降级显式标记 — 只按 `source` 分支，数值比较已清空

- 形状：`PanelAnchorSource = 'measured' | 'css-var'`、`PanelAnchorRect.source` 必填（`panel-anchor.ts:57–72`）；`measure()` 实测路径自报 `measured`（`:120`）、降级链自报 `css-var`（`:112`）。
- `measure()` 返回 `null` 的归属：**不是第三种 `source`**，而是「连降级宽度都读不到」（卡宽变量与聊天内容宽变量都空），契约注释在 `:57`（`null` 则连降级宽度都没有）与 `:461` 的降级链末级对齐；`panel-anchor.spec.ts:205–221` 的原有用例仍钉住「全失败 → `null` 且不抛错」，本票新增用例 `:222–243` 钉住非空矩形必带标记。设计无第三种形态，两值 + `null` 的划分与 `design.md:461` 的三级链一一对应，无缺口。
- 面板侧只有一处形态判据：`if (rect === null || rect.source === 'css-var')`（`prompt-hub-panel.tsx:242`）；全文搜 `innerHeight` / `top ===` / `rect.top` 只剩 `:173`（读视口）与 `:264`（锚定态算 `bottom` 的几何用途），**没有任何位置数值参与形态判定**。
- 变异 ④ 双向证明有效：`impl-6.5-mut4.log` 同时转红「`css-var` 且 `top ≠ 视口高`」与「`measured` 且 `top == 视口高`」两条——前者证明「标记说不降级就不降级」不靠数值，后者证明「标记说实测就实测」不被数值误伤；改回隐式数值即失效，双向都咬住。恢复后 `RESTORED_RC=0`。
- 与 `tasks.md:341` 裁决的另半句一致：`null` 时面板按聊天内容区宽度渲染（`readChatContentWidth`）→ 缺失才退「视口宽 − 32」（`:243–249`），代码注释与实现在同一处说明，未见回到 6.2 的旧口径。

### 6. 边界与门禁

- 五处改动全部落在允许面：`client/panels/prompt-hub-panel_`（票面 `_Boundary`）+ 承接二明文要求的 `panel-anchor.ts` 契约同步（`tasks.md:341`「届时 `panel-anchor.ts` 契约同步」）+ 两处对应测试文件。
- 未顺手做 6.6（`entry-form` 未建、无表单/删除）、未做 6.7（未引入 `behaviors/api.ts`、无 fetch）、未做 7.x（未注册槽位、未改按钮）、未做 8.x；`prompt-hub-panel.module.css` 新增的只是列表行/动作/空态/提示/确认的静态样式。
- 三份 spec 文档零改动（`git status` 仅 5 个代码/测试文件 + 回执）。这是对的：承接裁决的登记属控制器职责（见核实点 1 末的待办）。
- 门禁四项与回执一致（本评审自跑前三项，全量读落盘）：`impl-6.5.log:32/38/40/42–44` 的 `RC=0` 与 `Found 0 warnings and 0 errors` 可复核。
- 四次变异各自独立、互不重叠，转红集合与变异意图一一对应（mut1 → 重取/回落两条；mut2 → 覆盖确认/取消两条；mut3 → 两空态两条；mut4 → 降级形态两条），每份日志都带 `RESTORED_RC=0`（各 1 处）。

## 四、发现

### Suggestion 1 — `notice` / `pendingOverwrite` 不随关闭复位（面板常驻态下会残留）
`prompt-hub-panel.tsx:300–302` 两个状态只增不减：`notice` 仅在回落路径写入（`:369`），`pendingOverwrite` 仅在展开确认（`:375`）与确认/取消（`:384`、`:521`）时写。面板关闭时走 `if (!snapshot.open) return null`，组件实例不卸载（`prompt-hub-panel.spec.tsx:512` 的「重开面板仍显示上次关键词」正是同一实例语义）。后果：回落一次后，用户按 Esc 关掉再打开面板，会看到上一轮的「已改为整段写入」提示（`role="status"` 还会读屏播报）；覆盖确认条同理，关掉再开会停在已展开态。建议在开合转真时（或每次动作入口）复位这两个状态，并补一条「关→开不残留提示/确认条」的用例。属本票引入的状态，不涉需求编号，故列 Suggestion；建议在 9.1 接线前消化。

### Suggestion 2 — 追加位置取宿主 caret；重取/回落沿用首次读到的草稿
- 票面机制是 `captureInsertion()` + `insertText()`，插入点即宿主捕获的光标位置（宿主 `insertText` 按 span 写入）。需求 3.1 说「追加到草稿末尾」，只有光标恰在末尾时才逐字成立；光标在草稿中段时内容会插在中段。这是 design 选定的机制（`design.md:232`、`receipt` 的「复用宿主纯文本草稿动作面」）而非本票偏离，但夹具把 caret 固定在末尾（`makeComposer` 初值 `initial.length`），用例覆盖不到该形态。建议把「光标在草稿中段点插入」列入 `9.1/9.3` 的人工可验证项。
- `appendEntry` 只读一次 `existing`（`:358`）并复用到重取与回落；若首次捕获后草稿被用户改动（正是 CAS 失败所表征的情形），分隔符仍按旧草稿是否为空决定，极端下会多/少一个换行。design 原文即「`setDraft(现有 + '\n' + 文本)`」，与落地一致，不构成偏离，仅记录边界。

### FYI 1 — 需求 2.2 的「点击标签」至今无 DOM 承载者（票外，需指派）
面板列表行只渲染标题 + 插入/覆盖两键（`prompt-hub-panel.tsx:470–524`），`rg 'entry.tags' src/client` = 0；`panel-state.toggleTag` 除测试外无调用方。6.4 只交纯过滤与判定（`tasks.md:191–193`+`:341`），本票票面只承接「列表项渲染 + 两种空态」，做标签 chips 反而越界（派发口径明确只许两块承接）。故**不判本票违约**，但需求 2.2 的 UI 面在 6.1–6.5 全落完之后仍无人认领，建议控制器在 9.1 前指给 6.6（同属面板/表单相邻面）或新增一票，否则 10.1 覆盖矩阵会在 2.2 上暴露空列。

### FYI 2 — 回落不关浮层的裁决待登记进 spec 文档
见核实点 1 末：请写进 `tasks.md` 的 Implementation Notes 或 `task-back/decisions.md`，与 6.4 裁决同体例（含理由与生效路径）。

### FYI 3 — 宿主契约已交叉验证，非仅凭回执
`TokenSpan`/`insertText` 返回值/`setDraft`「caret lands at the end」三项在 DSH 主线源码核实（`contract/draft-editor.ts:8–12`、`contract/input.ts:271–292`、`input/editor/runtime.ts:196–203`），面板对覆写后「光标落末尾」（需求 3.2）的依赖成立，不是夹具臆造。

## 五、裁决

**APPROVED**——四条插入/覆盖路径、两种互斥空态、降级显式标记全部落地且断言到草稿与光标；`submit` 在类型面与调用面双重封死；边界未越、三份 spec 未动；RED 断言级、四次变异独立且还原彻底、门禁四项可复核。回落路径不关浮层属有据的合理细化（design 的提示要求与票面的关闭要求在该分支相抵，提示只在面板内可见），成功与覆盖路径仍按票面关闭并回焦。两条 Suggestion 与一条票外 FYI 不构成接受阻断，其中「标签点击面无 DOM 承载者」请控制器在 9.1 前指派。
