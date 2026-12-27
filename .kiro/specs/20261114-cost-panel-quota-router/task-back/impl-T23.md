---
STATUS: READY_FOR_REVIEW
TASK: T23
RC: 0
EVIDENCE: task-back/impl-T23.log
---

## 变更摘要

- 新增 `src/behaviors/route-store.ts`：`createRouteStore({ compute })` 持有最近一次 `RouteVerdict`——`update()` 覆盖写（不合并）、`current()` 直读（副本）、`recompute()` 现算即覆盖；结论纯进程内存，无持久化、无定时器。
- 投影白名单 `projectRouteVerdict()`（`:68`）是 **allow-list 重建**：按 `ROUTE_VERDICT_FIELDS`（`:33`，tier/entriesEmpty/recommended/skipped）逐字段重建，`recommended` 与 `skipped` 嵌套同样重建；凡不在白名单的键（`BalanceView`、`apiKey`、`authorization`、`headers`、`raw`、`evaluatedAt`）一律不复制。`update`/`current`/`recompute` 三处出入都过它，消费方改不到内部对象。
- 刷新绑定走注入：`createScheduler` 新增可选 `onRound?: () => void`（`balance-scheduler.ts:157`），在 `tick` 的 `finally` 里调用一次（`:707`，在 promise settle 之前，故手动刷新返回时结论已更新）。定时刷新与手动刷新都汇入 `tick`，各触发一次重算；与在途轮次合并时一轮一次；回调抛错被吞掉，不影响取数结果。**未新增任何定时器**，既有 interval 原样复用。
- 单例口径：组合根建一份 `createRouteStore` 并把同一实例注入工具面（`cost_route_pick`）与端点面（`GET /cost-panel/route`）即每进程一份；本模块不做隐式全局可变状态。实际接线（`compute` 的入参装配 + `onRound` 传参）属 3.1/3.4 的组合根工作，本票只交付缝。
- 新增 `tests/behaviors/route-store.spec.ts` 14 例：内存态读写 5（首读 undefined / 覆盖写不残留 / recompute 计数 / 两面同结论 / 读副本）、投影白名单 6（白名单常量 / 恰四字段 / 无推荐时键缺席 / 四类污染不出门含序列化文本 / 嵌套白名单 / 直读也走白名单）、刷新绑定 2（真实 scheduler：start=1、refreshNow=+1、interval=+1、stop 后不涨；recompute/update 后 `getTimerCount()===0`）、不落盘 1（实现文件无 `node:fs`/`readFile`/`writeFile`/`localStorage`）。
- 门禁：typecheck RC=0；全量 test RC=0（67 文件 / 1699 例，基线 1685 + 14 = 本票新增，无文案键故无 +5）；oxlint 0 告警；oxfmt 通过。边界：只新增 2 文件 + scheduler 6 行最小接线，routes/tools/client/文档/版本号未动。

## 证据明细

### 任务边界核对

| 项 | 落点 | 判据 |
|---|---|---|
| 单例持有最近结论 / 覆盖写 / 直读 | `src/behaviors/route-store.ts:120-139` | `latest` 单值；`update` 整份替换（无合并）；`current()` 无结论时 `undefined`（不读盘残留，由首次 `recompute` 补齐） |
| 投影只含结论四字段 | 同文件 `:33`（白名单常量）、`:68-84`（`projectRouteVerdict`） | 重建而非删除；`Object.keys()` 排序后恰等于四字段；`recommended` 无值即整个键缺席 |
| 不携带余额视图 / 凭据 / 请求头 / 完整响应体 | 同文件 `:50-84` | 四类污染键 + 嵌套行污染在用例中逐一验证，含 `JSON.stringify` 文本级 `not.toContain` |
| 绑定既有定时刷新与手动刷新各一次 | `src/behaviors/balance-scheduler.ts:157`（依赖面）、`:701-713`（`tick` 收尾） | 两路都汇入 `tick`；`onRound` 每轮一次；用例断言 start=1 / refreshNow=+1 / interval=+1 / stop 后不变 |
| 不新增定时器 | `route-store.ts` 全文 | `vi.getTimerCount()===0`（重算与覆盖写之后）；scheduler 侧沿用既有 `setInterval`，未新增计时器 |
| 不落盘 | `route-store.ts` 全文 | 结构性守卫用例扫描实现文件，无 `node:fs` / `readFile` / `writeFile` / `localStorage` / `sessionStorage` |
| 工具面与端点面同一份结论 | `route-store.ts:120-139` | 同一 store 实例的两个读面 `toEqual`；且读的是副本（改返回值不写坏单例） |
| 只碰 `behaviors/route-store` 面 | `git status --porcelain -uall` | 仅 `M balance-scheduler.ts`（最小接线）+ 两个新文件；`evaluateRoute` 与 `route-config` 只读未改 |

