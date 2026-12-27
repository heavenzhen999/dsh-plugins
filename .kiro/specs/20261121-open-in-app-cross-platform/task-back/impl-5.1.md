---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md
---

## 变更摘要

- `src/routes/editors.ts`：`detect()` 的内部 `ResolvedEditor[]` 经 `statusOf` 投影为线字段 `{id, name, resolved}`，`launch` / `icon` 不上线（design.md:610）；载荷注释口径 35 → 34 条。
- `src/routes/icons.ts`：200 的 `content-type` 取 `IconStore` 返回的 `contentType`、`content-length` 取 `bytes.length`；`iconStore` 转必填，路由内自建 `makeIconStore` 的缺省路径删除。
- `src/routes/shared/route-deps.ts`：`RouteDeps.iconStore` 由可选转必填，注释改为「组合根装配一次、缓存寿命 = fiber」。
- `src/routes/index.ts`：面清单把 `iconStore` 原样转发给 `makeIconsRoute`。
- `src/index.ts`（组合根）：`makeEditorRuntime(ctx, resolveInternals())` 显式取用缺省注入面，`makeIconStore(editorRuntime)` 装配一次后经 `makeRoutes` 注入；头注释补第三条路由。
- `src/routes/open-editor.ts`：只改注释口径（需求 3.4 → 5.4、`解析（memo）` → `定位（locator）`、`已解析` → `定位成功`），行为与 9 码未动。
- 测试：`index.spec.ts` 注入点用例升级为行为护栏、探测用例按新定位器语义重写（退役字段 `candidates` 清零）；`icons.spec.ts` 夹具改 `IconPayload` 并补 SVG 用例；`editors.spec.ts` 补「内部字段不上线」用例、基数口径 35 → 34。

## 证据明细

### RED（只改断言、未改实现时）

`npx vitest run tests/routes/{index,icons,editors}.spec.ts --maxWorkers=1` → `Tests 7 failed | 46 passed`。5 条本票新断言全红：

- `index.spec`「注入的 iconStore 真的被图标路由取用」：面清单未转发，路由自建 store → 404。
- `index.spec`「同一实例连续两次 GET」：载荷带 `icon` / `launch`（内部形状漏上线）。
- `editors.spec`「内部形状的 launch / icon 不上线」：键集多出 `launch` / `icon`。
- `icons.spec` PNG 用例：`content-length: undefined`（对 `IconPayload` 取 `.length`）。
- `icons.spec` SVG 用例：`content-type` 恒为 `image/png`。

另 2 条为 5.2 归属的既存红（见下）。原始输出：`task-back/impl-5.1.log`。

### GREEN

| 命令 | RC | 结果 |
|---|---|---|
| `npx vitest run tests/routes/index.spec.ts --maxWorkers=1`（路由表测试 = 本票可观察完成） | **0** | 8/8 绿 |
| `npx vitest run tests/routes/{index,icons,editors}.spec.ts --maxWorkers=1` | 1 | 51 绿 / 2 红（均 5.2） |
| `pnpm -C packages/dsh-open-in-editor test` | 1 | 28 failed / 605 passed（633），红点全属他票（见下） |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | 5 条，全部 `TERMINAL_ROW_ID`（6.1） |
| `pnpm fmt:check` | 0 | 571 文件格式正确 |

> RC 取本票可观察完成「路由表测试」的退出码；包级 test / typecheck 的 RC 非 0 属中间态，逐条归属见下。

### 逐条验收核实

- **A1 内部结果映射为线字段**：`editors.spec.ts` 新用例断言载荷深度等于 `{id, name, resolved}` 且键集恰为三项 → 绿。实现位 `src/routes/editors.ts:42-44,66`。
- **A2 `GET /editors` 载荷形状不变**：既有 200 空表 / 单装 / 全量 / 部分 / 抛错空表与围栏用例未改断言、全绿（`index.spec.ts` 8/8、`icons.spec.ts` 23/23）。
- **A3 图标媒体类型随存储返回值**：PNG 用例 `image/png` + `content-length` + `private, max-age=86400`、新增 SVG 用例 `image/svg+xml`，字节原样透传；403 / 405 / 404 无信封与 `no-store` 既有用例全绿。实现位 `src/routes/icons.ts:31-32,114-128`。
- **A4 组合根显式装配**：`src/index.ts:81-83,92` 取用 `resolveInternals()` 与 `makeIconStore`；`RouteDeps.iconStore` 必填、面清单转发；`routes/icons.ts` 不再 import `makeIconStore`。行为护栏（经 `makeRoutes` 打 `GET /icon/qoder` 回注入存储的 SVG + 长度 + 缓存头 + `load('qoder')`）绿。
- **A5 路由表仍构造三条路由**：`index.spec.ts` 两条用例（路径序 editors → icons → openEditor、kind `exact/prefix/exact`、端点唯一）绿；1.5 遗留「只验能构造」已升级为行为护栏。
- **A6 打开路由只改注释**：`open-editor.spec.ts` 除 1 条名册基数用例（归 5.2，见下）外全绿，与本票注释改动无关。

### 失败清单逐条归属（28 failed）

- **25 条 → 6.1 / 6.3 菜单面**：基数 35 → 34 连带（`locales.spec` 2、`protocol.spec` 1、`editors-api.spec` 1、`icon.spec.tsx` 1）= 5；菜单与服务面断言对齐（`app-labels.spec` 5、`open-in-app-menu.spec.tsx` 4、`service-face.spec.tsx` 6、`visible-editors.spec` 2、`workspace-menu.spec.tsx` 3）= 20。
- **3 条 → 5.2 路由测试面**：`editors.spec` 2 条（`resolved` 旧「包内可执行」断言与 explorer 的 darwin 假设）、`open-editor.spec` 1 条（「名册 35 项逐项过校验」在 linux 夹具下 `finder`/`iterm` 等无链 → 400）。
- **typecheck 5 条 → 6.1**：全部 `TERMINAL_ROW_ID`（`app-labels.ts`、`visible-editors.ts`、三处菜单测试）。本票清零 4 条：`src/routes/editors.ts:51`、`src/routes/icons.ts:122`、`tests/routes/index.spec.ts:118,121`。
- **新红点：无**。新增 3 条用例全绿；`index.spec.ts` 由 2 红转为全绿（630 → 633 例，30 failed / 600 passed → 28 failed / 605 passed）。

### 代码路径清单

源码：`src/index.ts`、`src/routes/editors.ts`、`src/routes/icons.ts`、`src/routes/index.ts`、`src/routes/open-editor.ts`、`src/routes/shared/route-deps.ts`。
测试：`tests/routes/index.spec.ts`、`tests/routes/icons.spec.ts`、`tests/routes/editors.spec.ts`。
本票另落盘 `task-back/brief-5.1.md`、`task-back/impl-5.1.md`、`task-back/impl-5.1.log`；未建 git 提交、未改名册 / spec 文档 / client 侧。
