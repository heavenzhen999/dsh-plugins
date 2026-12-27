---
STATUS: DONE
TASK: 7.1
RC: 0（register.spec 10/10 绿；lint/fmt 0）
EVIDENCE: task-back/impl-7.1.md
---

## 变更摘要

- `src/client/components/menu/register.ts`：`WorkspaceMenuSettingsView` 的 `workspaceMenuItems?: string[]` 换为 `showWorkspaceEditorRows?: boolean`；`WorkspaceMenuConfig` 的 `items: readonly string[]` 换为 `editorRows: boolean`；`readWorkspaceMenuConfig` 改读两布尔（`showWorkspaceMenu` / `showWorkspaceEditorRows`），`!== false` fail-open；同值复用同一对象引用（模块级 `workspaceConfigCache`），保证 `useSyncExternalStore` 不抖动。删 `EMPTY_WORKSPACE_ITEMS` 稳定空数组。
- `tests/client/components/menu/register.spec.ts`：迁入并重写读面用例（原在 `client-index.spec.ts`）——not-ready 双布尔均真、两布尔各自独立、显式 false 才关、同值同引用、快照变即读到新值。

## 证据明细

- RED：先改 `register.ts` 的返回面为 `{ enabled, editorRows }`，`client-index.spec.ts` 的旧读面用例（断言 `items`）转红；按票面把读面用例迁到 `register.spec.ts` 并改断言后全绿。
- `pnpm -C packages/dsh-open-in-editor test` RC=1；`tests/client/components/menu/register.spec.ts` 10/10 绿。包级失败全为已知红点（`open-in-app-menu.tsx` 仍 import 已删的 `apps-api.ts`、`rows.tsx`/`mount.ts` 仍用清单语义等）。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=2，28 条（较上一票 27 条 +1）：新增的一条在 `src/client/index.ts:266` 的解构 `{ enabled, items }`，属 **7.2 的装配点接线**（本票边界只到 `register.ts` 读面）。
- `pnpm lint` RC=0、`pnpm fmt:check` RC=0。

## 遗留与承接

- `src/client/index.ts:266` 与 `workspace-menu/mount.ts` 的 `deps.items()` 消费面 → 7.2。
- `workspace-menu/rows.tsx` 的行装配 → 7.3。
- `client-index.spec.ts` 现因 `open-in-app-menu.tsx` 仍 import 已删 `apps-api.ts` 而整文件 0 test（`Cannot find module './apps-api.ts'`），该 import 的替换归任务 8。
