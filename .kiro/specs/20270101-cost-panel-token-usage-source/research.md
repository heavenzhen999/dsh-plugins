# 调研与设计决策：20270101-cost-panel-token-usage-source

## 概要

- **功能**：`20270101-cost-panel-token-usage-source`（`B-09`）
- **调研范围**：既有系统扩展与复杂集成（改造 `dsh-cost-panel` 的会话用量读数链路）
- **差距分析结论（kiro-validate-gap，2027-01-01）**：
  - 当前读数只覆盖已订阅的 live 会话且按 `(turn, step)` 常驻累积，冷会话返回伪装成零值的空读数；投影、缓存冷读、完整轮归集三个宿主能力都尚未接入。
  - 宿主已提供 `tokenUsage` 投影（O(1) 四桶，`stateVersion: 3`）、`getProjectionsFromCache()`（零盘 I/O）、`deriveTurnTokenUsage()`（完整轮次含 reasoning/routes）与 `sessionQuery` 冷读；但投影不含 reasoning、缓存行可能滞后、完整轮归集对生命周期不完整的轮次返回 `undefined`。
  - 输出语义 `seqFrom` / `coverage` / `complete` 需围绕「实际覆盖范围、完整性、缺口原因」重定，并同步工具 schema、README、limits 与测试；旧字段与旧测试的耦合是主要破坏面。

## 调研日志

### 现有读数链路（代码库）

- **参考来源**：`packages/dsh-cost-panel/src/host/behaviors/usage-index.ts`、`install.ts`、`rollup.ts`、`tools/session-usage.ts`、`host/index.ts`、`tests/host/**`、`docs/limits/cost-panel.md`、`packages/dsh-cost-panel/README.md`。
- **发现**：
  - `createUsageIndex` 订阅 `session/event`，装配时对 `ctx.sessions.list()` 返回的 live 会话调用 `snapshotEvents()` 回填；无快照或冷会话不在 `sessions` 映射中，`read()` 返回 `undefined`，工具层 `zeroReading()` 输出 `seqFrom: 0`、四桶全 0、`coverage: {usageReports:0, reasoningReports:0}`。
  - `SessionState.counts` / `reasoningBySlot` 是 `(turn, step)` → 桶的常驻 Map，随轮次线性增长且不回收；`sessions` Map 也不回收。
  - `readingOf` 的 `seqFrom` 为「上次读取开始的覆盖下界」（累计首次为 0，delta 为上次 `seqTo + 1`），`seqTo` 为最近处理事件 seq；`coverage` 只有 usage/reasoning 上报次数与 `reasoningFromSeq`，顶层没有 `complete`，只有 `subagents.coverage.complete` 承载 `traceSession` 的枚举完整性。
  - `routes` 目前从事件 `message.source` 逐事件累积（每事件 `reports:1` + 桶），与总量共用同键幂等规则；`reasoning` 逐事件按槽累积并做 `reasoning <= output` 过滤。
  - `session_usage` 工具 schema 为白名单投影：`scope` / `mode` / `sessionId` / `asOf` / `seqFrom` / `seqTo` / `turns` / `steps` / `buckets` / `reasoningRatio` / `coverage` / 可选 `routes[]` / 可选 `subagents`；`subagents` 只允许 `count` / `buckets` / `coverage`。
  - 组合根 `host/index.ts` 的 `descendantEnumerator` 已包装 `ctx.sessionQuery.traceSession`，fail-open 返回 `{ids: [], complete:false}`；`currentSessionId` 取最近活跃会话，无事件时取 live 列表末尾。`inject = ['webServer','tools','sessionQuery']`，其它服务（`sessions`、`settings` 等）按惰性 `ctx.get` 读取。
- **影响**：需求 1/2/3/4 均落在 `usage-index.ts` 读数层、`rollup.ts` 归集层、`tools/session-usage.ts` 输出层与 `host/index.ts` 装配层；`install.ts` 的 event 订阅回填路径需要被替换或降级为兜底。既有测试（`usage-index.spec.ts`、`rollup.spec.ts`、`session-usage.spec.ts`、`apply.spec.ts`）与 limits/README 均绑定旧口径，必须同批改写。

### 宿主投影与缓存读取（外部依赖）

