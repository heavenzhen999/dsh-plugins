# 20261216-cost-panel-provider-credentials 差距分析（validate-gap）

本文件由 `kiro-validate-gap` 产出，记录需求与既有代码库之间的实现差距、可行方案与设计阶段待调研项，供 `kiro-spec-design` 引用。

## 1. 现状调查

### 1.1 相关资产

| 面 | 文件 | 现状 |
| --- | --- | --- |
| provider 发现探针 | `packages/dsh-cost-panel/src/behaviors/harness-providers.ts` | `createHarnessProviderProbe` 先读 `SettingsReader.get` / `describe`（三个硬编码命名空间 `agent-default-model` / `subagent-model-selection-settings` / `llm-pi-ai`，加 `HARNESS_DIRECT_CHANNEL_PROBES` 的 `llm-deepseek`），一条路由都读不到才回落 `$DSH_HOME/settings.yaml`（`parseHarnessSettings` 自写 YAML 扫描）；端点地址只认 `llm-pi-ai.providers.<id>.baseURL` 与 `llm-deepseek.baseURL`；模型候选来自两个固定命名空间 |
| 凭据解析 | `packages/dsh-cost-panel/src/behaviors/credentials.ts` | 单链：`open-design` 走本地 AMR `controlKey`；其余先经 `settingsRouteNodeOf(..., { describeRedactSecrets: false })` 明文读 `apiKey`（`source: 'explicit-key'`），再读 `apiKeyEnv` 调 `ctx.credentials.resolve(ref)`（`source: 'discovered'`）；本地 `maskSecret` 实现（前缀/后缀 ≤4 + `***`）；`CredentialSeam` 只声明 `resolve`/`describe`（`describe` 无 `masked`）；`channelTargets` 硬编码 `llm-pi-ai.providers.<通道名>` 与 `llm-deepseek` |
| 凭据只读投影 | `packages/dsh-cost-panel/src/behaviors/credential-state.ts` | 经 `resolver.withSecret` 取明文后用本地 `maskSecret` 生成 `masked`，再调 `credentials.describe(ref)` 取 `source`/`writable`；未配置返回 `UNCONFIGURED_CREDENTIAL_STATE` |
| 组合根 | `packages/dsh-cost-panel/src/index.ts` | 惰性 `ctx.get('credentials')` / `ctx.get('settings')` / `ctx.get('deepseekAccount')` / `ctx.get('sessionController')`；`createHarnessProviderProbe({ settings })`；`createCredentialResolver({ credentials, settings, amrProfile, onServiceAvailable })`；`credentialState` 使用 `resolver` + 捕获的 `credentialsSeam()`；未订阅 `credentials/reference-updated`；`inject` 不含 `llm` |
| `/state` 派生 | `packages/dsh-cost-panel/src/routes/state.ts` | `buildCandidates` 由发现结果 `activeChannels` + 凭据投影派生 `providerCandidates` / `providerUnavailable`；`instances[].broken` 由 `isInstanceDiscovered` 派生；凭据行只搬运 `configured`/`ref`/`source`/`writable`/`masked` |
| 既有能力降级登记 | `docs/standards/2-common-能力降级.md` | `cost-panel-credentials`（`credentials.spec.ts`）与 `cost-panel-settings`（`harness-providers.spec.ts`）两行登记了 `ctx.get` 读取口与 `// degrade: <能力键>` 覆盖用例；新增 `ctx.get('llm')` 或改读取口必须同步登记 |
| 测试面 | `packages/dsh-cost-panel/tests/behaviors/*.spec.ts` | `harness-providers.spec.ts`（settings.yaml 路径、文件回落、`redactSecrets` 断言）、`credentials.spec.ts` / `credentials-by-channel.spec.ts` / `credential-chain.spec.ts`（显式 `apiKey` 明文夹具、`maskSecret`）、`provider-credential-source.spec.ts`、`apply.spec.ts`（写 settings.yaml 夹具）、`scheduler-recovery.spec.ts`（改 settings.yaml 模拟 provider 增删） |
| 文档与版本 | `docs/limits/cost-panel.md`、`packages/dsh-cost-panel/README.md`、`package.json`、`src/version.ts`、`tests/version.spec.ts` | 版本 lockstep 五处均为 `0.16.0`；limits 第 29/30/50/61/62 行与 README「功能 → 设置卡」仍描述 settings.yaml 回落 / 显式 `apiKey` 优先 / `describe` 无 `get` 兼容 / 本地掩码 |
| 宿主 rc.2 能力（需求给定） | `ctx.llm.listProviders()` / `listConfigurableProviders()`（`provider/displayName/settingsNs/settingsPath/defaultBaseURL/baseURLEnv/nativeAuth/declared/error`）、`ctx.settings.describe()`（脱敏、schema/revision/secrets 元数据、无 `get`）、`ctx.credentials.resolve/describe`（`describe` 含 `masked`）、`credentials/reference-updated` 事件 | 本仓当前无引用；`dsh-ui-plus` 的客户端显示名解析已有 `listProviders`/`listConfigurableProviders` 的非公开契约镜像先例（`packages/dsh-ui-plus/src/client/components/badge/provider-display.ts`） |

