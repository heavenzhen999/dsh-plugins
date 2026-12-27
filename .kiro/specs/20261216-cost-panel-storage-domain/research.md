# 20261216-cost-panel-storage-domain 差距分析（validate-gap）

- **分析时间**：2026-12-16
- **输入**：`requirements.md`（5 个需求域、24 条验收标准）、`brief.md`、`roadmap.md` 阶段 11、上游 `20261216-cost-panel-provider-credentials` 的 `requirements.md` / `design.md` / `research.md`。
- **结论**：需求覆盖存储定义与生命周期、首次导入与旧键清理、写入持久化语义、既有产品语义保持、测试与收口五个方面，与既有代码的差距清晰、无缺失或矛盾的需求项；可进入设计阶段。宿主 `ctx.storageDomain` 的精确契约与「清旧键时自身是否触发一次重挂」等实现细节列为设计阶段调研项。

## 1. 现状调查

### 1.1 相关资产

- `packages/dsh-cost-panel/src/behaviors/config.ts`（130 行）：插件 Config 定义 `providers` 五行、`configProviders`（无默认值、非 volatile）、`route`（`{ entries, limitModeByInstance }`，非 volatile）、`refreshMs`。`migrateLegacyProviders()` 在 `config.configProviders === undefined` 时从旧 `providers` 行生成 `legacy-<providerId>` 实例；已持久化（含 `[]`）则原样返回，防「空态复活」。
- `packages/dsh-cost-panel/src/shared/config.ts`（约 260 行）：`readConfigValues(config)` 是 host 侧消费面的唯一投影点，读取 volatile 引用并把 `configProviders` 交给迁移规则、`route` 原样透传；`limitModeOf()` 取限制模式缺省。
- `packages/dsh-cost-panel/src/behaviors/config-write.ts`（83 行）：`createConfigProvidersWriter` 与 `createRouteConfigWriter` 经 `configEditor.edit` 写 profile patch；路由写面按发起顺序排队，`settled()` 把异步失败转为端点 `500 write-failed`。
- `packages/dsh-cost-panel/src/index.ts`（363 行）：组合根持有 `cfg`，`getConfig()` 每请求/每轮现取投影；向调度器、路由面、工具面注入 `getConfig`；经 `ctx.get('configEditor')` 装配写面。上游 `20261216-cost-panel-provider-credentials` 已规划在本文件新增 `llm` 惰性 seam、凭据更新事件订阅与刷新合并，与本特性共享同一文件面。
- 读取消费面：`routes/state.ts`、`routes/refresh.ts`、`routes/route.ts`、`routes/instance-collection.ts`、`routes/instance-item.ts`、`routes/shared/route-domain.ts`、`routes/shared/route-face.ts`、`behaviors/balance-scheduler.ts`（`hasInstances` / 实例轮次 / `refreshMs` 读取）、`behaviors/route-config.ts`（归一与悬空剔除，输入为 `getConfig().route`）、`behaviors/route-store.ts`（内存态结论，不落盘）、`tools/cost-route-pick.ts`。
- `docs/limits/cost-panel.md`（72 行）：含「实例增删改会触发插件重挂」「写入是否真的触发重挂仍未证实」两条本组应改写的条目，以及「旧 `providers` 行」等兼容口径。
- 测试面：`tests/behaviors/config.spec.ts`、`config-providers-migration.spec.ts`、`config-providers-migration-matrix.spec.ts`、`config-write.spec.ts`、`apply.spec.ts`、`route-config.spec.ts`、`instances-integration.spec.ts`、`scheduler-instances.spec.ts`，以及 `tests/routes/*`、`tests/three-face-consistency.spec.tsx`、`tests/recovery-three-face.spec.tsx` 中以 `createConfigProvidersWriter` + `ConfigEditorLike` 桩或 `getConfig` 注入的用例。
- 上游 `20261216-cost-panel-provider-credentials`：已在本 worktree 生成规格，设计要求共享 `src/index.ts`、`behaviors/config.ts`、`routes/state.ts`、`harness-providers.ts`、`credentials.ts`、`docs/limits/cost-panel.md` 按 4 → 5 顺序收口；其 `credentialRefOf` 与凭据投影契约在本特性复用读取面时需引用而不改动。

### 1.2 约定与约束

- 配置写入走 `configEditor.edit` 会触发 loader reconcile 重挂（limits 登记）；client 删除后自行 `reload()`，写后可见性不依赖重挂。
- 版本 lockstep 五处：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`；当前包版本 `0.16.0`，上游 spec 设计目标为 `0.17.0`，本特性按同包顺序在其后收口。
- 能力降级登记：可选宿主服务经惰性读取需在 `docs/standards/2-common-能力降级.md` 登记并带 `// degrade:` 覆盖用例；本特性若新增 `ctx.get('storageDomain')` 或缺席语义需同步登记。
- 单包测试无过滤、恒跑全包；验收命令输出 ≤40 行且带退出码；不新增第三方依赖以外的库（仅 zod 与宿主 storage-domain 包）；不引入降级回 `configEditor.edit` 写实例/路由的双写路径。
- UI 设计门：本特性不新增或改动屏级界面结构，`spec.json` 已判 `ui_design.required=false` 并留理由。

## 2. 需求-资产映射与差距

