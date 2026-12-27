---
VERDICT: APPROVED
TASK: 6.3
---

## 核查摘要

1. 独立复跑一次（`vitest run --maxWorkers=1` + `tsc --noEmit`，落盘 `/tmp/r63-test.log`、`/tmp/r63-tsc.log`）：76 文件 / 1892 例全绿，`TEST_RC=0`、`TYPECHECK_RC=0`；实现者「全绿」结论与新鲜度成立。
2. 用例数逐文件核对（基线 1888 → 1892）：`route.spec` 40→42、`index.spec` 24→25、`client/route-api` 14→15、其余 6 个文件计数不变；无删例，断言仍为精确值（`toStrictEqual` / `toHaveBeenCalledWith`）。
3. 判定规则零改动：`src/behaviors/route.ts`（`evaluateRoute`、两档限制模式）、`route-config.ts`、`route-store.ts`、`shared/route.ts` 均不在 diff 内；`refreshOne` 判据 `isProviderRowKey` 与旧 `PANEL_PROVIDERS.includes` 同表同义。
4. `HARNESS_TO_PANEL` 早在 2.1 已从 src 删除；DSH `buildModelCatalog` 按 `ctx.llm.listProviders()` 的 `provider.id` 分组，故 group.id 与 `ModelCandidate.provider` 同域，直接比对正确。
5. diff 面 17 文件 = 8 源 + 9 用例，与回执明细一致（任务卡转述的「12 源文件」与实际不符，属转述偏差）。
6. 无 `TBD`/`TODO`/`FIXME`、无 `any`、无凭据明文；「通道必属五家」前提在 src 仅以「不限预置五家」的说明性注释出现，无作为校验依据的残留。

## 发现明细

### 「全绿是否可信」— 可信（无断言放宽、无删例）

- 复跑结果与 `impl-6.3.log` 一致（76/1892，两处 RC=0），且 log 时间（15:49–15:50）晚于最后一次源码改动（15:49），无改动后重跑的空洞。
- 逐文件 diff 核对：
  - `route.spec`：旧思考等级用例把候选 provider 由 `deepseek` 改为 `deepseek-official`（外键对齐，`toStrictEqual` 仍逐字段精确）；新增 2 例——非预置通道实例 `/route` 200 且 `instances` 严格等值、判定结论 `entryId` 不变；catalog group id = `opencode-go-2` 时 `efforts` 照常附着。断言强度未降。
  - `index.spec`：唯一被移除的是 `?provider=<非法值> → 400 bad-provider`，由两例替代——`opencode-go-2` → 200 且 `refreshProvider` 收到该值、`refreshNow` 未调用；`?provider=` 空串 → 全量。原用例断言的是被本次任务显式推翻的契约，替代用例断言更具体，非「退化成不抛错」。
  - `route-integration` / `instances` / `refresh-instances`：仅 `activePanels` → `activeChannels` 夹具迁移（空集合语义不变），无断言改动。
  - `state-credential-follow`：夹具补 `baseUrl`（否则失败路径落 `no-endpoint` 而非 `no-credentials`）；文案断言由 `未配置凭据` 改 `凭据不可解析`——与 `src/client/i18n/index.ts:188` 及需求 3.4 一致，是修掉过期断言，不是迁就实现。
  - `client/route-api`：新增 1 例（非预置通道接受、空串丢弃，`toStrictEqual` 精确）；`client/store`：同一条用例内「未知 provider 丢弃」翻转为「非预置通道接受」并新增「空通道丢弃」，仍逐 id 断言；`route-panel.spec`：仅夹具 `kind` 派生化。
- 结论：44 条失败是夹具停留在 `activePanels`（全 500）与本次要修的分叉所致，消除方式为修实现 + 迁移夹具 + 新增契约用例；1892 = 1888 + 4 例净增，与 diff 完全吻合，未以删例或放宽换取绿色。

### 判定规则零改动核对

