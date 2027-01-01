## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS — 独立实测 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-reader.spec.ts --maxWorkers=1` RC=0，1 passed file / 29 passed (29)；`pnpm -C packages/dsh-cost-panel test` RC=1，92 passed / 3 failed（失败文件为已知旧中间态 `usage-index.spec.ts`、`usage.spec.ts`、`rollup.spec.ts`，均依赖待删除的 `usage-index`/`snapshotEvents`；`usage-reader.spec.ts` 通过）；包级 typecheck RC=2 共 11 errors，全部位于 `usage-index.ts`(8)、`usage-index.spec.ts`(2)、`usage.spec.ts`(1)，两新文件 0 errors
  - TBD/TODO grep: CLEAN（usage-reader.ts、usage-reader.spec.ts）
  - Secrets grep: CLEAN
  - Static checks: PASS — `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两新文件 RC=0；`pnpm exec oxfmt --check` 两新文件 RC=0
  - Boundary: WITHIN — `git status --porcelain` 仅新增 `src/host/behaviors/usage-reader.ts`、`tests/host/behaviors/usage-reader.spec.ts`、`task-back/impl-3.1.md`（加本评审文件）；无 tracked diff，未改 `tasks.md`、旧模块、其它包或规格
  - Boundary audit: CLEAN — reader 仅导入 `event-source.ts`、`usage-fold.ts`、`usage-projection.ts`、`turn-usage.ts`，不直接 import 宿主 d.ts/服务；未越界实现 3.2 的 delta 快照/LRU/差分，未修改旧 `usage-index`/`rollup`/`install`/tool
  - RED phase: VERIFIED — impl-3.1.log 记录 `usage-reader.ts` 模块缺失导致 suite 解析失败 RC=1（0 tests），随后 GREEN 29 passed
- FINDINGS:
  1. [FYI] 逐条核对实现与 design.md:161-181、425-512、686-759、772：`read` 先读 live 会话与日志（usage-reader.ts:265-268），日志可读时按 seq 稳定排序并取尾部 seq（:170-182、287-288），live 投影（需存在 live 会话、投影适配器已拒 `meta.error`/畸形，且 `asOfSeq >= seqTo`）→ 缓存投影（有 header 且 `asOfSeq >= seqTo`）→ `foldUsageEvents` 选源（:290-309）；header 解析严格按 live `session.header` → 日志 header → `resolveHeader`（:151-160、277、300），并在采用 live 投影时跳过缓存与 `resolveHeader`（测试 :148-151 证实）。事件可读时 `seqFrom:0`、`seqTo` 为尾部 seq（空日志 -1），`complete = excludedTurns===0`，`sources` 仅含实际采用来源，`gaps` 取完整轮聚合缺口并去重；`turns`/`steps`/`usageReports`/`reasoningReports` 仅在事件可读时由 `summarizeUsageSamples` 扫描窗口（:311-312、325-336），四桶与完整轮聚合的 `reasoningTokens` 合并正确（`withReasoning` :249-251），`reasoningRatio` 仅在 reasoning 可证、complete 且 output>0（:315-318），`routes` 仅聚合给出时出现（:338）；空日志为 `complete:true`、`sources:['events']`、`seqTo:-1`、`reasoningState:'none'`（测试 :465-493）。
  2. [FYI] 事件不可读（readLog 抛错/返回 undefined/无 events 数组）时：live 投影可用则返回投影四桶，否则用 header 尝试缓存投影，均标 `events-unavailable`、`complete:false`、`seqFrom:0`、`seqTo:asOfSeq`、turns/steps/counts 0、省略 reasoning/routes/ratio（usage-reader.ts:222-247、270-285；测试 :369-436、618-646）；两者皆无返回固定 `unreadable-session` 形状（:195-220、284），与真实空会话可区分；空 sessionId 不触达 seams 直接返回不可读（:261-263；测试 :538-577）。所有 seam（now/liveSession/readLog/resolveHeader/projections 及投影方法、完整轮 derive）均经安全包装或外层 catch，`read` 不抛错（:89-145、265-343；测试 :579-616、648-691）。
  3. [FYI] `createUsageReader(seams, derive?)` 的可选第二参超出 design.md:502 的单参签名，但向后兼容且与 design.md:509「测试可直接 stub … derive」一致；`read` 当前忽略 `opts.delta`（`_opts`）符合任务边界（delta 由 3.2 实现）；不可读/投影-only 读数的内部 `reasoningState` 取保守值 `'unreported'`，不向外泄露也不错误声明 reasoning 可证。均非阻塞。
  4. [FYI] 测试独立核对覆盖任务可观察完成全部场景：live 投影主路径、冷会话缓存命中与 live/日志 header 优先级、缓存水位滞后回退 events、live 水位滞后回退缓存、无投影服务/无可用快照走 events、事件不可读但 live/缓存投影可用、全部不可读、空日志、live/缓存 `meta.error` 降级、空会话 id、各 seam 抛错、部分完整轮缺 reasoning 整体省略、未闭合轮排除与 `complete:false`、output=0 省略比例、缺路由归因省略 routes、乱序 seq 排序且不改入参、缺 seq 下标兜底、重复查询幂等且无常驻副本（usage-reader.spec.ts 全 29 条，均在实现缺失时 RED，断言字段与新 schema 一致）；实现未定义模块级 Map，每次 `read` 只引用当次 seams 返回值，不保留逐会话/逐槽常驻索引。
- REMEDIATION: 无
- SUMMARY: 来源优先级与水位条件、header 解析顺序、事件不可读/全部不可读固定形状与空会话区分、完整轮 reasoning/routes/ratio 条件、覆盖度字段、seam 容错与无驻留状态均符合 design 与任务边界，29 条单测、静态检查与边界核查通过，批准通过。
