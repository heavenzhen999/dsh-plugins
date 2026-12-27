---
STATUS: DONE
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.log
---

## 变更摘要

1. `routes/route.ts`：摘掉别名表退役后的 `HARNESS_TO_PANEL` 依赖——能力目录的 `group.id` 就是通道标识（与 `ModelCandidate.provider` 同域），直接比对；`RouteInstanceOption.sourceProviderId` 与 `resolveRouteTier` / `balanceViewOf` 的入参由 `PanelProviderId` 放宽为 `ChannelId`，注释同步改写（不再有「先映射成面板成员」的前提）。
2. `routes/refresh.ts`：`?provider=` 的入参校验由「必须命中 `PANEL_PROVIDERS`」改为「任意非空通道标识」（空串/缺值仍走全量刷新），`bad-provider` 400 分支随之删除；注释写明实例能绑的通道刷新也认，避免「实例认通道、工具不认」。
3. `routes/shared/route-face.ts`：`refreshProvider` 注入面签名与目录注释同步放宽/改写。
4. `behaviors/balance-scheduler.ts`：`refreshProvider` / `refreshOne` / 背压表与 `getFailStreak` 的类型放宽为 `ChannelId`；刷新判据由「命中预置名单」改为「命中旧逐家行表」（新增 `isProviderRowKey`，行键域仍是五家 = schema 事实，不是通道域限制），判定规则与抓取路径一字未改。
5. `client/behaviors/route-api.ts`、`client/behaviors/api.ts`：新增 `isChannelId`（任意非空字符串）；候选的 `provider`、实例的 `sourceProviderId` 改按通道域校验（`kind` / `providerId` 行键 / `balances` / `members` 仍按方案域五家），`postRefresh` 入参放宽。
6. `client/behaviors/store.ts`、`client/settings/route-panel.tsx`：`refreshProvider` 入参放宽；实例展示名的回落表由 `PROVIDER_LABELS`（方案域）改为 `CHANNEL_LABELS`（通道域，缺失即显示原名）。
7. 用例侧：既有 6 个文件的发现夹具由退役的 `activePanels`（且缺 `activeChannels` → 全部 500）迁移到 `activeChannels: DiscoveredChannel[]`；`index.spec` 的凭据缝入参改现通道标识 `deepseek-official`；`state-credential-follow` 的通道补端点（否则落 `no-endpoint` 而非 `no-credentials`）；E2 逐字文案按 spec 口径改为「凭据不可解析」。
8. 新增用例（RED 先红）：`/route` 对非预置通道实例照常 200 且选择项原样带该标识、判定结论不变；能力目录 group id = `opencode-go-2` 时思考等级照常附上；`?provider=opencode-go-2` → 200 只调 `refreshProvider`、`?provider=` 空串 → 全量；client 侧候选/实例接受非预置通道、拒绝空串。

## 证据明细

- **FINAL（task-back/impl-6.3.log，fmt 之后重跑）**：`TEST_RC=0`（Test Files 76 passed / Tests 1892 passed）、`TYPECHECK_RC=0`、`FMTCHECK_RC=0`。
- **BASELINE（task-back/impl-6.3.baseline.log）**：44 failed / 1888（6 文件），typecheck 15 条（4 条 src + 11 条 tests）。
- **RED（task-back/impl-6.3.red.log）**：9 failed / 1892——夹具迁移后 500 全消，余 9 条正是本次要改的校验分叉：`route.spec` 2（别名表退役致 catalog 走不通、非预置通道思考等级）、`index.spec` 3（`?provider=opencode-go-2` 被 400、凭据缝入参旧标识 2）、`client/route-api` 1（非预置通道候选/实例被丢弃）、`store` 1（`zai` 被丢弃）、`state-credential-follow` 2（缺端点落 `no-endpoint`）。
- **消除清单（相对基线 44）**：`route.spec` 24→0、`index` 10→0、`route-integration` 4→0、`refresh-instances` 3→0、`state-credential-follow` 2→0、`instances` 1→0；新增红点 0（新增用例在 GREEN 前全部为红，GREEN 后全绿）。
- **改到的包**：仅 `packages/dsh-cost-panel`（`20261114-cost-panel-quota-router` 对应包即本包，未涉及其它包，故无需追加其它包 test/typecheck）。
- **Feature Flag**：本任务只改校验与注释，未引入任何开关（代码中无 flag 常量），「摘开关」为无操作；最终证据即无条件全绿。
- **判定规则未动**：`behaviors/route.ts` 的 `evaluateRoute`、两档限制模式判定、`resolveRouteTier` 的峰谷口径均零改动（`git diff` 不触这两个文件；既有判定用例全部原样通过）。
