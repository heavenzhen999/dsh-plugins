STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md

## 变更摘要

- `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（唯一源码改动，`git diff --stat` 为 +257/−4）：在 2.1 的领域常量 / 记录 schema / 校验入口 / `costPanelDomainSpec` 之后新增 store 面，既有导出与其断言零改动。
  - 新增类型与工厂：`StorageDomainFacilitySeam`（只声明 `open`，真实 `DomainFacility` 与内存夹具都结构兼容）、`CostPanelStoreStatus`、`CostPanelStoreSnapshot`、`CostPanelDomainStoreDeps`（`storageDomain()` / `planImport()` / `warn()` / `onReady?()`）、`CostPanelDomainStore`（`status` / `lastError` / `ensureReady` / `onReady` / `snapshot` / `writeConfigProviders` / `writeRoute` / `close`）、`createCostPanelStore()`，与 design 的 Service Interface 逐项对齐。
  - 状态机：`unavailable`（服务缺席 / 已关闭）→ `opening` → `ready`；打开失败（`already-open` / `invalid-record` / `version-mismatch` / 后端错误等）、导入校验失败、导入持久化失败、读当前记录失败均置 `failed` 并由 `lastError()` 保留原因。非隔离失败在同一实例内保持、不再自动重开；`unknown-state`（隔离）标记为可重试，下一次 `ensureReady` 重新取服务打开，与 design 的 Error Handling 表一致；关闭已开始后（`disposeRequested`）的失败只告警、不改状态机与失败原因，避免关闭竞态把终态污染成 `failed`。
  - 单开与就绪：`ensureReady()` 单飞（`opening` 复用同一 Promise，`finally` 清理）；服务缺席只告警一次并返回 `false`，服务后到由下一次 `ensureReady` 惰性取得并打开。
  - 就绪前导入：打开后同步读 `state/current` 作为 `existing`（缺记录传 `undefined`）交给 `planImport`；返回 `undefined` 直接就绪；返回待写状态先经 `costPanelDomainStateSchema.parse`（复用 2.1 校验入口）再单次 `put('current', parsed)`；只有校验与持久化都成功才 `ready`，失败不进就绪、不删除记录、不产生半写。
  - 同步快照：`ready` 时每次从表句柄 `get('current')` 取内存记录（不缓存副本），缺记录返回 `{}`；读取抛错时告警、置 `failed`、返回 `{ ready: false }`。
  - 就绪监听：`onReady(listener)` 注册 / 注销，就绪转换时与 deps 的 `onReady?()` 一并通知；监听器抛错只告警，不阻断就绪。
  - 幂等关闭：`close()` 复用同一 Promise；先置关闭标志（此后 `ensureReady` / `snapshot` / 写一律按未就绪或拒绝处理）并清空就绪监听，再依次等 `opening` 落定、等本地写队列排空、等句柄 `close()`（含释放中的句柄），收尾在 `finally` 复位 `unavailable` 并清空失败原因——关闭期间打开/导入失败不会把终态留在 `failed`；关闭后新 store 实例可重新打开同一领域并读回持久化记录（用例覆盖）。
  - 写面（边界声明）：`writeConfigProviders` / `writeRoute` 已按 design 提供完整接口，并已落「先 `await ensureReady()`、未就绪拒绝」与「经本地写队列串行」两层骨架；**提交体（写入前单字段校验、`update` 原子读改写 / 首写 `put`、普通失败与 `unknown-state` 语义）按任务边界留给后续增量**，当前在队列槽位内以显式错误拒绝（消息带字段名），关闭排空语义因此成立。
- 未改 `tasks.md`、未建提交、未碰主工作区；未改 `shared/config.ts`、`config-write.ts`、`index.ts` 等后续任务文件；未新增依赖（`Domain` 走 `import type`，运行期导入面未变）。

## 证据明细

- TDD（RED→GREEN，临时自验用例 `tests/behaviors/storage-domain.lifecycle.spec.ts`，13 例，跑完即删；正式覆盖归任务 2.4）：
  - RED：实现前 13/13 失败（`TypeError: createCostPanelStore is not a function`），`RC=1`，见 `impl-2.2.log` 的 `== RED-1` 段。
  - GREEN：实现后 13/13 通过，`RC=0`，见 `== GREEN-3` 段。中间两轮失败均为自验用例自身前提错误（读取失败用例需在就绪后再触发读错误；代理对象不得访问夹具不支持的空 global 槽），按测试先行口径先改用例再验实现，日志留痕。
  - 用例覆盖：服务缺席（读回落 / 写拒绝 / 只告警一次）、服务延迟提供后恢复并读回记录、`already-open` / 存量非法 / 版本不匹配可观测失败且记录原样、导入单次整体 `put` 后就绪且快照立即可见、规划为空直接就绪不写记录、导入校验失败与导入 `put` 失败均不进就绪且无记录、并发 `ensureReady` 只 open 一次且就绪通知只一次、读失败转 `failed`、关闭幂等 + 关闭后读写拒绝 + 新实例重开读回、打开中关闭等落定后再释放句柄。
- 整改复验（第 1 轮评审意见，临时自验用例 `tests/behaviors/storage-domain.close-race.spec.ts`，3 例，跑完即删；正式覆盖归任务 2.4）：
  - RED：整改前 2/3 失败（「关闭期间打开失败」与「关闭期间导入持久化失败」两例的 `status()` 为 `failed` 而非 `unavailable`），`RC=1`，见 `== RED-R2` 段。
  - GREEN：整改后 3/3 通过，`RC=0`，见 `== GREEN-R2` 段；第三例「隔离失败标记可重试、重开成功清空失败原因」整改前即通过（该路径原本已在就绪时清空 `lastError`）。
  - 用例覆盖：关闭期间打开失败、关闭期间导入持久化失败两种竞态下终态均 `unavailable`、`lastError()` 为空、句柄不残留；隔离失败重开成功后 `status()` 回 `ready` 且 `lastError()` 清空。就绪监听在 `close()` 时清空属注册面状态，无独立可观测用例，随关闭路径一并落盘。
- 终态门禁（全文在 `impl-2.2.log`，整改后重跑，五项全部 `RC=0`）：`pnpm -C packages/dsh-cost-panel typecheck`；`pnpm -C packages/dsh-cost-panel test`（87 文件 / 1936 例全过）；`pnpm -C packages/dsh-cost-panel build`；`node scripts/check-repo.mjs`；`pnpm fmt:check`。
- 工作树改动：仅 `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（+257/−4）；`task-back/` 产物不进 git。

### CONCERNS

- 写提交体按任务边界留白（见「写面」一条）：本任务终态下 `ready` 时调用 `writeConfigProviders` / `writeRoute` 会以「写提交体尚未接入」拒绝。属任务切分而非缺陷，由后续增量补齐；若要求本任务内写通，会与设计的分任务边界冲突。
- 临时自验用例已删除（不越界占用任务 2.4 的 `tests/behaviors/storage-domain.spec.ts` 归属），因此 `pnpm test` 的 1936 例不含本任务新增行为的断言，RED/GREEN 证据只存在于日志。
- 依赖面未变：`@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 已可从包内解析（2.1 的运行期 `defineDomain` / `domainTable` + 本次 `import type { Domain }`）；未新增第三方依赖，`package.json` / lockfile 未改，故未重跑 `pnpm install`。
