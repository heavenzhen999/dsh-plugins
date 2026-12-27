# Brief: 20261216-cost-panel-provider-credentials

## Problem

dsh-cost-panel 的 provider 发现与凭据读取建立在宿主的内部配置形态上：直接读三个硬编码的 settings 命名空间、直接解析 `$DSH_HOME/settings.yaml`、并通过 `describe({ redactSecrets: false })` 明文读取 `apiKey`。宿主 rc.2 已提供 `ctx.llm` 目录、`ctx.settings.describe()`（默认脱敏，无 `get`）与 `ctx.credentials.resolve/describe`，这些私有路径既脆弱又在配置迁移后失效，还扩大明文密钥暴露面。

## Current State

- 发现：`src/behaviors/harness-providers.ts` 读取硬编码 settings 命名空间（`agent-default-model` / `subagent-model-selection-settings` / `llm-pi-ai`）加直连探测表，并有 `settings.yaml` 文件回落解析。
- 凭据：`src/behaviors/credentials.ts` 的链为先经 `describe({ redactSecrets: false })` 明文读 `apiKey`，再经 `apiKeyEnv` 调 `ctx.credentials.resolve`；`credential-state.ts` 用本地 `maskSecret` 拼 `credentials.describe`；Open Design 的 AMR 本地凭据保留为每 provider 例外。
- 组合根：`apply` 惰性获取 `settings` / `credentials` / `deepseekAccount` / `sessionController` 等服务；Design 规格下 `SettingsReader` 仍声明可选 `get` 并优先使用，而 rc.2 的 settings 服务只有 `describe/update/replace/mutate`。
- 宿主 rc.2：`ctx.llm.listProviders(): LlmProviderInfo[]`、`listConfigurableProviders(): LlmConfigurableProvider[]`（提供 `provider/displayName/settingsNs/settingsPath/defaultBaseURL/baseURLEnv/nativeAuth/declared/error`）；`ctx.settings.describe()` 返回脱敏值、schema、revision、secrets 元数据；`ctx.credentials.resolve(ref)` 返回值与 source，`describe(ref)` 返回 `{ configured, source?, writable, masked? }`；官方适配器配置使用 `apiKeyEnv` 凭据引用，凭据更新事件为 `credentials/reference-updated`。
- 既有语义：候选 provider = 存在且凭据可解析（账号类除外）、实例来源可指向发现通道、provider 消失即实例损坏、`no-credentials` 进入不可选说明行、Open Design AMR 凭据例外、计费端点与通道地址同源；这些已由 cost-panel 系列 specs 固定。
- `docs/limits/cost-panel.md` 仍记录 settings 服务无 `get` 时的回退、`settings.yaml` 解析与显式 `apiKey` 读取等条目；契约测试 `tests/behaviors/harness-providers.spec.ts`、`credentials*.spec.ts`、`apply.spec.ts` 有 settings.yaml / describe 明文夹具。

## Desired Outcome

- provider 发现改由 `ctx.llm` 的 provider 目录与 `ctx.settings.describe()` 非敏感字段驱动：按 `settingsNs` / `settingsPath` 定位 provider 配置与凭据引用，不再硬编码命名空间，也不读取 `settings.yaml` 文件。
- 凭据只经 `ctx.credentials.resolve/describe`（以及既有的 Open Design AMR 例外组件）获取；删除 `redactSecrets: false` 明文读取与本地 `maskSecret` 重复实现，使用凭据服务返回的 `configured/source/masked/writable`。
- 候选、不可选说明行、损坏实例判据、实例来源、计费端点、UI 与 REST 输出形状保持不变；凭据更新后状态可刷新。
- 日志/响应/错误中不出现明文密钥；相关测试改为服务桩驱动；`docs/limits/cost-panel.md` 中本组负责的条目收口为 rc.2 事实。

## Approach

