---
STATUS: APPROVED
TASK: 2.4
RC: 1
EVIDENCE: task-back/review-2.4.md
---

## 变更摘要

- 真实 diff 4 文件（`prompt-hub-panel.tsx` +39/−59、`prompt-hub-panel.module.css` +0/−36、`delete-confirm-modal.module.css` +5/−1、`prompt-hub-panel.spec.tsx` +161/−33），全在 `_Boundary: PromptHubPanel, DeleteConfirmModal` 内；未动 launcher/register/client-index/panel-anchor/其它模块/`tasks.md`；未提交。
- 删除确认改由 `<DeleteConfirmModal>`（宿主 `Modal` headless）承载：自绘 `modalBackdrop`/`modal`/`modalText`/`modalActions` 四条样式、`data-testid="prompt-hub-delete-modal"` 遮罩节点与 `deleteCancelRef` 全部删除；`aria-modal="true"`/`aria-label`/遮罩唯一来源变为宿主。
- `requestDelete` 先 `event.currentTarget.focus()` 再置 `pendingDelete`：核对真宿主 `useModalLayer` 在 open 的 layout effect 里 `previous = document.activeElement`，时序成立，焦点还原目标即该行删除按钮。
- `handleKeyDown` 在 `pendingDelete !== null` 时立即返回且不 `preventDefault()`；宿主 keydown 监听有 `event.defaultPrevented` 门，因此 Esc/Tab 归宿主、两段 Esc 顺序留住。
- 外点两道闸（`pendingDeleteRef` 期间挂起 + `suppressOutsideCloseRef` 同步置位 / `setTimeout(0)` 复位）双向可观测：遮罩点击不连带关面板、关弹窗后的下一次外点恢复关闭能力。
- 焦点还原不再由面板写：取消、Esc、确认失败三条路径的断言都是「activeElement == 触发删除按钮」，删除调用、失败提示位、条目保留均与旧流程一致。
- `.dialog.dialog` 提特异度：真宿主 `Modal` 用 `clsx(css$17.dialog, className)` 把宿主与插件类名合到同一节点，双写类名是必要且最小的修法；卡片几何取值与旧 `.modal` 逐项一致（max-width 320 / padding 12 / gap 10 / 边框圆角背景阴影同源 token）。
- 面板 spec 50→56 例（删 2 条自绘弹窗用例，新增 8 条、改写 2 条），面板 spec 全绿；全包 597/599，2 条红是既有 `tests/client/index.spec.ts` 装配面。
- 机械面：`oxfmt --check` RC=0、`oxlint` 0 warnings/0 errors、`check-repo imports tests styles faces views coordinates` RC=0；typecheck 13 条全在 `register.ts`/`client/index.ts`（3.1/3.2 承接），本任务文件 0 条。
- 非阻塞发现 4 条，见下方「发现」：互斥用例断言了 5.7 字面禁止的中间态、`deleteTriggerRef` 已成写后即读的死状态、`pendingDelete` 与 `pendingDeleteEntry` 分叉的键盘陷阱、`.dialog.dialog` 无测试守护。

## 证据明细

