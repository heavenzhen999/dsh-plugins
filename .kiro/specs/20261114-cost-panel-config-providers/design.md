# 设计文档

## Overview

把 `dsh-cost-panel` 的配置单位从「provider」改为「Config Provider 实例」：一个实例 = 一个关联的 DSH provider + 一个额度类型 + 一组阈值。设置卡从「五张固定 provider 卡」变成「实例列表 + 新增弹窗」，Sidebar 常驻从「单卡 + 全 provider 浮层」变成「单行额度条 + 实例详情弹层」。额度取数仍走既有 adapter 与 registry，本设计不改取数口径。

凭据不是实例的字段：面板不产生、不展示、不校验凭据值，一律按实例关联的 provider 从 DSH 模型配置里解析。由此同一 provider 的多张实例共用一份凭据；本期不约定跨实例的读数数值关系（凭据同源时读数自然同源，多账号支持后可以不同），实例之间只在名称与阈值上有差异。

### Goals

- **G1**：引入 Config Provider 实例实体（不含凭据字段）；旧「按 provider 单份」配置在加载时迁移为实例数组，不丢数据。
- **G2**：设置卡支持新增、编辑、删除实例；源 provider 消失时呈现「已损坏」，只留删除。
- **G3**：Sidebar 常驻单行额度条，点击出实例详情弹层；额度条与详情共用同一份额度结论。
- **G4**：设计台 `design/cost-panel-sidebar/` 的原型随本次形态收敛（去掉凭据屏），实现期只按设计台落码。

### Non-Goals

- 不实现优先级路由列表、闲时/忙时声明、两档限制模式与 `opencode_go_quota` 替换（归 `20261114-cost-panel-quota-router`）。
- 不改 `src/behaviors/balance/*` 的取数与 `toFailure()` 错误分级。
- 不做历史曲线、低额告警、自动切换模型。
- 不决定界面配色与设计 token 的取值口径——那是 `docs/standards/2-client-Figma设计稿.md` 的实现取色条款与随本分支的直接实现项，本设计只指出实现取自宿主语义变量。

## Boundary Commitments

### This Spec Owns

- `src/shared/config.ts` 的实例值面与 `src/behaviors/config.ts` 的实例 schema、默认值与迁移。
- `src/behaviors/credentials.ts` 的 **provider 级**凭据解析（按路由发现表取 DSH 已配置的凭据引用）。
- `src/behaviors/harness-providers.ts` 的 provider 候选面判定（DSH 已配置通道 ∩ 面板成员 ∩ provider 级凭据可解析）与它随配置变化的刷新口径。
- `src/shared/protocol.ts` 的实例管理路径与载荷形状；`src/routes/` 的实例增删改端点。
- `src/client/components/settings/*`、`src/client/components/panels/*`、`src/client/i18n/index.ts` 的形态改造，含凭据面（入口、弹层、状态标记）的整体退场。
- 设计台 `design/cost-panel-sidebar/` 的原型收敛；Figma 侧不再增补。
- `docs/limits/cost-panel.md`、包 `README.md`、版本 lockstep 五处。

### Out of Boundary

- 工具面：`opencode_go_quota` 与 `session_usage` 的注册、schema 与输出投影不动。
- adapter 与 registry：新增或修改 provider 取数不属于本 spec。
- `20261113-cost-panel-usage-channels` 已落地的 Command Code 与 Open Design 通道不改取数实现，只补它们在凭据发现表中的位置。
- DSH 的 provider 与凭据托管：增删、改名、密钥写入都在 DSH 侧，本 spec 只读不写。
- 界面配色与 token 取值：归设计标准与直接实现项，不在本 spec 的契约内。

### Allowed Dependencies

- 既有 `AdapterContext` / `BalanceView` / `getJson` 与 `registry.ts`。
- `src/behaviors/balance-scheduler.ts` 与 `balance-cache.ts` 的刷新链。
- 宿主 `settings` 服务的只读面（`describe()` / `get(ns)`）：提供 `agent-default-model`、`subagent-model-selection-settings`、`llm-pi-ai`、`llm-deepseek` 四个命名空间的生效值。0.1.7 起 provider 配置落在 profile 的 `cordis.patch.yml`，`$DSH_HOME/settings.yaml` 通常不存在，仅作回落。
- `src/behaviors/harness-providers.ts` 既有的 `HarnessActiveProviders` / `HARNESS_TO_PANEL` / `PANEL_DISCOVERY_ROUTES` / `parseHarnessSettings`；本 spec 扩充其发现目标，不另建发现模块。
- `@heavenzhen999/dsh-plugin-shared` 的槽名、`SHELL_KEY` 与设置卡席位常量。

### Revalidation Triggers

- 实例 schema 去掉 `credentialRef` → `20261114-cost-panel-quota-router` 的「实例契约不动」表述需重核；迁移用例与 API 载荷同步重核。
- `PANEL_DISCOVERY_ROUTES` 的发现目标变化 → 重核候选面与「凭据不可解析」说明行的条目集合。
- DSH provider 发现来源变化（`harness-providers.ts`）→ 重核损坏态判定。
- DSH 改 provider 条目 id（`agent-default-model` / `llm-pi-ai` / `subagent-model-selection-settings` / `llm-deepseek`）或改 provider 键命名 → 重核候选面；此时发现会退回文件路径，通常为空。
- 设计标准换掉了「实现取宿主语义变量」的口径 → 重核各屏实现样式。

## Architecture

### Existing Architecture Analysis

