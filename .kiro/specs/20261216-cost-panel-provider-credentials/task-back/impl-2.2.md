STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md

## 变更摘要

- `packages/dsh-cost-panel/tests/behaviors/harness-providers.spec.ts`：整体重写为「目录桩 + 脱敏设置桩」驱动（39 例）。旧解析面（`parseHarnessSettings` / `readDiscoveredCredentialRef` / `collectHarnessModels` / `readFile` / `settingsPath` 依赖、YAML 夹具）全部移除，改为 `createLlmCatalogStub` / `createSettingsDescribeStub` / `serviceGetter` 等桩工厂装配 `HarnessProviderProbeDeps`。覆盖：目录新增/改名/移除跟随、乱序去重、目录结构异常；按 provider 自身 `settingsNs`+`settingsPath` 取值（含非默认 `custom-llm` 命名空间、根路径条目、同命名空间多通道隔离、条目缺 `settingsNs`/路径非法时跳过但保留通道）；`describe` 恒以 `{ redactSecrets: true }` 请求（断言桩记录 `redactSecretsRequests === [true, true]`）且只读 `apiKeyEnv`/`baseURL`、明文不进入任何出口（含描述符保留 `apiKey` 的对照用例）；旧配置文件存在时结果不受影响（临时目录落盘 `settings.yaml`，不读内容、不参与发现）；端点语义（一般通道读自己的 `baseURL`、未配为 `null` 且不被目录 `defaultBaseURL` 改写、官方直连取 origin、缺失/非法回落 `https://api.deepseek.com`、`trim` 与变更跟随）；模型候选（两个全局命名空间、半对不成对、provider 命名空间不产候选、去重排序、无凭据片段）；降级（`llm` 缺失用例带 `// degrade: cost-panel-llm`，`settings` 缺失用例带 `// degrade: cost-panel-settings`；getter 抛错、`listProviders`/`describe` 抛错、`describe` 方法缺失、`describe` 非数组、目录延迟/设置延迟挂载恢复）；凭据引用映射（合法自定义名收录、非法名不收录、两端空白 trim、非字符串读作未配置、`deepseek-account` 与 `open-design` 为 `null` 且仍在发现集合内、`credentialRefs` 去重排序与通道移除后消失）；快照副本隔离；判据钉值（`ACCOUNT_CHANNEL_IDS`、账号判据、`isChannelDiscovered`/`isInstanceDiscovered`、`toModelCandidates`）。
- `packages/dsh-cost-panel/tests/behaviors/harness-providers-catalog.spec.ts`：内容已并入上述文件后删除（目录驱动、脱敏选项、origin 口径、模型候选、引用映射、通道去重、两类服务缺席共 9 例均有等价或加强用例）。
- `packages/dsh-cost-panel/tests/behaviors/scheduler-recovery.spec.ts`：`settings.yaml` 假磁盘驱动改为目录桩可变外壳驱动（切换 provider 集合 = 新目录桩）；三例断言口径不变（损坏态 `disabled` + `fetchedAt: 0` + 零请求、退避封顶 1 小时后放回即刻取数、恢复全过程零写配置且实例引用不变），「每轮重读发现」改以目录 getter 计数 `reads() >= 3` 钉住。
- `packages/dsh-cost-panel/tests/behaviors/discovery-convergence.spec.ts`：探针替身补齐 `credentialRefOf` / `credentialRefs` 转发（组合根接入 `llm` 读取口后仍可用；当前两例行为不变，仍为绿）。
- 未改生产源码、未改 `tasks.md`、未创建提交；文件面 = 上述 3 个测试文件 + `task-back/impl-2.2.*`。

## 证据明细

- 定向命令（`pnpm -C packages/dsh-cost-panel exec vitest run <三文件>`）：`Test Files 3 passed (3)` / `Tests 44 passed (44)`，**RC=0**。改前基线同命令为 `44 failed | 25 passed`（4 文件，其中 2 文件红），重写后转绿。
- 残留扫描（三个目标文件，`settings.yaml|redactSecrets: false|maskSecret|parseHarnessSettings`）：仅 1 处命中——`harness-providers.spec.ts:306` 的临时旧配置文件路径，即任务原文允许的「造临时文件、不读内容」用例；`redactSecrets: false` / `maskSecret` / `parseHarnessSettings` 零命中，`llm` 侧用例只以 `{ redactSecrets: true }` 请求设置。
- 边界外红点（精确记录与承接）：
  - `pnpm -C packages/dsh-cost-panel typecheck` **RC=2**，7 条错误，均不在本任务文件内：`src/behaviors/credentials.ts`(9,10,11,12) 仍 import 已删除的 `readDiscoveredCredentialRef` / `settingsRouteNodeOf` / `CredentialDiscoveryTarget` / `SettingsReader` → 承接 **3.1**；`src/index.ts:12` 仍 import `SettingsReader` → 承接 **4.1**；`tests/routes/state-provider-candidates.spec.ts:13`、`state-provider-unavailable.spec.ts:13` 仍 import `parseHarnessSettings` → 承接 **5.1**。
  - `pnpm -C packages/dsh-cost-panel test` **RC=1**，`8 failed | 77 passed (85)`、`51 failed | 1801 passed (1852)`；失败文件与承接：`provider-credential-source.spec.ts`(21)、`credentials.spec.ts`(12)、`credentials-by-channel.spec.ts`(7)、`credential-chain.spec.ts`(5) → **3.3**（凭据链仍走已删的旧读面，根因 3.1）；`apply.spec.ts`(3)、`channel-members-e2e.spec.ts`(3) → **4.1**（`src/index.ts:146` 尚未以 `llm` 读取口装配探针，发现为空）+ **4.2/5.1**（两文件夹具未注册 `llm` 目录桩）；`routes/state-provider-candidates.spec.ts`、`state-provider-unavailable.spec.ts` 文件级 import 失败 → **5.1**。本任务三个文件在同一轮全包运行中全绿。
- 原始命令输出全部落盘：`task-back/impl-2.2.log`（定向 / 全包 / typecheck / 残留扫描四段，含各段退出码）。
