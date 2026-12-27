STATUS: DONE
TASK: 5.1
RC: 1
EVIDENCE: task-back/impl-5.1.md

## 变更摘要

- 唯一源码改动 `packages/dsh-cost-panel/src/index.ts`（`+131/−30`），按 design `#### CompositionRoot（src/index.ts）` 整节、`## System Flows` 两流程与 `## Error Handling` 重写组合根：
  - `apply` 改 `async (ctx, config?) => Promise<void>`；先建 `LegacyStorageMigration`（`oldConfig: cfg`、`rawEntryConfig()` 取 `ctx.fiber.entry.options.config`、`configEditor()`、`entry()`、既有 `warn`、不注入 `defer` 即默认延迟）与 `CostPanelDomainStore`（`storageDomain` 惰性缝、`planImport: (existing) => migration.planImport(existing)`、`warn`），再 `await store.ensureReady()`——未就绪只告警并继续装配（读回落、写拒绝），路由/工具/调度器一律在首次就绪判定之后注册。
  - 降级读取口 `storageDomainSeam()`：`try { ctx.get('storageDomain') } catch { undefined }` 惰性读取，注释登记能力键 `cost-panel-storage-domain`；`configEditor` 读取口保留且只服务清旧键。
  - `getConfig()` 仍是唯一同步投影点：`snapshot()` 就绪 → `readConfigValues(cfg, snapshot.state)`；未就绪 → `readConfigValues(cfg)`，且当前能取到服务时顺手 `void store.ensureReady()`（惰性打开，迟到就绪经监听者生效）。既有消费方（路由、工具、`route-config`、调度器）全部不改调用形状。
  - 两个写面改经 store 构造：`createConfigProvidersWriter({ store, onCommitted })` / `createRouteConfigWriter({ store, onCommitted })`，`onCommitted` 只做 `void migration.retryCleanup()`——不返回、不等待 promise，不构成逃逸等待（4.1 评审提示）。
  - 就绪后的装配动作集中在 `onDomainReady()`（`routeStore.recompute()` + `bumpReadyRefresh()` + `migration.scheduleCleanup()`）：装配完成后注册 `store.onReady(onDomainReady)`，随即按 `store.status() === 'ready'` 对初始就绪执行一次——初始打开不重复触发、迟到就绪走同一组动作。
  - 事件：`ctx.on('domain/changed', handler)`（本地最小载荷签名 `{ domain; table; key; operation; value? }`，沿用 `hostOn` 强转范式）在 `ctx.effect` 内注册并在 disposer 显式解绑；过滤 `change.domain === COST_PANEL_DOMAIN_NAME` 后只调 `routeStore.recompute()`，异常捕获后 `warn`，不写领域、不触发清理。
  - `dispose` 异步且按序：`readyRefreshArmed=false` → 清 `schedulerRef`/`activeSessionId` → 摘就绪与事件订阅 → `migration.dispose()` → `scheduler.stop()` → 既有路由/工具 disposers → 最后 `await store.close()`（先卸写面再关领域，重载后的 `open` 不撞 already-open；cordis 卸载会 await 异步 disposer）。
  - 上游已收敛接线原样保留：`llmService()`/`settingsService()`/`credentialsSeam()`/`accountService()`/`modelCatalogSeam()`、`credentials/reference-updated` 合并刷新、一次性就绪闸门、`inject = ['webServer','tools','sessionQuery']`、路由/工具注册、调度器启动与错误码映射。
- 未触碰 `storage-domain.ts` / `storage-migration.ts` / `config-write.ts` / `shared/config.ts` / `routes/**` / `tests/**` / `tasks.md`；未建提交；主工作区未动；临时自验脚本已删除。

## 证据明细

