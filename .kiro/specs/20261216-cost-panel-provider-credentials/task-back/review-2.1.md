---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- VERDICT: APPROVED（边界内、与 design 契约逐项一致；包级红点全部落在下游承接任务）
- 独立核实改动面：仅 `src/behaviors/harness-providers.ts`（+221/−387，568→402 行）+ 新增 `tests/behaviors/harness-providers-catalog.spec.ts`（9 例）；无其它源文件改动、无提交（HEAD 仍 `a9ef3f9a`）
- 机械：oxlint 0/0；7 个旧读取面字面量残留扫描 0 命中；TBD/TODO/密钥 0；新增 spec GREEN 9/9，RED 证据 6 failed/3 passed 有效
- 包级：typecheck RC=2（31 条：credentials.ts 4 / index.ts 1 → 3.1、4.1；tests 26 → 2.2/3.3）、test RC=1（10 文件 95 用例，全部旧夹具/旧导出）、build RC=2（同 5 条）——逐条核对无一落在 2.1 边界内
- 需求覆盖：1.1–1.5、2.5、3.2–3.4、4.4 均有可观察落点；官方直连 origin 与默认回落、其它通道不被 `defaultBaseURL` 改写、模型候选两命名空间、账号/open-design 引用缺省均实测
- 非阻塞：新 spec 未列入 design File Structure Plan（2.2 须并入后删除，避免两套 spec 并存）；目录方法抛错、`describe` 返回非数组两条降级无用例（2.2 补）

## 证据明细

### 1. 独立核实方法（不采信实现者报告）

- 通读新实现全文 `harness-providers.ts:1-402`，并与 `git show HEAD:…/harness-providers.ts` 的旧实现逐段对比（旧 `collectHarnessRoutes` / `collectHarnessBaseUrls` / `collectHarnessModels` / `createHarnessProviderProbe` / `settingsRouteNodeOf` / `readDiscoveredCredentialRef` / YAML 解析面）。
- 读 spec 原文：`requirements.md:17-56`、`design.md:281-357`（HarnessProviderProbe 整节）、`design.md:537-605`（Error Handling / Security）、`design.md:558-598`（Testing Strategy）、`tasks.md:22-31`。
- 读新增 spec 全文 229 行与 1.2 交付的 `tests/stubs/host-services.ts` 导出面（`createLlmCatalogStub` / `createSettingsDescribeStub` / `serviceGetter` / `absentServiceGetter` / `throwingServiceGetter` / `redactSecretsRequests` 均存在）。
- 复跑：本任务 spec、包级 typecheck、包级全量 test、包级 build、oxlint（两改动文件）、残留扫描（指定 7 个字面量）、包 `src/**` 旧读取面扫描。

### 2. 机械检查

| 检查 | 实测 | 结论 |
| --- | --- | --- |
| 残留扫描（`settings.yaml` / `redactSecrets: false` / `readFileSync` / `HARNESS_DIRECT_CHANNEL_PROBES` / `HARNESS_SECTION_NAMESPACES` / `parseHarnessSettings` / `SettingsReader`） | `rg … harness-providers.ts` 无输出、RC=1（0 命中） | CLEAN |
| 同文件另扫 `maskSecret` / `apiKey` | 0 命中（`apiKeyEnv` 不算） | CLEAN |
| TBD/TODO/FIXME/HACK/XXX | 0 命中 | CLEAN |
| 硬编码密钥 | 仅测试夹具占位值 `plain-secret`，且被断言不得进入发现输出 | CLEAN |
| oxlint（两文件，仓内 119 规则） | `Found 0 warnings and 0 errors`，RC=0 | PASS |
| 新增 spec | `vitest run tests/behaviors/harness-providers-catalog.spec.ts --maxWorkers=1` → `Tests 9 passed (9)`，RC=0 | PASS |
| 包级 typecheck | RC=2，31 条（`tests/behaviors/harness-providers.spec.ts` 20、`src/behaviors/credentials.ts` 4、`scheduler-recovery` 3、`state-provider-candidates`/`state-provider-unavailable`/`discovery-convergence` 各 1、`src/index.ts` 1）；`harness-providers.ts` 与新增 spec 0 条 | 见 §5 归属核实 |
| 包级 test | RC=1，`Test Files 10 failed | 76 passed (86)`、`Tests 95 failed | 1782 passed (1877)`；与实现者报告逐数一致 | 见 §5 归属核实 |
| 包级 build | RC=2，仅 `credentials.ts`(4) 与 `index.ts`(1) 的 TS2305 | 见 §5 归属核实 |

