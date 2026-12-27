---
VERDICT: APPROVED
TASK: 2.1
---

## 核查摘要

- 改动面只有 3 文件：`src/behaviors/harness-providers.ts`（发现面重写）、`tests/behaviors/harness-providers.spec.ts`、`src/shared/types.ts`（一行类型放宽 + 注释），无越界改动。
- 边界内全绿：`tests/behaviors/harness-providers.spec.ts (47 tests)` 0 失败；源文件 mtime 13:00:26–13:01:04 早于终验日志起始 13:01:05，证据新鲜（`task-back/impl-2.1.log`）。
- 需求 1.1 / 1.2 / 1.3 / 2.5 均有可观察测试：全量通道（含空对象 `tokenrouter`、自建 `opencode-go-2`）、账号标记、增删改名后下一次刷新跟随、同厂两通道彼此独立。
- 账号判据唯一：`ACCOUNT_CHANNEL_IDS = ['deepseek-account']` + `-account` 后缀，模块私有 `isAccountChannel()` 只在通道构造处求值一次；`deepseek-official` 有反例测试，`llm-deepseek-account` 命名空间不产出通道亦有测试。
- `HARNESS_TO_PANEL` / `groupModelsByProvider` 在本模块删净、无模块内残留引用；`activeChannels` 按 `id` 字典序 + Set 去重，符合 design 后置条件（design.md:289-290）。
- 包级红点 20 文件 / 132 用例、`typecheck` 67 条，逐条可点名承接（见下表），不存在无人承接的红点；`src/behaviors/harness-providers.ts` 与 `src/shared/types.ts` 零 typecheck 报错。
- 六项机械检查：占位标记 0、`any` 0、`it.skip/.only` 0、硬编码凭据 0（测试内 `sk-SECRET-do-not-leak` 为反例哨兵）、RED 证据（本文件 15 失败）与验收标准直接相关。
- 3 条非阻塞发现：旧 `deepseek` 实例的损坏态语义随判据换域而变（承接 4.2 / 6.2 需显式落一个兼容点）、`routes/route.ts` 承接方落在 6.3 而非 design 的 Modified Files 清单、design 契约名 `isChannelDiscovered` 与实现保留的 `isInstanceDiscovered` 不一致。

## 发现明细

### 红点 → 承接任务

| 红点（文件 / 用例数 / typecheck 条数） | 根因 | 承接 |
| --- | --- | --- |
| `tests/routes/state-provider-candidates`(15)、`state-provider-unavailable`(11)、`state-instances`(8)、`instances-integration`(10)、`refresh-instances`(3)、`state-credential-follow`(2)、`state-followup-integration`(2)、`instances`(1)、`behaviors/apply`(5)、`behaviors/discovery-convergence`(1)；`src/routes/state.ts` ×7 | `src/routes/state.ts:82` 读已退役 `activePanels`（GET /state 500）、仍在用 `HARNESS_TO_PANEL` | 4.1（CandidateBuilder） |
| `tests/routes/state-instance-broken`(4)、`tests/routes/index`(10)；`src/index.ts` ×1 | 启动期/损坏态判据所读发现结果字段换名 | 4.2（ChannelDiscovery, InstanceCard） |
| `tests/behaviors/scheduler-instances`(5)；`src/behaviors/balance-scheduler.ts` ×4 | 缺省降级字面量仍写 `activePanels`（:658）、`PanelProviderId` 索引（:595/626/627） | 3.3（ChannelBinding） |
| `tests/behaviors/credential-chain`(3) | 凭据链装配仍走面板成员口径；其 500 直接来自 `state.ts` 组装 | 2.3（凭据按通道解析）+ 4.1（500 根因） |
| `tests/client/three-face-consistency`(14)、`recovery-three-face`(4)、`settings/delete-chain`(4)、`settings/add-instance-chain`(2) | client 侧损坏态与卡片标识仍按面板成员；新增弹窗两下拉 | 5.x（5.2 弹窗、5.3 卡片；client 损坏态说明属 4.2） |
| `tests/routes/route.spec`(24)、`route-integration`(4)；`src/routes/route.ts` ×4（含 `HARNESS_TO_PANEL` 导入失效、`RouteInstanceOption` 投影） | `HARNESS_TO_PANEL` 删除后 `attachReasoningEfforts` 无法编译、`/route` 500；投影类型待放宽 | 6.3（下游额度路由契约对齐）+ 4.1（投影放宽） |

