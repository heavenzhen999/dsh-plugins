# Task Brief · T41（4.1 端点集成用例）

## 范围

只新增 `packages/dsh-cost-panel/tests/routes/route-integration.spec.ts`（集成：`routes/route` ↔ `route-config` ↔ `route-store` ↔ 真 `balance-scheduler`）。不改 `src/**`（除变异验证期间的临时改动，已全部还原）。

## 三条判据与「同源」的判据形态（不许用「两次结果相等」冒充）

| #   | 判据                                                                                                                           | 反作弊形态                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 一次条目写入后，同响应的 `config` 与 `verdict` 同源；随后 `GET /route` 的顺序与结论与写入一致                                  | ① 一次写入**恰好一次判定**（判定调用计数 = 1）；② 判定吃的那份配置与落盘受理的是**同一个对象**（`toBe`）；③ 响应结论 === `routeStore.current()`；④ 随后 GET 的判定计数**不增** |
| 2   | 定时刷新与手动刷新只更新余额视图与结论，不改配置                                                                               | 配置快照前后逐字段相同、写入缝零调用、落盘值**引用未变**；同时两处都确实变了（余额剩余 80→10、结论 recommended→`threshold-reached`）                                           |
| 3   | 同一实例的额度结论在设置卡（`buildInstanceViews` 组装，`/state` ↔ `/refresh` 共用）与路由列表（`GET /route` 结论）读到同一来源 | 两处拿到的 `InstanceQuotaView` 是**同一个对象**（`toBe`，不是副本）；且判定/取数计数只随刷新轮次增，两处读取各零重算                                                           |

## 装配（镜像 `src/index.ts` 组合根，不持真定时器）

- `createRouteConfig({ read: () => persisted, write: 只受理 + 排队, instances })`；`awaitRouteWrite` 成功才推进落盘值（与宿主 `configEditor.edit` 回滚语义同形）。
- `createRouteEvaluator({ getConfig, getActive, getInstanceQuota, now })`；`createRouteStore({ compute })`；`createScheduler({ …, onRound: () => routeStore.recompute() })`（与 `index.ts:432-434` 逐字同形）。
- 端点：`makeRouteReadRoute` / `makeRouteEntriesRoute` / `makeRouteLimitModeRoute`（本票主体）+ `makeRefreshRoute`（手动刷新入口，仅测试内引用）。
- 定时刷新用 `vi.useFakeTimers()` + `advanceTimersByTimeAsync`（不真实等待）；时钟注入固定 `T0`，避免 `fetchedAt` 抖动。

## 变异验证计划（每条用例都须能被一个真实变异打红）

| 变异                                      | 位置                                | 期望红    |
| ----------------------------------------- | ----------------------------------- | --------- |
| M1 GET 每次都重算（去掉「直读内存态」）   | `src/routes/route.ts` 读端点        | 用例 1、3 |
| M2 写端点算两遍（响应结论与内存态各一份） | `src/routes/route.ts` `commitWrite` | 用例 1    |
| M3 额度取值每次返回副本（两套口径）       | 测试 harness                        | 用例 3    |
| M4 一轮刷新顺带写配置                     | 测试 harness                        | 用例 2    |

## 红线

- 不碰 client/ 组件行为、tools/、文档、版本号；不提交。
- 用例不依赖真实定时器等待。
