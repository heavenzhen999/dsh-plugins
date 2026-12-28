---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- `context-menu.ts`：新增 `SessionMenuTarget { sessionId, displayTitle }`；`ContextMenuTargetMapLike` 增加必填 `session`（保留 `workspace` / `sessionHeader` 原形状）；`ContextMenuAction` 增加可选 `children?: readonly ContextMenuAction[]`，既有字段语义不变。
- `client/index.ts`：仅类型导出新增 `SessionMenuTarget`，未新增运行时导出。
- `client-entry.spec.ts`：显式目标映射补 `session` 并断言目标解析，工作区/会话头断言保留；新增子动作递归构造用例（父动作含嵌套 `children`）。
- 先改测试再实现：RED 为类型检查 8 个 TS 错误（缺 `SessionMenuTarget` 导出、映射无 `session`、动作无 `children`），GREEN 后共享包测试/类型检查与 `dsh-git-worktree` 类型检查均通过。
- 未改 `tasks.md`、未创建提交、未越出允许改动文件范围。

## 证据明细

- RED 命令：`pnpm -C packages/dsh-plugin-shared typecheck`
  - 结果：RC=2，失败 8 个类型错误（TS2305 缺 `SessionMenuTarget` 导出；TS2353 映射无 `session`；TS2322 `'session'` 非目标种类；TS2353/TS2339 `ContextMenuAction` 无 `children`；TS7006 隐式 any）。
- RED 命令：`pnpm -C packages/dsh-plugin-shared test --maxWorkers=1`
  - 结果：RC=0，323 通过（纯类型导入在 vitest 运行时被擦除，测试本身不报错；RED 判据以类型检查失败为准）。
- GREEN 命令：`pnpm -C packages/dsh-plugin-shared typecheck`
  - 结果：RC=0，失败数 0。
- GREEN 命令：`pnpm -C packages/dsh-plugin-shared test --maxWorkers=1`
  - 结果：RC=0，Test Files 22 passed，Tests 323 passed，失败数 0（`client-entry.spec.ts` 6 个用例）。
- GREEN 命令：`pnpm -C packages/dsh-git-worktree typecheck`
  - 结果：RC=0，既有消费包无需改动即可编译。
- 完整命令输出：`task-back/impl-1.2.log`。
- 变更文件：`packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`、`packages/dsh-plugin-shared/src/client/index.ts`、`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`。