| 需求 | 涉及资产 | 现状 | 差距标签 |
| --- | --- | --- | --- |
| 1.1–1.3 实例/路由唯一真源、读写走持久化领域 | `behaviors/config.ts`、`shared/config.ts`、`behaviors/config-write.ts`、`index.ts`、全部 `getConfig()` 消费方 | 数据存于插件 Config，经 `configEditor.edit` 写回；无独立持久化领域 | **Missing**：领域定义（schema/版本/记录布局）、open/close 生命周期、读写适配与消费面切换；**Constraint**：既有 `ConfigValues` 形状须保持，避免大面积改消费方 |
| 1.4 非法记录拒绝 | 现有 config schema 由 schemastery 校验 | 无领域级 zod 校验 | **Missing**：写入前形状校验与失败映射；**Unknown（设计调研）**：宿主 `put/update` 是否已校验及错误形状 |
| 1.5 打开冲突、关闭后重开、不留句柄/监听 | `index.ts` 装配与 dispose | 当前无 storageDomain 生命周期 | **Missing**：`open()` 冲突 `already-open` 处理、`close()` 时序、热重载重开；**Research Needed**：reconcile 触发配置清理写时是否导致本插件重挂与句柄重开时序 |
| 2.1–2.5 首次导入、清旧键、三种空态区分 | `behaviors/config.ts`、`config-write.ts`、`shared/config.ts`、`index.ts` | `migrateLegacyProviders` 只处理旧 `providers` 行到 `configProviders` 的内存迁移；`configProviders`/`route` 仍在 Config | **Missing**：首次启动空领域导入、等待持久化成功、旧键清除、非空领域清理残留旧键、失败保留旧键可重试；**Constraint**：「旧键缺失 / 持久化空数组 / 已有数据」语义不得混淆；清旧键走宿主配置写路径 |
| 3.1 写入成功立即可见且不触发重挂 | `config-write.ts`、`routes/instance-*`、`routes/entries.ts`、`routes/limit-mode.ts`、`routes/route.ts`、`behaviors/route-store.ts` | 每次写经 `configEditor.edit` 触发 reconcile 重挂；路由写面按序排队、`settled()` 上报失败 | **Missing**：domain 持久化写接入与排队/失败语义保留；**Unknown**：宿主写入是异步持久化并即时更新内存读面（brief 称同步内存读）需按 rc.2 源码核实 |
| 3.2 失败报错且保持旧数据 | 各写端点错误码 `write-failed` | 依赖宿主 `configEditor.edit` 失败回滚（limits 登记） | **Missing**：domain 写入失败时错误映射与不覆盖旧数据；**Research Needed**：失败后内存读面/磁盘状态一致性 |
| 3.3 清旧键失败重试 | 无 | 无清理步骤 | **Missing**：残留旧键检测与后续启动/写入时重试，不回退旧值 |
| 3.4 服务缺席可观测、延迟可用恢复 | `index.ts` 服务读取 | 无 storageDomain 读取 | **Missing**：缺席时的语义（拒绝写/读降级口径）与能力降级登记；**Research Needed**：标准 Web/桌面由 `dsh-base` 挂载该服务，测试/缺失场景语义由设计明确 |
| 3.5 `domain/changed` 刷新信号、避免回环 | 无 | 无事件订阅 | **Missing**：订阅与刷新/缓存失效接线，自身写入不形成回环；**Research Needed**：rc.2 事件 payload 与订阅解绑方式 |
| 4.1–4.2 REST/界面契约不变 | `routes/**`、`client/**`、`shared/protocol.ts` | 既有路由与客户端契约稳定 | **Constraint**：不改路径/形状/错误码/cadence/屏级结构；写端点须保留现有响应与错误信封 |
| 4.3 路由归一/悬空剔除/选路语义不变 | `behaviors/route-config.ts`、`route-store.ts`、`tools/cost-route-pick.ts` | 路由配置由 `getConfig().route` 读取后归一 | **Constraint**：切换真源后 `RouteConfig` 值形状与归一入口不变 |
| 4.4 旧 `providers` 行只读兼容、空态迁移规则 | `shared/config.ts` `migrateLegacyProviders` | `configProviders === undefined` 时从旧行生成 legacy 实例 | **Constraint**：实例存储空态与「已持久化空数组」区分保留；旧行不迁入 domain、不退役 |
| 4.5 损坏/候选/凭据语义不变 | `routes/state.ts`、`behaviors/harness-providers.ts` | 既有行为 | **Constraint**：仅换数据源，不改发现/凭据/损坏判定；与上游 spec 共享 `state.ts`/`index.ts` 文件面按 4 → 5 顺序收口 |
| 4.6 调度器/状态/路由读取基于最新持久化数据 | `index.ts` `getConfig` 注入、`balance-scheduler.ts`、`routes/*` | 消费方每次调用 `getConfig()` 现取投影 | **Constraint**：保持 `getConfig()` 同步读面，由 domain 内存句柄提供同步读取；需保证热重载/迁移后非空实现 |
| 5.1 测试改为 storageDomain 夹具 | 上述测试文件与 `tests/stubs/` | 现有 config/configEditor 夹具 | **Missing**：内存/临时 domain 夹具与一次性迁移、清旧键、失败重试、重启、事件、关闭重开用例 |
| 5.2 限制文档收口 | `docs/limits/cost-panel.md` | 登记写实例/路由触发重挂与未证实条目 | **Missing**：按迁移后事实改写/删除存储与重挂条目 |
| 5.3 版本 lockstep、依赖 | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md` | 当前 `0.16.0`，无 `zod` 与 `@deepseek-ai/dsh-storage-domain` 依赖 | **Missing**：新增 `zod`（与宿主 `4.6.6` 兼容）与宿主 storage-domain peer/dev 依赖、包版本按 lockstep 收口 |

### 2.1 可行性评估与待调研项（Research Needed）

- **RN-1 宿主 `storageDomain` 精确 API**：rc.2 的 `defineDomain({ name, version, layout?, compatibleVersions?, global?, tables })`、`open()` 返回的 `Domain`（`global.get/set`、`table().get/entries/put/delete/update`）、zod schema 类型、错误类型（如 `already-open`）、`domain/changed` 事件签名、dispose/close 行为与持久化失败的 reject 时机，需要在设计阶段按 `~/Workspaces/deepseek-harness` 标签 `dsh-v0.2.2-rc.2` 的 `packages/storage/storage-domain` 源码核实。
- **RN-2 清旧键与重挂时序**：清除旧 `configProviders`/`route` 键走宿主配置写路径（`configEditor.edit`）是否仍触发一次本插件 reconcile；若会，domain 句柄、服务订阅与迁移闸门需在重挂期间安全处理（关闭再重开、幂等重试、不产生双源）。设计阶段须给出明确时序与验证用例。
- **RN-3 服务缺席/延迟可用语义**：标准 Web/桌面由 `dsh-base` 挂载 `storageDomain`；缺席时选择「显式拒绝写、读等价空态/可观测不可用」还是其它降级口径，须在 design 中定死并满足需求 3.4，且不得静默丢数据或回退直写插件配置。
- **RN-4 持久化失败与内存读面一致性**：`put/delete/update` 异步持久化失败后，同步内存读面是否已变更、是否需要回滚或由调用方重试；须按源码核实并给出「失败保持写入前有效数据」的实现方式。
- **RN-5 `domain/changed` 事件订阅与回环抑制**：事件在哪些操作下发出、payload 形状、是否跨实例/外部写入；订阅生命周期和解绑；自身写入引发事件时的刷新回环抑制策略。
- **RN-6 测试夹具**：宿主 `storage-domain` 测试源码中的内存后端（`tests/helpers/memory-backend.ts`）是否可借用或需在本包自建内存/临时目录夹具；需保证单包测试不依赖真实 `~/.dsh` profile。
- **RN-7 上游共享文件面顺序**：`src/index.ts`、`behaviors/config.ts`、`routes/state.ts`、`docs/limits/cost-panel.md` 与上游 `20261216-cost-panel-provider-credentials` 的顺序 4 → 5；设计需明确本特性不修改上游已收敛的发现/凭据契约，只消费其读取结果。

## 3. 实施方式选项

### 方案 A：扩展现有行为模块（推荐）

- **做法**：在 `behaviors/` 新增领域存储模块（定义 domain schema/版本/生命周期与读写适配），`src/index.ts` 组合根装配并替换 `getConfig()` 的实例/路由来源与 `config-write.ts` 写面；`shared/config.ts` 保持 `ConfigValues` 形状与旧 `providers` 迁移规则不变；路由/调度器/状态消费方不改或仅更新类型来源。
- **理由**：消费方均经 `getConfig()` 取投影，真源切换封装在组合根与行为层即可；保持 `ConfigValues` 值形状、REST 形状与既有迁移规则，改动面集中在少数共享文件，符合上游 4 → 5 同包顺序。
- **取舍**：新增文件少、沿用既有模式；风险在 `index.ts` 与写面较集中，需清晰拆分领域模块与组合根接线，避免 `index.ts` 膨胀。

### 方案 B：新建独立存储服务层，全面替换消费方注入

- **做法**：新建独立存储服务与接口，所有路由/调度器/状态面改为注入存储服务而非 `getConfig()`。
- **理由**：职责边界更显式，可为后续跨设备/迁移/事件能力预留接口。
- **取舍**：触及大量消费方文件与测试夹具，破坏既有 `getConfig()` 单一投影点；短期改动面大、与上游共享文件顺序冲突风险高，超出本 spec 范围。

### 方案 C：混合（领域模块 + 薄适配壳）

- **做法**：新增领域模块承载定义/生命周期/迁移/事件，`index.ts` 持有适配器生成 `getConfig()` 投影并接线写面；`config-write.ts` 保留接口形状、内部改为调用领域写入器。
- **理由**：与方案 A 接近，但强调保留旧写面类型作为稳定接口、内部替换真源，便于测试迁移与端点错误码保持；新增模块数量适中。
- **取舍**：兼顾最小改动与可测性，需避免同时保留旧写实现造成双写路径；对本特性的典型形态较合适。

## 4. 复杂度与风险

- **工作量：M**（约 3–7 天）。沿用既有 `ConfigValues` 投影与写端点契约，主要工作在领域定义与生命周期、首次导入/清旧键时序、组合根与写面替换、测试夹具改写与迁移/失败/事件用例、限制文档与依赖版本收口。
- **风险：中**。主要风险为宿主 storage-domain 契约与持久化失败语义需源码核实（未知项集中）、清旧键经配置写路径可能触发一次 reconcile 重挂与 domain 重开时序、以及共享 `index.ts`/`config.ts`/`routes/state.ts`/limits 文件面须与上游 spec 按顺序收口；无架构转向或跨包大范围改动。

## 5. 面向设计阶段的建议

- **偏好方式**：方案 C（或在方案 A 基础上保留 `config-write.ts` 写面接口、内部改为领域写入），优先保持 `ConfigValues` 形状、REST/客户端契约与旧 `providers` 迁移规则不变。
- **关键决策带入设计**：
  - 领域记录布局（实例集合、路由 global/表结构、schema 与版本）与 `open()`/`close()` 生命周期时序，含热重载重开；
  - 首次导入闸门（空领域判据、旧键三态、导入成功后再清旧键、失败重试、非空领域清残留旧键）与清旧键导致重挂的处置；
  - 写入失败的持久化语义与旧数据保持、写面排队/`settled()` 与端点错误码映射；
  - 服务缺席与延迟可用的可观测语义及能力降级登记；
  - `domain/changed` 刷新接线与回环抑制；
  - 共享文件面与上游 spec 的先后收口、测试夹具与版本 lockstep。
- **设计阶段调研项**：RN-1 至 RN-7，须在设计 discovery 中按宿主 rc.2 源码核实并写入 `research.md`，供设计决策引用。

---

# 设计阶段补充调研（design discovery light）

## 概要

- **功能**：`20261216-cost-panel-storage-domain`
- **调研范围**：扩展（既有系统存储来源替换，非 greenfield）；按 `design-discovery-light.md` 聚焦集成点、宿主 rc.2 `storageDomain` 契约与兼容性。已咨询并采用的技能/规则：`session-hygiene`、`kiro-heaven-custom`、`kiro-spec-design`、`kiro-validate-gap`、`design-discovery-light.md`、`design-principles.md`、`design-synthesis.md`、`design-review-gate.md`、`design-review.md`。
- **关键发现**：
  - 宿主 `ctx.storageDomain` 已在 rc.2 提供 `open(defineDomain({ name, version, tables }))`：读取同步来自校验后的内存态；每个写入在 domain 单条写链上排队，先等后端持久化成功、再改内存、再发 `domain/changed`；失败写入不改内存；`unknown-state` 隔离读写直至 `close()` 重开。domain/表名须匹配 `UNIT_NAME_RE = /^[a-z][a-z0-9_]*$/`（不允许连字符）。
  - domain 层**只在 `open` 加载存量时用 zod 校验**，`put/update/global.set` 写入前不再校验（`domain.ts` 明确注释）。因此 store 必须在写入前用同一 zod schema 校验，才能保证写入的记录在下次 open 不会触发 `invalid-record`。
  - 清旧键走 `configEditor.edit` 仍会触发 loader reconcile 重挂本插件；必须放在导入持久化成功之后、且 defer 到本插件 fiber 激活之后；dispose 必须 `await domain.close()`，否则重开命中 `already-open`。
  - 宿主 `Config` 中 `route` 有 schema 默认值（解析后恒存在），`configProviders` 无默认值（`undefined` 可辨）；清键是否发生只能按 loader entry 的原始配置键判断，不能按解析后的 `cfg.route` 判断。
  - 既有全部消费方经 `getConfig()` 单一投影点取实例与路由，因此真源切换可收在组合根与行为层，不改路由/调度器/客户端契约。

## 调研日志

### 宿主 storage-domain 契约（RN-1）
- **背景**：确定 domain 定义、读写、错误与生命周期语义，作为本设计的地基。
- **参考来源**：宿主仓库 `~/Workspaces/deepseek-harness` 标签 `dsh-v0.2.2-rc.2`：`packages/storage/storage-domain/src/index.ts`、`spec.ts`、`domain.ts`、`error.ts`、`events.ts`、`README.md`；`packages/storage/storage/src/backend.ts`（`UNIT_NAME_RE`）；`packages/schedule/schedule/src/index.ts`（打开/关闭先例）、`packages/experimental/claude-code-mods/src/host-ops.ts`（惰性打开先例）。
- **发现**：
  - `defineDomain({ name, version, tables })`：`name` 与表名须匹配 `/^[a-z][a-z0-9_]*$/`；`version` 为非负整数；`compatibleVersions` 每项为小于 `version` 的非负整数；`tables` 的 `domainTable(schema)` 接受 zod `ZodType`；`global` 可选且 schema 不得接受 `null`。`open` 失败码：`already-open`（同名已打开或正在关闭）、`backend-not-found`、`facet-unsupported`、`invalid-record`、`version-mismatch`/`malformed-medium`，以及写入期的 `missing-key`（`update` 不存在键）、`closed`。`name` 在关闭完成（teardown）后才释放。
  - `Domain`：`table(name)` 返回稳定句柄，`get/keys/entries/size` 同步内存读，`put/delete/deleteMany/update` 异步持久化写；`update(key, fn)` 的 `fn` 在写链槽位执行、并发更新不交错；`close()` 幂等、排空已排队写入并释放后端单元。
  - 写入语义：每条写排在 domain 唯一写链上；后端持久化成功后才变更内存并发出一条 `domain/changed`；被拒绝的普通后端写入不改内存（读写与介质不分叉）；`unknown-state` 会隔离后续读写直至 `close()` 并重开后端/域。`domain/changed` 载荷 `{ domain, table, key, operation: 'put' | 'deleted', value? }`，按写链顺序发出，监听器抛错只记告警、不影响已持久化写入。
  - 校验边界：`open` 时按 spec 的 zod schema 校验每条存量记录与 global（失败 `invalid-record`，默认整个 open 失败；可声明 `invalidRecords: 'backup-and-skip'` 仅用于可丢弃的派生数据）；`put/update/set` 写入前不再校验。
  - 服务面：storage-domain 插件在 cordis Context 上提供 `storageDomain: DomainFacility`（`open` 方法）；dsh-base 挂载存储栈与 `storageDomain`；插件侧按可选服务经 `ctx.get('storageDomain')` 惰性读取。
- **影响**：domain 命名为 `cost_panel`（无连字符）；用单记录状态快照表降低多记录导入的半写风险；写入前自行用 zod schema 校验；不启用 `backup-and-skip`（实例/路由是权威数据，损坏应可观测而非静默丢弃）；`unknown-state` 需作为失败态处理并支持关闭重开。

### 清旧键与重挂时序（RN-2）
- **背景**：`configEditor.edit` 会触发 reconcile 重挂，导入/清键时机须避免自我重入与 domain 句柄冲突。
- **参考来源**：rc.2 `packages/boot/config-editor/src/index.ts`（`edit` 流程：`fiber.resolveConfig(next)`、写 patch、`reconcileProfilePatches`，失败回写 `before` 并 reconcile）；本仓 `packages/dsh-cost-panel/src/behaviors/config-write.ts` 与 `docs/limits/cost-panel.md` 的重挂登记；`packages/storage/storage-domain/src/index.ts` 的 `already-open` 与关闭释放语义。
- **发现**：`edit` 的 change 回调拿到的是原始 `current` 配置；`route` 的 schemastery 默认值使解析后的 `cfg.route` 恒存在，只有原始键能判断旧键是否还在。`edit` 成功后宿主的 reconcile 会重载本插件 fiber，旧 fiber 的 disposer 若异步 `await domain.close()`，新 apply 的 `open` 可在名称释放后成功；若旧 disposer 不等关闭，新 apply 可能命中 `already-open`。在 apply 尚未完成时直接 `await edit` 有 fiber 尚未激活与 reconcile 重入的风险。
- **影响**：迁移流程 = 打开 domain → 读旧值 → 单记录 `put` 等持久化成功 → 标记就绪 → defer 到 fiber 激活后（由可注入的 timer 调度）调用 `configEditor.edit` 删除原始旧键；dispose 返回异步清理 `await store.close()`；`already-open` 按可观测失败处理并在后续打开尝试重试，不绕过单开约束。就绪后读取只信 domain，残留旧键不再被读。

### 服务缺席与延迟可用语义（RN-3）
- **背景**：brief 要求设计明确 `ctx.storageDomain` 缺席时的语义，不得静默丢数据或回退双写。
- **参考来源**：`docs/standards/2-common-能力降级.md` 降级点登记与判定；本仓 `index.ts` 现有 `ctx.get('settings' / 'credentials' / ...)` 惰性读取范式；宿主 `packages/bundle/web-app/README.md`（存储栈来自 dsh-base）。
- **发现**：标准 Web/桌面组合由 `dsh-base` 提供 `storageDomain`；本仓降级登记要求每个 `ctx.get` 读取口登记能力键、有带 `// degrade: <能力键>` 标记的用例覆盖。可选服务延迟可用时，既有做法是在调用期惰性读取并允许后续恢复。
- **影响**：采用「只读降级 + 显式写拒绝」：服务缺席时 `getConfig()` 回落旧的解析配置投影（含旧 `providers` 行迁移与默认路由），实例/路由写返回既有 `write-failed` 失败，不调用 `configEditor.edit` 双写，记告警并登记 `cost-panel-storage-domain`；每次同步读尝试触发惰性打开（幂等去重），服务后来可用时打开、完成迁移并切到 domain 数据，同时重算路由结论；写前 `await` 就绪，服务缺席或打开失败即拒绝。

