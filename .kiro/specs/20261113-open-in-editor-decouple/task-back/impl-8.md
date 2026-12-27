---
STATUS: DONE
TASK: 8
RC: 0（本票验收面全绿；包内 test RC=1 仅余 10.1 承接的两文件、typecheck 6 条同源）
EVIDENCE: task-back/impl-8.log
---

## 变更摘要

- `src/client/components/menu/open-in-app-menu.tsx`（722 → 559 行）：候选来源改本包探测（`listInstalledEditors`），可见列表 = 名册 × 已装 → 终端族渲染期剔除 → `mergeBuiltinEditors` 位置替代；图标改走本地 `EditorIcon`（删 `failedIcons` / `bumpIconTick` / `FallbackIcon` / `<img>` / `onError`，「加载失败即隐藏」整体消失）；删除自定义命令行、其错误状态与该 prop；打开统一走 `editors-api.openEditor`（不再有官方 open 通道与 `runCustomCommand`）；复制目录行与 `showCopyPath` 语义保留；默认项 = 记忆 ∈ 可见列表 ? 记忆 : 首个，默认态沿用 `Menu.selectedId` + `selection="fill"`。
- 删除 `src/client/components/menu/run-api.ts`（37 行，client 侧自定义命令调用面）。
- `src/client/index.ts`：`createOpenInEditorMenuFace(ctx.locale, scope)` → 单参（包装层不再读设置快照注入条目）。
- `tests/client/components/menu/open-in-app-menu.spec.tsx`（958 → 743 行）：整文件重写为「本包两条路由」替身，断言无任何自定义命令行、行序 = 名册顺序（与探测返回序无关）、终端族整批剔除、图标为内联 svg 无 `img`、默认态落记忆项 / 记忆不可见落首个（行级 `data-selected` 与主按钮同一项）。
- `tests/client/components/menu/service-face.spec.tsx`：去 `apps-api` / 旧缓存 import，行集合与默认态断言迁到本包探测。
- `tests/client/client-index.spec.ts`：S8a/S8f/S8g 迁到 7.2 的双布尔门与「组合根不提前早退」语义。
- `tests/stubs/ui-primitives.ts`：Menu 替身补 `icon` 槽与行级 `data-selected`（真实包本就有的两处可观察面）。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/open-in-app-menu.spec.tsx` → `Failed to resolve import "./apps-api.ts"`，`Tests no tests`（全文见 `task-back/impl-8.log` 首段）。
- 实现期两处真实失败（非推测）：① 可见列表先按名册过滤再取交集 → Qoder 退回名册末位（`expected ['Cursor','Zed','Qoder'] to equal ['Cursor','Qoder','Zed']`），改为直接取 `mergeBuiltinEditors` 输出；② Menu 替身未渲染行图标槽（`行缺本地图标`），补 `icon`。
- GREEN：`pnpm -C packages/dsh-open-in-editor test` RC=1，`Tests 409 passed (409)`，失败清单只剩 `tests/smoke.spec.ts` / `tests/behaviors/index.spec.ts`（0 test，10.1 承接）；`open-in-app-menu.spec.tsx` 51/51、`service-face.spec.tsx` 12/12、`client-index.spec.ts` 21/21 全绿。
- typecheck：RC=2，`error TS` 6 条，全部落在 `tests/behaviors/index.spec.ts`（4）与 `tests/smoke.spec.ts`（2）——即票面点名的两处 10.1 承接，`src/` 与其余 spec 零错误。
- `pnpm lint` RC=0；`pnpm fmt:check` RC=0。
- 残余引用核查：`grep -rn 'apps-api|run-api|loadBuiltinEditors|openBuiltinEditor|customCommandNames' src tests` 仅命中注释文字，无 import。

## 遗留与承接

- `tests/smoke.spec.ts`、`tests/behaviors/index.spec.ts` 的旧四键 / 旧命令族引用（0 test + 6 条 TS）归 **10.1**，本票未动。
- `workspace-menu/mount.ts:104` 与 `rows.tsx:230` 的注释仍写旧的 `loadBuiltinEditors` / `openBuiltinEditor` 名字（纯注释，无 import，不属本票边界文件），可在 10.1 或文档票顺手对齐。
- `menu/register.ts` 的 `openInAppMenuSlotMeta` 仍注入 `openInEditorSettings`；本票把它在组件侧收成「只声明形状、不读取」的座位，注入面形状未变（9.1 若改服务面形状需注意此处）。
