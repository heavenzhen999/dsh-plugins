---
VERDICT: APPROVED
TASK: T23
RC: 0
EVIDENCE: task-back/impl-T23.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.3（回执 T23）· 第 1 轮评审
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 67 passed (67)` / `Tests 1699 passed (1699)`（评审自跑 `/tmp/rv-t23-test.log`）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=0（`tsc --noEmit` 无输出，`/tmp/rv-t23-tc.log`）
  - Lint: PASS — `oxlint --config .oxlintrc.json --deny-warnings` 本票三文件 RC=0，零告警（`/tmp/rv-t23-lint.log`）
  - TBD/TODO grep: CLEAN — 三文件 `TBD|TODO|FIXME|HACK|XXX` 零命中
  - Secrets grep: 非阻塞 — 命中均为测试负例夹具（`sk-live-006`、`sk-x`、`session=abc`，`route-store.spec.ts:138-192`），无真实凭据；实现文件零命中
  - Static checks: PASS — `route-store.ts` 仅 `import type`（无 type-only 当值用）、无新运行时依赖、唯一 import 为 `shared/route.ts`；`recommended?` 条件赋值与 `exactOptionalPropertyTypes` 口径一致
  - Boundary: WITHIN（`src/behaviors/route-store.ts`、`tests/behaviors/route-store.spec.ts`）+ 1 处受控外溢 `src/behaviors/balance-scheduler.ts`（见 FINDINGS 1）
  - Boundary audit: CLEAN — scheduler 侧只加可选回调 `onRound?: () => void`，回调无参、不 import 任何 route 模块，route 领域概念未进入取数边界；`evaluateRoute` / `route-config` 只读未改；无隐藏共享所有权
  - RED phase: VERIFIED — 落盘日志 `impl-T23.log:4-9`：RC=1 / `Cannot find module '../../src/behaviors/route-store.ts'` / `Test Files 1 failed | 66 passed` / `Tests 1685 passed`（= 基线），另含一次行为级真红（`MIN_REFRESH_MS` 使 interval 用例 `expected 2 to be 3`）
- FINDINGS:
  1. FYI（边界外溢，判为最小必要并接受）— `src/behaviors/balance-scheduler.ts` 不在 `_Boundary: behaviors/route-store_` 内。判定依据：① 既有外在行为零变更（回调可选、缺省 no-op、异常被吞、调用点在 `finally` 内且 `inFlight` 已清、promise settle 之前；既有 66 个测试文件全绿）；② 无等价替代表达（轮次由内部 `setInterval` 驱动，外部不可观测，组合根无法在不改 deps 契约的前提下拿到「一轮结束」这个点）；③ design `#### route-store`（:391）把「刷新绑定」明列为该边界职责。建议把这处触点补记进 tasks.md 3.x 或 design 注释，免后续轮次被当作新外溢。
  2. Suggestion（测试有效性）— `route-store.spec.ts:96-103`「工具面与端点面同一份结论」是同义反复：两个闭包都读同一个局部 `store` 变量，无论组合根是否真的只注入一份实例该用例都绿。任务卡的这条可观察完成在本边界内无法更强证明，真实跨面断言必须由 3.1（`GET /cost-panel/route`）与 3.4（`cost_route_pick`）从同一注入实例各读一次来给。
  3. Suggestion（口径张力）— design `Architecture > Existing Architecture Analysis:65` 声明刷新链「拉取式、无事件总线」；`onRound` 是 push 式单点回调（无注册表、消费者仍拉 `current()`），不构成总线，但再挂第二个回调就会滑向总线。建议在 design 或模块注释写明「单点回调，不得扩为订阅」。
  4. FYI（漏触发面）— `refreshProvider`（`balance-scheduler.ts:757-765`）不经 `tick`，故单家手动刷新不触发重算。当前成立（实例形态不发请求、无新数据；provider 形态下条目必然指向实例而已被剔除），但它依赖「条目必引用实例」这条跨模块不变量；该不变量若变化需回来补一条刷新链。
  5. FYI（时序备注）— `notifyIfServiceReady()`（`:435-447`，调用点 `executeInstances` `:695`）在 `onRound` 之前触发；若就绪回调的消费者在同一轮内同步读 `GET /cost-panel/route`，读到的是上一轮结论（同一轮内即被覆盖，窗口不跨 I/O）。不影响 3.1「同一响应内一致」的断言。
  6. Suggestion（守卫强度）— 「不落盘」用源码文本 grep（`route-store.spec.ts:271-276`），只能挡直接的 `node:fs` / 浏览器存储调用，挡不住经既有持久化模块（如 `balance-cache`）间接落盘；若后续票把结论交给缓存模块，需改结构性守卫。
- REMEDIATION: 无（本票非阻塞接受；FINDINGS 2/3/6 为后续票建议，1/4/5 为登记性备注）
- SUMMARY: 投影是真 allow-list 重建（含嵌套）且「恰四字段」断言具备变更敏感性，内存态为覆盖写+深副本、无持久化无定时器，两路刷新各一次重算、无新增计时器；唯一越界是 scheduler 一处可选回调，属最小必要且未改既有刷新语义。

