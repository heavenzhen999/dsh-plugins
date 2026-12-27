---
STATUS: READY_FOR_REVIEW
TASK: T05
RC: 0
EVIDENCE: ../../../logs/impl-T05-test.log
---

## 变更摘要

- 唯一新增文件：`packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell-path.spec.tsx`（25 条用例）；既有文件零改动（含既有用例、源组件、`index.ts`、CSS）。
- `makePathScope` 自带 `set` + `mutate` 两个 mock（默认不带契约面外的 `write`，由 `hasWrite: true` 显式挂），不 import 既有用例文件。
- 3.1：U1 / U2 / U3 / U4a / U4b（`pathKey` / `leafOf` 经 render prop 面做行为等价断言，未新增任何导出）+ P1 / P2 / P3 / P4 / P5。
- 3.2：P6 / P7 / P8 / P9a / P9b / P10 / P11a / P11b / P11c / P12a / P12b / P13a / P13b / P14a / P14b。
- P11 实测修正：`pickWriter` 路由 1 规定**单段 `set` op 必走 `scope.set`**（`settings-card-shell.tsx:195-198`，需求 4.5 的「旧线」语义），故 `commitPath(['workspaceMenuItems'], …)` 走 `set` 而非 `mutate`；P11 因此拆三条断言：①单段数组走 `set`、整数组同一引用一次交出去、`mutate` 零调用；②深路径数组走 `mutate`、收到 1 条 op 且 `value` 为整数组；③`['cacheMaxEntries']` 空串原样发写。语义等价，未改实现。

## 证据明细

- `pnpm -C packages/dsh-plugin-shared test` RC=0：15 个测试文件全绿，**157 条通过 / 0 失败**（既有 132 条 + 新增 25 条），日志 `../../../logs/impl-T05-test.log`。
- `pnpm -C packages/dsh-plugin-shared typecheck` RC=0（`error TS` 计数 0），日志 `../../../logs/impl-T05-typecheck.log`。
- 文件面：`git status --porcelain -uall -- packages/` 仅 `?? packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell-path.spec.tsx`；`git diff -- …/settings-card-shell.spec.tsx` 输出 0 字节。
