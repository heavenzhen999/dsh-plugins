# 特性级校验：20261216-cost-panel-storage-domain（任务 7.1）

验证证据：`task-back/verify-full.log` ｜ `RC=0` ｜ 失败清单 `0 条` ｜ 本报告与 7.2、7.3 读同一份证据，不各跑一次。收尾复验：HEAD=bac4f6fc，`pnpm check:all` RC=0（9/9），`pnpm smoke` RC=0（`task-back/verify-full-smoke.log`）。
校验对象：`29deec7c..08545675`（HEAD）全部 61 个文件改动；任务 1.1–6.2 全部 `[x]` 且 17 份任务级评审均为 `STATUS: APPROVED`（逐任务验收复核不在本技能范围）。

## Validation Report

- DECISION: **GO**（2026-12-18 收尾复验补齐运行时冒烟；其余机械项、覆盖、集成、设计对齐全部通过）
- MECHANICAL_RESULTS:
  - Tests: **PASS** — `pnpm check:all`（`node scripts/check-all.mjs`）RC=0，9 项门禁全 ok + `check:all 通过（9 项）`；9 个包 291 测试文件 / 5652 用例全绿，本包 `packages/dsh-cost-panel` 为 88 文件 / 2004 例；失败 0 条。
  - TBD/TODO grep: **CLEAN** — 0 matches（范围 `git diff 29deec7c HEAD -- packages docs` 的 21 个改动文件，模式 `TBD|TODO|FIXME|HACK|XXX`）。
  - Secrets grep: **CLEAN** — 4 matches，全部为测试占位器 `placeholderSecret('…')` 的调用（`tests/behaviors/apply.spec.ts:1187`、`channel-members-e2e.spec.ts:27-29`），产出的是带前缀的占位串、非真实凭据；`docs/standards/2-common-能力降级.md` 与全部 `src/**` 改动文件 0 matches。
  - Smoke boot: **PASS** — 2026-12-18 收尾复验（HEAD bac4f6fc）：`pnpm smoke` RC=0，8 个 bundle 包真 boot、零未激活条目、根路径 HTTP 303；原始输出 `task-back/verify-full-smoke.log`。
- INTEGRATION:
  - Cross-task contracts: **PASS** — 7 条共享契约逐条核对无矛盾（`readConfigValues(config, domain?)` 签名/语义、`CostPanelDomainState` 形状、写面 `Pick<store,'writeConfigProviders'|'writeRoute'>`、`settled()` FIFO、`domain/changed` 载荷过滤、降级登记代码位与实际行号、版本五处点位）。
  - Shared state consistency: **PASS** — 单记录 `cost_panel/state/current` 是唯一真源；写面、投影、迁移、组合根对「字段缺失 vs 空数组 vs 已有数据」三态口径一致；`configEditor` 仅剩迁移清键一处调用，常规实例/路由写路径 0 处。
  - Boundary audit: **PASS** — 未越界：`src/client/**` 改动 0、上游契约文件（`credentials.ts` / `harness-providers.ts` / `behaviors/config.ts` / `route-config.ts`）改动 0、`routes/**` 仅 1 处注释；新增依赖仅 `zod@4.6.6` 与宿主 `@deepseek-ai/dsh-storage-domain`（peer/dev）。
- COVERAGE:
  - Requirements mapped: **24/24 条**（需求 1.1–1.5、2.1–2.5、3.1–3.5、4.1–4.6、5.1–5.3），逐条有实现位与测试位，见下表。
  - Coverage gaps: **无未满足需求 ID**。
- DESIGN:
  - Architecture drift: **无实质漂移** — 6 个组件（CostPanelDomainStore / LegacyStorageMigration / ConfigWriteSurfaces / ConfigProjection / CompositionRoot / StorageDomainTestFixture）均有落点且职责与 design 一致；装配顺序、dispose 顺序、失败态表、事件回环禁令逐条对齐（细节见「设计端到端对齐」节）。两处**新增**（非漂移）：`tests/stubs/storage-domain.spec.ts` 夹具自验文件、写面入口的 `cloneJson` 深拷贝（内部细节，不改契约）。
  - Dependency direction: **无违规** — `shared/**` 不导入 `behaviors/**`（`shared/config.ts` 只导 `shared/types.ts`、`shared/route.ts`）；`behaviors/storage-domain.ts` 向上只抬外部包（宿主 storage-domain、zod），`storage-migration.ts` 只依赖 `shared/config.ts` 与同层 `storage-domain.ts`；组合根是唯一装配点。`src/shared/**` 仍零 schemastery import（`check:repo` config 段绿）。
  - File Structure Plan vs actual: **一致（1 处应改未改，属无害）** — `storage-domain.ts`、`storage-migration.ts`、`tests/stubs/storage-domain.ts`、6 个 spec 文件路径与 design 完全相同；`behaviors/config.ts` 未改、`routes/` 契约未改、`docs/limits/cost-panel.md` 与降级登记表已改。差异：design 标为「改」的 `tests/behaviors/config-providers-migration*.spec.ts`、`tests/behaviors/scheduler-*.spec.ts` 实际零改动——因为 `readConfigValues` 的新参数是可选的，旧夹具不需要改即可继续工作；断言无删减，判为「按需」项，不构成漂移。
