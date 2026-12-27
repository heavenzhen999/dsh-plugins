---
STATUS: READY_FOR_REVIEW
TASK: T21
RC: 0
EVIDENCE: task-back/impl-T21.log
---

## 变更摘要

- 新增 `src/behaviors/route.ts`：`evaluateRoute(input): RouteVerdict` 判定纯函数，附 `RouteEvaluationInput` / `RouteInstanceView` 两类型（与 design `#### evaluateRoute` 的 Service Interface 逐字段一致）。
- 判定按 design `### 判定表` 九行逐行落地（两档差异只在「有 `ok` 视图」分支），窗口判据复用 `quota.ts` 的 `evaluateWindowQuota`，不另写阈值语义（`thresholds[instanceId]` 缺键走其默认值）。
- 顺序语义按裁决后的 `###### 流程层决策`：逐条**完整评估、不短路**；第一个自身可用的条目成为推荐，其后自身可用的条目记 `lower-priority` 计入 `skipped`，`skipped` 覆盖全部未入选条目。
- `src/shared/route.ts`：`RouteSkipReason` 加第六值 `lower-priority`，`ROUTE_SKIP_REASONS` 同步收尾（顺序 = 判定表出现顺序），头注与类型注释由五值改六值。
- `src/client/i18n/index.ts`：`KEY.routeSkipLowerPriority` + zh「可用但优先级低」+ en「Usable, lower priority」四处落点齐备（`CostPanelKey` 自动派生）。
- 测试同步：`tests/behaviors/route.spec.ts`（新增六值域、两条都可用、推荐后夹跳过条目三例，判定表仍逐行驱动）、`tests/shared/route.spec.ts`（`SKIP_REASON_MATRIX` 加第六值 + 六值断言）、`tests/client/i18n/route-locales.spec.ts`（清单 24 → 25）。
- 评审整改（措辞就地改写，无行为改动）：`shared/route.ts` 的 `skipped` 说明改「含排在推荐之后、自身可用的条目」、节标题补第六值 `lower-priority`；`tests/behaviors/route.spec.ts` 头注与次实例注释的「顺序短路」改「逐条完整评估（不短路）」；`tests/shared/route.spec.ts` 头注「跳过原因五值」及成员面注改「六值」。
- 未读时钟（`tier` 入参）、不读文件、不发请求；未触碰 `route-config` / `route-store` / `routes/**` / `client/settings/**`，未改 `tasks.md`，未 `git add`/`commit`。

## 证据明细

- RED（日志第 1–364 行）：三份受影响用例同跑 `pnpm exec vitest run --maxWorkers=1 tests/behaviors/route.spec.ts tests/shared/route.spec.ts tests/client/i18n/route-locales.spec.ts` → `Tests 11 failed | 93 passed (104)`，RC=1。失败面正是六值新口径：`跳过原因取六值域` `expected [ 'instance-broken', …(4) ] to have a length of 6 but got 5`；`两条都可用：首条推荐，次条 lower-priority` `expected [] to deeply equal [ { entryId: 'e2', …(1) } ]`；`恰为六值` 集合不等；`KEY 缺：routeSkipLowerPriority`。
- GREEN（日志第 366–383 行）：同三条命令重跑 → `Test Files 3 passed (3)`、`Tests 104 passed (104)`，RC=0。
- 最终验证（日志第 385–468 行）：`pnpm -C packages/dsh-cost-panel typecheck` → `TYPECHECK RC=0`（`ExactMembers<RouteSkipReason, keyof typeof SKIP_REASON_MATRIX>` 与 `ExactKeys` 守护同绿）；`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → `Test Files 65 passed (65)`、`Tests 1642 passed (1642)`，`TEST RC=0`。
- 用例增量核对：本轮 1633 → 1642 共 +9，构成为 `route.spec.ts` +3（六值域自检、两条都可用、推荐后夹自身跳过条目）、`shared/route.spec.ts` +1（第六值不属四类窗口原因）、`route-locales.spec.ts` +5（`locales.spec.ts` 按 `zhKeys` 参数化，新增 1 键固有 +5）。
- 判定表 ↔ 用例映射不变：表 34 行仍逐行落在 `TABLE` 常量里（实例缺失 / `broken` / 时段不符两向 / 视图键缺失 / `unauthorized` / 三个非 ok 状态 / 无窗口数据 / 剩余低于下限 / 恰等于下限 / 全零 / 仅 5h 零 / 健康两档 × 三种时段声明）；表外钉 `status='disabled'` 与 `fetchedAt=0` 归 `status-missing`。
- 顺序语义用例：`两条都可用 → 首条推荐、次条 lower-priority`（不短路）；`推荐之后夹着自身跳过的条目 → 保留自身原因，不被 lower-priority 覆盖`；`无可用条目 → skipped 覆盖全表`；`推荐必不在 skipped 内且 id 唯一`。
- 纯函数守护不变：`不读时钟` 以 `vi.spyOn(Date, 'now')` 断言判定期间零调用；`返回值只有四字段` 断言结论与跳过记录的键集。
- 评审整改后重跑（日志第 470–553 行）：`pnpm -C packages/dsh-cost-panel typecheck` → `TYPECHECK RC=0`；全量 `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → `Test Files 65 passed (65)`、`Tests 1642 passed (1642)`，`TEST RC=0`（用例数不变：只改注释措辞，无行为改动）。
- 文案未落稿项：`design/cost-panel-sidebar/route.html` 的跳过行只画了四类原因，「可用但优先级低」待 3.2 界面任务落稿，故 `route-locales.spec.ts` 的 `PROTOTYPE_KEYS`（17 条原型对账）不纳入该键，仅设计清单 25 条与字典对账。
