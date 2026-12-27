---
STATUS: DONE
TASK: 12.4
RC: 0
EVIDENCE: task-back/impl-12.4.md
---

## 变更摘要
- 新增 `src/routes/icons.ts`：`GET /api/dsh-open-in-editor/icon/<id>`（`prefix` 路由），校验顺序 loopback → 只允许 GET → 名册 → 已装 → 取字节。
- 失败口径分两档：围栏不过沿用既有 `loopback-denied` 信封（与 `editors.ts` / `open-editor.ts` 同写法，不新增码）；405（`allow: GET`）与未知 id / 未装 / 提取失败三种 404 为裸状态码，且 404 / 405 均带 `cache-control: no-store`（失败响应不可缓存）。
- 成功回 `image/png` + `content-length` + `cache-control: private, max-age=86400`；字节原样透传。
- 名册判定只认自有项（`EDITOR_ORDER.some`），`constructor` / `__proto__` / `toString` 这类原型链键不再穿过名册校验去跑探测。
- `src/shared/protocol.ts` 新增 `OPEN_IN_EDITOR_API.icons = '/api/dsh-open-in-editor/icon'`；`src/routes/index.ts` 按 editors → icons → openEditor 登记（图标 store 缺省由路由按运行时现建，组合根无需多注入）。
- 测试：新增 `tests/routes/icons.spec.ts`（RED 先行）；沿线路由条数/匹配形态断言同步 `tests/routes/index.spec.ts`、`tests/behaviors/index.spec.ts`、`tests/shared/protocol.spec.ts`、`tests/smoke.spec.ts`。

## 证据明细
- RED（首轮）：`pnpm -C packages/dsh-open-in-editor test` → RC=1，仅 `tests/routes/icons.spec.ts` 失败（`Cannot find module '../../src/routes/icons.ts'`），其余 458 例通过。
- RED（整改轮）：同命令 → RC=1，`Failed Tests 19`（403 信封 3 例 / 405 与 404 的 `no-store` 13 例 / 原型链键 3 例）。
- GREEN（整改后）：同命令 RC=0，`Test Files 27 passed (27)` / `Tests 480 passed (480)`（477 + 3 原型链例），日志 `/tmp/t-12.4.log`。
- 其它：`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`oxlint --config .oxlintrc.json --deny-warnings packages/dsh-open-in-editor` RC=0；`oxfmt --check` RC=0；`check:repo` / `check:standards` / `check:gate` 均 RC=0。
- 行为路径：`makeIconsRoute`（`routes/icons.ts`）→ 围栏 403 发 `{error:{code:'loopback-denied'}}` → 405 裸码 + `allow: GET` + `no-store` → `iconIdOf` 取末段（拒空 / 多段 / 解码失败）→ `EDITOR_ORDER` 自有项名册校验（未知 id 零探测零取图标）→ `editorRuntime.detect()` 已装（抛错按未装 → 404 + `no-store`）→ `iconStore.load(id)` 回 `null` → 404 + `no-store`；非空 → 200 PNG 字节原样。测试逐条断言信封/裸 body、`no-store`、以及各分支的零调用。