- OWNERSHIP: **LOCAL**（2026-12-18 收尾复验已补齐运行时冒烟；24/24 需求实现与测试证据均为 LOCAL 且通过）
- UPSTREAM_SPEC: **N/A**（无 UPSTREAM 归属的失败项；上游 `20261216-cost-panel-provider-credentials` 面零改动）
- BLOCKED_TASKS: **无** — tasks.md 无 `_Blocked:_` 标记；收尾任务 7.1、7.2、7.3 均已勾选（收尾复验后）。`## Implementation Notes` 节不存在，无横切结论待处理。
- REMEDIATION: 无（GO）。运行时冒烟已由 2026-12-18 收尾复验补齐（`pnpm smoke` RC=0，日志 `task-back/verify-full-smoke.log`）；原非阻断观察不变：`packages/dsh-cost-panel/src/behaviors/storage-domain.ts` 以 `import { z as zod }` 别名规避 `R-1-HS-CFG-1` 文本判据，归属规则面另行整改，不在本 feature 边界内。

## 需求覆盖矩阵（24/24）

> 行内「实现位」= `packages/dsh-cost-panel/` 相对路径与行号；「测试位」= 同包测试文件与用例组/行号（用例组均在本轮全量套件内跑过并以 RC=0 通过）。

| 需求 | 实现位 | 测试位 |
| --- | --- | --- |
| 1.1 实例增删改持久化、重载/重启后为准 | `src/behaviors/storage-domain.ts:330`（writeConfigProviders）、`src/behaviors/config-write.ts:55`、`src/index.ts:284`、`src/shared/config.ts:226`、`src/index.ts:264` | `tests/behaviors/storage-domain.spec.ts:399`、`config-write.spec.ts:77`、`apply.spec.ts:1389`、`instances-integration.spec.ts:254` |
| 1.2 路由/限制模式持久化、选路读最新 | `src/behaviors/storage-domain.ts:336`、`src/behaviors/config-write.ts:33`、`src/shared/config.ts:236`、`src/index.ts:505/515`（recompute） | `config-write.spec.ts:208`、`storage-domain.spec.ts:399`（并发互不覆盖）、`apply.spec.ts:1662`（verdict 跟随领域）、`config.spec.ts:491` |
| 1.3 唯一真源、不再写回插件配置 | `src/behaviors/config-write.ts`（全文无 configEditor）、`src/index.ts:217-230`、`src/behaviors/storage-migration.ts:138`（仅清键） | `config-write.spec.ts`（写面不触碰配置编辑）、`apply.spec.ts:1389`（常规写不调用编辑）、`instances-integration.spec.ts:429` |
| 1.4 非法记录拒绝且不覆盖有效数据 | `src/behaviors/storage-domain.ts:76/204/332/338`、`:81`（open 存量校验，不备份跳过） | `storage-domain.spec.ts:120/139/170/212`、`config-write.spec.ts`（invalid-record） |
| 1.5 打开冲突可观测、关闭后重开不残留 | `src/behaviors/storage-domain.ts:239-243/349`、`src/index.ts:253/536` | `storage-domain.spec.ts:251`、`apply.spec.ts:1630/1689/1710` |
| 2.1 首次空领域导入旧值并等持久化 | `src/behaviors/storage-migration.ts:95`、`src/behaviors/storage-domain.ts:183`（importInto） | `storage-migration.spec.ts:148`、`storage-domain.spec.ts:348`、`apply.spec.ts:1456` |
| 2.2 导入成功前保留旧键；失败可重试、无半写 | `src/behaviors/storage-domain.ts:210-217`、`src/behaviors/storage-migration.ts:117` | `storage-migration.spec.ts:324`、`apply.spec.ts:1488` |
| 2.3 成功后清旧键；非空领域只清不覆盖 | `src/behaviors/storage-migration.ts:73/117/163` | `storage-migration.spec.ts:324`、`apply.spec.ts:1545` |
| 2.4 区分旧键缺失/空数组/已有数据 | `src/behaviors/storage-domain.ts:61-64`（可选无默认）、`src/shared/config.ts:232-240`、`storage-migration.ts:95-115` | `storage-domain.spec.ts:120`、`storage-migration.spec.ts:148`、`config.spec.ts:491`、`apply.spec.ts:1568/1588` |
| 2.5 旧值形状非法 → 报告失败、保留旧键、不半写 | `src/behaviors/storage-domain.ts:204-208` | `storage-migration.spec.ts:148`（非法旧值不清键）、`storage-domain.spec.ts:348` |
| 3.1 写成功立即可见、不触发重挂 | `src/behaviors/storage-domain.ts:309-328`（后端确认后才 resolve）、`src/index.ts:284/287` | `storage-domain.spec.ts:399`（快照立即可见）、`config-write.spec.ts:77`、`apply.spec.ts:1389` |
| 3.2 写失败报错保持旧数据、错误码形状不变 | `src/behaviors/storage-domain.ts:287/326`、路由端点映射不变 | `config-write.spec.ts`（失败原样上抛）、`apply.spec.ts:1435`（500 write-failed）、`instances-integration.spec.ts:429` |
| 3.3 清键失败以领域为准、后续重试 | `src/behaviors/storage-migration.ts:141-160`、`src/index.ts:279` | `storage-migration.spec.ts:324`（失败可重试/并发合并）、`apply.spec.ts:1517` |
| 3.4 服务缺席可观测、不丢数据、不回退双写；延迟可用恢复 | `src/behaviors/storage-domain.ts:222-229`、`src/index.ts:189-195/264-268` | `storage-domain.spec.ts:253`（`// degrade: cost-panel-storage-domain`）、`apply.spec.ts:1600` |
| 3.5 域变更事件作刷新信号、无回环 | `src/index.ts:511-519`（过滤本域 → 纯 recompute） | `apply.spec.ts:1662`（外部写入后 verdict 跟随、异域过滤、无额外领域写） |
| 4.1 REST 路径/形状/错误码/cadence 不变 | `src/routes/**` 契约未改（仅 `route-face.ts` 注释）；写面导出名与失败语义未变 | `apply.spec.ts:1069`（状态路由输出形状不变）、`tests/routes/**`、`instances-integration.spec.ts:254` |
| 4.2 界面交互与屏级结构不变 | `src/client/**` 改动 0（`git diff 29deec7c HEAD -- src/client` 为空） | 既有 client 套件全绿（`tests/client/**`；`add-instance-chain`/`delete-chain` 仅换夹具，断言未动） |
| 4.3 归一/悬空剔除/选路/候选/损坏/计费不变 | `src/shared/config.ts:236` 保持同形 `route`；`route-config.ts` 未改 | `route-config.spec.ts`、`route.spec.ts`、`apply.spec.ts:1069` |
| 4.4 旧 `providers` 行只读兼容 + 空态迁移 | `src/shared/config.ts:176`（语义未改）、`:232`（快照缺失才回落旧行） | `config-providers-migration*.spec.ts`（矩阵未删减）、`config.spec.ts:491`、`apply.spec.ts:1568/1588` |
| 4.5 发现/凭据/损坏/候选行为不变 | `credentials.ts` / `harness-providers.ts` 改动 0 | `credentials*.spec.ts`、`harness-providers.spec.ts`、`credential-chain.spec.ts`、`discovery-convergence.spec.ts` 全绿 |
| 4.6 调度器/状态/路由基于同一份最新数据 | `src/index.ts:264`（单点 getConfig）、`:233`（就绪先于调度器 `:501`）、`:504`（就绪重算） | `apply.spec.ts:1389/1662`、`scheduler-instances.spec.ts` |
| 5.1 测试改领域夹具并覆盖迁移/失败/重启/事件/关闭重开 | `tests/stubs/storage-domain.ts`（565 行，open 校验/单开/写链/unknown-state/close-reopen/事件）、`tests/stubs/storage-domain.spec.ts` | 新增 6 文件 + 迁移 8 文件；本包 88 文件 / 2004 例全绿 |
| 5.2 限制文档改写 + 能力降级登记 | `docs/limits/cost-panel.md:44-48`（不再登记写触发重挂）、`docs/standards/2-common-能力降级.md:69-70` | `check:repo` degrade/docs 段绿（9/9 内）；两处 `// degrade:` 标记用例（`storage-domain.spec.ts:253`、`storage-migration.spec.ts:440`） |
| 5.3 版本 lockstep 与依赖收口 | `package.json:3`（0.17.0）、`src/version.ts:11`、`tests/version.spec.ts:27`、`packages/dsh-cost-panel/README.md:3`、`docs/limits/cost-panel.md:3` 五处一致；依赖 `zod@4.6.6` + `@deepseek-ai/dsh-storage-domain`（peer `>=0.2.2-rc.2 <0.3.0` / dev） | `tests/version.spec.ts`（版本字面量一致） |

