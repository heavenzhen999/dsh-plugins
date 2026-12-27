---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`：在既有 11 条表尾追加 `CONVERSATION_HERO_OPTIONS_SLOT = 'conversation.hero.options'` 与 `SHELL_OVERLAY_SLOT = 'shell.overlay'`，最终 13 条；前置 11 条（含 `CONTEXT_MENU_ICON_SLOT`、`CONVERSATION_INPUT_OVERLAY_SLOT`）内容与顺序未动，仅把模块首部「11 条」改为「13 条」。
- `packages/dsh-plugin-shared/src/client/index.ts`：槽名 re-export 列表加入两常量，既有导出全部保留；上方注释按 1 + 12 条口径同步。
- `tests/client/contracts/slot-names.spec.ts`：新增两常量取值断言，唯一性断言与导出面断言由 11 条改为 13 条并纳入两新常量。
- `tests/client/contracts/client-entry.spec.ts`：入口静态导入两常量并断言取值，`_SLOT` 导出面断言由 11 条改为 13 条。
- 未改 README / `docs/limits/plugin-shared.md`（归 4.1）、未改 `tasks.md`、未暂存、未提交。

## 证据明细
- RED（实现前）：`pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/contracts/slot-names.spec.ts tests/client/contracts/client-entry.spec.ts --maxWorkers=1` → RC=1，2 个测试文件失败 / 4 条断言失败（13 条计数得 11；两新常量取值为 `undefined`；入口导出面缺两常量），全量日志 `task-back/impl-2.1-red.log`。
- GREEN：`pnpm -C packages/dsh-plugin-shared typecheck` → RC=0；`pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1` → RC=0，23 个测试文件 / 329 条用例全通过，日志 `task-back/impl-2.1.log`（失败条数 0）。
- 类型与导出证据：两常量在 `slot-names.ts` 以 `as const` 字面量声明，`index.ts` 转出后入口测试可导入并取值匹配。
