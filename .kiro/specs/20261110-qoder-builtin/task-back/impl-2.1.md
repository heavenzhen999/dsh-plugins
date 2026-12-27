---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-2.1.log
---

# impl-2.1 · 探测路由 EditorsRoute

## 变更摘要

- 新增 `src/routes/editors.ts`：`makeEditorsRoute(deps)` 装配唯一一条 `kind:'exact'` 路由，path 取 `OPEN_IN_EDITOR_API.editors`（`/api/dsh-open-in-editor/editors`）。
- 三段式：本机围栏（非 loopback → 403 `loopback-denied`）→ 方法围栏（非 GET → 405 + `allow: GET`，不触发探测）→ 委派 `editorRuntime.detect()` → 200 `{ editors }`。
- fail-open：`detect()` 抛错一律 200 + 空表，不落 500、不发错误信封（design.md 错误处理「探测失败 → 返回空表」）。
- 全部响应带 `cache-control: no-store`（design.md EditorsRoute 后置条件）。
- 405 不带错误信封：复用既有 9 码契约，不为「方法不允许」新增错误码。
- 新增 `tests/routes/editors.spec.ts`（15 例）：路由形状、200 空表、200 有编辑器、探测抛错→空表 200、6 种非 GET 405、3 种非本机 403、IPv6/IPv4-mapped 放行、围栏顺序（非本机+非 GET → 403）。
- 未动 `routes/index.ts` 面清单、`src/index.ts` 组合根、`open-editor` 路由、client、protocol（见 CONCERNS 的清单差集）。

## 证据明细

- RED：`tests/routes/editors.spec.ts` 先落盘，实现前跑 `pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Error: Cannot find module '../../src/routes/editors.ts'`；既有 366 例全绿、新增套件 1 个 import 失败（日志 `===== RED =====` 段）。
- GREEN：同一命令 `RC=0`，`Test Files 25 passed (25)` / `Tests 381 passed (381)`（366 基线 + 15 新增）。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（`tsc --noEmit` 无输出）。
- 格式：`pnpm exec oxfmt --check packages/dsh-open-in-editor/src/routes packages/dsh-open-in-editor/tests/routes` → `All matched files use the correct format.`（初检 1 个文件不合格，已用 oxfmt 修正后复检通过）。
- 残留：两文件无 `TODO` / `FIXME` / `TBD`。
- 契约对照：要求条目字段 `id` / `name` / `resolved` 由 1.2 的 `BuiltinEditorStatus` 钉住，路由只透传不改造；`detect` 每请求现探（路由不缓存）。
- 已知差集（R-2-CM-PKG-7 清单段）：`node scripts/check-repo.mjs` 当前报 1 处 `动作文件未进清单 packages/dsh-open-in-editor/src/routes/index.ts`——属预期中间态：面清单与组合根由 2.2 / 4.1 同批接入（此刻登记会强制改 `RouteDeps` 并连带改 `src/index.ts` 与既有 `routes/run.spec.ts` 的 `toHaveLength(1)`，越出 2.1 边界）。
