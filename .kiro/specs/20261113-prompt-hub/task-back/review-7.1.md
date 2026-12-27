---
STATUS: APPROVED
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.log
---

## 变更摘要

- VERDICT：APPROVED（整改第 1 轮）。上轮 5 条全部消化，均经独立取证；无阻断项，余下 2 条 Suggestion + 3 条 FYI。
- 改动面：`panels/prompt-hub-launcher.tsx`（回焦 A 案 + 会话标准 props 接线）、`panels/prompt-hub-panel.tsx`（**仅注释**，`git diff` 过滤注释行后为空）、`behaviors/panel-anchor.ts`（`CARD_SELECTOR` → 导出 `COMPOSER_CARD_SELECTOR`，2 处引用同步）、`tests/client/components/panels/prompt-hub-launcher.spec.tsx`（13 例）。规格面（`design.md:45`、`decisions.md`）改动属控制器，不计入被评审面。
- 自查实验由我独立复现：把 `prompt-hub-panel.tsx:389` 的 `onReturnFocus()` 调用摘成属性访问后 `RC=1`、6 例红（launcher 2 例 + panel 4 例），还原后 SHA-256 与改动前逐字一致（`RESTORED_MATCH=YES`）。焦点调用确被钉死。

## 证据明细

### 机械检查

| 项 | 结果 |
| --- | --- |
| 测试 | PASS（`impl-7.1.log:60 RC=0`，19 文件 / 604 用例，launcher 13 例；证据 mtime 14:27:42 晚于最后改动 14:27:28，未重跑） |
| 类型 | PASS（`impl-7.1.log.typecheck.log` → `RC=0`；另见 F-N1） |
| 占位标记 / 密钥 | CLEAN |
| 静态抽检 | 无 `§` / `design:<n>` / `R-x-` / `tasks.md:<n>` 命中；`src/client/**` 除 `i18n/` 外无中文字符串字面量（中文只在注释）；无新增依赖 |
| 边界 | WITHIN（带正当溢出，见 F-N2） |
| RED | VERIFIED（`impl-7.1-red.log` mtime 14:24:48 早于源码 14:26；294 行真实 vitest 输出，6 红 / 597 绿 = 603，与当时 12 例吻合；失败文本为真实 V8 消息 `TypeError: ctx.conversation?.input?.for(...)?.focus is not a function`，非改写产物） |

### 上轮 findings 的逐条核实

**F1（原 Critical，回焦调不存在的方法）→ 已修**
- `launcher.tsx:222-238`：`const focus = (host as FocusProbe | null | undefined)?.focus; if (typeof focus === 'function') focus.call(host); else focusComposerInput()`。`PromptHubFocusTarget` 已删，`for()` 返回 `unknown`，`FocusProbe` 只是能力探针（`focus?: unknown`），不构成自造契约。
- 与真实宿主一致：`SessionInput`（`0.1.1-rc.2`，`contract.d.ts:27-58`）无 `focus` → 走 `launcher.tsx:203-210` 的 DOM 回落（`[data-composer-card]` 内 `textarea, [contenteditable]`），`instanceof HTMLElement` 守卫后 `focus()`；卡片/元素/`document` 缺失一律 return。全文件已无「未证方法直接调用」写法。

**F2（回焦不可观察）→ 已修，且我亲手验证**
- 假宿主 `spec.tsx:155-165` 记录每次 `focus`（`hostFocusCalls`），`:326-351` 断言「挂载 0 → 打开 0 → Esc 1（带作用域）→ 再开再 Esc 2 → 触发按钮自关不增」，`:360/:371` 断言 `document.activeElement` 落到 composer textarea。
- 独立突变实验（我从备份还原）：摘掉调用 → `关闭浮层时把焦点还给宿主输入面…`、`宿主面没有 focus 时回落…` 与 panel 侧 4 例共 6 例变红，`MUT_RC=1`。删调用必红成立。

