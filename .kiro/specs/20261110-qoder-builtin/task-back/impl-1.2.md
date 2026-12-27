---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- `src/shared/protocol.ts`：`OPEN_IN_EDITOR_API` 增 `editors`（`/api/dsh-open-in-editor/editors`）与 `openEditor`（`/api/dsh-open-in-editor/open-editor`）；新增 `BuiltinEditorId`（`'qoder'`）、`BuiltinEditorStatus`、`OpenEditorsPayload`、`OpenEditorRequest`、`OpenEditorResult`，形状与 design.md `## 数据模型`（行 291-306）逐字一致（含 `readonly`）。
- `OpenErrorCode` 未改动：仍 9 值，打开/探测失败复用既有 `OpenError` 信封，不新增错误码（design.md `## 错误处理`）。
- 编辑器 id 以字面量类型 `BuiltinEditorId = 'qoder'` 落地，**未新增运行期常量**——保留本包「`Object.keys(proto)` 仅 `OPEN_IN_EDITOR_API`」的纯类型纪律（同 `dsh-git-worktree` 先例）；`OpenEditorRequest.editorId` 故意为 `string`，未知 id 必须可表达。
- 仅协议层：未实现路由处理器、运行时探测、client 组件（属 2.1/2.2/3/4.x），未改 `tasks.md`，未建提交。
- `tests/shared/protocol.spec.ts`：新增 8 条契约用例（两条路径字面量、id 字面量、四个形状、错误码集合不变），并把「路由族仅 run 一键」改为三键断言。

## 证据明细

- RED（写测试、实现之前）：`pnpm -C packages/dsh-open-in-editor test` → RC=1，`Tests 3 failed | 351 passed (354)`，失败点为 `openEditor`/`editors` 路径断言与 `Object.keys(OPEN_IN_EDITOR_API)` 三键断言（收到 `["run"]`）；同轮 `typecheck` → RC=2，TS2305 五条「no exported member: BuiltinEditorId/BuiltinEditorStatus/OpenEditorRequest/OpenEditorResult/OpenEditorsPayload」+ TS2339 两条缺 `editors`/`openEditor` 属性。
- GREEN：`test` → RC=0，`Test Files 23 passed (23) / Tests 354 passed (354)`；`typecheck`（`tsc --noEmit`，覆盖 `src/**` 与 `tests/**`，client 与 host 两侧 import 同源编译）→ RC=0，无诊断。
- 失败条数：0（GREEN）。基线 346 → 354（+8 新契约用例）。
- 日志路径：`.kiro/specs/20261110-qoder-builtin/task-back/impl-1.2.log`；`/tmp/impl-1.2-test.log`、`/tmp/impl-1.2-tsc.log`。