- 发现：以 `ctx.llm.listConfigurableProviders()`（及需要的 `listProviders()`）建立 provider 目录与设置定位，用 `ctx.settings.describe()` 的脱敏值读取非敏感配置（`apiKeyEnv`、`baseURL`、模型配置等），保留直连探测/兼容映射中不与服务目录冲突的部分；删除 settings.yaml 读取与 `SettingsReader.get` 路径。
- 凭据：统一经 `ctx.credentials.resolve` 取会话用值、`ctx.credentials.describe` 取展示态；订阅 `credentials/reference-updated` 触发凭据状态刷新；Open Design AMR 仍走独立 adapter/来源；不在本插件存储或打印明文。
- 服务可用性：继续惰性获取服务；服务缺失时保持可观测的不可用/无凭据原因，不抛未处理异常；具体降级口径在 design 定。
- 测试：用 `llm` 目录、`settings.describe`、`credentials` 桩替代 settings.yaml 与明文 describe 夹具；覆盖凭据更新刷新、provider 目录变化、AMR 例外、无凭据说明与既有语义断言；同步 limits 与版本 lockstep。

## Scope

- **In**：provider 发现来源迁移到 `ctx.llm` + `ctx.settings.describe()`；凭据读取迁移到 `ctx.credentials.resolve/describe` 与更新事件；删除 settings.yaml 文件解析与 `redactSecrets: false`；相关测试、limits、版本 lockstep。
- **Out**：不新增凭据输入 UI 或编辑凭据的能力；不改变候选/损坏/计费/读取语义；不新增 provider 协议或计费端点；不改 Open Design AMR 凭据文件格式与读取位置；不迁移实例/路由存储（由 20261216-cost-panel-storage-domain 负责）；不迁移或退役旧 `providers` 行。

## Boundary Candidates

- provider 目录与配置发现（`llm` 目录 + `settings` 脱敏读取）。
- 凭据解析与展示态（`credentials.resolve/describe` + 更新事件 + AMR 例外）。
- 调用方兼容与测试/limits 收口（`readConfig` 投影、错误原因、凭据状态契约）。

## Out of Boundary

- 不实现凭据写入/编辑控件，不把面板变成凭据管理页。
- 不改变 `no-credentials` / 损坏实例 / 候选过滤（存在 ∩ 可解析）等既有产品口径，不改 `20261123` / `20261124` 的端点协议与计费绑定。
- 不改 `ctx.llm` / `ctx.settings` / `ctx.credentials` 的宿主实现。
- 不迁移 `storageDomain`，也不改实例/路由的写入路径；本 spec 只换发现与凭据读取来源。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.2 的 `ctx.llm` 目录、`ctx.settings.describe`（脱敏）、`ctx.credentials` 与 `credentials/reference-updated` 事件；现有 cost-panel 的读取语义与测试。
- **Downstream**：`20261216-cost-panel-storage-domain` 在同一包后续迁移实例/路由持久化，复用本 spec 收敛后的配置读取与凭据/发现依赖面。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261114-cost-panel-config-providers`（候选 = 存在 ∩ 凭据可解析、`no-credentials` 说明行）、`20261123-cost-panel-channel-members`（发现成员/账号类排除/provider 消失即损坏）、`20261124-cost-panel-billing-endpoint`（通道地址与凭据同源）的既有行为必须保持；`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 涉及的卡片/草稿/保存契约不变；旧 `providers` 行维持只读兼容。

## Constraints

- 依赖为无，但实现后 `20261216-cost-panel-storage-domain` 依赖本 spec；不要让本 spec 同时迁存储。
- 标准 rc.2 web/web-desktop profile 提供 `llm` / `settings` / `credentials` 服务；服务缺失时不得泄露密钥或崩溃，须保持可观测原因（design 明确具体文案/分支）。
- `settings.describe()` 只返回 schema 可见的字段且已脱敏；不得为了拿到明文再引入 `redactSecrets: false` 或自行读文件；凭据引用 `apiKeyEnv` 不是 secret 字段，保持原样读取。
- `credentials.describe` 的 `masked` 作为唯一掩码来源；既有 i18n 文案键需保持 zh/en 齐备；不得在测试夹具或日志中写入真实/明文凭据。
- 版本 lockstep 与 `docs/limits/cost-panel.md` 同批；单包测试无过滤参数；验收输出 ≤40 行且带退出码；非部署不推远端。
