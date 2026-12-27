---
VERDICT: APPROVED
TASK: 5.1
ROUND: 1
---

## 核查摘要

### 机械证据（worktree auto-44ad1e42，HEAD 8d1c972c + 未提交改动）

| 命令 | RC | 结果 |
|---|---|---|
| `CI=true npx vitest run tests/routes --maxWorkers=1` | 1 | 3 failed / 264 passed（267）；3 红 = `editors.spec` 2 + `open-editor.spec` 1 |
| `CI=true npx vitest run tests/routes/index.spec.ts` | **0** | 8/8（票面「路由表测试 RC=0」成立） |
| `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` | 1 | 28 failed / 605 passed（633） |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | 5 条，全 `TS2305 ... TERMINAL_ROW_ID` |
| `pnpm fmt:check` | 0 | 571 文件 |
| TBD/TODO/FIXME/HACK/XXX（新增行） | — | CLEAN |
| 密钥模式（新增行） | — | CLEAN |
| `.skip` / `it.todo` / `xit`（routes 源与测试） | — | CLEAN |

### 边界

`git diff` 恰 9 文件：`src/index.ts`、`src/routes/{editors,icons,open-editor,index}.ts`、`src/routes/shared/route-deps.ts`、`tests/routes/{index,icons,editors}.spec.ts`。未碰名册、client 菜单、定位器、`behaviors/core/icons.ts`。Boundary **WITHIN**。

### 逐条核实

1. **线字段（design.md:610）**：`editors.ts:42-44` 的 `statusOf` 只投影 `{id, name, resolved}`，`detect()` 全量 `.map(statusOf)`（:66）；`launch` / `icon` 不上线。`editors.spec.ts` 新用例以含 `launch`/`icon` 的内部夹具断言 `toEqual` 三键 + `Object.keys().sort()` 恰三项。**PASS**
2. **图标路由（:608-611）**：`icons.ts:123-128` 的 `content-type` 直接取 `icon.contentType`、`content-length` 取 `icon.bytes.length`，缓存头 `ICON_CACHE='private, max-age=86400'`，404/405 走 `NO_STORE`。PNG（`image/png`）与 SVG（`image/svg+xml`）两种夹具各一条用例，字节原样透传。**PASS**
3. **组合根（design.md:200、:590）**：`src/index.ts:81` `makeEditorRuntime(ctx, resolveInternals())` 显式取用缺省注入面；`:83` `makeIconStore(editorRuntime)` 在 apply 闭包内装配**一次**，`:92` 经 `makeRoutes` 转发。`route-deps.ts` 的 `iconStore` 转必填，`routes/icons.ts` 删除 `makeIconStore` 缺省分支（不再 import），`routes/index.ts` 原样转发。无第二处构造。**PASS**
4. **打开路由**：`open-editor.ts` diff 仅 4 行注释（3.4→5.4、「解析（memo）」→「定位（locator）」、措辞），行为与 9 码零改动。**PASS**
5. **护栏可证伪（自做破坏实验）**：① 面清单改传 `{load: async()=>null}` 替身 → `index.spec` 1 红（「注入的 iconStore 真的被图标路由取用」），而「构造三条路由」用例仍绿；② 去掉 `.map(statusOf)` → `editors.spec` 3 红；③ `content-type` 回写 `image/png` → `icons.spec` SVG 用例 1 红。三处均按预期变红，还原后 `cmp` 与备份一致、`git status` 仍为 11 条。**真护栏，非「能构造即通过」。**
6. **28 条归属**：失败文件分布 = `locales.spec` 2 / `app-labels.spec` 5 / `editors-api.spec` 1 / `icon.spec.tsx` 1 / `open-in-app-menu.spec.tsx` 4 / `service-face.spec.tsx` 6 / `visible-editors.spec` 2 / `workspace-menu.spec.tsx` 3（25 条，基数 35→34 与菜单去重，归 6.1/6.3）+ `routes/editors.spec` 2 / `routes/open-editor.spec` 1（3 条，归 5.2）。与 4.2 基线（`impl-4.2.md:49` 的 30 条）逐文件吻合，差额恰为 `routes/index.spec` 2 条转绿。**无新红点。**
7. typecheck 5 条全为 `TERMINAL_ROW_ID`（`app-labels.ts:15`、`visible-editors.ts:20`、三处菜单测试），无其他错误；4.2 的 9 条中本票清零 4 条（`routes/editors.ts`、`routes/icons.ts`、`index.spec` 2），与实现者自报一致。**无静默掩盖。**

## FINDINGS

1. **Suggestion（需控制器裁决，非实现缺陷）**：`design.md:608` 写「403 / 405 / 404（无信封）」，但 `design.md:681` 把 `loopback-denied` 列为「形状沿用既有」的 4xx；实测 `icons.ts:87` 403 发 `{error:{code:'loopback-denied'}}` 信封（`icons.spec.ts:166-185` 亦断言信封）。实现符合 :681 与既有 9 码契约，**与 :608 字面冲突**——spec 文本内部口径不一致，建议 8.x 校准 :608 的括号（改为「405 / 404 无信封，403 沿用既有信封」）。不阻塞本票。
2. **Suggestion**：`src/index.ts:81` `makeEditorRuntime(ctx, resolveInternals())` 与 `editors.ts:203` 内部的 `resolveInternals(internals)` 重复一次；因 `resolveInternals` 幂等（已填值原样保留），无行为与性能差异，但属票面「无重复构造」的轻微形态，可简化为 `makeEditorRuntime(ctx)` 或让 `makeEditorRuntime` 只收 `ResolvedInternals`。
3. **Suggestion**：`editors.ts:43` `editor.id as EditorId` 为不安全收窄（`ResolvedEditor.id: string`）；宜在 locator 产出侧就收敛为 `EditorId`，路由层只投影不 cast。
4. **Suggestion**：`open-editor.ts:16` 注释仍写「`EDITOR_ORDER`，35 项」，本票已把 `editors.ts` 口径改为 34，同一名册基数未同步（票面明说打开路由随注释口径调整，此为漏项）。
5. **Suggestion**：`icons.spec.ts:12` 文件头仍写「403 非本机、405 非 GET：**裸状态码**」，与本文件 `:166` 用例标题「既有 loopback-denied 信封」自相矛盾；本票已改同段前两行注释，漏改这一行。
6. **FYI**：`tests/routes/index.spec.ts` 的「探测不缓存」断言由「逐项首位有序」改为「两遍多重集 + 精确条数」，顺序断言被放宽（理由为链上异步定位器跨项交错）；约束力仍在，非掩盖，登记备查。

## REMEDIATION

无（APPROVED）。上述 1–5 条为 Suggestion，可并入 5.2 或 8.1 收口；第 1 条需控制器决定是否就地修订 `design.md:608`。
