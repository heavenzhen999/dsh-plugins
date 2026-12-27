---
STATUS: DONE
TASK: 2.3
RC: 1
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- 面板几何只保留锚定形态：`panelPlacement(rect, viewport)` 在 `rect === null` 时返回 `null`，面板据此不渲染任何 portal 节点；删除 `viewport` 形态分支、`PlacementKind` 与 `chatContentWidth` 状态读取。
- 删除 `CHAT_CONTENT_WIDTH_VARIABLE`（`--dsh-chat-content-width`）、`readChatContentWidth` 与只服务兜底的 `WIDTH_CLEARANCE`；`data-panel-placement` 恒为 `anchor`。
- 打开落焦改为「几何到位后落一次」（`focusMovedRef`）：无几何时不渲染搜索框，几何恢复后补落焦，且缩放/滚动重算不把已移走的焦点抢回搜索框。
- 保留 portal 到 body、`role="dialog"`、`aria-modal="false"`、可读名、`maxHeight` 收口下的内容区内部滚动、Tab/Shift+Tab 循环、外点/再点按钮/Esc 关闭与列表/筛选/插入/覆盖/表单/空态/数据面降级行为。
- 面板 spec：锚点夹具去掉 `source`，删除 7 条视口兜底与 2 条来源标记用例，新增「锚点返回 null 不渲染且不抛错（订阅仍在）」「先无几何、后有有效矩形即按锚点渲染并落焦搜索框」两例；其余几何/焦点/关闭/回归用例保留。
- 未改 CSS：面板样式里没有与兜底形态相关的规则（几何全在行内写入），旧自绘弹窗样式归 2.4；未改 launcher、register、client/index、锚点模块与 `tasks.md`，未创建提交。

## 证据明细

- test：RC=1；593 例中 591 通过，2 条失败为既有 `tests/client/index.spec.ts` 装配面用例（与改动前基线同两条，2.5/3.x 承接）；本任务面板 spec 全绿。
- RED（实现前）：RC=1；4 条失败，其中 2 条是本任务新增用例（`锚点返回 null 时不渲染浮层，也不抛错`、`先无几何、后有有效矩形…`），失败信息为旧实现仍渲染出 `data-prompt-hub-surface` 兜底节点。
- typecheck：RC=2；13 条错误全部在既有中间态文件（`register.ts` 8、`client/index.ts` 5，3.1/3.2 承接）；面板源码与面板 spec 0 条（改动前面板侧 10 条）。
- 格式/门禁：`oxfmt`、`oxfmt --check`、`oxlint`（0 warnings / 0 errors）、`node scripts/check-repo.mjs imports tests styles faces views coordinates` 均 RC=0；面板三文件对 `dsh-chat-content-width|composer-card` 零命中（RC=1）。
- 全文日志（BASELINE / RED / GREEN-1 / TYPECHECK / OXFMT / OXLINT / 残留检索 / CHECK-REPO / FINAL）：`task-back/impl-2.3.log`。

---

model: deepseek-v4.1-flash；reasoning_effort: high