- **host behaviors**：`config.ts`（zod schema）、`credentials.ts`（凭据分族来源链：四家两级短路、Open Design 只认 AMR 控制密钥）、`harness-providers.ts`（provider 发现与 settings 读取）、`balance/*`（adapter + registry）、`balance-scheduler.ts` / `balance-cache.ts`（定时与缓存）。
- **host routes**：`src/routes/` 暴露 REST；路径常量与响应形状落 `src/shared/protocol.ts`。
- **client**：`behaviors/api.ts`（REST 桥，5s 超时、错误信封解码）、`behaviors/store.ts`（`CostPanelState` + `useCostPanelState`）、`settings/*`（设置卡）、`panels/*`（Sidebar 条与详情弹层）。
- **两层配置**：值面在 `src/shared/config.ts`，schema 与默认值在 `src/behaviors/config.ts`（`R-1-HS-CFG-1` / `-5`）。
- **provider 发现**：`harness-providers.ts` 以宿主 `settings` 服务为主来源、`$DSH_HOME/settings.yaml` 为回落；发现结果分三层供给 client——`known`（`activePanels` = 面板成员 ∩ DSH 已配置通道，供 host 求交派生 `instances[].broken`）、`selectable`（`/state` 的 `providerCandidates` = known ∩ **provider 级**凭据可解析，供新增弹窗候选）、不可选条目（`/state` 的 `providerUnavailable` = DSH 全量已配置通道 \ selectable，逐条带 `unsupported` / `no-credentials` 两档原因）。三条消费链路共用同一份发现快照，client 不自行推算。
- **既有债**：凭据解析存在两套口径——`/state` 的实例标记走窄口径（只认实例自己的 `credentialRef`），取数走宽口径（含路由发现）。写入面关闭后新建实例没有 `credentialRef`，标记恒为「未配置」，与取数结论相反。本设计把两套口径收敛成一条 provider 级链。

### Architecture Pattern & Boundary Map

沿用「host 产出 → REST → client store → 组件渲染」四段。实例管理走同一条 REST 面，不引入新的状态库或事件总线。

```mermaid
graph TB
    HostSettings[host settings service] --> Discover[provider 发现]
    Discover --> Known[known 面板成员]
    Discover --> RefTable[路由凭据引用表]
    RefTable --> CredResolve[provider 级凭据解析]
    Known --> CredResolve
    CredResolve --> Selectable[selectable 候选表]
    Known --> Broken[实例 broken 派生]
    CredResolve --> Scheduler[取数队列]
    Selectable --> StateResp[state 响应]
    Broken --> StateResp
    StateResp --> Store[client store]
    Store --> Faces[设置卡 / 额度条 / 详情]
```

| 层 | 本 spec 的增量 |
| --- | --- |
| `shared` | 实例值面类型（无凭据字段）；实例管理 REST 路径与载荷形状 |
| `behaviors` | 实例 schema、迁移、provider 级凭据解析与发现目标表 |
| `routes` | 实例增删改端点；候选面与不可选说明行 |
| `client` | 实例列表、新增弹窗、单行额度条、实例详情弹层（凭据面整层退场） |

### Technology Stack

TypeScript + React（既有 client 栈）+ zod（schema）；测试 vitest + jsdom（既有）。不新增依赖（`R-1-CM-RT-9`）。

## File Structure Plan

### Directory Structure

沿用既有五面 `shared/` `behaviors/` `routes/` `tools/` `client/`，本 spec 不新增目录。

### New Files

| 路径 | 职责 |
| --- | --- |
| `src/client/components/settings/config-provider-card.tsx` | 单张实例卡，含损坏态呈现；不含任何凭据面 |
| `src/client/components/settings/add-provider-dialog.tsx` | 新增弹窗：provider → 额度类型两级选择 + 不可选条目只读说明行 |
| `src/client/components/panels/instance-strip-card.tsx` | Sidebar 单行额度条（多实例轮播） |
| `src/client/components/panels/instance-dialog.tsx` | 实例详情弹窗 |
| `tests/client/components/settings/config-provider-card.spec.tsx` | 实例卡与损坏态钉值；凭据面无渲染的结构断言 |
| `tests/client/components/settings/add-provider-dialog.spec.tsx` | 两级选择、空候选禁用、说明行两档原因 |
| `tests/client/components/panels/instance-strip-card.spec.tsx` | 高度恒定、四档着色、轮播指示、空态 |
| `tests/client/components/panels/instance-dialog.spec.tsx` | 详情投影与损坏行 |
| `tests/behaviors/config-providers-migration.spec.ts` | 旧配置迁移（含旧 `credentialRef` 的丢弃） |
| `tests/behaviors/provider-credential-source.spec.ts` | provider 级凭据解析与五家发现目标 |

### Deleted Files

| 路径 | 原因 |
| --- | --- |
| `src/client/components/settings/credential-dialog.tsx`、`credential-dialog.module.css` | 凭据面退场（2.6），无入口可挂 |
| `tests/client/components/settings/credential-dialog.spec.tsx` | 随上一条删除 |
| `tests/behaviors/credentials-instance-own.spec.ts`、`tests/behaviors/credentials-instance.spec.ts` | 实例级窄/宽两套口径合一，用例并入 `provider-credential-source.spec.ts` |
| `tests/behaviors/state-instance-credentials.spec.ts` | 断言对象（实例级凭据标记）随 2.6 消失，由 19.1 删除 |
| `design/cost-panel-sidebar/credential.html` | 设计台凭据屏随 2.6 退场 |

### Modified Files

