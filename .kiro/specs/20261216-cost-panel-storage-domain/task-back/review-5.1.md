---
STATUS: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md
---

## 变更摘要

- 独立核实真实 `git diff`：唯一源码改动 `packages/dsh-cost-panel/src/index.ts`（+131/−30），未触碰 tests/docs/其它源文件，`_Boundary_: CompositionRoot` 内。
- `apply` 改 async（`Promise<void>`）：先建 `LegacyStorageMigration` + `CostPanelDomainStore`，`await store.ensureReady()` 后才注册路由/工具/调度器；未就绪只 `warn`（含 `store.lastError()`）并继续装配。
- `storageDomainSeam()` 惰性 `ctx.get('storageDomain')` + try/catch + 能力键 `cost-panel-storage-domain`；`inject` 仍 `['webServer','tools','sessionQuery']`，上游凭据/发现/`credentials/reference-updated` 接线未动。
- `getConfig()` 就绪取 `readConfigValues(cfg, snapshot.state)`，未就绪回落旧投影并在服务已出现时惰性 `void store.ensureReady()`；就绪动作集中在 `onDomainReady()`（`routeStore.recompute()` + `bumpReadyRefresh()` + `migration.scheduleCleanup()`），初始就绪在装配完成后执行一次、迟到就绪经 `store.onReady`。
- 写面经 store（`{ store, onCommitted }`），`onCommitted` 仅 `void migration.retryCleanup()`（内部全 catch，不产生 unhandledRejection）；`domain/changed` 在 `ctx.effect` 内订阅、过滤本域后仅 recompute 并吞自身异常；dispose 异步按 design 顺序以 `await store.close()` 收尾。
- 机械验证：typecheck / build / fmt:check `RC=0`；test `RC=1`（29 failed / 1962 passed，4 文件全部为旧用例同步 `apply()` 未 await 的同步查表断言，承接 5.2/5.3）；check-repo `RC=1` 唯一红点 `R-2-CM-DEGRADE-2`（登记行，承接 6.1）。
- 残留扫描：`configEditor` 仅剩读取口定义（`src/index.ts:208`）与迁移注入（`src/index.ts:220`），写面构造不含它；`inject`、既有路由/工具注册与错误码映射未变。
- 第 2 轮（复评 · 修复后）：5.2 评审转交的装配期卸载窗口已修复——`await store.ensureReady()` 后加 `fiberActive()` 活跃检查（已卸载则 `warn` + `await store.close()` + 提前返回），并把其后整段装配包进 `try/catch`（失败先 `await store.close()` 再原样上抛）；`git diff -w` 证明除这两段新增外与首轮实现零语义差异，5.1 原契约不变；复验 typecheck/build/fmt `RC=0`、test `RC=1`（15 failed / 1988 passed，全部落在 5.3 承接的 3 个夹具文件）、check-repo 仍唯一 `R-2-CM-DEGRADE-2`（6.1）。

## 证据明细

### 1. 机械检查（第 1 轮 · 修复前；本评审独立执行，落盘 /tmp）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | PASS |
| `pnpm -C packages/dsh-cost-panel build` | 0 | PASS |
| `pnpm -C packages/dsh-cost-panel test` | 1 | 29 failed / 1962 passed（88 文件，4 文件红） |
| `node scripts/check-repo.mjs` | 1 | 唯一红点 `src/index.ts:191 R-2-CM-DEGRADE-2` 未登记 |
| `pnpm fmt:check` | 0 | PASS |

- `TBD/TODO/FIXME/HACK/XXX` 扫描 `src/index.ts`：CLEAN（0 命中）。
- 硬编码密钥扫描 `src/index.ts`：CLEAN（0 命中）。
- 边界：`git status --porcelain` 仅 `M packages/dsh-cost-panel/src/index.ts` + 未跟踪 `task-back/impl-5.1.md`；`git diff --stat` 单文件。
- RED 证据：`task-back/impl-5.1.log:37-42` 载临时自验（同组断言）HEAD 组合根 `3 failed | 2 passed` → 现行 `5 passed`，三例失败断言（不读 `storageDomain` / 迟到后写仍 500 / 未导入旧值）正是本任务新契约；临时文件已删（`tests/behaviors/__tmp*`、`src/__tmp*` 均不存在）。

