## Review Verdict
- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: PASS — 聚焦 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-fold.spec.ts --maxWorkers=1` RC=0，18 passed (18)；包级 typecheck RC=2，11 errors 全在旧中间态文件（usage-index.ts 8、usage-index.spec.ts 2、usage.spec.ts 1），新模块与新测试 0 个错误
  - TBD/TODO grep: CLEAN（usage-fold.ts、usage-fold.spec.ts）
  - Secrets grep: CLEAN
  - Static checks: PASS — `oxlint --deny-warnings` 对两新文件 RC=0；未 import 宿主导出或私有测试导出，仅复用 event-source.ts
  - Boundary: WITHIN — 仅新增 `src/host/behaviors/usage-fold.ts`、`tests/host/behaviors/usage-fold.spec.ts`、`task-back/impl-2.1.md`；未改 tasks.md、旧模块或其它文件
  - Boundary audit: CLEAN — 纯模块无宿主服务注入、无反向依赖、无跨边界协作；无 Map/Set/事件副本，仅常数标量 + 单个 last 槽
  - RED phase: VERIFIED — impl-2.1.log 记录创建模块前聚焦测试因 `usage-fold.ts` 模块解析失败（1 failed suite），随后 GREEN 18 passed
- FINDINGS:
  1. [FYI] 独立执行宿主 `@deepseek-ai/dsh-token-meter@0.4.0-rc.2` 的 `tokenUsageProjectionDefinition.apply`（stateVersion 3）跑 spec 中同一 fixture，wire view = `{uncachedInputTokens:225, outputTokens:57, cacheReadTokens:33, cacheWriteTokens:23}`，与测试硬编码 `hostWireView` 相等；另以 500 轮随机事件流做差分比对，`foldUsageEvents` 与宿主 totals 全部一致。
  2. [FYI] `foldUsageEvents` 逐分支镜像宿主 apply：`assistant/message` 的 `data.usage` 优先、否则取 `data.stream` 尾 usage chunk；同键同值（含 finish 关槽）不重复计；同键替换 `totals - previous + next`；不同键追加；`llm/retry-started` 仅命中当前槽时关槽；带 finish chunk 的 `assistant/attempt` 先计入再关槽；无合法样本的 finish attempt 不关槽。
  3. [FYI] `summarizeUsageSamples` 的 turns/steps 去重采用「与上一有效样本比较」的常数状态实现，依赖 design 前置条件「事件按原始顺序给出」（同 turn 样本连续）；符合 O(1) 无常驻 Map 约束，乱序输入会重复计，属设计前提而非缺陷。
  4. [FYI] `usageReports`/`reasoningReports` 经 `validSampleOf` 同时要求样本计数合法与 `(turn, step)` 合法，与旧 usage-index「无 (turn, step) → 幂等键不成立，不采信」及 design 畸形样本跳过口径一致；畸形/缺字段输入测试均不抛错。
- REMEDIATION: 无
- SUMMARY: O(1) 四桶折叠与宿主 stateVersion 3 语义逐分支一致并经宿主实测与随机差分核验，窗口样本统计、幂等与常数状态符合规格，新增文件在边界内，批准通过。