**F3（降级用例没钉真实失败面）→ 已修**
- 假宿主**默认**就是 rc.2 形状（`:155-165`：`for()` 返回 `{setDraft, submit}`，无 `focus`），并有 `input:'none'`、`scope:false`、`card:'none'`、`card:'empty'` 四条面 + 真实 `activeElement` 断言。

**F4（绕过 SessionStandardProps）→ 已修**
- `launcher.tsx:91-96` 定义 `PromptHubButtonProps`（`t` / `inputActions`），`:324-331` 以 `t={seat.t ?? shares.t}`、`inputActions={{...shares.inputActions, ...seat.inputActions}}` 接线；`:293-298` 断言框架 `t` 优先，`:415-435` 断言框架 `setDraft` 优先。未消费 `sessionId`（回焦已在 `inject(sessionId)` 绑定）/`useInput`（本票不订阅输入机）的理由写在 `:306-311`，成立——本包历来不引宿主对话包类型（同 spec 既有纪律），且需求面不需要。

**F5（RED 证据缺失）→ 已修**
- 日志真实存在且早于 GREEN 源码；自报的「标题与现行用例不完全一致」经核对属实且解释成立：RED 期 `缺会话作用域或输入面` 是一条，GREEN 期因两个假宿主各挂一张 `[data-composer-card]`、`querySelector` 只取第一张而拆成两条（现 `:393`/`:404`），603 + 净增 1 = 604 与两份日志自洽。判为**可接受的诚实差异**，非证据伪造。

### 新增非阻断 findings

- **F-N1 Suggestion｜typecheck 的 `RC=` 另立文件**：spec 的 Implementation Notes 要求 `RC=$?` 与命令输出写进同一份 `impl-<票号>.log`；本次 test 的 `RC=0` 在 `impl-7.1.log:60`，typecheck 的 `RC=0` 在 `impl-7.1.log.typecheck.log`。证据完整、可定位，不阻断；后续票按单一 log 形态落。
- **F-N2 Suggestion｜边界溢出未登记**：`behaviors/panel-anchor.ts`（导出一行常量）与 `panels/prompt-hub-panel.tsx`（注释）都在票面 `_Boundary: client/panels/prompt-hub-launcher_` 之外。理由充分（用户 A 案要求 selector 与面板定位同一真源；panel 原注释写着已被证伪的 `SessionInput.focus()`，留着就是假文档）、改动最小且无行为变化——**正当复用，不算漂移**；但请控制器把这两处登记进 `tasks.md` 7.1 边界或 `decisions.md`，免得后续复评重复质疑。
- **F-N3 FYI｜RED 日志无 `RC=` 行**：`impl-7.1-red.log` 末尾是 vitest 汇总（`Tests 6 failed | 597 passed`），`RC=1` 只出现在 `impl-7.1.md:22` 的引用块。诊断材料可接受，补一行更好。
- **F-N4 FYI｜`meta` 未设 `label`**：平台 list 条目支持 locale thunk 可读名（`dsh-client-ui-slots` `index.d.ts:369-373`）；本票以按钮 `aria-label`（框架 `t` 驱动）承载「名称走字典」，需求 9.4 满足。若 7.4/宿主需要条目可读名再补 thunk。
- **F-N5 FYI｜选区取首个匹配**：`focusComposerInput` 用 `querySelector('textarea, [contenteditable]')` 取卡片内第一个匹配元素；当前宿主卡片只有一个输入面。若将来卡片出现多个可聚焦面（附件编辑器等），需按 `data-*` 精化。可观察完成「关闭后焦点回输入框」已在真实契约形状下用例证明。

## 结论

上轮 5 条全部关闭，票面「注册元数据（name/id/order 经共享常量）、点击后浮层出现、关闭后焦点回到输入框」均有定义性用例；`panel-state` 同源、边界、语言与坐标纪律通过。余下为 Suggestion/FYI，不影响接受本任务。
