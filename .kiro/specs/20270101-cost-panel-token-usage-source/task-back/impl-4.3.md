---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要
- 重写 `packages/dsh-cost-panel/src/host/tools/session-usage.ts` 输出 schema：`seqFrom`/`seqTo`/`turns`/`steps`、四桶必填 + 可选 `reasoningTokens`、新 `coverage`（`complete`/`sources`/`gaps`/`usageReports`/`reasoningReports`/`completeTurns`/`excludedTurns`/可选 `unresolvedParentId`）、可选 `reasoningRatio`/`routes[{provider,model}]`/`subagents{count,buckets,coverage}`；全部 7 个 object 节点显式 `additionalProperties:false`，`sources`/`gaps` 限定枚举值。
- 白名单投影只复制允许键：内部 `reasoningState` 与多余键（price/cost/secret/reasoningFromSeq 等）剥离；`buckets.reasoningTokens`、`coverage.unresolvedParentId`（仅 `subagents.coverage`）、`routes`、`reasoningRatio`、`subagents` 缺失/undefined 时键不出现；明确上报的 reasoning=0 / ratio=0 保留。
- `sources`/`gaps` 投影按固定枚举过滤并去重保序；`routes` 仅保留 `{provider, model}`；`subagents` 同样白名单（count/buckets/coverage，含其可选 reasoningTokens/unresolvedParentId）。
- `deps.read` 返回 `Promise<RollupReading>`；防御性收到 `undefined` 时构造与 `SessionUsageReader` 同形的不可读读数（`seqFrom:0`/`seqTo:-1`、四桶 0、`coverage:{complete:false,sources:['none'],gaps:['unreadable-session'],...0}`、无 ratio/routes/subagents，scope=session-with-subagents 也不伪造 subagents）。
- 保留工具名 `session_usage`、仅 `scope`/`mode` 两可选枚举参数（缺省 `session`/`cumulative`）、只读无副作用、无 price/cost/amount 字段或参数；description 更新为四桶、完整轮 reasoning/routes、coverage 完整性与缺口、seq 范围、delta 限制、只读、无金额。
- 重写 `packages/dsh-cost-panel/tests/host/tools/session-usage.spec.ts`（24 条）：schema 全节点开闭/必填可选/枚举、两参数与缺省/非法拦截不触达 read、真实 `validateJsonSchemaValue` 校验输出、完整新投影、条件省略、白名单剥离、routes 仅两键、sources/gaps 过滤、不可读形状、render 单行 JSON、description 新语义、只读无副作用。
- CONCERNS：包级 typecheck `RC=2`（17 errors）全部位于未改的既知中间态旧文件：`src/host/behaviors/usage-index.ts` 8、`src/host/index.ts` 4、`tests/host/behaviors/apply.spec.ts` 1（旧替身仍返回 `Promise<undefined>`，由 4.4 接线承接）、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2；本任务 `session-usage.ts` 与 `session-usage.spec.ts` 0 类型错误。未改 `host/index.ts`、`tasks.md` 或其它文件，未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/tools/session-usage.spec.ts --maxWorkers=1` ｜ RC=1 ｜ `Test Files 1 failed (1)`，`Tests 13 failed | 11 passed (24)`；失败原因为旧实现（旧 schema/旧 coverage/旧 description/旧零值不可读形状）不满足新测试期望；原始输出见 `task-back/impl-4.3.log` 第 1–296 行。
- GREEN（最终）：同一聚焦命令（实现完成后）｜ RC=0 ｜ `Test Files 1 passed (1)`，`Tests 24 passed (24)`；实现后未再改代码，日志第 297–309 行。
- TYPECHECK：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 17 errors，按文件：`src/host/behaviors/usage-index.ts` 8、`src/host/index.ts` 4、`tests/host/behaviors/apply.spec.ts` 1、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2；`src/host/tools/session-usage.ts` 与 `tests/host/tools/session-usage.spec.ts` 0 errors。
- FORMAT：`pnpm exec oxfmt --check packages/dsh-cost-panel/src/host/tools/session-usage.ts packages/dsh-cost-panel/tests/host/tools/session-usage.spec.ts` ｜ RC=0。
- LINT：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-cost-panel/src/host/tools/session-usage.ts packages/dsh-cost-panel/tests/host/tools/session-usage.spec.ts` ｜ RC=0。
- 原始输出日志：`task-back/impl-4.3.log`（相对 spec 目录；含 RED、GREEN、TYPECHECK、FORMAT/LINT）。