| 路径 | 改动 |
| --- | --- |
| `src/shared/config.ts` | 实例值面去掉 `credentialRef`；旧 `providers` 行的 `apiKey` / `baseUrl` 只保留作迁移判据 |
| `src/behaviors/config.ts` | 实例 schema 去 `credentialRef`；旧 `apiKey` 字段的 `role('secret')` 保留（迁移读面） |
| `src/behaviors/credentials.ts` | 删实例级入口，只留 provider 级解析；步骤 0（面板自有 `apiKey`）退场 |
| `src/behaviors/harness-providers.ts` | `PANEL_DISCOVERY_ROUTES` 补齐五家（含 `command-code` / `open-design`） |
| `src/routes/state.ts` | 候选表的第三判据改为 provider 级凭据可解析；实例投影不再下发凭据字段 |
| `src/routes/shared/route-face.ts` | 依赖面：凭据判定改为 provider 级 |
| `src/shared/protocol.ts` | `InstanceStateView` 去掉 `credentialRef` / `credentialConfigured`；PATCH 载荷去 `credentialRef` |
| `src/routes/shared/instance-ops.ts` | 创建/更新载荷去凭据字段 |
| `src/behaviors/balance-scheduler.ts` | 取数入口按 provider 级凭据解析 |
| `src/shared/types.ts` | 通道类别真源与实例类型 |
| `src/client/behaviors/api.ts`、`store.ts` | 投影搬运去掉凭据字段 |
| `src/client/components/settings/cost-panel-settings-card.tsx` | 挂实例列表与新增按钮；凭据弹层状态移除 |
| `src/client/components/settings/provider-panel.tsx` | 行项内核复用，不再按 provider 枚举出固定卡 |
| `src/client/components/panels/sidebar-strip-panel.tsx` | 渲染单行额度条，承接折叠/可见性/可访问名 |
| `src/client/i18n/index.ts` | 删 `instanceCredentialMissing` / `instanceCredentials`，其余文案沿用 |
| `design/cost-panel-sidebar/settings.html` | 去掉凭据入口与「未配置凭据」小标 |
| `docs/limits/cost-panel.md`、`packages/dsh-cost-panel/README.md` | 「凭据只读」「候选面边界」两条改写为凭据面退场后的口径 |
| `package.json`、`src/version.ts`、`tests/version.spec.ts` | 版本 lockstep 五处 |

## System Flows

### 新增实例

1. 用户在设置卡点「新增」，`add-provider-dialog` 打开。
2. 对话框从 store 取候选表（host `/state` 的 `providerCandidates`）；候选 = 面板成员 ∩ DSH 已配置 ∩ **provider 级**凭据可解析，账号类条目与面板外的 provider 不进候选。
3. 弹窗按 `/state` 的 `providerUnavailable` 列一条只读说明行（逐条 provider + 原因：`unsupported` = 本面板不支持读数、`no-credentials` = 该 provider 在 DSH 侧凭据不可解析），不静默省略；该键缺席时说明行不出现。
4. 用户选 provider；额度类型候选恒为 `CONFIG_PROVIDER_KINDS`，不按所选 provider 收窄、不预填。选定两项后流程即结束——不再有任何凭据步骤。
5. 确认后 `api.createInstance()` → host `POST` → zod 校验 → 落 config → 返回新 state。
6. store 更新，设置卡与单行额度条同步反映新实例。

### 凭据解析

1. 入口只有一条，按 provider 分岔两族来源：四家订阅通道走 DSH 侧（provider 级显式 `apiKey` → 路由发现 `apiKeyEnv`）；`open-design` 只走本地 AMR 的 `profiles.prod.controlKey`，不参与 DSH 侧两级——DSH 里该家的 key 是模型网关密钥（`amr-link`），对计费接口（`amr-api`）恒 401，两种钥匙不通用。
2. 路由发现表 `PANEL_DISCOVERY_ROUTES` 四家齐全：`deepseek`（`llm-pi-ai.deepseek-official` + `llm-deepseek` 根）、`opencode-go` / `openrouter` / `command-code`（`llm-pi-ai.providers.<同名键>`）；`open-design` 刻意留空数组。
3. 解析结果只进两处：候选面的第三判据、取数时的请求鉴权。实例投影、卡片与弹层都拿不到凭据状态。
4. 同一 provider 的多张实例各自按该 provider 当前的凭据取数；本期不约定跨实例的读数数值关系（凭据同源时读数自然相同，多账号支持后可以不同）。

### 损坏态判定

1. host 每次组装 `StateView` 时，用**与候选面同一次**发现快照的 known 集合与 `sourceProviderId` 求交（不第二次发现，不做第二套判据）；`POST /refresh` 的回包同样经 `buildInstanceViews` 下发派生后的 `instances[]`（`routes/refresh.ts`），让损坏标记与新读数同帧落地，store 用回包覆盖实例数组时不会把 `broken` 冲掉。
2. 凭据不可解析不参与本判定：在用实例的 key 失效只表现为取数失败与无数据态（5.7），不得判为已损坏（4.6）。
3. 不在交集内 → 该实例派生 `broken: true`，不落库。
4. 损坏实例不进入取数队列，scheduler 跳过；余额位留空，不伪造数值。
5. 恢复只能从 DSH 侧发生：provider 重新出现后实例自动解除损坏；成本面板只提供删除。

### 刷新一致性

沿用 `balance-scheduler` 按实例逐个取数，缓存键与退避计数仍以实例 id 为键；设置卡、常驻卡、详情弹窗三处读同一份 store state，不各自缓存。同 provider 两实例会各发一次请求——这是不去重换来的简单性，见 Open Questions。