- `git status` 中不含 `src/behaviors/route.ts`、`route-config.ts`、`route-store.ts`、`src/shared/route.ts`；`resolveRouteTier` / `balanceViewOf` 仅入参类型 `PanelProviderId` → `ChannelId`，函数体未动。
- `balance-scheduler.refreshOne` 的判据从 `PANEL_PROVIDERS.includes(providerId)` 换成 `isProviderRowKey(providerId)`，后者就是同一张 `PANEL_PROVIDERS` 表的 `includes`（新增的只是类型守卫），抓取路径、并发、背压、退避均未改。
- `attachReasoningEfforts` 去掉别名映射属「候选集随 `ModelCandidate.provider` 放宽」一侧：`HARNESS_TO_PANEL` 已在 2.1 退役，6.3 基线里 `routes/route.ts` 仍 import 该不存在的符号（属基线 15 条类型错之一）；改后 `group.id` 与候选 provider 直接比对，已由 DSH `apps` 侧 `packages/api/session-controller/src/catalog.ts:24-27`（`ctx.llm.listProviders()` → `provider.id` 分组）证实同域，不是静默改判定口径。

### client 改动的边界裁决 — WITHIN BOUNDARY

- `client/behaviors/api.ts`、`route-api.ts`、`store.ts`：全部是「消费点校验 + 入参类型」——新增 `isChannelId`（与 host `routes/shared/instance-ops.ts:102` 的 `isChannelId` 逐字同形：非空字符串），候选 `provider` 与实例 `sourceProviderId` 改走通道域；`kind` / `providerId` 行键 / `balances[]` / `members[]` 仍按方案域五家（那是 schema 事实）。无展示逻辑改动。
- `client/settings/route-panel.tsx`：唯一触及展示面的是 `optionNameOf` 的回落表 `PROVIDER_LABELS` → `CHANNEL_LABELS`。裁决为不越界，理由三条：① 旧代码在 `sourceProviderId` 升为 `ChannelId` 后本身就是类型错（`Partial<Record<PanelProviderId,...>>` 用任意字符串索引），是修复基线类型错的强制点；② 规则本身未变（「实例名优先，空串回落已知显示名，缺失回落原名」），只是换成通道域那张表，与需求 5.1「已知显示名优先、否则通道原名」同向；③ 无新文案、无布局与交互改动，`src/client/i18n` 未被触碰。
- 一处非阻塞观察：该回落目前无测试钉住（`route-panel.spec` 只改了夹具），5.x 展示面无回归保护。

### 前提清净与残余

- `rg -n 'HARNESS_TO_PANEL|必属五家|预置五家' packages/*/src` 的 8 处命中全为「不限预置五家」的说明性注释（`instance-ops.ts:102`、`refresh.ts:24`、`route-api.ts:90`、`api.ts:190`、`balance-scheduler.ts:623`、`route-panel.tsx:141`、`config.ts:160`、`shared/config.ts:209`），无一处作为校验依据。
- 残余 `PANEL_PROVIDERS` 用法均为旧逐家行表/方案域：`state.ts` 的轮播成员与 `providers[]` 旧投影、`balance-cache.ts` 的缓存键、`shared/config.ts` 的旧行迁移、`balance/registry.ts` 的方案表。这些是 schema 事实（行表仍是五键），不构成通道域限制，不属本任务该动处。

### 其余

- `?provider=` 放宽后不会发未知名请求：未登记通道在 `refreshOne` 被 `isProviderRowKey` 拦下（原样返回快照），实例形态下 `refreshProvider` 本就 no-op；`bad-provider` 在包内已无任何引用。符合「工具认通道、实例不认」分叉须消除。
- Suggestion（非阻塞）：`route.spec` 的 harness 默认候选仍写作 `{ provider: 'deepseek' }`、`index.spec` 的夹具通道 `id: 'deepseek'`，把方案名当通道标识用；因通道域是任意非空字符串故不报错，但夹具保真度偏低，后续可改用 `deepseek-official` 一类真实 provider id。
- Suggestion（非阻塞）：`isChannelId` 现有三份本地副本（`instance-ops.ts`、`api.ts`、`route-api.ts`）。本任务「只动消费点」的边界下重复可接受，若收敛宜单独立项。
