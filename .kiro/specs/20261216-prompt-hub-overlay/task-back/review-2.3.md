---
STATUS: APPROVED
TASK: 2.3
RC: 1
EVIDENCE: task-back/review-2.3.md
---

## 变更摘要

- 真实 diff 仅两文件（`prompt-hub-panel.tsx` +58/−84、`prompt-hub-panel.spec.tsx` −100/+48 量级），均在 `_Boundary: PromptHubPanel_` 内；未动 register/launcher/client-index/panel-anchor/CSS/tasks.md。
- 几何收敛为锚定单形态：`panelPlacement(rect, viewport)` 在 `rect === null` 返回 `null`，面板提前 `return null` 不挂 portal；`PlacementKind`、`viewport` 分支、`CHAT_CONTENT_WIDTH_VARIABLE`/`readChatContentWidth`/`WIDTH_CLEARANCE` 全部删除。
- 保留项逐条在位：body portal、`role="dialog"`、`aria-modal="false"`、可读名、`maxHeight` 收口后的 `.content` 内部滚动、Tab/Shift+Tab 循环、外点/再点按钮/Esc 关闭、列表/筛选/插入/覆盖/表单/空态/降级。
- 落焦改「几何到位后落一次」（`focusMovedRef`），是无几何不渲染后的必要补位，且有专项用例守护；未越界做 2.4（自绘删除弹窗与 Esc 让渡原样未动）。
- 面板 spec 全绿（50/50）；全包 2 条红为 `tests/client/index.spec.ts` 装配面用例（launcher `trigger.current` 未注入），在本次改动前的 RED 轮已同样为红，属 2.1/3.2 中间态，非本任务引入。
- typecheck 13 条错误全在 `register.ts`(8)/`client/index.ts`(5)，面板两文件 0 条；oxfmt/oxlint(0/0)/check-repo 8 段 RC=0。
- 私有兜底链零残留：源码与测试对 `--dsh-chat-content-width`、`composer-card`、`css-var`、`WIDTH_CLEARANCE`、`data-panel-placement="viewport"` 均零命中；CSS 无兜底形态规则（几何全行内）。
- RED 证据可核：新增两例实现前失败于 `expected <div data-prompt-hub-surface …> to be null`（impl-2.3.log:587/644），实现后转绿。

## 证据明细

- 真实 diff：`git diff HEAD`（未提交，符合「不提交」）；`git status --porcelain` 仅两个改动文件 + 未跟踪 `task-back/impl-2.3.md`。
- test：`pnpm -C packages/dsh-prompt-hub test` → RC=1，`Tests 2 failed | 591 passed (593)`；失败仅 `tests/client/index.spec.ts` 两条（`非空草稿点「覆盖」先要确认…`、`追加时草稿非空则以换行分隔`），栈在 `prompt-hub-launcher.tsx:45/51` 的 `trigger.current`，与面板几何无调用关系；`tests/client/components/panels/prompt-hub-panel.spec.tsx (50 tests)` 通过。
- 归因复核：实现前 RED 轮 `impl-2.3.log` 记录 `4 failed | 589 passed`，其中 2 条正是上述 index.spec 用例（面板两文件当轮未改），可证非本任务引入；`task-back/baseline.log` 的 check:all 9 项通过为 2.1 之前状态。
- typecheck：`pnpm -C packages/dsh-prompt-hub typecheck` → RC=2；错误分布 `register.ts` 8 条、`client/index.ts` 5 条（3.1/3.2 承接），面板源码/spec 0 条。
- 静态检查：`oxfmt --check` 两文件 RC=0；`oxlint` 0 warnings / 0 errors；`node scripts/check-repo.mjs imports tests styles faces views coordinates locales slots` → RC=0（8 段）。
- 残留检索：`rg` 全仓（排除 node_modules）对 `WIDTH_CLEARANCE|readChatContentWidth|CHAT_CONTENT_WIDTH_VARIABLE` 零命中；`prompt-hub-panel.module.css` 无 `data-panel-placement`/`100vw`/`calc(100vw - 32px)` 规则；占位标记 TBD/TODO/FIXME/HACK/XXX 零命中；无新增密钥。
- 行为回归（spec 用例名核对）：portal 出口与对话框语义 3 例、开合 1 例、几何贴合/跟随/内部滚动 4 例、无几何与极端矩形 6 例、筛选 2 例、焦点与关闭语义 7 例、插入/覆盖 6 例、空态 2 例、动作行与删除 5 例、标签 chip 2 例、降级 3 例、表单 5 例，全部通过。
- requirements 一致性：1.1/1.2/1.3 由「锚定 + 订阅重绘」用例承载（宽度 ≤2px、推新矩形跟随）；1.4 由 `maxHeight` + `.content{overflow-y:auto}` 用例承载；1.5 由 body portal + `role="dialog"`/`aria-modal="false"`/可读名用例承载；2.3 由「null 不渲染不抛错 + 恢复后按锚点渲染」两例承载。
- design 一致性：与 design.md:469（`panelPlacement(rect, viewport)`、`null` 语义、移除变量与 `source` 分支）、:548（Error Strategy：不渲染不抛错、订阅恢复重绘）、:567（Testing Strategy 面板条目）逐条对应；Data Models 未受影响。
- 边界审计：无跨边界依赖或共享所有权新增；未把 2.4 的 Modal/键盘让渡提前做；未多删面板样式（CSS 本无兜底规则，旧自绘弹窗样式按设计留 2.4）。
- FYI（非阻塞）：几何失效期间面板整体不渲染，Esc/外点关闭此时无监听、焦点可能落 body；这是 design 无几何分支的既定后果，浮层组装面由 2.5 覆盖。
- model: deepseek-v4.1-flash；reasoning_effort: 派发未显式指定（模型默认）。