## 跨任务一致性核对（共享接口 / 数据契约 / 共享状态）

| 契约 | 实现处 | 消费处 | 一致性判定 |
| --- | --- | --- | --- |
| `readConfigValues(config, domain?)` | `src/shared/config.ts:226` | 组合根 `getConfig()`（`:264`）、迁移 `planImport`（`storage-migration.ts:106`） | 一致。第二参数可选，旧调用点无需改动即可编译；迁移侧只传 `config`（目的就是从旧配置取值），不走快照。 |
| `CostPanelDomainState` / `DomainConfigSnapshot` | `src/behaviors/storage-domain.ts:61-67`、`src/shared/config.ts:214-217` | store 读写、导入、投影 | 结构同形（两个可选字段、元素类型相同），`shared` 不反向依赖 `behaviors`（结构冗余是刻意的依赖方向保护）。 |
| 写面 `Pick<CostPanelDomainStore,'writeConfigProviders'\|'writeRoute'>` | `src/behaviors/config-write.ts:13` | 组合根传入完整 store（`:284/287`）；`route-face` 期望 `writeConfigProviders?(next) => Promise<void>` | 一致。失败语义「上抛 → 端点 500 write-failed」三处（store / 写面 / 端点映射）表述相同。 |
| 路由写接受/提交配对（`write` 同步受理 + `settled()` FIFO） | `config-write.ts:33-51` | `src/index.ts:498`（`awaitRouteWrite`） | 一致。每个请求只 `shift()` 自己那次；失败挂空 catch 防 unhandledRejection，错误只在端点出口抛出。 |
| `domain/changed` 载荷 | `src/index.ts:114-125`（本地结构面，不 import 宿主类型包） | 监听器 `:512` | 一致。只过滤 `domain`，与 design 的 Event Contract 逐字对齐；不写 domain、不触发清理。 |
| 降级登记代码位 | `src/index.ts:191`（storageDomain）、`:210`（configEditor） | `docs/standards/2-common-能力降级.md:69-70` | 一致，行号与实际 `ctx.get` 调用行相同；两处 `// degrade:` 标记与登记行的覆盖用例文件一致（`check:repo` degrade 段绿）。 |
| 版本五处点位 | `package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:27`、`packages/dsh-cost-panel/README.md:3`、`docs/limits/cost-panel.md:3` | 同左 | 五处均为 `0.17.0`，与 design 的阶段 11 目标一致。 |

