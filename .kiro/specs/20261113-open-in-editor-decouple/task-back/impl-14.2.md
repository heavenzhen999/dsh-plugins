---
STATUS: READY_FOR_REVIEW
TASK: 14.2
RC: 0
EVIDENCE: task-back/impl-14.2.log
---

## 变更摘要

- `open-in-app-menu.spec.tsx`：`rosterTexts` 由「整族剔除」过滤改为直接读共用结算 `visibleEditorIds`；终端 describe 由「逐个不出现」反转为「逐个成行」（`it.each(TERMINAL_FAMILY)` 断言该成员 `getByText` 命中、泛化 `terminal` 行 `queryByText` 为空），补一条需求 1.9 用例（已装 `terminal` 且终端族无成员 → 该行保留）。
- `open-in-app-menu.spec.tsx`：两处陈旧注释「终端族：恒不可见」改为「未装：不在可见列表内」（用例语义本就如此，只改注释）。
- `service-face.spec.tsx`：`rosterTexts` 同样改读共用结算；行集合期望补 `ghostty`；`EXPECTED` 由 `['cursor','qoder','zed']` 重算为 `['cursor','qoder','zed','ghostty']`（qoder 落 vscode 位、ghostty 按名册序在 zed 之后）；标题与注释改条件剔除口径。
- `workspace-menu.spec.tsx`：`rowsFor` 由「已装且非终端族条数 +1」改为条件剔除计数（终端族成员照常计入，仅当终端族有成员时移除泛化 `terminal` 行）；`共形` 用例的 `shared.visible` 期望补 `ghostty`。
- 生产代码零改动：`OpenInAppMenu`（`open-in-app-menu.tsx:370`）、`WorkspaceMenuRows`（`rows.tsx:186`）均只调 `resolveVisibleEditors`，`service.ts` 只持有组件类型、无可见行计算 → 未触发 BLOCKED 条件。

## 证据明细

命令原始输出（含 RED 与三次 GREEN 段）全部落在 `task-back/impl-14.2.log`（不提交）。

| 阶段 | 命令 | 结果 |
|---|---|---|
| RED（改动前，旧期望 vs 14.1 实现） | `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/{open-in-app-menu,service-face,workspace-menu}.spec.tsx --maxWorkers=1` | `RC=1`，`Tests 15 failed \| 107 passed (122)`；分布 open-in-app-menu 9 条（1 + 8 个终端族成员）、service-face 5 条、workspace-menu 1 条 |
| GREEN-1（改期望后首轮） | 同上 | `RC=1`，`1 failed \| 122 passed`：仅剩 helper 类型写错（`service-face` 的 `installedOf` 是数组形态，误写成 `ids.map(installedOf)`），同轮 `typecheck` 报 2 条 TS2345 |
| GREEN-2（修 helper 类型后） | 同上 | `RC=0`，`Test Files 3 passed`、`Tests 123 passed (123)` |
| 类型检查 | `pnpm -C packages/dsh-open-in-editor typecheck` | `RC=0`（`tsc --noEmit`） |
| 格式 | `pnpm exec oxfmt --check tests/client/components/menu/{open-in-app-menu,service-face,workspace-menu}.spec.tsx` | `RC=0`，`All matched files use the correct format.` |
| 全包 | `pnpm -C packages/dsh-open-in-editor test` | `RC=0`，`Test Files 28 passed (28)`、`Tests 504 passed (504)`（14.1 收口时为 15 failed / 488 passed） |

用例数变化：503 → 504（新增需求 1.9「泛化行保留」1 条；原「1 + 8 成员」的结构保留，只是断言反转）。

旧口径残留自查：`grep -n '整族\|TERMINAL_FAMILY.includes\|渲染期剔除'` 于三份 spec，唯一命中是 `workspace-menu.spec.tsx:147` 的新条件剔除计数（`editors.some((editor) => TERMINAL_FAMILY.includes(editor.id))`），属新口径本身，非旧「整族剔除」推导。
