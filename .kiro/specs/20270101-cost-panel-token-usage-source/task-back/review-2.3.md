## Review Verdict
- VERDICT: APPROVED
- TASK: 2.3
- MECHANICAL_RESULTS:
  - Tests: PASS — 复评实测 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/turn-usage.spec.ts --maxWorkers=1` RC=0，1 passed file / 18 passed (18)；包级 typecheck RC=2 共 11 errors，全部位于旧中间态文件（usage-index.ts 8、usage-index.spec.ts 2、usage.spec.ts 1），新模块与新测试 0 errors
  - TBD/TODO grep: CLEAN（turn-usage.ts、turn-usage.spec.ts）
  - Secrets grep: CLEAN
  - Static checks: PASS — 复评实测根目录 `pnpm exec oxlint --deny-warnings` 两新文件 RC=0（0 warnings / 0 errors）；仅导入 `event-source.ts` 与 design 允许的 `@deepseek-ai/dsh-token-meter/client`，未 import 宿主 d.ts 或编排器
  - Boundary: WITHIN — `git status --porcelain` 仅 `src/host/behaviors/turn-usage.ts`、`tests/host/behaviors/turn-usage.spec.ts`、`task-back/impl-2.3.md`（加本评审文件）；未改 tasks.md、旧模块、其它包或规格
  - Boundary audit: CLEAN — 纯函数无宿主服务注入、无反向依赖、不读日志不写状态、不统计 turns/steps/usageReports；仅复用 event-source 的 `SessionEventLike`/`rawUsageOf`/`usageCountsOf`，未重复事件形状
  - RED phase: VERIFIED — impl-2.3.log 记录模块缺失 RED RC=1（0 tests）→ GREEN 18 passed
- FINDINGS:
  1. [FYI] 逐条核对实现与 design.md:371-423：仅 `turn/start`..匹配 `turn/end` 闭环段调用 derive 并传入原样切片（turn-usage.ts:88-117、72-73）；新 `turn/start` 截断的未闭合段与日志尾未闭合段计入 `incomplete-turns`；derive 返回 undefined 或抛错计入 `unproven-turns`（:108-117）；完整段之外带用量样本的事件按 `t:turn` 去重计入 `excludedTurns`，不重复计已属 incomplete 的轮（:119-145、182-194）；`completeTurns` 为成功结果数，reasoning/routes 各自全有才出、否则整体省略，routes 按 `provider\0model` 去重且保持跨轮首次出现顺序（:147-175）；`reasoningState` 三态（:177-180）与 design:382 的 reported/none/unreported 判据一致，空日志/无样本为 none 且可选键缺席。
  2. [FYI] 测试独立核对覆盖 design Testing Strategy 第 3 项全部场景：真实宿主 derive 的 reasoning 求和与 routes 首次出现顺序（turn-usage.spec.ts:94-117）、按 `provider\0model` 去重（:119-139）、显式 0 上报（:141-156）、缺 reasoning/缺 routes 整体省略（:158-190）、route 归因不完整省略（:192-202）、未闭合轮与截断轮（:204-249）、真实 derive 非法计数/总量矛盾返回 undefined（:251-278）、注入 derive undefined/抛错降级（:280-346）、越界用量轮按 turn 去重与双缺口码（:348-393）、空日志/无轮次 none（:395-423）、切段原样传入（:425-454）、重复调用幂等且不改事件（:456-487）；不依赖宿主私有测试导出，仅用公开 `/client`。
  3. [FYI] `reasoningState` 的「usage 样本」以 `usageCountsOf(rawUsageOf(event))` 的合法计数为准：无 usage 样本（含仅 attempt 无 usage chunk）且无完整轮时判为 `none`，畸形样本按「跳过非法样本」视同缺席；与 design:382 形式定义及畸形样本处理一致，属非阻塞观察（rollup 后续使用时需注意该口径）。
- REMEDIATION: 无
- SUMMARY: 完整轮切段/仅完整段调 derive、排除轮次按 turn 去重与双缺口码、reasoning/routes 全有才出且 routes 按 `provider\0model` 保持首次出现顺序、unproven 抛错降级与 `reasoningState` 三态均符合 design 契约，18 条单测、oxlint 与边界核查通过，批准通过。