### 3. requirements 覆盖（逐条给可观察落点）

| 需求 | 落点 | 实测证据 |
| --- | --- | --- |
| 1.1 存在性以宿主目录为准、不写死命名空间 | `providerIdsOf`（`:117-135`）只读 `listProviders()`；`configurableIndexOf`（`:142-163`）只用于定位设置 | 新 spec「通道存在性只来自 listProviders…」；「通道集合字典序去重；目录缺失时仍保留通道存在性」 |
| 1.2 增删改名下次刷新跟随 | `refreshActive` 每次重算 `current` 与 `references`，无负缓存 | 同上用例（providers 列表变化即结果变化）；删除/恢复用例按票面归 2.2 |
| 1.3 按 provider 自己的命名空间/路径读端点与引用 | `profileOf`（`:186-198`）沿 `settingsNs` + `settingsPath` 逐层取值 | 用例用非默认命名空间 `custom-llm` 与 `providers.<id>` 路径分别验证 |
| 1.4 不再以旧配置文件为来源或回退 | 旧 YAML 面（`parseHarnessSettings` / `scanSettings` / `SETTINGS_FILE_NAME` / `readFileSync` / `join`）已整体删除；本模块无文件访问 | 残留扫描 0 命中；文件内仅 `export { DSH_HOME_… }` 再导出（`:8,:42`），无读取用途 |
| 1.5 只读非敏感字段、显式脱敏 | `describeSettings`（`:166-174`）恒传 `{ redactSecrets: true }`；仅取 `apiKeyEnv`（`:217-221`）与 `baseURL`（`:210-214`） | 用例断言 `redactSecretsRequests === [true]` 且序列化发现结果不含夹具明文 |
| 2.5 环境凭据引用名按非敏感处理、不校验为密钥 | 引用名只做语法校验与 trim，不校验存在性、不取值 | 用例 `credentialRefOf('my-router') === 'CUSTOM_LLM_KEY'`、非法名不收录 |
| 3.2 目录变化驱动同一份发现 | 单次 `refreshActive` 产出 `activeRoutes` / `activeChannels` / `baseUrl` / `references` 同一快照；下游用 `isChannelDiscovered` 派生损坏态 | `toActiveProviders`（`:319-334`）同源同序；消费方票面归 2.2/4.2 |
| 3.3 服务后到可恢复 | `serviceOf`（`:107-114`）每次调用现取 getter，无“曾不可用”缓存 | `llm` 缺失/抛错 → 空发现；`settings` 缺失/抛错 → 仅通道存在性；恢复用例归 2.2/4.2 但实现侧无固化 |
| 3.4 服务缺席可观测降级、不抛不泄露 | 所有入口 try/catch；`listProviders`/`describe` 非数组、结构不符均归一为空集合 | 新 spec 最后两例逐项断言 `{ activeRoutes, activeChannels, models }` 的降级值与 `credentialRefOf === null` |
| 4.4 端点/地址同源口径不变 | `baseUrlOf`（`:210-214`）：官方直连读自身 `baseURL` 的 origin、缺失/非法回落默认 origin；其余通道只认自身配置，未配置为 `null`，不用目录 `defaultBaseURL` | 用例：官方 `https://api.deepseek.com`、`opencode-go` 为 `null`（桩故意给 `defaultBaseURL`）、官方缺失回落默认 |

### 4. design 一致性

- 结构面与 `design.md:305-348` 逐字段一致：`LlmProviderInfoLike` / `LlmConfigurableProviderLike` / `LlmCatalogSeam` / `SettingsDescriptorLike`（含 `secrets`）/ `SettingsDescribeSeam` / `HarnessProviderProbeDeps` 均为本地最小镜像，未引入宿主 llm/settings/credentials 包依赖，无新增 package 依赖。
- 探针接口与 `design.md:343-348` 逐方法一致（新增 `credentialRefOf` / `credentialRefs`）；不变量核对：`activeChannels` 与 `activeRoutes` 同源同序；元素仍为 `{ id, baseUrl, account }`；`models` 不含凭据片段；`credentialRefs` 已排除账号类与 `open-design`（`:383`）。
- `design.md:354-357` Implementation Notes 逐项落地：YAML 解析面、`SettingsReader.get`、`describeRedactSecrets` 选项、`settingsPath`/`readFile` 依赖缝均已删除；`settingsPath` 非法 / `settingsNs` 缺失 / profile 非对象一律跳过不抛；目标字段非字符串视为未配置。
- 降级语义与 `design.md:541-546` 一致：`llm` 缺失 → 空发现；`settings` 缺失 → 通道存在但端点/引用/模型为空；凭据引用非法不收集；任何方法抛错不外溢。
- 安全面与 `design.md:600-605` 一致：唯一设置读数入口显式脱敏；无本地掩码、无密钥读取、无日志输出；`resolveDshHome` 仅作再导出（`design.md:355` 允许 index.ts 数据目录用途）。
- 端点兼容口径与 `design.md:292` 一致，且未使用目录 `defaultBaseURL` 改写其它通道——已由用例反向守护（桩给了 `defaultBaseURL` 仍要求 `null`）。

