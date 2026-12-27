---
STATUS: DONE
TASK: 4.1
RC: 1
EVIDENCE: task-back/impl-4.1.log; task-back/impl-4.1.red.log
---

## 变更摘要

- 候选判据收窄为两条并列门（不是账号类 ∧ 凭据可解析），删掉「本面板是否支持该通道读数」这道判据；`buildCandidates({ channels, credentials })` 一次遍历同时产出候选与不可选两表，互斥且互补，`/state` 之外没有第二个产出点（旧 `buildProviderCandidates` / `buildProviderUnavailable` 退役）。
- 不可选原因收窄为 `account-credential` / `no-credentials`（旧 `unsupported` 删除）；`ProviderCandidate.providerId`、`ProviderUnavailableView.providerId`、`InstanceStateView.sourceProviderId` 同一次放宽为 `ChannelId`，展示名走 `CHANNEL_LABELS[id] ?? id`。
- `/state` 修到能返回：发现字段改读 `activeChannels`，响应新增 `activeChannels`（`ChannelSnapshot[]`，`StateView` 必填 + client 归一落 `[]`）；候选、不可选、实例损坏态共用同一次发现快照。
- 凭据面按通道展开：`CostPanelRoutesDeps.getCredentialState` 与 `createCredentialStateReader` 入参改为 `ChannelId`；`/state` 对每条发现通道 + 预置方案名各解析一次（`providers[]` 旧投影行为不变）。
- client 消费面同一次对齐（非文案）：`normalizeStateView` 归一 `activeChannels`，候选谓词不再套方案域白名单，不可选谓词按两档原因校验。
- 测试：候选/不可选两文件重写（10 + 9 例）、跟随集成 2 例迁到通道口径，另修 client 数据桥 3 例与 `state-instances` 默认发现夹具。

## 证据明细

- **RED（无运行时开关；2.x/3.x 已就位、本任务实现缺席）**：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Tests 118 failed | 1733 passed (1851)`；关键失败 `TypeError: buildCandidates is not a function`（候选 P1–P4、不可选 U1–U6、跟随 I1/I2 全红）。日志 `task-back/impl-4.1.red.log`。
- **GREEN（实现后同命令）**：RC=1，`Tests 80 failed | 1771 passed (1851)`；本任务用例 `state-provider-candidates 10/10`、`state-provider-unavailable 9/9`、`state-followup-integration 2/2`、`discovery-convergence 2/2` 全绿。
- **摘开关**：本任务未引入特性开关（类型/枚举属编译期契约，运行时开关不成立），终局全量验证即无条件执行状态。
- **终局三道门**（命令照票面，`task-back/impl-4.1.log`）：`test` RC=1 → `Test Files 14 failed | 59 passed (73)`、`Tests 80 failed | 1771 passed (1851)`；`typecheck` RC=2 → 45 条（基线 62）；`fmt` + `fmt:check` RC=0（648 文件，printWidth=120）。
- **消除 49 条、新增 0 条**（失败用例名与基线逐一比对）：`state-provider-candidates` 15、`state-provider-unavailable` 11、`state-followup-integration` 2、`behaviors/discovery-convergence` 1、`instances-integration` 8、`state-instances` 7、`behaviors/apply` 2。
- **剩余 80 条（全部与基线同名）与承接**：
  - 6.x 集成收尾（44）：`route.spec` 24、`index.spec` 10、`route-integration` 4、`refresh-instances` 3、`instances` 1、`apply` 2——夹具仍写 `activePanels`，`HARNESS_TO_PANEL` 消费点在 6.3。
  - 5.x client 文案与展示（26）：`three-face-consistency` 14、`delete-chain` 4、`recovery-three-face` 4、`add-instance-chain` 2、`state-credential-follow` 2。
  - 4.2 损坏态（5）：`state-instance-broken` 4、`state-instances` 1（E7 走旧 `activePanels` 夹具）。
  - 6.2 凭据链（5）：`credential-chain` 的 B1/M2/M3/I1/I2（实测该文件 5 条，brief 记 3 条；本任务未触碰）。
- **typecheck**：62 → 45。清掉 35 条（`state.ts` 7、`state-provider-candidates` 17、`state-provider-unavailable` 5、`state-followup` 4、`state-instances` 2）；新增 18 条全部是 client 展示层/用例按通道标识取名的旧写法（`instance-kind`、`instance-dialog`、`instance-strip-card`、`config-provider-card`、`add-provider-dialog` 及其用例），归 5.x 承接——契约要求 `sourceProviderId`/`providerId` 放宽为通道标识，展示层改写文案不在本任务边界。
- **未触碰**：发现（2.x）、读数分派（3.x）、损坏态判据 `src/index.ts`（4.2）、client 文案与展示（5.x）、下游额度路由（6.3）、`credential-chain`、`tasks.md`。
