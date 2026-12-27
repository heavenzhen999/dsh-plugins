---
STATUS: DONE
TASK: 2.4
RC: 1
EVIDENCE: task-back/impl-2.4.log
---

## 变更摘要

- 面板删除确认改由 `DeleteConfirmModal`（宿主 `Modal` headless）承载：删掉自绘遮罩/弹窗 JSX 与 `.modalBackdrop`/`.modal`/`.modalText`/`.modalActions` 四条旧样式，面板不再自绘 `aria-modal="true"` 的 dialog 节点。
- 打开前 `requestDelete` 先把焦点交给该行「删除」按钮（`deleteTriggerRef` 记录并聚焦），宿主 `Modal` 据此把它记为原焦点、关闭时还原；删掉 `deleteCancelRef` 与「打开即 focus 取消」的自绘落焦。
- `handleKeyDown` 在 `pendingDelete !== null` 时立即返回且不 `preventDefault()`：Esc/Tab 整段让给宿主 `useModalLayer`；`pendingDelete === null` 时仍是 Esc 关浮层 + Tab 循环。
- document 外点监听加两道闸：`pendingDeleteRef` 非空时挂起（弹窗内点击不误判外点）；`suppressOutsideCloseRef` 同步置位放行「关掉弹窗的同一次 click」，标记在 `setTimeout(0)` 复位，故弹窗关闭后下一次外点照常关浮层。
- `cancelDelete`/`confirmDelete` 只清 `pendingDelete` 并置抑制标记（焦点还原归宿主）；确认后的会话删除、失败提示位、覆盖与删除互斥不变。
- `delete-confirm-modal.module.css` 的 `.dialog` 写成 `.dialog.dialog`：宿主把自身 `.dialog` 与本组件类名合到同一节点且特异度相同，双写类名让卡片几何不取决于样式注入顺序。
- 面板 spec 删除 2 条自绘弹窗用例、改写并新增 10 条宿主 Modal 用例：role/ARIA/可读名、按钮顺序与文案、默认落焦取消、Tab 留弹窗、Esc 两段、遮罩取消、弹窗内点击、下一次外点恢复、确认失败提示 + 焦点回按钮、覆盖/删除互斥。
- 未改 launcher、register、client/index、锚点模块、其它模块与 `tasks.md`；未创建提交。

## 证据明细

- test：RC=1；599 例中 597 通过，2 条失败为既有 `tests/client/index.spec.ts` 装配面用例（与基线同两条，2.5/3.x 承接），本任务面板 spec 全绿。
- RED（实现前）：RC=1；599 例中本任务 4 条新用例失败（宿主 Modal 承载用例报 `expected div to be null`＝仍渲染自绘遮罩；Tab 归宿主用例焦点被面板循环拉回搜索框；两条遮罩用例找不到 `aria-hidden` 遮罩），另有 2 条既有失败。
- typecheck：RC=2；13 条错误全在既有中间态文件（`register.ts` 8、`client/index.ts` 5，3.1/3.2 承接），面板与删除确认 0 条。
- 格式/门禁：`oxfmt`、`oxfmt --check`、`oxlint`（0 warnings / 0 errors）、`node scripts/check-repo.mjs imports tests styles faces views coordinates` 均 RC=0。
- 残留检索：`src` 对 `modalBackdrop|modalText|modalActions|prompt-hub-delete-modal|deleteCancelRef` 零命中；面板源码只剩自身的 `role="dialog"`/`aria-modal="false"`；面板 CSS 无 `.modal*` 残留。
- 全文日志：RED `task-back/impl-2.4.red.log`；GREEN `task-back/impl-2.4.log`；类型/格式/残留/check-repo `task-back/impl-2.4.gate.log`。

---

model: deepseek-v4.1-flash；reasoning_effort: high
