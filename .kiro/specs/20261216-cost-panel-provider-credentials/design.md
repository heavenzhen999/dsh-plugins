# 技术设计：20261216-cost-panel-provider-credentials

## Overview

本设计把 `dsh-cost-panel` 的 provider 发现与凭据读取从「本包自读固定配置命名空间 + `settings.yaml` 文件回落 + 明文读取 `apiKey`」迁到宿主 rc.2 的服务面：`ctx.llm` 提供当前生效的 provider 路由与可配置 provider 目录（含 `settingsNs` / `settingsPath`），`ctx.settings.describe({ redactSecrets: true })` 提供脱敏的设置投影，`ctx.credentials.resolve` / `ctx.credentials.describe` 提供凭据解析与只读描述，`credentials/reference-updated` 提供凭据变化事件。

**Purpose**：让成本面板在宿主配置迁移后仍能准确识别用户的通道与凭据，不再依赖脆弱的私有文件格式，并消除面板侧明文密钥读取与本地掩码重复实现。

**Users**：在 DSH 中配置自有或官方模型通道的用户（观察候选、损坏态、读数与凭据只读状态的准确性），以及维护 `dsh-cost-panel` 的开发者（按宿主公共契约演进）。

**Impact**：`harness-providers.ts`、`credentials.ts`、`credential-state.ts` 与组合根 `index.ts` 的数据来源替换为宿主服务；对外 REST/UI 形状、候选与损坏语义、计费端点口径保持不变；删除 `settings.yaml` 解析、`SettingsReader.get` 兼容面、`redactSecrets: false` 明文读取与本地 `maskSecret`。

### Goals

- provider 存在性与非敏感配置（端点、凭据引用、模型配置）只来自 `ctx.llm` 目录与 `ctx.settings.describe({ redactSecrets: true })`，按目录声明的 `settingsNs` / `settingsPath` 定位。
- 凭据只经 `ctx.credentials.resolve` / `ctx.credentials.describe` 解析与描述；无任何面板侧明文读取、明文日志或本地掩码；Open Design 保留本地 AMR 唯一来源。
- 凭据引用更新事件能触发状态/取数刷新；宿主服务缺席或延迟可用时保持可观测降级且可恢复。
- 既有候选、说明行、损坏态、计费端点、REST 与 UI 形状不变；测试改服务桩驱动；限制文档与版本 lockstep 收口。

### Non-Goals

- 不新增凭据输入/编辑 UI，不提供凭据写入面；不改变实例、路由的持久化与写通路（归 `20261216-cost-panel-storage-domain`）。
- 不改候选、损坏、计费端点、读数分级与 `/state`、`/route`、工具的输出形状；不迁移或退役旧 `providers` 行。
- 不改 Open Design 本地 AMR 档案的格式与读取位置；不改宿主 `ctx.llm` / `ctx.settings` / `ctx.credentials` 实现。
- 不订阅或引入新的常规刷新调度器；不把面板变为通道/凭据管理页。

## Boundary Commitments

### This Spec Owns

- provider 发现快照（`HarnessDiscovery`：`activeRoutes` / `activeChannels` / `models`）的生成来源与内部凭据引用映射（`credentialRefOf`）。
- 通道级凭据解析链（`resolve` / `withSecret` / `probeReadiness`）与 `/state` 凭据只读投影（`configured` / `ref` / `source` / `writable` / `masked`）的取值来源。
- 凭据更新事件（`credentials/reference-updated`）到面板刷新的接线。
- 本包相关测试、限制文档、README 凭据链描述、能力降级登记数据行（仅本 spec 本包行与对应 `// degrade:` 用例行号）与版本 lockstep 的收口。

### Out of Boundary

- 实例与路由持久化迁移、旧 `providers` 行退役（归 `20261216-cost-panel-storage-domain`）。
- 宿主 `llm` / `settings` / `credentials` 服务的实现与类型定义；凭据写入（`set` / `unset`）。
- 候选规则、损坏判定、计费端点解析、读数失败分级与界面/协议形状的语义变更（沿用 `20261114` / `20261123` / `20261124` 既有规格）。
- 新增 provider 协议、模型端点或计费端点；AMR 档案读写规则变更。
- 由宿主服务事件驱动的通用缓存失效框架：本 spec 只处理 `credentials/reference-updated`，其余配置/目录变化沿用既有的每轮/每请求重读。
- 不修改共享包 `dsh-plugin-shared` 的任何文件或版本号（阶段 11 共享包 `0.17.0` 终态由 spec1/3/2 顺序维护）。

### Allowed Dependencies

- 宿主 rc.2 服务面：`ctx.llm.listProviders()` / `listConfigurableProviders()`、`ctx.settings.describe({ redactSecrets: true })`、`ctx.credentials.resolve(ref)` / `describe(ref)`、`ctx.on('credentials/reference-updated', handler)`。
- 宿主既有事件/覆盖语义：`credentials/reference-updated(ref)` 的 payload 为凭据引用名；`ctx.on` 随 fiber 卸载自动解绑。
- 既有宿主账号服务（`ctx.deepseekAccount`，账号类通道读数）与本地 AMR 档案读取（`amr-config.ts`）。
- 仓内既有约束：能力降级登记（`docs/standards/2-common-能力降级.md`，本 spec 仅维护登记数据行与 `// degrade:` 用例行号，不改条款正文）、版本 lockstep 五处（阶段 11 统一目标 `0.17.0`）、`pnpm check:all` 门禁。

### Revalidation Triggers

- 宿主 `LlmConfigurableProvider` 的 `settingsNs` / `settingsPath` 语义、`listProviders()` 归属或 `credentials.describe` 返回字段变化。
- `/state` 的 `ProviderCredentialState` 或 `activeChannels` 输出字段变化；`ProviderCredentialResolver` 接口签名变化。
- 新增 `ctx.get` 读取口或新增宿主服务依赖时，需同步本包能力降级登记数据行与 `// degrade:` 覆盖用例；共享登记表跨 spec 的行号由最后收口方校正并运行 `node scripts/check-repo.mjs degrade`。
- `20261216-cost-panel-storage-domain` 若复用本设计的配置/凭据读取面，其设计需引用本文件的 `credentialRefOf` 与凭据投影契约。

## Architecture

### Existing Architecture Analysis

- `harness-providers.ts`（568 行）同时承担：settings 命名空间探测、自写 YAML 扫描、直连兼容表、模型候选解析与发现快照生成。发现只读 `settings.get` / `settings.describe` 与 `$DSH_HOME/settings.yaml`，与 `ctx.llm` 无关。
- `credentials.ts`（276 行）依赖 `harness-providers` 的 `settingsRouteNodeOf` / `readDiscoveredCredentialRef` 与硬编码目标命名空间；先明文读 `apiKey`，再经 `apiKeyEnv` 调 `credentials.resolve`；自带 `maskSecret`。
- `credential-state.ts` 经 `resolver.withSecret` 取明文后本地生成 `masked`，再用 `credentials.describe` 补 `source` / `writable`；`describe` 类型缺 `masked`。
- `index.ts` 惰性 `ctx.get` 读取服务，已有 `bumpReadyRefresh` 一次性就绪刷新与 `onCredentialsReady` 接线；未接 `credentials/reference-updated`。
- 既有集成纪律：`/state` 一次组装只取一份发现快照；候选/说明行/损坏态同源；`inject` 仅放装配必需服务，可选服务走惰性读取与降级登记。