- **参考来源**：`~/Workspaces/deepseek-harness/packages/llm/token-meter/src/usage-projection.ts`、`turn-usage.ts`、`README.zh.md`、`packages/session/session-projection/src/index.ts`、`packages/session/session-data-persisted/src/index.ts`、`docs/subsystems/session-projection.zh.md`、`docs/subsystems/session-query.zh.md`、`packages/session-query/session-query/src/observation.ts`。
- **发现**：
  - `tokenUsage` 投影 key=`tokenUsage`，`stateVersion: 3`，wire view 为 `{uncachedInputTokens, outputTokens, cacheReadTokens, cacheWriteTokens}` 的 O(1) 总量；状态含 `totals` 与 `last {turn, step, buckets}` 单槽，不含 reasoning。`llm/retry-started` 或到达 `finish` chunk 的 `assistant/attempt` 关槽；同 `(turn,step)` 样本替换、不同键追加。
  - `sessionProjections.getProjections(session, keys)` 同步读 live 会话，返回 `{asOfSeq, values, meta}`，`meta[key]` 含 `seq`、`stateVersion`、`registered`、`error`；投影单位未注册时 `values` 不含该 key。`getProjectionsFromCache(header, keys, {acceptLowerFormatVersion?})` 零 I/O 读取持久化缓存行，无可用行或 `sessionData`/cache 缺失时返回 `undefined`；`values` 只含可用的已注册 wire key，`asOfSeq` 是缓存记录自身水位、可能滞后于当前日志，返回的 `meta` 不携带 `error`（行无 stop）。
  - 缓存行的 `stateVersion` 必须与当前注册单位匹配（不兼容行被丢弃）；`acceptLowerFormatVersion` 只影响 Session 格式版本，不跳过 stateVersion 校验。
  - `deriveTurnTokenUsage(events)` 从 `@deepseek-ai/dsh-token-meter/client` 导出：按 `turn/start`→`turn/end` 逐 attempt 折叠，返回 `uncachedInputTokens` / `outputTokens` / `totalTokens` 与可选 `cacheReadTokens` / `cacheWriteTokens` / `reasoningTokens` / `routes`；任一生命周期边界缺失、未结束 attempt、非法计数或精确总量矛盾时返回 `undefined`；可选桶仅当每次参与 attempt 都上报才出现；`routes` 为去重后的 `{provider, model}[]`，**不含逐路由桶拆分**。
  - `totalTokens` 是 prompt（uncached + cache read/write）加 output 的精确总量；`reasoningTokens` 是 output 子集。
  - `sessionQuery` 提供 `readSession(sessionId)`（完整原始日志快照，live-preferred）、`observeSession(sessionId, {projectionMode})`（获准的只读切面，含 `header`、`projections?`、`data`、`events` 已弃用、`readEvents`）、`listSessions`/`filterSessions`（header 列表）、`traceSession`（`complete:false` 时带 `unresolvedParentId`）。
  - `session_usage` 当前 `package.json` 未声明 `@deepseek-ai/dsh-token-meter` 依赖；直接 import `deriveTurnTokenUsage` 需补依赖声明或走宿主可注入的等价面（见「Research Needed」）。
- **影响**：四桶主路径可复用 `tokenUsage` 投影；reasoning/routes 必须基于事件日志调用 `deriveTurnTokenUsage()`（或其等价纯折叠）；`routes` 的逐路由桶拆分无法从 `deriveTurnTokenUsage()` 输出直接得到，输出语义需在设计中明确（保留原形状还是收窄为路线清单），这是 `B-Q4` 的核心决策之一。缓存读取可能滞后，输出必须用 `seqTo`/`asOfSeq`/完整性字段如实暴露，不得把缓存水上界当前尾部。

### 需求-资产映射

