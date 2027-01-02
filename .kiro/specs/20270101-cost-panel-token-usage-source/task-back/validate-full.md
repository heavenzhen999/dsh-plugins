RC=0 ｜ 失败清单=无

# 特性级校验报告（task 6.1）· 20270101-cost-panel-token-usage-source

- 校验日期：2027-01-02
- 校验对象：worktree `auto-f34480c4`，HEAD `ec03518`（`feat(20270101-cost-panel-token-usage-source): 5.4 验证与残留清理`），除本报告外工作区干净（`git status --porcelain` 仅新增 `task-back/validate-full.md`）
- 结论：**GO**
- 未满足需求 IDs：**无**

## 结论与判断依据

**GO**。判断依据：

1. 全量门禁证据 `task-back/validate-full.log`（控制器已跑，RC=0）：`pnpm check:all` 15 项全部 `ok`（lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:gov / check:rule-cases / typecheck / test / build），日志末尾 `check:all 通过（15 项）`；其中本包 `packages/dsh-cost-panel test: Test Files 94 passed (94) / Tests 2332 passed (2332)`。按同一证据只跑一次纪律**未重跑**。
2. 启动冒烟证据 `task-back/smoke.log`（`PATH` 注入 dsh CLI 后 `pnpm smoke`，RC=0）：dsh `0.4.0-rc.2`，临时 `DSH_HOME` 与仓内 profile 隔离；8 个 bundle 包产物齐全、8 个条目均在 roster 中、服务启动 URL 可达（根路径 303）、零未激活条目。
3. 24 条验收标准（1.1–1.6、2.1–2.5、3.1–3.5、4.1–4.3、5.1–5.5）逐条有实现落点与判别性测试（文档类需求 5.1–5.5 有对应文档落点），覆盖矩阵 24/24。
4. 跨任务契约一致、设计组件/数据流/文件布局端到端对齐、边界无溢漏。
5. 残余的真实宿主运行期/人工验证项已按需求 5.5 如实登记，**未被宣称已证实**，不构成本次自动校验失败（见文末清单）。

证据新鲜度：`validate-full.log` mtime 01:18:56 晚于 HEAD 提交 01:14:10 与全部源码/文档改动；HEAD 之后代码无改动。

## 全量门禁证据

| 项 | 值 |
| --- | --- |
| 命令 | `pnpm check:all`（日志首行 `$ node scripts/check-all/index.mjs`） |
| RC | 0 |
| 失败清单 | 无 |
| 15 项 | lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build 全部 `ok` |
| 本包测试 | `packages/dsh-cost-panel test: 94 passed (94) files / 2332 passed (2332) tests` |
| 日志路径 | `task-back/validate-full.log`（856 行；末行 `check:all 通过（15 项）`） |
| 采用方式 | 直接采用控制器已落盘证据，不重跑 |

## 启动冒烟证据

| 项 | 值 |
| --- | --- |
| 命令 | `PATH` 注入 dsh CLI 后 `pnpm smoke`（`node scripts/install/smoke.mjs`） |
| RC | 0 |
| 失败清单 | 无 |
| 环境 | dsh `0.4.0-rc.2`；临时 `DSH_HOME` 与仓内 profile 隔离 |
| 结果 | 8 个 bundle 包 × `lib/index.js` 产物齐全；8 个包链入 profile；8 个条目均在 roster 中；服务启动 URL 可达，根路径 303；零未激活条目 |
| 日志路径 | `task-back/smoke.log` |

## V1 四项

