---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-2.2.log
---

# impl-2.2 · 打开路由 OpenEditorRoute

## 变更摘要

- 新增 `src/routes/open-editor.ts`：`makeOpenEditorRoute(deps)` 装配唯一一条 `kind:'exact'` 路由，path 取 `OPEN_IN_EDITOR_API.openEditor`（`/api/dsh-open-in-editor/open-editor`）。
- 六段式校验（顺序即错误优先级，design.md OpenEditorRoute）：loopback → JSON body → 两字段非空 string → 目录存在 → 委派 `editorRuntime.launch()` → 200 `{ result }`。
- 错误码只用既有 9 码，满键 `Record<OpenErrorCode, number>` 映射（与 `routes/run.ts` 逐键一致）：403 `loopback-denied`；400 `body-invalid` / `missing-fields` / `dir-missing`（detail.cwd）/ `entry-not-found`（detail.name）/ `command-not-found`（detail.tried）；500 `spawn-failed`（含非契约异常防御归一）；502 `launch-failed`（exitCode/stderr 或 `reason:'ssh-session'`，需求 3.4）。
- 本层不解析可执行文件、不碰进程：未知编辑器与解析失败由 `EditorLaunchError` 从运行时上抛后原样映射；SSH 拒绝在运行时内先于解析与 spawn。
- 新增 `tests/routes/open-editor.spec.ts`（15 个 it/it.each 块展开 28 例）：路由形状、200 成功（launch 收到 `(editorId, cwd)`）、3 类非本机 403、6 类 body-invalid、7 类 missing-fields、dir-missing + 两处顺序断言、entry-not-found / command-not-found、spawn-failed / 非契约异常、launch-failed 早退 / SSH。
- 未动 2.1 的 `routes/editors.ts`、面清单 `routes/index.ts`、`src/index.ts`、client、protocol、`tasks.md`（见「已知差集」）。

## 证据明细

- RED：`tests/routes/open-editor.spec.ts` 先落盘，实现前跑 `pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Error: Cannot find module '../../src/routes/open-editor.ts'`；既有 381 例全绿、1 个新套件 import 失败（日志 `===== RED =====` 段）。
- GREEN：同一命令 `RC=0`，`Test Files 26 passed (26)` / `Tests 409 passed (409)`（381 基线 + 28 新增）。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（`tsc --noEmit` 无输出）。
- 格式：`pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → `Finished in 12ms on 64 files`（RC=0）。
- 残留：两文件无 `TODO` / `FIXME` / `TBD`（`rg` 扫描 rc=1 无命中）。
- 契约对照（design.md 组件与接口 · OpenEditorRoute / 错误处理表）：
  - 校验顺序：`open-editor.ts` handler 内 1–5 段与契约逐条同序；顺序由测试钉住——非本机+非法 JSON → 403、字段非法+目录不存在 → `missing-fields`、目录不存在+未知编辑器 → `dir-missing`、`dir-missing` 时 `launch` 零调用。
  - `dir-missing` 为 400（非 500）：与 design.md「错误处理」表「目录不存在 → 400 `dir-missing`」及 `STATUS_BY_CODE` 现有映射一致；500 专指 `spawn-failed`。
  - SSH（需求 3.4）：路由不预检 SSH，由 `EditorRuntime.launch` 抛 `launch-failed`+`reason:'ssh-session'`，路由映射 502 且不透出 `resolved`（用例断言 `payload.result` 为 undefined）。
  - 信封形状：成功 `{ result }`（与 `RunResult` 同形），失败 `{ error: { code, detail? } }`，detail 空对象不带（`loopback-denied` 用例断言 `toEqual({code})`）。
- 已知差集（R-2-CM-PKG-7 清单段）：`node scripts/check-repo.mjs` 当前报 2 处「动作文件未进清单 `packages/dsh-open-in-editor/src/routes/index.ts`」——`editors.ts`（2.1）与 `open-editor.ts`（2.2）。属预期中间态：面清单与组合根由 4.1 同批接入（此刻登记会扩 `RouteDeps` 并连带改 `src/index.ts` 与 `tests/routes/run.spec.ts:89-90` 的 `toHaveLength(1)`，越出 2.1/2.2 边界）。
