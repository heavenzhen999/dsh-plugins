# 实现计划

> 本 spec 不触及用户可见界面结构（`ui_design.required = false`），任务不带 `_UI:` 标注。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 单包测试的过滤参数不生效（每次均为全包 suite），验收命令按整包执行；命令输出按仓库输出门落盘，只回退出码与尾部。
> 仓内任务回执与证据落盘约定：每任务完成后在 `task-back/` 落盘 `impl-<任务号>.md` 与命令原始输出 `impl-<任务号>.log`，回执只记录结论与路径。

- [ ] 1. 依赖与事件基础
- [x] 1.1 新增宿主完整轮归集依赖并核实可导入
  - 在包清单声明宿主 `@deepseek-ai/dsh-token-meter` 的 devDependency（`^0.4.0-rc.1` 同款基线线）与 peerDependency（`>=0.4.0-rc.1 <0.5.0`），更新锁文件，不引入其它第三方依赖
  - 从该包 `/client` 入口可导入 `deriveTurnTokenUsage` 及其类型，源码与测试的类型检查均可解析；不把宿主源码复制进本包
  - 可观察完成：包清单与锁文件仅包含上述新增依赖；`pnpm install --frozen-lockfile` 退出码 0；`@deepseek-ai/dsh-token-meter/client` 的导入在类型检查中通过
  - _Boundary: 依赖与包清单_
  - _Requirements: 3.1, 3.3, 5.1_

- [x] 1.2 整理宽松事件形状与样本抽取辅助
  - 保留并整理宿主事件、流记录、usage 样本的宽松结构类型；提供 `assistant/message` 的 `data.usage` 与 `data.stream` 尾部 usage chunk 的统一抽取、finish chunk 判定与原始 usage 计数字段读取
  - 移除仅供旧逐槽累积与旧事件归因使用的辅助（逐事件 provider/model 归因消费不再由本模块承担）；不 import 宿主 d.ts，不保留 `snapshotEvents` 依赖
  - 可观察完成：新旧事件形状（`assistant/message`、`assistant/attempt`、`llm/retry-started`）均可被辅助函数稳定解析；`usage-fold` / `turn-usage` 可直接复用该模块且无重复事件形状定义
  - _Boundary: Host behaviors, event-source_
  - _Requirements: 1.3, 2.2, 3.1, 4.1_

- [ ] 2. 纯读数模块
- [x] 2.1 (P) O(1) 四桶事件折叠与样本统计
  - 按宿主 `tokenUsage` `stateVersion: 3` 语义实现 O(1) 四桶折叠：`assistant/message` 的 `data.usage` / `data.stream` 尾 usage、`assistant/attempt` 尾 usage；同 `(turn, step)` 同桶跳过、不同桶替换、不同键追加；`llm/retry-started` 与带 finish chunk 的 `assistant/attempt` 关槽
  - 实现覆盖窗口样本统计：`usageReports`、可信 `reasoningReports`（有限且 `reasoningTokens <= outputTokens`）、去重 `turns` 与 `steps`；窗口按 `(minSeqExclusive, maxSeqInclusive]` 过滤，缺 `seq` 时用下标兜底
  - 不保留任何按轮次/步骤的 Map 或事件副本；畸形/缺字段样本跳过不抛错；同一事件序列重复折叠结果一致（幂等）
  - 可观察完成：新增纯模块单测通过，同一 fixture 的折叠四桶与宿主 `tokenUsage` 投影 wire view 相等；同键同值不重复计、替换与两种关槽路径均有断言；事件数增长时模块状态为常数个变量
  - _Boundary: UsageEventFold_
  - _Depends: 1.2_
  - _Requirements: 1.3, 2.1, 2.2, 2.4, 4.1, 4.3_

