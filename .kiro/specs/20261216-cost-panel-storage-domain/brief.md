# Brief: 20261216-cost-panel-storage-domain

## Problem

dsh-cost-panel 把可增删的 Config Provider 实例与额度路由配置放在插件 Cordis 配置里，写入走 `configEditor.edit`。这既让配置系统承担业务数据库职责，又会触发 loader reconcile 重挂插件（`docs/limits/cost-panel.md` 已登记写实例/路由导致重挂，调度器、路由注册与内存状态随之重启）。DSH 0.2.2-rc.2 已提供 `ctx.storageDomain` 作为持久化领域数据：schema（zod）校验、版本化领域、持久化写入与 `domain/changed` 事件。

## Current State

- 存储：`src/behaviors/config.ts` 的插件 Config 定义 `configProviders`（实例数组，无默认值）与 `route`（`{ entries, limitModeByInstance }`），二者均不标 volatile；`configProviders/route` 由 `src/behaviors/config-write.ts` 通过 `configEditor.edit` 写回 profile patch。
- 读取：组合根 `getConfig()` 经 `readConfigValues()` 投影 `configProviders`/`route`；`balance-scheduler.ts`、`route-config.ts`、`routes/instance-*`、`routes/entries.ts`、`routes/limit-mode.ts`、`routes/route.ts`、`routes/state.ts` 等消费。
- 迁移与兼容：`legacyThresholdsOf` / `hasLegacyWrite` / `migrateLegacyProviders` 在读取投影点把旧 `providers` 行迁移为 `legacy-<providerId>` 实例；旧 `providers` 五行仍被调度/读取面消费，是不进表单的配置片；本次保持现状（只读兼容），不迁入 storageDomain、不退役。
- 宿主 rc.2：`ctx.storageDomain.open(defineDomain({ name, version, layout?, compatibleVersions?, global?, tables }))` 返回 `Domain`（`global.get/set`、`table().get/entries/put/delete/update`）；记录 schema 使用 zod 类型；提供持久化异步写、同步内存读、`domain/changed` 事件与 dispose/close 生命周期；标准 Web/桌面组合由 `dsh-base` 挂载该服务。仓库当前无 `zod` 依赖（宿主 `storage-domain` 使用 `zod 4.6.6`）。
- `docs/limits/cost-panel.md` 登记了写实例/路由触发重挂及重挂未证实等条目（本迁移后应删除/改写）；REST 路由与客户端实例草稿/保存/刷新契约应保持不变。

## Desired Outcome

- `configProviders` 与 `route` 以独立 `storageDomain` 领域持久化，带 zod schema 与版本；所有读取/写入（实例增删改、路由 entries/limitMode、状态投影）以该 domain 为唯一真源。
- 首次启用且 domain 为空时，一次性导入 profile 中原有 `configProviders` / `route` 值，随后清除插件 config 里的旧键；导入成功前不清键、失败不产生「双源/半写」；旧值在无持久化/空态时仍按既有迁移规则生成实例（nullish 语义保留）。
- 实例/路由写入为持久化异步操作，成功后读取立即反映；不再因写实例/路由触发插件重挂；REST 路径、响应形状、错误码与前端 cadence 不变；后端调度器/路由逻辑继续工作。
- 旧 `providers` 行原样保留、只读兼容；不迁移、不退役。
- 相关测试（config/写入/apply/state/routes）改为 storageDomain 夹具并覆盖一次性迁移、清旧键、持久化失败/重试语义；`docs/limits/cost-panel.md` 中存储/重挂条目收口，版本 lockstep。

## Approach

- 在 host 侧 `apply` 中通过 `ctx.storageDomain.open(defineDomain(...))` 定义领域（domain 名、版本、实例集合与路由配置的表/global record 结构），用 zod schema 校验；在 dispose 时按顺序关闭 domain，处理热重载重开时序。
- 首次启动迁移：读取旧的插件 config 值；若 domain 为空且旧值存在，将其规范化为 domain 形状写入并等待持久化成功，再通过宿主配置写路径清除旧 `configProviders`/`route` 键；若 domain 非空，以 domain 为准并清理残留旧键（或按 design 的已迁移标记处理），确保无双口径。
- 读取面：以 domain 内存句柄同步读取；写入面改用 domain 的 `put/update/delete`（或单一路由记录更新），替代 `configEditor.edit`；`domain/changed` 驱动必要的刷新/缓存失效。保留 `route` 的归一/悬空剔除与实例投影白名单。
- 依赖：为 cost-panel 增加 `zod`（与宿主 storage-domain 同版本线，如 4.6.6）及宿主 `@deepseek-ai/dsh-storage-domain` peer/dev 依赖；服务缺失时的语义（可观测拒绝或只读降级）由 design 明确，不得静默丢数据。
- 测试：用 storageDomain 内存/临时夹具替换 configEditor/profile 夹具；覆盖首次导入、旧键清除、重启后持久化、写入失败回滚/错误、domain/changed、并发与 dispose 后重开。