1. **全量测试套件**：采用 `task-back/validate-full.log`（RC=0，15/15 ok，失败清单=无），未重跑。
2. **需求覆盖矩阵**：24/24 条验收标准全部覆盖，未满足 IDs = 无（逐条矩阵见下）。
3. **跨任务一致性**：通过。fold / projection / turn / reader / rollup / tool / host 接口类型、字段、来源与缺口枚举、reasoning 三态、delta 语义、coverage 合并与不可读形状、schema 与实现输出一致；实现、测试、README（中英）、`docs/limits/cost-panel.md`、内部契约 §2.1、工具 description 对同一契约表述一致，§2.2 未改（详见下节）。
4. **设计端到端对齐**：通过。design.md 列出的新组件全部有代码落点，数据流与依赖方向符合 Boundary Commitments，File Structure Plan 与实际布局一致，Testing Strategy 1–8 有对应测试、9–10 有对应文档与约束证据（详见下节）。

## 需求覆盖矩阵（24/24）

说明：路径相对仓库根；测试名为 `tests/host/` 下对应 spec 的 `it` 标题（节选判别性用例）。

| 需求 ID | 实现位（文件 · 函数/结构 · 行） | 测试位 / 文档位 | 状态 |
| --- | --- | --- | --- |
| 1.1 | `packages/dsh-cost-panel/src/host/behaviors/usage-reader.ts` `createUsageReader.read` L382-473（冷会话读日志/投影/缓存）；`src/host/index.ts` `readLog` L499-513、`resolveHeader` L484-496、`liveSession` L474-481 | `tests/host/behaviors/usage-reader.spec.ts`「冷会话缓存命中：live 无会话时用日志 header 读取缓存并采用缓存四桶」L155、「无投影服务时走事件折叠」L314；`apply.spec.ts`「装配执行：readSession 事件流路径输出通过真实 dsh-tools 输出 schema 校验」L815 | 满足 |
| 1.2 | `src/host/behaviors/usage-projection.ts` `readingOf` L50-87、`createProjectionReader` L106-122；`usage-reader.ts` live/cache 选源 L416-435 | `tests/host/behaviors/usage-projection.spec.ts`「正常返回四桶与 asOfSeq，只请求 tokenUsage key」L113、「冷会话 header 命中返回四桶与 asOfSeq，不传 acceptLowerFormatVersion」L176；`usage-reader.spec.ts`「live 投影主路径：水位达到事件尾部时采用 live 四桶并标记 projection 来源」L112 | 满足 |
| 1.3 | `usage-reader.ts` 回退链 L421-435、`gaps` 组装 L456-464；`usage-fold.ts` `foldUsageEvents` L86-125；`event-source.ts` `rawUsageOf` L113-117 | `tests/host/behaviors/usage-reader.spec.ts`「缓存水位滞后于事件尾部时回退事件折叠」L243、「无投影服务时走事件折叠」L314、「事件不可读但 live 投影可用时仍返回四桶并标记 events-unavailable」L370；`usage-fold.spec.ts` v1/v2 同四桶与关槽用例 L82-260 | 满足 |
| 1.4 | `usage-reader.ts` `unreadableReading` L195-220（`sources:['none']` / `gaps:['unreadable-session']` / `seqTo:-1`）；`src/host/tools/session-usage.ts` `unreadableReading` L186-207 | `usage-reader.spec.ts`「全部不可读时返回固定的 unreadable-session 形状」L439 vs「空日志可读时返回 complete 的空会话读数并与不可读区分」L466；`tools/session-usage.spec.ts`「会话不可读（read → undefined）：与读取器同形的不可读形状，不抛错且过 schema」L605 | 满足 |
| 1.5 | `src/host/behaviors/rollup.ts` `createRollup.read` L202-272、`isReadable` L82-86、枚举 fail-open L187-200；`src/host/index.ts` `descendantEnumerator` L372-394 | `tests/host/behaviors/rollup.spec.ts`「合并可读后代（冷会话 projection-cache + projection + events 混合来源）：桶/计数求和、sources 固定顺序去重」L214、「不可读后代不计 count/桶/计数，向顶层与 subagents 加 unreadable-descendant 且 complete=false」L427、「枚举器抛错：fail-open 为空 ids/complete=false，resolve 且不读后代、warn 一次」L938 | 满足 |
| 1.6 | `src/host/tools/session-usage.ts` 工具名 L213、参数 L224-235、description L214-223、只读执行 L240-264；`src/host/behaviors/install.ts` 追踪器 L19-35；`src/host/tools/index.ts` `TOOL_UNITS` L22-25；`src/host/index.ts` `inject` L49 | `tests/host/tools/session-usage.spec.ts`「注册一次，工具名逐字为 session_usage，description 覆盖新语义」L124、「参数只有 scope / mode 两个可选枚举，无价格/金额参数」L149、「非法参数值：schema 层拦下…不穿透到读数层」L190、「只读无副作用：重复调用结果一致且不改动读数对象」L209；`tests/host/behaviors/install.spec.ts` 订阅契约 L50-174；`apply.spec.ts`「inject 声明保持 [webServer, tools, sessionQuery]」L702、注册顺序断言 L1013-1014 | 满足 |
| 2.1 | `usage-reader.ts` `seqFrom:0`/`seqTo` L450-451、`orderedEvents` L170-182、缓存/投影水位 L421-435、不可读 `0..-1` L199-200、delta L319-320 | `usage-reader.spec.ts` live 主路径断言 `seqFrom:0, seqTo:4` L112、「冷会话缓存命中…」L155、「空日志可读…」`seqFrom:0, seqTo:-1` L466、「后续 delta 以 prev.seqTo+1 为窗口起点…」L1021；`session-usage.spec.ts` 完整新输出投影 L330 | 满足 |
| 2.2 | `usage-fold.ts` `summarizeUsageSamples` L131-167（usageReports / reasoningReports / turns / steps）；`turn-usage.ts` 缺口 L180-183；`usage-reader.ts` coverage L456-464；`rollup.ts` coverage 合并 L231-255 | `tests/host/behaviors/usage-fold.spec.ts`「usageReports 计合法样本，reasoningReports 仅计有限且 <= outputTokens 的可信 reasoning」L413、「样本窗口按 (minSeqExclusive, maxSeqInclusive] 过滤并只统计窗口内样本」L458；`turn-usage.spec.ts` 未闭合/未证明缺口用例 L207/L241；`rollup.spec.ts`「计数求和、gaps 去重并集、sources 固定枚举顺序去重、complete 取与」L839 | 满足 |
| 2.3 | `usage-reader.ts` `complete = aggregate.excludedTurns === 0` L439；`rollup.ts` `subagentsComplete` L229-230、顶层 `complete` L251；`usage-projection.ts` `meta.error` 拒收 L56-60 | `usage-reader.spec.ts`「未闭合轮次的 reasoning 与 routes 不计入，complete 为 false 且省略 reasoningRatio」L803、「delta 的 complete 与 gaps 沿用当前累计完整度判据」L1327；`rollup.spec.ts`「不可读后代…complete=false」L427、「枚举 complete=false…complete=false」L906、「空后代且枚举完整：…complete=true」L1005 | 满足 |
| 2.4 | `usage-reader.ts` `applyDelta` L312-373、`deltaReasoning` L291-300、`upsertSnapshot` L302-310；`session-usage.ts` `mode` → `delta` 映射（`src/host/index.ts` L527-531） | `usage-reader.spec.ts`「首次 delta 以 0 为基线返回全日志窗口并省略 routes 与 reasoningRatio」L994、「后续 delta 以 prev.seqTo+1 为窗口起点差分四桶并仅统计新事件样本」L1021、「空窗口返回四桶 0、计数 0 且 seqFrom 大于 seqTo」L1058、「同一日志重复累计查询与重复 delta 查询均幂等」L1412；`session-usage.spec.ts`「合法参数原样透传（scope=session-with-subagents / mode=delta）」L201 | 满足 |
| 2.5 | `event-source.ts` `usageCountsOf` L128-153（reasoning 仅有限时出现）；`turn-usage.ts` 可选字段整体省略 L143-173；`rollup.ts` `combineBuckets` L129-163；`session-usage.ts` `projectBuckets` L115-125 | `tests/host/behaviors/turn-usage.spec.ts`「混合轮中任一轮缺 reasoning 时整体省略 reasoningTokens，绝不填 0」L141、「上报的 reasoning 为 0 仍视为已上报并参与求和」L124；`rollup.spec.ts` reasoning 合并三态 L627-838；`session-usage.spec.ts`「未上报 reasoning：输出不含 reasoningTokens / reasoningRatio」L431、「明确上报 reasoning=0 与 ratio=0：键存在且值为 0」L443；`event-source.spec.ts`「reasoningTokens 缺省或非有限时省略该键（绝不填 0），为 0 时保留」L215 | 满足 |
| 3.1 | `turn-usage.ts` `aggregateTurnUsage` L75-193（`turn/start`..`turn/end` 切段 L83-99、仅完整段调用 `derive` L103-112） | `tests/host/behaviors/turn-usage.spec.ts`「完整轮聚合 reasoning 求和与 routes 去重并保持首次出现顺序（真实宿主 derive）」L81、「未闭合轮（缺 turn/end）计 excludedTurns 与 incomplete-turns，且不调用 derive」L207、「边界完整但 derive 返回 undefined（真实 derive 的非法计数与总量矛盾）计入 unproven-turns」L241、「derive 抛错按未证明轮次降级…其余完整轮仍汇总」L309 | 满足 |
| 3.2 | `turn-usage.ts` `excludedTurns` / `gaps` L180-192；`usage-reader.ts` coverage 投影 L459-463 | `turn-usage.spec.ts`「完整段之外带用量样本的轮按 turn 去重计入 unproven-turns」L350、「未闭合轮与未证明轮同时存在时按 turn 去重排除并给出两种缺口码」L366；`usage-reader.spec.ts` 未闭合轮用例 L803 | 满足 |
| 3.3 | `turn-usage.ts` reasoning 求和仅全有 L143-151、routes 仅全有归因 L153-173；`hasRouteAttribution` L61-65 | `turn-usage.spec.ts`「混合轮中任一轮缺 reasoning 时整体省略…」L141、「混合轮中任一轮缺 routes 时整体省略 routes，reasoning 仍可求和」L158、「route 归因不完整（provider/model 为空）时整体省略 routes」L175、「route 的 model 为空或 provider/model 非字符串时整体省略 routes」L187；`session-usage.spec.ts` 省略语义 L431/L443/L464 | 满足 |
| 3.4 | `turn-usage.ts` routes 按 `provider\0model` 去重保序 L153-172；`session-usage.ts` `projectRoutes` L169-174 | `turn-usage.spec.ts`「routes 按 provider\0model 去重：同 provider 不同 model 分开，重复路线保持首次出现位置」L102；`session-usage.spec.ts`「routes 仅保留 {provider, model}，多余键被剥离」L508 | 满足 |
| 3.5 | `rollup.ts` 目标 delta、后代 `{delta:false}` L205/L217、`subagents.coverage` 独立 L231-241、顶层合并 L248-270；`usage-reader.ts` delta 仅目标快照 L318/L371 | `rollup.spec.ts`「顶层 seqFrom/seqTo/turns/steps/routes 只来自目标，不聚合后代」L326、「delta=true 时 routes/reasoningRatio 省略；delta 只作用目标，后代读 {delta:false} 且不吃游标」L375；`usage-reader.spec.ts`「后代或其他会话的读取不推进目标游标」L1152 | 满足 |
| 4.1 | `usage-fold.ts` `foldUsageEvents` 常数标量状态（`totals` + 单 `last` 槽）L86-125；`summarizeUsageSamples` 常数标量 L131-167；`usage-reader.ts` 无逐槽 Map（仅 256 项 delta 快照 L253/L380） | `tests/host/behaviors/usage-fold.spec.ts`「只保留最近一个槽位：跨多个 (turn, step) 后旧键不常驻，重报旧键按新槽追加」L391、「纯函数幂等：同一事件序列重复折叠结果一致且不修改入参」L336；`usage-reader.spec.ts`「重复查询幂等且每次读取重新取事件，不保留常驻事件副本」L969 | 满足 |
| 4.2 | `usage-reader.ts` `USAGE_DELTA_CAPACITY = 256` L253、`upsertSnapshot` LRU 淘汰 L302-310；不保留历史逐会话累积索引，按需读取 L376-473 | `usage-reader.spec.ts`「超过 256 个会话后淘汰最久未使用项，并刷新被再次 delta 读取的会话」L1434、「累计读取不刷新 LRU 顺序，最久未使用会话仍会被淘汰重置」L1480；`rollup.spec.ts` 空后代用例 L1005 | 满足 |
| 4.3 | `usage-fold.ts` 纯函数无副作用 L86-125；`turn-usage.ts` `aggregateTurnUsage` 纯函数不修改入参 L75-193；`usage-reader.ts` 按需重算无累积状态 L382-473 | `usage-fold.spec.ts` 幂等且不修改入参 L336；`turn-usage.spec.ts`「同一事件序列重复调用结果相同且不修改事件」L451；`usage-reader.spec.ts`「同一日志重复累计查询与重复 delta 查询均幂等」L1412 | 满足 |
| 5.1 | `src/host/tools/session-usage.ts` output schema L71-107、白名单投影 L115-183、description L214-235；README 中英、limits、内部契约 §2.1 同步（见右列） | 文档落点：`packages/dsh-cost-panel/README.md` L78-97、`README.en.md` L97-115、`docs/limits/cost-panel.md` L43-54/L89-117、`docs/projects/internal-contracts/cost-panel.md` §2.1 L64-124；测试：`session-usage.spec.ts` schema L228-328/description L124、`apply.spec.ts` M2 真实 `ToolRuntime.register` + `validateJsonSchemaValue` L1060-1128；门禁 `check:docs` 通过 | 满足 |
| 5.2 | 旧→新对照与迁移影响成文：`README.md` L85-97、`README.en.md` L104-115、`docs/limits/cost-panel.md` L89-103、`docs/projects/internal-contracts/cost-panel.md` §2.1 L112-124（含兜底/未上报/不完整判定 L72-111） | 文档落点同上；测试：`session-usage.spec.ts`「白名单：顶层与嵌套多余键全部被剥离（price/cost/secret/reasoningState/reasoningFromSeq 等）」L535、schema 与省略语义用例 L228-489；门禁 `check:docs` 通过 | 满足 |
| 5.3 | 测试面：`tests/host/behaviors/usage-fold.spec.ts`、`usage-projection.spec.ts`、`turn-usage.spec.ts`、`usage-reader.spec.ts`、`install.spec.ts`、`rollup.spec.ts`、`apply.spec.ts`、`tests/host/tools/session-usage.spec.ts`、`event-source.spec.ts`；旧 `usage-index.spec.ts` / `usage.spec.ts` 已删除 | 覆盖 Testing Strategy 1–8：fold L82-559、projection L112-415、turn-usage L81-489、reader L112-1506、rollup L143-1060、install L50-174、session-usage L123-675、apply L691-1128；全量日志本包 94 files / 2332 passed | 满足 |
| 5.4 | `docs/limits/cost-panel.md` L89-112：旧限制（冷会话降级/订阅起点前不可用/内存线性累积）更正并给出旧→新对照；仍有限制逐条登记（投影不含 reasoning、未结束轮不可补、缓存滞后/不挂载、事件不可读、单次读取线性成本、无来源降级）L105-112 | 文档落点同上；测试/窗口证据：`validate-full.log` `check:docs` ok；残留扫描见下节（旧口径仅存于对照表与白名单负例） | 满足 |
| 5.5 | `docs/limits/cost-panel.md` L114-117 明确标注「仍需真实宿主运行期 / 人工验证，尚未自动化证实」及四项待验证事项；本报告「残余人工验证项」再次如实登记 | 文档落点：`docs/limits/cost-panel.md` L114-117、本文件；无自动化测试要求，未宣称已通过 | 满足 |

