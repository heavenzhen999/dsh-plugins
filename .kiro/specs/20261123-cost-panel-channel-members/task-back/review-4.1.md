---
VERDICT: APPROVED
TASK: 4.1
---

## 核查摘要

1. 边界内独立复跑（`npx vitest run state-provider-candidates / state-provider-unavailable / state-followup-integration --maxWorkers=1`）：`Test Files 3 passed`、`Tests 21 passed`、RC=0；只在边界内跑，未重复全量。
2. 全量相对基线 `9fae98ac`（读 `impl-3.3.log`）：`129 failed` → `80 failed`，失败文件 19 → 14，**新增失败文件 0**（`comm -13` 为空）；typecheck `62` → `45`。
3. 判据只剩两条并列门：`buildCandidates` 内仅 `channel.account` 与 `credentials.get(id)?.configured`；`unsupported` 判据与 `HARNESS_TO_PANEL` 在 host 产出链已删净（`state.ts` 对 `activeRoutes` 的唯一引用是 `activeHarnessRoutes` 投影，`HARNESS_TO_PANEL` 0 引用），无死参数。
4. 两表同一次遍历产出：单 `for` 分流、每条通道恰进一张表（U4/U5 钉住并集与互斥），handler 只 `getActive()` 一次，无第二次发现。
5. `/state` 恢复 200（S1/U7）；空发现两表均为 `[]` 且键恒在（S3/U6/U8）；候选为空返回空列表而非 null/省略。
6. 对外投影标识已放宽为 `ChannelId`（`ProviderCandidate.providerId`、`ProviderUnavailableView.providerId`、`InstanceStateView.sourceProviderId`）；`StateView.activeChannels` 同批新增并下发（design 407-415 的响应增量），未引入第二发现源。
7. 凭据入口仍只走 `withSecret` 单链、掩码在回调作用域内即弃；候选两表无任何凭据字段，出口无明文。
8. 无 `TBD/TODO/FIXME/HACK/XXX`、无 `any` 新增（改动的 6 个生产文件 grep 干净）；无桩、无占位路径。

## 发现明细

### A. 争议裁决：client 侧 18 条 typecheck 新增——放行，不属 4.1 义务

结论：**属 5.1/5.2/5.3 的正当工作面，放在 4.1 做会越界**。理由四条，按判据强度排序：

1. 任务原文的「中间态编译失败」主语是**产出点**，不是全部消费点。原句「不可选原因收窄为两档并**同步改写产出点**，避免契约先改、产出点后改造成的中间态编译失败」——被点名避免的是 `protocol.ts` 契约与 `state.ts` 产出之间的裂缝。该裂缝已闭合：`state.ts` 的 7 条错误被清掉，`state.ts` 与 `protocol.ts` 在同一次改动里自洽。
2. 这 18 条不是「几行类型连带」，而是**新行为**。真修法不是加宽泛断言，而是：展示名真源从 `PROVIDER_LABELS` 换成 `channelLabel(id, peers)`（design 372-373 要求同名冲突追加通道标识后缀），以及把死比较 `reason === 'unsupported'` 换成 `account-credential` 的新文案键。前者要新增消歧后缀逻辑，后者要动 `locales.ts` 的 `zh` 字典——正是 tasks.md 5.1「移除『本面板不支持读数』」与 5.3「两条同方案通道的卡片标题不同」的可观察项。4.1 顺手做掉，5.1/5.3 的红→绿判别证据与验收项就双双落空。
3. 归属在规格里有逐字落点：`tasks.md:83-89`（5.1 文案与状态映射，`_Boundary: InstanceCard_`）、`tasks.md:90-96`（5.2 两个下拉与不可选说明，`_Boundary: AddInstanceDialog_`，明写「不可选区逐条渲染通道名与原因（账号通道 / 凭据不可解析）」）、`tasks.md:98-103`（5.3 卡片以通道标识署名，`_Boundary: InstanceCard_`）；`design.md:146-150`（File Structure Plan）把 `add-provider-dialog.tsx`（两个下拉语义）、`config-provider-card.tsx` / `instance-strip-card.tsx`（卡片标识取通道名）列在 5.x 名下。控制器「不要改 client 文案与展示（5.x 承接）」与上表同向，不是与之冲突的第二张约束。
4. 反向检验：若要求 4.1 把这些改绿，等于要求 4.1 落地 5.1/5.2/5.3 的判据与文案，违反 `_Boundary: CandidateBuilder_`；且 `design.md:169` 明写 `instance-kind.ts`「不改」，4.1 该文件一行未动是遵守而非遗漏。

### B. 新增 18 条 typecheck 逐条点名承接（`comm` 对齐后核对 18 条，全在 client）

按 tasks.md 5.x 的 `_Boundary_` 与 design File Structure Plan 归属：

