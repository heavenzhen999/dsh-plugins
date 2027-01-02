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
  - 参数：仅两个可选字符串枚举——`scope?: 'session' \| 'session-with-subagents'`（缺省 `'session'`）、`mode?: 'cumulative' \| 'delta'`（缺省 `'cumulative'`）；非法值在 schema 层被 `defineTool` 拦截且不调用 `deps.read`；不提供时间窗 / 轮次 / 模型筛选
  - 说明：只读读取当前会话的 token 用量读数（四桶、完整轮 reasoning / routes、覆盖度）；读数**不含计价与金额**（价表、`priceOverrides`、`estimate` 与账本已在 v0.4.0 整体移除）
  - 只读、无副作用：不发网络请求、不落盘、不修改会话或配置、不注册定时器；本包**无**任何写工具
  - 输出经 `defineTool` 输出 schema 白名单投影（所有 object 节点 `additionalProperties: false`，不存在的可选键不得出现）；`render` 返回单行 JSON 文本

- **来源选择、事件流兜底与不可读**：
  - 每次读取经宿主 `sessionQuery.readSession` 读事件日志（header 解析：live `session.header` 优先，其次日志 header，最后 `filterSessions` 按 id 取 header），并按来源优先级选四桶：live `tokenUsage` 投影（`sessionProjections.getProjections(session, ['tokenUsage'])`，来源 `projection`）→ 投影缓存（`sessionProjections.getProjectionsFromCache(header, ['tokenUsage'])`，来源 `projection-cache`；不传 `acceptLowerFormatVersion`，只认当前会话格式版本、不跨格式）→ 事件流 O(1) 四桶折叠（`foldUsageEvents`，来源 `events`）。
  - live 投影 / 缓存仅在快照合法（四桶为非负有限数、`asOfSeq` 有限）、无 `meta.tokenUsage.error`、且水位 `asOfSeq >= 事件尾部 seq` 时采用；服务 / 方法缺失、抛错、值缺失、形状非法、水位滞后或缓存未命中 / 解码失败时顺次回退下一种来源。`asOfSeq < 尾部 seq` 的滞后来源不得用旧值冒充当前尾部。
  - 事件日志不可读（`readSession` 缺失 / 抛错 / 返回非法）但 live 或缓存投影可用时仍返回投影四桶：`sources` 为对应投影来源，`gaps:['events-unavailable']`，`complete:false`，`seqFrom:0`，`seqTo` 取投影水位 `asOfSeq`，`turns` / `steps` / `usageReports` / `reasoningReports` / `completeTurns` / `excludedTurns` 均为 0，无 reasoning / routes / ratio。
  - 事件与投影均不可用（或会话 id 为空串）时返回不可读读数：`seqFrom:0`、`seqTo:-1`、`sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、四桶 0、无 reasoning / routes / ratio、各计数 0；与真实空会话（可读、`complete:true`、`sources` 含实际来源、无 `unreadable-session`、`seqTo:-1`）可区分。任何 seam 抛错都转为缺口码或不可读读数，不向调用方抛错。
  - 冷会话与历史会话同样经投影缓存或事件日志读取；无常驻逐会话 / 逐槽索引（`UsageEventFold` O(1) 状态）。

- **输出字段（`RollupReading` / `SessionReading` → 工具白名单投影）**：

| 字段 | 类型 | 出现条件 | 语义 |
| --- | --- | --- | --- |
| `scope` / `mode` | `'session' \| 'session-with-subagents'` / `'cumulative' \| 'delta'` | 恒出 | 入参回显 |
| `sessionId` | string | 恒出 | 目标会话 id（可为空串的不可读情形） |
| `asOf` | number | 恒出 | 读数生成时间，epoch ms（不是 ISO 串） |
| `seqFrom` / `seqTo` | number | 恒出 | 目标会话本次实际覆盖的事件序号闭区间（含端点）：累计从 0 起（从日志开头）；空 / 未覆盖为 `seqFrom:0, seqTo:-1`；delta 首次为 0、后续为上次 `seqTo+1..当前 seqTo`，空窗口 `seqFrom > seqTo`；只描述目标会话 |
| `turns` / `steps` | number | 恒出 | 覆盖窗口内带用量样本的去重 turn / `(turn, step)` 数；事件不可读为 0 且带 `events-unavailable`；只来自目标会话 |
| `buckets` | `{uncachedInputTokens, cacheReadTokens, cacheWriteTokens, outputTokens, reasoningTokens?}` | 恒出 | 四个必填 number 来自投影 / 缓存 / 事件折叠；可选 `reasoningTokens` 仅至少一个完整轮且全部完整轮都上报 reasoning（有限且 `reasoningTokens <= outputTokens`）时出现（明确上报 0 保留 0，否则整体省略、绝不填 0） |
| `reasoningRatio` | number | 可选 | 仅累计模式、`buckets.reasoningTokens` 出现、`coverage.complete === true` 且 `buckets.outputTokens > 0` 时出现：`reasoningTokens / outputTokens`；delta 与不完整读数省略 |
| `coverage` | `UsageCoverage` | 恒出 | 完整性、来源、缺口、上报计数、完整 / 排除轮次；字段见下 |
| `routes` | `{provider: string, model: string}[]` | 可选 | 仅累计模式且至少一个完整轮、全部完整轮都有非空 `provider` / `model` 归因时出现；按 `provider\0model` 去重、保持首次出现顺序；delta 或归因不全时整体省略，不部分求和；顶层只来自目标会话 |
| `subagents` | `{count, buckets, coverage}` | 仅 `scope='session-with-subagents'` | 只计入有可读来源的后代；`coverage` 可多 `unresolvedParentId` |

- **`coverage`（`UsageCoverage`）字段**：

| 字段 | 类型 | 必需 | 语义 |
| --- | --- | --- | --- |
| `complete` | boolean | 是 | 单会话：事件可读且 `excludedTurns === 0`；顶层 `session-with-subagents`：目标完整且 `subagents.coverage.complete`；`subagents.coverage`：枚举完整、所有枚举到的后代可读且各自完整 |
| `sources` | 来源枚举数组 | 是 | 实际采用的来源，去重保序（`projection` → `projection-cache` → `events` → `none`）；`none` 表示该范围无可读来源（单会话不可读时恰为 `['none']`）；`session-with-subagents` 为参与者来源合并，`subagents.coverage.sources` 为可读后代来源合并（无可读后代时为空数组） |
| `gaps` | 缺口码数组 | 是 | 覆盖缺口原因，去重；见缺口码全表 |
| `usageReports` | number | 是 | 覆盖窗口内带合法 usage 样本的事件数（事件不可读为 0） |
| `reasoningReports` | number | 是 | 覆盖窗口内带可信 reasoning（有限且 `reasoningTokens <= outputTokens`）的样本数 |
| `completeTurns` | number | 是 | 经宿主 `deriveTurnTokenUsage` 证明的完整轮数 |
| `excludedTurns` | number | 是 | 未闭合、折叠失败或完整段之外带用量样本的轮数（按 turn 去重） |
| `unresolvedParentId` | string | 否 | 仅 `subagents.coverage`：枚举祖先链断裂时的首个未解析父 id |

- **来源枚举**：`projection`（live `getProjections`）、`projection-cache`（`getProjectionsFromCache`）、`events`（事件日志折叠）、`none`（无可读来源）。
- **缺口码全表**：`unreadable-session`（目标会话无可读来源：无 live / 缓存投影且事件日志不可读或缺失）、`unreadable-descendant`（枚举到但不可读的后代，不计入数值，计入顶层与 `subagents.coverage.gaps`）、`events-unavailable`（事件日志不可读，无法证明轮次 / 计数；投影可用时四桶仍给出）、`incomplete-turns`（缺 `turn/end` 的未闭合轮）、`unproven-turns`（边界看似完整但 `deriveTurnTokenUsage` 返回 `undefined` / 抛错，或完整段之外带用量样本的轮）、`descendants-incomplete`（后代枚举 `complete:false` 或枚举器 fail-open）。
- **完整轮 reasoning / routes 规则**：按 `turn/start` 到匹配 `turn/end` 的闭环段调用宿主 `deriveTurnTokenUsage()` 归集；未结束、缺结束边界或无法证明的轮次不补算、不混入，按 turn 去重计入 `excludedTurns` 并分别给出 `incomplete-turns` / `unproven-turns`（`derive` 抛错按未证明轮次降级）。`buckets.reasoningTokens` 仅在至少一个完整轮且全部完整轮都上报 reasoning 时求和给出；`routes` 仅在至少一个完整轮且全部完整轮都具备 `provider/model` 归因时去重给出；任一完整轮缺可选键则该字段整体省略（不填 0、不部分求和）。即使四桶来自投影或缓存，`turns` / `steps` / 覆盖率计数与 reasoning / routes 仍来自事件日志的窗口统计与完整轮归集；单会话 `complete` 为 `excludedTurns === 0`。
- **`mode='delta'` 限制与语义**：每次 delta 先计算当前完整累计读数；维护上限 256 项的 LRU 快照（每会话仅 `seqTo`、四桶、reasoning 状态与可选 reasoningTokens；读取时刷新顺序，超过上限淘汰最久未用项）。首次 delta 以 0 为基线（`seqFrom:0`、窗口为全日志、四桶与计数取当前全量）；后续 `seqFrom = 上次 seqTo + 1`、`seqTo = 当前 seqTo`，四桶取差，`turns` / `steps` / `usageReports` / `reasoningReports` 对 `(上次 seqTo, 当前 seqTo]` 窗口内事件重新统计，`reasoningTokens` 仅在当前与基线均已上报（或基线为 `none`）时取差，否则省略；空窗口返回四桶 0、计数 0 且 `seqFrom > seqTo`；`complete` 沿用当前累计完整度判据。delta 省略 `routes` 与 `reasoningRatio`。仅 delta 读取写快照；累计读取（`mode='cumulative'`）不消耗游标；超过 256 个会话淘汰后，该会话下次 delta 重新以 0 为基线。后代读取始终累计、不消耗游标。
- **`scope='session-with-subagents'` 合并规则**：经 `traceSession` 枚举后代并保持 fail-open（抛错 / 结果非法 / `complete:false` → 空或给定 ids、`complete:false`，`gaps` 含 `descendants-incomplete`，可透传 `unresolvedParentId`，只 `warn` 不抛错）。`subagents.count` 只计可读后代（不含目标自身与不可读后代）；不可读后代不计入 `count`、四桶与计数，并向顶层与 `subagents.coverage.gaps` 加 `unreadable-descendant`、`complete:false`。`subagents.buckets` 对可读后代四桶求和；`reasoningTokens` 仅在参与合并的可读后代中无「未上报」且至少一个「已上报」时求和（没有尝试的 `none` 不计也不阻塞），否则省略；无参与者时四桶 0、无 reasoning。`subagents.coverage` 的计数为可读后代求和、`sources` / `gaps` 为去重并集、`complete` 要求枚举完整且所有枚举到的后代可读且各自完整。顶层 `coverage` 的计数与 `sources` / `gaps` 为目标与可读后代合并，`complete` = 目标完整且 `subagents.coverage.complete`；顶层 `seqFrom` / `seqTo` / `turns` / `steps` / `routes` 只来自目标；顶层 `reasoningRatio` 在累计模式下按合并后的桶重算（条件同单会话）；delta 只作用于目标会话，后代始终累计且不消耗游标。
- **旧→新口径对照与迁移影响**：

| 旧口径 | 新口径 | 迁移影响 |
| --- | --- | --- |
| `seqFrom` 为订阅起点 / 上次续读起点（无订阅时 0） | 实际覆盖闭区间下界：累计 0（日志开头）；delta 上次 `seqTo+1`；空 / 未覆盖 `0` 搭配 `-1` | 调用方按 `seqFrom..seqTo` 判断窗口，不再用 0 假装已覆盖全部 |
| `seqTo` 为最近处理事件 seq；不可读为 0 | 实际覆盖到的最高事件 seq；空 / 未覆盖 `-1` | 不可读不再与空会话 / 零用量混淆（另看 `complete` / `gaps`） |
| `coverage` 只有 `usageReports` / `reasoningReports` / `reasoningFromSeq?` | 新增 `complete` / `sources` / `gaps` / `completeTurns` / `excludedTurns`；保留 `usageReports` / `reasoningReports`；移除 `reasoningFromSeq` | 调用方改读 `coverage.complete` / `gaps` 判断可信度；`reasoningFromSeq` 不再存在（由完整轮覆盖与计数替代） |
| 顶层无 `complete`；仅 `subagents.coverage.complete` | 顶层与 `subagents.coverage` 均有 `complete` | 顶层不完整现在显式可见 |
| `routes[].{provider,model,reports,buckets}` 逐事件累积 | `routes[].{provider,model}` 去重路线清单，来自完整轮；省略旧 `reports` / `buckets` | 需要逐路由 token 拆分的调用方需另建数据源；本包不再提供未证明的逐路由桶 |
| `reasoningRatio` 只要 reasoning 存在且 output>0（含部分覆盖） | 仅累计、reasoning 可证、`coverage.complete===true`、`outputTokens>0` 时出现 | 不完整读数不再给出可能失真的比例 |
| `buckets.reasoningTokens` 逐事件按槽累积 | 完整轮次聚合且全部完整轮都上报时才出现 | 未结束轮不补算；部分轮缺上报时整体省略 |
| 不可读会话返回 `seqFrom:0` / `seqTo:0` 全零 `zeroReading` | 不可读：`seqFrom:0` / `seqTo:-1`、`sources:['none']`、`gaps:['unreadable-session']`、`complete:false` | 与真实空会话（`complete:true`、合法来源）可区分 |
| `complete:false` 仅表示后代枚举下界 | 同左，且进一步区分轮次排除、事件不可读、不可读后代等缺口码 | 调用方按 `gaps` 区分缺失类型 |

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
