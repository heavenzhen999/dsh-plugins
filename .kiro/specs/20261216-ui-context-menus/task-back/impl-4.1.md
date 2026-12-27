---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- 新增 `packages/dsh-git-worktree/src/client/components/menu/workspace-manage-menu-icon.tsx`：`WorkspaceManageMenuIcon` 复用宿主 `IconFolderOpenRegular`。
- 新增 `packages/dsh-git-worktree/src/client/components/menu/fork-entry-menu-icon.tsx`：`ForkEntryMenuIcon` 复用宿主 `IconBranchOutlineRegular`；按 `R-1-CL-VIEW-1/4` 将计划单文件拆为两个组件文件，无新增图标资源或 inline style。
- 新增 `packages/dsh-git-worktree/src/client/components/menu/context-menu-register.ts`：导出 `WORKSPACE_MANAGE_MENU_ICON_KEY` / `FORK_ENTRY_MENU_ICON_KEY`（`dsh-git-worktree.workspace-manage` / `dsh-git-worktree.fork`），`registerContextMenuIcons(slots)` 以单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, function* …)` 注册两个 key（循环内仅一个 `slots.register`），返回 disposer。
- `packages/dsh-git-worktree/src/client/behaviors/session-lookup.ts`：`fetchLookupPath(sessionId, signal?)` 将可选 `AbortSignal` 透传给 `fetch`；已取消 / 请求取消 / 响应后取消 / 失败均返回 `null` 不 reject；服务面 `pathOf(sessionId)` 行为不变。
- 新增 `tests/client/components/menu/context-menu-icons.spec.tsx`（2 条）与 `context-menu-register.spec.ts`（5 条），并在 `tests/client/behaviors/session-lookup.spec.ts` 补 S12–S15 取消用例；测试 stub 的两个宿主图标补 `data-testid` 以区分图标身份。
- 更新 `packages/dsh-plugin-shared/README.md` 中 `CONTEXT_MENU_ICON_SLOT` 导出使用方清单（消费包加 `dsh-git-worktree` 及两个导入文件）；整改轮对该 README 运行 oxfmt 重排整表列宽（内容不变）。
- 未改组合根接线 / 旧 DOM 注入 / 探针 / Toast / `tasks.md`，未创建提交。

## 证据明细

- RED：test RC=1；3 个文件失败 / 4 条用例失败。
- 终验 typecheck：RC=0，失败 0 条；test：RC=0（44 文件 / 905 条通过）。
- check-repo shared：RC=0，失败 0 条；slots：RC=1，仅 1 条 4.4 承接的汇合告警，无同槽重复注册违规；views：RC=0。
- 整改后复验（R2）：typecheck RC=0；test RC=0（44 文件 / 905 条通过）；check-repo shared RC=0；oxfmt --check（8 个 TS/TSX + `packages/dsh-plugin-shared/README.md`）RC=0；oxlint（8 个 TS/TSX）RC=0，失败 0 条。
- 完整命令与输出：`task-back/impl-4.1.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