| 需求 | 现状 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 1 冷/历史会话可读、投影主路径与事件流兜底 | `usage-index` 仅 live 订阅 + `snapshotEvents` 回填；冷会话 `undefined` → `zeroReading` | **Missing** | 需新增投影来源（live + cache）与冷读事件流兜底；需解析冷会话 header（`sessionQuery`）与会话不可读语义。 |
| 1 后代并集与不可读后代 | `rollup` 只合并内存中已有读数的后代，冷后代被跳过且 `count` 不含 | **Missing** | 后代枚举已由 `traceSession` 提供，但每个后代需按同源解析链路读取，并把不可读后代暴露为缺口而非静默跳过。 |
| 2 `seqFrom`/`coverage`/`complete` 重定 | 旧 `seqFrom` 为订阅/游标下界；顶层无 `complete`；`coverage` 只有上报计数 | **Constraint / Missing** | 需定义新输出形状、`complete` 的判定规则与缺口原因枚举；旧测试与 limits 需迁移。 |
| 3 reasoning/routes 精确归集 | 逐事件按槽累积并过滤脏值；routes 逐事件带桶 | **Missing** | 需按完整轮次折叠（`deriveTurnTokenUsage` 语义）：未结束/不可证轮次排除并暴露；可选字段全有才出；routes 形状需设计定稿。 |
| 4 常数级常驻状态 | 每会话 `counts` / `reasoningBySlot` 随轮次增长 | **Missing** | 兜底事件折叠需改为 O(1) 常数状态或按需折叠；不能为历史会话永久保留逐槽索引。 |
| 5 测试/文档/limits 同步 | 测试与 limits 绑定旧口径 | **Constraint** | `tests/host/**`、README（中英）、`docs/limits/cost-panel.md`、工具 description 需同批更新并给旧口径对照。 |
| 相邻契约：只读、无金额、两参数、`cost_route_pick` 不变 | 已存在测试 | **Constraint** | 改造不得引入写盘/网络/金额；`subagents` 三键与 schema 白名单需按新语义调整。 |

### Research Needed（留给设计阶段核查）

1. `deriveTurnTokenUsage` 的导入与打包方式：`@deepseek-ai/dsh-token-meter` 是否可加入本包依赖并由宿主加载同一实例；若宿主未安装该包时的降级策略（动态 import / 本地纯折叠实现二选一）。
2. 冷会话 header 的取得路径与代价：`traceSession` / `filterSessions(['id'])` / `listSessions` 的边界（会话不存在、未持久化、祖先断裂），以及 `getProjectionsFromCache` 对未 seeded/无缓存行 header 的返回。
3. 事件日志读取路径与成本：live 会话用 `sessionQuery.readSession` 还是 `Session.snapshotEvents`（后者已标记 deprecated、新调用禁止）；冷会话 `readSession` 的缺失/损坏/格式不兼容处理；是否需要 `observeSession` 作为投影读取的补充。
4. `tokenUsage` 投影缓存滞后与 `asOfSeq` 语义：如何在输出中表达「覆盖到 seq X」而不断言缓存等于当前尾部；`meta` 缺省/错误与单位未注册的降级判定。
5. 输出语义 `B-Q4`：顶层与 `subagents` 的 `complete` 定义、`coverage` 子字段、`routes` 形状（保留逐路由桶还是改为路线清单）、`reasoningRatio` 在新口径下是否保留、`delta` 模式与投影/事件混合来源的一致性；是否有字段需要删除/更名及迁移影响。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 方案 A：就地扩展现有 `usage-index` + `rollup` | 在 `usage-index.ts` 内加投影/缓存适配与冷读分支，保留现有 Map 与 `rollup` 接口 | 新增文件最少，测试可局部改写 | 现有类已承担订阅/回放/幂等/游标/coverage 多职责；继续扩会膨胀，且 `counts` 逐槽 Map 与投影 O(1) 语义冲突，难彻底消除内存累积 | 改动集中但可维护性差 |
| 方案 B：新建分层读数模块 | 新增投影来源适配（live + cache）、事件日志折叠（含完整轮 derive）、输出投影/覆盖度组装；`usage-index` 退化为兜底纯折叠或删除订阅索引；`rollup` 改为按 id 异步取读数 | 职责清晰、O(1) 约束可测、冷/热路径同构、便于替换兜底 | 文件与测试面增多，需同时改组合根/工具/rollup/schema | 与仓库「rue 模块分层」约定一致（behavior 文件单职责） |
| 方案 C：混合（推荐） | 以新「读数来源解析」为单一入口：live 投影 → cold cache → 事件流兜底（按需折叠）；完整轮次聚合单独模块；保留 `rollup` 只做树归集与覆盖合并；删除 `usage-index` 的常驻逐槽索引 | 平衡改动面与职责清晰；主路径可独立测试；兜底可按需读日志不驻留 | 仍是较大改造；需细致的降级与输出契约测试 | 最契合需求 1–4 与既有 fail-open 风格 |