### 2. 逐项核实（对照 design `#### CompositionRoot`、`## System Flows` 两流程、`## Error Handling`）

1. **异步装配顺序**（`src/index.ts:128-135,214-243`）：`migration` → `store` → `await store.ensureReady()` → 后续 probe/调度器/路由/工具装配。未就绪分支只 `warn`，装配继续（读回落、写拒绝）。与 design 流程「storageDomain 缺席 → 注册路由/工具，写将失败」一致。
2. **降级读取口**（`:189-196`）：`try/catch` + `ctx.get('storageDomain')`，注释登记能力键；无新增运行期必需 `inject`（`:50` 未变）。`configEditorSeam`（`:208-215`）保留且只服务清键。
3. **读取投影**（`:242-249`）：`snapshot().ready` → `readConfigValues(cfg, snapshot.state)`；否则 `readConfigValues(cfg)`，且 `storageDomainSeam() !== undefined` 时 `void store.ensureReady()`。`store.ensureReady` 内部全 catch（`storage-domain.ts:259-274`），`void` 不会产生 unhandledRejection；关闭后 `disposeRequested` 直接返回 false，不会重开。
4. **就绪动作不重复**（`:481-501`）：`onDomainReady` 定义在 effect 内、`store.onReady()` 注册后紧接 `if (store.status() === 'ready') onDomainReady()`——两步之间无 `await`，单线程下不存在「注册前触发 + 状态补判」的双触发；重新就绪（失败后重开）走同一组动作，符合 design。`bumpReadyRefresh` 受 `readyRefreshArmed`/`readyRefreshFired` 双闸（`:268-277`），卸载时 `readyRefreshArmed=false`。
5. **写面**（`:262-265`）：`createConfigProvidersWriter({ store, onCommitted })` / `createRouteConfigWriter({ store, onCommitted })`，签名与 design `ConfigWriteDeps` 逐字一致；`onCommitted` 只调 `migration.retryCleanup()`，后者 `.catch` 归 false（`storage-migration.ts:147-161`），失败只告警、不逃逸。写面构造不再含 `configEditor`/`entry`。
6. **域事件**（`:488-497`）：`ctx.on('domain/changed', …)` 在 `ctx.effect` 内注册（随 fiber 解绑，dispose 另显式 `offDomainChanged()`），载荷签名 `{ domain; table; key; operation: 'put' | 'deleted'; value? }` 与 design 一致；过滤 `change.domain !== COST_PANEL_DOMAIN_NAME` 后仅 `routeStore.recompute()`，异常 `warn` 后吞掉，不写领域、不触发清理。
7. **dispose**（`:503-515`）：`readyRefreshArmed=false` → 清 `schedulerRef`/`activeSessionId` → 摘就绪与事件订阅 → `migration.dispose()`（取消 defer 定时器，`storage-migration.ts:179-186`）→ `scheduler.stop()` → 既有路由/工具 disposers → `await store.close()`。cordis 4.0.4 `effect()` 的 disposer 链会顺序 await 异步 disposer（`cordis/lib/index.js:1174-1188`、`:1216-1245`），`close()` 也会等 `opening`/写队列/`releasing` 后关句柄（`storage-domain.ts:349-372`），故重载后 `open` 不撞 `already-open`，满足需求 1.5。
8. **外部契约不变**：`inject` 三项未变（`:50`）；`llmService`/`settingsService`/`credentialsSeam`/`accountService`/`modelCatalogSeam` 与 `credentials/reference-updated` 合并刷新（`:293-320`）未改；路由注册（`:448-477`）、`registerTools`（`:436-446`）、`scheduler.start()`（`:479`）与写端点错误映射（routes 未改）保持原形。
9. **29 个 test 失败的归属核实**：4 个红文件 `apply.spec.ts`(14) / `instances-integration.spec.ts`(10) / `channel-members-e2e.spec.ts`(3) / `discovery-convergence.spec.ts`(2)；`rg 'await apply' tests/**` = 0 命中（23 处 `apply(...)` 全为同步调用），失败形态全部是同步查表：50 处 `route not registered` + `expected [] to include 'session_usage'` + `expected [] to deeply equal [...]` + 探针计数 `expected +0 to be 1`。即「异步装配把注册推到微任务之后，断言先于装配执行」，属旧用例同步假设，非 5.1 接线错误；design `## File Structure Plan` 已把 `apply.spec.ts` / `instances-integration.spec.ts` / 三面夹具的改动划给 5.2/5.3。
10. **check-repo 红点归属**：`R-2-CM-DEGRADE-2` 要求 `docs/standards/2-common-能力降级.md` 登记 `cost-panel-storage-domain` 行，`tasks.md` 6.1（第 138-143 行）明确承接该数据行与 `degrade` 标记对齐，不属 5.1 边界。

