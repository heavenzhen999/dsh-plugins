---
STATUS: DONE
TASK: 1.5
RC: 1
EVIDENCE: task-back/impl-1.5.log
---

## 变更摘要

- `panel-state.ts` 拆出共享库 `createPanelLibrary()`：`read` / `subscribe` / `write` 管理 `{ entries, degraded }`，写入按引用相等去重，内容不变不通知。
- 新增 `createSessionPanelState(library)`：`open` / `filter` / `form` 归会话私有，快照按会话 UI 状态投影库当前值；`setEntries` 委托库写入；库写入重投影后通知本会话订阅者。
- `createPanelState()` 改为「私有库 + 会话状态」的薄封装，`PanelStateApi` 六个写入动作与「`setOpen(false)` 清表单」语义保持不变。
- 测试新增 12 例：两会话 `open/query/tags/form` 互不影响、库写入被两会话同时读到且各通知一次、会话 `setEntries` 委托库写入、会话筛选变化不外溢、关闭清表单、独立状态不共享写面。
- 未改装配面、面板/按钮组件与其它模块，未改 `tasks.md`，未创建提交；状态模块仍不导入界面层类型（无 `.tsx` 引用）。

## 证据明细

- 状态测试：`tests/client/behaviors/panel-state.spec.ts` 25 例全过。
- 包 test：RC=1，582 passed / 3 failed；3 条全在 `tests/client/components/panels/prompt-hub-launcher.spec.tsx` 的 DOM 回焦用例（任务 1.4 遗留，由 2.1 承接，非本任务引入）。
- typecheck：RC=2，11 条错误，全部落在 `prompt-hub-launcher.tsx`（2.1 承接）、`prompt-hub-panel.tsx` 与 `prompt-hub-panel.spec.tsx`（2.3 承接）；本任务两个文件零错误。
- 格式与门禁：`oxfmt` / `oxfmt --check` / `oxlint`（0 warnings、0 errors）/ `node scripts/check-repo.mjs imports slots faces coordinates tests` 均 RC=0。
- 全文日志：`task-back/impl-1.5.log`（BASELINE / RED / GREEN / FINAL / oxfmt / oxlint / check-repo 各段）。

---

model: deepseek-v4.1-flash；reasoning_effort: high