### 1.2 约定与约束

- 宿主服务一律惰性获取、不写入 `inject`（除 `webServer`/`tools`/`sessionQuery` 等装配期必需项）；服务缺席时走可观测降级，不抛错。
- 每个 `ctx.get` 读取口必须在 `docs/standards/2-common-能力降级.md` 登记，并有带 `// degrade: <能力键>` 的测试覆盖（`R-2-CM-DEGRADE-2`，`node scripts/check-repo.mjs degrade` 判定）。
- `/state` 的凭据出口只允许 `configured` / `ref` / `source` / `writable` / `masked`，不得出现明文字段；`masked` 由宿主提供后，本包不再自行生成掩码。
- 禁止在测试夹具与日志中写入真实/明文凭据（本组测试将改为服务桩驱动）。
- `docs/limits/cost-panel.md` 与版本 lockstep 同批收口；单包测试无过滤参数；验收命令输出 ≤40 行 + 退出码。

## 2. 需求-资产映射与差距

| 需求 | 承载资产 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 1.1 宿主目录 + 当前生效配置确定通道存在 | `harness-providers.ts`、`index.ts` | **Missing** | 现无 `ctx.llm` 目录读取；需接入 `listConfigurableProviders()`（及必要的 `listProviders()`），`activeRoutes` / `activeChannels` 以目录条目为准 |
| 1.2 通道增删改名跟随 | `harness-providers.ts`、`routes/state.ts`、`scheduler` 刷新链 | **Constraint** | 现有刷新链已按 tick / `/state` 重新发现，机制可复用；替换发现来源后需保证同一份快照派生候选、说明行、损坏态 |
| 1.3 按 provider 自身 `settingsNs`/`settingsPath` 读非敏感配置 | `harness-providers.ts`、`credentials.ts`、`index.ts` | **Missing** | 现为硬编码命名空间表 + `llm-pi-ai.providers.<id>` 路径定位；需改为按目录条目的 `settingsNs`/`settingsPath` 定位端点、凭据引用（`apiKeyEnv`）与模型配置，并保留官方直连/账号类的兼容映射（不与目录冲突的部分） |
| 1.4 不读旧配置文件、无文件回落 | `harness-providers.ts`（`parseHarnessSettings`、`scanSettings`、`SETTINGS_FILE_NAME`、`readFileSync`）、`index.ts` | **Missing（删除）** | 需整体删除 YAML 解析与文件读取依赖，以及 `resolveDshHome` 在此处的使用（`getDataDir` 仍保留） |
| 1.5 只读非敏感字段，不请求明文 | `harness-providers.ts`、`credentials.ts` | **Missing（删除）** | 删除 `SettingsReader.get` 优先路径与 `describeRedactSecrets: false`；只从脱敏 `settings.describe()` 的 `value` 读非敏感字段（`apiKeyEnv`、`baseURL` 等） |
| 2.1 凭据只经宿主凭据服务解析 | `credentials.ts`、`index.ts` | **Missing** | 需改解析链：按发现的凭据引用（`apiKeyEnv`）调 `ctx.credentials.resolve`；删除显式明文 `apiKey` 来源；`open-design` 保持 AMR 唯一来源 |
| 2.2 只读状态采用宿主 `configured/source/masked/writable` | `credential-state.ts`、`protocol.ts`、`routes/state.ts` | **Missing** | 删除本地 `maskSecret` 与 `withSecret` 取明文拼掩码；改为组合 `ctx.credentials.describe(ref)`（含 `masked`）与 `resolve` 的结论；需明确无 ref 场景（未配置）的投影 |
| 2.3 描述缺失/未配置的降级 | `credential-state.ts`、`routes/state.ts` | **Constraint** | 维持 `UNCONFIGURED_CREDENTIAL_STATE` 形状、永不抛错；`source`/`masked`/`writable` 的缺省值需与既有协议兼容 |
| 2.4 Open Design AMR 例外 | `credentials.ts`、`amr-config.ts` | **Constraint** | 保持 `open-design` 只走本地 AMR `controlKey`（`source: 'amr-profile'`），不因目录/凭据服务迁移改变 |
| 2.5 `apiKeyEnv` 作为非敏感字段照常读取 | `harness-providers.ts`、`credentials.ts` | **Constraint** | 现有 `readDiscoveredCredentialRef` 逻辑可保留，但定位方式改为按 provider 设置定位 |
| 2.6 日志/响应/界面无明文 | `credential-state.ts`、`routes/state.ts`、`protocol.ts`、全测试 | **Constraint** | 删除 `withSecret` 在展示面取明文的路径；确保持久/日志/错误不输出明文；测试夹具去掉明文 key |
| 3.1 `credentials/reference-updated` 触发刷新 | `index.ts`、`credential-state.ts`、`scheduler` | **Missing** | 现无事件订阅；需订阅宿主事件（经 `ctx.on`，fiber 卸载自动解绑）使凭据状态/可用性刷新 |
| 3.2 目录变化驱动候选/说明行/损坏态一致 | `routes/state.ts`、`routes/route.ts`、`scheduler` | **Constraint** | 现已有「一次组装一次发现」纪律，替换来源即可；需保证模型候选与发现结果同源 |
| 3.3 服务延迟可用后恢复 | `index.ts`（`onServiceAvailable`/`bumpReadyRefresh`）、`credentials.ts` | **Constraint** | 现「一次性就绪刷新」机制需扩展到 `llm` 服务与 `credentials/reference-updated`；保持不重复、不抛错 |
| 3.4 服务缺席可观测降级、不抛错、不泄露 | `index.ts`、`harness-providers.ts`、`credentials.ts`、`credential-state.ts` | **Constraint** | 现有惰性读取 + try/catch 范式；新增 `ctx.get('llm')` 需登记降级点并补 `// degrade:` 用例；更新既有 `cost-panel-settings` / `cost-panel-credentials` 覆盖用例 |
| 4.1–4.6 既有候选/损坏/计费/输出语义不变 | `routes/state.ts`、`routes/route.ts`、`balance-scheduler.ts`、`client/**` | **Constraint** | 发现结果的 `activeRoutes`/`activeChannels`/`models` 形状与排序、凭据投影字段、候选/说明行互斥互补、`broken` 判据均不得改变；UI/REST 输出形状不变 |
| 5.1 限制文档收口 | `docs/limits/cost-panel.md` | **Missing（文档）** | 第 29/30/50/61/62 行等本组条目需改写为 rc.2 事实（删除 settings.yaml 回落、显式 apiKey 优先、无 get 兼容等表述） |
| 5.2 测试改服务桩驱动 | `tests/behaviors/harness-providers.spec.ts`、`credentials*.spec.ts`、`apply.spec.ts`、`scheduler-recovery.spec.ts`、`discovery-convergence.spec.ts`、`provider-credential-source.spec.ts` | **Missing（测试）** | 用 `llm` 目录、`settings.describe`、`credentials` 桩替换 settings.yaml 与 `redactSecrets:false` 夹具，覆盖凭据更新刷新、目录变化、AMR 例外、无凭据说明 |
| 5.3 版本 lockstep | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md` | **Constraint** | 五处同批更新到阶段 11 统一目标 `0.17.0`；本 spec 不改共享包（共享包 `0.17.0` 由 spec1/3/2 顺序维护）；README 凭据链描述同步改写 |

### 2.1 可行性评估与待调研项（Research Needed）

- **RN-1**：rc.2 `ctx.llm.listConfigurableProviders()` / `listProviders()` 的确切返回形状、同步/异步返回（`dsh-ui-plus` 镜像同时接受数组与 Promise）、`settingsNs`/`settingsPath` 的语义（对应 `settings.describe()` 条目的 `ns`/路径格式）、`declared`/`error` 字段何时出现。设计阶段需以宿主类型/实现核实。
- **RN-2**：rc.2 `ctx.settings.describe()` 的返回结构（条目键、`value` 语义、是否含全部 profile settings 命名空间、是否同步、对不存在命名空间的行为），以及如何由 `settingsNs`/`settingsPath` 稳定找到 provider 节点（含官方直连 `llm-deepseek` 一类非 `providers.*` 形态）。
- **RN-3**：`ctx.credentials.resolve(ref)` 返回值形状（`value` 与 `source` 字段名/取值）、`describe(ref)` 是否对未配置 ref 返回对象、`masked` 何时为字符串、`credentials/reference-updated` 的事件签名与 payload（经 `ctx.on` 订阅的形参、是否含 ref 名）。设计需给出与现有 `CredentialSeam` / `CredentialStateView` 的映射。
- **RN-4**：模型候选来源——现有 `collectHarnessModels` 读 `agent-default-model` / `subagent-model-selection-settings` 两个固定命名空间；迁移后是否仍可经 `settings.describe()` 按语义名读取，或是否需配合 `llm` 目录/其他非敏感配置；不得回退到明文或文件。
- **RN-5**：Open Design 与账号类通道在 `llm` 目录中的呈现方式（`open-design` 是否由宿主目录列出、是否带 `nativeAuth`），以及目录复合映射与既有 `HARNESS_DIRECT_CHANNEL_PROBES` / `ACCOUNT_CHANNEL_IDS` 的取舍边界。
- **RN-6**：`docs/standards/2-common-能力降级.md` 登记更新方式（新增 `cost-panel-llm` 行或并入既有行）与 `scripts/check-repo.mjs` 的 degrade 判定；新增读取口的行号定位。

需求本身未发现缺失或自相矛盾：需求 1–5 覆盖了 brief 的发现/凭据/刷新/兼容/收口五面；上述均为设计阶段可裁决的技术事实，不构成 blocker。

## 3. 实施方式选项

### 方案 A：扩展现有组件（推荐）

- **改动**：在 `harness-providers.ts` 内把 `createHarnessProviderProbe` 的发现来源改为 `llm` 目录 + `settings.describe()`，删除 YAML 解析与文件回落；在 `credentials.ts` 内改解析链为 `credentials.resolve/describe`（删除 `readExplicitKey`、`maskSecret`），保留 `ProviderCredentialResolver` 接口形状；`credential-state.ts` 改用宿主 `describe` 返回的 `masked`；`index.ts` 增加 `llm` 惰性 seam 与 `credentials/reference-updated` 订阅。
- **优点**：改动集中在本包既有行为模块，接口与调用方（`routes/state.ts`、`scheduler`、测试）基本不变；与既有刷新链、损坏态、候选派生机制自然衔接。
- **缺点**：`harness-providers.ts` 已 568 行，含 YAML 解析与多种兼容映射，删除后仍需保留直连/账号兼容逻辑，文件仍偏大；`credentials.ts` 与 `credential-state.ts` 的职责边界需在设计中重新划清（谁负责 ref 发现、谁负责 resolve/describe 组合）。
- **兼容性**：`/state`、`/route`、工具输出形状不变；`ProviderCredentialResolver` 的 `withSecret` 仍可供取数层使用，但展示面不再经它取明文；旧测试需重写。

### 方案 B：新建独立发现/凭据服务模块

- **改动**：新建 `src/behaviors/provider-catalog.ts`（llm 目录 + 设置定位）与 `src/behaviors/host-credentials.ts`（resolve/describe + 更新事件），`harness-providers.ts` 与 `credentials.ts` 退化为薄适配或删除。
- **优点**：职责分离清晰，旧 YAML 解析与硬编码表一次性移除，测试可分别桩驱动。
- **缺点**：新增模块与装配变更面更大，需同时迁移所有引用（`index.ts`、`routes/state.ts`、测试）；与「最小可用改动」取向不符，且用户偏好最小实现、反对为简单迁移附加抽象层。
- **兼容性**：对外形状可控，但风险与工作量显著高于方案 A。

### 方案 C：混合（新增薄适配 + 保留旧模块壳）

- **改动**：新增 `llm` 目录适配与 `credentials` describe 组合模块，旧 `collectHarnessRoutes` 保留但降级为目录不可用时的兼容路径。
- **优点**：迁移期可并行验证；可保留直连探测兼容。
- **缺点**：需求 1.4 明确不得保留旧文件回退；保留旧兼容路径会造成「双口径」，与需求 4「既有语义不变」和「服务缺席可观测降级」边界冲突；不推荐。

## 4. 复杂度与风险

- **工作量**：**M（3–7 天）**。涉及发现、凭据、组合根、路由派生与多组测试/文档/版本收口，但均在单包内，无新增依赖或存储迁移。
- **风险**：**中**。主要不确定性是 rc.2 宿主服务/事件的确切形状（RN-1～RN-6）与发现路径变化对既有候选/损坏/模型候选行为的回归；可通过服务桩测试与逐条映射既有断言控制。安全侧风险（明文读取删除、掩码改由宿主提供）方向明确、边界清晰。

## 5. 面向设计阶段的建议

1. 采用**方案 A（扩展现有组件）**，优先保持 `HarnessDiscovery` / `HarnessActiveProviders`、`ProviderCredentialResolution`、`CredentialStateView` 等对外形状不变，把来源替换封装在既有模块内部。
2. 在设计前先核实 RN-1～RN-4 的宿主真实形状（类型定义、事件签名、`describe` 返回值），并把结论写进 design 的决策表；若宿主形状与需求假设冲突，停下回报。
3. 明确三处硬边界：① 不得保留 `settings.yaml` 读取/回落；② 不得经任何路径请求明文（删除 `redactSecrets: false` 与展示面 `withSecret`）；③ 凭据状态刷新要覆盖 `credentials/reference-updated`，并保持服务缺席时的降级与降级点登记（含 `docs/standards/2-common-能力降级.md` 更新）。
4. 设计需给出发现结果（通道、端点、模型候选、凭据引用）与凭据投影（`configured/ref/source/masked/writable`）的字段级映射，以及旧夹具到服务桩的测试迁移清单。
5. 同步规划 `docs/limits/cost-panel.md` 本组条目收口、README 凭据链描述更新与版本 lockstep 五处收口。

---

# 设计阶段补充调研（design discovery light）

## 概要

- **功能**：`20261216-cost-panel-provider-credentials`
- **调研范围**：扩展（既有系统来源替换，非 greenfield）；按 `design-discovery-light.md` 聚焦集成点、宿主 rc.2 契约与兼容性。
- **关键发现**：
  - rc.2 `ctx.llm.listProviders()` 返回当前已注册路由（通道存在集合的可靠来源），`listConfigurableProviders()` 返回含 `settingsNs`/`settingsPath` 的目录条目（存在性不等于全部目录条目，目录只用于定位设置）。
  - rc.2 `ctx.settings.describe()` **仅在显式传 `{ redactSecrets: true }` 时移除 `role('secret')` 字段**（源码 `options?.redactSecrets ? redacted.value : value`），与 brief 中「默认脱敏」的描述不符；设计要求统一显式传 `{ redactSecrets: true }`，满足需求 1.5 且不改变安全目标。
  - rc.2 `apiKeyEnv` 字段 schema role 为 `credential-ref`（不是 secret），在脱敏投影中保留；`llm-pi-ai` 的 providers 为 volatile 顶层字段、`agent-default-model` / `subagent-model-selection-settings` 字段均为 volatile，均出现在 `describe()` 的 `value` 投影内。
  - rc.2 `ctx.credentials.describe(ref)` 返回 `{ configured, source?, writable, masked? }`；环境变量/兜底来源不返回 `masked`；`resolve(ref)` 返回 `{ value, source } | undefined`；`credentials/reference-updated(ref)` 为凭据引用变更事件。
  - 宿主 `packages/api/session-controller/src/catalog.ts` 的 `hasProviderApiKey` 已采用「`settings.describe({ redactSecrets: true })` + 目录 `settingsNs`/`settingsPath` 定位 + `apiKeyEnv` + `credentials.describe(ref).configured`」同一模式，作为本设计先例。

## 调研日志

### 宿主 llm 目录（RN-1 / RN-5）
- **背景**：确定通道存在性与设置定位的真源，避免继续硬编码命名空间。
- **参考来源**：`~/Workspaces/deepseek-harness` 标签 `dsh-v0.2.2-rc.2`：`packages/llm/llm/src/index.ts`（`listProviders:498`、`listConfigurableProviders:570`）、`packages/llm/llm/src/types.ts`（`LlmConfigurableProvider` 声明）、`packages/llm/llm-pi-ai/src/index.ts`（`directoryEntries` 生成 `settingsPath: ['providers', provider]`）、`packages/llm/llm-deepseek-api-key/src/index.ts:77`、`packages/llm/llm-deepseek-account/src/index.ts:74`。
- **发现**：`listProviders()` 返回 `{ id, name }[]`，映射已注册适配器路由（同步）；`listConfigurableProviders()` 返回所有已安装 catalog 路由 + profile 声明的路由（同步）。`llm-pi-ai` 条目 `settingsNs` 取 `ctx.fiber.entry?.options.id ?? NS`（标准 profile 为 `llm-pi-ai`）、`settingsPath: ['providers', provider]`；`llm-deepseek-api-key` 条目 `provider: 'deepseek-official'`、`settingsPath: []`；`llm-deepseek-account` 条目 `provider: 'deepseek-account'`、`settingsPath: []`、无 `apiKeyEnv`。
- **影响**：设计以 `listProviders()` 定存在集合，以 `listConfigurableProviders()` 的 `settingsNs`/`settingsPath` 定位 profile；不把目录里的 `defaultBaseURL` 用于改写其它通道 `baseUrl`（保留既有计费端点口径）。`deepseek-official` 保留旧直连 origin 回落兼容。

### 宿主 settings 读面（RN-2 / RN-4）
- **背景**：确认脱敏语义与 `describe()` 投影字段，以及模型候选两个全局命名空间是否仍在 `describe()` 输出内。
- **参考来源**：rc.2 `packages/settings/settings/src/index.ts:302-334`、`schema.ts`（`volatileForm`/`projectForm`）、`packages/llm/llm-pi-ai/src/config.ts`（`providers` volatile 与 `apiKeyEnv` 定义）、`packages/core/agent-default-model/src/index.ts`、`packages/subagent/tool-subagent/src/model-selection-settings.ts`。
- **发现**：`describe(options?)` 只有 `options?.redactSecrets === true` 才剥离 secret 字段并附 `secrets` 元数据；`value` 只含 schema volatile 字段投影。`llm-pi-ai.providers`、`llm-deepseek.apiKeyEnv/baseURL`、`agent-default-model.provider/model`、`subagent-model-selection-settings.allowedModels` 都在投影内。`apiKeyEnv` 的 role 为 `credential-ref`，脱敏后仍保留。
- **影响**：设计要求显式 `describe({ redactSecrets: true })`；模型候选仍读两个全局模型配置命名空间（它们是宿主全局模型选择配置而非 provider 配置，保留为常量），不读 `schema`/`secrets`。

### 宿主 credentials 契约与事件（RN-3）
- **背景**：确认 resolve/describe 返回形状、掩码缺失场景与事件签名。
- **参考来源**：rc.2 `packages/credentials/credentials/src/types.ts`（`CredentialInfo`、`credentials/reference-updated`）、`src/index.ts`（`CredentialProvider`、`ResolvedCredential`）、`packages/credentials/credentials-local/src/index.ts:638-656`。
- **发现**：`resolve(ref)` 返回 `{ value, source } | undefined`；`describe(ref)` 返回 `{ configured, source?, writable, masked? }`；file 来源带 `masked`，env/.env 来源无 `masked`；未配置返回 `{ configured: false, writable: true }`；事件 payload 为 `ref: CredentialRef`（引用名字符串），在 set/unset/外部编辑时发出。
- **影响**：只读投影在宿主 `masked` 缺失时输出 `null`（不本地计算）；事件按当前发现引用的名字集合过滤后合并触发刷新；`CredentialSeam` 类型扩展 `masked?` 与 `resolve` 的 `source`。

### 既有测试与降级登记影响面
- **背景**：确认需要改写的测试与门禁登记。
- **参考来源**：`packages/dsh-cost-panel/tests/behaviors/*.spec.ts`、`docs/standards/2-common-能力降级.md` 降级点登记表、`scripts/check-repo.mjs` degrade 段。
- **发现**：`settings.yaml` / `redactSecrets` / `maskSecret` / `SettingsReader` 引用集中在 `harness-providers.spec.ts`、`credentials.spec.ts`、`credential-chain.spec.ts`、`credentials-by-channel.spec.ts`、`provider-credential-source.spec.ts`、`apply.spec.ts`、`scheduler-recovery.spec.ts`、`discovery-convergence.spec.ts`、`tests/behavior/quota.spec.ts`（仅注释/兜底描述）、`tests/client/components/settings/settings.spec.tsx`（降级默认值）。新增 `ctx.get('llm')` 必须登记降级点并带 `// degrade: cost-panel-llm` 标记用例。
- **影响**：设计规划 `tests/stubs/host-services.ts` 统一桩工厂，并列出受限改动文件；降级登记表仅做本包登记数据维护（新增 `cost-panel-llm`、更新本包行用例行号与 `// degrade:` 标记位置），不改条款正文，共享登记表按 spec1/2/5 顺序合并，最后收口方校正行号并运行 `node scripts/check-repo.mjs degrade`。

## 设计综合（design-synthesis）

1. **泛化**：把「provider 配置从哪里读」「凭据从哪里取」抽成两个依赖注入的只读端口（`LlmCatalogSeam` + `SettingsDescribeSeam`；`CredentialSeam` + `credentialRefOf`），发现模块统一按目录 `settingsNs`/`settingsPath` 定位，接口可自然支撑未来新增宿主目录字段或新 provider 适配器，但实现范围仅限当前需求（不引入通用配置读取框架）。
2. **自建与采纳**：不新建组件、不引入库；采纳宿主已有服务与既有 `session-controller` 的读取模式；本包只保留最小结构面类型镜像（与 `dsh-ui-plus` 同惯例），避免把宿主 SDK 内联进产物。
3. **简化**：不保留旧 settings.yaml 兼容路径或 `SettingsReader.get` 分支（需求 1.4 明确删除）；`credential-state.ts` 不再经 `withSecret` 取明文拼掩码；只订阅一个必要事件；不增加通用事件/缓存框架。

## 设计决策

### 决策：存在性用 `listProviders()`，目录只做设置定位
- **背景**：`listConfigurableProviders()` 含全部已安装 catalog 路由，不等于「当前已配置/存在」的通道。
- **考虑过的备选**：① 以目录条目直接当作存在集合（会把未配置的 catalog 路由全部算作通道，改变候选/说明行语义）；② 以 `listProviders()` 为存在集合 + 目录按 provider 查设置位置（采用）。
- **选定的做法**：`activeRoutes = listProviders()` 映射后的字典序去重集合；目录按 `provider` 索引，缺失目录条目时仍保留通道（`baseUrl: null`、无凭据引用）。
- **理由**：满足需求 1.1/1.2/4.1–4.3 的既有语义不变。
- **取舍**：丢失目录 `defaultBaseURL` 的自动采用；以保留计费端点口径优先。
- **后续事项**：若未来需要展示目录 `error`/`displayName`，另立需求与协议字段。

### 决策：显式 `describe({ redactSecrets: true })`
- **背景**：brief 描述默认脱敏，但 rc.2 源码默认不脱敏，仅显式传参才剥离 secret 字段。
- **考虑过的备选**：① 依赖默认行为（会读到未脱敏 `value`，违反需求 1.5 风险）；② 显式传 `{ redactSecrets: true }`（采用）。
- **选定的做法**：所有设置读取统一传 `{ redactSecrets: true }`，只读 `apiKeyEnv` / `baseURL` / 模型配置等非敏感字段。
- **理由**：在真实宿主行为下满足需求 1.5，且与宿主自身 wire 读取惯例一致（`session-controller` / `settings-controller` 均如此调用）。
- **取舍**：测试桩需模拟该参数并按脱敏投影；已纳入设计接口与测试策略。

### 决策：只读凭据状态完全采用 `describe`，AMR 例外输出无掩码
- **背景**：需求 2.2/2.3 明确掩码与来源取自宿主，删除本地 `maskSecret`。
- **考虑过的备选**：① 展示面仍经 `withSecret` 取明文后调用宿主 `resolve` 的 `source` 拼状态（违背 2.2 且恢复明文暴露面）；② 用 `describe(ref)` 得出 `configured/source/masked/writable`（采用）；③ 保留本地 `maskSecret` 作缺失兜底（明确禁止）。
- **选定的做法**：宿主引用通道只调 `describe(ref)`；`masked` 缺失输出 `null`；`open-design` 经 resolver 取 `amr-profile` 结论、`masked: null`、`writable: false`；`describe` 缺失/异常按未配置降级。
- **理由**：消除明文取数需求、单点掩码真源、输出字段形状不变。
- **取舍**：AMR 通道不再显示形如 `xxxx***yyyy` 的本地掩码（当前 UI 不渲染该字段）；env 来源的掩码为 `null`。
- **后续事项**：若宿主为 AMR 控制密钥提供凭据引用，可在后续 spec 将 AMR 迁入引用；本 spec 明确不改。

### 决策：凭据更新事件按当前发现引用过滤并合并刷新
- **背景**：需求 3.1 要求凭据更新触发状态/取数刷新；宿主会对任意凭据引用发出事件。
- **考虑过的备选**：① 不订阅（只能等定时周期，凭据更新后首个刷新延迟）；② 任意事件都触发全量刷新（无关凭据变更造成多余网络请求）；③ 按当前发现引用集合过滤并合并为一次 `refreshNow`（采用）。
- **选定的做法**：事件 handler 比对 `probe.credentialRefs()`，命中时用 `queueMicrotask` 合并后调用 `scheduler.refreshNow()`；`/state` 每次请求仍重算凭据投影，事件不改变读取语义。
- **理由**：最小实现满足刷新要求，避免噪声刷新与重复记录。
- **取舍**：凭据引用被移除后该通道引用从映射消失，后续事件不再命中（预期：通道已无引用）。

### 决策：服务就绪一次性闸门只看 `credentials` 服务
- **背景**：删除显式密钥路径后，凭据解析只依赖 `ctx.credentials`（或 AMR）；发现依赖 `llm` + `settings` 但按调用/每轮重读，无负缓存。
- **选定的做法**：resolver 的 `probeReadiness` 以 `credentials` seam 是否可得判定就绪，首次就绪触发一次 `refreshNow`；`llm`/`settings` 延迟出现时由下一轮 tick 或 `/state` 的 `refreshActive()` 恢复。
- **理由**：保持既有 `onCredentialsReady` 闸门语义，避免在无服务时无谓触发。
- **取舍**：`llm` 服务在首 tick 之后才挂载时，不会立即触发补刷新，但下一定时周期/状态读取会恢复（需求 3.3 的「不永久固化」成立）。

## 风险与缓解

- **风险 1：`listProviders()` 包含固定注册的官方路由（`deepseek-official`）与账号路由（`deepseek-account`）** — 缓解：候选过滤仍由凭据描述决定；官方无凭据时进入 `no-credentials` 说明行，账号类按既有口径直接候选；测试覆盖此形态。
- **风险 2：宿主 `describe()` 投影字段缺失或命名变化** — 缓解：全部读取按可选字段处理并降级；类型镜像是最小结构面；设计复检点设为宿主字段变化触发（Revalidation Triggers）。
- **风险 3：测试从文件/明文夹具迁移时遗漏旧引用** — 缓解：设计列出受影响的测试文件与全局扫描判据（`settings.yaml` / `redactSecrets: false` / `maskSecret`）；验收运行单包全量测试与 `pnpm check:all`。
- **风险 4：`masked` 为 `null` 影响旧测试/客户端假设** — 缓解：协议类型本就是 `string | null`，客户端 `normalizeCredential` 允许缺席/非字符串；测试断言由「本地掩码形状」改为「透传宿主 masked 或 null」。
- **风险 5：降级登记与版本 lockstep 漏改导致门禁红** — 缓解：设计文件清单明确列出 `docs/standards/2-common-能力降级.md` 行与五处版本点位；在任务阶段作为收口任务验收。

## 参考资料

- 宿主仓库 `~/Workspaces/deepseek-harness` 标签 `dsh-v0.2.2-rc.2`：
  - `packages/llm/llm/src/index.ts`、`packages/llm/llm/src/types.ts` — llm 目录、listProviders/listConfigurableProviders。
  - `packages/llm/llm-pi-ai/src/index.ts`、`src/config.ts` — pi-ai 目录条目与 profile 字段（`apiKeyEnv`、`baseURL`）。
  - `packages/llm/llm-deepseek-api-key/src/index.ts`、`src/config.ts` — 官方直连目录条目与默认 `apiKeyEnv`。
  - `packages/llm/llm-deepseek-account/src/index.ts` — 账号路由目录条目。
  - `packages/settings/settings/src/index.ts`、`src/schema.ts`、`src/redact.ts` — `describe` 脱敏语义与 volatile 投影。
  - `packages/credentials/credentials/src/types.ts`、`src/index.ts`、`packages/credentials/credentials-local/src/index.ts` — `resolve`/`describe`/事件。
  - `packages/api/session-controller/src/catalog.ts` — `hasProviderApiKey` 读取先例。
- 既有规格：`.kiro/specs/20261114-cost-panel-config-providers/requirements.md`、`20261123-cost-panel-channel-members/requirements.md`、`20261124-cost-panel-billing-endpoint/requirements.md`。
- 仓库门禁：`docs/standards/2-common-能力降级.md`、`docs/limits/cost-panel.md`、`docs/门禁规范.md`。

---

# validate-design 评审记录（2026-12-16）

- **评审对象**：`design.md`（基于对应 `requirements.md`、`research.md` 与仓内既有模式）。
- **机械检查**：requirements 全部 24 个数字 ID（1.1–1.5、2.1–2.6、3.1–3.4、4.1–4.6、5.1–5.3）均在 Requirements Traceability 中映射到组件/接口/流程；Boundary Commitments、Out of Boundary、Allowed Dependencies、Revalidation Triggers 均已填充；File Structure Plan 含具体路径，组件与文件一一对应，无孤立组件。
- **评审结论**：**GO**。
  - 设计以宿主 rc.2 源码核实的事实为基础（`listProviders` 定存在、目录 `settingsNs`/`settingsPath` 定位设置、`describe({ redactSecrets: true })` 显式脱敏、`credentials.resolve/describe` 与 `reference-updated` 事件），边界清晰，未越界吸收存储迁移或凭据写入。
  - 安全边界明确：删除明文读取与本地掩码，明文仅限 `withSecret` 回调内；`/state`、日志、错误不承载明文；非敏感字段读取范围受限。
  - 实现可拆分为发现、凭据解析、只读投影、组合根事件接线、测试迁移、文档/版本/降级登记收口等有界任务；接口与降级路径明确，可验证。
  - 关键关切：无阻断性关切。实现期需按设计核实宿主服务缺席/延迟挂载路径与 `masked` 缺失（env 来源）的投影断言；测试夹具必须同时提供 `resolve` 与 `describe`，避免把预期降级误判为回归。

---

# 任务计划评审与任务图合理性评审记录（2026-12-16）

- **任务计划评审门**：通过（机械核对 requirements 全部 24 个数字 ID 均在 tasks.md 的 `_Requirements:` 中出现且无多余 ID；无第三层嵌套；收尾三票 6.1/6.2/6.3 位于末尾、未标 `(P)`、未标可选、未合并；修复 1 项本地问题：将 5.2 的 `(P)` 移除（其验证依赖 5.1 清理结果、且取决于前序实现）、补齐跨边界 `_Depends` 并修正 1.1 的 Requirements 映射）。
- **任务图合理性评审**：`PASS`，模式 `inline`（未另起独立子代理；在当前上下文按同一判据检查）。检查结论：无隐藏前置（测试桩任务 1.2 先于所有测试重写任务、环境基线 1.1 最先）；依赖与排序一致（发现 2.1→2.2、凭据 3.1→3.2→3.3、组合根 4.1→4.2、收口 5.1/5.2 在 4.2 之后、收尾 6 在最后）；边界无重叠且每个任务落在单一职责或显式集成任务；任务规模与可验证交付物明确；未发现与需求/设计矛盾的条目。


---

# 跨规格评审 NEEDS_FIX 修订记录（2026-12-17）

- **修订 1（能力降级登记共享面）**：在 `design.md`（Boundary Commitments / Revalidation Triggers / Modified Files / Testing Strategy / Cross-Spec Shared Surface Coordination）与 `tasks.md` 5.2 明确 `docs/standards/2-common-能力降级.md` 仅增改本 spec 的 `cost-panel-llm` 等本包登记数据行与对应 `// degrade:` 用例行号，不改条款正文，属登记数据维护；共享登记表与 spec1/2/5 顺序合并，最终由最后收口方校正行号并运行 `node scripts/check-repo.mjs degrade`。
- **修订 2（版本目标）**：确认阶段 11 统一版本目标为 `0.17.0`，`dsh-cost-panel` 五处版本点位（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md`）统一收口；本 spec 不修改共享包（共享包 `0.17.0` 终态由 spec1/3/2 顺序维护）。同步更新 research 中「预计以发布时约定为准」的旧表述。
- **修订 3（元数据自洽）**：核对 `spec.json`：`phase = tasks-generated`，`approvals.requirements/design/tasks.approved = true`，`ui_design.required = false` 且带理由，`ready_for_implementation = true`；需求行为未改动。
