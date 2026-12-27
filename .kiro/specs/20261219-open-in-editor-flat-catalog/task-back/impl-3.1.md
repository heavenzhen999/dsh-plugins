---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- `src/shared/protocol.ts`：`BuiltinEditorStatus` 新增 `readonly default: boolean` 与 `readonly icon: string | null`，同步名册 35 项注释；保留 `OPEN_IN_EDITOR_API.icons` 与旧图标路由至 6.1 退役。
- `src/host/routes/editors.ts`：依赖面注入 `iconStore` 与可选 `lastOpenedStore`；实时 `detect()` 与最近打开标识并行读取；探测/读取异常归一为无记录；仅匹配 `lastOpenedId` 的条目 `default=true`，无匹配/无记录全 `false`；条目并行调用 `iconStore.load(id)` 并各自容错转为 PNG/SVG base64 data URI，失败为 `null`；保持 `no-store`、GET 围栏、空表与 200 语义。
- `src/host/routes/route-deps.ts`、`src/host/routes/index.ts`：`RouteDeps` 增补 `lastOpenedStore?: LastOpenedStore` 并转发给列表路由（组合根装配留待 3.2，缺席按无记录降级）。
- `tests/host/routes/editors.spec.ts`：覆盖五字段形状、默认项精确匹配/无记录/记录不在列表/读取抛错、PNG 与 SVG data URI、图标缺失/抛错/同步抛错、图标并行发起、探测失败空表与既有围栏/响应头。
- `tests/shared/protocol.spec.ts`：同步 `BuiltinEditorStatus` 五字段类型与载荷示例。
- 最小测试夹具同步：`tests/client/menu/open-in-app-menu.spec.tsx`、`service-face.spec.tsx`、`visible-editors.spec.ts`、`workspace-menu-contribution.spec.ts`、`tests/host/routes/icons.spec.ts`、`index.spec.ts` 补 `default: false, icon: null`；未改 tasks.md、未提交、未实施 3.2/4.x/5.x/6.1。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/host/routes/editors.spec.ts tests/shared/protocol.spec.ts --maxWorkers=1` → RC=1，`Test Files 1 failed | 1 passed (2)`，`Tests 13 failed | 39 passed (52)`；关键失败：响应条目键集为 `['id','name','resolved']` 而缺 `default`/`icon`、并行图标取图 `releasedWithStarts` 为 0、默认项与 data URI 断言失败（日志 `### RED` 段）。
- GREEN（目标测试）：同一命令 → RC=0，`Test Files 2 passed (2)`，`Tests 52 passed (52)`，失败 0（日志 `### GREEN` 段）。
- 类型检查首轮：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=2，5 处测试夹具缺 `default`/`icon`（日志 `### TYPECHECK-1` 段）；补齐夹具后全包测试 RC=0，`Test Files 35 passed (35)`，`Tests 624 passed (624)`（日志 `### TEST-2` 段）。
- 格式收口：`pnpm exec oxfmt <12 个改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（`All matched files use the correct format`）。
- 最终验证：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0（35 文件 / 624 用例，失败 0）；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0；`node scripts/check-repo.mjs` → RC=0（`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 完整日志：`task-back/impl-3.1.log`；列表路由测试：`packages/dsh-open-in-editor/tests/host/routes/editors.spec.ts`；协议测试：`packages/dsh-open-in-editor/tests/shared/protocol.spec.ts`。