## Requirements Traceability

| 需求 | 落点 |
| --- | --- |
| 1.1–1.12 新增实例 | `add-provider-dialog.tsx`、`harness-providers.ts` 与 `routes/state.ts`（候选面两层 + `providerUnavailable`）、`api.createInstance`、`config.ts` schema；1.12 由「流程无凭据步骤」保证 |
| 2.1–2.7 多实例并存与独立阈值 | `config.ts` 实例数组、`config-provider-card.tsx`；2.6 由 `credential-dialog` 删除与卡片结构断言保证；2.7 由 provider 级凭据解析（`credentials.ts`）保证 |
| 3.1–3.3 删除 | `api.removeInstance`、`cost-panel-settings-card.tsx`、空态 |
| 4.1–4.6 损坏态 | host 用 `known` 派生 `instances[].broken` 下发（`routes/state.ts` 以 `harness-providers.ts` 的 `isInstanceDiscovered` 求交，与候选表、`providerUnavailable` 同一份快照，凭据面不参与）、client 的 `isInstanceBroken` 只读该值、`config-provider-card.tsx`、scheduler 跳过 |
| 5.1–5.7 常驻额度条 | `instance-strip-card.tsx`、`store.ts`、`i18n`；5.7 的无数据原因复用既有 `no-credentials` 读数档 |
| 6.1–6.4 详情弹窗 | `instance-dialog.tsx`；入口在 `sidebar-strip-panel.tsx` 点条打开 |
| 7.1–7.5 一致性 | `store.ts` 单一来源、`api.ts`、scheduler；7.5 的对比度沿用既有 token 镜像与对比度断言，取色来源的改动不属本 spec（见 Non-Goals），其用例调整随该项进行 |

## Components and Interfaces

### 配置数据（shared/config.ts + behaviors/config.ts）

- `ConfigProviderKind`：`'deepseek' | 'opencode-go' | 'openrouter' | 'command-code' | 'open-design'`（即 `PanelProviderId` 的别名）。
- `ConfigProviderInstance`：`{ id, label, sourceProviderId, kind, thresholds }`——**没有凭据字段**。
- schema：`Config.configProviders: z.array(instanceSchema)`，**不带默认值**（未持久化时该键在解析结果里不存在）；旧 `providers` 字段保留读取，迁移后以 `configProviders` 为准。
  - 为什么不留 `.default([])`：该键同时是旧配置迁移的闸门——「键不存在」= 从未迁移，「键存在（含 `[]`）」= 已迁移或用户已删空。若默认值把两者抹成 `[]`，用户删空实例后旧 `providers` 痕迹会把实例整批复活（需求 3.2 空态不可达）。
  - 由此产生一条写面约束，由 3.3 承接：删除最后一个实例必须把该键持久化为 `[]`，不得整键 `unset`（`unset` 会让键消失、闸门重开），且写入路径要能通过宿主 volatile 路径校验。
- 迁移：旧值里若带 `credentialRef` 键，按 zod 的未知键剥离语义丢弃，不落回新配置、不再经任何界面或 `/state` 下发；旧 `providers` 行的 `apiKey` / `baseUrl` 只用于判「这一行当年是否配置过」，不参与凭据解析。

### 凭据解析（behaviors/credentials.ts）

| 字段 | 细节 |
| --- | --- |
| Intent | 按 provider 从 DSH 模型配置解析出该家当前的凭据，供候选面判据与取数鉴权使用 |
| Requirements | 1.3, 1.12, 2.7, 5.7 |
| 依赖 | 入向：宿主 `credentials` 服务（P0，可缺省）、`settings` 服务（P0，可缺省）、本地 AMR 档案（P0，Open Design 的唯一来源）；出向：`routes/state.ts` 的候选表（P0）、`balance-scheduler` 的取数入口（P0） |

**责任与约束**

- 按 provider 分岔的两族来源，族内按序短路：四家订阅通道走 DSH 侧（该 provider 路由的显式 `apiKey` → 该路由的 `apiKeyEnv` 引用，经 `credentials` 服务解析成值）；`open-design` 只走本地 AMR 的 `profiles.prod.controlKey`，不参与 DSH 侧两级——DSH 里同名 provider 的 key 是模型网关密钥（`amr-link`），对计费接口（`amr-api`）恒 401，两种钥匙不通用。
- 面板自有的 `providers[p].apiKey` 退场：它曾是步骤 0，等于保留一个与 DSH 并行的凭据来源。
- 实例不参与任何一级；`credentialRef` 与「实例自己填的 key」概念整体消失。
- 出口只有一个明文 `value`，调用方不得回传、落盘或记录（`R-1-HS-CFG-6`）。
- 不变量：同一 tick 内同一 provider 的解析结果一致；不可解析时返回统一的「无凭据」结论，不抛错。

**契约**：Service [x] / State [x]

```typescript
interface ProviderCredentialSource {
  /** DSH settings 命名空间。 */
  namespace: string
  /** 命名空间内的路由键；空串表示命名空间根。 */
  route: string
}

type ProviderCredentialResolution =
  | { state: 'configured'; ref: string | null; source: 'explicit-key' | 'discovered' | 'amr-profile' }
  | { state: 'no-credentials' }

interface ProviderCredentialResolver {
  resolve(providerId: PanelProviderId): Promise<ProviderCredentialResolution>
}
```

