# 技术设计：20261216-cost-panel-storage-domain

## Overview

本设计把 `dsh-cost-panel` 的 Config Provider 实例（`configProviders`）与额度路由配置（`route`）从插件 Cordis 配置迁到宿主 rc.2 的 `ctx.storageDomain` 持久化领域：领域带 zod schema 与版本，打开后提供同步内存读、异步持久化写、`domain/changed` 事件与 `close()` 生命周期。首次启用且领域为空时，把旧配置中的实例与路由规范化为领域状态、一次性持久化，成功后清除插件配置中的旧键；持久化失败时保留旧键可重试，不出现两份有效真源或半写。

**Purpose**：让实例与路由作为独立领域数据持久化，配置系统不再充当业务数据库，写实例/路由不再触发插件重挂；升级时旧配置自动保留，既有 REST/界面/选路/旧 `providers` 兼容语义不变。

**Users**：在 DSH 中配置模型通道与额度路由的用户（增删实例、调整路由条目与限制模式、重启后继续使用），以及维护 `dsh-cost-panel` 的开发者（按宿主领域存储契约演进）。

**Impact**：新增 `src/behaviors/storage-domain.ts` 与 `src/behaviors/storage-migration.ts`；`src/behaviors/config-write.ts` 内部改走领域存储；`src/shared/config.ts` 的投影接受领域快照并按字段回落；`src/index.ts` 组合根接线领域生命周期、首次导入、事件与 dispose。`behaviors/config.ts` 的 Config schema 保留旧键读取形状不变；REST 路由、客户端、选路/损坏/凭据/计费语义与旧 `providers` 行迁移规则不变。

### Goals

- 实例与路由以独立持久化领域（zod 校验、版本 1）为唯一读写真源；写后立即读到新值、重启/热重载后保留。
- 首次启用且领域为空时一次性导入旧配置值（区分旧键缺失、已持久化空数组、已有数据），持久化成功后再清旧键；失败保留旧键可重试，无半写/双源。
- 写实例/路由为持久化异步操作且不再触发插件重挂；失败保持旧数据并映射既有错误码；服务缺席可观测、不静默丢数据；服务延迟可用后恢复。
- 既有 REST 路径/响应形状/错误码/cadence、界面交互、路由归一/悬空剔除、候选/损坏/计费/读数语义、旧 `providers` 行只读兼容与空态迁移规则全部保持。
- 测试改领域夹具并覆盖迁移/失败/重启/事件/生命周期；限制文档、降级登记与版本 lockstep 同批收口。

### Non-Goals

- 不迁移、退役或改写旧 `providers` 五行（仍只读兼容）；不在领域里保存明文凭据或其它数据。
- 不改 provider 发现与凭据读取（归 `20261216-cost-panel-provider-credentials`）；不改 REST/客户端契约与屏级界面。
- 不改选路、候选、损坏判定、计费端点与读数分级语义；不迁移读数额度内存/缓存。
- 不修改宿主 `storageDomain` 实现或 API；不保留写实例/路由回 `configEditor.edit` 的双写路径。
- 不做跨进程变更推送或领域版本升级迁移器（本 spec 域版本为 1）。

## Boundary Commitments

### This Spec Owns

- 领域声明：`cost_panel` 领域名、版本、表布局、记录 zod schema 与状态记录形状（`{ configProviders?, route? }`）。
- 领域生命周期与读写适配：`open`/`close`、写入前校验、同步读快照、串行化异步写、状态机（`unavailable`/`opening`/`ready`/`failed`）、`domain/changed` 订阅接线与失败态处理。
- 首次启用迁移：旧配置值到领域状态的规划、一次性原子导入、旧键清理（经宿主 `configEditor.edit`，成功导入后执行）、清理失败重试与空态/缺失语义。
- 组合根接线：`getConfig()` 投影切换、实例/路由写面改走领域、就绪后路由结论重算、dispose 等待领域关闭、降级登记。
- 测试夹具与测试迁移、限制文档存储/重挂条目收口、包依赖（`zod`、宿主 `@deepseek-ai/dsh-storage-domain`）与版本 lockstep。

### Out of Boundary

- provider 发现、候选、凭据解析与凭据只读投影（归上游 `20261216-cost-panel-provider-credentials` 及既有规格）；本 spec 只消费既有 `getConfig()`/发现读数。
- REST 端点路径/请求/响应/错误码、客户端 store 与设置卡/实例卡/弹窗的字段草稿、保存、刷新与屏级结构。
- 路由条目操作、归一/悬空剔除、限制模式缺省、选路判定、损坏判定、计费端点与读数分级的行为语义。
- 旧 `providers` 行的迁移、退役或字段写入；`refreshMs` 等仍留在宿主插件配置的字段的写通路。
- 宿主 `llm`/`settings`/`credentials`/`storageDomain` 实现；跨进程事件推送；领域版本升级迁移器；余额缓存迁移。

### Allowed Dependencies

- 宿主 rc.2 `ctx.storageDomain`（`@deepseek-ai/dsh-storage-domain` >=0.2.2-rc.2 <0.3.0）：`defineDomain`、`domainTable`、类型 `Domain`/`DomainSpec`/`DomainChanged`/`DomainError`；经 `ctx.get('storageDomain')` 可选/I/O 惰性读取。
- `zod` 4.6.6（与宿主 storage-domain 同版本线）：领域记录 schema 与写入前校验。
- 宿主 `configEditor`（已存在的可选 `ctx.get('configEditor')` 读取口）：仅用于导入成功后的旧配置键清理，不用于实例/路由常规写入。
- 既有仓内模块：`shared/types.ts`、`shared/route.ts`、`shared/config.ts`、`behaviors/config.ts`（schema 不改）、`behaviors/config-write.ts`、`behaviors/route-config.ts`、`behaviors/route-store.ts`、`routes/**`、`services` 惰性读取范式。
- 仓内规范：能力降级登记（`docs/standards/2-common-能力降级.md`）、版本 lockstep 五处、`node scripts/check-repo.mjs` 与 `pnpm check:all` 门禁；上游 spec 4 → 5 顺序。

### Revalidation Triggers

- 宿主 `storageDomain.open` 的错误码/语义（`already-open`、`invalid-record`、`missing-key`、`unknown-state`、`closed`）、`Domain` 读写方法或 `domain/changed` 载荷变化。
- `UNIT_NAME_RE` 或 domain/表名约束变化；`defineDomain` 对 `global`/`compatibleVersions` 的约束变化。
- `ConfigValues`（`configProviders`/`route` 形状）、`RouteConfig`、`ConfigProviderInstance` 或旧 `providers` 迁移规则变化。
- 上游 spec 的凭据/发现读取面或 `routes/state.ts` 输出字段变化；`configEditor.edit` 重挂/reconcile 语义变化。
- 清旧键导致的一次性 reconcile 行为、领域后端存储路由/版本策略变化。

## Architecture

### Existing Architecture Analysis