宿主 rc.2 关键事实（已按标签 `dsh-v0.2.2-rc.2` 源码核实，详见 `research.md`）：

- `ctx.llm.listProviders(): { id, name }[]`（同步）返回已注册适配器路由；`listConfigurableProviders(): LlmConfigurableProvider[]`（同步）返回含 `provider / displayName / settingsNs / settingsPath / declared? / defaultBaseURL? / baseURLEnv? / nativeAuth? / error?` 的目录条目（含所有已安装 catalog 路由与 profile 自定义路由）。
- `ctx.settings.describe(options?)` 返回 `SettingsDescriptor[]`（`ns / value / schema / revision / secrets`），**只有显式传 `{ redactSecrets: true }` 时才移除 `role('secret')` 字段**；`value` 是 volatile 字段的投影（`agent-default-model`、`subagent-model-selection-settings`、`llm-pi-ai.providers`、`llm-deepseek.apiKeyEnv/baseURL` 均在投影内）。`apiKeyEnv` 的 schema role 为 `credential-ref`，脱敏后仍保留。无 `get()`。
- `ctx.credentials.resolve(ref)` 返回 `Promise<{ value, source } | undefined>`；`describe(ref)` 返回 `Promise<{ configured, source?, writable, masked? }>`；环境变量来源不提供 `masked`。
- `credentials/reference-updated(ref)` 在 set / unset / 外部编辑时发出；事件类型声明在 `@deepseek-ai/dsh-credentials` 的类型面，本包不新增依赖，按本地事件签名镜像接入。
- `llm-deepseek-api-key` 目录条目：`provider: 'deepseek-official'`、`settingsNs` 为 profile 条目 id（默认 `llm-deepseek`）、`settingsPath: []`、配置根含 `apiKeyEnv`（默认 `DEEPSEEK_API_KEY`）与 `baseURL`。
- `llm-pi-ai` 目录条目：`settingsNs` 为 profile 条目 id（默认 `llm-pi-ai`）、`settingsPath: ['providers', provider]`、profile 含 `apiKeyEnv` / `baseURL`。
- `llm-deepseek-account` 目录条目：`provider: 'deepseek-account'`、`settingsPath: []`、无 `apiKeyEnv`；其读数为账号服务钱包，凭据非 API key。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  HostLlm[ctx.llm catalog] --> Probe[HarnessProviderProbe]
  HostSettings[ctx.settings describe] --> Probe
  Probe --> Discovery[HarnessDiscovery snapshot]
  Probe --> RefOf[credentialRefOf channel]
  RefOf --> Resolver[CredentialResolver]
  RefOf --> CredState[CredentialStateReader]
  HostCred[ctx.credentials resolve describe] --> Resolver
  HostCred --> CredState
  Amr[AMR profile file] --> Resolver
  Resolver --> KeyResolver[BalanceScheduler fetch path]
  Resolver --> CredState
  Discovery --> StateRoute[/state route]
  CredState --> StateRoute
  CredEvent[credentials reference-updated] --> Index[Composition root]
  Index --> Probe
  Index --> Resolver
  Index --> Scheduler[BalanceScheduler refresh]
