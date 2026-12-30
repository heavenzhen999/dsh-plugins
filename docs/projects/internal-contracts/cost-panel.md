# 内部契约：dsh-cost-panel

> 定位：成本面板 `dsh-cost-panel` 的内部实现与契约细节——`/host` 端点与字段表、模型工具的参数与输出契约、配置与读数内部契约、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 `/host` 端点与字段

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；命令面专指宿主 `ctx.commands.register` / 客户端 `ctx.commandUi.register`。本包两条都未使用（无斜杠命令）。

host 半区 `inject = ['webServer', 'tools', 'sessionQuery']`：`webServer` 注册七条路由（`state` / `refresh` / 实例集合面 / 实例单项面 / 额度路由的读面与两个写面），`tools` 注册两个只读工具（`session_usage` / `cost_route_pick`），`sessionQuery`
用于后代会话枚举（`traceSession()`）。端点前缀 `/api/dsh-cost-panel`：

- **`/api/dsh-cost-panel/state`**
  - 方法：`GET`
  - 语义：实例读数 + provider 候选表 + 不可选条目 + 快速添加建议 + 兼容面 provider 快照
  - 拒绝：Host 非本部署权威（非回环、非本端监听地址）→ `403 loopback-denied`；非 GET → `405`
- **`/state` 的 `quickAddSuggestions`（快速添加建议）**
  - 类型：`{ providerId, label, kind }[]`；协议上是可选键（`StateResponse.quickAddSuggestions?`），host 恒下发（空差集 = `[]`，键恒在）
  - 语义：候选表里「没有同 `sourceProviderId` 的实例」且「能确定匹配一套读数方案」的通道，顺序 = 候选表顺序（候选表本身按发现快照的通道顺序产出）；只含这三个白名单字段，不含凭据与地址
  - 兼容：旧 host 不下发该键时 client 归一为 `[]`（`normalizeStateView` 的逐行谓词丢弃脏项），弹窗据此显示空态
- **`/api/dsh-cost-panel/refresh`**
  - 方法：`POST`
  - 语义：触发一次余额刷新，返回 `{ ok: true, balances }`
  - 拒绝：同上
- **`/api/dsh-cost-panel/instances`**
  - 方法：`GET`
  - 语义：实例列表，返回 `InstanceListResponse`
  - 拒绝：同上
- **`/api/dsh-cost-panel/instances`**
  - 方法：`POST`
  - 语义：新增实例，返回 `InstanceListResponse`
  - 拒绝：同上；载荷不合法 → `400`
- **`/api/dsh-cost-panel/instances/<id>`**
  - 方法：`PATCH`
  - 语义：改实例名 / 阈值（provider 与额度类型不可变）
  - 拒绝：同上；写不可变键 → `400`
- **`/api/dsh-cost-panel/instances/<id>`**
  - 方法：`DELETE`
  - 语义：删除实例，返回 `InstanceListResponse`
  - 拒绝：同上
- **`/api/dsh-cost-panel/route`**
  - 方法：`GET`
  - 语义：读配置 + 结论 + 档位 + 模型候选 + 实例选择项
  - 拒绝：同上
- **`/api/dsh-cost-panel/route/entries`**
  - 方法：`POST`
  - 语义：条目增删改序，返回 `{ config, verdict }`
  - 拒绝：同上；载荷不合法 → `400`；实例不存在 → `409`
- **`/api/dsh-cost-panel/route/limit-mode`**
  - 方法：`POST`
  - 语义：写单实例限制模式，返回 `{ config, verdict }`
  - 拒绝：同上；载荷不合法 → `400`；实例不存在 → `409`

- `kind:'exact'`：`state`、`refresh`、`instances`（`GET` + `POST`）与 `route` 的三条（读面 / 条目写面 / 限制模式写面）；`kind:'prefix'`：`instances/<id>` 的 `PATCH` / `DELETE`（尾段是实例 id）。
- 安全栅栏：`isLoopbackRequest`（socket / `Host` / 同源标记三重判定，实现取共享包唯一真源），测试缝经 `deps.isLoopback` 注入；错误信封 `{ error: { code, detail? } }`，实例写端点的拒绝码是 `bad-request` / `invalid-field` /
  `unknown-kind`（通道标识不按预置名单校验，方案与通道也不要求成对）。
- 红线：`/state` 及任何响应都不得含 `apiKey` / 密钥字段（只搬运 `BalanceView[]`、实例视图与显式白名单字段，从不展开 config）。
- **暴露为模型工具的只有两个只读工具**（`session_usage` / `cost_route_pick`）；REST 路由都是 GUI 面，不注册为工具。

## 2 模型工具契约

### 2.1 `session_usage`

- **`session_usage`**
  - 参数：`scope?: 'session' \| 'session-with-subagents'`（缺省 `'session'`）、`mode?: 'cumulative' \| 'delta'`（缺省 `'cumulative'`）
  - 说明：只读读取当前会话的四桶 token（不含缓存的输入 / 缓存读 / 缓存写 / 输出）、reasoning 累计与 `reasoning/output` 比例，并给出 `coverage` 覆盖度元数据说明该比例是否可信

