---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

1. `src/client/components/menu/app-labels.ts`：删除本地 `APP_LABEL_KEY_IDS`（35 项 id 副本）与本地 `TERMINAL_FAMILY` / `TERMINAL_ROW_ID` 字面量，改为从 `../../shared/editor-catalog.ts` 导入 `EDITOR_ORDER` / `TERMINAL_FAMILY` / `TERMINAL_ROW_ID` 并原引用再导出。
2. `APP_LABEL_KEY` 改由 `EDITOR_ORDER` 遍历生成 `app.<id>`，表体用 null-prototype + `Object.freeze`（与 `editor-catalog` 规格表同口径，防原型成员击穿「名册外」判定）。
3. `appLabelKeyOf` 语义不变：名册外 id → `null`。
4. `tests/client/components/menu/app-labels.spec.ts`：新增两断言——`Object.keys(APP_LABEL_KEY)` ≡ `EDITOR_ORDER`（35 项）；`TERMINAL_FAMILY` / `TERMINAL_ROW_ID` 与 catalog 导出 `toBe` 同一引用（零本地副本）。
5. 未新增/改动任何 zh/en 文案（`locales.ts` 未触碰）；未改 `editor-catalog.ts` 及其它 client 文件。

## 证据明细

RED（`task-back/impl-4.1.log`）：暂存新实现、临时还原 `git show HEAD:` 旧实现后跑 `vitest run tests/client/components/menu/app-labels.spec.ts` →
`Tests 1 failed | 9 passed (10)`，失败项为「TERMINAL_FAMILY 与 TERMINAL_ROW_ID 为共用真源的同一引用」，
`AssertionError: expected [ 'ghostty', 'warp', 'iterm', …(5) ] to be [ 'ghostty', 'warp', 'iterm', …(5) ] // Object.is equality`。还原后实现已回填。

GREEN / 验收（改动 + 格式化之后的复跑）：
- `pnpm -C packages/dsh-open-in-editor test` → RC=1；`Test Files 3 failed | 21 passed (24)`、`Tests 23 failed | 394 passed (417)`；`✓ tests/client/components/menu/app-labels.spec.ts (10 tests)`。失败文件仅 `tests/behaviors/index.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/smoke.spec.ts`（全在已知红点清单内）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=2，`error TS` 计 43 条，`grep -c app-labels` = 0（本任务文件零错误，错误文件全为 settings-card.spec.tsx / open-in-editor-settings-card.tsx / behaviors/index.spec.ts / smoke.spec.ts / service-face.spec.tsx / open-in-app-menu.spec.tsx / client/menu/run-api.ts）。
- `pnpm lint` → RC=0。
- `pnpm fmt:check` → RC=0（首次 RC=1 命中本任务 spec 文件，已用 `pnpm exec oxfmt` 就地格式化后复跑归零）。
- `git status --porcelain` 仅两个 `M`：`src/client/components/menu/app-labels.ts`、`tests/client/components/menu/app-labels.spec.ts`。

## 遗留与承接

- 包级 test 23 项失败与 typecheck 43 错均为**既有红点**，文件面与派发单一致，本任务未增加；由 5.x / 6.1 / 8 / 10.1 承接。
- 4.2（图标表）、4.3/4.5（合并层位置替代）继续消费本读面；`APP_LABEL_KEY` 的键与顺序现与 `EDITOR_ORDER` 恒等，合并层无需第二张名单。
- 未执行任何 `git add` / `git commit`，未触碰 `tasks.md` 勾选状态。
