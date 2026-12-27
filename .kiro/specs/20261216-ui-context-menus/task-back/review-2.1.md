---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.log
---

## 变更摘要
- 实现面仅新增 `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`（67 行，全部为 `interface` / `type` 导出）。
- 类型面覆盖任务要求：贡献、动作、图标、可选服务读取面，以及 `workspace` / `sessionHeader` 两种目标值形状。
- 已逐项对照宿主 `ui-context-menu` 的 `MenuAction` / `MenuContribution` / `ContextMenus` / `ContextMenuIcon` 与 `ui-workspace`、`ui-conversation` 的目标值声明：字段名、可选性与返回形态一致；只保留本特性所需成员。
- 未改共享包 `src/client/index.ts`、`slot-names.ts`、`menu-cell.ts`；未新增运行时值导出；无 `any` / `as never` / 占位标记。
- 独立复跑：typecheck RC=0；test RC=0（23 files / 330 tests）；oxlint RC=0；oxfmt --check RC=0。
- 评审结论：APPROVED。

## 证据明细
- 真实 diff：`git status --porcelain` 显示实现面仅新增 `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`；`git diff` 仅含 `.kiro/steering/roadmap.md`（非本任务改动），共享包 client 入口与既有导出零改动。
- 宿主契约对照：`~/Workspaces/deepseek-harness/packages/client/ui-context-menu/src/client/types.ts` 的 `ContextMenuIcon`（`key`/`src?`）、`MenuAction`（`id`/`label`/`icon?`/`disabled?`/`separatorBefore?`/`failureLabel?`/`run?`）、`MenuContribution`（`id`/`target`/`order`/`observe?`/`resolve(target, signal)`）与 `ContextMenus.notify`/`register` 均在窄契约中逐项对应；目标值 `workspace`（`workspaceId`/`path`/`displayTitle`）与 `sessionHeader`（`sessionId`）字段一致，按 design 以 `string` 表达（design.md:325 明确）。
- 可观察快照面 `ContextMenuObservableSnapshot` 与宿主 `@deepseek-ai/dsh-client-store` 的 `ObservableSnapshot`（`getSnapshot`/`subscribe`）结构一致。
- 机械验证（`task-back/review-2.1.log`）：`pnpm -C packages/dsh-plugin-shared typecheck` RC=0；`pnpm -C packages/dsh-plugin-shared test` RC=0（23 files / 330 tests，无新增失败）；`oxlint --deny-warnings` 对新增文件 RC=0；`oxfmt --check` RC=0。
- 禁用模式检索：新增文件无 `TODO`/`FIXME`/`HACK`/`XXX`/`TBD`、无 `any`、无 `as never`、无密钥。
- 边界与说明：本任务边界 `SharedContextMenuContract` 内；公开入口导出与消费包「仅经类型导入」的验证按任务约束留待 2.3（tasks.md:17、30）。RED 阶段对纯类型任务不适用。
- 评审者回执：model=deepseek-v4.1-flash；reasoning_effort 未随派发提供。
