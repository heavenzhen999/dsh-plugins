---
STATUS: DONE
SCOPE: T21
RC: 0
EVIDENCE: task-back/impl-T21.log
---

## 变更摘要
- 任务 2.1 通过。`src/behaviors/route.ts` 的 `evaluateRoute` / `judgeEntry`：逐条完整评估、不短路，首个自身可用条目成为推荐，其后自身可用者记 `lower-priority`；两档差异只在「有 `ok` 视图」分支，无视图与 `unauthorized` 两档同判；纯函数（无 `Date` / `fs` / `fetch`，`tier` 由入参传入）。
- 本票触发一次 spec 裁决（用户拍板）：原 design 同时要求「短路不再评估」与「为全部条目输出跳过原因」，而五值里没有「可用但未入选」的原因——自相矛盾。最终加第六值 `lower-priority`（可用但优先级低）、改全评估。`design.md` 改 7 处，`tasks.md` 改 7 处，文案由控制器定死（zh `可用但优先级低` / en `Usable, lower priority`）。
- 六值在 `RouteSkipReason` / `ROUTE_SKIP_REASONS` / `KEY` + `CostPanelKey` + `zh` + `en` / 文案键清单（25 条）/ 清单快照五处一致。
- typecheck RC=0；全量 65 文件 / 1642 通过（独立评审者本轮实跑复核，代码此后未改，复用）。
- 评审 APPROVED（第 1 轮驳回后整改闭合，`REMEDIATION: 无`）。

## 证据明细
- typecheck：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- 全量套件：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，65 files / 1642 passed。
- RED：六值轮次三份受影响用例 11 failed | 93 passed，失败面为「长度 6 但得 5」「`skipped` 缺 `lower-priority`」「KEY 缺 `routeSkipLowerPriority`」。
- 判定表 34 行逐行落地，含实例已损坏与不在适用时段两档；「全部窗口为零」在阈值档为 `threshold-reached`、不可用档为 `unavailable`。
- 行为面：`src/behaviors/route.ts` 187 行，`judgeEntry` 对每条无条件调用、无提前 `return`；`Date.now` 探针零调用。
- 第 1 轮驳回项已改净：`未被评估` 零命中，`短路` 仅剩「不短路 / 逐条完整评估」，`五值` 仅剩六值语境内的位次描述。
- 承接项（已记入 `tasks.md`）：3.2 需在原型补第六类原因行，`PROTOTYPE_KEYS` 17→18，`route-locales.spec.ts:50` 的「其余 8 条」改 7 条。
