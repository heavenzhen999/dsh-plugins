---
STATUS: DONE
TASK: 2.1
RC: 2
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- `packages/dsh-cost-panel/src/behaviors/harness-providers.ts` 重写为目录驱动发现探针（568 → 400 行）：
  - 通道存在性唯一来源 `ctx.llm.listProviders()`（字典序去重；服务缺失、getter 抛错、方法缺失/抛错/非数组 → 空发现）；目录 `listConfigurableProviders()` 只按 `provider` 建索引取 `settingsNs` / `settingsPath`，`displayName` / `declared` / `defaultBaseURL` / `baseURLEnv` / `nativeAuth` / `error` 不参与候选、损坏判据与端点改写。
  - 设置一律经 `settings.describe({ redactSecrets: true })` 读取，每次 `refreshActive()` 只调一次；profile 按 `ns` + `settingsPath` 逐层取值，只读 `apiKeyEnv` 与 `baseURL`，不读任何 `role('secret')` 字段。
  - 端点口径：`deepseek-official` 保留既有 origin 兼容与默认回落（`https://api.deepseek.com/anthropic` → `https://api.deepseek.com`）；其余通道只认自己 profile 的 `baseURL`，未配置为 `null`，不用目录 `defaultBaseURL` 改写（避免改变既有计费端点判定）。
  - 模型候选来源不变：`agent-default-model`（`provider` / `model`）与 `subagent-model-selection-settings`（`allowedModels[]`）两份全局命名空间的脱敏投影，去重排序。
  - 新增 `credentialRefOf(channelId)` 与 `credentialRefs()`：只收非账号类、非 `open-design` 通道且匹配 `CREDENTIAL_REF_PATTERN` 的 `apiKeyEnv`；账号类与 Open Design 恒 `null`，非法引用名不收录。
  - 新结构面按 design 命名：`LlmProviderInfoLike` / `LlmConfigurableProviderLike` / `LlmCatalogSeam` / `SettingsDescriptorLike`（含 `secrets`）/ `SettingsDescribeSeam` / `HarnessProviderProbeDeps`；保留 `HarnessDiscovery` / `HarnessActiveProviders` / `DiscoveredChannel` / `isChannelDiscovered` / `isInstanceDiscovered` / `toActiveProviders` / `toModelCandidates` / `ModelPair` / `ACCOUNT_CHANNEL_IDS` 的形状与语义。
  - 彻底删除：YAML 扫描与解析（`parseHarnessSettings` / `scanSettings` / `YamlEntry` / `isPath` / `unquote`）、`readFileSync` / `join` 与 `SETTINGS_FILE_NAME`、`SettingsReader`（含 `get` 兼容读面）及 `readSettingsNamespace` / `settingsRouteNodeOf` / `readDiscoveredCredentialRef` / `CredentialDiscoveryTarget`、`HARNESS_DIRECT_CHANNEL_PROBES` / `HARNESS_SECTION_NAMESPACES`、`collectHarnessRoutes` / `collectHarnessModels`，以及探针依赖上的 `settingsPath` / `readFile` 缝。
  - 保留共享包 `DSH_HOME_DIR_NAME` / `DSH_HOME_ENV` / `resolveDshHome` 原样再导出（组合根数据目录用途；发现本身不再访问任何文件或路径解析）。
  - 降级：settings 缺失 / 抛错 / `describe` 缺失 → 仅返回通道存在性（`baseUrl: null`、无引用、模型为空）；目录方法抛错 → 通道存在但端点与引用缺省；profile 结构不符（非对象、路径非字符串数组）跳过该条目；所有路径均不抛错、不产生明文出口。
- 新增 `packages/dsh-cost-panel/tests/behaviors/harness-providers-catalog.spec.ts`（9 个用例）作为本任务行为证据（RED → GREEN）；按边界未改既有 `tests/**`，2.2 可将该文件并入重写后的 `harness-providers.spec.ts`。
- 未改 `credentials.ts` / `credential-state.ts` / `index.ts` / `routes/**`、未改 `tasks.md`、未创建提交。

## 证据明细

- RED（实现前）：`pnpm exec vitest run tests/behaviors/harness-providers-catalog.spec.ts --maxWorkers=1` → RC=1，`Tests 6 failed | 3 passed (9)`——探针尚无 `credentialRefOf`、通道存在性仍来自设置命名空间/文件回落。
- GREEN（实现后同一 spec）：RC=0，`Tests 9 passed (9)`。
- 包级门禁为预期中间态（红点全部落在 2.1 边界外，承接任务已在票面说明）：
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=2，31 条：`src/behaviors/credentials.ts` 4 条 + `src/index.ts` 1 条（引用被删旧导出，承接 3.1 / 4.1）；`tests/**` 26 条（旧 `parseHarnessSettings` / `readDiscoveredCredentialRef` / `readFile` / `settingsPath` 夹具，承接 2.2 / 3.3）。`harness-providers.ts` 与新增 spec 零错误。
  - `pnpm -C packages/dsh-cost-panel test` → RC=1，`Test Files 10 failed | 76 passed (86)`、`Tests 95 failed | 1782 passed (1877)`；失败文件归属：harness-providers / scheduler-recovery / state-provider-candidates / state-provider-unavailable → 2.2；credentials / credentials-by-channel / credential-chain / provider-credential-source → 3.3；apply / channel-members-e2e（旧 settings 桩驱动装配，需目录桩）→ 4.2 与 2.2。新增 spec 通过。
  - `pnpm -C packages/dsh-cost-panel build` → RC=2，5 条：仅 `credentials.ts`(4) 与 `index.ts`(1)。
- 残留扫描 → RC=1（rg 无匹配即 0 命中）：`settings.yaml` / `redactSecrets: false` / `readFileSync` / `HARNESS_DIRECT_CHANNEL_PROBES` / `HARNESS_SECTION_NAMESPACES` / `parseHarnessSettings` / `SettingsReader` 在 `harness-providers.ts` 全部清零，未保留历史说明注释。
- `pnpm exec oxlint` 两改动文件 → 0 warnings / 0 errors；`git status --short` 仅 `M packages/dsh-cost-panel/src/behaviors/harness-providers.ts` 与 `?? .../harness-providers-catalog.spec.ts`（task-back 两文件另计）。
- 原始输出全文：`.kiro/specs/20261216-cost-panel-provider-credentials/task-back/impl-2.1.log`。
