---
STATUS: APPROVED
TASK: 2.1
RC: 1
EVIDENCE: task-back/review-2.1.log
---

## 变更摘要

1. 结论 APPROVED。`RC: 1` 指全包 `pnpm -C packages/dsh-prompt-hub test` 的退出码（2 failed 全在 `tests/client/index.spec.ts`「装配面 · 草稿读面」，归 2.5/3.1/3.2）；本任务模块级验收 11/11 绿，口径见「中间态口径」。
2. 改动面 3 个文件 + 回执：`src/client/components/panels/prompt-hub-launcher.tsx`（+59 / −195，净收缩为纯按钮）、`tests/client/components/panels/prompt-hub-launcher.spec.tsx`（重写为 9 例）、新增 `tests/client/components/panels/prompt-hub-launcher-source.spec.ts`（2 例静态守卫）；未动 `register.ts`、`client/index.ts`、`prompt-hub-panel*`、`panel-anchor*`、`panel-state*`、`tasks.md`，未提交。
3. props 精确收缩为 `{ state, trigger, t? }`，与 design:419–424 声明逐字一致；`aria-haspopup="dialog"`、`aria-expanded={snapshot.open}`、`aria-label`、`data-testid="prompt-hub-launcher"`、`css.launcher`/`css.icon`/`css.label` 与既有 svg 图标全部保留（design:426）。
4. ref 回调挂载写 `trigger.current`；卸载以 `written` 记录的原节点做归属比对，仅当 `trigger.current === previous` 才清空（launcher.tsx:41–54，design:427 逐字落地）。点击只 `state.setOpen(!snapshot.open)`。
5. 随面板迁走的能力全删且无残留：`createPanelAnchor`、`PromptHubPanel`、`resolveReturnFocus`、`focusComposerInput`、`COMPOSER_CARD_SELECTOR`、`readDraft`、`inputActions`、`onReturnFocus`、`PromptHubLauncherShares`（design:172、428）。
6. 红面归因（自跑复核，23 条 typecheck 错误）：`prompt-hub-launcher.tsx` **0 条**；`register.ts` 8（5 个已删导出 + 3 个 any 连带）、`client/index.ts` 5（已删导出）、`prompt-hub-panel.spec.tsx` 9 + `prompt-hub-panel.tsx` 1（`PanelAnchorRect.source`，1.4 的删除面，2.3 承接）——本任务边界内零红。
7. 2 条 test 红不属本任务：两条用例先点按钮、再取 `prompt-hub-entry-overwrite/insert` 面板节点；先红于 launcher.tsx:45（旧 `register.ts` 未注入 `trigger` 时 mount 抛 `Cannot set properties of undefined`），再红于「无浮层槽渲染面板」——3.1 注入 `trigger` + 2.5 浮层槽 + 3.2 装配缺一不可，归因成立。
8. 自跑门禁：`oxfmt --check` RC=0、`oxlint` RC=0（0 warnings / 0 errors，119 rules）、`node scripts/check-repo.mjs packages halves faces imports locales slots tests coordinates` RC=0；三份改动文件占位标记与密钥检索零命中。
9. RED 可核：`impl-2.1.log` 首段实现前 `Tests 9 failed | 574 passed (583)`（新按钮 9 例中 8 红、源码守卫 1 红），实现后 11/11 绿，同一组用例前后对照成立，测试具备可失败性。
10. 观察（不阻断，Suggestion）：`PanelTriggerRef` 现定义在 `prompt-hub-launcher.tsx`，而 design:307–309 把它与 `PanelSession` 并列在装配层 Service Interface（后者 design:328 明确落 `client/index.ts`）；3.2 宜在 `client/index.ts` 定义或 re-export 收敛，免 3.1 起 `register.ts` 长期从 `.tsx` 取该类型。

## 证据明细