### 3. 发现

- **Critical**：无。
- **Important**：无。
- **Suggestion → 已被证实为 Critical（见 `## 复评（第 2 轮 · 修复后）`）**：首轮判定「该窗口只记为 fiber 错误、不静默」低估了后果——`ctx.effect` 抛 `INACTIVE_EFFECT` 时领域句柄未关闭，介质残留打开态，下次装配 `open` 命中 `already-open` 导致读写永久降级（违反需求 1.5）。5.2 评审确认此后果后转交 5.1 修复，现已修复并通过复评。
- **FYI**：`domain/changed` 订阅用独立 `DomainChangedEventSeam` 强转而非复用 `hostOn`（后者形参是 `(session, event)`，语义不同），同为 design 所述「强转范式」，不算偏差；对 `operation` 不分支，故宿主侧字面差异无运行时影响。

### 4. 结论

`APPROVED`（第 2 轮复评结论，取代第 1 轮）。第 1 轮：异步装配、领域投影与回落、写面改走 store、域事件纯重算、异步 dispose 均按 design 落地，边界 WITHIN，两处红色（29 test / 1 check-repo）归因 5.2、5.3、6.1；唯一非阻断项（装配期卸载窗口）后被 5.2 评审证实为 Critical 并转交修复。第 2 轮：修复的两段新增（`fiberActive()` 检查 + 装配段 `try/catch` 兜底关句柄）语义正确、覆盖两条失活路径、`store.close()` 幂等且不吞错，`git diff -w` 证明 5.1 原契约零改动；边界仍只 `src/index.ts`。故 5.1 现为 APPROVED，无剩余整改项。

## 复评（第 2 轮 · 修复后）

### 触发

5.2 评审发现 Critical 生命周期缺陷：`apply` 在 `await store.ensureReady()` 期间 fiber 被销毁时，其后 `ctx.effect(...)` 注册抛 `INACTIVE_EFFECT`，而该抛错路径不关闭已打开的领域句柄 → 介质残留打开态 → 下一次装配 `open` 命中 `already-open`、store 转 failed，读写永久降级（违反需求 1.5）。转交 5.1 修复。本轮只评 `src/index.ts` 的修复与 5.1 回执；工作区中 `tests/behaviors/apply.spec.ts` 的改动属 5.2，不在本评审面。

### 修复核实（`git diff -w packages/dsh-cost-panel/src/index.ts` 仅 43 行语义 diff，两段新增）

