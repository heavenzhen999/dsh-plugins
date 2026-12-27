---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- `packages/dsh-plugin-shared/src/client/index.ts` 新增导出 `CONTEXT_MENU_ICON_SLOT` 与上下文菜单窄契约的九个类型（仅 `export type`），未删除既有 `menu-cell` 三项导出与 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`。
- 新增 `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`，从 client 入口验证槽名常量取值与窄契约类型可用性（先写测试并保留 RED）。
- `packages/dsh-plugin-shared/README.md` 导出使用方清单的 `CONTEXT_MENU_ICON_SLOT` 行按当前实际导入改登为「无」（两消费包尚未在 3.1 / 4.1 导入）。
- 临时探针验证两消费包仅经 `@heavenzhen999/dsh-plugin-shared/client` 导入新类型与槽名常量可通过各自包类型检查（探针已删除，未改消费包）。
- 未改 `tasks.md`，未创建提交。

## 证据明细

- typecheck：RC=0，失败 0 条；test：RED RC=1、失败 2 条，GREEN RC=0、失败 0 条（24 个测试文件、333 条用例）；check-repo shared：RC=0，失败 0 条；完整日志 `task-back/impl-2.3.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