### 设计约束落实

- **值对象恰四字段**：按 design `#### route-store` 与 `Data Models` 的 `RouteVerdict` 定稿（tier / entriesEmpty / recommended? / skipped）。tasks.md 早期「五字段」措辞漂移未采纳，**未新增 `evaluatedAt` 之类第五字段**；用例 `无推荐时 recommended 整个键缺席` 与 `字段集合恰等于四字段` 双向钉死这一点。
- **结论与配置同源**：`recompute()` 是同步的（判定链纯函数、不读时钟），`onRound` 又在 `finally` 里于 promise settle 前调用，故手动刷新/写操作的调用方拿到返回值时结论已就位——3.1 的 `POST /route/entries` 可直接「落配置 → recompute → 回传」。
- **不落盘理由**：与 `balance-cache` 方向一致（余额视图落盘、判定结论可随时重算），故重启后无结论属实然状态，不在 store 里做还原逻辑。
- **`onRound` 的边界取舍**：`refreshProvider` 在实例形态下不发请求（无新数据可重算），provider 形态下又无实例可引用条目，故它不经过 `tick`、也不触发重算——已在依赖注释里写明，不额外造一条刷新链。

### RED → GREEN

- **RED**：只建用例、未建实现时整包 `test` → **RC=1**，`FAIL tests/behaviors/route-store.spec.ts` / `Cannot find module '../../src/behaviors/route-store.ts'`，`Test Files 1 failed | 66 passed`，`Tests 1685 passed`（= 基线，新用例未加载）。
- **中途一次真红（有价值）**：实现与 `onRound` 接线落地后，绑定用例报 `expected 2 to be 3`——`MIN_REFRESH_MS = 30_000`，用例里拿 `1000ms` 的配置推进 `setInterval` 不触发。用例改为按 `MIN_REFRESH_MS` 配与推进后转绿，印证「定时刷新确实经既有 interval 触发重算」而非旁路。
- **GREEN**：`typecheck` **RC=0**；全量 `test` **RC=0**，`Test Files 67 passed`、`Tests 1699 passed`（1685 + 14，`locales.spec.ts` 未变，无 +5 漂移）。

### 门禁实测

- `pnpm -C packages/dsh-cost-panel typecheck > /tmp/t23-tc.log 2>&1` → **RC=0**（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel test > /tmp/t23-test.log 2>&1` → **RC=0**，`67 passed` / `1699 passed`，3s 级。
- `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings <本票三文件>` → **RC=0**（零告警）。
- `npx oxfmt --check <本票三文件>` → **RC=0**（首轮 spec 有格式差异，已 `oxfmt` 就地修好并复检）。
- 未跑 `pnpm check:all`（全仓门禁含 build/check:git，本票无提交；提交由控制器按流程处置）。

### 未覆盖面与后续票

- **实际接线未落**：`compute()` 的入参装配（`route-config` 读取 → `evaluateRoute` 入参 → 档位）与 `createScheduler({ ..., onRound: () => store.recompute() })` 的传参都在组合根，按 design 的依赖表分别由 3.1（`routes/route.ts`）与 3.4（`tools/cost-route-pick.ts`）落地；本票交付的是这两处唯一需要的缝（`recompute` + `onRound`），不抢它们的文件面。
- **`/state` 与 `GET /cost-panel/route` 的一致性断言**属 3.1/3.4 的端点/工具面用例，本票只在 store 层验证「同一实例两读相等」。
- 中间态包级门禁：本票落地后整包 typecheck/test 全绿（见上），未出现其他票造成的暂时性红。