### 持久化失败与内存一致性（RN-4）
- **背景**：需求 1.4、3.2 要求非法写入被拒绝、失败不破坏已有数据。
- **参考来源**：rc.2 `storage-domain/src/domain.ts`（后端失败不改内存、`unknown-state` 隔离）、`error.ts`（`DomainError`/`StorageError`）、本仓测试赔偿面。
- **发现**：非 `unknown-state` 的后端写失败只 reject，内存保持写入前状态；`unknown-state` 后所有读写 reject 直至 `close()` 并重开；domain 写入不校验 zod，非法值会写进内存与后端，直到下次 open 才报 `invalid-record`。
- **影响**：写前以域 schema `parse` 校验并拒绝非法记录（映射为写入失败）；普通写失败直接 reject 给写端点（`write-failed`），旧数据自然保留；捕获 `unknown-state` 时标记 store 失败并尽力 `close()` 释放句柄，下一次打开尝试从持久态重开；打开时存量校验失败（`invalid-record`/`version-mismatch`）记为可观测失败、读取回落旧投影、写入拒绝，不覆盖损坏数据。

### `domain/changed` 订阅与回环抑制（RN-5）
- **背景**：需求 3.5 要事件作刷新信号且不形成事件回环。
- **参考来源**：rc.2 `storage-domain/src/events.ts` / `domain.ts`、本仓 `src/index.ts` 的 `ctx.on` 用法与「fiber 卸载自动解绑」注释、`routes/shared/route-domain.ts` 的勾子写后重算路径。
- **发现**：`domain/changed` 在每条持久化写完成后按写链顺序发出，同一域的所有写（含本包自身）都会发出；事件监听器抛错被宿主吞成告警；`ctx.on` 随 fiber 解绑。当前路由结论是内存缓存（`routeStore`），写端点自身在落盘后重算，外部/事件驱动的变化需要纯重算才能反映到缓存结论。
- **影响**：组合根经 `ctx.on('domain/changed', handler)`（本地最小事件签名）过滤 `domain === 'cost_panel'`，只触发纯 `routeStore.recompute()`（从最新 domain 快照现算，不写 domain、不触发清理写），故不构成回环；旧键清理重试只挂在启动与成功写入之后，不放在事件监听器里。

