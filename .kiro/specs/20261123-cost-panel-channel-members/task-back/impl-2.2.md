---
STATUS: DONE
TASK: 2.2
RC: 1
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要
1. `DiscoveredChannel` 增 `readonly baseUrl: string | null`（字段序 id / baseUrl / account，与 design 契约一致）。
2. 端点读面：文件路径在 `parseHarnessSettings` 收集 `llm-pi-ai.providers.<id>.baseURL` 条目；服务路径新增模块私有 `collectHarnessBaseUrls(settings)` 走既有 `readSettingsNamespace`（同一 `llm-pi-ai` 命名空间、同一去空白口径），`baseUrlOfProvider` 只认非空字符串。
3. `toActiveProviders(routes, models = [], baseUrls = new Map())` 第三参（可选）为 `id → 端点`，查不到即 `null`；**不回落任何方案默认值**（未配端点 ≠ 预置地址）。
4. `copyActive` 一并拷贝 `baseUrl`；`refreshActive` 把服务侧端点表与路由/模型同源同快照传入（避免「路由来自服务、端点来自别处」错配）。
5. 测试：新增 6 例（文件路径、服务路径、每通道用自己的端点、未配端点→null 且不等于任何 `CHANNELS[].defaultBaseUrl`、端点变更后下一次 refresh 反映新值、空白/非字符串→null）；既有 52 处通道字面量补 `baseUrl: null`。
6. TDD 开关 `USE_ENDPOINT_DISCOVERY`：OFF = 旧行为（`baseUrl` 恒 `null`）→ 红 → ON → 本文件 53 例全绿 → 摘开关后仍全绿。

## 证据明细
- 基线（改动前）：`pnpm -C packages/dsh-cost-panel test` RC=1 — 20 文件 / 132 用例失败。
- RED（开关 OFF，仅加测试）：RC=1 — 21 文件 / 138 用例失败；新增 6 条全在 `tests/behaviors/harness-providers.spec.ts`，形如 `expected [ { id: 'opencode-go-2', …(1) } ] to deeply equal [ { id: 'opencode-go-2', …(2) } ]`（缺端点）。log：`task-back/impl-2.2.red.log`。
- GREEN（开关 ON，实现接线）：本文件 `harness-providers.spec.ts (53 tests)` 0 失败；全包回落 20 文件 / 132 失败（与基线同集）。
- FINAL（摘开关，无条件读表）：`pnpm -C packages/dsh-cost-panel test` RC=1 — 72 文件 / 1844 用例，20 文件 132 失败，**失败文件集与基线逐条一致（comm 双向零差异）**；本文件 53 用例 0 失败。
- `pnpm -C packages/dsh-cost-panel typecheck` RC=2 — 67 条 `error TS`，全部在越界文件；`src/behaviors/harness-providers.ts` 与 `tests/behaviors/harness-providers.spec.ts` 各 0 条（仅 4 条报错**提及**本模块的已退役导出 `HARNESS_TO_PANEL`，位于 2.1 遗留的越界消费点）。
- `pnpm fmt` + `pnpm fmt:check` RC=0（647 files）。
- log：`task-back/impl-2.2.log`（test + typecheck + fmt:check 同一份）。

## CONCERNS
1. **新增红点 = 0**（相对 2.1 基线逐文件比对）：形状变化（`activeChannels[].baseUrl`）的断言更新全部落在本任务文件面内（52 处字面量），越界测试无一因端点字段变红。
2. 既有红点分布（承 2.1，未修）：`tests/routes/route.spec.ts`（24）、`routes/state-provider-candidates`（15）、`routes/state-provider-unavailable`（11）、`routes/instances-integration`（10）、`routes/index`（10）、`routes/state-instances`（8）、`routes/state-instance-broken`（4）、`routes/route-integration`（4）、`routes/refresh-instances`（3）、`routes/state-followup-integration`（2）、`routes/state-credential-follow`（2）、`routes/instances`（1）→ **3.x / 4.1**；`client/three-face-consistency`（14）、`client/settings/delete-chain`（4）、`client/recovery-three-face`（4）、`client/settings/add-instance-chain`（2）→ **5.x**；`behaviors/scheduler-instances`（5）、`behaviors/apply`（5）、`behaviors/credential-chain`（3）、`behaviors/discovery-convergence`（1）→ **2.3 / 3.x**。
3. 源码侧红点：`src/routes/state.ts`（7）、`src/routes/route.ts`（4）、`src/behaviors/balance-scheduler.ts`（4）仍读 `activePanels` / `HARNESS_TO_PANEL` → 承接 3.x / 4.1；本任务按边界未动。
4. 端点只从 `llm-pi-ai.providers.<id>.baseURL` 取；官方直连 `llm-deepseek` 根上的通道（`deepseek-official`）若未在 `llm-pi-ai.providers` 登记，则为 `null`——符合 design「读不到即 null、不回落」的口径，读数侧（3.x）需按 `null` 处理失败。
5. `toActiveProviders` 的第三参为可选 `ReadonlyMap`；`src/routes/state.ts` 等越界构造点不传即得 `null` 端点，无需改动即可保持可编译（但那些文件本就因 `activePanels` 红，属 4.1/3.x）。