## Scope

- **In**：`configProviders` / `route` 迁 `ctx.storageDomain`；首次启动一次性导入并清除旧 config 键；实例/路由读写路径与调度器/状态读取改造；服务生命周期与依赖；相关测试、limits 收口、版本 lockstep。
- **Out**：不迁 `providers` 旧行（阈值/进度/旧 apiKey/baseUrl 保持现状只读兼容）；不改凭据/发现（属 20261216-cost-panel-provider-credentials）；不改 REST 路由路径/响应形状与前端实例卡交互；不改选路/候选/损坏/计费语义；不改客户端 UI；不迁移读数额度缓存（仍在内存）；不新增存储其它数据。

## Boundary Candidates

- domain 定义、open/close 生命周期与持久化失败语义。
- 旧配置一次性导入与旧键清除（避免双源）。
- 实例/路由读写与调度器/状态读取的 domain 接入。
- 依赖（zod / host peer）与测试/limits 收口。

## Out of Boundary

- 不改宿主 `storageDomain` 实现或 API。
- 不把旧 `providers` 行或凭据迁入 domain；不在 domain 里存明文密钥。
- 不改变实例/路由对用户的语义与 UI 契约；不做配置页重设计；不改 `configForms.refreshMs` 等仍在宿主 config 的字段。
- 不引入降级回到 `configEditor.edit` 写实例/路由的双写路径（迁移完成后唯一写源为 domain）。

## Upstream / Downstream

- **Upstream**：DSH 0.2.2-rc.2 `ctx.storageDomain`（`defineDomain`、zod schema、持久化与 `domain/changed`）与 `dsh-base` 的服务挂载；`20261216-cost-panel-provider-credentials` 先收敛配置/凭据读取面；现有 cost-panel 的实例/路由语义。
- **Downstream**：后续成本面板的跨设备/迁移/事件驱动能力可建立在 domain 版本与事件上；`20261216-cost-panel-provider-credentials` 已删除的读取路径不再被本 spec 依赖。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261114-cost-panel-config-providers`、`20261114-cost-panel-quota-router`、`20261123-cost-panel-channel-members`、`20261124-cost-panel-billing-endpoint`、`20261125-spec-plugin-config-unified` 中对实例契约、路由优先级、候选/损坏与计费端点的既有行为必须保持；`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 的字段草稿/保存/刷新交互不改；本 spec 只替换持久化层。

## Constraints

- 依赖 `20261216-cost-panel-provider-credentials`：同包按 4 → 5 顺序，避免同时改 `src/index.ts`、`behaviors/config.ts`、`routes/state.ts` 与测试夹具。
- 新增 `zod` 依赖与宿主 `@deepseek-ai/dsh-storage-domain` peer/dev 依赖；lockfile 随包更新，不引入其它第三方依赖；zod 版本与宿主保持兼容。
- 导入与清旧键必须是「先持久化新值、成功后再清旧键」；失败时保留旧键可重试，不得出现两份有效真源或丢失所有实例/路由。旧 config 值（含缺省 `undefined` 与已持久化空数组）的语义不得混淆。
- domain 生命周期：`open()` 同名并发/重开报 `already-open`；需在热重载/卸载时正确 `close()` 并处理失败，不残留句柄/监听；`domain/changed` 仅作刷新信号，不形成事件回环。
- 与 20261216-cost-panel-provider-credentials 及直接项 `cost-panel-official-modals` 共享同包版本 lockstep、`docs/limits/cost-panel.md` 与测试面时，明确文件面归属、先后收口，不产生双口径；`docs/limits` 中存储/重挂条目随本 spec 改写。
- 单包测试无过滤、验收输出 ≤40 行且带退出码；非部署不推远端。