### 测试夹具与既有测试面（RN-6）
- **背景**：需求 5.1 要求测试改 storageDomain 夹具，且单包测试不碰真实 `~/.dsh`。
- **参考来源**：rc.2 `storage-domain/tests/helpers/memory-backend.ts`、`tests/domain.spec.ts`；本仓 `tests/behaviors/{config,config-write,apply,route-config,instances-integration,scheduler-instances,...}.spec.ts` 与 `tests/routes/**`、`tests/three-face-consistency.spec.tsx`、`tests/recovery-three-face.spec.tsx` 中的 `configEditor`/`getConfig` 桩。
- **发现**：宿主测试用内存后端验证 domain 语义，但本包测试面是独立 vitest 环境；现有测试通过 `ConfigEditorLike` 桩与 `getConfig` 注入驱动写端点。`tests/behaviors/apply.spec.ts` 的 `ctx` stub 目前只有 `effect/on/get/webServer/tools`，无 `emit` 事件总线能力（`ctx.on` 仅收集 `session/event`），也没有真实 domain 服务。
- **影响**：新增 `tests/stubs/storage-domain.ts` 提供 seam 兼容的内存 domain 夹具（使用真实 domain spec/schema 做 open 校验，实现单开、同步读、异步写链与可注入失败/`unknown-state`、close/reopen 记忆），不依赖宿主私有测试工具；apply 测试扩展 stub 的 `provide/on` 事件分发以覆盖 `domain/changed` 与 dispose。

