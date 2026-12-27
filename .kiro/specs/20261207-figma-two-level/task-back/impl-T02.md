---
STATUS: READY_FOR_REVIEW
TASK: T02
RC: 0
EVIDENCE: task-back/logs/impl-T02-test.log
---

## 变更摘要

- 新增 `src/client/contracts/slot-names.ts` 的 `PLUGINS_ROW_CONFIG_SLOT = 'plugins.row.config'`（表头常量数 10 → 11）。
- 新增 `src/client/behaviors/row-config-slot.ts`：`RowConfigSlotContext` / `RowConfigPageOptions` / `RowConfigCardProps` / `RowConfigViewProps` 与 `registerRowConfigPage`；注册项 `{ name, key: <包名>#<行 id>, locale: namespace }`，无 `order`；去重表与 disposer 照抄整包注册器的外层函数语义（WeakMap 存外层注销函数）。
- 包装组件：`view === 'summary'` 走 `configPageText(t, CONFIG_PAGE_KEY.summary)` 的一行摘要，否则渲染卡并把 `{ t }` 交给卡；不读 `configForms`、不造 `SettingsFormModel`、不挂 `SettingsForm`，`form` 只进类型面、不消费不透传。
- `src/client/index.ts` 转出新常量、注册器与四个类型；共享包 `README.md` 的功能表与「导出 → 使用方」清单登记两条新导出（消费方暂为「无」，由 T05 接）。
- 测试：新增 `tests/client/behaviors/row-config-slot.spec.tsx`（meta 三键 + 无 order/priority/id、无 configForms 仍可注册、多行 key 不串台、同 key 同引用、disposer 后重注册、summary/page 两分支、`form` 存在缺席同形、页内零字段行/零保存键）；`tests/client/contracts/slot-names.spec.ts` 补新常量钉值与 11 条互异断言。
- `pnpm -C packages/dsh-plugin-shared test` RC=0（21 文件 / 259 用例）；`typecheck` RC=0。

## 证据明细

- RED（`task-back/logs/impl-T02-test-red.log`）：`pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1 tests/client/behaviors/row-config-slot.spec.tsx` → RC=1，`Error: Cannot find module '../../../src/client/behaviors/row-config-slot.ts'`，`Test Files 1 failed (1) / Tests no tests`。失败原因是测试引用尚不存在的导出/模块，符合本票不引入 feature flag 的 RED 口径。
- GREEN（`task-back/logs/impl-T02-test.log`）：`pnpm -C packages/dsh-plugin-shared test` → `RC=0`，`Test Files 21 passed (21)`、`Tests 259 passed (259)`。
- 类型门（`task-back/logs/impl-T02-typecheck.log`）：`pnpm -C packages/dsh-plugin-shared typecheck` → `RC=0`（`tsc --noEmit` 零输出）。
- 静态读数：`grep -rn 'plugins.row.config' packages/dsh-plugin-shared/src` = 2 行（常量定义 + 注册器模块注释）。
- 顺带复跑 `pnpm check:repo`：仅剩仓内基线红点 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（master 同红），无 `R-2-CM-SHARE-4` 命中；期间修掉本票自身一处 `R-1-CM-DOC-6`（注释路径补成仓根全路径）。