- 前置条件：`credentials` / `settings` 服务可缺省（异步挂载，缺失按不可解析处理）。
- 后置条件：`resolve` 永不抛错；返回值不含凭据明文（明文只经内部参数传给取数请求）。
- 不变量：发现目标表**四家齐全、`open-design` 刻意不入表**；`command-code` 不再因为「key 只来自显式配置或环境变量」而留空。

**实现说明**

- 集成：`routes/state.ts` 组装候选表时对 known 逐家调一次 `resolve`；`balance-scheduler` 取数前对实例的 `sourceProviderId` 调一次。
- 校验：四家发现目标齐全且 `open-design` 表内为空、`command-code` 在 DSH 侧有 `apiKeyEnv` 时进候选、凭据消失后不进候选但实例不损坏、`open-design` 在 DSH 侧有模型密钥时仍取 AMR 控制密钥、面板自有 `apiKey` 不再生效。
- 风险：发现目标写错命名空间会导致该家永久不可选——用「四家发现目标 + `open-design` 为空」用例钉住表内容。

### provider 发现与候选面（behaviors/harness-providers.ts + routes/state.ts）

| 字段 | 细节 |
| --- | --- |
| Intent | 判定「DSH 模型配置里当前有哪些通道」，并分三层供给：`known`（仍在的，损坏态基集）、`selectable`（known ∩ provider 级凭据可解析，新增弹窗候选）与不可选条目（全量通道 \ selectable，含 `unsupported` / `no-credentials` 两档原因） |
| Requirements | 1.3, 1.4, 1.5, 1.6, 4.6 |
| 依赖 | 入向：`settings` 服务（P0，可缺省）、`$DSH_HOME/settings.yaml`（P2，回落）、provider 级凭据解析结果（P0）；出向：`/state` 组装点、`balance-scheduler` 的取数闸门（P1） |

**责任与约束**

- 两个集合，用途不同，不得互替：
  - **known**（`HarnessActiveProviders.activePanels`）= 面板成员 ∩ DSH 模型配置里当前存在的通道，供 `broken` 派生。
  - **selectable**（`/state` 的 `providerCandidates`）= known ∩ 该 provider 的凭据可解析（四家按 DSH 侧一份，`open-design` 按本机 AMR 控制密钥），供新增弹窗。
- 为什么必须分开：`llm-deepseek` 的 `models` 是 `default(DEFAULT_MODELS)`（DSH `packages/llm/llm-deepseek/src/config.ts:98`），「插件装载」不等于「用户配好了这家」。把装载当已配置，用户会选到一张永远取不到数的卡；把凭据失效算作 provider 消失，在用实例会被误判为「已损坏」（4.6 明文禁止）。
- 来源优先级：宿主 `settings` 服务 → `settings.yaml` 文件；服务里一条路由都读不到才回落文件，两路都空 = 空发现（不抛错）。
- 探测面：`agent-default-model.provider`、`subagent-model-selection-settings.allowedModels[].provider`、`llm-pi-ai.providers` 的对象键、`llm-deepseek` 段存在 `apiKeyEnv` 或显式 `apiKey`。**不以 `models` 非空作判据**。
- 归一：`HARNESS_TO_PANEL` 是「路由名/键名 → 面板成员」的别名表，五家齐全（`deepseek-official → deepseek`，其余与 provider 键同名恒等）；表里没有的键不进 known。
- 刷新策略：**每请求现取**。`/state` 组装时调一次 `refreshActive()`，不做跨请求缓存。代价是每次组装都要遍历 profile 条目跑 `describe()`；换来候选与配置零时延同步，且 1.6 的「下一次刷新」有了唯一可测口径 = 下一次 `/state`。
- 不变量：账号类条目（`llm-deepseek-account`）不产生 known；面板未列出取数 adapter 的 provider 不进 known；known 按 `PANEL_PROVIDERS` 固定顺序去重；selectable ⊆ known 且保序。

**契约**：Service [x] / State [x]

```typescript
interface HarnessActiveProviders {
  activeRoutes: string[]
  activePanels: PanelProviderId[]
}
interface ProviderCandidateView {
  providerId: PanelProviderId
  label: string
}
interface ProviderUnavailableView {
  /** 面板成员取 {@link PanelProviderId} 的取值；面板外通道取 DSH 侧通道名原值。 */
  providerId: string
  label: string
  reason: 'unsupported' | 'no-credentials'
}
interface HarnessProviderProbe {
  refreshActive(): HarnessActiveProviders
  getActive(): HarnessActiveProviders
}
```

- 前置条件：`settings` 服务可缺省（首 tick 未挂载时按调用现取）。
- 装配口径：装配层把 `refreshActive()` 注入为使用方的 `getActive`，即每次取用都重新发现一次——这就是「每请求现取」的落地形态，`getActive()` 不是纯读缓存。
- 后置条件：返回副本；调用方改动不污染内部快照。
- 不变量：selectable 与 `broken` 派生共用同一次 `refreshActive()` 结果；selectable 的过滤只读 provider 级凭据解析结果，不重复解析、不看实例。
- `/state` 另下发 `providerUnavailable?: ProviderUnavailableView[]`：由同一次发现派生，内容 = **DSH 模型配置里当前存在的通道**中不进 selectable 的条目 + 原因（`unsupported` = 面板无取数通道，`no-credentials` = 凭据不可解析）。数据源是发现结果的全量路由而非 known：`known ⊆ PANEL_PROVIDERS` 且五家都有取数 adapter，若以 known 为源则 `unsupported` 恒不可达；账号类条目不是 provider 通道，既不进 selectable 也不进本字段。client 不得自行推算差集。该键与 `instances` / `providerCandidates` 同为可选键——旧 host 缺席时按空数组处理，说明行不出现。