### 共享文件面与上游顺序（RN-7）
- **背景**：brief 约束同包 4 → 5 顺序，避免同时改共享文件。
- **参考来源**：roadmap 阶段 11 Boundary Strategy / Constraints；上游 `20261216-cost-panel-provider-credentials/design.md` 的 File Structure Plan 与 Revalidation Triggers。
- **发现**：上游 spec 修改 `src/index.ts`（llm seam、事件接线）、`harness-providers.ts`、`credentials.ts`、`credential-state.ts`、`routes/state.ts`、`docs/limits/cost-panel.md`、`docs/standards/2-common-能力降级.md`、包 README/版本与一组测试，并计划新增 `tests/stubs/host-services.ts`。上游设计声明不改变实例/路由持久化与写通路。`behaviors/config.ts` 的 schema 在既有实现中声明旧 `configProviders`/`route` 键。
- **影响**：本 spec 按上游收口后接入，不改发现/凭据契约（只消费既有 `getConfig`/`getProbe` 读取面，不修改 `harness-providers.ts`/`credentials.ts`）；`behaviors/config.ts` 的 schema 保持旧键读取形状不变（供升级解析与回落），不与其争改；`index.ts` 的修改须在 4 之后合入（只动装配、存储接线、事件与 dispose 部分）；limits 只改存储/重挂条目，与上游凭据条目分节改写不重叠。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 方案 A：扩展现有行为模块 | 新 domain 模块 + `config-write.ts` 内部替换真源，消费方不动 | 改动面小、保留既有投影/契约 | `index.ts` 装配略集中 | 与上游最小冲突 |
| 方案 B：独立存储服务替换所有消费方注入 | 所有读取面改注入 domain store | 边界显式 | 改动面大、破坏 `getConfig` 单点、超出范围 | 否决 |
| 方案 C：领域模块 + 稳定写面/投影壳 | 新 domain/migration 模块；`config-write.ts` 保持写面形状、内部走 domain；`shared/config.ts` 保留 `ConfigValues` 投影壳并接受 domain 快照 | 兼顾最小改动与可测性 | 需避免同时保留旧写路径 | 采用 |