### 自跑命令（本次评审独立执行，日志 `task-back/review-2.1.log`）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-prompt-hub test` | RC=1，`Test Files 1 failed \| 25 passed (26)`、`Tests 2 failed \| 581 passed (583)`；`prompt-hub-launcher.spec.tsx` 9/9 ✓、`prompt-hub-launcher-source.spec.ts` 2/2 ✓ |
| `pnpm -C packages/dsh-prompt-hub typecheck` | RC=2，23 条 `error TS`：`register.ts` 8、`client/index.ts` 5、`prompt-hub-panel.spec.tsx` 9、`prompt-hub-panel.tsx` 1；launcher 0 条 |
| `oxfmt --check`（3 个改动文件） | RC=0，All matched files use the correct format |
| `oxlint`（3 个改动文件） | RC=0，0 warnings / 0 errors |
| `node scripts/check-repo.mjs packages halves faces imports locales slots tests coordinates` | RC=0（扫描 8 段 / 9 包） |
| 占位标记 `/TBD\|TODO\|FIXME\|HACK\|XXX/`、密钥模式（3 文件） | 零命中 |
| `git status --porcelain` / `git diff --stat HEAD` | 仅 2 改 + 1 新测试 + `task-back/impl-2.1.md`；无其它路径 |

### 真实 diff 与源码核对

- `prompt-hub-launcher.tsx`（85 行）：`PromptHubLauncherProps` 只有 `state` / `trigger` / `t?`（第 22–30 行），无 `entries`、`degraded`、`inputActions`、`readDraft`、`anchor`、`saveEntry`、`deleteEntry`、`onReturnFocus`；渲染体只一个 `<button>` 加 svg/label（第 56–84 行），无 `PromptHubPanel`、无 fragment 包裹。
- 触发引用：`written` ref 记录挂载节点（第 39、44–45 行）；卸载分支（第 48–51 行）先取出 `previous` 再置空 `written`，仅在 `trigger.current === previous` 时清 `null`——「仍指向自身才清理」是可判定的两步比较，而非无条件清空。
- 文案：`t = identityTranslate`（缺省回键，`register.ts` 的 `seat.t ?? shares.t` 兜底路径不变）；`KEY.panelLauncherLabel` 仍走字典。
- 删除项交叉核对：全仓 `rg` 该文件，`data-composer-card`、`querySelector`、`createPanelAnchor`、`useState`（原锚点持有）、`PromptDraftIntake`、`composeDraftActions` 零命中；旧导入的 `CONVERSATION_INPUT_LEFT_SLOT` / `NS` 也已退出本模块（槽名与 locale 归 `register.ts`）。
- 未越界核对：`register.ts`、`client/index.ts`、`prompt-hub-panel.tsx`、`panel-anchor.ts`、`panel-state.ts` 的 `git diff` 为空；新增文件只有测试。

### 测试判别力（逐个断言的失败条件）

- 「挂载时把按钮节点写进会话的触发引用」：不写 `trigger.current` 即红。
- 「卸载时清空触发引用」：卸载不清即红。
- 「卸载时只清理仍指向自身的触发引用」：改成无条件 `trigger.current = null` 即红——这正是本任务最容易写错的点，用例把它单独立项。
- 「点击只切换开放状态」：不调 `setOpen`、传反值或写别处状态即红。
- 「只渲染提示词按钮，不渲染面板」：把面板重新塞回按钮组件即红（`[role="dialog"]` 与 `[data-prompt-hub-surface]` 双查）。
- 「保留 aria-haspopup / aria-expanded / aria-label 与既有测试标识、图标与文案」：任一语义或类名丢失即红（含 `svg` 与 `textContent`）。
- 「按钮展开状态与浮层同源」：不订阅 `state` 或只读初值即红（外部 `setOpen` 后 `aria-expanded` 必须跟随）。
- 源码守卫 2 例：`PANEL_OWNED_MARKERS` 10 个标记（锚点/面板/草稿/动作/回焦/私有选择器）与面板节点语义，任何一项回流即红——对应「不读草稿/锚点/回焦」的静态判据，仓内已有 `clip-action-source.spec.ts` 同型先例。
- RED 对照：同一组 9+2 用例在旧实现上 9 红（`impl-2.1.log`），实现后全绿，非「事后补的通过」。

### 规格逐条比对