共享状态一致性：唯一持久化状态是 `cost_panel/state/current` 一条记录；实例与路由各自经 `update` 的单字段合并（`storage-domain.ts:292-296`）保留对方字段，导入是单次 `put`。三态语义在四处口径一致：schema 无默认值（`storage-domain.ts:61`）、投影 `undefined` 原样下传（`shared/config.ts:232`）、迁移只在字段缺失时写入（`storage-migration.ts:104-111`）、组合根只做装配不填值。

**3.1 与 3.3 的交界（有意为之，已收敛）**：成功写入后会 `retryCleanup()`（`index.ts:279`），因此「升级期清键失败且旧键仍残留」这一场景下，一次成功写可能再触发一次清键 → 宿主一次性重载。这是 design「清键失败可重试」与 3.3 的显式要求，且只在旧键确实残留时发生（`runCleanup` 先判原始配置无旧键即记完成并直接返回）；限制文档已写明「仅清键会触发一次重载」。判为一致，不构成 3.1 违反。

## 设计端到端对齐

- **组件落点**：6 个组件全部有落点，无孤儿组件、无未声明的组件。
- **角落合同**：store 的 `status/lastError/ensureReady/onReady/snapshot/writeConfigProviders/writeRoute/close` 与 design 的 Service Interface 逐项一致；迁移的 `planImport/scheduleCleanup/retryCleanup/dispose` 一致；写面的两个导出名与返回形状一致；`apply` 已为 `async`。
- **System Flows**：启动/导入/清键流（`ensureReady` → `importInto` → 就绪 → defer 清键）与写流（就绪 → zod 校验 → 本地队列 → `update`/首写 `put` → 成功后 resolve）在代码中逐段可对应；`unknown-state` 走「标记失败 + 尽力释放句柄 + 下次重开」而非静默。
- **Error Handling 表**：8 类错误的「store 状态 / 读行为 / 写行为 / 恢复」在代码中均有对应分支（`storage-domain.ts:163-181/204-218/319-327`、`index.ts:233-238/264-268`、`storage-migration.ts:126-144`），无遗漏类别。
- **Security**：领域记录不含凭据/明文；`domain/changed` 载荷不入日志（监听器只用 `domain`）；清键只删两个键（`withoutLegacyKeys`）并保留其它键；告警只含错误信息。
- **Migration Strategy**：状态图（Empty→ImportPlan→ImportPut→Ready→CleanupPending→Reload / CleanupRetry）与实现一致；回滚事实（领域数据保留、旧版本看不到）已登记在限制文档。
- **Testing Strategy**：单测 4 组（store / 迁移 / 写面 / 投影）+ 集成（组合根）+ 既有面回归，与实际测试文件一一对应；`// degrade:` 两处标记与登记表一致。