- 临时自验（`tests/behaviors/__tmp_impl_5_1.spec.ts` + `src/__tmp_head_index.ts`，跑完即删；正式组合根集成测试归 5.2）：同一组 5 条断言分别驱动现行与 HEAD 组合根。现行组合根 `5 passed`；HEAD `3 failed | 2 passed`——RED 三例正是本任务新契约：`expected [] to include 'cost_panel'`（HEAD 从不读 `storageDomain`）、`expected 500 to be 200`（服务迟到后写入不恢复）、`expected undefined to deeply equal [ 'inst-legacy' ]`（不导入旧值、不清旧键）。另两例（服务缺席装配完成、域事件不产生写）在 HEAD 亦通过，属既有行为守护，不计作 RED。
- 包级门禁（全文与退出码见 `task-back/impl-5.1.log`）：
  - `pnpm -C packages/dsh-cost-panel typecheck` `RC=0`：HEAD 上 `src/index.ts` 的 3 处类型错误清零。
  - `pnpm -C packages/dsh-cost-panel test` `RC=1`（**首轮，修复前**；修复后复验见下方「修复记录（5.2 评审转交）」段）：`29 failed | 1962 passed (1991)`，4 文件（`apply.spec` 14 / `instances-integration` 10 / `channel-members-e2e` 3 / `discovery-convergence` 2）。**全部同一根因**：旧用例同步调用 `apply(...)` 不 await，异步装配后路由/工具尚未注册（50 处 `route not registered`、4 处空注册表/探针计数断言），非行为回归；承接 5.2、5.3。
  - `pnpm -C packages/dsh-cost-panel build` `RC=0`。
  - `node scripts/check-repo.mjs` `RC=1`：唯一红点 `src/index.ts:191 R-2-CM-DEGRADE-2`（`ctx.get('storageDomain')` 未登记，能力键 `cost-panel-storage-domain`）→ 6.1 补登记数据行；登记表反向判定按文件路径，既有 7 行不受行号漂移影响。
  - `pnpm fmt:check` `RC=0`。
- 与 design 的偏差：无。`apply` 的可观察完成条件逐项自验通过；服务缺席下 `/state` 仍 200、写返回 `500 write-failed` 且不碰配置编辑；重装配不命中打开冲突。

## 修复记录（5.2 评审转交）

- 缺陷（Critical，生命周期）：`apply` 在 `await store.ensureReady()` 期间 fiber 被销毁时，其后的 `ctx.effect` 注册抛 `INACTIVE_EFFECT`；该抛错路径不关已打开的领域句柄 → 介质残留打开态，下一次装配 `open` 命中 `already-open`，store 转 failed，读写永久降级（写 `500 write-failed`、读回落旧配置投影）。
- 复现（临时对照用例，含修复前副本，跑完即删）：对修复前副本 → `apply` 以 `INACTIVE_EFFECT` reject，`openedNames()` 残留 1 个；用同一介质再装配后 `POST /instances` 得 `500 write-failed`，与评审描述一致。修复后同用例 → `apply` 正常返回、`effectCalls=0`、`routes()=0`、`openedNames()` 为空；再装配 7 条路由、`POST` 200。
- 修复（仅 `src/index.ts`，两处）：
  1. `await store.ensureReady()` 之后、任何装配/注册之前做一次 fiber 活跃检查 `fiberActive()`：调 cordis 的 `ctx.fiber.assertActive()`；替身 ctx（非 cordis 装配）没有该方法时按活跃处理，只有宿主明确报未激活才算已卸载。已卸载 → `warn` 一次、`await store.close()`、直接 `return`，不注册任何 effect/路由/工具。
  2. 把 `await store.ensureReady()` 之后的整段装配（投影点、探针、写面、凭据事件 effect、主 `ctx.effect` 及其中全部路由与工具注册）包进 `try/catch`：任何失败都先 `await store.close()` 再原样上抛，不残留已打开的领域句柄。
- 时序：检查在装配前（省掉无谓注册）；`catch` 覆盖「检查通过后、注册途中 fiber 才被销毁」的窗口；`store.close()` 幂等（重复关闭无副作用），两条路径各自只关一次。
- 边界：只改 `src/index.ts`；未改 `tests/**`、其它源文件、`tasks.md`；未建提交（5.2 的 `apply.spec.ts` 改动为本任务之外的既有工作区改动，未触碰）。
- 复验（修复后，全包；详见 `task-back/impl-5.1.log` 的修复记录段）：`typecheck` `RC=0`；`build` `RC=0`；`fmt:check` `RC=0`；`test` `RC=1`（`15 failed | 1988 passed (2003)`，3 文件 `instances-integration` 10 / `channel-members-e2e` 3 / `discovery-convergence` 2，全部 `route not registered` 旧同步装配夹具 → 5.3）；`apply.spec.ts` **33 passed**；`check-repo` `RC=1` 仍仅 `cost-panel-storage-domain` 未登记一处（6.1）。