- 读数**不含计价与金额**：价表、`priceOverrides`、`estimate` 与账本已在 v0.4.0 整体移除。
- `scope='session-with-subagents'` 并入后代会话（祖先链断裂时 `subagents.count` 只是下界）；`mode='delta'` 返回自本会话上次调用以来的增量。
- 只读、无副作用：不发网络请求、不落盘；本包**无**任何写工具。

### 2.2 `cost_route_pick`

| 工具              | 参数 | 说明                                         |
| ----------------- | ---- | -------------------------------------------- |
| `cost_route_pick` | 无   | 只读读取当前额度路由的判定结论（该用哪一档） |

判定口径（不可自由发挥）：按设置页优先级列表的**数组顺序**逐条完整评估、不短路——第一个「实例存在且未损坏 + 时段声明匹配当前档位（档位无法判定峰谷时为 `flat`，此时不参与排除） + 额度状态明确可用 + 未触发该实例的限制模式」的条目成为推荐，其后自身可用但未当选的条目标 `lower-priority`，其余按判定表落四类窗口原因。

返回字段（`output.schema` 白名单；多一个键、少一个必填键都会让宿主以 `INVALID_TOOL_OUTPUT` 拒收）：

- **`tier`**
  - 类型：string（必需）
  - 语义：判定当时的档位回显：`peak`（忙时）/ `offPeak`（闲时）/ `flat`（无法判定峰谷，不回显忙闲）
- **`entriesEmpty`**
  - 类型：boolean（必需）
  - 语义：优先级列表为空 = `true`；与「有条目但全被跳过」区分（后者 `false` + 非空 `skipped`）
- **`recommended`**
  - 类型：object（可选）
  - 语义：推荐条目：`{ entryId, instanceLabel, model, reasoningEffort? }`；**没有可用条目时整个键缺席**（不填 null）
- **`skipped`**
  - 类型：array（必需）
  - 语义：覆盖全部未入选条目：`{ entryId, skipReason }`，`skipReason` 取 `instance-broken` / `out-of-window` / `status-missing` / `threshold-reached` / `unavailable` / `lower-priority`

- 结论尚未算出（进程刚起、首次重算之前）→ 回 `entriesEmpty: true` 与空 `skipped`，**不报错**。
- 阈值档与不可用档按**每个实例各自配置**的限制模式判定：阈值语义是「剩余百分比严格小于下限即不可用（恰好等于算可用）」，阈值取该实例自身的三窗口配置，工具**不回显阈值**。
- 只读：不发网络请求、不落盘、不触发刷新、不重算结论（只读结论内存态里最近一份）。

**已下线**：本包在 v0.10.0 之前暴露过单 provider 的 `opencode_go_quota` 工具（只判 OpenCode Go 一家是否还有空闲额度），现由 `cost_route_pick` 取代，工具、具名判定 `evaluateOpencodeGoQuota` 与其专属用例均已删除；阈值能力本身没有消失，改为按实例配置。

## 3 配置与读数内部契约

## 3 配置、存储与读数内部契约

- **实例与路由的唯一真源是宿主持久化领域 `cost_panel`**（`ctx.storageDomain`）：版本 1、单表 `state`、唯一键 `current`，记录两个可选字段 `configProviders` 与 `route`（字段缺失 = 从未持久化，与已持久化的空数组 / 空映射严格区分）。写面经 zod 校验后异步写入、成功后立即可读，不再写回插件配置、
  也不触发插件重挂；失败原样上抛为端点 `500 write-failed`，写入前的有效数据不被覆盖。领域首次为空且旧配置仍有 `configProviders` / `route` 时先规范化并持久化，成功后一次性清除旧键（清除失败只告警，领域数据仍为准）；旧 `providers` 行只读兼容、不迁移不退役不改写。宿主未提供 `storageDomain` 或领域 `open`
  失败时按只读降级：读回落旧键投影、写一律失败，服务出现后下一次读取惰性打开并恢复读写。实现见 `packages/dsh-cost-panel/src/host/behaviors/storage-domain.ts` 与 `storage-migration.ts`。
- 默认值来源 = `packages/dsh-cost-panel/src/shared/config.ts` 的 `DEFAULT_*` 常量与 `packages/dsh-cost-panel/src/host/behaviors/config.ts`、`storage-domain.ts` 的 schema `.default(...)`，设置卡不另存一份。
- **旧 `providers` 行的可编辑字段在实例化后没有卡面写入面**：`warnThreshold` / `lowThresholdPercent` / `progress.dimension` / `quota.*` 仍被读到（进度维度、额度路由判定的阈值消费方），要改只能手改宿主的 provider 配置（profile 的 `cordis.patch.yml`，经 settings
  服务生效）；按实例的阈值请配在实例上。