## 实施复杂度与风险

- **工作量**：L（1–2 周）——跨 5 个读数/工具/装配模块与 4 个测试面，还要同步文档、schema 与 limits；新增冷读、完整轮归集与输出语义重定。
- **风险**：中高——宿主投影缓存/冷读的可用性与时序并非插件可控（需运行期探活与降级）；输出 schema 语义变化会破坏旧调用方与大量测试；`deriveTurnTokenUsage` 的 routes 信息不含逐路由桶，需在设计阶段裁决输出形状；`@deepseek-ai/dsh-token-meter` 依赖与宿主加载一致性未验证。

## 面向设计阶段的建议

- 偏好方案 C（分层 + 按需兜底），把「来源选择」「事件折叠」「树归集」「工具投影」拆成可单测的纯/异步模块。
- 设计阶段必须定稿 `B-Q4` 输出语义（含 `seqFrom`/`coverage`/`complete`、`routes` 形状、`reasoningRatio` 去留与旧口径对照），并按需求 2/3 的约束校验每个字段；若发现与既有用户可见契约冲突且无法从 brief/来源判定，停止并报告 `BLOCKER`。
- 需带入下一阶段的调研项见上节 1–5；真实宿主中投影缓存是否挂载列为运行期/人工验证项，不以自动化断言冒充。

---

## 设计综合与决策（kiro-spec-design，2027-01-01）

### 综合视角

- **泛化**：冷/热会话、当前/后代、投影/事件流兜底在需求 1–4 中都是同一个底层问题的变体——「为一个会话产出一份带来源与覆盖度声明的读数」。因此设计统一为一个按会话解析的 `SessionUsageReader`：先拿会话身份与日志，再按优先级选择四桶来源（live 投影 → 缓存投影 → 事件流 O(1) 折叠），同一路径同时服务目标会话与后代会话；不按 scope 复制两套逻辑。
- **自建与采纳**：完整轮次归集直接采纳宿主 `@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage()`，不自建 attempts 归一化逻辑（避免双口径）；四桶投影直接采纳 `sessionProjections` 的 `tokenUsage` 单元；仅保留宿主不提供的两项自建面：（1）无投影/缓存缺口时的 O(1) 事件折叠，按宿主 `tokenUsage` `stateVersion: 3` 语义镜像并用单测钉住；（2）输出组装、`coverage` 覆盖度与有界 delta 游标。`sessionQuery` 采纳 `filterSessions`（仅取 header）、`readSession`（完整原始日志）与 `traceSession`（后代树）。
- **简化**：不保留旧的 `session/event` 用量累积索引、逐槽 `counts`/`reasoningBySlot` Map 与 `snapshotEvents` 回填；`session/event` 订阅只保留「最近活跃会话 id」追踪这一项 O(1) 职责。不新增配置开关、不落盘、不引入缓存目录；投影缓存缺席时直接走事件日志兜底。不新增金额/计价或筛选参数。

### 决策 1（`B-Q4`）：输出语义与旧口径对照

- **背景**：旧 `seqFrom` 是订阅/游标下界，顶层没有 `complete`，`coverage` 只有上报计数与 `reasoningFromSeq`，`routes[]` 带逐路由桶；换源后旧口径无法表达完整性与排除范围。
- **考虑过的备选**：
  1. 保留旧字段形状与含义，仅补数据源（不可行：旧 `seqFrom` 会把缓存水位或未覆盖历史说成全量，且无法表达完整轮排除）。
  2. 改回完全按事件流全量折叠（放弃投影主路径：恢复内存/冷读问题）。
  3. 新口径：`seqFrom`/`seqTo` 表示本次读数实际覆盖的闭区间事件序号；`coverage` 显式给出 `complete`、`sources`、`gaps`、上报计数、`completeTurns`/`excludedTurns`；`routes` 收敛为 `deriveTurnTokenUsage()` 能证明的 `{provider, model}[]` 去重路线清单；`reasoningRatio` 仅在累计模式且整体覆盖完整时可计算时出现。
