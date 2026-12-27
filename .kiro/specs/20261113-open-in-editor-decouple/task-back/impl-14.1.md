STATUS: READY_FOR_REVIEW
TASK: 14.1
RC: 0
EVIDENCE: .kiro/specs/20261113-open-in-editor-decouple/task-back/impl-14.1.log

## 变更摘要

- `visibleEditorIds`（`src/client/components/menu/visible-editors.ts`）由「终端族整族剔除」改为**条件剔除**：已装集合与 `TERMINAL_FAMILY` 有交集 → 移除泛化 `TERMINAL_ROW_ID` 行，否则保留；终端族成员本身照常按名册顺序成行。判据仍只此一处。
- 新增 `tests/client/components/menu/visible-editors.spec.ts`（15 用例）：需求 1.8（成员成行 + `terminal` 不出现，`it.each` 覆盖 8 项 + 整族）、需求 1.9（含 `terminal` 且无族交集时保留）、泛化行的「名册 × 已装」门、空表、`resolveVisibleEditors` 同源与默认项。
- 清旧口径措辞 4 处：`visible-editors.ts` 模块 docstring 与 `visibleEditorIds` 函数 docstring、`app-labels.ts` 原「由调用方按 `TERMINAL_FAMILY` 判断」、`rows.tsx` 原「终端族剔除」。`editor-catalog.ts:32` 核对为已是新口径（「终端系列任一命中时仅在渲染阶段剔除」），未改。
- `app-labels.ts` 仍只再导出名单、`rows.tsx` 仍只读 `resolveVisibleEditors`；核对了生产侧全部 `TERMINAL_FAMILY` / `resolveVisibleEditors` 引用，无第二处自算判据。
- 未动 14.2 的三份测试副本。全包 `pnpm test` 现有 15 条红全落在它们：`open-in-app-menu.spec.tsx` 9、`service-face.spec.tsx` 5、`workspace-menu.spec.tsx` 1（旧「整族剔除」期望）。
- `pnpm typecheck` RC=0；`oxfmt --check`（4 文件）RC=0。未提交 git。

## 证据明细

- RED：`pnpm exec vitest run tests/client/components/menu/visible-editors.spec.ts --maxWorkers=1` → RC=1，`11 failed | 4 passed (15)`（失败的 11 条即「成员成行 / terminal 让位」新判据；通过的 4 条为 1.9 与边界，旧实现本已满足）。
- GREEN：同命令 → RC=0，`15 passed (15)`。
- 全包 `pnpm test` → RC=1，`15 failed | 488 passed (28 files)`；失败文件集 = `{open-in-app-menu.spec.tsx, service-face.spec.tsx, workspace-menu.spec.tsx}`（14.2 边界），无其它文件失败。
- `pnpm typecheck` → 首轮 RC=2（新测试 helper 参数类型过窄：`TERMINAL_FAMILY` 展开为 `string`），改为 `readonly string[]` + `as EditorId` 后二轮 RC=0。
- `pnpm exec oxfmt --check <4 文件>` → RC=0（`All matched files use the correct format.`）。
- 原始输出：同目录 `impl-14.1.log`（RED / GREEN / FULL PACKAGE / TYPECHECK / GREEN-re-run / TYPECHECK-re-run / FORMAT CHECK 七段）。
