---
VERDICT: APPROVED
TASK: 3.3
---

## 核查摘要

- 代码面：`git status` 只有 `src/behaviors/balance-scheduler.ts` + 8 个测试文件，未触碰 `routes/state.ts`、`index.ts`、`routes/route.ts`、client；无未跟踪新源文件（仅本回执/impl 回执）。
- 缓存键：唯一构造点 `readCacheKeyOf`（:273）= `[channelId, scheme, baseUrl, dimension]`（NUL 分隔），同一把键同时用作「上次成功值」与配置变化签名；全仓无第二处以「方案名 + 维度」为键（`lastByProvider`/磁盘缓存均限 `PANEL_PROVIDERS` 口径，仅无实例形态使用）。
- 端点与凭据来源：`channelBaseUrlOf`（:255）只读 `activeChannels[].baseUrl`；`resolveSpecs`/`listChannels`/`config.providers[p].baseUrl` 覆盖路径已删（`runProvider` 亦改走绑定）；凭据只经 `binding.channelId` 解析，方案不参与。
- 四态：`no-credentials`（registry 零请求）/`unauthorized`（401/403）/`error`（超时、5xx、无法解析、`no-endpoint`）/`disabled`（通道消失、不进队列）各自独立；通道无端点落 `error/no-endpoint` 而非 `no-credentials`。
- 失败不丢卡片：失败分支 `{...previous, status, reason}`（:687）保留数值与 `fetchedAt`，实例仍在 `instanceSnapshot` 中；撤 key 用例实测 `remaining/currency/fetchedAt` 全保留且零请求。
- 边界内绿：独立复跑 5 个边界 spec（`--maxWorkers=1`，RC=0）106 passed；`typecheck` 62 条错，边界文件 0 条。
- 相对基线（`9a99d58f`，证据 `impl-3.2.log`）：157→129，消除 28 恰为 5 个边界文件、新增 0（失败用例名集合 `comm -13` 为空）；typecheck 77→62，消除 15 全在边界文件、新增 0。
- 无 `TODO/TBD/FIXME/HACK/XXX`、无 `any`；调度器与 registry 无 console/日志，`apiKey` 仅以长度 + FNV 摘要进签名。
- RED 证据存在（36 failed / 69 passed）但早于最后一个用例（`缓存键四分量`，纯函数撞键用例）；本评审自跑已覆盖当前 11 例。
- 判据面：需求 3.1/3.2/3.3/3.4 与 1.4 均有可观察断言（绑定逐字相等、请求计数、换端点不回填、四态两两不同、legacy 行 baseUrl 不参与）。

## 发现明细

### 消除（28，全部为调度层旧契约死红；承接 = 本任务）

| 文件 | 条数 | 消除的用例（旧契约红点） |
| --- | --- | --- |
| `tests/behaviors/scheduler.spec.ts` | 14 | `config.baseUrl 覆盖透传到通道 spec`、`进度维度透传：第三参携带 providers["opencode-go"].progress.dimension`、`进度维度变化（config 行签名变化）→ 清零背压`、`成功一轮后 failStreak 清零`、`连续失败 ≥3 → 退避窗口内跳过该家`、`背压可恢复：贴上新 key…`、`背压可恢复：refreshNow…`、`单家失败：其余家照常 ok…`、`从未成功过的家失败 → 失败占位`、`只拉该家、其余家快照保持在场`、`start：立即跑一轮…`、`预置缓存 + 首轮全失败 → 快照保留上次成功值`、`直读内存态…`、`定时刷新只更新余额视图与结论…` |
| `tests/behaviors/scheduler-instances.spec.ts` | 5 | `缓存键是实例：两张实例指向同一 provider…`、`损坏实例不进队列…`、`失败隔离与退避按实例…`、`手动刷新同样按实例展开…`、`各实例刷新时间自此不再同步…` |
| `tests/behaviors/scheduler-recovery.spec.ts` | 3 | `R1 移出→放回…`、`R2 退避账…`、`R3 恢复全过程零写配置…` |
| `tests/behaviors/cache.spec.ts` | 2 | `v0.7.0：getBalances 不再按 refreshMs 重算…`、`writeBalanceCache 走真实 sanitizeView 链…` |
| `tests/behaviors/balance/balance.spec.ts` | 4 | `opencode-go：percentByWindow 三维经调度器读取面可达`、`openrouter：remaining 经调度器读取面可达`、`openrouter：total_usage 缺失…`、`v0.7.0：无凭据（keyResolver 返回空）→ 五家零网络请求…` |

来源：`git diff` + 失败集合对比（`impl-3.2.log` 157 条 × 名 ←→ `impl-3.3.log` 129 条），逐条落在 `ChannelSpec`/`spec.providerId`/按 provider 取端点/env 回退这四类旧契约上，无一条属其它任务面。

### 新增（0）