**实现说明**

- 集成：`providerCandidates` = known ∩ provider 级凭据可解析（口径见「凭据解析」段的两族来源）；`providerUnavailable` = DSH 已配置通道 \ selectable 及其原因；`instances[].broken` = known 求交；三者共用同一次发现。
- 校验：known 五家齐列、账号条目排除、DeepSeek 不靠 `models` 默认值入选、凭据缺失的家不进 selectable 但仍在 known、`command-code` 有 `apiKeyEnv` 时进 selectable、配置与凭据变化后下一次 `/state` 同时跟随、两路皆空不抛错、每请求只触发一次发现。
- 风险：宿主改四个条目 id 时发现退回文件路径（通常为空），此时 known 与 selectable 同时为空，表现为候选为空且全部实例判损坏；已登记 `docs/limits/cost-panel.md`。

### 设置卡（client/settings）

- `cost-panel-settings-card.tsx`：渲染「实例列表 + 新增按钮行」，并承载新增弹窗开关；不再持有凭据弹层状态。
- `config-provider-card.tsx`：props `{ instance, thresholds, t, disabled, statusOf, onThreshold, onRename, onDelete }`；损坏态不是独立 prop——`isInstanceBroken` 只读 `instance.broken`；**没有**凭据回调、凭据入口或凭据状态标记。
- `add-provider-dialog.tsx`：props `{ providers, kinds, unavailable?, t, onConfirm?, onCancel }`（`unavailable` 即 `/state` 的 `providerUnavailable` 原样，是说明行的唯一数据源，缺席按空数组处理）；无候选时禁用确认。

### 显示面（client/panels）

- `instance-strip-card.tsx`：读 store 的 `instances`，一条固定高度只显示一个实例，多实例轮播并标位置，无实例给空态。
- `instance-dialog.tsx`：逐实例投影完整配置；损坏段只出说明，不给写操作。
- `sidebar-strip-panel.tsx`：槽位挂载面，渲染 `instance-strip-card`；承接 `document.hidden` 暂停、折叠态（`wide=false`）与点列可访问名。
- 详情弹层的唯一入口是 `sidebar-strip-panel.tsx` 点条打开 `instance-dialog`。

### 接口契约（shared/protocol.ts + routes）

- `PATH_INSTANCES = '/api/dsh-cost-panel/instances'`。
- `POST /instances` 创建（`sourceProviderId` 与 `kind` 在此时定下）；`PATCH /instances/:id` 只改名称与阈值——`sourceProviderId` 与 `kind` 创建后不可变，服务端对这两个字段的写入直接拒绝；`DELETE /instances/:id` 删除。
- `InstanceStateView` 去掉 `credentialRef` 与 `credentialConfigured`，其余字段（`broken` / `quota` 等）沿用既有投影。
- 出错复用既有 `{ error: { code, detail? } }` 信封，错误码沿用 `api.ts` 的解码约定。

## Data Models

### Domain Model

`ConfigProviderInstance` 是聚合根：关联 provider、额度类型、阈值。凭据不是它的属性——凭据归属 DSH 的 provider 配置，实例只借道解析。`broken` 是派生状态，不落库，由 provider 发现结果与 `sourceProviderId` 求交得出。

### Logical Data Model

| 实体 | 字段 | 约束 |
| --- | --- | --- |
| ConfigProviderInstance | `id` | 稳定，删除后不复用 |
| | `label` | 空时由 provider 展示名生成，同 provider 下重名追加序号（`基名 2` 起，取最小空位） |
| | `sourceProviderId` | 必须存在于 known 集合（面板成员 ∩ DSH 已配置通道），否则实例派生为 broken；凭据失效不算消失，判定与候选面共用同一次发现 |
| | `kind` | 枚举，决定 adapter 与展示文案 |
| | `thresholds` | 沿用既有三窗口阈值结构 |

迁移：旧实例值里的 `credentialRef` 键在读入时剥离，不回写、不下发。

## 界面原型

原型唯一来源是设计台 `design/cost-panel-sidebar/`（本次收敛为 6 屏 HTML + `tokens.css`）。实现按这些屏落码；Figma 稿自上一轮起停止维护。

### 原型文件清单

| 文件 | 画布名 | 承载需求 |
| --- | --- | --- |
| `settings.html` | dsh-cost-panel - 实例设置 | 1.1–1.5、2.1–2.7、3.1–3.3、4.1–4.5 |
| `add-instance.html` | dsh-cost-panel - 新增实例 | 1.1–1.5、1.12 |
| `sidebar.html` | dsh-cost-panel - 侧栏额度条 | 5.1–5.7 |
| `states.html` | dsh-cost-panel - 额度条状态 | 5.2、5.4、5.7 |
| `detail.html` | dsh-cost-panel - 实例详情 | 6.1–6.4 |
| `route.html` | dsh-cost-panel - 额度路由 | 见 `20261114-cost-panel-quota-router` |
| `add-route.html` | dsh-cost-panel - 新增路由条目 | 见 `20261114-cost-panel-quota-router` |

`credential.html` 随凭据面退场删除。

### 设计 token 与取色

`design/cost-panel-sidebar/tokens.css` 是落稿参考，记录设计台用到的语义键与取值。**实现期取色不按本表钉值**：一律按 `docs/standards/2-client-Figma设计稿.md` 的实现取色条款绑宿主语义变量，主题切换由宿主负责。

