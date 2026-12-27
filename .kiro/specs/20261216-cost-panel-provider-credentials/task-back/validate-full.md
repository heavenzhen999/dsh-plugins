# 特性级校验报告

特征：`20261216-cost-panel-provider-credentials` ｜ 校验范围：tasks.md 全部任务 1.1–6.3（2026-12-18 收尾复验补齐运行时冒烟）
证据：`task-back/verify-full.md` ｜ 原始日志：`task-back/verify-full.log`（功能面证据 HEAD=25ba132f）｜ 收尾复验：HEAD=bac4f6fc，`pnpm check:all` RC=0（9/9），`pnpm smoke` RC=0（`task-back/verify-full-smoke.log`）

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all`，RC=0；9/9 段绿；本包 85 文件 / 1903 用例全过）
  - TBD/TODO grep: CLEAN（本 feature 边界文件内 1 处命中，是 `docs/limits/cost-panel.md` 里引用 `docs/todo/…` 路径，不是残留标记）
  - Secrets grep: CLEAN（9 处命中全是测试占位值：`placeholderSecret(...)` 与 `sk-live-abcdef123456` / `sk-leak` / `sk-instance-a-…` 一类明显假值，用于断言不泄露；无真实密钥、无环境变量外的硬编码凭据）
  - Smoke boot: PASS（2026-12-18 收尾复验：HEAD bac4f6fc，`pnpm smoke` RC=0；8 个 bundle 包真 boot、零未激活条目、根路径 HTTP 303；原始输出 `task-back/verify-full-smoke.log`）
- INTEGRATION:
  - Cross-task contracts: PASS —— 发现面输出 `HarnessDiscovery` 形状未变；`credentialRefOf` / `credentialRefs` 由探针单点产出，被 resolver、投影器与组合根三处消费，无第二份通道→引用映射；`/state` 凭据表按 `normalizeChannelId` 归一后单表解析（`state.ts:208-221`），候选与说明行同一次遍历分流。
  - Shared state consistency: PASS —— `/state` 一次组装只取一份 `getActive()` 快照（`state.ts:203-204`），损坏态、候选、说明行、`activeChannels` 同源；`credentialState.refresh` 与余额取数共用同一探针引用。
  - Boundary audit: PASS —— `credentials/reference-updated` 只在组合根接线（`index.ts:207-239`：按当前引用集合过滤、`queueMicrotask` 合并、异常吞掉、`ctx.effect` 卸载时丢弃已排队刷新），未把刷新职责漏进 behaviors；`withSecret` 明文只在取数回调（`balance/registry.ts:53`）出现；无 storage-domain 职责（实例/路由持久化）越界；共享包 `dsh-plugin-shared` 零改动；`inject` 集合仍为 `webServer/tools/sessionQuery`，新服务全部走惰性 `ctx.get`。
- COVERAGE:
  - Requirements mapped: 24/24 需求条款（1.1–1.5、2.1–2.6、3.1–3.4、4.1–4.6、5.1–5.3）均有实现位与测试位，见下表
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 轻微、可接受 —— 除设计 File Structure Plan 列出的文件外，另有三个文件只改注释：`src/behaviors/quota.ts`、`src/routes/shared/route-face.ts`、`src/shared/types.ts`（均为删除旧 "settings.yaml/本地 maskSecret" 口径的注释收口，属 5.1 残留清理范围，无行为变更）
  - Dependency direction: 无违规 —— behaviors 不 import routes；client 不 import 宿主服务面；`index.ts` 只做惰性接线，不反向依赖 routes 实现
  - File Structure Plan vs actual: 一致 —— `src/{index.ts,behaviors/{harness-providers,credentials,credential-state,amr-config}.ts,routes/state.ts,shared/protocol.ts}`、`tests/stubs/host-services.ts`（新增）、`tests/behaviors/{harness-providers,credentials,credential-chain,credentials-by-channel,provider-credential-source,apply,scheduler-recovery,discovery-convergence}.spec.ts`、`docs/limits/cost-panel.md`、`docs/standards/2-common-能力降级.md`（仅 `cost-panel-llm` 等本包数据行）、五处版本点位均按计划落位
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A（收尾复验已补齐运行时冒烟，无上游失败项）
- BLOCKED_TASKS: 无 `_Blocked:_` 任务；tasks.md 全部任务 1.1–6.3 已勾选，`## Implementation Notes` 节不存在
- REMEDIATION: 无（GO）。运行时冒烟已由 2026-12-18 收尾复验补齐（`pnpm smoke` RC=0）；其余要件沿用原证据。

## 未满足需求 ID

无（0 条）。

## 需求 → 实现位 / 测试位矩阵（24/24）