## 跨任务一致性核对

- **接口/类型链**：`event-source.ts`（`SessionEventLike`、`BucketTotals`、`rawUsageOf`/`hasFinishChunk`/`usageCountsOf`/`turnStepOf`）→ `usage-fold.ts`（`FourBucketTotals`、`foldUsageEvents`、`summarizeUsageSamples`）→ `usage-projection.ts`（`SessionProjectionsLike`、`ProjectionReader`、`createProjectionReader`）→ `turn-usage.ts`（`RouteRef`、`ReasoningState`、`TurnUsageAggregate`、`aggregateTurnUsage`）→ `usage-reader.ts`（`UsageReaderSeams`、`UsageCoverage`、`SessionReading`、`createUsageReader`）→ `rollup.ts`（`RollupReading`、`SubagentsSummary`、`createRollup`）→ `tools/session-usage.ts`（`UsageToolDeps`、schema、白名单投影）→ `host/index.ts`（唯一装配点）。各层导入均为向下依赖，无反向导入。
- **字段与枚举**：`sources` 四值（`projection`/`projection-cache`/`events`/`none`）与 `gaps` 六值（`unreadable-session`/`unreadable-descendant`/`events-unavailable`/`incomplete-turns`/`unproven-turns`/`descendants-incomplete`）在 reader 类型、rollup 合并、tool schema/`normalizeSources`/`normalizeGaps`、README、limits、内部契约 §2.1 中一致。
- **reasoning 三态**：`reported` / `unreported` / `none` 由 `turn-usage.ts` 产出，`rollup.ts` 合并规则（`none` 不阻塞、`unreported` 阻塞、`reported` 求和）与文档一致；工具输出不含内部 `reasoningState`（`rollup.ts` `stripInternal` L66-80、`session-usage.ts` 白名单）。
- **delta 语义**：累计读取不写游标、首次以 0 为基线、后续 `prev.seqTo+1..seqTo`、空窗口 `seqFrom > seqTo`、省略 `routes`/`reasoningRatio`、LRU 256、后代不吃游标——实现（`usage-reader.ts` L291-373、`rollup.ts` L203-271）与测试、README、limits、内部契约 §2.1 L110-111 一致。
- **coverage 合并与不可读形状**：不可读固定 `sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、`seqFrom:0`/`seqTo:-1`、四桶 0；`session-with-subagents` 只计可读后代、不可读后代加 `unreadable-descendant`、枚举不完整加 `descendants-incomplete`、`unresolvedParentId` 仅进 `subagents.coverage`——实现、测试与四份文档一致。
- **schema 与实现输出**：`USAGE_OUTPUT_SCHEMA` 所有 object 节点 `additionalProperties: false`；输出投影条件展开保证「不存在的键不出现」；真实 `dsh-tools` 校验链通过（`apply.spec.ts` M2）；旧键 `reasoningFromSeq` 被白名单剥离（`session-usage.spec.ts` L535）。
- **文档一致性**：中英 README、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md` §2.1 与工具 description 对字段、来源、缺口、省略条件、比例条件、delta 限制、旧→新迁移影响表述一致；§2.2 `cost_route_pick` 的 diff 仅上下文、未改。
- **契约判别性**：`pnpm check:all` 中 `check:docs`、`check:code`、`typecheck`、`test` 全部 `ok`；残留扫描（本规格源码/测试/文档）`TBD|TODO|FIXME|HACK|XXX` 0 命中、密钥赋值模式 0 命中。