- **选定做法**：
  - 顶层 `seqFrom` 为 0（从会话日志开头覆盖）或 delta 窗口的 `上次 seqTo + 1`；`seqTo` 为实际覆盖到的最高事件 seq，空日志/未覆盖为 `-1`；这两个字段只描述目标会话。
  - `coverage` 新增 `complete`（顶层与 `subagents` 均有）、`sources`（`projection` / `projection-cache` / `events` / `none` 的出现集合）、`gaps`（`unreadable-session` / `unreadable-descendant` / `events-unavailable` / `incomplete-turns` / `unproven-turns` / `descendants-incomplete`）、`completeTurns`、`excludedTurns`；移除 `reasoningFromSeq`（不再有加载点起算的 reasoning，改由完整轮覆盖度表达）。
  - `buckets.reasoningTokens` 只在所有完整轮都上报 reasoning 时求和给出，否则省略（绝不填 0）；`turns`/`steps` 统计覆盖窗口内带用量样本的去重 turn 与 `(turn, step)`。
  - `routes` 仅累计模式、仅目标会话、且所有完整轮都具备路线归因时出现，形状为 `{provider, model}[]`；旧 `routes[].reports` 与 `routes[].buckets` 移除（完整轮折叠不暴露逐路由桶，避免自建第二套归因口径）。
  - `reasoningRatio` 仅在 `mode='cumulative'`、`buckets.reasoningTokens` 存在、`coverage.complete===true` 且 `buckets.outputTokens > 0` 时给出，值 = `reasoningTokens / outputTokens`；delta 与不完整覆盖时省略。
  - `complete` 判据：会话可读（有来源或确证的空会话）且事件日志可读（能证明轮次）且 `excludedTurns===0`；`scope='session-with-subagents'` 还要求后代枚举 `complete:true`、所有枚举到的后代可读且各自完整。不可读后代不计入 `count`/桶合计，只以 `gaps` 与 `complete:false` 暴露；`subagents.count` 仍为「枚举到且有读数的后代数」。
- **理由**：直接对应需求 2/3 的「实际覆盖范围 + 完整性 + 未上报≠0 + 完整轮排除」，每个字段都能从现有来源机械判定，且不把不可证的信息伪装成数值。
- **取舍与迁移影响**：破坏性字段变化集中在 `seqFrom` 语义、顶层新增 `complete`、`coverage` 新字段、`routes` 形状、`reasoningRatio` 出现条件、移除 `reasoningFromSeq`；README、limits 与测试同批给出旧→新对照。旧调用方若只读四桶与 `scope`/`mode` 参数保持可用；按旧 `routes[].reports`/`buckets` 消费的调用方需迁移。
- **后续事项**：真实宿主中 `sessionProjections`/`tokenUsage` 是否挂载、缓存行是否存在的运行期确认列入 limits 的人工验证事项。

### 决策 2：来源优先级、兜底与内存

- **选定做法**：每个会话先尝试 `sessionQuery.readSession(sessionId)` 取完整原始事件日志（live-preferred），再解析 header（live `session.header` 优先，否则 `filterSessions` 按 id 取 header）。四桶按序取：live `getProjections(session, ['tokenUsage'])` 的值（`meta.tokenUsage.error !== true` 且 `asOfSeq >= 事件尾部 seq`）→ `getProjectionsFromCache(header, ['tokenUsage'])` 的值（`asOfSeq >= 事件尾部 seq`，不传 `acceptLowerFormatVersion`）→ `foldUsageEvents(events)`（O(1)，镜像宿主 `stateVersion: 3`）。投影/缓存水位早于事件尾部或服务/单元缺席即走事件折叠；事件日志不可读时仍可退到投影/缓存给四桶，但 `complete:false`、`gaps` 含 `events-unavailable`、reasoning/routes 省略。
- **内存**：删除逐会话 `counts`/`reasoningBySlot` Map 与 `sessions` 累积索引；事件折叠为调用内 O(1) 状态；delta 只保留有界 LRU（上限 256 个会话）每项 O(1) 快照（`seqTo`、四桶、reasoning 状态/值），超限淘汰最久未用项。满足需求 4 的常数级要求，且重放幂等由折叠规则本身保证。
- **降级**：`sessionProjections` 用 `ctx.get` 惰性读取；`sessionQuery` 保持必需注入（现有契约），其 `readSession`/`filterSessions` 缺失或抛错按 `events-unavailable`/不可读处理，不向模型抛错。