```

**Architecture Integration**：
- 选定模式：**扩展现有 host 侧行为模块（方案 A）**，把「来源替换」封装在既有模块内部，保持对外接口形状与调用方不变。
- 领域/功能边界：`harness-providers.ts` 独占「通道是否存在 + 非敏感配置 + 凭据引用定位」；`credentials.ts` 独占「按引用/AMR 取得明文与解析结论」；`credential-state.ts` 独占「只读展示投影」；`index.ts` 只做服务惰性接线与事件转发。
- 保留的既有模式：`HarnessDiscovery` 快照形状与字段；`ProviderCredentialResolver` 方法集；`CredentialStateView` 字段集；`/state` 单快照派生；服务惰性读取与降级登记。
- 新组件的理由：不新建组件；仅在 `harness-providers.ts` 内增加宿主服务最小结构面类型（`LlmCatalogSeam` / `SettingsDescribeSeam` 等），因为本包不依赖宿主 llm/credentials 包，沿用 `packages/dsh-ui-plus` 的最小结构面镜像惯例。
- Steering 符合度：类型安全（无 `any`，显式接口）；能力降级（服务缺失返回空发现 / 未配置，不抛错）；安全红线（无明文进日志/响应，只读脱敏值）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node `^22.19.0 || >=24.0.0`、TypeScript `~5.7.2` | host 侧行为模块与测试 | 无新增依赖 |
| 宿主服务 | DSH `>=0.2.2-rc.2 <0.3.0`：`llm`、`settings`、`credentials` | 发现与凭据真源 | 按最小结构面本地声明；惰性 `ctx.get` |
| 事件 | `credentials/reference-updated` | 凭据变化触发刷新 | 经 `ctx.on` 订阅，fiber 卸载自动解绑 |
| 数据/存储 | 无新增（沿用本包配置与余额缓存） | 实例/路由/旧 `providers` 行不变 | 持久化迁移归后续 spec |

## File Structure Plan

### Directory Structure

```text
packages/dsh-cost-panel/
├── src/
│   ├── index.ts                      # 组合根：新增 llm 惰性 seam、事件订阅与刷新合并
│   ├── behaviors/
│   │   ├── harness-providers.ts      # 发现探针：llm 目录 + settings.describe 投影；删除 YAML 解析
│   │   ├── credentials.ts            # 凭据解析链：credentials.resolve + AMR；删除明文读取与 maskSecret
│   │   ├── credential-state.ts       # 只读投影：credentials.describe + AMR 解析结论
│   │   └── amr-config.ts             # 不变（Open Design 本地档案例外）
│   ├── routes/state.ts               # 形状不变；仅更新注释/必要时类型衔接
│   └── shared/protocol.ts            # 形状不变；仅更新 masked 来源注释
├── tests/
│   ├── stubs/host-services.ts        # 新增：llm 目录 / settings.describe / credentials 桩工厂
│   ├── behaviors/
│   │   ├── harness-providers.spec.ts # 重写为目录 + 脱敏设置桩
│   │   ├── credentials.spec.ts       # 重写为凭据服务桩（无本地掩码/无明文读取）
│   │   ├── credential-chain.spec.ts  # 重写为引用解析 + AMR + 无凭据
│   │   ├── credentials-by-channel.spec.ts # 重写：按通道引用解析、账号/AMR 例外
│   │   ├── provider-credential-source.spec.ts # 重写：只读投影来源与降级
│   │   ├── apply.spec.ts             # 更新装配桩；新增凭据更新事件刷新/服务缺席用例
│   │   ├── scheduler-recovery.spec.ts# 用目录桩模拟通道增删与恢复
│   │   └── discovery-convergence.spec.ts # 用目录 + 设置桩验证同源一致
│   └── version.spec.ts               # 版本字面量维持 lockstep
├── package.json                      # 版本 0.16.0 → 0.17.0
├── src/version.ts                    # 版本 0.16.0 → 0.17.0
└── README.md                         # 更新凭据/发现描述
docs/
├── limits/cost-panel.md              # 收口 settings.yaml/明文/掩码相关条目
└── standards/2-common-能力降级.md    # 新增 cost-panel-llm 登记行（登记表数据行，不改条款）
```

### Modified Files

- `packages/dsh-cost-panel/src/behaviors/harness-providers.ts` — 重写发现探针：接入 `ctx.llm` 目录与 `ctx.settings.describe({ redactSecrets: true })`，按 `settingsNs`/`settingsPath` 读取 `apiKeyEnv`、`baseURL` 与模型配置；删除 YAML 解析、文件读取、`SettingsReader.get`、硬编码 provider 命名空间与 `HARNESS_DIRECT_CHANNEL_PROBES` 探测；新增 `credentialRefOf` 与 `credentialRefs`。
- `packages/dsh-cost-panel/src/behaviors/credentials.ts` — 删除 `maskSecret`、`readExplicitKey`、`channelTargets`、`settingsRouteNodeOf` 依赖；改为经注入的 `credentialRefOf` 取引用并调 `ctx.credentials.resolve`；更新 `CredentialSeam` / `CredentialDescription` 类型；保留 AMR 例外与 `withSecret`。
- `packages/dsh-cost-panel/src/behaviors/credential-state.ts` — 删除 `withSecret` + `maskSecret` 路径；改为按 `credentialRefOf` 调 `credentials.describe(ref)` 取 `configured/source/masked/writable`；Open Design 经 resolver 取 `amr-profile` 解析结论（`masked: null`）；保持 `CredentialStateView` 字段集。
- `packages/dsh-cost-panel/src/index.ts` — 新增 `llmService()` 惰性读取；`createHarnessProviderProbe({ llm, settings })`；`createCredentialResolver({ credentials, credentialRefOf, amrProfile, onServiceAvailable })`；`credentialState` 改用惰性 `credentials` getter 与 `credentialRefOf`；订阅 `credentials/reference-updated`，匹配当前发现引用的引用名时合并触发一次 `scheduler.refreshNow()`。
- `packages/dsh-cost-panel/src/routes/state.ts` — 无形状变更；更新凭据注解（`masked` 来自宿主凭据服务）。
- `packages/dsh-cost-panel/src/shared/protocol.ts` — 无字段变更；更新 `masked` 来源注释。
- `docs/limits/cost-panel.md` — 更新第 29/30/50/61/62 行等本组条目：删除 settings.yaml 回落、显式 `apiKey` 优先、`describe` 无 `get` 兼容、本地 `maskSecret` 表述，改写为 rc.2 服务面事实；保留与迁移无关的条目。
- `docs/standards/2-common-能力降级.md` — **仅登记数据维护，不改条款正文**：新增本包 `cost-panel-llm` 登记行（`src/index.ts` 的 `ctx.get('llm')` → `harness-providers.spec.ts`，带 `// degrade: cost-panel-llm`），并按本 spec 改动更新 `cost-panel-credentials` / `cost-panel-settings` 等本包登记行的覆盖用例行号；不触碰其它 spec 的登记行，共享登记表按 spec1/2/5 顺序合并，最后收口方校正全部行号并运行 `node scripts/check-repo.mjs degrade`。
- `packages/dsh-cost-panel/README.md` — 「凭据一律自动发现（显式 `apiKey` → …）」改写为宿主凭据服务引用 + AMR 例外；必要时同步发现描述，版本号同步为阶段 11 目标 `0.17.0`。
- `packages/dsh-cost-panel/package.json`、`packages/dsh-cost-panel/src/version.ts`、`packages/dsh-cost-panel/tests/version.spec.ts` — 三处版本字面量同步升到 `0.17.0`（与 README、limits 共五处）；本 spec 不改共享包文件（共享包 `0.17.0` 由 spec1/3/2 顺序维护）。
- `packages/dsh-cost-panel/tests/stubs/host-services.ts`（新增）— 提供 `LlmCatalogSeam`、`SettingsDescribeSeam`（含脱敏投影助手与 `redactSecrets` 参数记录）、`CredentialSeam` 的测试桩工厂，统一替代原 settings.yaml / 明文 describe 夹具。
- 上述测试文件与 `tests/behaviors/apply.spec.ts` 等 — 改写夹具并补充新语义用例（详见 Testing Strategy）。

### Cross-Spec Shared Surface Coordination

- **能力降级登记表**（`docs/standards/2-common-能力降级.md`）：本 spec 只做**登记数据维护**——新增本包 `cost-panel-llm` 登记行、更新本包 `cost-panel-credentials` / `cost-panel-settings` 等行的覆盖用例位置与行号，并在测试用例上标对应 `// degrade:` 能力键；不改条款正文、不触碰其它 spec 的登记行。共享登记表按 spec1/2/5 顺序合并，最后收口方校正全部行号并运行 `node scripts/check-repo.mjs degrade`。
- **版本目标**：阶段 11 统一版本目标为 `0.17.0`。本 spec 只把 `dsh-cost-panel` 五处版本点位（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md`）同步到 `0.17.0`；不修改共享包 `dsh-plugin-shared`（共享包 `0.17.0` 终态由 spec1/3/2 顺序维护）。

## System Flows

### 发现与凭据读取流程

```mermaid
sequenceDiagram
  participant Sched as Scheduler or StateRoute
  participant Probe as HarnessProviderProbe
  participant Llm as ctx.llm
  participant Settings as ctx.settings
  participant Cred as ctx.credentials
  participant Resolver as CredentialResolver
  participant CredState as CredentialStateReader

  Sched->>Probe: refreshActive()
  Probe->>Llm: listProviders()
  Probe->>Llm: listConfigurableProviders()
  Probe->>Settings: describe(redactSecrets true)
  Probe-->>Probe: build activeChannels models credentialRefs
  alt /state refresh per channel
    Sched->>CredState: refresh(channelId)
    CredState->>Probe: credentialRefOf(channelId)
    alt open-design
      CredState->>Resolver: resolve(channelId)
      Resolver-->>CredState: amr-profile or no-credentials
    else host credential ref
      CredState->>Cred: describe(ref)
      Cred-->>CredState: configured source writable masked
    end
  end
  alt balance fetch
    Sched->>Resolver: withSecret(channelId, consume)
    Resolver->>Probe: credentialRefOf(channelId)
    Resolver->>Cred: resolve(ref)
    Cred-->>Resolver: value source
    Resolver-->>Sched: consume value
  end