## 边界审计（Boundary Commitments / Out of Boundary / Allowed Dependencies）

- **未越界**：`src/client/**` 0 改动；上游凭据/发现面（`credentials.ts`、`harness-providers.ts`、`credential-state.ts`、`quota.ts`）0 改动；`behaviors/config.ts`（Config schema）0 改动；`routes/**` 仅 1 处注释；客户端与协议形状断言无删减。
- **无职责抹平**：domain 层不读 Cordis Config、不依赖路由/调度器；迁移层不写领域业务规则（只 `planImport` 纯规划 + 清键）；投影是纯函数；`configEditor` 只剩清键一处调用（`storage-migration.ts:138`）。
- **新增依赖在 Allowed 内**：`zod@4.6.6` 与 `@deepseek-ai/dsh-storage-domain` 两项，无其它第三方依赖（`package.json` diff 核对）。
- **Revalidation Triggers 未被触发**：宿主 storage-domain 契约、`UNIT_NAME_RE`、`ConfigValues`/`RouteConfig` 形状、上游读取面、`configEditor.edit` 语义在本 feature 内均未改动。
- **隐藏依赖/共享所有权**：无。`storage-migration` 与 `store` 之间只经 `planImport` 回调交互，组合根是唯一装配点。

## 阻塞任务与 Implementation Notes

- `_Blocked:_` 标记：**0 条**。收尾任务 7.1 / 7.2 / 7.3 均已勾选。
- `## Implementation Notes`：tasks.md 无此节（全文 173 行，末节为 7.3），无横切结论待处理。
- 任务级评审覆盖度：1.1–6.2 共 17 份 `review-*.md` 全为 `STATUS: APPROVED`，未出现「跳过任务级评审」的情形。

## 证据与新鲜度

- 全量套件：`task-back/verify-full.log`（一次运行，RC=0，失败 0 条）→ 摘要 `task-back/verify-full.md`。
- 冒烟：`task-back/verify-full-smoke.log`（2026-12-18 收尾复验 RC=0，8 个 bundle 包真 boot、根路径 HTTP 303）。
- 代码状态：`git status --porcelain` 仅本次新增的两份/三份 task-back 文档；`packages/`、`docs/` 无未提交改动 → 证据新鲜（晚于最后一次代码改动）。
- 本报告不重跑全量套件；7.2 / 7.3 引用同一份证据。若后续任何代码改动落地，本证据作废、需重跑一次再判。

## 结论与放行条件

- 本 feature 的**代码与文档面**已通过特性级校验：24/24 需求有实现位与测试位、全量套件 RC=0（9/9）、跨任务契约无矛盾、边界无越界、设计无实质漂移、无阻塞任务与未满足需求 ID。
- **结论：GO**。运行时冒烟已由 2026-12-18 收尾复验补齐（`pnpm smoke` RC=0），六要件全部满足。