1. `fiberActive()`（`src/index.ts:241-251`）：以 `ctx.fiber.assertActive()` 是否抛出判定活跃；`ctx.fiber` 缺失或无 `assertActive` 的替身 ctx 按活跃处理。cordis 4.0.4 的 `assertActive` 在 `uid === null`（已 dispose，`@deepseek-ai/cordis/lib/index.js:1078` 置空）时抛 `INACTIVE_EFFECT`，判据与宿主语义一致，不会误判活跃实例。
2. 失活提前返回（`:253-258`）：`warn` 一次 + `await store.close()` + `return`，不注册任何 effect/路由/工具。`store.close()` 先等 `opening`、本地写队列与 `releasing`，再 `await handle.close()`（`storage-domain.ts:349-372`），领域名随关闭释放，重装 `open` 不撞 `already-open`；`closing` 缓存 + `disposeRequested` 使重复关闭幂等。
3. 装配段 `try/catch`（`:261-543`）：覆盖投影点、探针、调度器、写面、凭据事件 effect、主 `ctx.effect` 及其中全部路由/工具注册；`catch` 先 `await store.close()` 再 `throw error`，不吞错、不改错误映射（写端点 `500 write-failed` 与既有错误码不变）。
4. 窗口闭合判定：`fiberActive()` 到 `ctx.effect(...)` 注册之间无 `await`（该区间内 grep 到的 `await` 全在延迟闭包或返回的 disposer 内，不在装配路径上），故「检查通过后、注册前」不会再让出事件循环；即便 `ctx.effect` 自身抛 `INACTIVE_EFFECT`，仍由 `catch` 兜住并关句柄——两条失活路径均闭合。
5. 5.1 原契约保持：`-w` diff 除两段新增外零语义差异（其余 523 行 diff 全为 try 块缩进）；异步装配顺序、`storageDomainSeam` 惰性读取与能力键、`getConfig` 投影/回落/惰性就绪、`onDomainReady` 单次触发、写面经 store + `onCommitted`、`domain/changed` 纯重算、dispose 顺序与末尾 `await store.close()` 均未变；`inject` 仍三项；边界仍只 `src/index.ts`（`git status` 另有 `apply.spec.ts` 属 5.2、`impl-5.1.md` 回执属本任务）。
6. 新增行占位符/密钥扫描：CLEAN；临时自验文件已删（`tests/behaviors/__tmp*`、`src/__tmp*` 均不存在）。

### 复验（本评审独立执行，修复后代码状态）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | PASS |
| `pnpm -C packages/dsh-cost-panel build` | 0 | PASS |
| `pnpm fmt:check` | 0 | PASS |
| `pnpm -C packages/dsh-cost-panel test` | 1 | 15 failed / 1988 passed (2003)；`apply.spec.ts` 33 passed |
| `node scripts/check-repo.mjs` | 1 | 唯一 `src/index.ts:191 R-2-CM-DEGRADE-2`（6.1 登记行） |

- 15 例失败分布：`instances-integration`(10) / `channel-members-e2e`(3) / `discovery-convergence`(2)，全部为 `route not registered` 一类（28 处 + 1 处探针计数断言），三文件仍以 `apply(...)` 同步调用装配（`rg 'await apply'` = 0），属 5.3「既有读写面与三面回归夹具迁移」承接面；无修复引入的新失败形态。
- 修复自验证据：`task-back/impl-5.1.log:48-56` 载临时对照用例——修复前副本 `apply` 以 `INACTIVE_EFFECT` reject 且 `openedNames()` 残留 1 个（RED），修复后 `effectCalls=0 / routes=0 / openedNames()` 为空、再装配 7 路由且 `POST` 200（GREEN），脚本已删。

### 第 2 轮发现

- Critical / Important：无。
- **Suggestion（非阻断）**：design `#### CompositionRoot（src/index.ts）` 未记载「装配等待期间被卸载」这一分支；修复是实现层为满足需求 1.5 补的最小机制，建议 6.1 文档收口时在该节补一句「装配等待期间卸载则释放领域句柄并跳过注册」，消除设计与实现的叙述差。

### 第 2 轮结论

`APPROVED`。修复语义正确、两条失活路径闭合、句柄释放与幂等性成立、5.1 原契约零改动；边界只 `src/index.ts`。剩余红色（15 test / 1 check-repo）仍可逐条归因 5.3、6.1，无剩余整改项。