| # | 位置 | 报错类型 | 承接 | 归属依据 |
| --- | --- | --- | --- | --- |
| 1 | `src/client/behaviors/instance-kind.ts:50` | `string` ↛ `PanelProviderId`（`kindProviderOf` 回落值） | 5.3 | 把通道标识当方案键查表，正是 5.3「不显示方案品牌名」要清的回落语义。**注意**：`design.md:169` 称该文件「不改」，5.3 落地时须显式接管（见 S4） |
| 2 | `src/client/components/panels/instance-dialog.tsx:122` | `string` 索引 `PROVIDER_LABELS` | 5.3 | design 372-373：标题 `channelLabel(instance.sourceProviderId)`；详情弹层为 5.3 明列展示位 |
| 3 | `src/client/components/panels/instance-dialog.tsx:239` | `string` ↛ `PanelProviderId` 入参 | 5.3 | 同一弹层的按方案查表参数，随 #2 的展示名改写一并处埋 |
| 4 | `src/client/components/panels/instance-strip-card.tsx:177` | `string` 索引 `PROVIDER_LABELS` | 5.3 | design 148「Sidebar 条同上（卡片标识取通道名）」 |
| 5 | `src/client/components/settings/add-provider-dialog.tsx:98` | `'unsupported'` 与两档枚举无重叠 | 5.2 | tasks.md 92「不可选区逐条渲染通道名与原因」；5.1 承接「移除本面板不支持读数」 |
| 6 | `src/client/components/settings/config-provider-card.tsx:269` | `string` 索引 `PROVIDER_LABELS` | 5.3 | design 147「卡片标识取通道名」 |
| 7 | `src/client/components/settings/config-provider-card.tsx:346` | `string` ↛ `PanelProviderId` | 5.3 | 同上 |
| 8 | `src/client/components/settings/config-provider-card.tsx:463` | `string` 索引窗口维度表 | 5.3 | 同上（展示面按方案查表） |
| 9 | `tests/client/components/panels/instance-dialog.spec.tsx:281` | `string` ↛ `PanelProviderId` | 5.3 | 详情弹层用例随 #2/#3 |
| 10 | `tests/client/components/panels/instance-dialog.spec.tsx:287` | 同上 | 5.3 | 同上 |
| 11 | `tests/client/components/panels/instance-dialog.spec.tsx:321` | 同上 | 5.3 | 同上 |
| 12 | `tests/client/components/panels/instance-dialog.spec.tsx:322` | 同上 | 5.3 | 同上 |
| 13 | `tests/client/components/settings/add-provider-dialog.spec.tsx:460` | `'unsupported'` ↛ 两档 | 5.2 | 弹窗用例随 #5 |
| 14 | `tests/client/components/settings/add-provider-dialog.spec.tsx:478` | 死比较 `'unsupported'` | 5.2 | 同上 |
| 15 | `tests/client/components/settings/add-provider-dialog.spec.tsx:500` | 死比较 `'unsupported'` | 5.2 | 同上 |
| 16 | `tests/client/components/settings/add-provider-dialog.spec.tsx:549` | `'unsupported'` ↛ 两档 | 5.2 | 同上 |
| 17 | `tests/client/components/settings/settings.spec.tsx:1597` | `string` ↛ `PanelProviderId \| undefined` | 5.1/5.3 | 设置卡展示位用例，随 #6-#8 |
| 18 | `tests/client/components/settings/settings.spec.tsx:388` | `string` 索引 `PROVIDER_LABELS` | 5.1/5.3 | 同上 |

合计 18 = src/client 8（instance-kind 1、instance-dialog 2、instance-strip-card 1、add-provider-dialog 1、config-provider-card 3）+ tests/client 10。**无一条落在 4.1 的边界或可观察项上**，故不构成「本任务漏改」。

### C. 其余发现

- **S1（已成立，非缺陷）client 数据桥谓词放宽是必要连带**：`src/client/behaviors/api.ts` 的 `isProviderCandidate` 由 `isPanelProviderId` 改为「非空字符串」，`isProviderUnavailable` 原因闭集改两档。不改则自建通道在 client 端被静默滤掉，需求 2.1 的端到端可观察（候选含 `opencode-go-2`）不成立。这是数据形状面而非文案/展示，未越 5.x 边界；`tests/client/behaviors/store.spec.ts` 用 `zai` 保留 vs 更早丢弃的翻转提供了判别力。
- **S2（Suggestion）`CandidateBuildInput.credentials` 的接口面被放大**：design 316-341 规定输入是 `ReadonlyMap<ChannelId, {configured:boolean}>`，实现把整张 `CredentialStateSource`（含 `masked`/`ref`）直接传入——类型上因结构子类型成立，但 `buildCandidates` 的可用面从「一个布尔」被放大到「掩码与引用名」。不构成明文泄漏（`masked` 本就是允许下发的既有字段），建议后续在 handler 处显式投影为 `{configured}`，让接口与设计逐字一致。
- **S3（Suggestion）`providers[]` 仍按方案名取凭据**：`buildProviderState(providerId, …, credentialStates.get(providerId))` 的键是 `PANEL_PROVIDERS`（方案名），与「凭据入口收 `ChannelId`」的新口径语义混杂。属遗留展示面的兼容处理（旧投影行为不变），建议随 6.x 债务清理时收口。
- **S4（Suggestion，需 5.3 显式接管）`design.md:169` 与事实不符**：设计称 `src/client/behaviors/instance-kind.ts`「不改；补注释说明判据已换」，但该文件 `kindProviderOf`（49-53 行）在本任务的类型放宽后必然报错（清单第 1 条）。5.3 落地时须把该回落语义从「方案键回落」改为「方案取 `kind`、展示取通道」，否则这条会一直悬到 6.x 收尾才暴露。建议控制器在派发 5.3 时把本条写进派发文本。
- **FYI `CreateInstancePayload.sourceProviderId` 仍为 `PanelProviderId`**（`protocol.ts:376`）：属请求体而非对外投影，任务原文只要求放宽投影；创建链路（含选 `opencode-go-2` 建实例）在 tasks.md 5.2 的可观察项内，归属成立，本任务不动正确。
- **FYI `StateView.activeChannels` 同批下发**：任务 4.1 原文未点名，但属 design 407-415 的 `/state` 响应增量，且由同一次 `getActive()` 快照派生（不新增发现源），S2/U7 用例钉住「原样下发」。判为同一契约面的合理连带，非越界。