```

### 凭据引用更新事件流程

```mermaid
sequenceDiagram
  participant Host as Host credentials service
  participant Index as Composition root
  participant Probe as HarnessProviderProbe
  participant Sched as BalanceScheduler

  Host->>Index: credentials/reference-updated(ref)
  Index->>Probe: credentialRefs()
  alt ref 被当前发现结果引用
    Index->>Index: queue coalesced refresh
    Index->>Sched: refreshNow()
    Sched->>Probe: refreshActive()
    Sched->>Host: resolve(ref) for instances
  else 无关引用
    Index-->>Index: ignore
  end
```

流程决策：
- 发现结果每轮刷新时重新从宿主读取（无静态缓存命中），`/state` 与调度器共用同一 `probe.refreshActive()`，保持「一次组装一次发现」。
- `/state` 的凭据投影每次请求重算（`credentialState.refresh`），因此凭据更新事件后读取自然得到新值；事件订阅额外让余额取数立即用新凭据刷新一次，避免等待下一个定时周期。
- 凭据更新事件按当前发现结果的引用集合过滤，无关凭据变化不触发余额网络请求；同刻多次事件合并为一次刷新。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 决策 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 宿主目录确定通道存在、不靠固定命名空间 | HarnessProviderProbe | `LlmCatalogSeam.listProviders()` | 发现流程 |
| 1.2 | 通道增删改名在下一次刷新跟随 | HarnessProviderProbe + 既有刷新链 | `refreshActive()` 每轮重读 | 发现流程 |
| 1.3 | 按 provider 自身 `settingsNs`/`settingsPath` 读非敏感配置 | HarnessProviderProbe | `readProfileAtPath(descriptors, entry)` | 发现流程 |
| 1.4 | 不读旧配置文件、无文件回落 | HarnessProviderProbe | 删除 YAML 解析与 `readFileSync` | 发现流程 |
| 1.5 | 只读脱敏设置中的非敏感字段 | HarnessProviderProbe | `settings.describe({ redactSecrets: true })` | 发现流程 |
| 2.1 | 凭据只经宿主凭据服务解析 | CredentialResolver | `credentialRefOf` + `credentials.resolve(ref)` | 发现与凭据读取流程 |
| 2.2 | 只读状态采用宿主 `configured/source/masked/writable` | CredentialStateReader | `credentials.describe(ref)` | 发现与凭据读取流程 |
| 2.3 | 描述缺失/未配置降级为未配置、不抛错 | CredentialStateReader | `UNCONFIGURED_CREDENTIAL_STATE` | 发现与凭据读取流程 |
| 2.4 | Open Design 保持 AMR 唯一凭据来源 | CredentialResolver + CredentialStateReader | `amrOnly` 分支 | 发现与凭据读取流程 |
| 2.5 | `apiKeyEnv` 作为非敏感引用照常读取 | HarnessProviderProbe | `readApiKeyEnv(profile)` | 发现流程 |
| 2.6 | 日志/响应/错误/界面不出现明文 | 全链路 | 删除 `withSecret` 展示路径与 `maskSecret`；仅 `withSecret` 回调内使用明文 | 安全决策 |
| 3.1 | `credentials/reference-updated` 触发状态/取数刷新 | `index.ts` 事件接线 | `ctx.on` + 合并 `refreshNow` | 事件流程 |
| 3.2 | 目录变化驱动候选/说明行/损坏态同源 | Probe + `/state` + 刷新链 | 单份 `getDiscovery()` 快照 | 发现流程 |
| 3.3 | 服务延迟可用后恢复 | 惰性 `ctx.get` + `probeReadiness` | `llmService()` / `settingsService()` / `credentialsSeam()` 每调用现取 | 发现流程 |
| 3.4 | 服务缺席可观测降级、不崩不泄密 | Probe / Resolver / CredentialStateReader + 降级登记 | 空发现 / 未配置 / `no-credentials` | Error Handling |
| 4.1 | 候选判据不变 | `routes/state.ts`（既有） | `buildCandidates` 输入同形 | — |
| 4.2 | 不可选说明行互斥互补不变 | `routes/state.ts`（既有） | `providerCandidates` / `providerUnavailable` | — |
| 4.3 | 损坏态与自动恢复不变 | `isInstanceDiscovered` + `/state`（既有） | 发现 `activeChannels` 同形 | — |
| 4.4 | 计费端点、地址与凭据同源不变 | `harness-providers.ts` 端点读取 + `billing-base.ts` | `baseURL` 读取与官方 origin 兼容保留 | 发现流程 |
| 4.5 | REST/UI 输出形状与旧行兼容不变 | `protocol.ts` / `types.ts` / `client/**` | 字段集不变；`masked` 仍为 `string \| null` | — |
| 4.6 | 凭证不可解析不判损坏 | `isInstanceDiscovered`（既有） | 仅查 `activeChannels` | — |
| 5.1 | 限制文档收口 | `docs/limits/cost-panel.md` | 改写本组条目；能力降级登记仅增改本包数据行 | — |
| 5.2 | 测试服务桩驱动、夹具无明文 | `tests/stubs/host-services.ts` 与相关 spec | 服务桩 + `// degrade:` 标记 | Testing Strategy |
| 5.3 | 版本 lockstep | `package.json` / `version.ts` / `version.spec.ts` / README / limits | 五处 `0.17.0`；共享包不改 | — |

## Components and Interfaces

### 汇总

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| HarnessProviderProbe | Host behaviors / 发现 | 由宿主目录与脱敏设置生成发现快照与凭据引用映射 | 1.1–1.5, 2.5, 3.2–3.4, 4.4 | `ctx.llm`（P0）、`ctx.settings`（P0） | Service, State |
| CredentialResolver | Host behaviors / 凭据 | 按通道引用经宿主凭据服务解析明文/结论，保留 AMR 例外 | 2.1, 2.4, 2.6, 3.3, 3.4 | `ctx.credentials`（P0）、probe `credentialRefOf`（P0） | Service |
| CredentialStateReader | Host behaviors / 只读投影 | 生成 `/state` 凭据只读状态 | 2.2, 2.3, 2.4, 2.6, 4.5 | `ctx.credentials`（P0）、resolver（P1）、probe `credentialRefOf`（P0） | Service, State |
| CompositionRoot | Host 入口 | 惰性服务接线、事件订阅与刷新合并 | 3.1, 3.3, 3.4 | 三个宿主服务（P0）、scheduler（P1） | Event |
| StateRoute（既有） | Host routes | 单份发现快照派生 `/state` | 3.2, 4.1–4.6 | probe / credentialState | API |

### Host behaviors

#### HarnessProviderProbe

| 字段 | 细节 |
| --- | --- |
| Intent | 从 `ctx.llm` 目录与 `ctx.settings.describe({ redactSecrets: true })` 生成 `HarnessDiscovery`，并暴露通道到凭据引用名的内部映射 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 2.5, 3.2, 3.3, 3.4, 4.4 |

**Responsibilities & Constraints**
- 通道存在性唯一来源 = `ctx.llm.listProviders()` 返回的 provider `id`；排序/去重与旧实现一致（字典序）。
- 目录 `listConfigurableProviders()` 只用于定位设置：按 `provider` 建索引，取 `settingsNs` 与 `settingsPath`；目录条目的 `declared` / `error` / `displayName` / `nativeAuth` / `baseURLEnv` / `defaultBaseURL` 不改变候选或损坏判据，也不新增下发字段。
- 非敏感配置读取：`settings.describe({ redactSecrets: true })` → 按 `ns === settingsNs` 找描述符 → 沿 `settingsPath` 逐层取值 → 读字符串字段 `apiKeyEnv`（英文标识符须匹配 `CREDENTIAL_REF_PATTERN` 才收录为凭据引用）与 `baseURL`。只读这两个字段与两个全局模型配置命名空间，不读任何 `role('secret')` 字段。
- 端点语义保留：一般通道 `baseUrl` = 配置的 `baseURL` 字符串（trim 非空），未配置为 `null`；`deepseek-official` 保留既有兼容口径：读 `baseURL` 的 origin，缺失/非法回落 `https://api.deepseek.com/anthropic` 的 origin（`https://api.deepseek.com`）。不使用目录的 `defaultBaseURL` 改写其它通道的 `baseUrl`，以免改变既有计费端点判定。
- 模型候选来源不变：从 `settings.describe` 的描述符中读 `agent-default-model`（`provider`/`model`）与 `subagent-model-selection-settings`（`allowedModels[]` 的 `provider`/`model`），去重排序；这两个命名空间是宿主全局模型配置项，不是 provider 配置命名空间。
- 凭据引用映射：仅非账号、非 `open-design` 通道记录 `credentialRefOf(channelId)`（来自该通道 profile 的 `apiKeyEnv`）；`deepseek-account` 与 `open-design` 返回 `null`（前者走账号服务，后者走 AMR 例外）。
- 服务缺席：`llm` 缺失/抛错/结构不符 → 返回空 `activeRoutes`/`activeChannels`/`models`；`settings` 缺失/抛错 → 仍返回 `listProviders()` 的通道（`baseUrl: null`、无引用），模型候选为空。任何路径不抛错。

**Dependencies**
- 入向：`ctx.llm`（P0，通道存在与目录定位）、`ctx.settings`（P0，非敏感配置与模型配置）。
- 出向：`HarnessDiscovery` 被 `routes/state.ts`、`routes/route.ts`、`balance-scheduler.ts` 消费；`credentialRefOf` / `credentialRefs` 被 `credentials.ts`、`credential-state.ts`、`index.ts` 消费。

**Contracts**：Service ☑ / State ☑

##### Service Interface

```typescript
interface LlmProviderInfoLike {
  readonly id: string
  readonly name?: string
}

interface LlmConfigurableProviderLike {
  readonly provider: string
  readonly displayName?: string
  readonly settingsNs: string
  readonly settingsPath: readonly string[]
  readonly declared?: boolean
  readonly defaultBaseURL?: string
  readonly baseURLEnv?: readonly string[]
  readonly nativeAuth?: { readonly env: readonly string[]; readonly oauth: boolean }
  readonly error?: string
}

interface LlmCatalogSeam {
  listProviders?(): readonly LlmProviderInfoLike[]
  listConfigurableProviders?(): readonly LlmConfigurableProviderLike[]
}

interface SettingsDescriptorLike {
  readonly ns: string
  readonly value?: unknown
  readonly secrets?: readonly { readonly path: readonly string[]; readonly set: boolean }[]
}

interface SettingsDescribeSeam {
  describe?(options?: { readonly redactSecrets?: boolean }): readonly SettingsDescriptorLike[]
}

interface HarnessProviderProbeDeps {
  llm?: () => LlmCatalogSeam | undefined
  settings?: () => SettingsDescribeSeam | undefined
}

interface HarnessProviderProbe {
  refreshActive(): HarnessDiscovery
  getActive(): HarnessDiscovery
  credentialRefOf(channelId: ChannelId): string | null
  credentialRefs(): readonly string[]
}
```
- 前置条件：`llm` / `settings` getter 可缺失或抛错；返回方法可能缺失。
- 后置条件：`refreshActive()` 原子更新快照与引用映射并返回副本；`getActive()` 返回最近一次快照副本；`credentialRefOf` 返回 trim 后合法的引用名或 `null`。
- 不变量：`activeChannels` 与 `activeRoutes` 同源同序；`activeChannels` 元素仍为 `{ id, baseUrl, account }`；`models` 不含凭据片段；`credentialRefs` 不含账号/Open Design 通道。

**Implementation Notes**
- 集成：删除 `parseHarnessSettings`、`scanSettings`、`YamlEntry`、`isPath`、`unquote`、`SETTINGS_FILE_NAME`、`readFileSync` / `join` 相关导入、`SettingsReader.get` 分支与 `describeRedactSecrets` 选项；`resolveDshHome` 仅保留 `index.ts` 数据目录用途，不再由发现模块使用。
- 校验：`settingsPath` 非字符串/非数组、`settingsNs` 缺失、`value` 非对象一律跳过该条目（不抛）；profile 字段非字符串视为未配置。
- 风险：`listProviders()` 含已注册但未配置凭据的官方路由（`deepseek-official` 固定注册）；候选判据仍由凭据解析结果过滤，说明行照常列出 `no-credentials`，与既有口径一致。

#### CredentialResolver

| 字段 | 细节 |
| --- | --- |
| Intent | 按通道凭据引用经 `ctx.credentials.resolve` 解析凭据（供取数），对 `open-design` 保留 AMR 唯一来源；提供「服务就绪」一次性探测 |
| Requirements | 2.1, 2.4, 2.6, 3.3, 3.4 |

**Responsibilities & Constraints**
- 删除显式 `apiKey` 明文读取路径、硬编码目标命名空间与 `channelTargets`；凭据引用只来自注入的 `credentialRefOf`。
- `open-design` 仍只读本地 AMR `profiles.prod.controlKey`（`source: 'amr-profile'`）；无内容 → `no-credentials`；不因宿主凭据引用或目录变化改变。
- 非 `open-design`：`ref = credentialRefOf(channelId)`；`ref` 为空或不符合 `CREDENTIAL_REF_PATTERN` → `no-credentials`（不抛）；否则 `seam.resolve(credentialRef(ref))`，返回 `value`（trim 非空）时 `configured: true`，`source` 取宿主返回的 `source` 字符串（缺失时回落 `'discovered'`）；`undefined` / 空值 / 抛错 → `no-credentials`。
- `resolve(channelId)` 的对外结论仍不含明文：`{ state: 'configured', ref, source }` 或 `{ state: 'no-credentials' }`；`withSecret` 保持「明文仅经 `consume` 回调参数出现」。
- 服务就绪：`credentials` seam 可得即视为就绪；`observeServices()` 每次解析/`probeReadiness` 调用时现取，首次就绪触发一次 `onServiceAvailable`；缺失时不抛错、不缓存负结果。

**Dependencies**
- 入向：`ctx.credentials`（P0，resolve）、`probe.credentialRefOf`（P0）、`amr-config.ts`（P1，仅 Open Design）。
- 出向：被 `index.ts` 的调度器 `createCredentialKeyResolver`、`credential-state.ts`（Open Design 分支）消费。

**Contracts**：Service ☑

##### Service Interface

```typescript
interface ResolvedCredentialLike {
  readonly value?: string
  readonly source?: string
}

interface CredentialDescription {
  readonly configured: boolean
  readonly source?: string
  readonly writable?: boolean
  readonly masked?: string
}

interface CredentialSeam {
  resolve?(ref: unknown): ResolvedCredentialLike | undefined | Promise<ResolvedCredentialLike | undefined>
  describe?(ref: unknown): CredentialDescription | undefined | Promise<CredentialDescription | undefined>
}

interface CredentialResolverDeps {
  credentials?: () => CredentialSeam | undefined
  credentialRefOf?: (channelId: ChannelId) => string | null
  amrProfile?: () => AmrProfile | null
  onServiceAvailable?: () => void
}

interface ProviderCredentialResolver {
  resolve(channelId: ChannelId): Promise<ProviderCredentialResolution>
  withSecret<T>(channelId: ChannelId, consume: (resolution: CredentialResolution) => T | Promise<T>): Promise<T>
  probeReadiness?(): boolean
}
```
- 前置条件：`credentialRefOf`、`credentials` 可抛错/缺失；`amrProfile` 读盘可抛错。
- 后置条件：所有失败路径归一为 `no-credentials` / 空值，永不抛错。
- 不变量：明文值只存在于 `CredentialResolution.value` 与 `withSecret` 回调内；`resolve` 出口无 `value`；`maskSecret` 已删除。

**Implementation Notes**
- 集成：保留 `credentialRef` / `isCredentialRefName` 导出（引用名语法校验仍在此模块）；`runChain` 改为单引用解析；移除 `settings` 依赖与 `SettingsReader` 导入。
- 校验：`resolve` 返回的 `value` 非字符串/空白视作未配置；`credentialRef(ref)` 抛错被捕获归为未配置。
- 风险：测试桩若只实现 `resolve` 不实现 `describe`，`/state` 投影会按需求 2.3 显示未配置，属于预期降级，需在测试夹具工厂中同时提供两者。

#### CredentialStateReader

| 字段 | 细节 |
| --- | --- |
| Intent | 生成 `/state` 用的只读凭据投影，掩码与来源均取自宿主凭据服务 |
| Requirements | 2.2, 2.3, 2.4, 2.6, 4.5 |

**Responsibilities & Constraints**
- `CredentialStateView` 形状不变：`{ configured, ref?, source?, masked: string | null, writable }`；未配置常量 `UNCONFIGURED_CREDENTIAL_STATE` 不变。
- 宿主凭据引用通道：`ref = credentialRefOf(channelId)`；`ref` 为空 → 未配置常量；否则取惰性 `credentials` seam，调 `describe(credentialRef(ref))`；`described` 缺失/抛错/`configured !== true` → 未配置常量；否则 `{ configured: true, ref, ...(非空 source ? { source } : {}), masked: typeof described.masked === 'string' ? described.masked : null, writable: described.writable === true }`。不在本地计算或占位任何掩码。
- `open-design`：调 `resolver.resolve('open-design')`；`configured` 时返回 `{ configured: true, source: 'amr-profile', masked: null, writable: false }`（无宿主引用、无宿主掩码）；否则未配置常量。不调用 `withSecret`。
- 保持 `get` / `peek` / `refresh` 接口与快照刷新语义；每次 `refresh` 现读宿主服务，不缓存服务实例。

**Dependencies**
- 入向：`credentials: () => CredentialSeam | undefined`（P0）、`credentialRefOf`（P0）、`resolver`（P1，仅 Open Design）。
- 出向：`routes/state.ts` 的 `getCredentialState` 依赖。

**Contracts**：Service ☑ / State ☑

##### Service Interface

```typescript
interface CredentialStateReaderDeps {
  resolver: ProviderCredentialResolver
  credentials?: () => CredentialSeam | undefined
  credentialRefOf?: (channelId: ChannelId) => string | null
}

interface CredentialStateReader {
  get(channelId: ChannelId): Promise<CredentialStateView>
  peek(channelId: ChannelId): CredentialStateView
  refresh(channelId: ChannelId): Promise<void>
}
```
- 前置条件：`credentials` / `credentialRefOf` 可缺失或抛错。
- 后置条件：任何失败路径返回 `UNCONFIGURED_CREDENTIAL_STATE` 或其副本；永不抛错。
- 不变量：投影无明文字段；`masked` 非宿主返回值即 `null`；Open Design 分支不触发 `withSecret`。

##### State Management
- 状态模型：每通道 `CredentialStateView` 快照 Map；`refresh(channelId)` 覆盖，`peek` 读取最近值，未刷新前为未配置常量。
- 持久化与一致性：不落盘；与 `/state` 每次请求同帧重算，遵循「单次组装一次凭据解析」。
- 并发策略：`refresh` 的并发由 `/state` 的 `Promise.all` 调用；写入以最后一次完成为准（与既有实现一致）。

**Implementation Notes**
- 集成：删除 `maskSecret` 导入与 `withSecret` 投影调用；`credentials` 依赖改为 getter（支持延迟挂载）。
- 校验：宿主 `describe` 返回字段逐项做类型收敛（`source` 非空字符串、`masked` 字符串、`writable === true`）。
- 风险：宿主环境变量来源不返回 `masked`，此时投影 `masked: null`、`configured: true`；client 的 `normalizeCredential` 已允许 `masked` 为 `null` 且不渲染凭据状态徽章，输出形状兼容。

#### CompositionRoot（`src/index.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 惰性接入 `llm` 服务、传递凭据引用映射、订阅凭据更新事件并合并刷新 |
| Requirements | 3.1, 3.3, 3.4 |

**Responsibilities & Constraints**
- 新增 `llmService()`：`try { return ctx.get('llm') as LlmCatalogSeam | undefined } catch { return undefined }`；保持 `settingsService()` 返回 `SettingsDescribeSeam | undefined`；`credentialsSeam()` 不变。
- 探针装配：`createHarnessProviderProbe({ llm: llmService, settings: settingsService })`；`probe.refreshActive()` 初始调用保留。
- 解析器装配：`createCredentialResolver({ credentials: credentialsSeam, credentialRefOf: (id) => probe.credentialRefOf(id), amrProfile: () => readAmrProfile(process.env), onServiceAvailable: bumpReadyRefresh })`（移除 `settings` 依赖）。
- 投影装配：`createCredentialStateReader({ credentials: credentialsSeam, credentialRefOf: (id) => probe.credentialRefOf(id), resolver: credentialResolver })`（`credentials` 为 getter，避免捕获挂载前的 `undefined`）。
- 事件订阅（在 `ctx.effect` 内、随 fiber 自动解绑）：

```typescript
interface CredentialsUpdatedEventSeam {
  on(event: 'credentials/reference-updated', handler: (ref: unknown) => void): unknown
}
```
  - 处理：仅当 `ref` 为字符串且 `probe.credentialRefs().includes(ref)` 时，将刷新请求合并（`queued` 标志 + `queueMicrotask`）后调用一次 `schedulerRef?.refreshNow().catch(() => undefined)`；异常全部吞掉，不影响事件发射方。
  - 不修改 `readyRefreshArmed` / `readyRefreshFired` 一次性闸门语义。

**Dependencies**
- 入向：宿主 `ctx`（P0）、`schedulerRef`（P1，延迟闭包）。
- 出向：probe / resolver / credentialState / 路由装配（既有）。

**Contracts**：Event ☑

##### Event Contract
- 已订阅的事件：`credentials/reference-updated(ref: CredentialRef)`（payload 为凭据引用名；宿主在 set/unset/外部编辑时发出）。
- 顺序 / 投递保证：事件回调同步返回，不阻塞宿主；同一微任务窗口内多次事件合并为一次 `refreshNow`；fiber 卸载后由 `ctx.on` 自动解绑。

**Implementation Notes**
- 集成：沿用既有 `ctx.on as unknown as ...` 的类型化出口惯例（与 `hostOn` 同款），不新增 `@deepseek-ai/dsh-credentials` 依赖。
- 校验：payload 非字符串或空串忽略。
- 风险：`refreshNow` 在调度器尚未构造（`schedulerRef === undefined`）时安全忽略；刷新失败不向外抛。

### Host routes / shared（既有形状，无契约变更）

- `routes/state.ts`：沿用 `buildCandidates`、`buildProviderState`、`activeChannels` 投影（只挑 `id` / `baseUrl` / `account`，不透出新增内部引用字段）；仅更新凭据来源注释。
- `shared/protocol.ts`：`ProviderCredentialState` 字段集与类型不变（`masked: string | null`），注释改为「由宿主凭据服务生成」。
- `shared/types.ts`：`ChannelSnapshot` 不变。
- 客户端不改逻辑与形状；`normalizeCredential` 的降级兼容不变。

## Data Models

### Domain Model

- **DiscoveredChannel**（既有）：`{ id, baseUrl, account }` —— 通道快照；不变。
- **HarnessDiscovery**（既有）：`{ activeRoutes, activeChannels, models }` —— 发现结果；不变。
- **凭据引用映射**（新增内部状态，不进入 REST/UI）：`Map<ChannelId, string>`，由 `refreshActive()` 与快照同刻生成；账号类与 `open-design` 不进入映射。
- **CredentialStateView**（既有）：`{ configured, ref?, source?, masked, writable }`；`source` 为宿主 `describe.source` 或 `'amr-profile'`；`masked` 为宿主 `describe.masked` 或 `null`；不再有本地掩码算法。
- **CredentialDescription**（新增结构面）：`{ configured: boolean; source?: string; writable?: boolean; masked?: string }`，与宿主 `CredentialInfo` 同形。
- **LlmConfigurableProviderLike**（新增结构面）：目录条目的最小投影，字段见组件接口。

### Logical Data Model

- 通道存在性 = `listProviders()` 的 provider id 集合；与配置是否完整、凭据是否配置无关（保持「凭据不可解析不影响损坏判定」）。
- 凭据引用 = 通道 profile 上的 `apiKeyEnv` 非空字符串（通过目录 `settingsNs` + `settingsPath` 定位）；无引用即无凭据（账号类按既有口径直接可候选）。
- 候选 = 通道存在 ∩（账号类 ∨ 凭据描述 `configured === true`）；由既有 `buildCandidates` 消费 `credentialStates` 得出，不新增条件。

### Data Contracts & Integration

- **宿主设置读面**：调用 `ctx.settings.describe({ redactSecrets: true })`；只读 `ns` / `value`；不读 `schema` / `secrets` / `base` / `user`，不请求不脱敏值。
- **宿主凭据读面**：`resolve(ref)` 只在取数路径调用（`withSecret` 回调内取 `value`）；`describe(ref)` 只在只读投影调用；两者都不把明文写入任何返回投影或日志。
- **宿主事件**：`credentials/reference-updated(ref)` 只用于触发刷新，payload 不落盘、不输出。
- **持久化**：本 spec 不新增/修改持久化结构；实例、路由与旧 `providers` 行 schema 不动。

## Error Handling

### Error Strategy

- **服务缺失/延迟挂载**：所有宿主服务经惰性 getter 读取；`llm` 缺失 → 空发现（候选/说明行为空，不崩）；`settings` 缺失 → 仅有通道存在性、无端点/凭据引用/模型；`credentials` 缺失 → 凭据一律 `no-credentials` / 未配置投影；服务随后出现后，下一次 `refreshActive()` 或/or `refresh` 自动恢复。`llm` 读取口新增能力降级登记 `cost-panel-llm` 与 `// degrade:` 测试。
- **宿主方法抛错/结构异常**：`listProviders` / `listConfigurableProviders` / `describe` / `resolve` / `describe(ref)` 全部包裹 try/catch，按各自失败语义返回空集合、`null`、未配置或 `no-credentials`，永不冒泡到宿主装配或路由 500。
- **凭据引用非法**：`apiKeyEnv` 不匹配 `CREDENTIAL_REF_PATTERN` → 不收集引用（视为无凭据）；不抛错。
- **凭据未配置/描述缺失**：`describe` 的 `configured !== true` 或方法缺失 → `UNCONFIGURED_CREDENTIAL_STATE`（`masked: null`、`writable: false`）；不伪造来源/掩码。
- **AMR 档案缺失/不可读**：`safeAmrProfile` 归一为 `null` → `open-design` 的 `no-credentials` / 未配置投影；不抛错。
- **事件回调异常**：订阅回调整体 try/catch；`refreshNow` 失败静默（不污染事件发射方）。

### Error Categories and Responses

- **用户错误（4xx）**：无新增写端点与输入校验；既有实例/路由写端点行为不变。
- **系统错误（5xx）**：本功能不引入新的 5xx 分支；宿主服务失败降级为数据空缺而非路由错误。
- **业务逻辑错误**：凭据不可解析显示既有 `no-credentials` 说明行；取数失败沿用既有三态（`no-credentials` / `unauthorized` / `error`）。

### Monitoring

- 不新增日志输出；现有 `warn` 诊断不接收凭据值。禁止在日志、错误消息与测试夹具中出现明文密钥；测试夹具使用明显的占位值并验证未进入输出。

## Testing Strategy

测试全部以宿主服务桩驱动（`tests/stubs/host-services.ts`），不读取 `settings.yaml`，不在夹具写入真实/明文凭据；单包全量 `pnpm -C packages/dsh-cost-panel test`（无过滤参数）与 `pnpm check:all` 作为验收门禁，输出 ≤40 行并带退出码。

### 单元测试

- **发现探针**（`tests/behaviors/harness-providers.spec.ts`）：
  - 以 `listProviders()` 为通道存在集合；目录 `settingsNs` + `settingsPath`（pi-ai 的 `providers.<id>`、官方直连的根路径）定位 `apiKeyEnv` / `baseURL`；不依赖任何固定命名空间（桩用非默认命名空间如 `custom-llm` 也能发现）。
  - `settings.describe` 必须以 `{ redactSecrets: true }` 调用；描述符中被脱敏为 `undefined` 的 `apiKey` 不会被读取（用例断言不含显式密钥路径）。
  - 存在旧 `settings.yaml` 文件/文件内容时发现结果不受影响（不再读文件）。
  - 模型候选来自两个全局设置命名空间的脱敏投影；官方直连 `baseURL` 保留 origin 口径与默认回落；一般通道未配 `baseURL` 为 `null`。
  - `llm` 缺失 → 空发现（`// degrade: cost-panel-llm`）；`settings` 缺失 → 通道存在但无端点/引用/模型；方法抛错不抛。
  - `credentialRefOf`：仅非账号、非 `open-design` 通道返回合法 `apiKeyEnv`；非法引用名不收录；`deepseek-account` / `open-design` 为 `null`。
- **凭据解析**（`tests/behaviors/credentials.spec.ts`、`credentials-by-channel.spec.ts`、`credential-chain.spec.ts`）：
  - `resolve` / `withSecret` 仅经 `credentials.resolve(ref)` 取值（不同通道各自引用隔离）；`source` 采用宿主返回值；未配置/抛错/非法 ref → `no-credentials` / 空值不抛。
  - `open-design` 只走本地 AMR（`amr-profile`），即使宿主凭据服务有同名引用也不使用；AMR 缺失 → 无凭据。
  - `maskSecret` 已删除（模块无该导出）；`withSecret` 明文只在回调参数中，返回对象不含明文。
  - 服务就绪一次性回调（延迟提供 `credentials` 后触发一次、幂等）。
- **只读投影**（`tests/behaviors/provider-credential-source.spec.ts`）：
  - 凭据状态完全来自 `credentials.describe(ref)`：`configured/source/masked/writable` 逐项透传；`masked` 缺失（env 来源）→ `null`；`describe` 缺失/抛错/未配置 → 未配置常量。
  - Open Design 投影 `{ configured: true, source: 'amr-profile', masked: null, writable: false }`；不调用 `withSecret`。
  - 输出字段集与旧投影一致（无明文字段）。

### 集成测试

- **发现与候选一致**（`tests/behaviors/discovery-convergence.spec.ts`、`tests/behaviors/scheduler-recovery.spec.ts`、`tests/routes/state-provider-candidates.spec.ts` / `state-provider-unavailable.spec.ts`）：
  - 目录新增/移除/改名通道后，下一次刷新使 `activeChannels`、`providerCandidates`、`providerUnavailable` 与实例 `broken` 同步变化；不可选说明行仅含 `no-credentials`；账号类进候选。
  - 凭据不可解析的在用实例不判损坏；通道重新出现后自动恢复取数。
- **组合根与事件**（`tests/behaviors/apply.spec.ts`）：
  - 订阅 `credentials/reference-updated`：匹配当前发现引用时触发一次合并刷新（多次同刻事件只刷新一次）；无关引用不触发；payload 非法/回调异常不抛；fiber 销毁后解绑。
  - 服务延迟挂载：`llm` / `settings` / `credentials` 在首轮后出现，下一次 `/state` 或刷新恢复发现与凭据；全缺失时 `/state` 照常 200、候选为空、不泄露明文。
  - `/state` 的 `credential` 字段形状不变；`masked` 来自宿主 describe。
- **类型/路由面**（`tests/routes/state-credential-follow.spec.tsx`、`tests/routes/state-followup-integration.spec.ts` 等既有测试）：
  - 凭据更新后 `/state` 凭据投影与候选跟随；既有 REST 响应快照形状不变。

### 门禁与收口验证

- `docs/standards/2-common-能力降级.md` 仅增改本包登记数据行：新增 `cost-panel-llm` 行（`harness-providers.spec.ts` 降级用例标 `// degrade: cost-panel-llm`），并更新 `cost-panel-credentials` / `cost-panel-settings` 等本包登记行的用例行号；不改条款正文、不写其它 spec 的行；共享登记表与 spec1/2/5 顺序合并，最终由最后收口方校正行号并运行 `node scripts/check-repo.mjs degrade`。
- 删除测试中的 `settings.yaml`、`redactSecrets: false` 与 `maskSecret` 断言；全仓扫描 `packages/dsh-cost-panel/src` 与 `tests` 无 `settings.yaml` / `redactSecrets: false` / `maskSecret` 残留（注释与限制文档历史条目除外）。
- `tests/version.spec.ts` 版本字面量、`package.json`、`src/version.ts`、`README.md`、`docs/limits/cost-panel.md` 五处同步阶段 11 统一目标 `0.17.0`；共享包文件零改动（其 `0.17.0` 终态由 spec1/3/2 顺序维护）。
- 验收命令：`pnpm -C packages/dsh-cost-panel test`、`node scripts/check-repo.mjs`、`pnpm check:all`（输出 ≤40 行 + 退出码）。

## Security Considerations

- **明文消除**：删除 `describe({ redactSecrets: false })` 与 `apiKey` 明文读取；设置读取一律显式 `{ redactSecrets: true }`，只取 `apiKeyEnv` / `baseURL` / 模型配置等非敏感字段。
- **凭据边界**：明文只允许出现在 `ctx.credentials.resolve` 返回值与 `withSecret` 的回调参数内（用于取数请求头）；`resolve` 出口、`/state`、`/route`、工具输出、日志与错误消息均不承载明文。
- **掩码真源**：只读状态使用宿主 `describe.masked`；无宿主掩码时输出 `null`，不在面板侧用任何本地算法生成或猜测掩码。
- **未知引用与错误**：非法 `apiKeyEnv` 名字不调用宿主服务、不抛错、不记录该值；宿主服务异常按降级处理且不输出包含凭据的异常消息。

## Migration Strategy

无数据迁移。迁移指运行期来源切换：部署新版后首次刷新即以宿主目录与凭据服务为准；旧 `settings.yaml` 不再参与发现，历史配置若只有显式 `apiKey` 而无 `apiKeyEnv` 引用，面板按宿主凭据描述显示 `no-credentials`（符合宿主的凭据契约，不再由面板读取明文兜底）。回滚只需回退包版本，不涉及持久化格式变更。

## Supporting References

- 宿主 rc.2 源码核实记录与设计取舍详见同目录 `research.md`（`validate-gap` 差距分析 + design discovery 补充）。
- 既有产品口径：`.kiro/specs/20261114-cost-panel-config-providers/requirements.md`、`20261123-cost-panel-channel-members/requirements.md`、`20261124-cost-panel-billing-endpoint/requirements.md`。
