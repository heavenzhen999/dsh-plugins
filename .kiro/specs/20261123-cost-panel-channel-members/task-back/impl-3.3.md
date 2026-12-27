---
STATUS: DONE
TASK: 3.3
RC: 1
EVIDENCE: task-back/impl-3.3.log; task-back/impl-3.3.red.log; task-back/impl-3.3.green.log
---

## 变更摘要

- `balance-scheduler.ts` 改为**按实例绑定取数**：`scheme = instance.kind`、`baseUrl = 该实例绑定通道的发现端点`、`channelId = instance.sourceProviderId`；删除「按方案名选 spec / 端点来自面板配置行或内建默认值 / 凭据按 provider 解析」三条旧路径（`ChannelSpec`、`resolveSpecs`、`listChannels`、`lastByInstance` 一并不再存在）。
- 新增 `channelBaseUrlOf(active, channelId)` 与 `readCacheKeyOf(binding, dimension)`：缓存键 = `[channelId, scheme, baseUrl, dimension]`（NUL 分隔），同一把键同时用作「上次成功值」缓存键与配置变化签名；`lastByInstance`（按实例 id）改为 `lastReadByKey`（按四分量键）。
- 失败归一：`no-credentials`（凭据不可解析，零请求）/ `unauthorized`（401/403）/ `error`（超时、5xx、无法解析、通道无端点）/ `disabled`（通道消失）各自成态、互不合并；失败只换 `status`/`reason`，历史数值与 `fetchedAt` 保留。
- `createKeyResolver` 收窄为「按通道 id 读面板旧行 `apiKey`」，环境变量回退链交还 `credentials.ts`（生产注入 `createCredentialKeyResolver`）；`deps.env` 随之删除。
- 无实例形态（五家固定卡）同样走绑定：`scheme = channelId = providerId`、端点取发现结果、缺端点即 `error/no-endpoint`（不回落内建默认端点）。
- 沿用 `Promise.all` + 逐实例 try/catch 的失败隔离；损坏实例仍不进队列。
- 测试：`scheduler-instances.spec.ts` 重写为 11 例（同方案两通道独立、端点换源只影响自身、四态互不合并、撤 key 保留数值、超时、损坏、退避、手动刷新、缓存键四分量、无实例形态）；`scheduler.spec.ts`/`scheduler-recovery.spec.ts`/`cache.spec.ts`/`balance.spec.ts` 装配面按新 seam（`FetchBalanceFn(binding, keyResolver, options)`）与「端点来自通道」迁移；`route-store.spec.ts`/`route-integration.spec.ts`/`state-credential-follow.spec.tsx` 仅把取数替身改读 `binding.channelId`（不触碰候选/损坏态/文案语义）。
- 未触碰：候选与不可选（4.1）、损坏态判据与 client（4.2/5.x）、下游额度路由（6.3）、`tasks.md`。

## 证据明细

- **RED（新测试对旧实现，无运行时开关）**：`pnpm exec vitest run tests/behaviors/scheduler*.spec.ts tests/behaviors/cache.spec.ts tests/behaviors/balance/balance.spec.ts` → RC=1，`5 failed (5) / 36 failed | 69 passed (105)`；日志 `task-back/impl-3.3.red.log`（新增/迁移用例在旧契约上全红：绑定里没有 `channelId`/`baseUrl`、端点走面板旧行、`unsupported` 分支仍在）。
- **GREEN（目标面）**：同五个文件 → RC=0，`105 passed (105)`（`task-back/impl-3.3.green.log`）。本任务未引入特性开关，故「摘开关」= 无条件执行，终局全量验证即该状态。
- **终局三道门**（`task-back/impl-3.3.log`，命令照票面）：
  - `test` → RC=1，`Test Files 19 failed | 54 passed (73)`、`Tests 129 failed | 1734 passed (1863)`。
  - `typecheck` → RC=2，`error TS` 62 条（基线 77）。
  - `fmt` + `fmt:check` → RC=0（648 文件，printWidth=120）。
- **相对基线 157 的消失清单（-28，全部为本任务承接面，新增 0 条）**：
  - `tests/behaviors/scheduler.spec.ts` 14→0
  - `tests/behaviors/scheduler-instances.spec.ts` 5→0
  - `tests/behaviors/scheduler-recovery.spec.ts` 3→0
  - `tests/behaviors/cache.spec.ts` 2→0
  - `tests/behaviors/balance/balance.spec.ts` 4→0
  - 失败文件数 24→19；其余 19 个文件条数与基线逐项相同（无新增红点）。
- **typecheck 77→62**：消失 15 条（`balance-scheduler.ts` 11、`scheduler.spec.ts` 1、`scheduler-instances.spec.ts` 2、`state-credential-follow.spec.tsx` 1），全部是 `ChannelSpec`/`activePanels` 契约错；剩 62 条**无一条属本任务**——`src/routes/state.ts` 7、`src/routes/route.ts` 4、`src/index.ts` 1、`state-provider-candidates` 17、`state-instance-broken` 6、`state-provider-unavailable` 5、`state-instances` 4、`state-followup-integration` 4、`route-integration` 3、`route.spec` 2、`index.spec` 2、其余路由/client 夹具各 1（全部是 `activePanels` 旧夹具或 4.1/4.2/6.3 产出点）。
- **剩余 129 条红的承接点名（逐文件，首条错误为判据）**：
  - 4.1 承接（`/state` 组装点：`buildProviderCandidates`/`buildProviderUnavailable`/投影标识仍读 `activePanels`、`HARNESS_TO_PANEL` 已删、单档原因）→ 级联 `state-provider-candidates` 15、`state-provider-unavailable` 11、`index.spec` 10、`instances-integration` 10、`state-instances` 8、`apply.spec` 5、`state-instance-broken` 4、`refresh-instances` 3、`state-followup-integration` 2、`state-credential-follow` 2、`instances` 1、`discovery-convergence` 1（首条错误均为 `/state` 500 或投影键缺失）。
  - 4.2 承接（损坏态判据与同源发现：`src/index.ts` 的 `instanceOptions`/`RouteInstanceOption` 形状、client 侧只读下发布尔）→ 上述 `state-instance-broken`、`index.spec`、client 恢复用例的判定段。
  - 6.3 承接（下游额度路由仍 import 已删除的 `HARNESS_TO_PANEL`、`RouteInstanceOption.sourceProviderId` 仍收五家）→ `route.spec` 24、`route-integration` 4（首条错误为 `GET /route` 500 或 `reading 'some'`）。
  - 5.x 承接（文案与通道署名，且依赖 `/state` 的 quota）→ `three-face-consistency` 14、`recovery-three-face` 4、`delete-chain` 4、`add-instance-chain` 2。
  - 6.2 关注（无实例五家固定卡的端点来源）：`credential-chain` 5 条中 2 条为 `/state` 500（4.1），另 3 条来自「旧 settings（无 `baseURL`、通道名 `deepseek-official` ≠ `deepseek`）→ 无实例形态零请求」。按 1.4「端点只取通道」本任务已退役内建默认端点，这 3 条的夹具（或旧配置兼容口径）归 6.2 处置；本任务未擅自放开「配置行 baseUrl 当端点」的回头路。
- **判别力自证**：新增用例的判据落在「交给取数缝的绑定逐字相等」「请求计数」「换端点后旧值不回填（`fetchedAt:0`）」三类可观测量上；缓存键用例直接对四分量做撞键/不撞键断言。
