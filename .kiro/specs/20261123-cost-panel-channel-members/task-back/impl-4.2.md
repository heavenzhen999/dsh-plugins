---
STATUS: DONE
TASK: 4.2
RC: 1
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- `src/behaviors/harness-providers.ts`：新增 `isChannelDiscovered(channelId, active)` 作为损坏态**唯一**判据（只看 `activeChannels` 的成员关系；凭据、端点、账号标记都不参与）；`isInstanceDiscovered` 委托它，不再自带一份求交。
- `src/index.ts`：调度侧损坏态注释随判据换域（`activePanels` → `activeChannels`），写明「凭据不可解析不参与」「`/state` 与 `/route` 各自在一次发现里派生 `broken`」。
- `src/client/behaviors/instance-kind.ts`：判据说明随 host 同步更新（通道域、需求 4.2 / 4.3 / 4.4），删掉退役字段残留；判定本体仍只读 `broken`。
- `tests/routes/state-instance-broken.spec.ts`：全量改写到通道域（B1 凭据不参与、B2 凭据恢复不改损坏态、B3 通道移除→损坏且两张表都不含它、B4 三处同源+两张表并集=下发快照、B5 通道复现自动解除并恢复读数）。
- `tests/routes/state-instances.spec.ts`：E7 改为通道域三态（在→不损坏 / 凭据不可解析→仍不损坏 / 不在→损坏）；E10 从「只数发现次数」改为同时断言快照原样下发与 `broken`（原版在 500 响应上假通过）。
- `tests/behaviors/harness-providers.spec.ts`：新增 `isChannelDiscovered` 三条（账号类算存在、方案名不是通道名、端点缺失不影响存在）。
- `tests/client/behaviors/instance-broken.spec.ts`：新增 client 结构断言——全 client 半区不引宿主判据、不出现退役字段；损坏判定模块不碰候选表 / 不可选表 / 发现快照。

## 证据明细

- RED（4 个 spec 定向跑）：RC=1，`4 failed | 69 passed`。关键行：`TypeError: isChannelDiscovered is not a function` ×3、`AssertionError: behaviors/instance-kind.ts 里出现 activePanels: expected true to be false`。日志：`task-back/impl-4.2.red.log`。
- TEST：RC=1，**75 failed / 12 files**（基线 80 / 14）。消除 5 条：`state-instance-broken.spec.ts` 4 条、`state-instances.spec.ts` 1 条；**新增 0 条**。
- TYPECHECK：RC=2，**37 条**（基线 45，消除 8 条，全部落在本票改写的四个测试文件）。
- FMT：RC=0（oxfmt printWidth=120，`pnpm fmt` 未改动本票以外的文件；`git status` 只有 7 个本票文件）。

### 剩余红点与承接任务（75 条）

| 红点 | 条数 | 承接 |
| --- | --- | --- |
| `route.spec` / `index.spec` / `refresh-instances` / `route-integration` / `state-credential-follow` | 24 / 10 / 3 / 4 / 2 | 6.3（`HARNESS_TO_PANEL` 退役后 `/route`、`/refresh` 500，tasks.md:151 已点名 `routes/route.ts`） |
| `three-face-consistency` / `recovery-three-face` / `delete-chain` / `add-instance-chain` | 14 / 4 / 4 / 2 | 5.1 / 5.3（client 展示面：`槽位里没有额度条（data-strip="quota" 缺失）`） |
| `credential-chain` / `apply` / `instances` | 5 / 2 / 1 | 6.1（`apply()` 真实装配与 provider 级旧形态退场） |

### 剩余 typecheck（37 条）的归属

- `routes/route.ts` 4 条 + route 相关测试 8 条 → 6.3。
- client 展示 / 文案面 16 条（`config-provider-card.tsx`、`instance-dialog.tsx`、`add-provider-dialog.tsx`、`instance-strip-card.tsx` 及其 spec）→ 5.1 / 5.3。
- 本票文件面剩 2 条，**均为既有契约错、非本票引入**：`src/index.ts:496`（`resolveRouteTier` 仍要求 `sourceProviderId: PanelProviderId`，归 6.3）、`src/client/behaviors/instance-kind.ts:52`（`kindProviderOf` 把通道标识当方案键返回，归 5.1 / 5.3；tasks.md:154 已点名该文件由 5.1 / 5.3 接管）。

### 旧标识归一：本任务不做，落 6.2

- 结论：`deepseek → deepseek-official` 的归一本票**不实现**，交 6.2「旧配置兼容回归」。
- 为什么不在本任务做：归一必须在「损坏判定、凭据解析、读数分派、展示」共用的一个 chokepoint 上一次性落地。只改判定会让旧实例脱离损坏态、但读数仍解析不到 `llm-pi-ai.providers.deepseek`（于是显示 `no-credentials` 或失败态）——把一个错状态换成另一个错状态，还让同一事实在两处维护；而凭据与读数两条链的文件面不在本票（ChannelDiscovery / InstanceCard）之内。
- 6.2 要接的确切内容：① 一张「旧方案名 → 现通道标识」别名表（`deepseek` → `deepseek-official`，其余同名恒等）；② 在实例读入投影处（`migrateLegacyProviders` / `readConfigValues` 一侧）一次性归一，使 `sourceProviderId` 的落库与全部下游消费点只见现通道标识，不再各处别名解析；③ 一条「旧配置样本升级后实例数、阈值、损坏态、读数与升级前一致」的集成用例——6.2 的既有可观察已含「损坏态与升级前一致」，故落点自洽。
