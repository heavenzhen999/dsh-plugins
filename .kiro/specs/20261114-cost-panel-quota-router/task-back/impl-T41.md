STATUS: READY_FOR_REVIEW
TASK: T41（4.1 端点集成用例）
RC: 0
EVIDENCE: task-back/impl-T41.log
---

## 变更摘要

1. 新增 `packages/dsh-cost-panel/tests/routes/route-integration.spec.ts`（1 文件 / 4 例）：harness 镜像生产组合根——真 `createRouteConfig` + `createRouteEvaluator` + `createRouteStore` + 真 `createScheduler({ onRound: () => routeStore.recompute() })`（`src/index.ts:376-435` 同形），端点由 `makeRouteReadRoute` / `makeRouteEntriesRoute` / `makeRouteLimitModeRoute` 现建，手动刷新入口用 `makeRefreshRoute`；时钟注入固定 `T0`，定时刷新由 `vi.useFakeTimers()` 推进，不真实等待。
2. 判据①「写入与随后的读取同源」：一次 `POST /entries` 恰好**一次**判定（计数）；判定入参配置 === 同响应回传的 `config`；`storeWrites[last] === evaluateCalls[last].verdict`（对象身份，证明判定产物原样覆盖内存态、中间无第二份结论）；响应结论 === `routeStore.current()`；随后 `GET /route` 顺序与结论与写入一致且**判定计数不增**。
3. 判据②「刷新不产生配置副作用」拆成两个 `it`（定时 / 手动各一，共 4 例）：前后配置快照逐字段相同、写入缝**零调用**、落盘值**引用未变**；同时两处都确实更新（余额滚动剩余 80→10、结论 `recommended`→`threshold-reached`），排除了「什么都没变所以零副作用」的空判。
4. 判据③「设置卡与路由列表同源」：设置卡侧走 `buildInstanceViews`（`/state` 与 `/refresh` 共用组装）读到的 `InstanceQuotaView` 与判定装配读到的**是同一个对象**（`toBe`，不是副本、不是两次结果相等）；额度一翻转两处同时翻转，取数/判定计数只随刷新轮次增（2/2）。
5. src/** 零改动（仅变异验证期间临时改过 `src/routes/route.ts` 并 `cp` 还原，`git diff packages/dsh-cost-panel/src/` 为空）；client/、tools/、文档、版本号、tasks.md 未碰，未提交。

## 证据明细

### ① 四条用例（`tests/routes/route-integration.spec.ts`）

| # | 用例名 | 打红的变异 |
| - | ------ | ---------- |
| 1 | `POST /entries 的 config 与 verdict 同源；GET /route 的顺序与结论与写入一致且不重算` | M1、M2 |
| 2 | `定时刷新只更新余额视图与结论：配置快照逐字段相同、写入缝零调用、落盘值未变` | M1、M4 |
| 3 | `手动刷新（POST /refresh）同样只更新余额视图与结论：配置零写入` | M1、M4 |
| 4 | `两处读到的是同一个 InstanceQuotaView 对象；额度一翻转，两处结论同时翻转且零重算` | M1、M3 |

三条判据对应票面三条要求；第二条按「定时／手动」两个触发各一例，故 4 个 `it`。

### ② 变异验证（4/4 均按预期打红，全部还原）

| 变异 | 位置 | 结果 |
| ---- | ---- | ---- |
| M1 GET 每次都重算（去掉「直读内存态」） | `src/routes/route.ts` 读端点（临时） | 4 例全红 ✔（读端点重算会让每例的判定计数断言失败） |
| M2 写端点算两遍（响应结论 = 第二次判定） | `src/routes/route.ts` `commitWrite`（临时） | 仅用例 1 红 ✔（`computes` 计数与 `storeWrites` 身份断言命中） |
| M3 额度取值每次返回副本（两套口径） | 测试 harness `getInstanceQuota`（临时） | 仅用例 4 红 ✔（`toBe` 身份断言命中） |
| M4 一轮刷新顺带写配置 | 测试 harness `onRound`（临时） | 用例 1/2/3 红 ✔（写入计数、快照、落盘引用三处命中） |

还原确认：`git status --porcelain` 只剩 `brief-T41.md` 与 `route-integration.spec.ts` 两个未跟踪文件，`src/` 零 diff。

### ③ 门禁实测

- `pnpm -C packages/dsh-cost-panel typecheck > /tmp/t41-tc.log 2>&1` → **RC=0**（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel test > /tmp/t41-test.log 2>&1` → **RC=0**，`Test Files 70 passed (70)` / `Tests 1763 passed (1763)`。基线（T34 回执）为 69 文件 / 1759 例，本票 **+1 文件 / +4 例**；无 `locales` 新增键，未触发 `locales.spec.ts` 的 ×5 参数化膨胀。
- 新文件格式与 lint：`oxfmt --write`（spec + brief）RC=0，`oxlint --config .oxlintrc.json --deny-warnings <spec>` RC=0。

### 需求落点

- 4.5「列表变化后结论立即反映」→ 用例 1：写入响应内 `config.entries` 顺序与 `verdict.recommended` 一致，且判定吃的就是同响应那份配置。
- 5.3「沿用既有定时刷新与手动刷新两条触发」→ 用例 2/3：两条触发都真实走 `scheduler` 的 `tick`（手动经 `POST /refresh`），各自一轮一次重算，余额视图与结论同步更新。
- 8.1「同一实例的额度状态在设置卡与路由列表一致」→ 用例 4：两处读到同一个 `InstanceQuotaView` 对象。
- 8.3「新增/删除/改动条目后列表状态与结论同步更新」→ 用例 1：写入后内存态即刻为响应结论，`GET /route` 直接读到它。

### 未完成 / 交接项（不越界）

- 4.2（P）承接界面与判定边界回补（空态文案、四类跳过文案的 UI 断言、损坏实例名弱化），本票只做端点集成。
- 4.3（P）承接工具出参白名单与旧入口残留扫描。
- 组合根侧（`src/index.ts`）的 `onRound` 接线由 2.3 落地、本票按同形镜像验证；若后续把刷新绑定改到别处，用例 2/3 的 harness 需同步（已在 harness 注释里标注 `src/index.ts:432-434` 这一真源）。