### 决策 3：完整轮次聚合与依赖

- **选定做法**：把原始事件按 `turn/start`..`turn/end` 切成轮次段；仅对完整边界段调用 `deriveTurnTokenUsage(segment)`，返回 `undefined` 的段与未闭合/越界带用量事件的轮次计入 `excludedTurns` 并写入 `gaps`（`incomplete-turns` 或 `unproven-turns`）。每个完整轮的结果汇总 reasoning（全部完整轮都带该键才求和）、routes（全部完整轮都带且去重并集才输出）；`completeTurns` 计数。`turns`/`steps`、`usageReports`/`reasoningReports` 另由事件样本扫描统计（覆盖窗口内）。
- **依赖**：`@deepseek-ai/dsh-token-meter` 加入 `devDependencies` 与 `peerDependencies`（与 `@deepseek-ai/dsh-tools` 同款，范围 `>=0.4.0-rc.1 <0.5.0`），静态导入其 `/client` 的 `deriveTurnTokenUsage`；不复制其源码到本包。四桶兜底折叠为按宿主 `tokenUsage` 语义的本地实现（已在既有 MIT 声明覆盖范围内，如新增复制性材料则按合规要求同步声明）。

### 风险与缓解

- 宿主投影缓存/投影单元未挂载或滞后 → 事件日志兜底 + `sources` 标注 + limits 保留运行期验证项；单测覆盖无服务、无缓存行、`asOfSeq` 滞后、`meta.error`。
- 宿主 `deriveTurnTokenUsage` 版本行为变化 → 依赖 peer 范围锁定 0.4.x；测试用固定事件 fixture 钉住聚合与排除口径；不复制实现。
- 输出语义破坏旧调用方 → 在 `session_usage` description、README（中英）与 limits 给出旧→新字段对照；schema 白名单与真实 `defineTool` 校验测试同步更新。
- 冷会话 `readSession` 读盘失败/会话损坏 → 返回可识别缺口（`events-unavailable` / `unreadable-session`），不抛错、不伪造零值。
- 长会话逐调用读日志的时间成本 → 只做调用内 O(1) 折叠、不常驻；设计不引入定时器或后台索引；`getProjectionsFromCache` 优先用于四桶以减少对缓存可用的会话重复折叠。

### 设计校验记录（kiro-validate-design）

- **日期**：2027-01-01
- **结论**：**GO**（0 轮修订；关键问题 0 条）。
- **评审摘要**：设计覆盖全部 24 条需求级验收标准，来源优先级、完整轮排除、覆盖度缺口与有界内存均有可测契约；输出语义 `B-Q4` 在决策 1 定稿并给出旧→新对照；边界与文件结构一致，无孤立组件，可拆解为有界任务。
- **要点**：采纳宿主 `tokenUsage` 投影与 `deriveTurnTokenUsage()`，仅自建 O(1) 事件兜底折叠与覆盖度/有界 delta 编排；旧 `usage-index` 常驻索引与逐槽 Map 被移除。

### 任务评审记录（kiro-spec-tasks）

- **日期**：2027-01-01
- **覆盖评审**：需求 24/24 全部映射到任务；设计组件、契约、集成点、运行期前置条件与验证关注点均有承接任务。
- **可执行性评审**：18 个子任务均为有界交付；每个可执行子任务含可观察完成条件；依赖/边界标注与设计一致；收尾三票 V1/V2/V3（6.1/6.2/6.3）齐全、非可选、非并行、未合并。
- **任务图合理性评审**：`PASS`（模式：`inline`）。无隐藏前置条件、无排序/边界归属错误、无需求/设计/任务图矛盾。并行任务：2.1、2.2、2.3、4.1（边界互不重叠，4.1 已声明 `_Depends: 1.2_`）。
