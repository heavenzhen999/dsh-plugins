# Task Brief · 5.1 三条路由映射、响应头与组合根装配

## 范围（Boundary: EditorsRoute, OpenEditorRoute, IconRoute, 组合根）

- `src/routes/editors.ts`：内部结果 `ResolvedEditor[]` 投影为线字段（`launch` / `icon` 不上线）。
- `src/routes/icons.ts`：`content-type` 取自 `IconStore` 返回的 `contentType`，长度取 `bytes.length`；store 转必填、不再自建。
- `src/routes/shared/route-deps.ts`：`RouteDeps.iconStore` 由可选转必填。
- `src/routes/index.ts`：面清单把 `iconStore` 转发给 `makeIconsRoute`。
- `src/index.ts`（组合根）：显式取用 `resolveInternals()` 装配运行时、`makeIconStore(editorRuntime)` 装配一次并注入。
- `src/routes/open-editor.ts`：仅注释口径（需求号 3.4 → 5.4、`解析（memo）` → `定位（locator）`），行为与 9 码不动。
- 测试面：`tests/routes/index.spec.ts` 路由表用例升级为行为护栏（注入的 store 真的被图标路由取用）；`tests/routes/icons.spec.ts` 夹具改为 `IconPayload` 并补 SVG 用例；`tests/routes/editors.spec.ts` 补「内部字段不上线」用例。
- 不改名册、不改 client 侧、不改 spec 文档、不建 git 提交。

## 验收标准（逐条可判）

| # | 判据（票面 + design 权威） | 落点 |
|---|---|---|
| A1 | 探测路由把内部结果映射为线字段：载荷条目恰为 `{id, name, resolved}`，`launch` / `icon` 不上线（design.md:196、:610） | `editors.spec.ts` 新增用例：键集恰为三项 + 深度等于投影值 |
| A2 | `GET /editors` 载荷形状不变：`{editors}`，顺序随名册、未装缺席、探测抛错仍空表 200（design.md:606） | 既有 200 / 围栏用例保持绿（不改断言） |
| A3 | 图标路由媒体类型随存储返回值：PNG → `image/png`、SVG → `image/svg+xml`；`content-length` = 字节长度；成功缓存头 `private, max-age=86400`、失败 `no-store`、403/405/404 无信封（design.md:608、:611） | `icons.spec.ts`：PNG 用例 + 新增 SVG 用例；404/405/403 既有用例保持绿 |
| A4 | 组合根显式装配定位器与图标存储：`src/index.ts` 取用 `resolveInternals()` 与 `makeIconStore(editorRuntime)`；`RouteDeps.iconStore` 必填、面清单转发；图标路由不再 import `makeIconStore`（design.md:197、:200、:201） | `index.spec.ts` 行为护栏：经 `makeRoutes` 打 `GET /icon/<id>` 回注入存储的 SVG |
| A5 | 路由表仍构造三条路由（editors → icons → openEditor；kind exact/prefix/exact），且不再只是「能构造」 | `index.spec.ts` 路由表两条用例 |
| A6 | 打开路由只改注释：需求号与解析口径对齐新 spec；错误面 9 码与校验顺序不变 | `open-editor.spec.ts` 既有 27 例保持绿 |

## 完成定义（DoD）

- `npx vitest run tests/routes/icons.spec.ts tests/routes/index.spec.ts --maxWorkers=1` RC=0。
- `tests/routes/editors.spec.ts` 除 2 条既存/5.2 归属红外全绿；`tests/routes/open-editor.spec.ts` 除 1 条 35→34 口径红外全绿。
- `typecheck`：`src/routes/editors.ts:51`、`src/routes/icons.ts:122` 与 `tests/routes/index.spec.ts` 两条清零；余 5 条均属 6.1 的 `TERMINAL_ROW_ID`。
- `pnpm fmt:check` RC=0。
- 无 TBD / TODO / FIXME、无桩、无旧路径残留（`icons.ts` 不再自建 store；`route-deps` 的「可选注入点」注释消失）。