### 5. 边界审计与红色归属核实

- 改动面：`git status --porcelain` 仅 `M …/harness-providers.ts`、`?? …/harness-providers-catalog.spec.ts`、`?? task-back/impl-2.1.md`；未改 `credentials.ts` / `credential-state.ts` / `index.ts` / `routes/**` / `tasks.md`，未提交。属 `_Boundary: HarnessProviderProbe_`。
- 被删导出的消费方逐一核实：`credentials.ts:9-12`（`readDiscoveredCredentialRef` / `settingsRouteNodeOf` / `CredentialDiscoveryTarget` / `SettingsReader`）→ 3.1；`index.ts:12`（`SettingsReader`）→ 4.1；旧测试文件的 `parseHarnessSettings` / `readFile` / `settingsPath` / `collectHarnessModels` 夹具 → 2.2 / 3.3。全部落在票面写明由后续任务承接的文件。
- 失败用例根因抽检：`apply.spec.ts:75,318,510,676` 仍在用 `settings.get` 形桩并写 `settings.yaml` 夹具；`channel-members-e2e.spec.ts:279` 候选为空源于同一旧桩；`credential-chain.spec.ts:198` 零请求源于 `credentials.ts` 旧解析链未迁移。均非 2.1 逻辑缺陷。
- 未发现跨边界隐藏依赖：探针不计算 `masked` / `configured`、不订阅事件、不接触 AMR、不改候选与损坏判据；新读取面只在探针内部，未把下游语义上推。

### 6. 非阻塞项（不阻断本次接受，转后续任务）

1. **[Suggestion]** 新增 `tests/behaviors/harness-providers-catalog.spec.ts` 不在 `design.md:133-147` 的 File Structure Plan 内（该计划只列 `harness-providers.spec.ts` 的重写）。作为 2.1 的 RED/GREEN 证据合理，但 2.2 必须把它并入重写后的 `harness-providers.spec.ts` 并删除，否则同一模块长期并存两套发现用例。
2. **[Suggestion]** 实现者声称的「目录方法抛错 → 通道存在但端点/引用缺省」与新 spec 覆盖不齐：`createLlmCatalogStub` 已支持 `throwOn: ['listConfigurableProviders']`，但 9 例中只测了 `omit` 与 `listProviders` 抛错；`describe` 返回非数组同样无用例。2.2 补齐。
3. **[FYI]** `src/index.ts:145,324` 注释仍写 `settings.yaml` 回落、`src/index.ts:12` 仍引用已删除的 `SettingsReader`——属 4.1 承接面，非 2.1 残留；2.1 边界内扫描 0 命中。
4. **[FYI]** 模块级函数 `credentialRefOf(profile)`（`:217`）与探针方法 `credentialRefOf(channelId)`（`:395`）同名，靠作用域区分，读代码易混；无功能影响。
5. **[FYI]** 当 `listProviders()` 返回空集合时早期返回会把 `models` 一并清空（`:367-371`）；与 `design.md:295`「llm 缺失 → 空发现」口径一致，但 2.2/4.2 若断言「settings 可用即应有模型候选」会与本实现冲突，须按 design 口径写。

### 7. 结论

实现者的 STATUS 报告与真实 diff、文件内容、命令实测逐项吻合；发现来源已彻底切到宿主目录与显式脱敏投影，旧读取面在边界内清零，端点为兼容口径、引用映射排除账号与 Open Design，降级路径可观测且不抛不泄露。包级 typecheck/test/build 的红点经逐条归属核实全部在 2.1 边界外、由 2.2/3.3/4.1/4.2 承接（依据 `docs/规范维护.md` §6.4），不构成 2.1 的驳回理由。非阻塞建议已转给后续任务，判 APPROVED。
