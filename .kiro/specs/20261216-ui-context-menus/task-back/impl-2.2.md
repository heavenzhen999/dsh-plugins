---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 新增 `CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon' as const` 并导出；文件头条数说明同步为 11 条（旧伪槽待 5.1 删除后回到 10 条）。
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts` 新增新常量钉值用例，并将其纳入两两不同断言（11 条）。
- `packages/dsh-plugin-shared/README.md` 导出使用方清单新增 `CONTEXT_MENU_ICON_SLOT` 行，按最终消费方登记 `dsh-open-in-editor`、`dsh-git-worktree`。
- 未删除旧伪槽常量与 `menu-cell`，未改共享包 client 入口，未改 `tasks.md`，未创建提交。
- README 新常量行经 `npx oxfmt` 对齐三列宽度（内容不变）；`fmt:check`、共享包 typecheck 与 test 均通过。

## 证据明细

- fmt:check：RC=0，失败 0 条；typecheck：RC=0，失败 0 条；test：RED 失败 1 条（RC=1），GREEN RC=0，失败 0 条（23 个测试文件、331 条用例）；完整日志 `task-back/impl-2.2.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