## 设计端到端对齐

- **组件落点**（对照 design.md Components and Interfaces）：
  - `UsageEventFold` → `src/host/behaviors/usage-fold.ts`（`foldUsageEvents`、`summarizeUsageSamples`）
  - `UsageProjectionAdapter` → `src/host/behaviors/usage-projection.ts`（`createProjectionReader`）
  - `TurnUsageAggregator` → `src/host/behaviors/turn-usage.ts`（`aggregateTurnUsage`，经 `@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage`）
  - `SessionUsageReader` → `src/host/behaviors/usage-reader.ts`（`createUsageReader`、`DeltaSnapshot` LRU 256）
  - `ActiveSessionTracker` → `src/host/behaviors/install.ts`（`installActiveSessionTracker`）
  - `UsageRollup` → `src/host/behaviors/rollup.ts`（`createRollup`、`combineBuckets`/`mergeSources`/`mergeGaps`）
  - `SessionUsageTool` → `src/host/tools/session-usage.ts`（`registerUsageTool`、`USAGE_OUTPUT_SCHEMA`）
  - `HostComposition` → `src/host/index.ts`（`apply` 内装配 seams、tracker、reader、rollup、tool；`inject` 保持三项）
- **数据流/依赖方向**：Tool → Rollup → Reader → Seams/Projection/Fold/Turn；Host 装配 Tool 与 ActiveSessionTracker。纯模块（event-source / usage-fold / usage-projection / turn-usage）不依赖编排器，不 import 宿主 d.ts，不复制宿主源码；唯一宿主归集依赖为 `@deepseek-ai/dsh-token-meter/client`（`package.json` dev `^0.4.0-rc.1` + peer `>=0.4.0-rc.1 <0.5.0`，`pnpm-lock.yaml` 同步）；`usage-reader.ts` 仅被 `rollup.ts`/工具类型/宿主装配引用；`host/index.ts` 为唯一装配点。
- **File Structure Plan**：旧 `src/host/behaviors/usage-index.ts`、旧 `tests/host/behaviors/usage-index.spec.ts`、旧 `tests/host/usage.spec.ts` 已删除；新文件 `usage-fold.ts`、`usage-projection.ts`、`turn-usage.ts`、`usage-reader.ts` 与对应 spec、`install.ts`/`install.spec.ts` 齐备；`rollup.ts`、`apply.spec.ts`、`tools/session-usage.ts`、`host/index.ts`、README 中英、limits、内部契约 §2.1、`package.json` 均已按计划更新。
- **Testing Strategy 1–8**：1 fold（`usage-fold.spec.ts`）、2 projection（`usage-projection.spec.ts`）、3 turn-usage（`turn-usage.spec.ts`）、4 reader（`usage-reader.spec.ts`）、5 rollup（`rollup.spec.ts`）、6 install（`install.spec.ts`）、7 tool（`tools/session-usage.spec.ts`）、8 apply（`apply.spec.ts`，含真实 `dsh-tools` 注册校验与注册顺序 `session_usage` → `cost_route_pick`）均有对应文件与用例；第 10 项以 reader「>256 淘汰」与代码审查（无逐槽常驻 Map）作证据，未新增基准测试（与设计一致）。
- **文档同步 9/10**：README 中英 / limits / 内部契约 §2.1 / 工具 description / 测试对字段、旧→新对照、兜底与仍有限制、人工验证项一致；第 10 项的性能/长会话压测归人工验证项，未谎称已证实（见 design.md Testing Strategy 与 limits L117）。

