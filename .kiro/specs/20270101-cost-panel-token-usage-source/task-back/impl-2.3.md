---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要
- 新增 `packages/dsh-cost-panel/src/host/behaviors/turn-usage.ts`：导出 `aggregateTurnUsage`、`DeriveTurnUsage`、`RouteRef`、`ReasoningState`、`TurnUsageAggregate`。
- 按 `turn/start` 到匹配 `turn/end` 切段，仅对闭环段原样调用 `derive`（缺省为宿主 `@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage`）；`derive` 返回 `undefined` 或抛错均降级为 `unproven-turns`。
- 缺结束边界（含被新 `turn/start` 截断、无匹配 `turn/end`）按 turn 去重记 `incomplete-turns`；完整段之外带合法 usage 样本的 turn 按 turn 去重记 `unproven-turns`，`excludedTurns` 与 `gaps` 一致。
- 完整轮聚合：`completeTurns` 计数；`reasoningTokens` 仅当全部完整轮都带有限数字时求和（含显式上报 0），任一轮缺失整体省略；`routes` 仅当全部完整轮的每条路线都有非空 provider/model 时按 `provider\0model` 去重并保持首次出现顺序，否则整体省略。
- `reasoningState`：有完整轮且全部完整轮带 reasoning 为 `reported`；无完整轮且无任何 usage 样本为 `none`；其余为 `unreported`；不读日志、不写状态、不修改事件。
- 复用 `event-source.ts` 的 `SessionEventLike` / `rawUsageOf` / `usageCountsOf`，不重复定义事件形状，不 import 宿主 d.ts，不依赖编排器。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/turn-usage.spec.ts`（18 条）：真实宿主 derive 的完整轮求和与路线顺序、注入 derive 的混合轮缺 routes/reasoning 整体省略、越界样本、未闭合轮、真实 derive 非法计数/总量矛盾、抛错降级、空日志 none、切段原样传入、重复调用幂等。
- CONCERNS：包级 typecheck RC=2、11 errors 全部位于既知中间态旧文件（`usage-index.ts` 8、`usage-index.spec.ts` 2、`usage.spec.ts` 1），新模块与新测试 0 类型错误；未改 `tasks.md`、旧模块或其它文件，未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/turn-usage.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed suite / 0 tests（`turn-usage.ts` 尚未创建，模块解析失败）｜ 日志 `task-back/impl-2.3.log`。
- GREEN（首轮）：同一聚焦命令 ｜ RC=1 ｜ 1 failed / 17 passed（18）；测试夹具 `sampleUsage(6)` 构造出 reasoning > output 的非法样本，被真实宿主 derive 拒绝；修正夹具后重跑。
- GREEN（最终）：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 18 passed（18）｜ 日志 `task-back/impl-2.3.log`。
- 包级 typecheck：`pnpm -C packages/dsh-cost-panel typecheck` ｜ RC=2 ｜ 11 errors，全部在既知中间态旧文件（`src/host/behaviors/usage-index.ts` 8、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 1）；输出中无 `turn-usage`，新模块与新测试 0 类型错误。
- lint：`pnpm exec oxlint --deny-warnings packages/dsh-cost-panel/src/host/behaviors/turn-usage.ts packages/dsh-cost-panel/tests/host/behaviors/turn-usage.spec.ts` ｜ RC=0 ｜ 0 warnings / 0 errors。
- 原始输出日志：`task-back/impl-2.3.log`（相对 spec 目录）。