## 设计决策

### 决策：单记录状态快照作为 domain 布局
- **背景**：导入必须「先持久化新值、成功后再清旧键」，且不得出现半写/双源；读取须区分旧键缺失、已持久化空数组与已有数据。
- **考虑过的备选**：① `instances`/`route` 两表两记录——失败时可能只写一半，导入不再原子；② 拆实例逐条记录 + 标记表——空数组与从未写入仍需额外标记，且清空实例时需维护标记。
- **选定做法**：domain `cost_panel`（version 1）单表 `state`、固定键 `'current'`，值为 `{ configProviders?: ConfigProviderInstance[]; route?: RouteConfig }`；记录缺失/字段缺失 = 未持久化，`configProviders: []` 即已持久化空数组；导入是一次 `put`、写操作是一次 `update` 的整体快照。
- **理由**：单次写入天然原子（不会半写）；数组顺序、空数组/缺失区分原样保留；`update` 的写链原子读改写避免实例/路由并发写互相覆盖；总数据量小，整快照写成本可忽略。
- **取舍**：每次写重写整份快照；但实例与路由规模小，远小于配置页操作频率。
- **后续事项**：`route` 缺省读取独立副本（不得与深冻结默认值共享引用）；字段级语义在投影层保留。

### 决策：写入前 zod 校验、打开时权威校验失败不静默跳过
- **背景**：domain 写入不校验，需求 1.4 要拒绝非法记录；实例/路由是权威数据，损坏不得静默丢失（需求 3.2/3.4）。
- **考虑过的备选**：依赖下次 open 才发现非法记录；或启用 `backup-and-skip` 跳过损坏记录。
- **选定做法**：写面在调用 `put/update` 前用域 zod schema `parse` 记录并拒绝非法值；不启用 `invalidRecords: 'backup-and-skip'`；open 的 `invalid-record`/`version-mismatch` 转成可观测失败态（告警、读回落旧投影、写拒绝）。
- **理由**：把非法写入挡在持久化前；权威数据损坏应保留原样并让操作者可见。
- **取舍**：非法输入在端点表现为既有 `write-failed`（500），但正常端点已先做输入校验，只有内部形状错误会到这里。

### 决策：读同步、写异步排队、读面单点投影
- **背景**：既有全部消费方同步调用 `getConfig()`（调度器每轮、路由每请求、工具），不能改成异步；写端点已接受「同步受理 + 异步 settled」形态。
- **选定做法**：store 的 `read()` 同步从 domain 表句柄 `get` 取快照；写接口保留 `createConfigProvidersWriter`（返回 Promise）与 `createRouteConfigWriter`（`write` 同步受理、`settled` 等最早一次）形状，内部改走 domain `update/put`；`getConfig()` = `readConfigValues(cfg, store.snapshot())`，domain 就绪时 `configProviders` 取快照字段（缺失则按旧规则从 `providers` 行做内存迁移，不落盘），`route` 取快照字段（缺失用默认副本）；未就绪时回落旧 `readConfigValues(cfg)`。
- **理由**：消费面零改动、REST 形状/错误码不变、满足写后立即读到新值（domain 内存态在 resolve 前更新）。
- **取舍**：就绪前/失败期短暂按旧路径读取属显式降级面，测试与限制文档明确。