- 真实 diff：`git diff`（未提交）+ `git status --porcelain`＝4 个改动文件 + 未跟踪 `task-back/impl-2.4.md`，与实现者 FILES_CHANGED 一致，无夹带。
- test：`pnpm -C packages/dsh-prompt-hub test` → RC=1，`Test Files 1 failed | 26 passed`、`Tests 2 failed | 597 passed (599)`；失败仅 `tests/client/index.spec.ts` 两条（`非空草稿点「覆盖」先要确认…`、`追加时草稿非空则以换行分隔`），栈在 `prompt-hub-launcher.tsx:45` 的 `trigger.current`（`Cannot set properties of undefined`），属 launcher/register 中间态，本任务未触碰这两文件，非本任务引入；`prompt-hub-panel.spec.tsx` 与 `delete-confirm-modal.spec.tsx` 0 失败。
- 归因复核：RED 日志 `task-back/impl-2.4.red.log` 记录 `6 failed | 593 passed`，其中 4 条为本任务新增（宿主 Modal 承载、Tab 归宿主、两条遮罩用例），另 2 条即上述 index.spec，可证红点先于实现存在。
- typecheck：`pnpm -C packages/dsh-prompt-hub typecheck` → RC=2；逐条核对 13 条错误分布为 `client/index.ts` 5 + `panels/register.ts` 8，全部是 launcher 导出收缩的承接面（`PromptHubInputFacade`/`resolveReturnFocus` 等），面板与删除确认两模块 0 条。
- 静态检查：`npx oxfmt --check`（4 个改动文件）RC=0；`npx oxlint src/client/panels tests/client/components/panels/prompt-hub-panel.spec.tsx` → 0 warnings / 0 errors；`node scripts/check-repo.mjs imports tests styles faces views coordinates` → RC=0，扫描 6 段 / 9 包。
- 残留检索：`src` 对 `modalBackdrop|modalText|modalActions|prompt-hub-delete-modal|deleteCancelRef` 零命中（唯一命中是解释性注释里的「自绘」二字，非节点或标识）；`prompt-hub-panel.module.css` 无 `.modal*` 规则；测试里仅剩两处 `expect(byTestId('prompt-hub-delete-modal')).toBeNull()` 的否定断言。占位标记 TBD/TODO/FIXME/HACK/XXX 零命中；改动文件无密钥（命中项全是注释里的 design token 字样）。
- 宿主契约核对（非以替身为准）：`@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `Modal` 实现在同一节点上 `className: clsx(css$17.dialog, className)`，遮罩为 `aria-hidden="true"` 且 `onClick: onClose`；`useModalLayer` 捕获 `previous = document.activeElement`、`data-modal-autofocus` 决定初始焦点、keydown 前有 `event.defaultPrevented` 门、关闭时 `previous.isConnected` 才回焦。实现与替身的三处关键语义（默认落焦取消、Esc 让渡、回焦触发按钮）在真包上可成立。
- requirements 一致性：5.1 由「宿主 dialog 承载 + 自绘遮罩标识为 null + 遮罩不在面板/条目行内」用例承载；5.2 由「默认落焦取消而非删除」+「Tab/Shift+Tab 环路不逃回搜索框」承载；5.3 由「Esc 只收弹窗、面板仍开、第二次 Esc 关面板并 onReturnFocus 一次」承载；5.4 由「点遮罩＝取消、不删、不关面板」承载；5.5 由取消/ Esc / 确认失败三条 `activeElement === trigger` 断言承载；5.6 由「确认后才调 deleteEntry、失败落 `prompt-hub-notice` 可读键」承载；5.7 由「开删除弹窗即收起覆盖确认条」承载（见发现 1 的口径说明）；4.1–4.4 由未改动的落焦/Tab/外点/关闭用例回归（面板 spec 其余 47 例全绿）。
- design 一致性：与 design.md:471（`pendingDelete !== null` 立即返回、不 `preventDefault`）、:472（外点挂起 + 同步抑制标记 + 宏任务复位）、:473（requestDelete 顺序、`pendingDeleteEntry` 现查、渲染形态）、:474（`cancelDelete` 只清态、`confirmDelete` 先清态再调 `deleteEntry`）、:500–513（`DeleteConfirmModal` 渲染契约、`data-modal-autofocus` 在取消上、按钮顺序）逐条对应；Data Models 未变（无新持久化/模型）；Testing Strategy「DeleteConfirmModal 与面板删除流」条目被 10 条用例覆盖。
- 边界审计：无跨边界写入；未把 2.5 的槽接线、3.x 的 register/client-index 收口提前做；`.dialog.dialog` 虽不在 design「Modified Files」逐条清单中，但属 `DeleteConfirmModal` 自有样式模块、由本任务的宿主合类事实触发，未越界。
- RED 有效性：RED 轮真正翻红的 4 条正是钉住新契约的用例；其余 6 条是行为保持类用例（旧自绘弹窗同样能过），属预期，不算 RED 造假。
- 发现 1（Suggestion，测试口径）：`prompt-hub-panel.spec.tsx:1174` 的互斥用例先开删除弹窗、再点「覆盖」并断言 `prompt-hub-overwrite-confirm` 非空（:1178），这恰好断言了 requirement 5.7 字面禁止的「两者同时展开」中间态；真宿主靠遮罩挡住该指针路径故不可达，替身不镜像。建议改为「先展开覆盖确认、再点删除」，既守住 `setPendingOverwrite(null)` 又不给未来的面板级守卫（`pendingDelete` 非空时忽略覆盖）制造反向约束。
- 发现 2（Suggestion，死状态）：`prompt-hub-panel.tsx:207/324–325` 的 `deleteTriggerRef` 现在只在赋值后立即 `.focus()` 一次、再无其它读取，等价于 `trigger?.focus()`；可删 ref 或保留注释说明它是宿主回焦目标的显式记录。
- 发现 3（FYI，设计既定后果）：`pendingDelete !== null` 与 `pendingDeleteEntry !== null` 是两个判据（:357 vs :615）。当条目被共享库的其它会话删除时，`pendingDeleteEntry` 变 null 使弹窗不渲染，但 `pendingDelete` 仍在 → 面板键盘让渡与外点挂起永久生效，直到点触发按钮。design:473 明确「按当前 entries 现查」，实现未擅自改判据，故不阻塞；若后续要收口，把 `handleKeyDown`/外点两处的让渡条件改成 `pendingDeleteEntry !== null` 即可。
- 发现 4（FYI）：`.dialog.dialog` 的提特异度是承载视觉的隐式契约（宿主样式注入顺序决定胜负），当前无任何测试或门禁守护；宿主若改用 `:where(.dialog)` 或在卡片节点再加类，情况会变。已就地注释说明，属可接受的最小修法。
- README/limits/版本面：本任务不涉及（7.5/8.x 由收口任务承接），未擅自改动，符合 `docs/规范维护.md` 6.4 的中间态口径。
- model: deepseek-v4.1-flash；reasoning_effort: 派发未显式指定（模型默认），会话内不可自证。
