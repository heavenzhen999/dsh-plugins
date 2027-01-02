---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要
- 新增 `packages/dsh-cost-panel/src/host/behaviors/usage-reader.ts`：导出 `createUsageReader`、`UsageReader`、`UsageReaderSeams`、`UsageCoverage`、`SessionReading`、`SessionEventLog`、`SessionHandle`、来源/缺口枚举。
- `read(sessionId, opts)` 经 seams 读日志与 live 会话，按 live header → 日志 header → `resolveHeader` 的优先级解析 header；空会话 id 直接返回不可读读数且不触达 seams。
- 事件可读时按 seq 排序（缺 seq 以下标兜底，不改入参）得 `seqTo`；四桶按 live 投影（`asOfSeq >= seqTo`）→ 缓存投影（`asOfSeq >= seqTo`）→ `foldUsageEvents` 选源；`sources` 只记实际采用的单一来源。
- 完整轮聚合始终基于日志事件，映射 `completeTurns`/`excludedTurns`/`gaps`/`reasoningTokens`/`routes`/`reasoningState`；`reasoningRatio` 仅在累计、reasoning 可证、`complete===true` 且 `outputTokens>0` 时给出。
- 事件不可读但投影/缓存可用时返回四桶并标 `events-unavailable`、`complete:false`、`seqFrom:0`/`seqTo:asOfSeq`、`turns/steps` 与计数为 0，省略 reasoning/routes/ratio；两者皆无返回固定 `unreadable-session` 形状（`sources:['none']`、`seqTo:-1`、四桶 0）。
- 所有 seam 调用安全降级，`read` 不向调用方抛错；不保留逐会话/逐事件/逐槽常驻状态，重复读取每次重新求值 seams。
- 复用 `event-source.ts`、`usage-fold.ts`、`usage-projection.ts`、`turn-usage.ts` 类型与函数，不修改旧 usage-index/rollup/install/tools，不实现 3.2 delta/LRU。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/usage-reader.spec.ts`（29 条）：覆盖投影主路径、冷缓存/header 优先级、水位回退、无投影/无缓存、事件不可读部分投影、全部不可读、空日志、`meta.error`、空会话 id、seam 抛错、reasoning/routes/ratio 条件、排序与缺 seq、幂等与无常驻副本。
- CONCERNS：包级 typecheck RC=2、11 errors 全部位于既知中间态旧文件（`usage-index.ts` 8、`usage-index.spec.ts` 2、`usage.spec.ts` 1），新模块与新测试 0 类型错误；未改 `tasks.md`、旧文件或其它包，未 git commit。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-reader.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed suite / 0 tests（`usage-reader.ts` 尚未创建，模块解析失败）｜ 日志 `task-back/impl-3.1.log`。
- GREEN（最终，重构与格式化后）：同一聚焦命令 ｜ RC=0 ｜ 1 passed file / 29 passed（29）｜ 日志 `task-back/impl-3.1.log`。
- 包级 typecheck：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 11 errors，全部位于既知中间态旧文件（`src/host/behaviors/usage-index.ts` 8、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 1）；新模块与新测试 0 类型错误。
- lint/format：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（两新文件）｜ RC=0；`pnpm exec oxfmt --check`（两新文件，格式化后）｜ RC=0。
- 原始输出日志：`task-back/impl-3.1.log`（相对 spec 目录）。