### 决策：服务缺席只读降级 + 写显式拒绝，惰性恢复
- **背景**：需求 3.4 要可观测且不得静默丢数据，禁止回退 `configEditor.edit` 写实例/路由。
- **选定做法**：`ctx.get('storageDomain')` 为唯一读取口并登记降级点 `cost-panel-storage-domain`；缺席时读回落旧投影、写抛错（端点回 `write-failed`）、记告警；`ensureReady()` 幂等尝试打开，每次读/写可触发（写会 `await`）；服务后来可用时完成打开/导入并切 domain，触发路由结论重算与刷新；`apply` 异步等待首次就绪（服务缺席时立即返回），避免启动早期路由/调度器读到半初始化数据。
- **理由**：符合降级登记规范与既有惰性服务范式；不双写、不覆盖任何持久数据。
- **取舍**：`apply` 从同步改为返回 Promise（Cordis 支持）；服务缺席时首读显示旧投影而非报错，可观测性靠告警日志、降级登记与写失败。

### 决策：延迟清旧键 + dispose 等待关闭
- **背景**：`configEditor.edit` 会触发 reconcile 重挂；须在导入持久化成功后清旧键且不自我重入。
- **选定做法**：导入/非空领域判定完成后，仅当 loader entry 原始配置包含旧 `configProviders`/`route` 键时，defer 到 fiber 激活后（可注入 timer）调用 `configEditor.edit` 删除这两个原始键；成功后宿主重载本插件，新 cycle 读 domain；失败记告警并在后续启动或成功写入后重试；清理前读取只信 domain；dispose 以异步清理 `await store.close()` 释放 domain。
- **理由**：满足「先持久化、成功再清键、失败保留可重试」与 `already-open` 释放语义。
- **取舍**：升级后清理成功会触发一次宿主 reconcile 重挂（一次性、非实例/路由写入路径）；限制文档如实登记只读旧键清理这一步。

### 决策：事件仅作纯重算信号
- **背景**：需求 3.5 要事件刷新且无回环。
- **选定做法**：经 `ctx.on('domain/changed', …)` 本地最小签名订阅，过滤域后只调用 `routeStore.recompute()`（纯读最新 domain 快照，不写 domain）；写端点自身在等待持久化后再覆盖结论；清理重试不挂在事件上。
- **理由**：事件驱动缓存失效但无可触发事件的回写路径；fiber 卸载自动解绑。

## 风险与缓解

- **风险 1：宿主 storage-domain 版本/契约变动** — 设计按 rc.2 源码核实；列入 Revalidation Triggers（`domain/changed` 载荷、错误码、`defineDomain` 约束、Context 提供方式）；类型依赖 peer 最小版本。
- **风险 2：清键重挂与重开竞态** — dispose 异步 `await close()`；打开遇 `already-open` 按可观测失败处理并在后续打开尝试重试；测试覆盖 dispose→reopen 与失败重试。
- **风险 3：服务缺席期间数据看似丢失** — 只读降级不写任何持久数据，告警 + 降级登记；服务恢复后切 domain 数据；限制文档说明该降级面。
- **风险 4：旧 `providers` 迁移语义被空数组/缺失混淆** — 域字段缺失与空数组分明；测试覆盖 `undefined`、`[]`、已有实例三态及旧行迁移不复活。
- **风险 5：与上游 spec 共享 `index.ts` 合并冲突** — 按 4 → 5 顺序实现；上游的发现问题/凭据订阅不动，本 spec 只加存储接线与事件/dispose；文件边界在 File Structure Plan 列明。

## 参考资料

- 宿主仓库 `~/Workspaces/deepseek-harness` 标签 `dsh-v0.2.2-rc.2`：
  - `packages/storage/storage-domain/src/index.ts`、`spec.ts`、`domain.ts`、`error.ts`、`events.ts`、`README.md` — domain 定义/打开/读写/事件/错误与生命周期契约。
  - `packages/storage/storage/src/backend.ts` — `UNIT_NAME_RE` 与后端单元约束。
  - `packages/boot/config-editor/src/index.ts` — `configEditor.edit` 的配置写入与 reconcile 流程。
  - `packages/schedule/schedule/src/index.ts`、`packages/experimental/claude-code-mods/src/host-ops.ts` — domain 打开/关闭与惰性打开先例。
- 上游规格：`.kiro/specs/20261216-cost-panel-provider-credentials/design.md`、`requirements.md`、`research.md`。
- 既有规格：`.kiro/specs/20261114-cost-panel-config-providers/requirements.md`、`20261114-cost-panel-quota-router/requirements.md`、`20261123-cost-panel-channel-members/requirements.md`、`20261124-cost-panel-billing-endpoint/requirements.md`。
- 仓库门禁：`docs/standards/2-common-能力降级.md`、`docs/limits/cost-panel.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs`。

---

# 设计评审门与 validate-design 评审记录（2026-12-16）

## 设计评审门（写入 design.md 前）