- [x] 2.2 (P) 宿主投影读取适配器
  - 封装 `sessionProjections` 的 live `getProjections(session, ['tokenUsage'])` 与 `getProjectionsFromCache(header, ['tokenUsage'])` 读取；缓存读取不传 `acceptLowerFormatVersion`，只信任当前 Session 格式版本
  - 对服务缺失、方法缺失、抛错、`values.tokenUsage` 缺失、`meta.tokenUsage.error === true`、四桶形状非法、`asOfSeq` 非有限数一律返回不可用（不抛错）；不修改宿主快照对象，不调用 `readSession` 或打开日志
  - 可观察完成：新增适配器单测覆盖正常 live/缓存读数与全部降级分支；服务在调用时惰性求值（启动后挂载也能读到）；返回的投影读数四桶均为非负有限数且带 `asOfSeq`
  - _Boundary: UsageProjectionAdapter_
  - _Requirements: 1.2, 1.3, 2.3_

- [x] 2.3 (P) 完整轮次归集器
  - 按 `turn/start` 到匹配 `turn/end` 切分轮次段，仅对边界完整段调用宿主 `deriveTurnTokenUsage()`；缺结束边界、折叠返回 `undefined`（含非法计数/总量矛盾）或完整段之外带用量样本的轮次按 turn 去重计入 `excludedTurns`，并分别给出 `incomplete-turns` / `unproven-turns` 缺口码；`derive` 抛错按未证明轮次降级
  - 完整轮聚合：`completeTurns` 计数；`reasoningTokens` 仅在至少一个完整轮且全部完整轮都上报 reasoning 时求和给出（否则省略，绝不填 0）；`routes` 仅在至少一个完整轮且全部完整轮都具备 provider/model 归因时按 `provider\0model` 去重、保持首次出现顺序给出；任一轮缺失可选键则整体省略，不部分求和
  - 计算内部 `reasoningState`（`reported` / `unreported` / `none`）供树归集区分「无尝试」与「未上报」；不直接统计 turns/steps/usageReports，不读日志、不写状态
  - 可观察完成：新增聚合单测覆盖完整轮含 reasoning/routes、混合轮缺可选键整体省略、未结束轮与未证明轮排除并暴露、空日志 `none`、`derive` 抛错降级与路线首次出现顺序；同一事件序列重复调用结果相同
  - _Boundary: TurnUsageAggregator_
  - _Depends: 1.1, 1.2_
  - _Requirements: 2.2, 2.5, 3.1, 3.2, 3.3, 3.4_

