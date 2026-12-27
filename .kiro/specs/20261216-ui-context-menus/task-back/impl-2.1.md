---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- 新增 `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`，只含类型导出：`WorkspaceMenuTarget`、`SessionHeaderMenuTarget`、`ContextMenuTargetMapLike`、`ContextMenuTargetKind`、`ContextMenuIcon`、`ContextMenuAction`、`ContextMenuObservableSnapshot`、`ContextMenuContribution`、`ContextMenusLike`。
- 贡献、动作、图标与服务读取面按宿主 `ctx.contextMenus` 契约逐项对齐；未使用 `any` 或 `as never`。
- 未改共享包 client 入口、未新增运行时值导出、未触碰 `menu-cell` 与伪槽导出；公开入口导出与消费包类型导入由 2.3 收口。
- 共享包 typecheck 与 test 均通过。

## 证据明细

- typecheck：RC=0，失败 0 条；test：RC=0，失败 0 条（23 个测试文件、330 条用例）；完整日志 `task-back/impl-2.1.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
