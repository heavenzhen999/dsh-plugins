---
VERDICT: APPROVED
TASK: 1.2
RC: 0
---

## 变更摘要

任务 1.2「定义内置编辑器的线协议」经独立核实成立：改动面仅 `src/shared/protocol.ts` 与 `tests/shared/protocol.spec.ts`（`git status --porcelain` 另只有本回执文件），两条新路由路径常量、`BuiltinEditorId`、`BuiltinEditorStatus`、`OpenEditorsPayload`、`OpenEditorRequest`、`OpenEditorResult` 与 design.md `## 数据模型`（行 291-306）逐字一致（含 `readonly`、`OpenEditorResult.ok: true`、`OpenEditorRequest.editorId: string`），`OpenErrorCode` 仍 9 值未新增。测试与 typecheck 我自跑，均 RC=0。

## 机械检查

- Tests: PASS（`pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 23 passed (23) / Tests 354 passed (354)`，日志 `/tmp/review-1.2-test.log`）
- typecheck: PASS（`tsc --noEmit` → RC=0，无诊断，日志 `/tmp/review-1.2-tsc.log`；`tsconfig.json` include 覆盖 `src/**` 与 `tests/**`，故 `expectTypeOf` 断言由 tsc 实际校验，client/host 同源编译）
- TBD/TODO/FIXME/HACK/XXX grep: CLEAN（0 match）
- Secrets grep: CLEAN（0 match）
- 边界: WITHIN — 只动 `_Boundary: SharedProtocol_` 内的协议文件与其契约测试；`routes/`、`behaviors/`、`client/`、版本点位均未触碰（版本收口属任务 5，见 tasks.md:87）
- 边界审计: CLEAN — 未把路由处理、探测或 client 合并行为提前塞进协议层；未新增运行期键，`Object.keys(proto)` 仍仅 `['OPEN_IN_EDITOR_API']`
- RED phase: VERIFIED（impl-1.2.md 行 18 记录了 RED：3 failed / 354，`Object.keys(OPEN_IN_EDITOR_API)` 收到 `["run"]`，typecheck TS2305×5 + TS2339×2；与本次改动内容吻合，可复现失败点）

## 核实要点

1. 路径字面量：`editors` → `/api/dsh-open-in-editor/editors`（design.md 行 236）、`openEditor` → `/api/dsh-open-in-editor/open-editor`（行 252），与组件接口表逐字相符；两条均落在既有 `/api/dsh-open-in-editor/` 前缀下。
2. 编辑器 id：字面量类型 `BuiltinEditorId = 'qoder'` 与 design.md 行 292 一致，且行 308「线协议以字面量落地于 `shared/protocol.ts`」支持不设运行期常量；此即已裁决事项，不重开。
3. 形状与错误面：`OpenEditorsPayload.editors` 为 `readonly BuiltinEditorStatus[]`，取数据模型（行 298）而非组件表里的可变数组写法——数据模型是线形状真源，取向正确；打开失败复用 `OpenError`/9 码，对应 design.md `## 错误处理`（行 311-322）「不新增错误码」。
4. 测试判别力：新增 8 条覆盖两条路径字符串、id 字面量、四个形状与错误码集合；三条路径/键集断言在 RED 轮确实失败，满足「移除或破坏实现则测试失败」。既有「唯一路由 run」用例改写为三键，是本次变更的必然同步，未削弱其余断言（`sessionId`/`kind` 仍为 false）。

## 非阻塞项（Suggestion / FYI）

- Suggestion：`protocol.spec.ts` 中 `expect(JSON.parse(JSON.stringify(x))).toEqual(x)` 对 readonly 接口属恒真断言，判别力有限（只证明可序列化）；后续 1.3/2.x 落 payload 时可改为校验实际线上 JSON 文本，避免留一份无信号断言。
- FYI：新增用例名带 `v0.10.0`，而版本 lockstep 在任务 5 才执行；标签先行不致错，仅记录。

## 证据明细

- 命令与日志：`/tmp/review-1.2-test.log`、`/tmp/review-1.2-tsc.log`（均为本次评审新跑，产生于当前代码状态之后）。
- 引用行号：requirements.md:21-24（需求 1.1）；design.md:99-132（文件结构计划 / Modified Files 行 125）、design.md:188-310（组件与接口、数据模型）、design.md:311-322（错误处理）。
