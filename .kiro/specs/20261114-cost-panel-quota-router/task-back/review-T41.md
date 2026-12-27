---
STATUS: APPROVED
TASK: T41（4.1 端点集成用例）
RC: 0
EVIDENCE: task-back/review-T41.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1 端点集成用例
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → RC=0，70 文件 / 1763 例；基线 69/1759，本票 +1 文件 / +4 例）
  - TBD/TODO grep: CLEAN（0 命中）
  - Secrets grep: CLEAN（1 命中为 `route-integration.spec.ts:279` 的 `'sk-instance'`，keyResolver 假值桩，非真实凭据）
  - Static checks: PASS（`pnpm -C packages/dsh-cost-panel typecheck` → RC=0）
  - Boundary: WITHIN（唯一新增代码文件 `packages/dsh-cost-panel/tests/routes/route-integration.spec.ts`；`git diff packages/dsh-cost-panel/src` 输出 0 行，`git status --porcelain -uall` 仅 3 个未跟踪文件：spec 文件 + `task-back/{brief,impl}-T41.md`）
  - Boundary audit: CLEAN（只加测试；未改 route / route-config / route-store / index 接线，未新增导出，未碰 client、tools、文档、版本号、tasks.md）
  - RED phase: VERIFIED（测试类任务以变异证据替代 RED；独立复核 3/3 变异按预期打红，非「写完就绿」）
- FINDINGS:
  1. 判据①「同源而非各自重算」**成立**。读端点侧靠判定调用计数：harness 的 `computes()` 只经包装过的 `evaluateRoute` / `routeStore.compute` 递增，而这两条正是读端点仅有的重算通道（`routes/route.ts:525` 的 `current() ?? update(evaluate(...))` 与 `route-store.recompute`）；写入侧靠「一次判定 + 计数 + `storeWrites[last] toBe evaluateCalls[last].verdict`」对象身份。独立变异 A（读端点恒重算）→ 4/4 全红；变异 B（`commitWrite` 多算一遍）→ 仅用例 1 红。
  2. 措辞过强（非缺陷）：报告把「算两遍再挑一份」归因给身份断言，实测变异 B 由**计数断言**命中（`expected 3 to be 2`），身份断言在「两遍都取第二份」时不会命中。判据整体仍成立。
  3. 判据③「设置卡与路由列表同源」**成立**：`buildInstanceState` 以 `{ quota }` 直搬对象（`routes/state.ts:165`），用例 4 的 `toBe` 断言针对真实身份而非两次结果相等。独立变异 C（`quota: { ...quota }` 下发副本）→ 仅用例 4 红。
  4. 刷新副作用判据**成立**：定时与手动各一例，均断「快照逐字段相同 + 注入写缝计数为 0 + 落盘值引用未变」，且两例都同时断言余额与结论确实翻转（排除「什么都没变所以零副作用」的空判）。定时用 `vi.useFakeTimers()` + `advanceTimersByTimeAsync`，手动走 `POST /refresh → scheduler.refreshNow()`，均无真实等待。
  5. 装配贴近生产组合根：真 `createRouteConfig` / `createRouteEvaluator` / `createRouteStore` / `createScheduler` + 真 `makeRoute*Route` / `makeRefreshRoute`，仅宿主落盘缝与探针打桩；`onRound: () => routeStore.recompute()` 与 `src/index.ts:432-434` 同形，被测链路未被替换成 mock。
  6. Suggestion：用例 1 第 377 行对「判定入参配置」用 `toEqual`，而 impl 摘要写作 `===`。若要钉住 design 的「用第 2 步权威配置算结论、不重读配置」，改为 `expect(writeCall?.config).toBe(h.writes.at(-1))`（`writes` 记录的正是写缝受理对象）。当前强度仍能抓住「读到落盘前的旧配置」（顺序不同即 toEqual 失败），故不阻塞。
  7. Suggestion：集成面只覆盖 `move`；`add` / `remove` / `update` 的「写入后同源」留在 `tests/routes/route.spec.ts` 单元面（14 处 op 断言）。
  8. FYI：harness 的 `onRound` 是组合根的镜像而非同源代码，组合根改接线时本文件不会自动跟随（已在注释标注 `src/index.ts:432-434` 真源）。
- REMEDIATION: N/A
- SUMMARY: 只加一份集成测试文件、src 零改动；三条判据各自可被独立变异打红（独立复核 3 个变异），门禁 typecheck / test 均 RC=0，可接受。

## 证据明细

| 变异（本评审独立执行） | 改动 | 结果 |
| --- | --- | --- |
| A 读端点恒重算 | `src/routes/route.ts:525` 去掉 `current() ??` | RC=1，用例 1/2/3/4 全红 |
| B 写端点算两遍 | `commitWrite` 内多调一次 `evaluate(next)` | RC=1，仅用例 1 红（计数断言） |
| C 设置卡下发副本 | `src/routes/state.ts:165` → `{ quota: { ...quota } }` | RC=1，仅用例 4 红（`toBe` 身份断言） |

- 三次变异均以 `/tmp/*.bak` 还原；复核 `git diff packages/dsh-cost-panel/src` 为 0 行；无 `.only` / `.skip`。
- 门禁原始输出：`/tmp/t41-tc.log`（typecheck，RC=0）、`/tmp/t41-test.log`（test，RC=0，1763 passed）。