## 边界与范围核对

- **改动范围**（`git diff --stat 4604fab..HEAD`，15 个规格实现提交至 `ec03518`）：仅 `packages/dsh-cost-panel/**`（src host behaviors / tools / index、tests、package.json、README 中英）、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md`、`pnpm-lock.yaml`、`.kiro/specs/20270101-cost-panel-token-usage-source/{tasks.md,task-back/*.md}`，以及两项必要清理：`packages/dsh-git-worktree/src/host/behaviors/fork-inherit.ts` 注释中旧 `usage-index.ts` 范式引用改为现存 `install.ts`（仅注释 2 行）、`docs/standards/05-测试与能力降级.md` 降级登记表更新旧 spec 引用并新增 `cost-panel-session-projections` 行（3 行）。
- **无越界**：未改宿主 DSH 代码、未改 `@deepseek-ai/*` 包、未改其它插件行为（`dsh-git-worktree` 仅注释）、未新增配置键/REST 路由/持久化/外部事件/界面结构、未改 `cost_route_pick` 与额度卡行为；`spec.json` 全程未改（`git diff 4604fab..HEAD -- spec.json` 为空）；`tasks.md` 仅 1.1–5.4 勾选与必要文本，无 `_Blocked:_`；无 Implementation Notes 节（无待处理横切结论）。未发版（`package.json` 版本未动，仅新增依赖）、HEAD 不被任何远端分支包含、当前分支无 upstream（未推远端）。
- **残留扫描**：本规格源码/测试/文档无旧口径生产残留：`usage-index|installUsageIndex|createUsageIndex|UsageIndexContext|snapshotEvents` 在 `packages/dsh-cost-panel/src`、`tests` 0 命中；`reasoningFromSeq` 仅出现在 README/limits/内部契约的旧→新对照表与工具白名单负例测试中（用于断言旧键被剥离）；`TBD/TODO/FIXME/HACK/XXX` 0 命中；密钥赋值模式 0 命中。
- **任务状态**：1.1–5.4 全部 `[x]`；6.1（本任务）、6.2、6.3 待后续收尾，不据此判 NO-GO；无 `_Blocked:_`。逐任务评审回执 `task-back/review-1.1.md` … `review-5.4.md` 均为 `APPROVED`。

## 残余人工验证项（未自动化证实，不宣称已通过）

以下事项与 `docs/limits/cost-panel.md` L117 一致，自动化证据（含本报告全量门禁与冒烟）**未覆盖**，属真实宿主运行期/人工验收残余项：

1. 真实宿主是否挂载 `ctx.sessionProjections`；真实冷会话调用 `getProjectionsFromCache` 是否命中（含水位与实际读取结果）。
2. 真实冷会话/历史会话经投影缓存或 `sessionQuery.readSession` 的实际读取结果与水位（自动化仅用纯替身与合成事件验证）。
3. 真实长会话运行期表现：单次读取耗时 / CPU、delta 快照超过 256 项后的淘汰与重置、常驻内存表现（自动化仅以 reader 单测与代码审查作约束证据）。
4. `register()` 返回的 disposer 是否随插件 fiber 卸载、热重载是否重复注册未证实。
5. 人工验收（`dsh plugin --profile web add` + 重启后核对余额卡 / 设置卡 / 工具清单）仍需由人执行；执行会话不触碰真实 `~/.dsh` profile。

## 证据文件清单

- `task-back/validate-full.log`：全量门禁原始输出（`pnpm check:all`，15 项全 `ok`，`check:all 通过（15 项）`，本包 94 files / 2332 tests passed；RC=0，采用未重跑）。
- `task-back/smoke.log`：启动冒烟原始输出（`pnpm smoke`，RC=0，8 bundle 齐全、roster 8 条、根路径 303、零未激活）。
- `task-back/impl-1.1.md` … `impl-5.4.md`、`task-back/review-1.1.md` … `review-5.4.md`、`task-back/verify-*.log`：逐任务实现回执、评审回执（均 APPROVED）与验证日志。
- `task-back/validate-full.md`：本报告。
- 代码/文档证据：`packages/dsh-cost-panel/src/host/behaviors/{event-source,usage-fold,usage-projection,turn-usage,usage-reader,install,rollup}.ts`、`packages/dsh-cost-panel/src/host/tools/session-usage.ts`、`packages/dsh-cost-panel/src/host/index.ts`、`packages/dsh-cost-panel/tests/host/**`、`packages/dsh-cost-panel/{README.md,README.en.md,package.json}`、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md` §2.1、`.kiro/specs/20270101-cost-panel-token-usage-source/{requirements.md,design.md,tasks.md}`。

0