字体 `"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei",system-ui,sans-serif`；数字与 hex 用 `"SF Mono",ui-monospace,Menlo,monospace` 并开 `tabular-nums`。字号统一 12px（标题 13 / 15），圆角 10（小件 6）。

### 关键尺寸（实测）

| 项 | 值 | 依据 |
| --- | --- | --- |
| Sidebar 宽度下限 | 264 | `ui-layout/columns.ts` 的 `SIDEBAR_MIN` |
| Sidebar 默认 / 上限 | 280 / 420 | 同上 |
| 额度条 | 250 × 48 | 264 减左右内边距；48 与侧栏既有卡片行同高 |
| 详情弹层 | 360 宽 | 比侧栏宽一档，仍是一列 |
| 设置面板 | 720 宽 | 沿用配置页卡宽 |

### 各屏要点

**实例设置**：每张实例卡两行——首行是状态点 + 实例名 + 额度类型标签 + 删除，次行是「当前值 + 阈值」（订阅窗口三列，绝对余额只出金额）。实例名由两段组成：provider 名不可编辑，其后是用户可编辑的自定义名（带铅笔标记，点击就地改名）；provider 本身在任何界面都不可编辑。改动即时保存，卡片底部不设操作栏，**右端不再有凭据入口**。

- 不再有「未配置凭据」小标：凭据状态不是实例的属性。该 provider 无可用凭据时，读数位与额度条按无数据态处理（5.7）。
- 损坏实例：红边 + `已损坏` 徽标，只留「删除」，不再发请求。恢复走 DSH 侧——把 provider 改好，实例自动解除损坏态；成本面板不提供就地修复。

**新增实例**：两步都必选——先选 provider（候选来自 DSH 已配置通道，只选不改），再选额度类型（一律手选，不预填、不推断；已知与自定义 provider 同一规则）。两项未齐时确认按钮为关态，缺哪项在说明行点名。选定两项后无后续步骤。

**侧栏额度条**：一条只放一个实例，多实例走轮播（左缘 2px 竖条 + 右下 3×3 点列），高度恒 48。

- 状态四档：可用实心点、低于阈值、已耗尽、无数据。
- 低于阈值时只有那一个窗口的数值变色，不整条染色。
- 取不到数写原因，不写 0、不给红色。

**实例详情**：360 宽一列到底，每家按自己的口径排（订阅窗口三百分比、绝对余额一金额），不做同构表格；footer 两钮各占一半。

### 与深色主题的关系

深色取值随宿主主题变量走，插件不自持第二套深色映射表。设计台只维护浅色落稿参考，实现以宿主变量为准。

### 文案键（i18n）

`src/client/i18n/index.ts` 的 `KEY` 与 `zh` / `en` 两侧保留既有实例文案（`instanceAdd`、`instanceAddTitle`、`instancePickProvider`、`instancePickKind`、`instanceNoProviders`、`instanceNoKinds`、`instanceCandidatesHint`、`instanceConfirm`、`instanceCancel`、`instanceBroken`、`instanceDelete`、`instanceEmpty`、`instanceToSettings`、`instanceDetailTitle`、`instanceBrokenNote`、`instanceDeleteFailed`、`instanceReloadFailed`、`instancePager`），**删除** `instanceCredentials`「凭据」与 `instanceCredentialMissing`「未配置凭据」。设计稿文案与字典逐字一致，不自编。

### 额度展示口径（client 显示层）

| 字段 | 细节 |
| --- | --- |
| Intent | 让实例卡显示的窗口集合、数值形态与着色与该 provider 实际产出的数据一致 |
| Requirements | 8.1, 8.2, 8.3, 8.4, 8.5 |
| 依赖 | 入向：`BalanceView` 的 `percentByWindow` / 月度金额字段（P0）、实例阈值（P0）；出向：`instance-dialog` / `config-provider-card` / `instance-strip-card` |

**责任与约束**

- **窗口能力真源**：`shared/types.ts` 的 `PROVIDER_WINDOWS: Readonly<Record<PanelProviderId, readonly WindowDimension[]>>`——`deepseek` / `openrouter` 为 `[]`（绝对余额口径）；`opencode-go` 三窗齐全；`command-code` 与 `open-design` 只有 `rolling` / `weekly`。阈值行与设置卡的阈值列按该表渲染，不按 `WINDOW_ORDER` 全量渲染。
- **读数行已天然裁剪**：读数取自 `percentByWindow` 实际存在的键，缺窗即不渲染——本条只补阈值行与设置卡的裁剪。
- **月度金额档**：Command Code 的上游 `credits.monthlyCredits` 只有剩余 credits、无上限字段，故不参与百分比与阈值；以 `BalanceView.monthlyRemaining?: number` 下发，经 `instanceQuotaOf` 带到实例视图，读数行在窗口之后追加「月 <n> credits」，不着色。
- **着色**：`toneOfWindow` 的口径不变（剩余 < 阈值 → `hot`；剩余 ≤ 0 → `out`），只把 `normal` 档的色从正文色改为成功色。成功色取 `docs/standards/2-client-Figma设计稿.md` §2.2 的 `success`（深 `#22C55E` / 浅 `#15803D`），同批改 `design/cost-panel-sidebar/tokens.css` 的 `--ok` 与样式表的 `--dcp-ok`，并同步 `tests/client/components/settings/tokens.spec.ts` 的钉值。
- **格式**：`formatPercent` 对读数与阈值一律截断取整（`Math.trunc`），不四舍五入；原「不取整以免抹平用量」的口径作废。

**契约**：State [x]