- [ ] 3. 会话读取编排
- [x] 3.1 单会话来源编排与覆盖度组装
  - 实现异步 `read(sessionId, opts)`：经 seams 读完整事件日志（`sessionQuery.readSession`，live-preferred）并解析 header（live `session.header` 优先，其次日志 header，最后 `resolveHeader` seam）；按序比较并选源：live 投影（`asOfSeq >= 事件尾部 seq` 且无 error）→ 缓存投影（`asOfSeq >= 事件尾部 seq`）→ 事件流 O(1) 折叠；事件不可读时仍可退到投影/缓存给四桶但标 `events-unavailable`
  - 组装新语义：`seqFrom`/`seqTo` 为实际覆盖闭区间（累计从 0 起、空/未覆盖 `seqTo:-1`）；`coverage` 给 `complete`/`sources`/`gaps`/`usageReports`/`reasoningReports`/`completeTurns`/`excludedTurns`；`turns`/`steps` 统计覆盖窗口内带用量样本；reasoning 来自完整轮聚合（全部完整轮才给 `buckets.reasoningTokens`）；`reasoningRatio` 仅在累计、reasoning 可证、`complete===true` 且 `outputTokens>0` 时给出；`routes` 仅累计且聚合给出时出现
  - 不可读结果固定为 `sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、`seqFrom:0`/`seqTo:-1`、四桶 0、无 reasoning/routes，与真实空会话（可读、`complete:true`）可区分；任何 seam 抛错转为缺口/不可读，不向调用方抛错；不保留逐会话/逐槽常驻索引
  - 可观察完成：新增读取器单测覆盖 live 投影主路径、冷会话缓存命中、缓存水位滞后回退事件折叠、无投影服务/无缓存走事件折叠、事件不可读但投影可用、全部不可读、空日志、`meta.error`、空会话 id；输出字段与新 schema 一致且 `read` 不抛错
  - _Boundary: SessionUsageReader_
  - _Depends: 2.1, 2.2, 2.3_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.3_

- [x] 3.2 有界 delta 快照与窗口差分
  - 每次 delta 先计算当前完整累计读数；维护上限 256 项的有界 LRU 快照（每项仅 `seqTo`、四桶、reasoning 状态/可选值）；超过上限淘汰最久未使用项，不随会话数无限增长
  - 首次 delta 以 0 为基线（`seqFrom:0`、窗口为全日志）；后续 `seqFrom = 上次 seqTo + 1`、`seqTo = 当前 seqTo`；四桶取差；reasoning 差值仅在当前与基线均已报告或基线为 `none` 时给出，否则省略；`turns`/`steps`/`usageReports`/`reasoningReports` 对窗口内事件重新统计；delta 省略 `routes` 与 `reasoningRatio`；`complete` 沿用当前累计完整度判据
  - `read(id,{delta:false})` 不写/不消耗游标；后代读取始终累计；空窗口返回四桶 0、计数 0、`seqFrom > seqTo`；淘汰后最早会话再次 delta 以 0 基线重算
  - 可观察完成：读取器单测覆盖首次/后续/空窗口/基线缺失/路由与比例省略/超过 256 会话后淘汰重置/重复查询幂等；测试证明后代读取不推进目标游标
  - _Boundary: SessionUsageReader_
  - _Depends: 3.1_
  - _Requirements: 2.4, 3.5, 4.2_

- [ ] 4. 归集、装配与工具集成
- [x] 4.1 (P) 活跃会话追踪器重写
  - 将旧 `installUsageIndex` 改为只订阅 `session/event` 并更新最近活跃会话 id 的追踪器：只接受非空字符串 id，不读取事件 payload、不累积用量、不创建按会话/轮次的 Map
  - 无事件时返回 `undefined`；订阅仅一次并随 cordis fiber 卸载自动解绑；空 id 忽略
  - 可观察完成：新增追踪器单测证明订阅一次、有效 id 更新、空 id 忽略、无事件返回 undefined；旧 `snapshotEvents` 回填与 `UsageIndexContext` 不再被引用
  - _Boundary: ActiveSessionTracker_
  - _Depends: 1.2_
  - _Requirements: 1.6_

- [x] 4.2 后代归集与覆盖度合并
  - 异步读取目标与唯一后代（后代用累计、不吃 delta 游标）；`scope='session'` 直通；`scope='session-with-subagents'` 经 `traceSession` 枚举并保持 fail-open（抛错/空结果 → 空 ids + `complete:false` + `descendants-incomplete`，可透传 `unresolvedParentId`）
  - 仅含有效来源的后代计入 `count` 与桶/覆盖合计；不可读后代不计数值，向顶层与 `subagents.coverage.gaps` 加 `unreadable-descendant` 且 `complete:false`；覆盖合并对计数求和、`sources`/`gaps` 去重、`complete` 取与；`subagents.coverage.complete` 还要求枚举完整且所有后代可读完整
  - 桶合并：四桶求和；`buckets.reasoningTokens` 仅当无参与者 `reasoningState==='unreported'`、至少一个 `reported` 时求和（`none` 不计也不阻塞）；顶层 `seqFrom`/`seqTo`/`turns`/`steps`/`routes` 只来自目标，`reasoningRatio` 按合并后条件重算；`subagents` 无参与者时桶为四 0 且无 reasoning
  - 可观察完成：归集单测覆盖 scope 直通、冷/不可读后代、reasoning 合并三种状态、覆盖计数/sources/gaps/complete、枚举 fail-open 与 `unresolvedParentId`、delta 只作用目标、顶层字段只来自目标、空后代
  - _Boundary: UsageRollup_
  - _Depends: 3.1, 3.2_
  - _Requirements: 1.5, 2.2, 2.3, 3.5_

- [x] 4.3 工具输出 schema、白名单投影与描述更新
  - 按新输出契约更新输出 schema：`seqFrom`/`seqTo`/`turns`/`steps`/四桶+可选 `reasoningTokens`/新 `coverage`（`complete`/`sources`/`gaps`/`usageReports`/`reasoningReports`/`completeTurns`/`excludedTurns`/可选 `unresolvedParentId`）/可选 `routes[{provider,model}]`/可选 `reasoningRatio`/可选 `subagents{count,buckets,coverage}`；所有 object 节点显式声明 `additionalProperties`，`sources`/`gaps` 限定枚举值
  - 白名单投影保持「不存在的键不得出现」：未上报/不可证 reasoning 省略、routes/ratio/subagents 条件出现；多余键被剥离；`deps.read` 返回 undefined 时构造与读取器同形不可读形状；保留仅 `scope`/`mode` 两个可选参数、只读无副作用、无价格/金额字段与参数
  - 工具 description 更新到新语义：四桶、完整轮 reasoning/routes、coverage 完整性与缺口、seq 范围、delta 限制、只读（README、内部契约 §2.1 与 limits 的完整同步见 5.3）
  - 可观察完成：工具单测覆盖 schema 全节点 `additionalProperties`、两参数与缺省、非法参数被 schema 拦截且不触达 read、省略语义、新 coverage 字段投影、routes 仅 `{provider,model}`、不可读形状、render 单行 JSON、无 price/cost/amount；描述文字含四桶/coverage/scope/mode/只读
  - _Boundary: SessionUsageTool_
  - _Depends: 3.1, 3.2, 4.2_
  - _Requirements: 1.1, 1.4, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.4, 5.1_

- [x] 4.4 宿主组合根接线
  - 组合根扩展 `sessionQuery` 本地结构面（可选 `readSession`/`filterSessions`，保留 `traceSession` 包装与 fail-open）；新增 `sessionProjections`（`ctx.get` 惰性）与 live 会话列表读取的 seams，提供 header 解析（live header 优先，其次 `filterSessions` 按 id 取 header）、日志读取（`readSession`）、live 投影与缓存投影读取
  - 用活跃会话追踪器替换旧 usage 装配；`resolveCurrentSessionId` 保持「活跃会话 id → live 列表末尾 id → 空串」；用 `createUsageReader` 与异步 `usageRollup` 接入工具 `read` 依赖；`inject` 保持 `['webServer','tools','sessionQuery']`，工具注册顺序仍 `session_usage` → `cost_route_pick`，`cost_route_pick` 与路由/调度器装配不变
  - 生产代码不再引用 `installUsageIndex`/`createUsageIndex`/`UsageIndexContext`/`snapshotEvents`
  - 可观察完成：组合根接线测试断言 `createUsageReader`、追踪器、`sessionProjections`、`traceSession` 被接入；真实 `dsh-tools` 注册与输出校验链通过 `session_usage` 新 schema；不再出现旧索引引用
  - _Boundary: HostComposition_
  - _Depends: 3.2, 4.1, 4.2, 4.3_
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 4.2_

- [ ] 5. 测试与契约文档收口
- [x] 5.1 纯模块与读取器测试补齐
  - 新增/补齐 `usage-fold`、`usage-projection`、`turn-usage`、`usage-reader`、`install` 单测，按设计 Testing Strategy 第 1–4、6 项覆盖：两种 usage 形状与关槽/替换幂等、投影与缓存全降级分支、完整轮排除与可选键整体省略、reader 来源优先级与缺口、delta 窗口与 256 淘汰、不可读/空日志/空会话 id
  - 测试以纯替身驱动 seams 与投影服务，不访问真实 `~/.dsh`、真实会话持久化或网络；不依赖宿主私有测试导出；重复查询幂等与内存有界以行为断言钉住
  - 可观察完成：上述新测试文件存在且全部通过；每个设计契约（fold/projection/turn/reader/install）至少有一条失败可定位的断言；测试不写盘
  - _Boundary: 测试面（纯模块与读取器）_
  - _Depends: 3.2, 4.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 5.3_

- [x] 5.2 归集、工具与装配测试更新及旧测试清理
  - 改写 `rollup`、`tools/session-usage`、`apply` 测试以覆盖设计 Testing Strategy 第 5、7、8 项：后代并集与不可读后代、reasoning 合并三态、覆盖合并、fail-open 与 `unresolvedParentId`、工具新 schema 白名单与省略语义、真实 `dsh-tools` 校验链、组合根接线；删除旧 `usage-index.spec.ts` 与 `usage.spec.ts`（由新 spec 测试取代）
  - 清理旧 `usage-index.ts` 与旧逐槽索引相关导入/注释/测试夹具；扫描包内无 `installUsageIndex`/`createUsageIndex`/`snapshotEvents` 生产引用
  - 可观察完成：归集/工具/装配测试全部通过；旧测试文件移除且无悬空引用；`apply` 测试证明 `session_usage` 输出通过真实 schema 校验与注册顺序未变
  - _Boundary: 测试面（归集/工具/装配）_
  - _Depends: 4.4_
  - _Requirements: 1.4, 1.5, 1.6, 2.2, 2.3, 3.4, 3.5, 5.1, 5.3_

- [x] 5.3 README、内部契约 §2.1 与 limits 同步及旧→新口径对照
  - 就地改写 `packages/dsh-cost-panel/README.md`、`README.en.md` 与 `docs/limits/cost-panel.md` 中 `session_usage` 相关条目：新字段语义（四桶、完整轮 reasoning/routes、`seqFrom`/`seqTo`、`coverage.complete/sources/gaps/completeTurns/excludedTurns`、省略条件、delta 限制）、旧→新对照与迁移影响（含移除 `reasoningFromSeq`、`routes` 形状变化、`reasoningRatio` 出现条件）
  - 就地改写 `docs/projects/internal-contracts/cost-panel.md` §2.1 的 `session_usage` 契约与 `coverage` 说明到新口径（参数、只读与无金额约定不变；补齐完整轮 reasoning/routes、`seqFrom`/`seqTo`、新 `coverage` 字段、省略条件、delta 限制、不可读/空会话区分、事件流兜底与旧→新迁移影响）；§2.2 `cost_route_pick` 契约不变
  - 移除/更正已被消除的旧限制（冷会话降级、订阅起点之前不可用、内存线性累积），登记仍然存在的限制（投影不含 reasoning、未结束轮不可补、投影缓存可能滞后或不挂载、无可用来源时降级）与需真实宿主运行期/人工验证的事项（projcache 挂载、真实冷会话投影读取）；不把未证实结论写成已证实
  - 可观察完成：中英 README、内部契约 §2.1 与 limits 对同一事实只有一种说法（不保留新旧两套口径）；§2.1 的 `session_usage` 契约与 `coverage` 说明已更新为新字段语义且 §2.2 未被改动；字段/语义与实现及工具 description 一致；人工验证项列明且未写成已通过
  - _Boundary: 文档与限制文档_
  - _Depends: 4.4_
  - _Requirements: 5.1, 5.2, 5.4, 5.5_

- [x] 5.4 包级验证与残留清理
  - 运行本包测试、类型检查与构建，命令输出落盘 `task-back/impl-5.4.log`（只回退出码与尾部 ≤40 行）；运行 `node scripts/check-repo.mjs` 捕获仓库门禁结果
  - 扫描本包源码/测试/文档无旧口径残留（旧 `coverage` 形状、`reasoningFromSeq`、旧 routes 桶、`snapshotEvents`、旧不可读零值形状），并确认 README、limits 与 `docs/projects/internal-contracts/cost-panel.md` §2.1 与实现一致
  - 可观察完成：包测试、类型检查、构建与仓库门禁退出码 0（环境阻断时写明）；扫描结果清零；日志存在且未访问真实用户配置目录
  - _Boundary: 包级验证与残留清理_
  - _Depends: 5.1, 5.2, 5.3_
  - _Requirements: 5.1, 5.3, 5.4, 5.5_

- [ ] 6. 收尾：特性级校验
- [x] 6.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 6.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 6.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 6.1、6.2 与逐任务评审读的是同一份证据，同一份证据只跑一次，没有各跑一次
  - 将已有最终结论、日期与证据路径写入 `spec.json.validation` 的 `final_verdict`、`final_closed_at`、`final_closeout`；不以 `phase` 或任务勾选替代验收证据，任务勾选只作进度
  - 可观察完成：`spec.json.validation` 的 `final_closeout` 指向 `task-back/` 下存在的证据文件（相对规格目录），且能按该路径复跑得到相同退出码