| 需求 | 实现位 | 测试位 |
| --- | --- | --- |
| 1.1 | `behaviors/harness-providers.ts:362-389`（`listProviders()` 定存在集合） | `harness-providers.spec.ts:106,126` |
| 1.2 | 同上：`refreshActive()` 每轮重读，无静态缓存 | `harness-providers.spec.ts:106`；`apply.spec.ts:960` |
| 1.3 | `harness-providers.ts:184-196`（`profileOf` 按 `settingsNs/settingsPath`）+ `371-384` | `harness-providers.spec.ts:162,179,195,214,228` |
| 1.4 | 发现模块已无文件读取（`describeSettings` 只走设置服务） | `harness-providers.spec.ts:303`（旧配置文件在场结果不变） |
| 1.5 | `harness-providers.ts:164-172`（恒 `{ redactSecrets: true }`，只读 `apiKeyEnv`/`baseURL`/模型配置） | `harness-providers.spec.ts:247,261,282`；`apply.spec.ts:1128` |
| 2.1 | `credentials.ts:118-132,162-167`（`resolveViaHost` + `credentialRefOf`） | `credentials.spec.ts`；`credentials-by-channel.spec.ts:37,64,81` |
| 2.2 | `credential-state.ts:94-113`（四项逐项透传 `describe`） | `provider-credential-source.spec.ts:83,96,108,116,126` |
| 2.3 | `credential-state.ts:97-103,123-141`（缺失/未配置/抛错 → `UNCONFIGURED_CREDENTIAL_STATE`） | `provider-credential-source.spec.ts:146,157,163,169,183` |
| 2.4 | `credentials.ts:153-158,163`（`amrOnly`）；`credential-state.ts:83-92` | `credentials-by-channel.spec.ts:108,128,154`；`provider-credential-source.spec.ts:237,253` |
| 2.5 | `harness-providers.ts:198-219`（`apiKeyEnv` 当非敏感字符串读，非法名不收录） | `harness-providers.spec.ts:261,282,592` |
| 2.6 | `credentials.ts:207-209`（明文仅在 `withSecret` 回调）；`balance/registry.ts:53` | `credentials-by-channel.spec.ts:183`；`provider-credential-source.spec.ts:267,285`；`apply.spec.ts:1128` |
| 3.1 | `index.ts:207-239`（`ctx.on` + 合并 `refreshNow`） | `apply.spec.ts:840,876,900` |
| 3.2 | `routes/state.ts:203-240` + 探针单快照 | `discovery-convergence.spec.ts:138,159`；`state-provider-candidates.spec.ts:194,203`；`state-provider-unavailable.spec.ts:181,194` |
| 3.3 | `index.ts:120-145`（三服务惰性 getter）；`credentials.ts:175-186`（一次性就绪） | `harness-providers.spec.ts:508,568`；`provider-credential-source.spec.ts:350`；`apply.spec.ts:960` |
| 3.4 | 各缝 `try/catch` 降级（探针/解析器/投影器/事件回调） | `harness-providers.spec.ts:483,522,536,559`；`apply.spec.ts:731,928` |
| 4.1 | `routes/state.ts:61-128`（`buildCandidates` 判据未变） | `state-provider-candidates.spec.ts:140,161` |
| 4.2 | `routes/state.ts:225-240`（同一次遍历互补互斥） | `state-provider-unavailable.spec.ts:170,181,194` |
| 4.3 | `harness-providers.ts:284-294`（`isInstanceDiscovered`）+ `state.ts` 损坏态同源 | `scheduler-recovery.spec.ts:122,168`；`state-instances.spec.ts` |
| 4.4 | `harness-providers.ts:208-212`（`baseUrlOf` + 官方直连 origin 回落），计费端点仍取 `billing-base` | `harness-providers.spec.ts:332,351,361,376,393` |
| 4.5 | `shared/protocol.ts`（字段集不变，仅注释）；`routes/shared/route-face.ts` 注释 | `apply.spec.ts:1012`；client 既有测试（check:all 内未改断言） |
| 4.6 | `harness-providers.ts:289-294`（损坏判据只查 `activeChannels`） | `harness-providers.spec.ts:732`；`apply.spec.ts:295` |
| 5.1 | `docs/limits/cost-panel.md:61` 等条目改写为 rc.2 事实 | `check:repo` 的 docs 段（check:all RC=0） |
| 5.2 | `tests/stubs/host-services.ts`（新桩工厂） | `stubs/host-services.spec.ts`（18 用例）；`harness-providers.spec.ts:483` 等 `// degrade:` 标记 |
| 5.3 | `package.json`=0.17.0、`src/version.ts:11`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md` 五处一致；共享包零改动 | `tests/version.spec.ts`（check:all 内通过） |

## 跨任务一致性复核（实现 / 测试 / 文档三处）

- **发现来源**：实现只认 `ctx.llm` 目录 + 脱敏投影；`docs/limits/cost-panel.md:61` 与 README 同口径；测试以 `custom-llm` 等非默认命名空间驱动 —— 三处无矛盾。
- **凭据来源**：实现 `credentialRefOf` 是唯一映射源（账号类 / `open-design` 恒 `null`）；测试 `credentials-by-channel.spec.ts:92,108` 钉住；设计 Traceability 2.1/2.4 一致。
- **掩码真源**：实现 `masked` 只取宿主 `describe.masked`，无本地算法；`protocol.ts` 注释与 `route-face.ts` 注释均改为「宿主给出」；测试 `provider-credential-source.spec.ts:126,285` 反证不自行补掩码。
- **降级登记**：`docs/standards/2-common-能力降级.md:66` 的 `cost-panel-llm` 行指向 `index.ts` 的 `ctx.get('llm')` 与 `harness-providers.spec.ts`，测试里 `// degrade: cost-panel-llm` 标记齐备（`check:repo` 段绿）。

## 残留与红线抽查

- `maskSecret` / `redactSecrets: false`：全包零命中（已删除）。
- `settings.yaml`：仅 `harness-providers.spec.ts:303` 作为「旧文件在场也不影响」的负例存在，符合设计 Testing Strategy。
- `readFileSync` 残留仅在 `amr-config.ts`（Open Design 本地档案例外）、`balance-cache.ts`（余额缓存）与测试读自身源码处，无配置文件发现路径。
- 明文出口：`resolve` 返回值不含 `value`；`/state` 投影与 `/route` 不承载明文（测试 `apply.spec.ts:1128`、`provider-credential-source.spec.ts:267,285`）。