- **已删键不迁移**：`idleBusy`、`priceTable`、`priceOverrides`，以及 v0.7.0 移除的 `enabled`、`forceInCarousel`、`autoDisabledAt` / `autoDisableReason`、顶层 `autoDisable` 与逐家 `progress.show`（进度条显隐开关）。旧配置文件里的残留**不会报错、
  不会崩**，被 schema 原样透传后忽略，且已无任何读点（`packages/dsh-cost-panel/tests/host/behaviors/config.spec.ts` 已固化该行为）。
- 配置页注册：经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`（槽 key 逐字取包名 `@heavenzhen999/dsh-cost-panel`，卡序由宿主决定，包内不写 order；配置按本包 profile 条目 id 取数）。
- 新增实例弹窗的两级候选：第一级选当前已配置的 DSH provider，候选来自 `/state` 的 `providerCandidates`；第二级选额度类型。
- 快速添加建议是 `/state` 的派生投影，只在 host 一处计算（`packages/dsh-cost-panel/src/host/behaviors/quick-add.ts` 的 `buildQuickAddSuggestions`，复用同一份发现快照、候选表与当前实例列表，不触发第二次发现）：官方通道只按官方 id 映射读数方案、不读也不校验通道地址；自定义通道只在地址规范化后精确命中已登记的官方端点时匹配；空地址、未知地址、同时命中多套方案与中转 / 自建网关一律省略。client 只搬运与归一，不复制规则表。
- 凭据一律经宿主服务自动发现：发现探针从 settings 脱敏投影取该通道 `apiKeyEnv` 引用名，再经 `ctx.credentials.resolve(ref)` 取数；`apiKey` 仍以 `role('secret')` 声明走 dsh-settings 的 secret 侧车，故明文永不随设置快照进浏览器。唯一例外是 open-design：不走宿主凭据服务，只认本机
  AMR 档案 `profiles.prod.controlKey`（`source: 'amr-profile'`）；`configured` / `source` / `masked` / `writable` 除该合成项外均来自 `credentials.describe(ref)`。
- 删除链路：`api.removeInstance` → `store.dropInstance` → `store.reload`，其他实例的取值不变，删到零回到空态。
- 侧边栏额度条挂载在 `sidebar.footer.action` 槽位，常驻一条实例额度条。
- 读数只有一种真源：`/state` 的 `instances[].quota`（读数随实例下发）。同一实例在额度条、详情弹层与设置卡三处取值逐字相同；非 `ok` 结论三面一律不落地数值，失败原因只写在有槽位的额度条与详情两处。
- 当前计费档（`flat` / 忙时 / 闲时）由 host 按时间判定后随 `/state` 下发。
- 落盘口径：会话用量只进内存、**不落盘**——`<DSH_HOME>/cost-panel/sessions/` 目录不应存在；余额面仍落盘 `<DSH_HOME>/cost-panel/balance-cache.json`（`mode 0o600`、密钥字段写前丢弃），该既有例外不在「零落盘」断言范围。详见 [已知限制](../../limits/cost-panel.md)。

## 4 源码与测试布局

- 源码与测试路径（从包 README 下沉的落点）：
  - 侧边栏实例详情弹层：`packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx`
  - 设置卡实例卡：`packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`
  - 新增实例两级弹窗：`packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx`
  - 快速添加匹配（host 纯函数）：`packages/dsh-cost-panel/src/host/behaviors/quick-add.ts`；用例 `packages/dsh-cost-panel/tests/host/behaviors/quick-add.spec.ts`、`packages/dsh-cost-panel/tests/host/routes/state-provider-candidates.spec.ts`
  - 快速添加入口与弹窗：`packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`、`packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.tsx`；用例 `packages/dsh-cost-panel/tests/client/components/settings/quick-add-dialog.spec.tsx`、`settings.spec.tsx`（Q1–Q7）、`packages/dsh-cost-panel/tests/client/behaviors/api.spec.ts`、`store.spec.ts`、`packages/dsh-cost-panel/tests/client/i18n/quick-add-locales.spec.ts`
  - 配置默认值：`packages/dsh-cost-panel/src/shared/config.ts`、`packages/dsh-cost-panel/src/host/behaviors/config.ts`
  - 持久化领域与迁移：`packages/dsh-cost-panel/src/host/behaviors/storage-domain.ts`、`storage-migration.ts`；用例 `packages/dsh-cost-panel/tests/host/behaviors/storage-domain.spec.ts`、`storage-migration.spec.ts`
  - 已删键透传固化用例：`packages/dsh-cost-panel/tests/host/behaviors/config.spec.ts`
- 测试环境：`packages/dsh-cost-panel/vitest.config.ts` 默认 `node`，浏览器半区 spec 用文件头 `@vitest-environment jsdom` 切换；`@deepseek-ai/dsh-client-ui-primitives` / `dsh-scope` / `dsh-timeout` 经 alias 指向
  `tests/stubs/` 忠实替身。
