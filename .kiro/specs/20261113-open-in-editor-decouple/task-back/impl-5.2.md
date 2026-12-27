---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要
- `builtin-editors.ts` 收敛为单职：只留 `mergeBuiltinEditors`（+ `QODER_ID`/`VSCODE_ID`/`CURSOR_ID` 常量与 `insertAt` 助手），导出面仅此一项。
- 删除探测面与打开面：`loadBuiltinEditors` / `openBuiltinEditor` / `resetBuiltinEditorsCache` / `isBuiltinEditorStatus` / `toBuiltinEditors` / `probeBuiltinEditors` / `openEditorErrorOf` 及缓存状态 `editorsCache` / `editorsInFlight`。
- 值 import 只剩 `shared/protocol.ts` 的**类型**（`import type`），模块内不再出现 `OPEN_IN_EDITOR_API` 与 `fetch(`。
- `builtin-editors.spec.ts` 重写：留合并四组边界 + 幂等 + 不改入参；删探测/打开/reset 用例（能力已由 `editors-api.spec.ts` 覆盖，未搬运断言）。
- 新增「输入来源替换后输出等价」两条断言：以 `listInstalledEditors()` 结果作输入，逐项等于硬编码快照且等于旧来源输出；空表时输出与入参同引用。

## 证据明细
- RED：`task-back/impl-5.2.log`（重写后的用例在旧实现上失败：导出面仍为 4 项 `loadBuiltinEditors/mergeBuiltinEditors/openBuiltinEditor/resetBuiltinEditorsCache`）。
- `pnpm -C packages/dsh-open-in-editor test` → RC=1（全仓套件），`builtin-editors.spec.ts` **11 tests 全绿**；`Tests 228 passed (228)`，9 个测试文件 0 test 加载失败——根因均为既有中间态缺失模块（`./apps-api.ts`、`../src/commands/open.ts`），与本次改动无关。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=2，61 条 `error TS`，全部落在票面「已知红点」文件内；其中由本票引起的只有 `builtin-editors.ts` 三处导出缺失的引用方（`open-in-app-menu.tsx` 2 条、`mount.ts` 1 条、`rows.tsx` 1 条、测试侧 `resetBuiltinEditorsCache` 3 条），属预期中间态。
- `pnpm lint` → RC=0；`pnpm fmt:check` → RC=0（先跑 `pnpm fmt` 修正 spec 文件格式）。

## 遗留与承接
- 消费方接线不在本票：`workspace-menu/mount.ts`（`loadBuiltinEditors` → 7.2）、`workspace-menu/rows.tsx`（`mergeBuiltinEditors`+`openBuiltinEditor` → 7.3）、`open-in-app-menu.tsx`（三者 → 8）。
- 测试侧重置调用 `resetBuiltinEditorsCache` 的三处（`workspace-menu.spec.tsx` / `service-face.spec.tsx` / `open-in-app-menu.spec.tsx`）归 10.1，须改调 `resetEditorsApiCache`。
- `typecheck` 与 9 个测试文件当前为红，属票面列明、由上述后续票承接的预期中间态；本票未越界修改。
