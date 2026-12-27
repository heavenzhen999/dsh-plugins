---
STATUS: DONE
TASK: 2.3
RC: 1
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要
1. 解析入口收通道标识：`ProviderCredentialResolver.resolve` / `withSecret` 与内部单链参数由 `PanelProviderId` 改为 `ChannelId`。
2. 解析面改为「通道名 → `llm-pi-ai.providers.<id>`」：新增 `channelTargets()`；删 `routesOf()` 与 `CredentialResolverDeps.discoveryRoutes` 注入点。
3. `PANEL_DISCOVERY_ROUTES` 表退役（定义在 `harness-providers.ts`，连同 2.1 / 1.2 测试里的旧表断言一并清除）；`readDiscoveredCredentialRef` 保留。
4. 两个特例各一处：`deepseek-official` 追加 `llm-deepseek` 命名空间根回落；`open-design` 只走本机 AMR 档案（门控在链上，非兜底）。
5. 账号通道不新增判定：`deepseek-account` 的凭据不在 `llm-pi-ai.providers` 解析面，自然解析不到 API key。
6. `resolve()` 结论面仍为三字段、无明文；`withSecret` 是唯一明文出口（沿既有红线用例）。
7. TDD 开关 `USE_CHANNEL_CREDENTIALS`：OFF 红 4 条 → ON 10/10 绿 → 摘开关后全绿。
8. 新增 `tests/behaviors/credentials-by-channel.spec.ts`（10 用例）；`provider-credential-source` / `credentials` / `credential-chain` 改为通道口径。

## 证据明细
- RED（开关 OFF）：`vitest run tests/behaviors/credentials-by-channel.spec.ts` RC=1，4 失败 / 10（`opencode-go-2` 两条、`deepseek-official` 回落、出口无明文同因）。log：`task-back/impl-2.3.red.log`。
- GREEN（开关 ON）：同文件 RC=0，10/10 绿。log：`task-back/impl-2.3.green.log`。
- 基线（`f3308819`，stash 探针）：72 文件 / 1844 用例，132 失败；typecheck 67 条。log：`task-back/impl-2.3.baseline.log`。
- 最终：`pnpm -C packages/dsh-cost-panel test` RC=1（20 文件 / 133 失败 / 1849 用例）；`typecheck` RC=2（67 条，全在越界文件）；`fmt:check` RC=0。log：`task-back/impl-2.3.log`。
- 新增/改造测试全绿：`credentials-by-channel` 10、`credentials` 20、`provider-credential-source` 28。

## CONCERNS
- 相对基线新增 1 条失败：`tests/behaviors/credential-chain.spec.ts > B1`——`apply()` 真实装配下调度器仍按 `PanelProviderId` 的 `'deepseek'` 抓取，凭据链改为按通道名解析后对不上 → 承接 3.x（读数分派按实例绑定通道）+ 6.x 集成；本任务按边界不改 `balance-scheduler.ts`。
- 其余 132 失败 / 67 类型错与基线逐文件一致（`routes/*`、`client/*`、`scheduler-instances`、`apply`、`discovery-convergence`、`credential-chain` 集成用例），承接 3.x / 4.1 / 4.2 / 5.x / 6.3。
- 表退役连带改动两个他任务测试面：`harness-providers.spec.ts`（删逐家目标与表内容断言，保留 `readDiscoveredCredentialRef` 机制用例）、`config-providers-migration.spec.ts`（删两行旧表断言）；`harness-providers.ts` 删表后同步移除 `PanelProviderId` 导入。属退役的实义清理，无行为改动。
- 契约命名/形状未按 design 292-314 收口（`ChannelCredentialResolution.masked`）：本任务只改入口入参，结论面沿用既有 `{state}` 形状以免新增下游红点；命名与字段收口归 6.3 集成。