- requirements 1.1（点击按钮展开浮层）：本任务只承担按钮侧——点击写同一会话 `state.setOpen(true)` 并令 `aria-expanded` 翻真；展开几何与渲染由 PromptHubOverlay/Panel 承担（design:211）。测试第 105–116、136–147 行覆盖。
- requirements 3.3（按钮与浮层共享同一开放状态）：props 只有一份 `state`，无本地 `useState` 镜像；「状态从别处关闭时按钮同步收起」用例证明同源（第 149–161 行）。
- requirements 3.4（关闭时按钮同步收起，不影响其它会话）：收起由同一 `PanelStateApi` 写入驱动，组件不留本地开合副本；跨会话隔离归 `PanelSession`（1.5/3.2），组件侧无跨会话可变状态。
- requirements 4.3（再次点击按钮关闭且不改草稿）：重复点击 `setOpen(!open)` 来回切换，组件已无任何草稿面可写（第 136–147 行两轮点击）。
- requirements 7.2（开关挂摘不重启）：`PROMPT_HUB_BUTTON_ID` / `PROMPT_HUB_BUTTON_ORDER` 常量保留供 3.1 注册；卸载路径在 `trigger` 齐备时不抛错、只做归属清理——挂摘重开由 3.1/3.2 的槽注册承担。
- design:409–428：Intent、`PromptHubLauncherProps` 三字段、四条约束（aria 保留、ref 挂载写/卸载按归属清、点击只 `setOpen`、不渲染面板/不读草稿锚点/不回焦）全部对上；design:172 的移除清单（面板渲染、草稿/表单/删除面、锚点持有）逐项无残留。
- design「Testing Strategy」launcher 行（仅渲染按钮、`aria-expanded` 随状态、点击切换、写触发引用）：四条全有对应用例，另加卸载清理与源码守卫，超出但不越界。

### 中间态口径（本次裁决的核心）

- `_Boundary: PromptHubLauncher_` 之内零红：launcher 源码与两份 spec 的 typecheck / test 全绿；边界外红点逐条有承接任务——`register.ts` 的已删导出与 `trigger` 注入归 3.1，`client/index.ts` 的类型归 3.2，`PanelAnchorRect.source` 归 2.3（其 `_Depends: 1.4_` 已成立）。
- 2 条 `index.spec` 失败不可由本任务消掉：用例断言的是「点按钮后出现 `prompt-hub-entry-*` 面板并读写草稿」，而面板自 2.1 起按 design:172/428 不再由按钮渲染，必须等 2.5 浮层槽（`_Depends: 2.3_`）与 3.1/3.2 装配；2.1 若去改 `register.ts` / `index.spec.ts` 即越界，评审若据此驳回等于要求一次边界违约。与 `review-1.4.md` 的同一口径一致。
- `docs/规范维护.md` §6.4 只规定钩子绕过须在提交说明写明原因；本仓据此把「中间任务令包级门禁必红」处理为**有记录的中间态**。提交须 `git commit --no-verify` 并在说明点名 2.3/2.5/3.1/3.2 承接。
- **失效条件**：若 3.1、3.2、2.5 全部落地后 `index.spec.ts` 这两条仍红，本结论作废，须回 2.1 复查触发引用与按钮渲染契约。

### 观察项（不阻断）

1. `PanelTriggerRef` 归属待收敛：design:307–309 把该接口放在装配层 Service Interface 段（同段 `PanelSession` 由 design:328 指定落 `client/index.ts`），当前定义在 launcher（首个消费者）。3.1 的 `resolveReturnFocus(ctx, sessionId, trigger)` 与 3.2 的 `PanelSession` 都要引用它；建议 3.2 在 `client/index.ts` 定义并 re-export，`prompt-hub-launcher.tsx` 改为引用，避免共享类型长期寄生在 UI 组件文件（实现者已在 CONCERNS 自陈）。
2. 旧 `prompt-hub-launcher.spec.tsx` 的 12 例中，注册元数据/会话注入/`resolveReturnFocus`/草稿动词/disposer 等 8 例随 2.1 一并删除，按 3.1 任务文本「槽注册测试覆盖……」重建。删除是 props 收缩的必然结果，但回执未逐条列明「删了哪些、由谁接」；建议 3.1 回执显式对齐这份清单，防覆盖静默丢失（本任务已保留 id/order 常量断言，槽名断言属 register）。
3. 组件对 `trigger` 缺失不再容错（mount 即抛 `Cannot set properties of undefined`）：类型上是必然（props 必填），3.1 注入后不可达；仅提示 3.1 的 `inject` 必须无条件给 `trigger`，勿留可选分支。
4. 2 条 `index.spec` 失败的首红发生在 mount 阶段（launcher.tsx:45）而非仅卸载（:51），回执把机制描述为「依赖浮层槽渲染面板」略简；不影响归因，供 3.1 派发时精确指向。

### 回执元数据

model: deepseek-v4.1-flash；reasoning_effort: 本次派发未显式指定（继承宿主默认）。