## 证据明细

### 逐项核实（`git status --porcelain -uall` 实读：2 新文件 + 1 修改文件 + 回执）

| 任务要求 | 实测落点 | 判据 |
|---|---|---|
| 单例持有最近结论 / 覆盖写 / 直读 | `route-store.ts:120-140` | `latest` 单值；`update` 整份替换（`:127-130`，无字段合并，用例 `spec:75-85` 钉「旧 recommended 不残留」）；`current()` 无结论返回 `undefined`（`:132-134`，用例 `:69-73` 同时断言 `compute` 未被调用 = 不读盘残留） |
| 投影重建而非白名单拷贝 | `route-store.ts:68-79` | 顶层逐字段构造；`skipped` 逐行重建（`:70` 只取 `entryId`/`skipReason`）；`recommended` 逐字段重建（`:47-56`，`reasoningEffort` 条件带出）。**非 spread 白名单拷贝**，故上游对象原型/额外键无进入通道 |
| 字段集合恰等于四字段的断言强度 | `spec:120-133` | 三条互补：常量集合（`:120-122`，挡「往常量加第五个键」）、有推荐时 `Object.keys().sort()` 等值（`:124-127`，多一个键即红）、无推荐时键整个缺席（`:129-133`，同时挡住 `recommended: undefined` 形态）。双向钉死，非同义反复 |
| 不携带余额视图/凭据/请求头/响应体 | `spec:135-184` | 四类污染键（`balanceView`/`authorization`/`headers`/`raw`/`evaluatedAt`）先验 `Object.keys` 等值，再验 `JSON.stringify` 不含 7 个泄漏串；嵌套污染（跳过行 `view.apiKey`、推荐 `baseUrl`）单独一条（`:161-184`），**嵌套确不漏带** |
| 直读也走白名单 | `route-store.ts:124,133` | `clone = projectRouteVerdict`，入出各一次；用例 `spec:186-193` 污染写进、干净四字段读出 |
| 不落盘 | `route-store.ts` 全文 | 唯一 `import type`，无 fs/cache/localStorage；守卫用例 `spec:271-276` |
| 不新增定时器 | 两文件 | `route-store.ts` 无 `setInterval`/`setTimeout`；`vi.getTimerCount()===0`（`spec:257-263`）；scheduler 侧复用既有 `timer`（`:721`），`stop` 仍 `clearInterval`（`:740`） |
| 定时/手动各一次重算 | `balance-scheduler.ts:700-714` | 调用点仅三处且全部汇入 `tick`：`start()` `:733`、interval `:721-722`、`refreshNow()` `:754`，无旁路；`onRound` 在 `finally` 内、`inFlight=undefined` 之后、settle 之前调用一次。用例 `spec:229-255` 断言 start=1 / refreshNow +1 / interval +1 / stop 后不涨 |
| 无双触发 | `:701` | 串行化：在途轮次复用同一 promise，合并的手动刷新不多算一次，与 design「一轮一次」一致 |
| 直读返回副本（深） | `route-store.ts:128-133` | 出参经投影重建（含嵌套新对象/新数组）；用例 `spec:105-112` 改 `tier` 并 `push` 后内部不变 |

### 测试有效性抽查（是否钉住行为）

14 例中 12 例具备变更敏感性：移除投影 → 白名单 4 例 + 污染 2 例红；改黑名单拷贝 → 顶层与嵌套 `Object.keys` 等值例红；去 `clone` → 副本例红；去掉 `onRound` → 计数例红；覆盖写改合并 → `spec:75-85` 红；新增定时器 → `getTimerCount` 例红。仅 `spec:96-103` 为自比较（FINDINGS 2）。

### 门禁与计数独立复算

`git status --porcelain -uall` 四行（2 新 + 1 改 + 1 回执）；评审自跑 typecheck RC=0、test RC=0（67 文件 / 1699 例）；1699 − 14 = 1685，与 `impl-T23.log:9` 的 RED 基线逐数吻合，`locales.spec.ts` 未变故无 +5 漂移。

### 需求覆盖（只按原章节号）

需求 5.3（沿用既有定时刷新与手动刷新）→ `:700-714` 绑定 + `spec:229-255`；需求 6.4（只含判定所需信息）→ 投影白名单 + `spec:135-193`；需求 8.3（条目变更后结论同步）→ `recompute()` 同步现算 + 覆盖写（`route-store.ts:136-139`），端到端点（POST 内落配置→重算→回传）按 design `System Flows` 归 3.1，本票交付同步缝；需求 4.5（列表变化即时反映）同归 3.1。任务 `_Depends: 2.1_` 成立（`shared/route.ts:194-199` 的四字段 `RouteVerdict` 已由 2.1 落地，本票只读）。
