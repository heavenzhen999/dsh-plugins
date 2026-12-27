# Task Brief · 6.1 组内去重取代终端族剔除

## 目标

可见行结算判据由「终端条件剔除 + 位置替代合并」换成「同组只保留名册最靠前的已装行」；
泛化「终端」行与位置替代合并一并退役；名册基数 35 → 34 的连带口径由本票承接。

## 输入（先读过的位置）

- `read-index.md`（tasks 6.1 = 109-115、需求 7 = 80-94）
- `design.md`：VisibleEditors 615-641（签名与判据权威）、Data Models 643-669、Integration 581-591
- `tasks.md` Implementation Notes 全文（5.2 契约：test 25 failed / 616 passed、typecheck 5 条全 `TERMINAL_ROW_ID`）
- 源码：`visible-editors.ts` / `app-labels.ts` / `builtin-editors.ts` / `editor-catalog.ts` /
  `i18n/index.ts` / `protocol.ts` / `editors.ts` / `open-editor.ts` / `workspace-menu/rows.tsx`
- 测试：`visible-editors.spec.ts` / `app-labels.spec.ts` / `locales.spec.ts` / `protocol.spec.ts` /
  `editors-api.spec.ts` / `icon.spec.tsx` / `builtin-editors.spec.ts` / 两处菜单 spec

## 文件面（本票只碰这些）

来源退役：`src/client/components/menu/visible-editors.ts`（判据换掉）、删 `src/client/components/menu/builtin-editors.ts`、
删 `tests/client/components/menu/builtin-editors.spec.ts`、`src/client/components/menu/app-labels.ts`（去 `TERMINAL_ROW_ID` 再导出与注释）。

基数口径（35 → 34）：`src/shared/protocol.ts:30`、`src/client/i18n/index.ts:17,91`（并删已退役行的
`app.terminal` 字典项，否则 34 项口径与字典 35 键并存）、`src/client/components/workspace-menu/rows.tsx`（判据注释）。

测试基数：`tests/client/i18n/locales.spec.ts`、`tests/shared/protocol.spec.ts`、
`tests/client/components/menu/editors-api.spec.ts`、`tests/client/components/menu/icon.spec.tsx`、
`tests/client/components/menu/app-labels.spec.ts`、`tests/client/components/menu/visible-editors.spec.ts`（重写为组内去重四条）。

`typecheck` 清零所需（5 条 TS2305 全为 `TERMINAL_ROW_ID`）：两处菜单 spec 只删该常量的引用与
「泛化终端行」专属用例，其余菜单断言不动（归 6.3）。

## 不碰

`tasks.md` / `design.md` / 名册 34 项定义、三处菜单断言、`tests/behaviors/locator.spec.ts` 与
`design.md` 里的 `terminal`（macOS Terminal.app）、`icon-paths.ts`（`terminal` 线稿在边界外）。

## 验收

- 结算单测四条：编辑器组（Qoder vs VS Code、Cursor vs VS Code）、命令行组（多终端只留靠前 / 全未装不出行）、
  组内全未装、无组。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0。
- `pnpm -C packages/dsh-open-in-editor test`：本票文件全绿；菜单面（6.3）仍红属预期中间态。

## 已知中间态

改判据后 `open-in-app-menu.spec.tsx` / `workspace-menu.spec.tsx` / `service-face.spec.tsx` 的行集合与
默认态断言按旧口径写，仍红，回绿点在 6.3。
