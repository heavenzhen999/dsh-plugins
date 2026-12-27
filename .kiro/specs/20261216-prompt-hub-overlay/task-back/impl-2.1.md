---
STATUS: DONE
TASK: 2.1
RC: 1
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- `prompt-hub-launcher.tsx` 收缩为纯入口按钮：props 只有 `state` / `trigger` / `t`，导出 `PromptHubLauncherProps` 与 `PanelTriggerRef`；`PROMPT_HUB_BUTTON_ID` / `PROMPT_HUB_BUTTON_ORDER` 仍供注册助手消费。
- 按钮保留 `aria-haspopup="dialog"`、`aria-expanded`、`aria-label`、`data-testid="prompt-hub-launcher"`、既有图标与文案类；点击只 `state.setOpen(!snapshot.open)`。
- ref 回调挂载时写 `trigger.current`；卸载时仅当引用仍指向本按钮节点才清 `null`（另存节点记录比对，不越权清空他人引用）。
- 删除随面板迁走的草稿/表单/保存删除/锚点持有/回焦逻辑（`createPanelAnchor`、`PromptHubPanel`、`resolveReturnFocus`、composer 私有选择器与 `focusComposerInput`）。
- 测试重写为 9 例组件用例（按钮语义、点击切换、与浮层同源、触发引用写入/清理/仅清自身）+ 2 例源码残留用例（无草稿/锚点/回焦标记、无面板节点）。
- 未改 `register.ts`、`client/index.ts`、面板、锚点、状态与 `tasks.md`；未创建提交。

## 证据明细

- 包 test：`pnpm -C packages/dsh-prompt-hub test` → RC=1，581 passed / 2 failed；2 条均在 `tests/client/index.spec.ts`「装配面 · 草稿读面」（依赖 `register.ts` 注入 `trigger` 并由浮层槽渲染面板，归 2.5/3.1/3.2 承接）；`prompt-hub-launcher.spec.tsx` 9/9、`prompt-hub-launcher-source.spec.ts` 2/2 通过。
- typecheck：`pnpm -C packages/dsh-prompt-hub typecheck` → RC=2；`prompt-hub-launcher.tsx` 0 条（本任务已收口）；余 23 条：`prompt-hub-panel.tsx` 1 + `prompt-hub-panel.spec.tsx` 9（2.3 承接）、`register.ts` 8（3.1 承接）、`client/index.ts` 5（3.2 承接）。
- 格式与门禁：`oxfmt` / `oxfmt --check` / `oxlint`（0 warnings、0 errors）/ `node scripts/check-repo.mjs packages halves faces imports locales slots tests coordinates` 均 RC=0。
- 全文日志（RED 9 条失败 + GREEN 各段）：`task-back/impl-2.1.log`。

---

model: deepseek-v4.1-flash；reasoning_effort: high