- 失败用例名集合：`comm -13 <baseline> <now>` 为空——19 个非边界文件（`route.spec` 24、`state-provider-candidates` 15、`three-face-consistency` 14、`state-provider-unavailable` 11、`instances-integration` 10、`index.spec` 10、`state-instances` 8、`credential-chain` 5、`apply` 5、`route-integration` 4、`state-instance-broken` 4、`recovery-three-face` 4、`delete-chain` 4、`refresh-instances` 3、`add-instance-chain` 2、`state-followup-integration` 2、`state-credential-follow` 2、`discovery-convergence` 1、`instances` 1 = 129）与基线**逐条同名同数**。
- 特别核对曾疑为「本任务引入」的 `credential-chain` B1（`requests.length > 0`）：基线与当前同为该条红，判据文本与计数一致，非新增。
- typecheck：`comm -13` 为空（62 条全部在基线 77 条内）。

### 剩余（129 红 + 62 类型错；逐条承接归属）

| 承接任务 | 文件（红条数） | 类型错 | 首条错误判据（抽验） |
| --- | --- | --- | --- |
| 4.1（`/state` 组装点） | `state-provider-candidates` 15、`state-provider-unavailable` 11、`instances-integration` 10、`index.spec` 10、`state-instances` 8、`apply` 5、`state-instance-broken` 4、`refresh-instances` 3、`state-followup-integration` 2、`state-credential-follow` 2、`instances` 1、`discovery-convergence` 1、`credential-chain` 2 | `src/routes/state.ts` 7、`tests/routes/state-provider-candidates.spec.ts` 17、`state-instance-broken` 6、`state-provider-unavailable` 5、`state-instances` 4、`state-followup-integration` 4 | `/state` 500；`Property 'activePanels' does not exist`（state.ts:82）；`HARNESS_TO_PANEL` 无导出（state.ts:32） |
| 4.2（损坏态/`index.ts` 形状） | 同上文件的判定段 | `src/index.ts` 1、`tests/routes/instances.spec.ts` 1、`refresh-instances` 1 | `index.ts(495,43)`：`ConfigProviderInstance[]` ≢ `{sourceProviderId: PanelProviderId}[]`（`ChannelId` 放宽的收口点，index.ts 本任务未改） |
| 6.3（下游额度路由） | `route.spec` 24、`route-integration` 4 | `src/routes/route.ts` 4、`route.spec` 2、`route-integration` 3 | `route.ts:68` `HARNESS_TO_PANEL` 无导出；`GET /route` 500 |
| 5.x（文案/署名） | `three-face-consistency` 14、`recovery-three-face` 4、`delete-chain` 4、`add-instance-chain` 2 | 4 条 client spec 各 1 | 依赖 `/state` 的 quota 与通道署名 |
| 6.2（无实例五家固定卡端点来源） | `credential-chain` 3（B1 请求数为 0、I2「零网络请求」口径） | — | 旧 settings 无 `baseURL` → 无实例形态零请求；按 1.4「端点只取通道」本任务已退役内建默认端点，归 6.2 收口 |

### 非阻塞发现

1. **证据新鲜度（Suggestion）**：`impl-3.3.green.log`/`red.log` 记录的 `scheduler-instances.spec.ts` 为 10 例，工作区当前 11 例（后加的 `缓存键四分量：通道 / 方案 / 端点 / 维度，缺一都会撞键` 为纯函数撞键用例，既无 GREEN 也无 RED 存档）。本评审独立复跑已确认当前 11 例全绿；建议无代码改动地重跑一次覆盖最终文件，使 RED/GREEN 存档与终态一致。
2. **`Promise.all` vs design 的 `Promise.allSettled`（Suggestion）**：design.md:434 写「沿用 `Promise.allSettled`」，实现沿用基线的 `Promise.all` + 逐实例 try/catch（:656-664、:713）。逐实例取数失败（超时/401/500/无端点/无凭据）已被两条用例证明互不阻塞；但 `onError` 回调或 `instanceQuotaOf` 若抛错仍会 reject 整轮。属既有结构、本次未引入，实施者已在 `impl-3.3.md` 明写该差异（非静默替换）；建议在 6.2/7.x 要么改 `allSettled`、要么把 design 措辞对齐。
3. **FYI**：实例口径的签名（:640 `cacheKey`）不含 apiKey 摘要，仅无实例形态的 `attemptSignature` 含；贴上新 key 不会立即清零该实例退避窗口（等窗口到点）。不在 3.3 判据内，留给 6.2/7.x 决定是否需要恢复「贴新 key 即重试」。
4. **FYI**：退避分支 `return previous ?? …`（:652）按引用返回缓存对象，同通道同方案同维度的两张实例会共享同一引用；全仓无就地改写路径，与基线行为一致。
5. **FYI**：`config.providers[*].baseUrl` 仍在 schema 内但调度器已不再读取（无实例形态用例断言其为死字段）；属 6.2/7.x 的配置面收口。
