---
STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md
---

## 变更摘要
- 新增 `src/behaviors/core/editors.ts`：内置表 `BUILTIN_EDITORS`（仅 `qoder`）、`makeEditorRuntime(ctx, internals)` 实现 `EditorRuntime.detect` / `.launch`、`EditorLaunchError`（复用 9 码 + 结构化 detail）。
- 探测：对表内每项调 `ctx.subprocess.resolveExecutable`，成功回 `{id,name,resolved}`，失败/抛错按「未装」剔除（fail-open、空表合法、不缓存）。
- 启动：表内校验 → SSH 拒绝（`launch-failed` + `reason=ssh-session`，不探测不 spawn）→ 解析（失败 `command-not-found` + `tried`）→ 复用 `exec.ts` 的 `launchDetached`（args 为空、cwd 透传）→ 观察窗早退 `launch-failed`（exitCode/stderr）/ ENOENT `command-not-found` / 其余 spawn 失败 `spawn-failed`。
- 新增 `tests/behaviors/editors-core.spec.ts` 12 例：表、探测 4 例、启动 7 例（四种必需结果齐全）。
- 未改 `tasks.md`、未注册路由、未动 client / 组合根、未提交。

## 证据明细
- RED（实现前）：`pnpm test` RC=1，`Cannot find module '../../src/behaviors/core/editors.ts'`，其余 354 例仍通过。
- GREEN：`pnpm test` RC=0，`Test Files 24 passed (24)` / `Tests 366 passed (366)`（354 基线 + 12 新增）。
- `pnpm typecheck` RC=0（`tsc --noEmit` 无输出）。
- 日志：`task-back/impl-1.3.log`（RED + GREEN 合并）；原始件 `/tmp/impl-1.3-red.log`、`/tmp/impl-1.3-test.log`、`/tmp/impl-1.3-tsc.log`。
- 设计对应：design.md「组件与接口 · host 域 · EditorRuntime」「数据模型」「错误处理」「测试策略 · 单元（node）」；research.md「决策：探测判据为 PATH 上的 `qoder`」「决策：不新增错误码」。
