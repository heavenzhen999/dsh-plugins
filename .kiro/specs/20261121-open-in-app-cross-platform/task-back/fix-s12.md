---
STATUS: DONE
TASK: S12
RC: 0
EVIDENCE: task-back/fix-s12.md
---

## 变更摘要

- `src/routes/icons.ts`：删 `isInstalled()`（原 :70-77）与「已装校验」那一步（原 :107-112），只走 `iconStore.load(id)`；`null` 由既有第 4 步映射为裸 404。头注释校验顺序改为 loopback → 方法 → 名册 → 取字节，并写明「是否已装」只在 IconStore 内判一次。
- `IconsRouteDeps.editorRuntime` 删除（原字段注释自称「本层不调用它探测」，即死字段）：连带删 `EditorRuntime` 类型导入、`src/routes/index.ts` 的 `makeIconsRoute({ iconStore: deps.iconStore })`、以及 `tests/routes/icons.spec.ts` 的 `deps` 里那个字段。`RouteDeps.editorRuntime` 仍保留（`makeEditorsRoute` / `makeOpenEditorRoute` 真用）。
- `tests/routes/icons.spec.ts` 就地改写：注入**真实** `makeIconStore`（替身 `run`/`fs`，不碰进程），只把 `detect`/`iconSourceOf` 换成计数替身；观测面从「mock 双替身」改为「一次请求跑几轮探测」。
- 未改 `IconStore` 契约、未改 `iconSourceOf` 签名、未引入缓存层、未碰 `editors.ts` 与组合根 `src/index.ts`（依赖面 `routes/index.ts` 与 `routes/icons.ts` 因删死字段各改一行）。

## 证据明细

**RED（修复前实现）** — `vitest run tests/routes/icons.spec.ts`：4 failed / 20 passed。四条失败全部是「探测轮次 = 2」（期望 1），或「未装用例 load 未被调用」：

- 已装且取到图标 → 200：`harness.passes()` 实际 2（detect 一轮 + iconSourceOf 一轮）
- 名册内未装 → 404：`passes()` 实际 2，且 `load` 未被调用（路由先用自己的判据截断）
- 提取失败 → 404：`passes()` 实际 2
- 探测抛错 → 404：`passes()` 实际 2

**GREEN（修复后）** — 同一 spec：24/24 通过。

**探测轮次前后对比（一次 `GET /icon/<id>`）**

| 场景 | 修复前 | 修复后 |
|---|---|---|
| 每次图标请求的 pass 数 | 2（`detect()` 34 项全量一轮 + `iconSourceOf()` 单条一轮） | 1（仅 `iconSourceOf()`） |
| macOS 同步 `xcode-select -p`（`xcode` 行请求） | 2 次/请求 | 1 次/请求 |
| macOS 同步 `xcode-select -p`（其余 33 行请求） | 1 次/请求（`detect()` 遍历名册必经 `xcode` 行） | 0 次/请求 |
| win32 `reg.exe`（每 pass 一次注册表 dump） | 2 轮 × 3 次 = 6 次/请求 | 1 轮 × 3 次 = 3 次/请求 |
| 「是否已装」判据处数 | 2（`routes/icons.ts:70-77` + `editors.ts:258-262`） | 1（`editors.ts:258-262` / `iconSourceOf`） |

**三条既有行为不变**（同 spec 内断言）

- 未知 id（含 `vim`、`constructor`/`__proto__`/`toString`、前缀后无 id/空段/多段）→ 404 裸状态码、`no-store`、零探测零取图标。
- 名册内未装 → 404 裸状态码；现在由 `load → iconSourceOf → null` 产生（`load` 恰调用 1 次）。
- 提取失败/无图标 → 404；探测抛错 → 404（store 内 catch 降级，不落 5xx）。
- 成功 → 200 + `content-type` 取自存储返回值（PNG / SVG 两分支）、`content-length`、`cache-control: private, max-age=86400`、字节原样。

**门禁输出**（原始输出见 `task-back/fix-s12.log`）

- `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0，31 files / **636 passed**。本票净增 1 例（`tests/routes/icons.spec.ts` 23 → 24）；全量自 634 起的另一例来自 S2 的 `tests/behaviors/locator.spec.ts`（27 → 28），合计 634 → 636
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0
- `pnpm fmt:check` → RC=0（569 files）