- 现状：`behaviors/config.ts` 的 Config schema 声明 `providers` 五行、`configProviders`（无默认值、非 volatile）、`route`（带默认值、非 volatile）与 `refreshMs`（volatile）。`shared/config.ts` 的 `readConfigValues(config)` 是 host 侧唯一投影点：把 volatile 引用读成普通值，`configProviders` 经 `migrateLegacyProviders` 迁移/投影，`route` 原样透传。
- 写入：`behaviors/config-write.ts` 的两个写面都经 `configEditor.edit` 写 profile patch；实例写面返回可等待 Promise，路由写面「同步受理 + `settled()` 等待最早一次」，失败由端点映射 `500 write-failed`。`edit` 每次触发 loader reconcile 重挂本插件（limits 已登记）。
- 读取消费面：`index.ts` 的 `getConfig()` 注入调度器、路由面、工具面；`routes/**`、`behaviors/route-config.ts`、`behaviors/balance-scheduler.ts` 均以该单一投影为输入，且 `getConfig()` 形状（`ConfigValues`）是既有契约。
- 迁移与兼容：`migrateLegacyProviders()` 在 `configProviders === undefined` 时从旧 `providers` 行生成 `legacy-<providerId>` 实例；已持久化（含 `[]`）原样返回；该旧行投影行为须保留。
- 上游 spec 已规划在同文件面（`src/index.ts`、`docs/limits/cost-panel.md` 等）引入 llm/settings/credentials 惰性 seam 与凭据事件订阅；本 spec 按 4 → 5 顺序在其后接入，不改上游发现/凭据契约。
- 宿主 rc.2 关键事实（源码核实记录见 `research.md`）：`open` 异步并校验存量记录；读同步内存；写按 domain 单链「后端持久化 → 内存 → `domain/changed`」；普通后端失败不改内存；`unknown-state` 隔离读写直至 `close()` 重开；`put/update/global.set` 不做写入期 zod 校验；domain/表名仅允许 `[a-z][a-z0-9_]*`；`close()` 幂等并在结束后释放名称。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  Config[Cordis plugin Config / legacy keys] -->|首次导入 + 清旧键| Migration[LegacyStorageMigration]
  CfgEditor[ctx.configEditor] --> Migration
  Migration --> Store[CostPanelDomainStore]
  Store -->|open/close/get/put/update| HostStorage[ctx.storageDomain]
  Store -->|zod schema| Zod[zod 4.6.6]
  HostStorage -->|domain/changed| Root[CompositionRoot index.ts]
  Store -->|sync snapshot| Projection[ConfigProjection readConfigValues]
  Root --> Store
  Root --> Migration
  Root --> Projection
  Writers[ConfigWriteSurfaces] --> Store
  Routes[routes/** write endpoints] --> Writers
  Routes -->|getConfig| Projection
  Scheduler[balance-scheduler] -->|getConfig| Projection
  RouteStore[route-store / route-config] -->|getConfig| Projection
  HostStorage --> Event[domain/changed] --> Root
  Root -->|纯重算| RouteStore
```

**Architecture Integration**：
- 选定模式：**方案 C（领域模块 + 稳定写面/投影壳）**。新增 `storage-domain.ts` 独占领域定义/生命周期/读写；新增 `storage-migration.ts` 独占首次导入与旧键清理；`config-write.ts` 保持既有写面形状、内部改走 store；`shared/config.ts` 保持 `ConfigValues` 投影形状并接受可选领域快照；`index.ts` 只做装配、就绪/事件/dispose 接线。
- 领域/功能边界：domain 领域层只认宿主 `storageDomain` 与 zod，不读 Cordis Config、不依赖路由/调度器；迁移层依赖领域层与宿主 `configEditor`（仅清键），不写领域业务规则；投影层是纯函数；组合根是唯一装配点。
- 保留的既有模式：`getConfig()` 单一同步投影点；写面「失败抛错 → 端点 `write-failed`」与路由写面「同步受理 + `settled()`」；服务缺失经 `ctx.get` 惰性读取并登记能力降级；`migrateLegacyProviders` 空态语义；`Config` schema 不引入新默认值。
- 新组件的理由：领域生命周期与迁移时序需要独立可测单元；不新建通用抽象层、不引入额外库（仅 zod 与宿主 storage-domain）。
- Steering 符合度：类型安全（无 `any`，导入宿主类型 + `z.infer`）；快速失败（写入前 zod 校验、打开失败可观测）；优雅降级（服务缺席只读回落 + 显式写拒绝）；依赖方向：`shared` 为底层纯类型/常量/投影，`behaviors`、`routes`、`index` 单向导入 `shared`（`index` 另装配 `behaviors` 与 `routes`），不反向导入。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node `^22.19.0 || >=24.0.0`、TypeScript `~5.7.2` | host 侧行为模块与测试 | 无其它新增依赖 |
| 宿主服务 | DSH `>=0.2.2-rc.2 <0.3.0`：`ctx.storageDomain`（`@deepseek-ai/dsh-storage-domain`） | 持久化领域真源；`ctx.configEditor` 仅清旧键 | peer/dev 依赖；`ctx.get` 惰性读取 |
| 数据/存储 | domain `cost_panel` v1（单表 `state`，键 `'current'`） | 实例与路由快照 | 后端路由由宿主配置决定 |
| 校验 | `zod` `4.6.6` | 领域记录 schema、打开存量校验、写入前校验 | 与宿主 storage-domain 同版本线 |
| 事件 | `domain/changed` | 缓存结论刷新信号（纯重算） | in-process，按写链顺序 |
| 测试 | Vitest 4、`@testing-library/*`（既有） | 内存领域夹具与集成测试 | 新增 `tests/stubs/storage-domain.ts` |

## File Structure Plan

### Directory Structure

```text
packages/dsh-cost-panel/src/
├── index.ts                          # 组合根：异步装配、store/migration 接线、getConfig 投影、事件、dispose、降级读取
├── behaviors/
│   ├── storage-domain.ts             # 新增：domain spec/schema/常量、CostPanelStore（open/close/ensureReady/read/write/subscribe/状态机）
│   ├── storage-migration.ts          # 新增：LegacyStorageMigration（旧值规划、导入、旧键清理与重试）
│   ├── config-write.ts               # 改：写面内部从 configEditor 改为 store；保留既有两个导出与失败/排队语义
│   └── config.ts                     # 不改：Config schema 保留旧 configProviders/route 键解析形状供升级与回落
├── shared/
│   └── config.ts                     # 改：readConfigValues(config, domainSnapshot?) 按字段取领域快照/回落旧路径与旧 providers 迁移
└── routes/                           # 不改契约：继续经 getConfig()/写面工作
packages/dsh-cost-panel/tests/
├── stubs/
│   └── storage-domain.ts             # 新增：seam 兼容的内存 domain 夹具（open 校验、单开、写链、失败/unknown-state、close/reopen、事件）
├── behaviors/
│   ├── storage-domain.spec.ts        # 新增：store 语义与降级（含 // degrade: cost-panel-storage-domain）
│   ├── storage-migration.spec.ts     # 新增：首次导入/空态三态/失败保留/清理与重试（含 config-editor 降级标记）
│   ├── config-write.spec.ts          # 改：写面经 store、排序/失败/校验/write-failed
│   ├── config.spec.ts                # 改：readConfigValues 领域快照/回落/旧 providers 迁移矩阵
│   ├── apply.spec.ts                 # 改：异步 apply、domain 装配、升级/重启/清键/缺失/延迟恢复/事件/dispose
│   ├── config-providers-migration*.spec.ts # 改：保留旧行迁移断言并对齐领域空态
│   ├── instances-integration.spec.ts # 改：写端点经领域存储、写后立即可见、失败保持旧值
│   └── scheduler-instances.spec.ts   # 改：getConfig 夹具按需补领域快照参数（仅夹具）
├── routes/                           # 既有路由测试夹具随 getConfig 注入更新（不改变断言语义）
├── three-face-consistency.spec.tsx   # 改：Writer 夹具改用 store
├── recovery-three-face.spec.tsx      # 改：Writer 夹具改用 store
└── version.spec.ts                   # 改：版本字面量与 lockstep
packages/dsh-cost-panel/package.json  # 改：zod/peer 依赖、版本
packages/dsh-cost-panel/README.md     # 改：存储/迁移描述与版本
docs/limits/cost-panel.md             # 改：存储/重挂条目按迁移后事实收口、版本
docs/standards/2-common-能力降级.md   # 改：新增 cost-panel-storage-domain 行、更新 config-editor 行指向
```

### Modified Files

- `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`（新增）— 声明 domain 与记录 schema；实现 `CostPanelStore`（状态机、`ensureReady`、同步快照、串行写、写入前校验、导入 `put`、关闭、变更订阅）。独占持久化布局与宿主 domain 交互。
- `packages/dsh-cost-panel/src/behaviors/storage-migration.ts`（新增）— 读取 loader entry 原始旧键、从解析配置规划导入状态、判定领域非空/空态、调用 store 导入、成功后再用 `configEditor.edit` 清旧键、失败保留与后续重试、可注入 defer。独占迁移与清键时序。
- `packages/dsh-cost-panel/src/behaviors/config-write.ts`（改）— 保持 `createConfigProvidersWriter` / `createRouteConfigWriter` 接口形状与失败语义，依赖改为 `CostPanelStore`（移除实例/路由经 `configEditor.edit` 的写路径）；路由写面保留按发起顺序 `settled()`；每次成功提交后回调可选 `onCommitted` 供清理重试。
- `packages/dsh-cost-panel/src/shared/config.ts`（改）— `readConfigValues(config, domainSnapshot?)`：domain 快照字段优先；`configProviders` 字段缺失时按旧规则从 `providers` 行迁移（`configProviders: undefined` 语义）；`route` 字段缺失时返回独立默认路由副本；无快照时保持旧解析配置路径（服务缺席/就绪前回落）。`CONFIG_DEFAULTS`、`migrateLegacyProviders`、`limitModeOf` 语义不变。
- `packages/dsh-cost-panel/src/index.ts`（改）— `apply` 改为 async 并等待首次 `ensureReady`（服务缺席立即继续，不阻塞装配）；创建 store/migration；`getConfig()` 使用领域快照并触发惰性就绪；写面传入 store；就绪后重算路由结论与刷新；订阅 `domain/changed` 做纯重算；成功写入后重试清旧键；dispose 异步停止并 `await store.close()`；新增 `ctx.get('storageDomain')` 读取口（降级登记）。
- `packages/dsh-cost-panel/tests/stubs/storage-domain.ts`（新增）— 内存领域设施夹具：以真实 domain spec/schema 在 open 时校验存量；支持单开/close/reopen、同步读、异步写链、可注入写失败与 `unknown-state`、事件记录、关闭后的 `closed` 错误。
- 上述测试文件 — 改为经 domain 夹具驱动；保留旧 `providers`/路由/状态断言并新增迁移、失败重试、重启、事件、生命周期、降级用例。
- `docs/limits/cost-panel.md` — 改写"实例增删改会触发插件重挂"与"写入是否真的触发重挂仍未证实"两条为迁移后事实（实例/路由经领域存储写、不再重挂；仅清旧键一次 reconcile；领域版本/后端路由、服务缺席只读降级、旧 `providers` 行保持只读）；版本号同步。
- `docs/standards/2-common-能力降级.md` — 仅增/改本 spec 的登记数据行、不改条款正文：新增 `cost-panel-storage-domain` 行（`src/index.ts` 的 `ctx.get('storageDomain')` → `tests/behaviors/storage-domain.spec.ts`，带 `// degrade: cost-panel-storage-domain`）；更新 `cost-panel-config-editor` 行代码位置/用例指向（清理路径）。
- `packages/dsh-cost-panel/package.json` — 新增 `zod: 4.6.6`、`@deepseek-ai/dsh-storage-domain` peer/dev 依赖与版本 lockstep。
- `packages/dsh-cost-panel/README.md`、`src/version.ts`、`tests/version.spec.ts` — 版本与存储描述同批更新。

## System Flows

### 启动/首次导入/清旧键

```mermaid
sequenceDiagram
  participant Loader as Loader/Cordis
  participant Root as CompositionRoot apply
  participant Store as CostPanelDomainStore
  participant Domain as ctx.storageDomain
  participant Mig as LegacyStorageMigration
  participant Editor as ctx.configEditor
  Loader->>Root: apply(ctx, config)（async）
  Root->>Store: create + ensureReady()
  alt storageDomain 缺席
    Store-->>Root: false（status=unavailable，告警）
    Root->>Root: 注册路由/工具（读回落旧投影，写将失败）
  else 服务可用
    Store->>Domain: open(cost_panel spec)
    Domain-->>Store: 读存量 state 记录（缺失 = 空领域）
    alt 领域为空且存在旧键/旧值
      Store->>Mig: planImport(existing, oldConfig, rawKeys)
      Mig-->>Store: 待导入状态（含 [] / 缺省字段语义）
      Store->>Store: zod 校验导入状态
      Store->>Domain: table('state').put('current', state)
      alt put 成功
        Store-->>Root: ready（内存已是最新）
        Root->>Mig: defer 清旧键（fiber 激活后）
        Mig->>Editor: edit 删除原始 configProviders/route 键
        Editor-->>Loader: reconcile 重载（旧 dispose → close → 新 apply 读领域非空）
      else put/校验失败
        Store-->>Root: false（status=failed，旧键保留，读回落旧投影，写拒绝）
      end
    else 领域非空
      Store-->>Root: ready（领域为准，不清旧值为空）
      Root->>Mig: 若原始旧键仍在，defer 清理残留
    end
  end
```

**流程决策**：
- 导入是单记录 `put`：要么全部持久化（实例与路由一起），要么 domain 失败且内存不变；校验失败或持久化失败都不清键、不产生半写。
- 领域非空时绝不导入旧值；旧键残留只清理，不覆盖领域。
- 清键只在原始配置确有 `configProviders`/`route` 键时发起，defer 到 fiber 激活后执行，避免一次空写/无谓 reconcile；清理成功引发的一次宿主重载是升级期一次性行为，之后的新 cycle 读到领域非空且旧键已清，不再触发。
- 读取凭据：`getConfig()` 有领域就绪快照时按字段取值（`configProviders` 缺失仍走旧 `providers` 行迁移；`route` 缺失用默认副本），无就绪快照（缺席/打开中/失败）回落旧解析配置投影。

### 写实例/路由与失败

```mermaid
sequenceDiagram
  participant Client as 客户端/REST 写端点
  participant Writer as ConfigWriteSurfaces
  participant Store as CostPanelDomainStore
  participant Domain as domain(state 表)
  Client->>Writer: write(next) / await writeConfigProviders(next)
  Writer->>Store: writeConfigProviders(next) / writeRoute(next)
  Store->>Store: await ensureReady(); zod 校验 next
  alt 未就绪/校验失败
    Store-->>Writer: reject
    Writer-->>Client: reject → 500 write-failed
  else 就绪且合法
    Store->>Store: 本地写队列串行化
    Store->>Domain: update('current', 合并字段并 schema.parse)（首写缺记录用 put）
    Domain-->>Store: 持久化成功后才更新内存并 emit domain/changed
    Store-->>Writer: resolve
    Writer-->>Client: 既有 200 响应（读 getConfig 立即可见）
    Note over Store,Domain: 后端普通失败：reject 且内存不变；失败写不生效
    Note over Store: unknown-state：标记 failed、尽力 close，下一次打开重开；清理重试挂成功写后
  end
```

**流程决策**：
- 写成功判据是 domain 写入 Promise 落定（后端已确认持久化且内存已更新）；随后同步 `getConfig()` 立即读到新值。
- 写面不再调用 `configEditor.edit`；失败统一抛错，实例写端点与路由写面现有错误映射（`write-failed`）不变。
- 实例与路由共用一个状态记录，经 `update` 的写链原子读改写；本地队列保证首次 `put` 与提交顺序（尤其路由写面按发起顺序 `settled()`）。
- 就绪后经 `domain/changed` 过滤本域事件，只调用纯 `routeStore.recompute()`；自身写入同样只触发重算，不写回领域，无回环。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 决策 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 实例增删改持久化并重启/重载后保留 | CostPanelDomainStore、ConfigWriteSurfaces、CompositionRoot | `writeConfigProviders`→`table.update('current')`；`open` 读内存快照 | 写实例/路由与失败；启动/导入 |
| 1.2 | 路由 entries/limitMode 持久化且选路读最新 | CostPanelDomainStore、ConfigWriteSurfaces、ConfigProjection | `writeRoute` + 路由写面 `settled()`；`readConfigValues` 取 domain.route | 写实例/路由与失败 |
| 1.3 | domain 为唯一读写真源，不再写回插件配置 | 全部 | 写面移除 configEditor；`readConfigValues(config, snapshot)`；清键后忽略旧键 | 写实例/路由与失败；启动/导入 |
| 1.4 | 非法记录拒绝且不覆盖有效数据 | CostPanelDomainStore | 写入前 `stateSchema.parse`，domain open 存量校验 `invalid-record`；不启用 backup-and-skip | 写实例/路由与失败 |
| 1.5 | 打开冲突可观测、关闭后重开不残留 | CostPanelDomainStore、CompositionRoot | `already-open` 状态 failed；`close()` 幂等；dispose `await store.close()` | 启动/导入；生命周期 |
| 2.1 | 首次空领域导入旧实例/路由并等持久化 | LegacyStorageMigration、CostPanelDomainStore | `planLegacyImport` + 单记录 `put('current', state)` | 启动/导入 |
| 2.2 | 导入成功前保留旧键；失败保留可重试、无半写 | LegacyStorageMigration、CostPanelDomainStore | 单记录原子 put；失败不调用 edit；失败态回落读 | 启动/导入 |
| 2.3 | 导入成功/领域有数据后清理旧键，非空领域不回退旧值 | LegacyStorageMigration | defer `configEditor.edit` 删除原始 `configProviders`/`route` 键；读只信 domain | 启动/导入 |
| 2.4 | 区分旧键缺失、已持久化空数组、已有数据 | CostPanelDomainStore、ConfigProjection | 字段缺失 vs `[]` 的 zod 可选字段；`migrateLegacyProviders` 仅字段缺失时生效 | 启动/导入 |
| 2.5 | 旧值形状非法时报告失败并保留旧键 | LegacyStorageMigration、CostPanelDomainStore | 导入前 zod parse 失败 → failed、不清键、告警 | 启动/导入 |
| 3.1 | 写成功立即可见且不触发重挂 | ConfigWriteSurfaces、CostPanelDomainStore、CompositionRoot | 写面不调用 configEditor；domain 持久化后方 resolve 并更新内存 | 写实例/路由与失败 |
| 3.2 | 写失败报告既有错误码且保持旧数据 | CostPanelDomainStore、ConfigWriteSurfaces | 失败 reject → `write-failed`；普通后端失败不改内存；unknown-state 标记/关闭 | 写实例/路由与失败；Error Handling |
| 3.3 | 清键失败保持领域为准并后续重试 | LegacyStorageMigration、ConfigWriteSurfaces | 读忽略旧键；清理失败告警；下次启动/成功写后重试 `tryCleanup` | 启动/导入；写实例/路由 |
| 3.4 | 服务缺席可观测、不丢数据、不回退双写；延迟可用恢复 | CompositionRoot、CostPanelDomainStore | `ctx.get('storageDomain')` 降级登记 `cost-panel-storage-domain`；缺席读回落旧投影、写 fail；`ensureReady` 惰性重试；就绪触发重算/刷新 | 启动/导入；Error Handling |
| 3.5 | `domain/changed` 作刷新信号且无回环 | CompositionRoot、CostPanelDomainStore | `ctx.on('domain/changed')` 过滤域 → 纯 `routeStore.recompute()` | 写实例/路由与失败 |
| 4.1 | REST 路径/形状/错误码/cadence 不变 | CompositionRoot、ConfigWriteSurfaces | 写面接口与错误语义不变；路由/协议文件不改 | 写实例/路由与失败 |
| 4.2 | 界面交互与屏级结构不变 | CompositionRoot、ConfigProjection | 客户端不改；`ConfigValues` 形状不变 | — |
| 4.3 | 路由归一/悬空剔除/选路/候选/损坏/计费不变 | ConfigProjection、CompositionRoot | `readConfigValues` 返回同形 `route`；既有 `route-config`/`routes` 消费不变 | 启动/导入 |
| 4.4 | 旧 `providers` 行只读兼容与空态迁移语义 | ConfigProjection | `configProviders` 字段缺失 → `migrateLegacyProviders`；已持久化 `[]` 不复活；旧行不改写 | 启动/导入 |
| 4.5 | 发现/凭据/损坏/候选行为不变 | CompositionRoot（只消费上游读取面） | 不改 `harness-providers.ts`/`credentials.ts`/`routes/state.ts` 契约 | — |
| 4.6 | 调度器/状态/路由读取基于最新持久化数据 | CompositionRoot、ConfigProjection | async apply 等待首次就绪；`getConfig` 单点投影；就绪回调重算 verdict/刷新 | 启动/导入 |
| 5.1 | 测试改领域夹具覆盖迁移/失败/重启/事件/关闭重开 | Test Fixtures、各测试文件 | `tests/stubs/storage-domain.ts` + 用例矩阵 | Testing Strategy |
| 5.2 | 限制文档存储/重挂条目收口 | `docs/limits/cost-panel.md`、`docs/standards/2-common-能力降级.md` | 改写/删除重挂条目、登记降级点 | — |
| 5.3 | 版本 lockstep 与依赖收口 | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、limits | 五处版本一致（阶段 11 统一目标 `0.17.0`，cost-panel 五处）；新增 `zod` 与 storage-domain 依赖 | — |

---

## Components and Interfaces

### 汇总

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| CostPanelDomainStore | Host behaviors | 领域声明、生命周期、同步读、异步写与状态机 | 1.1–1.5, 3.1–3.5, 4.6 | `ctx.storageDomain`（P0）、`zod`（P0）、日志告警（P2） | Service、Event、State |
| LegacyStorageMigration | Host behaviors | 首次导入规划、导入后清旧键与重试 | 2.1–2.5, 3.3, 4.4 | store/plan 回调（P0）、`ctx.configEditor` 与原始配置（P1） | Service |
| ConfigWriteSurfaces | Host behaviors | 保留实例/路由写面接口，内部改走领域存储 | 1.1–1.4, 3.1, 3.2, 4.1 | CostPanelDomainStore（P0） | Service |
| ConfigProjection | Host shared | `getConfig()` 纯投影：领域快照/回落/旧 `providers` 迁移 | 1.1–1.3, 4.3, 4.4, 4.6 | `shared/types`、`shared/route`（P0） | State |
| CompositionRoot | Host entry | 装配 store/migration/写面、就绪与事件接线、dispose、降级读取 | 3.4, 3.5, 4.1, 4.2, 4.5, 4.6, 5.3 | 上述组件（P0）、`ctx.get` 服务读取（P0）、路由/工具/调度器（P1） | Service、Event |
| StorageDomainTestFixture | tests/stubs | seam 兼容的内存领域夹具 | 5.1 | 真实 domain spec/schema（P1） | Service、Event |

### Host behaviors

#### CostPanelDomainStore

| 字段 | 细节 |
| --- | --- |
| Intent | 声明并独占 `cost_panel` 领域的记录 schema 与生命周期，提供同步读快照与串行异步写 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 3.4, 3.5, 4.6 |

**Responsibilities & Constraints**
- 拥有领域常量：`COST_PANEL_DOMAIN_NAME = 'cost_panel'`（匹配 `UNIT_NAME_RE`，不允许连字符）、`COST_PANEL_DOMAIN_VERSION = 1`、`STATE_TABLE = 'state'`、`STATE_KEY = 'current'`。
- 拥有记录 zod schema：`CostPanelDomainState = { configProviders?: ConfigProviderInstance[]; route?: RouteConfig }`；schema 镜像现有实例/路由字段语义（`label` 默认 `''`、三窗口阈值默认且 `0..100`、`window` 默认 `'both'`、`kind`/`limitMode`/`route window` 枚举、`reasoningEffort` 可选），未知键剥离；不启用 `invalidRecords: 'backup-and-skip'`。
- 拥有状态机：`unavailable`（没有可用句柄/服务缺席/已关闭）→ `opening` → `ready`；任何打开/导入/读取失败或 `unknown-state` 进入 `failed`（同一 store 实例内保持可观测失败，直到下一次插件生命周期或显式重开）。`lastError()` 暴露最近失败原因。
- 读：`snapshot()` 同步返回 `{ ready: true, state }` 或 `{ ready: false }`；`ready` 时每次从域表句柄 `get(STATE_KEY)` 取当前内存记录（缺记录返回 `{}`），不缓存副本；读取抛错（隔离/关闭）时告警并返回未就绪、转失败。
- 写：`writeConfigProviders(next)` / `writeRoute(next)` 先 `await ensureReady()`，未就绪抛错；再用域 schema `parse` 校验（失败即 reject，不调用 domain 写）；经本地内部写队列串行执行：当前记录存在则 `table.update(STATE_KEY, cur => stateSchema.parse(mutator(cur)))`，不存在则 `table.put(STATE_KEY, stateSchema.parse(mutator({})))`，单次写只改一个字段并保留另一字段。
- 导入：`ensureReady()` 打开领域后读取现有记录；若 `planImport(existing)` 返回待写入状态，则 `stateSchema.parse` 校验后单次 `table.put(STATE_KEY, parsed)`；只有该校验与持久化都成功才进入 `ready`。无待导入状态时直接 `ready`。
- 生命周期：`ensureReady()` 幂等（`opening` 复用同一 Promise；`unavailable` 时经依赖的 `storageDomain()` 现取服务，缺席返回 `false`）；`close()` 幂等，先停止接受新写并等待本地队列落定，再 `await domain.close()`，随后置 `unavailable`；关闭后所有 `ensureReady/write/snapshot` 按未就绪处理。
- 事件：订阅由组合根通过 `ctx.on('domain/changed', …)` 完成（store 不自行注册 `ctx.on`）；store 保证每次成功写后内存已更新。
- 数据归属：领域记录是唯一真源；store 不读取插件配置、不调用 `configEditor`。

**Dependencies**
- 外部：`ctx.storageDomain`（`@deepseek-ai/dsh-storage-domain`）— `open(spec)` 返回 typed `Domain`（P0）。
- 外部：`zod` — schema 校验（P0）。
- 出向：`warn` 日志回调与 `onReady` 观察者（P2）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface
```typescript
export interface StorageDomainFacilitySeam {
  open(spec: typeof costPanelDomainSpec): Promise<Domain<typeof costPanelDomainSpec>>
}

export type CostPanelStoreStatus = 'unavailable' | 'opening' | 'ready' | 'failed'
export type CostPanelStoreSnapshot =
  | { readonly ready: true; readonly state: CostPanelDomainState }
  | { readonly ready: false }

export interface CostPanelDomainStoreDeps {
  storageDomain(): StorageDomainFacilitySeam | undefined
  planImport(existing: CostPanelDomainState | undefined): CostPanelDomainState | undefined
  warn(message: string, error?: unknown): void
  onReady?(): void
}

export interface CostPanelDomainStore {
  status(): CostPanelStoreStatus
  lastError(): unknown
  ensureReady(): Promise<boolean>
  onReady(listener: () => void): () => void
  snapshot(): CostPanelStoreSnapshot
  writeConfigProviders(next: ConfigProviderInstance[]): Promise<void>
  writeRoute(next: RouteConfig): Promise<void>
  close(): Promise<void>
}
export function createCostPanelStore(deps: CostPanelDomainStoreDeps): CostPanelDomainStore
```
- 前置条件：`write*` 调用前 store 处于或可进入 `ready`；`planImport` 只依赖打开后读到的存量记录与旧配置，不得执行持久化副作用。
- 后置条件：`write*` 成功时后端已确认持久化、内存已反映新记录，且随后 `snapshot()` 立即可见；失败时内存保持写入前状态（`unknown-state` 除外——store 转失败并尝试关闭句柄）。
- 不变量：状态记录任一字段的缺失与 `[]` 区分；同一 store 至多一个打开的领域句柄；状态记录写入一次只覆盖调用方字段，另一字段经 `update` 的当前值保留。

##### State Management
- 状态模型：store 实例内 `status` + `lastError` + 领域句柄 + 本地写队列 + 就绪监听者集合。
- 持久化与一致性：单记录 `state/current`；domain 写链保证「后端成功 → 内存 → 事件」；store 本地队列保证首个 `put` 与提交顺序。
- 并发策略：实例写与路由写共用队列串行；`update` 变换在 domain 写链槽位执行，外部直接写 domain 也不会与本次读改写交错；`apply` 首次 `await ensureReady()` 避免启动期半初始化读取。

**Implementation Notes**
- 集成：`defineDomain`/`domainTable` 从 `@deepseek-ai/dsh-storage-domain` 导入；domain 名 `cost_panel` 已核对 `UNIT_NAME_RE`。`open` 失败按 `DomainError.code`（`already-open`、`invalid-record`、`facet-unsupported`、`closed`）与后端 `StorageError`（`version-mismatch`、`malformed-medium`、`backend-not-found`、`unknown-state`）分别归类告警。
- 校验：`stateSchema` 同时用于写入前 `parse`、导入前 `parse` 与类型推断；打开时存量校验由 domain 的 zod 执行。
- 风险：`unknown-state` 后句柄必须关闭再重开；`close()` 的异步排空顺序见 System Flows。

#### LegacyStorageMigration

| 字段 | 细节 |
| --- | --- |
| Intent | 依据旧插件配置规划并触发首次导入；在导入持久化成功后经宿主配置写路径清除旧键并支持重试 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 3.3, 4.4 |

**Responsibilities & Constraints**
- 旧值来源：解析后的有效配置 `cfg` 提供旧值（`cfg.configProviders` / `cfg.route`）；旧键是否真实存在于原始配置由 loader entry 的 `options.config` 判断（`route` 的 schemastery 默认值使解析后 `cfg.route` 恒存在，不能据此判断旧键仍在；`configProviders` 无默认值，可用 `!== undefined`）。原始配置不可得（无 loader entry/非 loader 装配）时，旧键存在性回落为解析配置的 `configProviders !== undefined` / `route !== undefined`，且不发起清键。
- `planImport(existing)` 纯规划（无持久化副作用，只读）：
  - 领域有数据（`existing` 任一场非 `undefined`）→ 返回 `undefined`（绝不导入旧值，也不清领域）。
  - 领域为空（记录缺失或 `{}`）：若原始/有效旧键存在则构造待导入状态：`configProviders` 仅当旧 `configProviders` 键存在且有效值非 `undefined` 时写入（含 `[]`，经既有投影白名单归一/通道别名归一）；`route` 仅当旧 `route` 键存在且有效值非 `undefined` 时写入（套用现有 schema 默认形状）；没有任何旧值时返回 `undefined`（保持领域空，旧 `providers` 行迁移规则继续生效）。
  - 旧值有效但形状非法不在这里吞掉：store 的 zod `parse` 失败即导入失败（2.5）。
- 清键：`scheduleCleanup()` 仅在原始配置确有 `configProviders` 或 `route` 键、且未在清理中/已清理完成时，经可注入 `defer`（默认 `setTimeout(…, 0)`，返回取消函数）把清理推迟到 fiber 激活后执行；`tryCleanup/retryCleanup()` 经 `configEditor.edit(entry, current => …)` 删除原始 `configProviders` 与 `route` 键（保留其它键），返回后记完成。调用成功会触发宿主 reconcile 重载（一次性）。失败/缺 editor/缺 entry 记告警、保持可重试（不清完成标记），由下次启动 `scheduleCleanup()` 或成功写入后的 `retryCleanup()` 重试。
- 清理前/失败后读取只信领域（就绪时）；旧键残留不影响读取；`dispose()` 取消待执行的 defer 定时器。
- 不负责实例/路由常规写入，不负责领域打开/记录写入。

**Dependencies**
- 入向：`Config`（解析配置生效值）、loader entry 原始配置（P1）、`ctx.configEditor` 的 `edit(entry, change)`（P1）。
- 出向：不直接依赖 store；通过传给 store 的 `planImport` 回调与 store 交互。组合根负责在 store 就绪后调用 `scheduleCleanup()`、在写面成功提交后调用 `retryCleanup()`。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface LegacyStorageMigrationDeps {
  oldConfig: Config                       // 解析后的有效配置（旧值来源）
  rawEntryConfig(): Record<string, unknown> | undefined
  configEditor(): ConfigEditorLike | undefined
  entry(): unknown
  warn(message: string, error?: unknown): void
  defer?(task: () => void): () => void    // 默认 setTimeout(task, 0) + clearTimeout
}

export interface LegacyStorageMigration {
  planImport(existing: CostPanelDomainState | undefined): CostPanelDomainState | undefined
  scheduleCleanup(): void
  retryCleanup(): Promise<boolean>
  dispose(): void
}
export function createLegacyStorageMigration(deps: LegacyStorageMigrationDeps): LegacyStorageMigration
```
- 前置条件：`planImport` 仅在领域打开后、就绪前被 store 调用一次；`scheduleCleanup` 可在 apply 内调用但实际编辑必须 deferred。
- 后置条件：`retryCleanup()` 成功时原始配置中的两个旧键已删除；失败时未删除任何键（host edit 自带失败回滚）。
- 不变量：清键只在领域已 `ready` 且导入成功后发起；任何旧键残留都不改变读取来源；`retryCleanup` 并发重入合并为一次在途清理。

**Implementation Notes**
- 集成：原始配置从现有 `ctx.fiber.entry`（`entry.options.config`）读取；`configEditor.edit` 的 change 回调再次检查键存在，若不存在返回原对象，避免空写。复用 `configEditor` 已注册的降级点 `cost-panel-config-editor`。
- 校验：旧值归一复用 `shared/config.ts` 的既有投影/白名单与 `migrateLegacyProviders` 规则，不另写一份字段白名单。
- 风险：清理成功触发一次插件重载；重载后新 apply 读到领域非空且原始旧键已无，不再触发。`dispose` 取消未触发的清理定时器，避免卸载后继续写配置。

#### ConfigWriteSurfaces

| 字段 | 细节 |
| --- | --- |
| Intent | 保留既有实例/路由写面形状与失败语义，内部改为领域存储写入 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 4.1 |

**Responsibilities & Constraints**
- `createConfigProvidersWriter(deps)` 返回 `(next: ConfigProviderInstance[]) => Promise<void>`：`await store.writeConfigProviders(next)` 成功后再回调 `onCommitted?.()`；任何失败（未就绪/校验失败/后端失败）原样 reject，不吞错、不调用 `configEditor`。
- `createRouteConfigWriter(deps)` 返回 `{ write(next): void; settled(): Promise<void> }`：`write` 同步受理（把 `store.writeRoute(next)` 加入按发起顺序的 pending 队列，失败挂空 catch 防 unhandledRejection）；`settled()` 取并等待最早一次未被等待的写（每个请求只等自己那次，别人的失败不污染自己的成功）；成功写后回调 `onCommitted?.()`。
- 写面不再持有 `configEditor`/`entry` 依赖；实例/路由持久化只经 domain。
- 不变量：路由写顺序与发起顺序一致；单次失败不改变既有领域数据；`onCommitted` 只在对应写入成功后至多触发一次。

**Dependencies**
- 入向：`CostPanelDomainStore`（P0）— 两个写方法。
- 出向：`onCommitted` 回调（可选，P2）供组合根接清理重试。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface ConfigWriteDeps {
  store: Pick<CostPanelDomainStore, 'writeConfigProviders' | 'writeRoute'>
  onCommitted?(): void
}
export interface RouteConfigWriteSurface {
  write(next: RouteConfig): void
  settled(): Promise<void>
}
export function createConfigProvidersWriter(deps: ConfigWriteDeps): (next: ConfigProviderInstance[]) => Promise<void>
export function createRouteConfigWriter(deps: ConfigWriteDeps): RouteConfigWriteSurface
```
- 前置条件：调用方按既有写端点流程传入经 `route-config` 操作归一后的完整值。
- 后置条件：返回的 Promise/`settled()` 在领域持久化完成后 resolve，此时同步读取已见新值。
- 不变量：对同一写面，`settled()` 与 `write()` 的 FIFO 槽位一一对应；失败原样抛给对应等待方。

### Host shared

#### ConfigProjection

| 字段 | 细节 |
| --- | --- |
| Intent | 以纯函数把插件解析配置与可选领域快照投影为既有 `ConfigValues` |
| Requirements | 1.1, 1.2, 1.3, 4.3, 4.4, 4.6 |

**Responsibilities & Constraints**
- 保持 `ConfigValues` 形状（`providers`、`configProviders`、`route`、`refreshMs`）不变；`providers` 与 `refreshMs` 仍从插件配置的 volatile 引用现读（旧 `providers` 行不改写）。
- `readConfigValues(config, domain?)`：
  - `domain === undefined`（未就绪/服务缺席回落）：保持现有行为——`configProviders` 走 `migrateLegacyProviders({ providers, configProviders: config.configProviders, refreshMs })`，`route` 取解析配置的 `config.route`（现有 schema 默认形状）。
  - `domain !== undefined`（领域就绪快照）：`configProviders` 若快照字段存在则用该数组（逐项按既有白名单投影/归一，保留数组顺序与 `[]`），若字段缺失则按旧规则从 `providers` 行生成迁移实例（等价传入 `configProviders: undefined`，即不读插件配置旧键）；`route` 若快照字段存在则返回其独立深拷贝（含 `entries` 与 `limitModeByInstance`，保留孤儿键），缺失则返回独立默认路由副本（`{ entries: [], limitModeByInstance: {} }`，不与深冻结 `ROUTE_CONFIG_DEFAULTS` 共享容器引用）。
- 不修改 `CONFIG_DEFAULTS`、`migrateLegacyProviders`、`limitModeOf` 的语义与导出；不引入 IO。

**Dependencies**
- 入向：`Config` 值面、`DomainConfigSnapshot`（P0）。
- 外部/既有：`shared/types.ts`、`shared/route.ts` 的 `ConfigProviderInstance`/`RouteConfig`/`ROUTE_CONFIG_DEFAULTS`（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface
```typescript
export interface DomainConfigSnapshot {
  readonly configProviders?: ConfigProviderInstance[]
  readonly route?: RouteConfig
}
export function readConfigValues(config: Config, domain?: DomainConfigSnapshot): ConfigValues
```
- 前置条件：`domain` 快照记录已通过 domain schema 校验；`config` 为解析后的 Host Config（volatile 引用可读）。
- 后置条件：返回全新可用对象，调用方对返回值的修改不污染领域记录或冻结默认值。
- 不变量：`configProviders === undefined`（旧键缺失）与 `configProviders: []`（已持久化空数组）在输出中保持区分——前者仍走旧 `providers` 行迁移，后者原样返回 `[]` 不再迁移。

### Host entry

#### CompositionRoot（`src/index.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 装配 store/migration/写面/投影，处理首次就绪、事件、延迟可用与 dispose |
| Requirements | 1.1–1.5, 2.1–2.5, 3.1–3.5, 4.1–4.6, 5.3 |

**Responsibilities & Constraints**
- `apply` 改为 `async`（返回 `Promise<void>`）：创建 `LegacyStorageMigration`（依赖 `cfg`、原始 entry 配置 getter、`configEditor` getter、`entry` getter、既有 `warn`）与 `CostPanelDomainStore`（依赖 `storageDomain` getter、`planImport` 回调、`warn`）。先 `const ready = await store.ensureReady()`；未就绪时记告警但继续装配（标准部署由 `dsh-base` 挂载服务，正常即就绪；缺席时装配不失败）。
- `getConfig()`：若 store 未就绪且当前能取到 `storageDomain` 服务，触发一次 `void store.ensureReady()`（惰性恢复）；`snapshot()` 就绪则 `readConfigValues(cfg, snapshot.state)`，否则 `readConfigValues(cfg)` 回落旧投影。返回给所有既有消费方的仍是同步 `getConfig()`。
- 写面：用 `store` 构造两个写面，`onCommitted` 回调调用 `migration.retryCleanup()`（成功写后重试清键，不写 domain、不构成事件回环）。
- 就绪后动作：初始 `ready` 时（在 `apply` 完成装配前不安排清理）装配完成后调用 `routeStore.recompute()`、`bumpReadyRefresh()` 与 `migration.scheduleCleanup()`；迟到的就绪经 `store.onReady(listener)` 触发同样的重算与清理调度。`store.onReady` 监听在装配完成后注册（初始打开不被重复触发）。
- 事件：经 `ctx.on('domain/changed', handler)` 订阅（本地最小载荷签名 `{ domain: string; table: string; key: string; operation: 'put' | 'deleted'; value?: unknown }`；沿用现有 `hostOn` 强转范式，fiber 卸载自动解绑）；过滤 `change.domain === COST_PANEL_DOMAIN_NAME` 后仅做 `routeStore.recompute()`，异常捕获后 `warn`，不写 domain、不触发清理。
- 降级读取口：`storageDomainSeam()` 以 `try { ctx.get('storageDomain') as StorageDomainFacilitySeam | undefined } catch { undefined }` 惰性读取，登记能力键 `cost-panel-storage-domain`；`configEditor` 读取口保留用于清键并沿用 `cost-panel-config-editor` 登记。
- 装配顺序：store/migration → 既有 probe/凭据/调度器/路由线（保持上游已收敛的凭据事件与发现接线）→ 写面与路由依赖 → `ctx.effect` 返回异步 disposer：置 `readyRefreshArmed=false`、清 refs、`migration.dispose()`、`scheduler.stop()`、执行路由/工具 disposers、最后 `await store.close()`（先卸载对外写入面再关闭领域，确保 accept 中的异步写由 domain 排空，并让重载后的 `open` 等名称释放）。
- 不改变既有路由注册、工具注册、调度器启动与错误码映射；不修改上游 `harness-providers.ts`/`credentials.ts`/`routes/state.ts` 契约。

**Dependencies**
- 入向：CostPanelDomainStore、LegacyStorageMigration、ConfigWriteSurfaces、ConfigProjection（P0）；上游凭据/发现接线（P1）。
- 外部：`ctx.get('storageDomain')`（P0，降级）、`ctx.get('configEditor')`（P1，清键）、`ctx.on('domain/changed')`（P1）。
- 出向：既有路由、工具、调度器与 `routeStore`（P1）。

**Contracts**：Service [x] / API [ ] / Event [x] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export const apply: (ctx: Context, config?: Config) => Promise<void>
```
- 前置条件：cordis 上下文可读取 `webServer`/`tools`/`sessionQuery`；`storageDomain`/`configEditor` 可选。
- 后置条件：服务可用时路由/工具/调度器均在领域就绪后开始服务；不可用时完成装配并走只读回落与写拒绝；卸载时领域关闭已等待。
- 不变量：读取只经 `getConfig()`；写入只经领域存储；订阅不产生领域写入。

##### Event Contract
- 已订阅的事件：`domain/changed`（宿主 storage-domain，in-process，按域写链顺序投递）；`credentials/reference-updated`（上游既有接线保持不变）。
- 已发布的事件：无新增（写成功后的 `domain/changed` 由宿主 domain 发布）。
- 顺序 / 投递保证：本域事件在对应写入持久化成功后到达；处理函数只做纯重算并吞掉自身异常。

### Test Fixtures

#### StorageDomainTestFixture（`tests/stubs/storage-domain.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 提供 seam 兼容的内存领域设施，供 store/migration/apply/route 测试驱动 |
| Requirements | 5.1 |

**Responsibilities & Constraints**
- 实现 `StorageDomainFacilitySeam.open(spec)`：用导入的真实 `costPanelDomainSpec` 的 schema 在 open 时校验存量记录（`invalid-record` 语义）；维护按域名的单开集合（`already-open`）、`close()` 释放名称、关闭后读写报 `closed`。
- 域句柄提供同步 `table(name).get/entries` 与异步 `put/update/delete`（写链串行、成功后才更新内存、可注入写失败与 `unknown-state` 隔离）、以及供测试断言的操作记录；`update` 缺键报 `missing-key`。
- 提供 `emitDomainChanged` 或与 apply 测试的 ctx stub 事件总线协作，使 `domain/changed` 在持久化成功后投递；支持按测试场景注入 `open` 失败（`already-open`/`invalid-record`/`version-mismatch` 等）。
- 不访问真实 `~/.dsh`、文件系统或网络；每个测试用独立内存实例。

**Dependencies**
- 外部：`src/behaviors/storage-domain.ts` 的 `costPanelDomainSpec`（P1）；`@deepseek-ai/dsh-storage-domain` 的类型（devDependency，P2）。

**Contracts**：Service [x] / API [ ] / Event [x] / Batch [ ] / State [x]

## Data Models

### Domain Model

- **CostPanelDomainState**（聚合根/持久化快照）：`{ configProviders?: ConfigProviderInstance[]; route?: RouteConfig }`。
  - `configProviders` 字段缺失 = 从未持久化过实例（旧 `providers` 行迁移规则仍生效）；字段存在（含 `[]`）= 已持久化实例集合，数组顺序即既有实例顺序；元素形状沿用 `ConfigProviderInstance`。
  - `route` 字段缺失 = 使用默认路由（空条目 + 空限制模式映射）；字段存在 = 权威路由配置，保留条目顺序与 `limitModeByInstance` 的既有键（含孤儿键，不在此清理）。
  - 不变量：字段的「缺失」与「空数组/空映射」语义严格区分；记录内不存放凭据、明文或旧 `providers` 行；实例阈值 0–100、kind/window/limitMode 取值封闭。
- **Domain 版本**：`cost_panel` version `1`；本版无 `compatibleVersions`；未来 schema 变更通过提升版本/声明兼容版本或另设迁移，不在本 spec 范围。

### Logical Data Model

**结构定义**：
- domain `cost_panel`，单表 `state`，唯一记录键 `'current'`。
- 记录值 `CostPanelDomainState`：
  - `configProviders?: ConfigProviderInstance[]` — 可选数组，缺失与 `[]` 语义不同。
  - `route?: RouteConfig` — 可选对象，缺失取默认。
- 标识符：固定键 `'current'`（不随数据变化）；无其他表/记录；无引用完整性约束（路由条目指向的实例可缺失，由既有读取归一剔除）。

**一致性与完整性**：
- 一次写只更新一个字段，另一字段经 `update` 的原子读改写保留；导入是单次 `put` 整体写入，保证要么全写要么不写（普通后端失败内存不变）。
- 版本化：领域版本戳由宿主后端维护；打开时由 domain 校验存量记录 schema。
- 时间维度：无审计/历史，当前快照覆盖写；旧值不保留在领域内。

### Physical Data Model

**键值存储**：
- 域单元：`cost_panel`（后端路由由宿主 `storageDomain` 配置决定；本包不选后端/路径）。
- 表 `state`：`key = 'current'`；value 为上述状态记录 JSON；记录缺失即空领域。
- 选择单记录整快照的原因：数据量小（实例与单个路由配置）、导入需原子、跨字段并发需一致；不使用 `layout: 'per-record'`、不使用 `global` 槽。

### Data Contracts & Integration

**写入前校验 schema（zod 4.6.6）**：
- 实例：`id: string`、`label: string`（默认 `''`）、`sourceProviderId: string.min(1)`、`kind: enum(CONFIG_PROVIDER_KINDS)`、`thresholds: { rollingMinAvailablePercent, weeklyMinAvailablePercent, monthlyMinAvailablePercent: number.min(0).max(100)（默认 DEFAULT_QUOTA_CONFIG） }`。
- 路由：`entries: { id: string, instanceId: string, model: string, reasoningEffort?: string, window: enum(ROUTE_WINDOWS)（默认 DEFAULT_ROUTE_WINDOW） }[]`、`limitModeByInstance: Record<string, enum(LIMIT_MODES)>`。
- 未知字段按 zod 默认行为剥离；非法类型/越界/缺必填 → `parse` 失败（写入拒绝或导入失败）。

**事件 Schema**：
- 订阅 `domain/changed`：`{ domain: string; table: string; key: string; operation: 'put' | 'deleted'; value?: unknown }`；仅取 `domain`/`table`/`key` 过滤本域状态记录；`value` 不写入日志/响应/持久化（且领域无敏感字段）。
- 本包不发布新事件；事件仅作路由结论纯重算信号。

**API 数据传输**：
- 既有 REST 端点（实例集合/单项、路由/entries/limit-mode）路径、请求/响应 schema 与错误信封（`write-failed`、`invalid-field` 等）不变；运行期源改为领域存储。
- 旧配置键（`configProviders`/`route`）仅在升级导入与回落读取时使用；清理后不再作为真源；旧 `providers` 行继续经插件配置读取（只读）。

**跨服务数据管理**：
- 单进程内一致；不使用分布式事务；与 `configEditor` 的交互仅为清旧键，其失败不回滚领域数据（领域已是唯一真源）。

## Error Handling

### Error Strategy

- **打开失败可观测且不覆盖**：`open` 抛 `already-open` / `invalid-record` / `version-mismatch` / `malformed-medium` / `facet-unsupported` / `backend-not-found` 时，store 记告警、置 `failed`、`lastError` 保留原因；读回落旧解析配置投影，写拒绝（`write-failed`）；不写入/不删除任何领域记录。失败态在同一 store 实例内保持，下一次插件生命周期（或关闭后新 store）重试打开。
- **导入失败保留旧键**：`planImport` 返回值经 zod `parse` 失败或 `put` 失败时，store 置 `failed`、告警，不进入 `ready`，因此不触发清键；旧配置键原样保留供下次启动重试；普通 `put` 失败不改 domain 内存，无半写。若失败为 `unknown-state`，尽力 `close()` 释放句柄并在下次打开尝试重连。
- **写失败保持旧数据**：写前 zod 校验失败直接 reject（不调用 domain 写）；后端普通失败 reject 且 domain 内存保持写入前状态；两者都经既有写面冒泡到端点 `write-failed`，读取仍是旧值。`unknown-state` reject 后 store 置 `failed` 并尽力关闭句柄，下一次 `ensureReady` 重新打开读取持久态。
- **服务缺席/延迟可用**：`ctx.get('storageDomain')` 缺席时 store 保持 `unavailable`，读回落旧解析配置投影，写直接拒绝（不调用 `configEditor` 双写），告警一次并登记 `cost-panel-storage-domain`；每次读/写尝试惰性 `ensureReady()`，服务后来可用时打开、导入（如需）、进入 `ready`，触发路由结论重算、刷新与清理调度。
- **清理失败可重试**：`configEditor`/entry 缺失或 `edit` 拒绝时告警，不清完成标记；领域仍为唯一有效真源（读取忽略旧键）；下次启动或成功写入后重试。清理成功导致的一次 reconcile 重载由新周期从领域恢复。
- **事件处理异常**：`domain/changed` 监听器内捕获并 `warn`，不影响写入；事件只触发纯重算，无回环写。

### Error Categories and Responses

- **用户错误（4xx）**：不新增；既有写端点输入校验（`invalid-field` 等）与路由操作的 409/400 语义不变。领域写入前的内部形状校验失败属于系统保护，统一映射既有 `500 write-failed`。
- **系统错误（5xx）**：领域不可用/打开失败/导入失败/持久化失败/`unknown-state` → 写端点 `500 write-failed`（既有信封）；读端点保持既有响应形状并回落旧投影，不抛未处理异常；`/state`、`/route`、`/refresh` 等继续 200 返回既有形状。
- **业务逻辑错误**：选路/候选/损坏/计费语义沿用既有行为；旧 `providers` 空态迁移规则随投影保持。

| 错误来源 | store 状态 | 读行为 | 写行为 | 恢复 |
| --- | --- | --- | --- | --- |
| `ctx.get('storageDomain')` 缺席 | `unavailable` | 回落旧解析配置 | reject → `write-failed` | 后续读/写惰性 `ensureReady`；服务可用后打开 |
| `already-open` / `backend-not-found` / `facet-unsupported` / `version-mismatch` / `malformed-medium` / `invalid-record` | `failed` | 回落旧解析配置 | reject → `write-failed` | 下一次插件生命周期/新 store 重试；不覆盖数据 |
| 导入 zod/`put` 失败 | `failed` | 回落旧解析配置（旧键仍在） | reject → `write-failed` | 下一次启动重试导入；旧键保留 |
| 写入 zod 校验失败 | 保持 `ready` | 正常（旧值） | reject → `write-failed` | 调用方修正输入后重试 |
| 写入后端普通失败 | 保持 `ready` | 正常（旧值） | reject → `write-failed` | 重试写入 |
| 写入/读 `unknown-state` | `failed`（尽力 close） | 回落旧解析配置 | reject → `write-failed` | 下一次 `ensureReady` 重开后端/域 |
| 清旧键失败/缺 editor/entry | 保持 `ready` | 领域为准（忽略旧键） | 正常 | 下次启动或成功写后重试清理 |
| `domain/changed` 监听异常 | 保持 `ready` | 正常 | 不受影响 | 仅告警 |

### Monitoring

- 复用组合根现有 `warn` 诊断出口（ctx.logger.warn 可用时输出，不接收配置秘密）；告警覆盖服务缺席、打开/导入失败、写入失败/隔离、清理失败；不新增日志输出面或遥测依赖。降级登记表与验收测试为可观测性门禁的一部分。

## Testing Strategy

测试以内存领域夹具（`tests/stubs/storage-domain.ts`，`// degrade:` 标记按登记）驱动，不读取真实 `~/.dsh`、不访问网络；单包全量命令无过滤参数，验收命令输出 ≤40 行并带退出码。

### 单元测试

- **CostPanelDomainStore**（`tests/behaviors/storage-domain.spec.ts`）：
  - schema/常量：domain 名 `cost_panel` 匹配宿主 `UNIT_NAME_RE`；版本 1；非法记录（缺 `id`、kind 非法、阈值越界、window/limitMode 非法）被写入前拒绝且不调用 domain 写；合法记录写入后 `snapshot()` 立即可见。
  - 生命周期：服务缺席时 `ensureReady()` 返回 false、`status()` 为 `unavailable`（`// degrade: cost-panel-storage-domain`），读回落、写拒绝；服务后提供时下一次 `ensureReady` 成功；打开 `already-open`/`invalid-record` 进入 `failed` 且告警、不覆盖；`close()` 幂等、关闭后 `ensureReady` 为 false、写拒绝；关闭后重开读取原持久化数据。
  - 写入语义：后端失败 reject 且内存保持旧值、`lastError` 更新；`unknown-state` 转失败并关闭句柄，重开恢复；`writeConfigProviders` 与 `writeRoute` 并发/连续写互不覆盖对方的字段；导入状态在 `ready` 前单次 `put`，失败不进入 `ready`。
- **LegacyStorageMigration**（`tests/behaviors/storage-migration.spec.ts`）：
  - `planImport`：领域为空 + 旧 `configProviders` 存在（含 `[]`）→ 写入该数组；旧键缺失 → 不写字段（空领域保持，旧行迁移仍生效）；旧 `route` 存在 → 写 route；领域已有任一字段 → 返回 undefined（不覆盖）；旧值经既有投影白名单/通道别名归一。
  - 校验失败：旧值形状非法 → store `parse` 失败、`failed`、旧键不清、不调用 `configEditor.edit`。
  - 清理：原始配置无旧键 → 不调用 `edit`；有旧键 → `edit` change 删除两个键并保留其它键，且仅在导入成功/领域已就绪后触发；`edit` 拒绝/缺 `configEditor`/缺 entry → 告警（`// degrade: cost-panel-config-editor` 覆盖缺失路径）且可被下一次 `scheduleCleanup`/`retryCleanup` 重试成功；`retryCleanup` 并发在途合并；`dispose` 取消未执行 defer。
- **ConfigWriteSurfaces**（`tests/behaviors/config-write.spec.ts`）：
  - 实例写面等待 store 成功后才 resolve，失败原样 reject；路由写面按发起顺序入队、`settled` 只等待自己那次、前者失败不污染后者成功；`onCommitted` 只在成功后调用；两写面均不触碰 `configEditor`。
- **ConfigProjection**（`tests/behaviors/config.spec.ts`、`config-providers-migration*.spec.ts`）：
  - `readConfigValues(cfg, snapshot)`：快照 `configProviders` 存在（含 `[]`）时原样投影且不触发旧行迁移；字段缺失时从旧 `providers` 行生成 legacy 实例；`route` 存在时深拷贝、缺失时返回独立默认副本；对返回值修改不污染快照/冻结默认值；无快照时保留旧行为（含旧 `configProviders` 空态闸门）。

### 集成测试

- **组合根集成（串行先做，测试文件面：`tests/behaviors/apply.spec.ts`）**：
  - 服务可用：`await apply()` 后 `/state`、实例/路由写端点读写的都是领域存储；写成功后立即可见且不调用 `configEditor.edit`（实例/路由常规写）；响应形状/错误码（含失败写 `500 write-failed`）不变。
  - 升级迁移：持旧 `configProviders`/`route` 的配置首次 apply → 领域写入一次、旧键经 `edit` 清除一次；模拟重载/重启（dispose 后新 apply 同一夹具）读回原实例与路由；`edit` 触发重载后第二次 apply 不再导入/不再清键。
  - 失败与重试：导入 `put` 失败 → 旧键保留、读仍返回旧配置、写失败；修复后重启重试成功；清理失败 → 领域为准且下次写成功后重试清理；领域已有数据而旧键残留 → 不覆盖领域、清理残留。
  - 空态三态：旧 `configProviders` 缺失 + 旧 `providers` 行有值 → 仍生成 legacy 实例；旧 `configProviders: []` 导入后不再从旧行生成；已有领域实例不受旧行影响。
  - 服务缺席与延迟可用：无 `storageDomain` 时 `/state` 仍 200、读回落旧配置、写返回 `write-failed`（不调用 `configEditor`、不覆盖数据）；后提供 `storageDomain` 并调用读/写 → 打开并导入/读取持久数据，路由结论重算。
  - 事件与生命周期：直接经夹具写领域并投递 `domain/changed` → 路由结论缓存纯重算（无额外领域写）；dispose 等待 `close()`，随后重新 `apply` 能成功 `open` 而不命中 `already-open`；打开冲突场景按失败可观测处理。
- **既有读写面与三面回归夹具迁移（在组合根集成测试之后串行执行，不并行，避免共享可变夹具冲突）**：`tests/behaviors/instances-integration.spec.ts`、`tests/routes/**`、`tests/three-face-consistency.spec.tsx`、`tests/recovery-three-face.spec.tsx`、`tests/behaviors/scheduler-*.spec.ts` 仅更新夹具/注入方式，断言（REST 形状、候选/损坏、路由归一、三面一致、调度读取）保持不变并通过。

### E2E/UI 测试

- 本特性不新增或改动屏级界面结构，无新增 E2E/视觉用例；既有客户端测试保持通过。

### 门禁与收口验证

- `pnpm -C packages/dsh-cost-panel test`（全量、无过滤）、`node scripts/check-repo.mjs`（含 degrade 三向校验、spec 一致性、docs）、`pnpm check:all`；输出 ≤40 行并带退出码。
- 降级登记：仅增/改本 spec 的登记数据行、不改条款正文；新增 `cost-panel-storage-domain` 行并带 `// degrade: cost-panel-storage-domain` 用例；`cost-panel-config-editor` 行代码位置/覆盖用例随清理路径更新。
- 版本 lockstep：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md` 五处一致（阶段 11 统一目标 `0.17.0`，cost-panel 五处）；新增依赖仅 `zod` 4.6.6 与 `@deepseek-ai/dsh-storage-domain`（peer/dev）。
- 清理检查：`packages/dsh-cost-panel/src` 不再有实例/路由经 `configEditor.edit` 的写入调用（仅 `storage-migration.ts` 保留清键调用）；限制文档不再登记写实例/路由触发重挂。

## Optional Sections

### Security Considerations

- 实例与路由不包含凭据/明文密钥；领域记录不新增敏感字段；旧 `providers` 行的凭据相关字段仍不被写入领域或日志。
- `domain/changed` 载荷（领域状态快照）不写入日志、不接受为业务输出；告警只包含错误信息与动作，不打印配置值。
- 清理旧键只删除 `configProviders`/`route`，保留其它配置键；`configEditor.edit` 走宿主持久化与失败回滚，本包不持有配置副本。

### Performance & Scalability

- 读取为同步内存 `table.get`（O(1)）；写入为单记录整体快照 `put/update`，实例与路由规模小（用户配置量级），不引入性能关键路径；启动多一次 domain `open` 的存量加载（宿主后端决定 IO），无网络请求。
- 事件处理为纯内存重算（复用既有 `routeStore.recompute`），不新增轮询/定时器（仅一次性清键 defer 定时器，卸载取消）。

### Migration Strategy

```mermaid
stateDiagram-v2
  [*] --> Open: apply/ensureReady
  Open --> Empty: 记录缺失/空
  Open --> Persisted: 记录存在且有字段
  Empty --> ImportPlan: 旧键/旧值存在
  Empty --> Ready: 无旧值（保持空领域，旧 providers 行迁移生效）
  ImportPlan --> ImportPut: zod 校验通过
  ImportPut --> Ready: put 成功
  ImportPut --> Failed: 校验/put 失败（旧键保留）
  Persisted --> Ready: 领域为准
  Ready --> CleanupPending: 原始旧键仍存在
  CleanupPending --> Reload: configEditor.edit 成功
  CleanupPending --> CleanupRetry: edit 失败/缺 editor（告警）
  Reload --> [*]: 宿主 reconcile 重载，新周期审计领域非空且无旧键
  CleanupRetry --> CleanupPending: 下次启动或成功写入后重试
```

- **阶段 1（升级前）**：旧插件配置中保留 `configProviders`/`route`；旧 `providers` 五行不变。
- **阶段 2（首次启动）**：领域为空且旧键有值 → 校验后单次 `put` 持久化 → `ready` → defer 清旧键 → 宿主 reconcile 重载；重载后领域非空、旧键已清，不再导入/清键。领域且旧键无值 → 不作为，旧 `providers` 行迁移继续提供实例。
- **阶段 3（失败回退）**：导入失败/校验失败 → 旧键保留、不清理；读按旧解析配置回落、写显式失败；下次启动重试。清键失败 → 领域为准、读取忽略旧键，后续重试清理。
- **回滚规则**：本迁移不删除领域数据；升级后若回退到旧包版本，旧版本只读已清除的插件旧键与旧 `providers` 行，看不到领域中的实例/路由（限制文档登记该事实；领域数据保留，重新升级后恢复读取）。不回写旧键，避免双源。

## Supporting References

- 宿主 rc.2 `storageDomain` 契约、`configEditor.edit` 流程与调研结论详见同目录 `research.md`（validate-gap 差距分析 + design discovery）。
- 上游边界与契约：`.kiro/specs/20261216-cost-panel-provider-credentials/design.md`（`credentialRefOf`、凭据只读投影、共享文件顺序）。
- 既有产品口径：`.kiro/specs/20261114-cost-panel-config-providers/requirements.md`、`.kiro/specs/20261114-cost-panel-quota-router/requirements.md`、`.kiro/specs/20261123-cost-panel-channel-members/requirements.md`、`.kiro/specs/20261124-cost-panel-billing-endpoint/requirements.md`。
- 仓内规范：`docs/standards/2-common-能力降级.md`、`docs/limits/cost-panel.md`、`docs/门禁规范.md`。
