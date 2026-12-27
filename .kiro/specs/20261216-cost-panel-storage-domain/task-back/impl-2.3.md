STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md

## 变更摘要

- `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（唯一源码改动，`git diff --stat` 为 +45/−9）：在 2.2 已收敛的 store 骨架上接入写提交体，领域常量、记录 schema、校验入口、状态机、导入与读快照全部原样未动。
  - 写入顺序：`writeConfigProviders(next)` / `writeRoute(next)` 先 `await ensureReady()`，未就绪抛「cost_panel 领域未就绪」；随后用记录 schema 校验本次单字段补丁（`costPanelDomainStateSchema.parse({ configProviders: next })` / `({ route: next })`），校验失败直接 reject——不入队、不调用领域写、不改内存、状态保持 `ready`（与 design 的 Error Handling 表一致）。
  - 串行提交：通过 2.2 的本地队列 `enqueueWrite` 串行执行，队列槽位内 `get(STATE_KEY)` 判定当前记录：存在则 `table.update(STATE_KEY, cur => stateSchema.parse(mutate(cur)))`（原子读改写，`cur` 取写链槽位上的最新值），首次写入则 `table.put(STATE_KEY, stateSchema.parse(mutate({})))`；`mergeField` 只覆盖本次字段、另一字段取当前记录，单次写不触碰另一字段。成功判据是 put/update 的 Promise 落定，故后端已确认持久化、内存已更新，紧随的 `snapshot()` 立即可见。
  - 失败语义：普通后端失败（get/put/update 抛出的非隔离错误）`warn` 后原样 rethrow，内存与持久化保持写入前状态、状态机仍 `ready`；`unknown-state` 走 `markFailed(..., retryable=true)` + `releaseHandle('写入失败')`，即 `failed` + `lastError()` 保留原因 + 句柄尽力关闭，下一次 `ensureReady` 经 2.2 的可重试通道重开并读回持久态。
  - 队列接线的一处必要修正（属 2.2 面、按任务口径披露）：`enqueueWrite` 增加 `disposeRequested` 立即拒绝一行，消除「校验通过后与 `close()` 并发入队的写被关闭流程漏排空」的竞态——关闭仍按原序等待已入队的写落定，只是不再接受新写；`commitField` 另在句柄缺失时按未就绪拒绝。
  - 写路径不调用宿主配置编辑服务、不触碰插件配置旧键（deps 面就没有 `configEditor`/旧配置依赖）。普通写失败新增一条 `warn`（Monitoring 的「写入失败/隔离」告警覆盖），隔离失败由 2.2 的 `markFailed` 告警，无重复。
- 未改 `tasks.md`、未建提交、未碰主工作区；未改 `shared/config.ts`、`config-write.ts`、`index.ts` 等后续任务文件；未新增依赖（`Domain` 仍只作类型面使用）。

## 证据明细

- TDD（RED→GREEN，临时自验用例 `tests/behaviors/storage-domain.write.spec.ts`，10 例，跑完即删；正式覆盖归任务 2.4）：
  - RED：实现前 8/10 失败（`cost_panel 领域写提交体尚未接入`），2 例通过（服务缺席写拒绝、关闭后写拒绝——由 2.2 骨架已满足），`RC=1`，见 `impl-2.3.log` 的 `== RED` 段。
  - GREEN：实现后 10/10 通过，`RC=0`，见 `== GREEN` 段（追加 `disposeRequested` 拒绝后复跑仍 10/10）。
  - 用例覆盖：首写 put 建整记录 + 快照立即可见 + 导入只在就绪时一次；已有记录改单字段走 update 且另一字段原样保留（实例↔路由双向）；首写路由用 put 且记录只有路由字段（缺失与 `[]` 三态不被写面破坏）；连续四次写后两字段都在、每次写只投一条事件；非法实例（空通道标识、阈值越界）reject 且领域未收到 put/update、内存与持久化不变、状态仍 ready；普通后端失败原样 reject（`rejects.toBe`）、保持 ready、旧数据仍在；`unknown-state` reject、转 failed、`lastError().code` 保留、句柄释放后 `openedNames()` 为空、新 store 重开读回持久态；服务缺席写拒绝且 `unavailable`；关闭后写拒绝；实例写与路由写并发后两字段都不丢、持久化与快照一致。
- 终态门禁（全文在 `impl-2.3.log`，五项全部 `RC=0`）：`pnpm -C packages/dsh-cost-panel typecheck`；`pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1`（87 文件 / 1936 例全过）；`pnpm -C packages/dsh-cost-panel build`；`node scripts/check-repo.mjs`；`pnpm fmt:check`。另自查 `oxlint --deny-warnings` 该文件 `RC=0`（不在任务验收命令内，供 `check:all` 参考）。
- 工作树改动：仅 `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（+45/−9）；`task-back/` 产物不进 git。

### CONCERNS

- 临时自验用例已删除（不越界占用任务 2.4 的正式测试归属），因此 `pnpm test` 的 1936 例不含本任务新增行为的断言，RED/GREEN 证据只存在于本日志；任务 2.4 需按 tasks.md 的用例矩阵重写覆盖。
- 「成功写后重试清旧键」的挂载点不在 store 边界：store 只保证成功写后内存即时可见，清键重试由 `LegacyStorageMigration` / 写面（任务 3.x）在写成功后触发；本任务未在 store 内引入清理依赖，避免越界。
- 首写 `put` 与后续 `update` 的判存是「先 `get` 再选用哪条写链」两步：store 是该领域唯一写者，故与自身队列一致；若未来出现外部写者，理论上存在「get 之后记录被删 → update 报 `missing-key`」的窗口（design 的 `update` 原子读改写只覆盖已存在记录，未要求在缺记录时回落 put），当前无此场景。