```typescript
export const PROVIDER_WINDOWS: Readonly<Record<PanelProviderId, readonly WindowDimension[]>>

interface InstanceQuotaView {
  /** 月度金额式剩余（仅 Command Code 等有该形态的通道产出）。 */
  monthlyRemaining?: number
}
```

**实现说明**

- 集成：`thresholdTextOf` 与设置卡阈值列改读 `PROVIDER_WINDOWS[providerId]`；`instanceQuotaOf` 透传 `monthlyRemaining`；`formatPercent` 改截断。
- 校验：Open Design 的阈值行不出现「月」、DeepSeek / OpenRouter 无阈值行、Command Code 的读数行出现月度金额且无月度阈值、正常档取成功色、读数为整数。
- 风险：`PROVIDER_WINDOWS` 与适配器实际产出的窗口若不一致，会重新出现「阈值行有月但读数没有」；口径以本表为唯一真源，新增通道须同时改本表。

## Error Handling

### Error Strategy

沿用既有降级口径：可选能力缺失不抛错，错误经 `toFailure()` / 错误信封归一。

### Error Categories and Responses

| 情形 | 响应 |
| --- | --- |
| 实例配置读写失败 | 保留原值，返回错误信封 code，UI 提示失败原因 |
| 旧配置迁移失败 | 不写盘，保留旧字段原样，实例列表降级为空并提示 |
| 源 provider 不存在 | 派生 broken，不抛错、不发请求 |
| 候选为空 | 弹窗说明「尚未在模型中配置任何 provider」并禁用确认；已存在的实例照常取数 |
| provider 的凭据不可解析 | 该 provider 不进候选（1.3），但仍在 known：在用实例不受影响，读数按无数据态并写原因（5.7） |
| `providerUnavailable` 缺席（旧 host） | client 视为空数组，说明行不渲染；候选选择流程不受影响 |
| DSH 配置增删改 | 下一次 `/state` 组装即反映；client 不缓存在本地 |
| 取数失败 | 沿用既有失败原因展示，不伪造数值 |

## Testing Strategy

- **单元**：迁移（旧单份 → 实例数组、空值、字段缺失、旧 `credentialRef` 被剥离）、实例卡损坏态分支、新增弹窗两级选择与类型未选禁用、额度条高度恒定与着色、详情投影。
- **凭据来源（1.12、2.7）**：五家发现目标齐全；`command-code` 在 DSH 侧有 `apiKeyEnv` 时进候选、无凭据时不进候选也不判损坏；面板自有 `providers[p].apiKey` 不再生效；同 provider 两实例额度结论逐字相同；AMR 兜底只对 `open-design` 触发。
- **候选判据（1.3–1.6）**：known 与 selectable 两层分离；`llm-deepseek` 只有默认 models、无 key 时 DeepSeek 不进候选；不可选说明行的条目与原因；配置与凭据变化后下一次 `/state` 跟随；每请求只触发一次发现；两路皆空不抛错。
- **凭据面退场（2.6）**：设置卡与实例卡的结构断言——无凭据按钮、无凭据弹层触发点、无「未配置凭据」标记；`/state` 的实例投影不含 `credentialRef` / `credentialConfigured`。
- **同源（4.6）**：同一 `HarnessActiveProviders` 快照同时驱动候选表、`providerUnavailable` 与 `broken` 派生，断言三处对同一 provider 结论一致。
- **集成**：`POST/PATCH/DELETE /instances` 的成功与错误信封；PATCH 载荷带 `credentialRef` 时按 zod 未知键剥离语义忽略（与迁移同一口径，不报错）。
- **UI**：jsdom 渲染断言，文案取 `KEY` 常量，不写字面量。
- **门禁**：`pnpm -C packages/dsh-cost-panel test` 全绿；`pnpm check:all` 全绿。

## Security Considerations

- 凭据值不进日志、错误响应、`/state` 与 Tool 输出（`R-1-HS-CFG-6`）；实例投影不再携带任何凭据字段，连引用名也没有。
- 实例管理端点只回实例元数据（`id` / `label` / `sourceProviderId` / `kind` / `thresholds`）。
- 凭据只能从 DSH 模型配置读：面板不再有凭据写入面，也不再有与 DSH 并行的凭据来源（面板自有 `providers[p].apiKey` 退场）。
- 损坏态不得因 provider 消失而回退到其他 provider 的凭据。

## Open Questions / Risks

- 同一 provider 的多张实例各自发一次取数请求：读数同源时数值相同、请求重复一次（本期 Open Design 单身份即此形态；多账号支持后数值可以不同）。选择不去重，是因为去重要把缓存键与凭据归属绑在一起，改动面大于收益；若日后成为负担，按 provider 聚合取数再投影是最小改法。
- 面板成员之外的自定义 provider（如 `deepseek-modlens`、`tokenrouter`）仍不进候选：本面板没有对应 adapter。它们仍按 1.5 在弹窗说明行里被点名（原因 = 本面板不支持读数），不静默消失。
- `describe()` 每请求跑一次是有意取舍：profile 条目多时 `/state` 变慢，换来 1.6 的零时延同步。若日后成为瓶颈，改短 TTL 必须同时改 1.6 的可测口径。
- 候选面依赖宿主 `settings` 服务的条目 id 稳定性：宿主改名这四个命名空间时，发现会退回 `settings.yaml`（通常为空），表现为候选为空而不报错。
- `20261114-cost-panel-quota-router` 的 design 里「`ConfigProviderInstance` 的契约不动」一句需按本次 schema 变化重核；它只读实例的 `id` / 阈值与额度状态，语义上不受影响，但表述要同步。