合计 132 用例 / 67 条 typecheck 全部命中上表，无孤立红点。

### 逐项判断

1. **`ModelCandidate.provider` 放宽为 `ChannelId`（`src/shared/types.ts`）— 放行**。diff 只有类型与注释两行，未改判定规则；它是退役别名表后模型候选无处映射的直接后果，且 design.md:58 把该放宽列为本特性的 Revalidation Trigger，defer 到 quota-router 侧由 6.3 复核。**Suggestion（低）**：7.1 跨任务核对时须把这条 Trigger 的落点写成 6.3，避免 7.1 按字面找「改判定规则」而误判未承接。
2. **`isInstanceDiscovered` 改写 — 放行，但换域后果必须有人承接（Important，feature 级，非本任务驳回项）**。`activeChannels.some(c => c.id === sourceProviderId)` 是字段改名后唯一可行的最小改写，与 design.md:36「损坏态判据：通道是否仍在发现结果里」及 4.2「实例关联的通道是否仍在发现结果里」一致，未偷跑 4.2 的「同源快照 / client 只认布尔」部分。**但**旧判据比对的是「映射后的面板成员」，旧配置迁移（`src/shared/config.ts:294-313`）产出的 `sourceProviderId` 仍是 `PANEL_PROVIDERS` 原值，其中 `deepseek` 与新发现结果的 `deepseek-official` 不再相等——升级后这类实例会被判损坏，而 design.md:158 明示「无数据搬迁」，tasks 4.2 只委派「判据换域」、6.2 只给「旧实例升级后不损坏」的可观察，**没有一条任务明确写兼容别名或迁移落点**。建议父控制器把该兼容点显式写进 4.2 或 6.2 的动作面（例如迁移时把旧 `deepseek` 归一到 `deepseek-official`），否则 6.2 的用例必然红且无人承接。
3. **`DiscoveredChannel` 只有 `{id, account}` — 放行**。design.md:268-272 的契约含 `baseUrl`，但 tasks 2.2 明确「从通道配置读出端点地址，写入发现结果」并 `_Depends: 2.1_`；实现没有写 `baseUrl: null` 占位（回执 CONCERNS 1 已声明），未留半成品字段。**FYI**：2.2 落地时是往同一接口补字段，属同一份契约的后续增量，不构成 2.1 的形状缺陷。
4. **账号判据唯一 — 通过**。`grep -rn account src` 复核：除 `behaviors/balance/deepseek.ts:36` 的既存失败码 `account-not-available`（与账号通道判定无关）外，唯一判定就是本模块 `isAccountChannel()`；`src/routes/state.ts:103` 的账号口径属 4.1 待改的旧注释，不产出第二处判据。
5. **排序去重 — 通过**。`toActiveProviders` 先 `trim + Set 去重 + sort` 再派生通道，字典序去重有直接用例（spec:544-556）。
6. **测试质量 — 通过**。断言为整表 `toEqual`（而非抽样键），覆盖空对象 provider、账号后缀兜底、`deepseek-official` 反例、刷新后移除/改名两个方向、文件回落路径同口径、出口不含 key 值；旧别名表与固定顺序的用例随被推翻的前提一并删除，未删掉仍有效的断言。**FYI**：`isInstanceDiscovered` 全仓无直接用例（`grep -rn isInstanceDiscovered tests` 为空），其换域行为只由 4.2 的用例承接——与发现 2 同一件事。

### 机械检查记录

- Tests（边界内）：`pnpm -C packages/dsh-cost-panel test` → `tests/behaviors/harness-providers.spec.ts (47 tests)` 通过；全包 RC=1、`Tests 132 failed | 1706 passed (1838)`，失败面全部见上表。
- TBD/TODO/FIXME/HACK/XXX：0（三个改动文件）。
- 硬编码凭据：0。
- Static checks：边界文件零 typecheck 报错；全包 67 条全部在越界文件。
- FMT：`oxfmt --check` 647 文件通过（RC=0）。
- RED：`impl-2.1.red.log` — 本文件 15 失败（`Test Files 21 failed`、`Tests 147 failed`），失败点即「两者都入列 / 刷新跟随配置」，与验收标准对应。
