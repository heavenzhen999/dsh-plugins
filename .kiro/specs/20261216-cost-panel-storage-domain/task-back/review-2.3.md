---
STATUS: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- 结论 APPROVED：唯一源码改动 `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（+45/−9），全部落在 `_Boundary_: CostPanelDomainStore` 内，无跨边界耦合。
- 写入口先 `await ensureReady()`、未就绪抛错，随后以记录 schema 校验单字段补丁；校验失败不入队、不调用领域写、状态保持 `ready`。
- 队列槽位内按 `get` 判存：存在走 `table.update(STATE_KEY, cur => schema.parse(mutate(cur)))`，不存在走 `table.put(STATE_KEY, schema.parse(mutate({})))`；`mergeField` 只覆盖本次字段。
- 普通后端失败 `warn` 后原对象 rethrow、内存与状态机不变；`unknown-state` 走 `markFailed(..., retryable=true)` + `releaseHandle`，下一次 `ensureReady` 重开读回持久态。
- `enqueueWrite` 的 `disposeRequested` 拒绝与 `close()` 顺序一致：先停止接受新写，已入队的写在排空前继续落定，再关句柄。
- 机械门禁 5/5 `RC=0`（typecheck / test 87 文件 1936 例 / build / check-repo / fmt:check）；RED 证据在 `impl-2.3.log` 第 1–62 行（8 failed / 2 passed）。

## 证据明细

### 机械验证（本次独立执行，一次跑齐）
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`test` → RC=0（87 文件 / 1936 例）；`build` → RC=0；`node scripts/check-repo.mjs` → RC=0；`pnpm fmt:check` → RC=0（768 文件）。
- `grep -nE 'TBD|TODO|FIXME|HACK|XXX'` 改动文件 → 0 匹配；密钥/凭据模式 → 0 匹配；`git diff --stat` → 1 文件 +45/−9，`git status --porcelain` 只有该文件与未跟踪的 `task-back/impl-2.3.md`。
- 运行时敏感静态抽查：`Domain` 仅作 `type` 导入（`import { defineDomain, domainTable, type Domain }`），`zod` 经 `z.as` 值导入；`KvTable` 的 `get`/`put`/`update` 签名与 `@deepseek-ai/dsh-storage-domain` 0.2.2-rc.5 的 `lib/types/domain.d.ts:43,63,94` 一致（`update` 的 `fn` 在队列槽位上取当前值，缺键报 `missing-key`）。
- 边界：只动 `storage-domain.ts`，未碰 `config-write.ts` / `shared/config.ts` / `index.ts` / `tests/**`；未新增依赖；deps 面不含 `configEditor` 或旧配置键，写入路径无宿主配置编辑调用。

### 独立行为探针（temp spec 8 例全绿后删除，工作树已复原）
在 `tests/behaviors/` 临时写探针并用内存夹具核实，`npx vitest run tests/behaviors/review-tmp-2-3.spec.ts --maxWorkers=1` → RC=0（8/8），随后 `rm` 复原：
1. 首写走 `put` 建整记录，`snapshot()` 立即见新值，介质内容一致；
2. 先写实例再写路由再改实例：`put` 1 次 + `update` 2 次，两字段双向均保留；
3. 阈值 101 的非法实例 reject，领域写次数不变、内存仍旧值、`status()` 仍 `ready`；
4. 普通后端失败以同一 error 对象 reject，快照保持旧值、状态仍 `ready`；
5. `unknown-state` reject、`status()=failed`、`lastError().code` 保留、`openedNames()` 为空，新 store 重开读回持久态 `a`；
6. 实例写与路由写并发（`Promise.all`）后两字段均正确；
7. 关闭排空：`holdWrites` 挂住在途写后 `close()` 不提前关句柄；关闭开始后才入队的写被拒绝且不产生额外领域写；释放后写完成、句柄关闭、`snapshot().ready=false`——该例同时覆盖「`ensureReady` 已解决、`enqueueWrite` 时已 dispose」的竞态入口；
8. 服务缺席时写入按未就绪拒绝、`status()` 为 `unavailable`。

### 需求 / 设计一致性
- 需求 1.1/1.2（写后立即可见）、1.3（不写回插件配置）、1.4（非法记录拒绝且不覆盖）、3.1（成功即生效、不重挂）、3.2（失败上报且旧数据不被覆盖）逐条由上述行为覆盖。
- design.md 212–235「写实例/路由与失败」、289–356 `CostPanelDomainStore`（含 301 写入顺序、345 后置条件、350–351 一致性/并发）、587–613 Error Handling 表（校验失败/普通失败/`unknown-state` 三行）逐条对齐，无静默替换。
- 任务 2.3 四条要点（顺序与校验、串行与失败、无 configEditor/旧键、可观察完成）全部落实；测试正式覆盖按 tasks.md 归任务 2.4，本任务不越界写测试文件。

### FINDINGS
1. Suggestion：`mergeField` 以「补丁里哪个字段存在」判定合并，两字段同时存在时静默只取 `configProviders`。当前两个入口只产单字段补丁，属内部不变量；若将来新增多字段写入口，建议改为显式字段参数，避免静默丢字段。
2. Suggestion：`task-back/impl-2.3.md` 首段缺 `---` 围栏（四行字段齐全，仅格式与 `task-back` 契约的示例不一致）。
3. FYI：首写判存是「先 `get` 再选 put/update」两步（`update` 缺键会报 `missing-key`）。store 是该域唯一写者，当前无实害；implementer 已在 CONCERNS 披露，后续若引入外部写者需复核。
4. FYI：本任务提交树内尚无写入类断言（正式覆盖归 2.4）；建议 2.4 必含「关闭排空 + 关闭开始后入队拒绝」与「`unknown-state` 后重开读回」两例，这两处是本次探针唯一能稳定触发竞态的路径。

无阻断项，无 2.3 范围内的缺陷。