- **机械校验**：requirements 全部 24 个数字 ID（1.1–1.5、2.1–2.5、3.1–3.5、4.1–4.6、5.1–5.3）均在 design.md 的 Requirements Traceability 中有对应行；Boundary Commitments / Out of Boundary / Allowed Dependencies / Revalidation Triggers 已填充且非占位；File Structure Plan 含具体路径；6 个组件均映射到具体文件（storage-domain.ts、storage-migration.ts、config-write.ts、shared/config.ts、index.ts、tests/stubs/storage-domain.ts），无孤立组件；设计未引入 Placeholder。
- **覆盖与架构就绪度**：需求 1（唯一真源/校验/生命周期）、2（导入/三态/清键/失败）、3（写语义/不重挂/失败/缺席与延迟恢复/事件回环）、4（REST/UI/路由/旧行迁移/发现凭据不变/读取同步）、5（测试/limits/降级/版本）均有对应组件、接口、流程与错误表；边界与上游 spec、旧 `providers` 行、宿主存储实现切分清晰；实现可拆为领域 store、迁移、写面、投影、组合根接线、测试夹具、文档/版本收口等有界任务。
- **结论**：通过（设计内部问题已就地修订，无规格缺口，无需求回退项）。

## validate-design 评审（非交互，batch 内）

- **评审对象**：`.kiro/specs/20261216-cost-panel-storage-domain/design.md`（对照 `requirements.md`、`research.md` 与仓内既有模式）。
- **机械检查**：24/24 需求 ID 在 Requirements Traceability 映射到组件/接口/流程；Boundary Commitments、Out of Boundary、Allowed Dependencies、Revalidation Triggers 均已填充；File Structure Plan 含具体路径且与组件一一对应；无孤立组件、无占位文本。
- **关键关切**（均已由设计正文给出明确判据，无阻断项）：
  1. **清旧键的重挂时序**（2.2, 2.3, 1.5）：设计明确单记录原子导入 → 成功后才 defer `configEditor.edit` → disposer 异步 `await store.close()`，使重载重开不命中 `already-open`；限制文档如实登记升级期一次性 reconcile。
  2. **domain 不在写入期校验 zod**（1.4, 3.2）：设计明确写入前 `stateSchema.parse`，不启用 `backup-and-skip`；普通后端失败不改内存，`unknown-state` 转失败并 close 重开，满足失败保持旧数据与可观测。
  3. **旧 `providers` 行迁移与空数组语义**（2.4, 4.4）：设计用字段缺失与 `[]` 的 zod 可选字段区分三态；领域快照缺 `configProviders` 字段时仍走 `migrateLegacyProviders`，已持久化 `[]` 不复活。
- **设计优点**：
  - 单记录状态快照把「导入原子性、字段并发读改写、空数组/缺失区分」收敛到最简单且可验证的数据模型，消费面经既有 `getConfig()` 单点切换而不改 REST/客户端/选路语义。
  - 边界与降级口径具体：`ctx.get('storageDomain')` 缺席时只读回落 + 写 `write-failed` + 降级登记；事件只做纯重算无回环；与上游 spec 共享文件顺序与契约明确。
- **最终评估**：**GO**。设计覆盖全部需求、边界清晰、实现路径与验证策略可执行，关键关切均有明确处置；下一步进入 tasks 生成。

---

# 任务计划评审与任务图合理性评审记录（2026-12-16）

- **任务计划评审门**：通过（机械核对：requirements 全部 24 个数字 ID 均在 tasks.md 的 `_Requirements:` 中出现且无多余 ID；无第三层嵌套；7 个主任务、20 个可执行子任务顺序递增；收尾三票 7.1/7.2/7.3 位于末尾、未标 `(P)`、未标可选、未合并；每个可执行子任务含可观察完成条目；并行标记仅 4.1/4.2，均带 `_Boundary:` 与 `_Depends:`，文件面互不重叠（ConfigWriteSurfaces 与 ConfigProjection）；5.2/5.3 串行（5.2 依赖 5.1，5.3 依赖 5.2），避免共享测试文件/夹具）。
- **任务图合理性评审**：`PASS`，模式 `inline`（未另起独立子代理；在当前上下文按同一判据检查）。检查结论：无隐藏前置（依赖与领域测试夹具 1.2/1.3 先于存储实现与测试；存储 2.x 先于迁移 3.x、写面/投影 4.x 与组合根 5.x；收口 6.x 在集成测试后、收尾 7 在最后）；依赖与排序一致（3.1→3.2、4.1/4.2→4.3、5.1→5.2→5.3、6.1→6.2）；边界无重叠且每个任务落在单一职责或显式集成/收口任务；任务规模与可验证交付物明确；未发现与需求/设计矛盾或需求/设计缺口。



---

# 跨规格评审修订记录（2026-12-17）

- **评审结论**：跨规格评审 NEEDS_FIX，仅修订本 spec 下产物（未改 roadmap、上游或其它 spec）。
- **修订项**：① important：移除 tasks.md 中 5.2/5.3 的 `(P)` 并行标记，改为 5.3 `_Depends: 5.2_` 串行依赖，并同步 design.md Testing Strategy 的文件面/串行表述与本记录的依赖图结论；② minor：requirements.md 相邻期望改为「不直接调用或改动上游发现/凭据契约，但按同包 4 → 5 顺序在其收口后接入共享组合根与测试面」；③ minor：design.md 依赖方向改为 `shared` 为底层，`behaviors`/`routes`/`index` 单向导入 `shared`；④ 降级登记处注明仅增/改本 spec 登记数据行、不改条款正文，版本目标保持阶段 11 统一 `0.17.0`（cost-panel 五处）；⑤ spec.json 保持 `phase=tasks-generated`、requirements/design/tasks 已批准、`ui_design.required=false`、`ready_for_implementation=true` 并更新 `updated_at`。
- **自查**：`node scripts/check-repo.mjs` 输出 RC=0；机械复核需求 ID 覆盖 24/24、标 `(P)` 任务仅 4.1/4.2 且均带边界/依赖、无重叠文件面声明。
