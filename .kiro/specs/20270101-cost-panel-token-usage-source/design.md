# 设计文档：20270101-cost-panel-token-usage-source

## Overview

本设计把 `dsh-cost-panel` 的会话用量读数从「仅订阅 `session/event` 并在内存逐槽累积」改为按会话解析的分层来源：以宿主 `tokenUsage` 投影（live 读与 `getProjectionsFromCache()` 冷读）作为四桶主来源，投影不可用、缓存缺失或水位滞后时用 O(1) 事件折叠兜底；reasoning 与 routes 由 `deriveTurnTokenUsage()` 对完整轮次精确归集；输出以重定的 `seqFrom` / `coverage` / `complete` 如实表达覆盖范围与缺口。

**Users**：调用 `session_usage` 只读工具的模型，以及维护该工具行为、测试、README、内部契约与 `docs/limits/cost-panel.md` 的插件维护者。
**Impact**：删除旧的逐 `(turn, step)` 常驻索引与订阅回填；冷会话/历史会话可读；输出字段语义（`B-Q4`）发生破坏性变化，工具 schema、测试、README、内部契约 §2.1 与 limits 同批迁移。

### Goals

- 冷会话与历史会话可读，投影主路径与无投影缓存/缺口时的事件流兜底都可用，且各来源在输出中可识别。
- 保持「未上报 ≠ 0、覆盖不全如实暴露」：不完整轮次、不可读会话、后代枚举不全都以 `complete` / `gaps` / 省略字段暴露。
- 删除随轮次线性增长的常驻状态，delta 游标有界。
- `seqFrom` / `coverage` / `complete`、`routes`、`reasoningRatio` 的新语义与旧口径对照一次定稿，并同步测试、工具说明、README、内部契约 §2.1 与 limits。

### Non-Goals

- 不输出金额/计价、不落盘用量、不新增时间窗/轮次/模型筛选参数、不改 `scope`/`mode` 两参数面。
- 不改 `cost_route_pick`、额度卡、设置卡与任何屏级界面结构。
- 不实现 `B-18`（`ensure({refresh:true})`）、不为投影缓存缺席另建缓存目录、不实现后台索引定时器。
- 不把 reason/routes 的逐路由 token 拆分补成新口径（见决策 1）。

## Boundary Commitments

### This Spec Owns

- `dsh-cost-panel` host 侧会话用量读数的来源选择、事件折叠、完整轮次聚合、输出投影与 `coverage` 语义。
- `@deepseek-ai/dsh-token-meter` 的 `deriveTurnTokenUsage` 接入声明（依赖与版本范围）及其结果到 `session_usage` 输出的映射。
- `session_usage` 工具的 description、输出 schema、白名单投影与旧→新口径对照文档。
- 相关单测/集成测试、包 README（中英）、`docs/projects/internal-contracts/cost-panel.md` §2.1 与 `docs/limits/cost-panel.md` 的同步修改。

### Out of Boundary

- 不改宿主 DSH 代码、不修改 `@deepseek-ai/*` 包、不修补宿主投影或 `deriveTurnTokenUsage()` 的行为。
- 不改其它插件、配置页/额度/路由/通知/界面、任何规则面文件或不属于本 feature 的文档。
- 不新增配置键、REST 路由、持久化文件或对外事件。
- 不负责本规格流程之外的生产代码实现、提交或推送。

### Allowed Dependencies

- 宿主服务（结构面惰性/必需注入，不引入宿主仓库源码）：`ctx.sessionQuery`（必需，现契约；`traceSession`、`readSession`、`filterSessions`）、`ctx.sessionProjections`（`ctx.get` 惰性，`getProjections` / `getProjectionsFromCache`）、`ctx.sessions`（`ctx.get` 惰性，live 列表）、`ctx.tools`、`ctx.webServer`（不变）。
- `@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage` 与类型；`@deepseek-ai/dsh-token-meter` 以 peer/dev 依赖声明（与 `@deepseek-ai/dsh-tools` 同款），不复制其源码。
- 依赖方向：`event-source.ts` / `usage-fold.ts` / `usage-projection.ts` / `turn-usage.ts` 为纯或薄适配模块，不依赖编排器；`usage-reader.ts` 依赖上述模块；`rollup.ts` 依赖 `usage-reader.ts` 的导类型；`tools/session-usage.ts` 依赖 `rollup.ts` / `usage-reader.ts` 类型；`host/index.ts` 是唯一装配点。禁止反向导入或把宿主服务注入纯模块。
- 只读、无副作用：工具调用不发网络请求、不落盘、不修改会话/配置，不注册定时器。

### Revalidation Triggers

- 宿主 `tokenUsage` 投影的 key、`stateVersion` 或 wire view 形状变化；`getProjectionsFromCache` / `getProjections` 返回结构（`asOfSeq` / `values` / `meta.error`）变化。
- `deriveTurnTokenUsage(events)` 的返回字段（`reasoningTokens` / `routes` / 可选桶条件）或生命周期判定变化。
- `sessionQuery.readSession` / `filterSessions` / `traceSession` 的形状或 `complete:false` / `unresolvedParentId` 语义变化。
- `session_usage` 输出 schema 或字段语义再次变更时，调用方、README、内部契约 §2.1、limits 与测试必须同步复审。
- 依赖范围 `engines.dsh` / `peerDependencies` 变更时，本设计的 peer 范围需同步。

## Architecture

### Existing Architecture Analysis

- 旧链路：`host/index.ts` 订阅 `session/event`（`installUsageIndex` 调 `createUsageIndex`，装配时用 `ctx.sessions.list()` 的 `snapshotEvents()` 回填）→ `usage-index.ts` 维护每会话 `counts`/`reasoningBySlot` Map 与 delta 读数 → `rollup.ts` 合并后代 → `tools/session-usage.ts` 做 schema 白名单投影。
- 约束：host 侧不 import 宿主 d.ts，按消费面本地声明结构类型（既有模式）；工具注册经真实 `defineTool` 的 schema 校验；惰性服务（`ctx.get`）拿不到时降级不抛错；`sessionQuery` 已必需注入；`traceSession` 枚举已 fail-open。
- 保留的集成点：`session_usage` 工具名与 `scope`/`mode` 入参、`session-with-subagents` 的后代语义、rollup 的 `subagents` 三键形状（`count`/`buckets`/`coverage`）、`host/index.ts` 作为唯一装配点、`cost_route_pick` 与其余路由/调度器装配不变。

### Architecture Pattern & Boundary Map

选定模式：**按会话解析的来源编排 + 分层纯适配**（研究结论方案 C）。细分层负责可单测的来源/折叠/轮次逻辑，编排器只决定来源优先级、覆盖度组装与有界 delta 状态；树归集保持独立。

```mermaid
flowchart TD
  Tool[SessionUsageTool] --> Reader[SessionUsageReader]
  Tool --> Rollup[UsageRollup]
  Rollup --> Reader
  Rollup --> Trace[DescendantEnumerator traceSession]
  Reader --> Seams[UsageReaderSeams in HostComposition]
  Seams --> Query[sessionQuery readSession and filterSessions]
  Seams --> SessionList[sessions list live handles]
  Seams --> ProjService[sessionProjections service]
  Reader --> Proj[UsageProjectionAdapter]
  Reader --> Fold[UsageEventFold]
  Reader --> Turn[TurnUsageAggregator]
  Reader --> Delta[DeltaSnapshotStore bounded]
  Proj --> ProjService
  Fold --> Events[raw events from readSession]
  Turn --> Derive[deriveTurnTokenUsage]
  Turn --> Events
  Host[HostComposition] --> Tool
  Host --> Active[ActiveSessionTracker]
```

**Architecture Integration**：
- 领域边界：读取会话身份/日志/投影的宿主适配集中在 `UsageReaderSeams`（装配层）；纯逻辑模块不直接访问 `ctx`；工具层只做输出白名单投影。
- 保留模式：本地宽松结构类型、`ctx.get` 惰性降级、fail-open 后代枚举、schema 白名单输出、模块首部 JSDoc 与一文件一职责。
- 新组件理由：投影适配、事件折叠、完整轮聚合各自有独立输入输出与失败语义，分开后可对同一 fixture 做纯单测；编排器与有界 delta 状态无法由旧 `usage-index` 自然承载。
- Steering 符合度：只读/无落盘/无金额/无界面变化；不扩写配置面；依赖宿主官方能力而非自建替代。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node 24 / TypeScript ~5.7，ESM | host 侧读数模块与工具注册 | 沿用包内现有 tsconfig/tsdown |
| 宿主服务 | `@deepseek-ai/dsh-session-projection`、`@deepseek-ai/dsh-session-query`（经结构投影访问，不新增 import 依赖） | `tokenUsage` 投影与缓存、冷日志/header/后代树 | 均为 0.4.0-rc 基线已有能力 |
| 宿主归集 | `@deepseek-ai/dsh-token-meter/client`（`deriveTurnTokenUsage`） | 完整轮次 reasoning/routes 精确归集 | 新增 `devDependencies` 与 `peerDependencies`，范围 `>=0.4.0-rc.1 <0.5.0` |
| 工具面 | `@deepseek-ai/dsh-tools`（已有） | `session_usage` 的参数/输出 schema 校验 | 输出白名单形状变化 |
| 数据/存储 | 无 | 不落盘；delta 仅进程内有界快照 | 无新持久化契约 |
| 测试 | Vitest（已有） | 纯模块单测 + 工具/装配/归集契约测试 | 不依赖真实宿主运行时 |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/
├── package.json                                  # 新增 @deepseek-ai/dsh-token-meter 的 dev/peer 依赖
├── README.md / README.en.md                      # session_usage 新语义、旧→新对照、限制
├── src/host/
│   ├── index.ts                                  # 装配：seams、tracker、reader、rollup、tool
│   ├── behaviors/
│   │   ├── event-source.ts                       # 宽松事件形状与样本抽取（修改）
│   │   ├── usage-fold.ts                         # 新：O(1) 四桶折叠 + 样本计数扫描
│   │   ├── usage-projection.ts                   # 新：live/缓存投影适配与形状校验
│   │   ├── turn-usage.ts                         # 新：完整轮切分与 deriveTurnTokenUsage 聚合
│   │   ├── usage-reader.ts                       # 新：来源编排、覆盖度组装、有界 delta（替代旧 usage-index.ts）
│   │   ├── install.ts                            # 改：只保留活跃会话追踪（替代旧 UsageIndex 装配）
│   │   ├── rollup.ts                             # 改：异步按 id 读数、后代覆盖合并
│   │   └── usage-index.ts                        # 删除（被 usage-reader.ts 取代）
│   └── tools/
│       └── session-usage.ts                      # 改：新输出 schema/description/投影
└── tests/host/
    ├── behaviors/
    │   ├── usage-fold.spec.ts                    # 新
    │   ├── usage-projection.spec.ts              # 新
    │   ├── turn-usage.spec.ts                    # 新
    │   ├── usage-reader.spec.ts                  # 新（替代旧 usage-index.spec.ts）
    │   ├── install.spec.ts                       # 新（替代旧 usage.spec.ts 的装配测试）
    │   ├── rollup.spec.ts                        # 改
    │   └── apply.spec.ts                         # 改生产接线引用断言
    ├── tools/session-usage.spec.ts               # 改
    └── usage.spec.ts / behaviors/usage-index.spec.ts  # 删除（由新 spec 文件取代）
docs/limits/cost-panel.md                         # 改：读数限制与人工验证项
docs/projects/internal-contracts/cost-panel.md    # 改：§2.1 session_usage 契约与 coverage 说明同步
```

### Modified Files

- `packages/dsh-cost-panel/src/host/behaviors/event-source.ts` — 保留宽松事件/流记录类型与样本抽取/尾块辅助，去掉旧逐槽累积与 `sourceOf` 归因消费；补充 finish chunk 判定与原始 usage 计数字段读取供 `usage-fold` / `turn-usage` 使用。
- `packages/dsh-cost-panel/src/host/behaviors/usage-fold.ts`（新）— 镜像宿主 `tokenUsage` `stateVersion: 3` 的 O(1) 四桶折叠；按窗口扫描 usage/reasoning 样本计数与去重 turn/step。
- `packages/dsh-cost-panel/src/host/behaviors/usage-projection.ts`（新）— 封装 `sessionProjections.getProjections` / `getProjectionsFromCache`，校验 `tokenUsage` 视图形状与 `asOfSeq`/`meta.error`，对缺失/畸形返回 `undefined`。
- `packages/dsh-cost-panel/src/host/behaviors/turn-usage.ts`（新）— 按 `turn/start`..`turn/end` 切段、调用 `deriveTurnTokenUsage`，聚合完整轮 reasoning/routes 与 `completeTurns`/`excludedTurns`/缺口。
- `packages/dsh-cost-panel/src/host/behaviors/usage-reader.ts`（新）— 实现 `UsageReader.read(sessionId, opts)`：经 seams 读日志/header/live 投影/缓存投影，选源、组装 `SessionReading`、维护有界 delta 快照；导出阅读类型。
- `packages/dsh-cost-panel/src/host/behaviors/usage-index.ts` — 删除。
- `packages/dsh-cost-panel/src/host/behaviors/install.ts` — 改为活跃会话追踪器（只订阅 `session/event` 更新最近活跃 id，不累积用量）。
- `packages/dsh-cost-panel/src/host/behaviors/rollup.ts` — 改为异步 `UsageRollup.read`：目标读数 + 可读后代累计读数（后代不吃 delta），合并桶/覆盖度/sources/gaps/complete，保留 fail-open 枚举与 `unresolvedParentId`。
- `packages/dsh-cost-panel/src/host/tools/session-usage.ts` — 新输出 schema（含新 coverage/subagents/routes 形状）、description、白名单投影与不可读兜底；保持两参数、只读、无金额。
- `packages/dsh-cost-panel/src/host/index.ts` — 接入 `sessionProjections`/`sessions` 惰性 seams、`filterSessions`/`readSession` 的 `sessionQuery` 结构面、`installActiveSessionTracker`、`createUsageReader` 与异步 `rollup.read`；`inject` 仍为 `['webServer','tools','sessionQuery']`。
- `packages/dsh-cost-panel/package.json` — `devDependencies` 加 `@deepseek-ai/dsh-token-meter: ^0.4.0-rc.1`，`peerDependencies` 加 `@deepseek-ai/dsh-token-meter: >=0.4.0-rc.1 <0.5.0`（与既有 `dsh-tools` 风格一致）。
- `packages/dsh-cost-panel/README.md`、`README.en.md`、`docs/limits/cost-panel.md` — 同步 `session_usage` 新输出语义、旧→新对照、兜底/未上报/不完整口径与仍然存在的限制。
- `docs/projects/internal-contracts/cost-panel.md` §2.1 — 就地改写 `session_usage` 契约说明到新口径（参数与只读/无金额约定不变；同步四桶、完整轮 reasoning/routes、`seqFrom`/`seqTo`、`coverage.complete/sources/gaps/completeTurns/excludedTurns`、省略条件、delta 限制、不可读/空会话区分、兜底与未上报口径及旧→新迁移影响）；§2.2 `cost_route_pick` 契约不变。
- 测试文件如 File Structure Plan 所列 — 删除旧 `usage-index`/`usage` 绑定，新增/改写覆盖需求 1–5。

## System Flows

### 单会话读数来源选择

```mermaid
flowchart TD
  Start[SessionUsageReader read sessionId] --> Log[readLog via sessionQuery readSession]
  Log --> LogOK{events readable}
  LogOK -- no --> ProjOnly{live or cache projection usable}
  ProjOnly -- yes --> Partial[projection buckets with events-unavailable gap complete false]
  ProjOnly -- no --> Unreadable[sources none unreadable-session gap complete false]
  LogOK -- yes --> Live{live session projection current}
  Live -- yes --> UseLive[source projection use live buckets]
  Live -- no --> Cache{cache projection reaches event tail}
  Cache -- yes --> UseCache[source projection-cache use cached buckets]
  Cache -- no --> Fold[source events foldUsageEvents O1]
  UseLive --> Turns[TurnUsageAggregator on events]
  UseCache --> Turns
  Fold --> Turns
  Turns --> Build[assemble SessionReading coverage and gaps]
```

流程决策：事件日志是证明轮次与统计 coverage 的基础，能读则先读；投影缓存只有在 `asOfSeq >= 事件尾部 seq` 且值形状合法时才采信，避免把滞后缓存当当前值；投影/缓存均不可用时事件折叠兜底；事件不可读但投影可用时仍返回四桶并以 `events-unavailable` 标不完整。

### Delta 窗口与游标

```mermaid
flowchart TD
  Req[read delta true] --> Full[compute full current SessionReading]
  Full --> Prev{snapshot exists for sessionId}
  Prev -- no --> Window0[window seqFrom 0 to seqTo]
  Prev -- yes --> WindowN[window seqFrom prev seqTo plus 1 to seqTo]
  Window0 --> Diff[subtract previous buckets and reasoning when both reported]
  WindowN --> Diff
  Diff --> Store[upsert bounded LRU snapshot]
  Store --> Out[omit routes and reasoningRatio in delta]
```

流程决策：delta 仍每次计算当前完整累计读数，再减去该会话上一次调用保存的 O(1) 快照；首次 delta 以 0 为基线，等价于从日志开头累计；后代始终读累计、不写/不消耗其游标；快照表按 LRU 上限 256 淘汰，不随会话数无限增长。

### 会话树归集

```mermaid
flowchart TD
  R[UsageRollup read] --> Base[reader read target with delta flag]
  Base --> Scope{scope is session-with-subagents}
  Scope -- no --> Return[return base reading]
  Scope -- yes --> Enum[traceSession enumerate ids complete unresolvedParentId]
  Enum --> Each[for each unique descendant id read delta false]
  Each --> Readable{sources not none}
  Readable -- yes --> Include[include count buckets coverage]
  Readable -- no --> Skip[exclude from numbers add unreadable-descendant gap]
  Include --> Merge[merge buckets coverage sources gaps complete]
  Skip --> Merge
  Merge --> Sub[subagents count buckets coverage unresolvedParentId]
  Sub --> Top[top-level coverage complete plus routes from base]
```

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 冷/历史会话可读 | SessionUsageReader, HostComposition | `UsageReader.read`, `UsageReaderSeams.readLog/resolveHeader` | 单会话读数来源选择 |
| 1.2 | 投影可用时以投影给四桶 | UsageProjectionAdapter, SessionUsageReader | `ProjectionReader.live/cached` | 单会话读数来源选择 |
| 1.3 | 无投影/缓存缺口事件流兜底并标注路径/缺口 | UsageEventFold, SessionUsageReader | `foldUsageEvents`, `coverage.sources/gaps` | 单会话读数来源选择 |
| 1.4 | 不可读结果可与真实零值区分 | SessionUsageReader, SessionUsageTool | `UsageCoverage`, `UNREADABLE_READING` | 单会话读数来源选择 |
| 1.5 | 后代并集含冷后代且不伪造零值 | UsageRollup, SessionUsageReader | `UsageRollup.read`, `SubagentsSummary` | 会话树归集 |
| 1.6 | 工具名/两参数/只读/无金额契约不变 | SessionUsageTool, HostComposition | `USAGE_OUTPUT_SCHEMA`, `registerUsageTool` | 单会话读数来源选择 |
| 2.1 | 重定 seqFrom/seqTo 为实际覆盖范围 | SessionUsageReader, SessionUsageTool | `SessionReading.seqFrom/seqTo` | Delta 窗口与游标 |
| 2.2 | coverage 给上报覆盖信息与缺口原因 | UsageEventFold, TurnUsageAggregator, UsageRollup | `UsageCoverage` | 单会话读数来源选择 |
| 2.3 | complete 判据（顶层与 subagents） | SessionUsageReader, UsageRollup | `UsageCoverage.complete`, `combineCoverage` | 会话树归集 |
| 2.4 | delta 范围与增量一致 | SessionUsageReader | `DeltaSnapshotStore`, `UsageReader.read` | Delta 窗口与游标 |
| 2.5 | 未上报 ≠ 0 | TurnUsageAggregator, UsageRollup, SessionUsageTool | `reasoningTokens` 省略规则, `projectBuckets` | 单会话读数来源选择 |
| 3.1 | 完整可证明轮次为唯一依据 | TurnUsageAggregator | `aggregateTurnUsage(events, derive)` | 单会话读数来源选择 |
| 3.2 | 未计入轮次在覆盖元数据暴露 | TurnUsageAggregator, UsageCoverage | `excludedTurns`, `gaps` | 单会话读数来源选择 |
| 3.3 | 可选 reasoning/routes 全有才出 | TurnUsageAggregator | `AggregatedTurnUsage` | 单会话读数来源选择 |
| 3.4 | routes 去重路线与同一组完整轮一致 | TurnUsageAggregator, SessionUsageTool | `RouteRef[]`, `projectRoutes` | 单会话读数来源选择 |
| 3.5 | subagents 口径独立且 delta 不耗后代游标 | UsageRollup, SessionUsageReader | `UsageRollup.read` | 会话树归集 |
| 4.1 | 单会话常数级状态 | UsageEventFold, SessionUsageReader | `foldUsageEvents`, 无逐槽 Map | 单会话读数来源选择 |
| 4.2 | 历史会话不常驻索引，delta 有界 | SessionUsageReader | `DeltaSnapshotStore`（LRU 256） | Delta 窗口与游标 |
| 4.3 | 重放/重复查询幂等 | UsageEventFold, TurnUsageAggregator | 纯折叠纯函数 | 单会话读数来源选择 |
| 5.1 | 工具说明/schema/README/内部契约/limits/测试同步 | SessionUsageTool, Docs, tests | `USAGE_OUTPUT_SCHEMA`, docs 更新 | — |
| 5.2 | 旧→新口径对照与迁移影响成文 | README, `docs/limits/cost-panel.md`, `docs/projects/internal-contracts/cost-panel.md` §2.1 | 字段对照表 | — |
| 5.3 | 测试覆盖主路径/兜底/语义/内存/权限面 | tests 全部新/改写 spec | Vitest 契约测试 | — |
| 5.4 | limits 移除旧限制并登记仍有限制 | `docs/limits/cost-panel.md` | 限制条目 | — |
| 5.5 | 运行期不可证事项如实标注 | `docs/limits/cost-panel.md`, 测试 | 人工验证项 | — |

## Components and Interfaces

| 组件 | 领域/分层 | Intent | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| UsageEventFold | Host behaviors | O(1) 事件四桶折叠与样本统计 | 1.3, 2.1, 2.2, 2.4, 4.1, 4.3 | event-source (P0) | Service |
| UsageProjectionAdapter | Host behaviors | 规范化 live/缓存 `tokenUsage` 投影 | 1.2, 1.3, 2.1, 2.3 | sessionProjections 结构面 (P0) | Service |
| TurnUsageAggregator | Host behaviors | 完整轮次 reasoning/routes 聚合与排除暴露 | 2.2, 2.5, 3.1–3.5 | `deriveTurnTokenUsage` (P0), events (P0) | Service |
| SessionUsageReader | Host behaviors | 来源编排、覆盖度组装、有界 delta | 1.1–1.6, 2.1–2.5, 3.5, 4.1–4.3 | seams (P0), 前三者 (P0) | Service |
| UsageRollup | Host behaviors | 目标+后代归集与覆盖度合并 | 1.5, 2.2, 2.3, 3.5 | SessionUsageReader (P0), DescendantEnumerator (P0) | Service |
| ActiveSessionTracker | Host behaviors/装配 | 只追踪最近活跃会话 id | 1.6 | `session/event` (P0) | Service |
| SessionUsageTool | Host tools | 注册 `session_usage` 并做白名单输出投影 | 1.1, 1.4, 1.6, 2.1–2.5, 3.4, 5.1 | UsageRollup (P0), `dsh-tools` (P0) | Service |
| HostComposition | Host 装配根 | 构造宿主 seams 与可选/必需服务读取 | 1.1–1.3, 1.5, 4.2 | sessionQuery (P0), sessions/sessionProjections (P1) | Service |
| Docs & Tests | 文档/验证 | 同步说明、内部契约 §2.1、limits、旧→新对照与测试覆盖 | 5.1–5.5 | 上述组件 (P0) | State |

### Host behaviors

#### UsageEventFold

| 字段 | 细节 |
| --- | --- |
| Intent | 按宿主 `tokenUsage` `stateVersion: 3` 语义对原始事件做 O(1) 四桶折叠，并扫描窗口内样本统计 |
| Requirements | 1.3, 2.1, 2.2, 2.4, 4.1, 4.3 |

**Responsibilities & Constraints**
- 纯函数、无副作用、无宿主 import；输入事件数组，输出四桶与样本计数，不保留任何 Map/数组状态。
- 严格镜像宿主投影：`assistant/message` 用 `data.usage`，否则与 `assistant/attempt` 一样取 `data.stream` 最后一个 `chunk.type === 'usage'` 的 usage；`llm/retry-started` 命中当前 last 槽时清空 last；`assistant/attempt` 的流到达 `finish` chunk 时把 `last` 置空（该次样本仍先计入总量）；同 `(turn, step)` 且四桶相同不重复计；同键不同桶替换 `totals - previous + next`；其他键追加。四桶字段：`inputTokens → uncachedInputTokens`，`outputTokens`，`cacheReadTokens ?? 0`，`cacheWriteTokens ?? 0`。
- 样本统计：仅对 `assistant/message` / `assistant/attempt` 且样本合法计数的事件计数 `usageReports`；样本带有限数值 `reasoningTokens` 且 `reasoningTokens <= outputTokens` 时 `reasoningReports += 1`；从样本的 `(turn, step)` 去重统计 `turns` 与 `steps`。窗口由 `minSeqExclusive` / `maxSeqInclusive` 过滤（delta 用 `prevSeqTo` 与当前 `seqTo`）。
- 非法/缺字段的样本或非有限数字按「无样本」跳过，不抛错；事件缺 `seq` 时以数组下标作为 seq 兜底。

**Dependencies**
- 入向：`event-source.ts` — 事件/流记录宽松类型与样本字段抽取（P0）。
- 出向：无。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface FourBucketTotals {
  uncachedInputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
}

export interface UsageSampleSummary {
  usageReports: number
  reasoningReports: number
  turns: number
  steps: number
}

export interface FoldedUsage {
  totals: FourBucketTotals
  summary: UsageSampleSummary
}

export interface SampleWindow {
  minSeqExclusive?: number
  maxSeqInclusive?: number
}

export function foldUsageEvents(events: readonly SessionEventLike[]): FourBucketTotals
export function summarizeUsageSamples(events: readonly SessionEventLike[], window?: SampleWindow): UsageSampleSummary
```
- 前置条件：事件按原始顺序给出（可含 fork 继承前缀）；不修改入参数组。
- 后置条件：`foldUsageEvents` 结果与宿主 `tokenUsage` 投影同一事件序列的 wire view 相等；`summarizeUsageSamples` 仅统计落在 `(minSeqExclusive, maxSeqInclusive]`（未给则全量）的样本。
- 不变量：同键同值重复事件不增加 totals；重放同一事件序列得到相同结果；内存与事件数无关（仅常数个变量）。

**Implementation Notes**
- 集成：仅在 `UsageProjectionAdapter` 无 live/缓存可用或水位滞后时由 `SessionUsageReader` 调用；不用于完整轮 reasoning 聚合（那是 `TurnUsageAggregator` 的职责）。
- 校验：`usage-fold.spec.ts` 用与宿主投影测试同构的 fixture 覆盖 v1 `data.usage`、v2 stream 尾 chunk、同键同值、同键替换、`llm/retry-started` 关槽、`assistant/attempt` finish 关槽、乱序/畸形事件。
- 风险：宿主投影算法漂移 → fixture 与 peer 版本范围锁定；一旦宿主 `stateVersion` 变更，触发 Revalidation。

#### UsageProjectionAdapter

| 字段 | 细节 |
| --- | --- |
| Intent | 读取并校验 live `getProjections` 与 `getProjectionsFromCache` 的 `tokenUsage` 值，归一为四桶 + 水位 |
| Requirements | 1.2, 1.3, 2.1, 2.3 |

**Responsibilities & Constraints**
- 接受惰性 `SessionProjectionsLike | undefined` 访问器；服务缺失、方法缺失、抛错、`values.tokenUsage` 缺失、`meta.tokenUsage.error === true`、形状非法或 `asOfSeq` 非有限数都返回 `undefined`，不抛给调用方。
- 只读取 key `['tokenUsage']`；缓存读取不传 `acceptLowerFormatVersion`（只信任当前 Session 格式版本）；live 读传入宿主 live Session 对象。
- 不解释完整性、不组合多来源；仅做形状归一，来源优先级由 `SessionUsageReader` 决定。

**Dependencies**
- 入向：`SessionProjectionsLike` 结构面（`getProjections`、`getProjectionsFromCache`），由 `HostComposition` 从 `ctx.get('sessionProjections')` 惰性提供（P0）。
- 出向：无。
- 外部：无直接 import 宿主包。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface TokenUsageView {
  uncachedInputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}

export interface ProjectionReading {
  buckets: TokenUsageView
  asOfSeq: number
}

export interface ProjectionReader {
  live(session: unknown): ProjectionReading | undefined
  cached(header: unknown): ProjectionReading | undefined
}

export function createProjectionReader(
  service: () => SessionProjectionsLike | undefined,
): ProjectionReader
```
- 前置条件：`service()` 每次调用时求值（服务可能启动后才挂载）；`session` / `header` 由调用方保证来自宿主会话记录。
- 后置条件：返回 `ProjectionReading` 时四桶均为非负有限数且 `asOfSeq` 为有限数；否则 `undefined`。
- 不变量：不修改宿主快照对象；缓存读取零 I/O（不调用 `readSession` / 不打开日志）。

**Implementation Notes**
- 集成：`SessionUsageReader` 先查 live（仅当存在 live Session），否则查缓存（需 header）；两者皆无则事件折叠。live 快照的 `asOfSeq` 与事件尾部比较，早于尾部视为不可用（走缓存/折叠）。
- 校验：`usage-projection.spec.ts` 覆盖服务缺失、方法抛错、值缺 key、`meta.error`、形状非法、`asOfSeq` 非数、缓存返回 `undefined`、缓存跨格式不接受。
- 风险：宿主 `ProjectionSnapshot.values` 形状变化 → Revalidation；`getProjectionsFromCache` 的 `asOfSeq` 是缓存行水位（不是当前日志尾部），必须与事件尾部比较后使用。

#### TurnUsageAggregator

| 字段 | 细节 |
| --- | --- |
| Intent | 用宿主 `deriveTurnTokenUsage()` 对完整轮次做精确 reasoning/routes 聚合，并暴露被排除轮次 |
| Requirements | 2.2, 2.5, 3.1, 3.2, 3.3, 3.4 |

**Responsibilities & Constraints**
- 输入完整事件数组；按 `turn/start` 到匹配 `turn/end` 切段。仅对完整边界段调用 `deriveTurnTokenUsage(segment)`；返回 `undefined` 的段、缺 `turn/end` 的未闭合段、以及完整段之外出现带用量样本的 turn（按 turn 号去重）计入 `excludedTurns` 并标缺口：缺结束边界记 `incomplete-turns`，边界完整但折叠失败/计数不合法/越界样本记 `unproven-turns`。
- 完整轮聚合：`completeTurns = 成功结果数`；reasoning 仅当 `completeTurns > 0` 且每个成功结果都带 `reasoningTokens` 时求和（否则 `reasoningTokens` 缺席，绝不为 0）；routes 仅当 `completeTurns > 0` 且每个成功结果都带 `routes` 时按键 `provider\0model` 去重并保持首次出现顺序。任一轮缺失可选键时该可选汇总整体省略，不做部分求和。
- 不读日志、不写状态、不统计 turns/steps/usageReports（由 `UsageEventFold` 负责）；不直接读宿主投影。
- 内部记录 `reasoningState`：`reported`（至少一个完整轮且全部完整轮带 reasoning）/`none`（事件可读且无任何 usage 样本或完整轮）/`unreported`（其余：有尝试但无法证明完整或部分完整轮缺 reasoning）。`reasoningState` 仅供 `rollup` 合并用，不出现在工具输出。

**Dependencies**
- 入向：`@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage` 与 `TurnTokenUsage`/`TurnTokenUsageRoute` 类型（P0）；`event-source.ts` 的样本/流类型（P0）。
- 出向：无。
- 外部：`@deepseek-ai/dsh-token-meter`（peer/dev 依赖 `>=0.4.0-rc.1 <0.5.0` / `^0.4.0-rc.1`）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface RouteRef {
  provider: string
  model: string
}

export type ReasoningState = 'reported' | 'unreported' | 'none'

export interface TurnUsageAggregate {
  completeTurns: number
  excludedTurns: number
  reasoningState: ReasoningState
  reasoningTokens?: number
  routes?: RouteRef[]
  gaps: Array<'incomplete-turns' | 'unproven-turns'>
}

export type DeriveTurnUsage = typeof import('@deepseek-ai/dsh-token-meter/client').deriveTurnTokenUsage

export function aggregateTurnUsage(
  events: readonly SessionEventLike[],
  derive?: DeriveTurnUsage,
): TurnUsageAggregate
```
- 前置条件：`events` 是同一会话的原始日志（live-preferred），可按 `event.type` 与 `data.turn` 分段；`derive` 缺省为宿主导入的 `deriveTurnTokenUsage`，仅供测试注入。
- 后置条件：`reasoningTokens` 与 `routes` 只在各自「全部完整轮都具备」时出现；`excludedTurns` 与 `gaps` 一致；空日志/无轮次时 `completeTurns=0`、`excludedTurns=0`、`reasoningState='none'`、两个可选字段均缺席。
- 不变量：同一事件序列重复调用结果相同；不修改事件；不因 `derive` 抛错而抛出（捕获后将该轮记为 `unproven-turns`）。

**Implementation Notes**
- 集成：由 `SessionUsageReader` 在事件日志可读时调用；结果映射到 `SessionReading.coverage.{completeTurns,excludedTurns,gaps}`、`buckets.reasoningTokens`、`routes` 与内部 `reasoningState`。
- 校验：`turn-usage.spec.ts` 覆盖完整轮含 reasoning/routes、混合轮（部分缺 reasoning/routes 导致整体省略）、未结束轮被排除并暴露、边界完整但非法计数/总量矛盾（derive undefined）、空日志、`derive` 抛错、去重路线顺序。
- 风险：`deriveTurnTokenUsage` 返回形状变化 → Revalidation；切段规则必须把 `turn/start`..`turn/end` 原样交给 derive，避免自身校验替代宿主校验。

#### SessionUsageReader

| 字段 | 细节 |
| --- | --- |
| Intent | 按会话解析来源、组装 `SessionReading`（新输出语义）并维护有界 delta 快照 |
| Requirements | 1.1–1.6, 2.1–2.5, 3.5, 4.1–4.3 |

**Responsibilities & Constraints**
- 唯一对外入口 `read(sessionId, opts)`（异步）；内部按顺序读事件日志 → 解析 header（优先 live `session.header`，其次 `readLog` 返回的 header，最后 `resolveHeader` seam）→ 四桶选源（live 投影 > 缓存投影 > 事件折叠）→ 完整轮聚合 → 组装覆盖度、seq、turns/steps、reasoning/routes、delta 差分。永远返回 `SessionReading`，不向调用方抛错。
- 不可读结果：`buckets` 全 0（含四个键、无 reasoning）、`seqFrom:0`、`seqTo:-1`、`turns/steps:0`、`coverage:{complete:false,sources:['none'],gaps:['unreadable-session'],usageReports:0,reasoningReports:0,completeTurns:0,excludedTurns:0}`、无 reasoningRatio/routes。
- 事件不可读但投影/缓存可用：仍返回四桶；`sources` 为投影来源，`gaps` 追加 `events-unavailable`，`complete:false`，`turns/steps:0`，`usageReports/reasoningReports:0`，省略 reasoning/routes/ratio；缓存路径 `seqTo=asOfSeq`，live 投影路径 `seqFrom=0`/`seqTo=asOfSeq`。
- 事件可读路径：`seqTo` = 事件数组最后一条的 `seq`（空日志 `-1`）；事件按 seq 排序/缺 seq 用下标兜底；`seqFrom` 累计为 0。四桶来源：live 投影值（`asOfSeq >= seqTo` 且无 error）→ 缓存投影值（`asOfSeq >= seqTo`）→ 事件折叠；`sources` 记录实际采用的来源（数组去重、固定顺序 projection→projection-cache→events）。缓存/投影水位早于事件尾部时不用并按下一来源兜底。
- 覆盖度：`complete` 仅当事件可读且 `excludedTurns === 0`（且若有来源）；事件可读但存在排除轮次时 `complete:false` 并带对应 gaps；`sources` 至少一项非 `none`。`reasoningTokens` 来自完整轮聚合（够条件才放进 `buckets`）；`reasoningRatio` 仅 `!delta && reasoningTokens 存在 && complete && outputTokens > 0` 时 `reasoningTokens / outputTokens`；`routes` 仅 `!delta` 且聚合给出时出现。
- delta：每次先算完整当前读数；有界 `Map`（上限 256，LRU）保存每会话 `{seqTo, buckets 四桶, reasoningState, reasoningTokens?}`。首次 delta 基线为 0（`seqFrom=0`，窗口为全日志）；后续 `seqFrom = prev.seqTo + 1`，`seqTo = 当前 seqTo`；四桶取差；reasoning 差值仅在当前与基线均已报告或基线为 `none` 时给出，否则省略；`turns/steps/usageReports/reasoningReports` 对窗口内事件重新扫描；`routes`/`reasoningRatio` 在 delta 省略；`complete` 沿用当前累计完整度判据。delta 仅作用于被调用的目标会话；`read(id,{delta:false})` 不更新/消耗游标。空窗口（无新事件）四桶为 0、turns/steps/counts 为 0、`seqFrom = prev.seqTo + 1 > seqTo`。
- 内存：不保留任何按会话/按轮次的累积 Map 或事件副本；seams 返回的 events 只在单次调用内引用；delta Map 上限常数。重复查询同一会话结果幂等（除 `asOf`/delta 语义外）。

**Dependencies**
- 入向：`UsageEventFold`（P0）、`UsageProjectionAdapter`（P0）、`TurnUsageAggregator`（P0）、`UsageReaderSeams`（P0，由 `HostComposition` 注入）。
- 出向：仅导出类型与 `createUsageReader` 供 `rollup`/tool/host 使用。
- 外部：无直接宿主 import。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export type UsageSourceKind = 'projection' | 'projection-cache' | 'events' | 'none'
export type UsageGapCode =
  | 'unreadable-session'
  | 'unreadable-descendant'
  | 'events-unavailable'
  | 'incomplete-turns'
  | 'unproven-turns'
  | 'descendants-incomplete'

export interface SessionEventLog {
  header?: unknown
  events: readonly SessionEventLike[]
}

export interface UsageReaderSeams {
  now(): number
  liveSession(sessionId: string): SessionHandle | undefined
  resolveHeader(sessionId: string): Promise<unknown>
  readLog(sessionId: string): Promise<SessionEventLog | undefined>
  projections(): SessionProjectionsLike | undefined
}

export interface UsageCoverage {
  complete: boolean
  sources: UsageSourceKind[]
  gaps: UsageGapCode[]
  usageReports: number
  reasoningReports: number
  completeTurns: number
  excludedTurns: number
  unresolvedParentId?: string
}

export interface SessionReading {
  sessionId: string
  asOf: number
  seqFrom: number
  seqTo: number
  turns: number
  steps: number
  buckets: BucketTotals
  reasoningRatio?: number
  coverage: UsageCoverage
  routes?: RouteRef[]
  /** 内部合并用，不进工具输出。 */
  reasoningState: ReasoningState
}

export interface UsageReader {
  read(sessionId: string, opts?: { delta?: boolean }): Promise<SessionReading>
}

export function createUsageReader(seams: UsageReaderSeams): UsageReader
```
- 前置条件：`sessionQuery` 已注入；`seams` 的方法可同步抛错（reader 需捕获并降级）；`sessionId` 可为空串（返回不可读读数，`sessionId` 原样回显）。
- 后置条件：返回的 `SessionReading` 必含 `coverage.complete/sources/gaps` 与合理 `seqTo`（-1 表示无事件覆盖）；所有字段类型符合输出模型；`read` 不抛错。
- 不变量：`coverage.sources` 不含重复且为固定枚举；`gaps` 去重；`reasoningTokens`/`routes` 缺席表示不可得（不是 0）；`coverage.complete===true` 时必有可读事件且 `excludedTurns===0`；delta 快照条目数 ≤ 256。

**Implementation Notes**
- 集成：`HostComposition` 用真实 `sessionQuery`/`sessions`/`sessionProjections` 构造 seams；`SessionUsageTool` 经 `UsageRollup` 消费；测试可直接 stub seams、投影服务与 `derive`。
- 校验：`usage-reader.spec.ts` 覆盖 live 投影主路径、缓存冷读、缓存水位滞后回退事件折叠、无投影服务/无缓存行走事件折叠、事件不可读但投影可用、全部不可读、空日志、`meta.error`、`scope` 不混淆；`usage-reader.spec.ts` 另覆盖 delta 首次/后续/空窗口/基线缺失/淘汰（>256 会话后最早会话重新全量）与幂等。
- 风险：`readSession` 读盘开销随日志长度增长；不引入后台索引或常驻缓存以守住内存约束；如后续需要性能优化应另开 spec。

#### ActiveSessionTracker（`install.ts` 重写）

| 字段 | 细节 |
| --- | --- |
| Intent | 订阅 `session/event` 只记录最近活跃会话 id，替代旧 `installUsageIndex` |
| Requirements | 1.6 |

**Responsibilities & Constraints**
- 只做 `ctx.on('session/event', handler)`：handler 对合法 `session.id` 更新 `activeSessionId`；不读取事件 payload、不累积用量、不创建 Map。
- 装配与卸载沿用 cordis fiber 自动解绑；订阅失败不抛给装配（记一次 warn 或静默，按现有 `hostOn` 封装）。
- 不再引用 `snapshotEvents`、`liveSessions` 或旧 `UsageIndexContext`。

**Dependencies**
- 入向：`session/event` 事件（宿主 cordis，P0）。
- 出向：`HostComposition` 读取 `activeSessionId()`（P1）。

**Contracts**：Service [x] / API [ ] / Event [x] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface ActiveSessionTrackerContext {
  on(event: 'session/event', handler: (session: { id?: unknown }, event: unknown) => void): unknown
}

export interface ActiveSessionTracker {
  activeSessionId(): string | undefined
}

export function installActiveSessionTracker(ctx: ActiveSessionTrackerContext): ActiveSessionTracker
```
- 订阅事件：`session/event`；处理器忽略缺失/空字符串 id；顺序按事件到达覆盖为最新 id。
- 后置条件：无事件时返回 `undefined`；卸载后不保留监听（cordis fiber 负责）。

**Implementation Notes**
- 集成：`HostComposition` 在 effect 中安装；`resolveCurrentSessionId` 取 `tracker.activeSessionId() ?? live 列表末尾 id ?? ''`（保持旧回退顺序）。
- 校验：`install.spec.ts` 覆盖 id 更新、空 id 忽略、无事件返回 undefined、订阅仅一次。
- 风险：低；若未来需要精确调用会话 id，应另接宿主上下文而非在读者层猜。

### Host tools

#### SessionUsageTool

| 字段 | 细节 |
| --- | --- |
| Intent | 注册 `session_usage`，执行参数收敛、调用 rollup、按新 schema 做白名单投影 |
| Requirements | 1.1, 1.4, 1.6, 2.1–2.5, 3.4, 5.1 |

**Responsibilities & Constraints**
- 参数保持 `scope`（`session` / `session-with-subagents`）与 `mode`（`cumulative` / `delta`）两个可选字符串枚举；非法值/schema 层拦截行为不变；合法值缺省 `session` / `cumulative`。
- 输出 schema 与新 `SessionReading`/`RollupReading` 对齐；所有 object 节点显式 `additionalProperties`；`coverage` 字段白名单；`routes[]` 只允许 `{provider, model}`；`subagents` 只允许 `count`/`buckets`/`coverage`；`reasoningTokens`、`reasoningRatio`、`routes`、`subagents` 条件出现（不存在的键不得出现）。
- `deps.read` 返回 `Promise<RollupReading>`；若仍收到 `undefined`（防御），构造与 `SessionUsageReader` 同形的不可读读数（`sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、`seqTo:-1`、四桶 0、无 reasoning/routes）而非旧零值形状。
- description 更新为准确描述：四桶 + 完整轮 reasoning/routes、coverage 完整性/缺口/来源、seq 范围、两个参数、只读无副作用、无金额。
- 不注册额外工具，不改 `cost_route_pick` 注册顺序（`session_usage` 在前）。

**Dependencies**
- 入向：`UsageRollup` 的 `RollupReading` 类型（P0）；`defineTool`（`@deepseek-ai/dsh-tools`，P0）；`numberOrZero`（shared/values，P2）。
- 出向：无。
- 外部：`@deepseek-ai/dsh-tools`（peer/dev 已有）。

**Contracts**：Service [x] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### API Contract（工具输出 schema 摘要）
| 字段 | 类型 | 出现条件 | 语义 |
| --- | --- | --- | --- |
| `scope` / `mode` / `sessionId` / `asOf` | string / string / string / number | 恒出 | 入参回显、会话 id、epoch ms |
| `seqFrom` / `seqTo` | number | 恒出 | 目标会话实际覆盖闭区间；累计从 0 起（可读事件/缓存从日志开头），delta 为上次 `seqTo+1`；空/未覆盖为 `seqFrom:0,seqTo:-1` 或空 delta 窗口 |
| `turns` / `steps` | number | 恒出 | 覆盖窗口内带用量样本的去重 turn / `(turn,step)` 数；事件不可读为 0 且 gaps 含 `events-unavailable` |
| `buckets` | object：四个必填 number + 可选 `reasoningTokens` | 恒出 | 四桶来自投影/缓存/事件折叠；`reasoningTokens` 仅完整轮全部上报 reasoning 时出现，绝不填 0 |
| `reasoningRatio` | number | 可选 | 仅累计模式、`reasoningTokens` 出现、`coverage.complete===true`、`outputTokens>0`：`reasoningTokens/outputTokens` |
| `coverage` | object（见下） | 恒出 | 完整性、来源、缺口、上报计数、完整/排除轮次；`unresolvedParentId` 仅 `subagents.coverage` 可出现 |
| `routes` | array of `{provider:string, model:string}` | 可选 | 仅累计模式、全部完整轮均有归因时去重给出；delta/不完整归因时省略 |
| `subagents` | object `{count, buckets, coverage}` | 仅 `session-with-subagents` | 仅计入有来源的后代；不可读后代不计入数值并以 gap 暴露 |

##### Service Interface
```typescript
export interface UsageToolDeps {
  read(input: { scope: UsageToolScope; mode: UsageToolMode; sessionId: string }): Promise<RollupReading>
  currentSessionId(): string
}
export function registerUsageTool(ctx: CordisContext, deps: UsageToolDeps): void
```
- 前置条件：`ctx.tools.register` 可用；`defineTool` schema 校验先于 execute。
- 后置条件：输出仅含 schema 允许的键；`render` 返回单行 JSON 文本；不产生副作用。
- 不变量：参数非法时在 schema 层抛 `ToolArgsError` 且不调用 `deps.read`；无价格/成本/金额字段或参数。

**Implementation Notes**
- 集成：`HostComposition` 注入 `read: (input) => rollup.read(input.sessionId, {scope: input.scope, delta: input.mode === 'delta'})` 与 `currentSessionId`。
- 校验：`session-usage.spec.ts` 覆盖 schema 全节点 `additionalProperties`、两参数与缺省、非法参数拦截、省略语义（reasoning/routes/subagents/ratio）、新 coverage 字段投影、白名单剔除多余键、不可读形状、render 单行 JSON。
- 风险：宿主 `defineTool` 校验对 schema 严格 → 新 schema 必须在真实 `dsh-tools` 校验链测试（`apply.spec.ts`）通过。

### Host composition & rollup

#### UsageRollup（`rollup.ts` 修改）

| 字段 | 细节 |
| --- | --- |
| Intent | 异步读取目标与后代读数，合并桶/覆盖度并输出 `subagents` |
| Requirements | 1.5, 2.2, 2.3, 3.5 |

**Responsibilities & Constraints**
- `read(sessionId, opts)` 始终 resolve（不返回 undefined）：先 `await deps.index.read(sessionId, {delta: opts.delta})`；`scope='session'` 直接返回 base；`scope='session-with-subagents'` 再 `await deps.enumerator.list(sessionId)`，对非目标 id 逐个 `await index.read(id, {delta:false})`（后代不消耗游标）。
- 后代可读性判据：`reading.coverage.sources` 含 `projection`/`projection-cache`/`events` 任一非 `none` 即计入 `subagents.count` 与桶/覆盖合并；仅 `['none']` 的后代不计入数值，向 `subagents.coverage.gaps` 与顶层 `coverage.gaps` 加 `'unreadable-descendant'`，且 `complete=false`。
- 桶合并：四桶对参与者求和；`buckets.reasoningTokens` 仅当无参与者的 `reasoningState==='unreported'`、至少一个参与者 `reported` 时求和给出（`none` 参与者不计也不阻塞）；否则省略。`subagents` 无参与者时桶为四个 0 且无 reasoning；`count=0`。
- 覆盖合并：`usageReports`/`reasoningReports`/`completeTurns`/`excludedTurns` 求和；`sources` 规范化去重并集；`gaps` 去重并集；`complete` 为所有参与者 `complete` 的与。`subagents.coverage.complete` 还要求枚举 `complete===true` 且所有枚举到的后代可读且各自完整；枚举不完整或枚举器抛错（沿用 fail-open `{ids:[],complete:false}`）时追加 `'descendants-incomplete'`、`complete=false`，并透传 `unresolvedParentId`（若有）。顶层 `scope='session-with-subagents'` 的 `complete` = base.complete && subagents.coverage.complete（并合并 gaps），顶层 `sources`/计数为 base+可读后代合并。
- 顶层 `turns`/`steps`/`seqFrom`/`seqTo` 仍只来自 base（不聚合后代）；顶层 `routes` 只来自 base（累计模式）；顶层 `reasoningRatio` 对 `scope='session-with-subagents'` 按合并后的 `buckets` 重算，条件同单会话（`!delta && reasoningTokens && complete && outputTokens>0`），`scope='session'` 直接沿用 base。

**Dependencies**
- 入向：`UsageReader` 类型与接口（P0）、`DescendantEnumerator`（P0）。
- 出向：`SessionUsageTool` 消费 `RollupReading`。
- 外部：无（枚举器由 `HostComposition` 包装 `traceSession`）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
export interface SubagentsSummary {
  count: number
  buckets: BucketTotals
  coverage: UsageCoverage
}

export interface RollupReading extends Omit<SessionReading, 'reasoningState'> {
  subagents?: SubagentsSummary
}

export interface RollupReadOptions {
  scope: 'session' | 'session-with-subagents'
  delta: boolean
}

export interface Rollup {
  read(sessionId: string, opts: RollupReadOptions): Promise<RollupReading>
}

export function createRollup(deps: RollupDeps): Rollup
```
- 前置条件：`deps.index` 与 `deps.enumerator` 已注入；枚举器抛错时 fail-open（空 ids + complete false，logger.warn 一次）。
- 后置条件：返回对象不包含内部 `reasoningState`；`subagents` 仅 scope=session-with-subagents 时出现；所有 `gaps`/`sources` 去重。
- 不变量：后代读取不写/不消耗 delta 游标；`unresolvedParentId` 仅在枚举给出时出现在 `subagents.coverage`；顶层 `seqFrom/seqTo/turns/steps` 与 base 一致。

**Implementation Notes**
- 集成：`HostComposition` 构造 `rollup = createRollup({index: reader, enumerator: descendantEnumerator, logger:{warn}})`；`SessionUsageTool.deps.read` 转发。
- 校验：`rollup.spec.ts` 覆盖 scope 直通、冷后代/不可读后代排除与 gap、桶与 reasoning 合并（none 不阻塞、unreported 阻塞）、coverage 合并与 complete、枚举 fail-open/complete:false/unresolvedParentId、delta 只作用 base 不消耗后代游标、空后代会话。
- 风险：枚举器返回 target 自身；按 id 去重跳过 target（保留旧逻辑）。

#### HostComposition（`host/index.ts` 修改）

| 字段 | 细节 |
| --- | --- |
| Intent | 装配宿主 seams（sessionQuery/sessions/sessionProjections）、活跃会话追踪、reader、rollup 与两个工具 |
| Requirements | 1.1–1.3, 1.5, 4.2 |

**Responsibilities & Constraints**
- 保留 `inject = ['webServer','tools','sessionQuery']`；`sessionQuery` 本地结构面扩展可选 `readSession` / `filterSessions`（缺失/抛错由 reader/装配降级处理），保留 `traceSession` 后代枚举包装与 fail-open。
- 新增惰性 seams：`projectionsSeam()` 经 `ctx.get('sessionProjections')` 返回结构面或 undefined；`sessions` live 列表沿用 `readLiveSessions()`，单次 read 内做 id→Session 映射；`resolveHeader(id)` 先取 live `session.header`（若存在且带 id），否则调用 `sessionQuery.filterSessions([{kind:'id', values:[id]}])` 取首个 `header`，失败/不存在返回 `undefined`；`readLog(id)` 调 `sessionQuery.readSession(id)` 取 `{header, events}`，失败/缺失返回 `undefined`。
- `UsageReaderSeams` 的 `now` 用 `Date.now`；`liveSession` 查 live 映射；`projections` 每次读当前 `ctx.get` 结果；不缓存失效服务。
- 用 `installActiveSessionTracker({on: hostOn})` 替换 `installUsageIndex`；`resolveCurrentSessionId` 保持「活跃会话 id → live 列表末尾 id → ''」；无事件时最后回退空串（reader 照常返回不可读读数）。
- `registerTools` 调用面不变（两动作顺序不变）；全局只调用一次 `ctx.tools.register` 体系与 `session/event` 订阅（现在只给 tracker）。

**Dependencies**
- 入向：`ctx.sessionQuery`（P0）、`ctx.get('sessions')`（P1）、`ctx.get('sessionProjections')`（P1）、`installActiveSessionTracker`（P0）、`createUsageReader`（P0）、`createRollup`（P0）。
- 出向：`registerTools`、REST 路由（不改）。
- 外部：`@deepseek-ai/cordis`、`dsh-host-webserver`、`dsh-tools`（现有）。

**Contracts**：Service [x] / API [ ] / Event [x] / Batch [ ] / State [ ]

##### Integration & Migration Notes
- 移除 `installUsageIndex`/`createUsageIndex`/`UsageHostContext` 旧导入与旧 `UsageIndexContext`；`snapshotEvents` 不再被调用（宿主已 deprecated）。
- `apply.spec.ts` 中针对旧 `createUsageIndex`/`sessionQuery.traceSession` 源码引用断言改为断言新 reader/rollup/tracker 接线（`createUsageReader`、`installActiveSessionTracker`、`traceSession`、`sessionProjections`）。
- 只读与 fail-open 约束沿用：任何 seam 抛错都转为不可读/缺口，不向工具调用抛错。
- 测试替换：旧 `usage.spec.ts` → `install.spec.ts`；旧 `usage-index.spec.ts` → `usage-reader.spec.ts`；新增 fold/projection/turn-usage 单测；改 `rollup.spec.ts`、`tools/session-usage.spec.ts`、`apply.spec.ts`。
- 文档/依赖：`package.json` 增加 token-meter dev/peer；README 中英、`docs/projects/internal-contracts/cost-panel.md` §2.1 与 limits 同批更新（含旧→新对照与人工验证项）。

## Data Models

### Output Contract（`session_usage` JSON 输出）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `scope` | `'session' \| 'session-with-subagents'` | 是 | 入参回显 |
| `mode` | `'cumulative' \| 'delta'` | 是 | 入参回显 |
| `sessionId` | `string` | 是 | 当前会话 id（可为空串的不可读情形） |
| `asOf` | `number` | 是 | 读数生成时间，epoch ms |
| `seqFrom` / `seqTo` | `number` | 是 | 目标会话实际覆盖闭区间；无覆盖 `seqFrom:0,seqTo:-1`；delta 窗口起止；只描述目标会话 |
| `turns` / `steps` | `number` | 是 | 覆盖窗口内带用量样本的去重 turn / `(turn,step)`；事件不可读为 0 且带 `events-unavailable` |
| `buckets` | `{uncachedInputTokens, cacheReadTokens, cacheWriteTokens, outputTokens, reasoningTokens?}` | 是 | 四桶数字恒出；`reasoningTokens` 仅完整轮全部上报时出现 |
| `reasoningRatio` | `number` | 否 | 仅累计、reasoning 可证、complete=true、outputTokens>0 |
| `coverage` | `UsageCoverage` | 是 | 见下 |
| `routes` | `{provider:string, model:string}[]` | 否 | 仅累计且全部完整轮有归因时出现，去重 |
| `subagents` | `{count, buckets, coverage}` | 否 | 仅 `scope='session-with-subagents'`；`coverage` 可多 `unresolvedParentId` |

**`UsageCoverage`**：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `complete` | `boolean` | 是 | 该范围读数完整（可读且无排除轮次；subagents 还要求枚举完整、后代全可读完整） |
| `sources` | `UsageSourceKind[]` | 是 | 实际采用的来源集合，固定枚举去重：`projection`、`projection-cache`、`events`、`none` |
| `gaps` | `UsageGapCode[]` | 是 | 覆盖缺口原因集合，去重 |
| `usageReports` | `number` | 是 | 覆盖窗口内带合法 usage 样本的事件数（事件不可读为 0 + `events-unavailable`） |
| `reasoningReports` | `number` | 是 | 覆盖窗口内带可信 reasoning（有限且 ≤ output）的样本数 |
| `completeTurns` | `number` | 是 | 经 `deriveTurnTokenUsage` 证明的完整轮数 |
| `excludedTurns` | `number` | 是 | 未闭合、折叠失败或越界带用量样本的轮数（按 turn 去重） |
| `unresolvedParentId` | `string` | 否 | 仅 `subagents.coverage`：枚举祖先链断裂时的首个未解析父 id |

**缺口码**：`unreadable-session`（目标会话无可读来源/事件与投影均缺）、`unreadable-descendant`（枚举到但不可读的后代，已排除出数值）、`events-unavailable`（事件日志不可读，无法证明轮次/统计）、`incomplete-turns`（存在缺 `turn/end` 或未闭合轮）、`unproven-turns`（边界看似完整但折叠校验失败或存在越界用量轮）、`descendants-incomplete`（后代枚举 `complete:false` 或枚举器 fail-open）。

**来源枚举**：`projection`（live `getProjections`）、`projection-cache`（`getProjectionsFromCache`）、`events`（事件日志折叠）、`none`（无来源，仅不可读结果）。

### Old → New 口径对照（`B-Q4` 定稿）

| 旧字段/语义 | 新语义 | 迁移影响 |
| --- | --- | --- |
| `seqFrom`=订阅起点/上次续读起点（无订阅时 0） | 实际覆盖闭区间下界：累计 0（从日志开头）；delta 上次 `seqTo+1`；空/未覆盖 `0` 搭配 `-1` | 不再用 0 假装已覆盖全部；调用方按 `seqFrom..seqTo` 判断窗口 |
| `seqTo`=最近处理事件 seq；不可读为 0 | 实际覆盖到的最高事件 seq；空/未覆盖 `-1` | 不可读不再与空会话/零用量混淆（另看 complete/gaps） |
| `coverage` 只有 `usageReports`/`reasoningReports`/`reasoningFromSeq?` | 新增 `complete`/`sources`/`gaps`/`completeTurns`/`excludedTurns`；保留 `usageReports`/`reasoningReports`；移除 `reasoningFromSeq` | 旧调用方读 `coverage.complete`/`gaps` 判断可信度；`reasoningFromSeq` 不再存在（由完整轮覆盖与计数替代） |
| 顶层无 `complete`；仅 `subagents.coverage.complete` | 顶层与 `subagents.coverage` 均有 `complete` | 顶层不完整现在显式可见 |
| `routes[].{provider,model,reports,buckets}` 逐事件累积 | `routes[].{provider,model}` 去重路线清单，来自完整轮；省略旧 `reports`/`buckets` | 需要逐路由 token 拆分的调用方需另建数据源；本包不再提供未证明的逐路由桶 |
| `reasoningRatio` 只要 reasoning 存在且 output>0（含部分覆盖） | 仅累计、reasoning 可证、`coverage.complete===true`、output>0 时出现 | 不完整读数不再给出可能失真的比例 |
| `buckets.reasoningTokens` 逐事件按槽累积 | 完整轮次聚合且全部完整轮上报时才出现 | 未结束轮不补算；部分轮缺上报时整体省略 |
| 不可读会话返回 `seqFrom:0/seqTo:0` 全零 `zeroReading` | 不可读：`seqFrom:0/seqTo:-1`、`sources:['none']`、`gaps:['unreadable-session']`、`complete:false` | 与真实空会话（`complete:true`、合法来源）可区分 |
| `complete:false` 仅表示后代枚举下界 | 同左，且进一步区分轮次排除、事件不可读、不可读后代等缺口码 | 调用方按 `gaps` 区分缺失类型 |

### 内部数据模型

- `DeltaSnapshot`（`usage-reader.ts` 内私有）：`{ seqTo: number; buckets: FourBucketTotals; reasoningState: ReasoningState; reasoningTokens?: number }`；`Map<string, DeltaSnapshot>` 上限 `USAGE_DELTA_CAPACITY = 256`，超过时淘汰最久未使用（读取时刷新顺序，写入时插入）。
- 事件形状沿用 `event-source.ts` 的 `SessionEventLike`（宽松结构，不 import 宿主 d.ts）：`type`、`seq?`、`data?`（`turn?`、`step?`、`usage?`、`stream?`、`message?`）；`usage-fold`/`turn-usage` 仅读取所需字段。
- 投影快照结构面：`ProjectionSnapshotLike = { asOfSeq: number; values: Record<string, unknown>; meta?: Record<string, { error?: boolean }> }`；服务结构面 `getProjections(subject, keys?)` / `getProjectionsFromCache(header, keys?, options?)`；不透明 `header`/`session` 以 `unknown` 传递，避免依赖宿主类型包。

## Error Handling

### Error Strategy

| 失败场景 | 处理 | 输出表现 |
| --- | --- | --- |
| `sessionProjections` 服务未挂载 / 方法缺失 / 抛错 | 投影适配返回 `undefined`，走事件折叠 | `sources:['events']`（可切换缓存）；complete 视事件与轮次 |
| live 投影值缺失、`meta.error`、形状非法、水位早于事件尾部 | 不用该源，依次尝试缓存、事件折叠 | 同上；无额外错误字段 |
| 缓存行不存在 / 解码失败 / 水位早于事件尾部 / 单元未注册 | 不用缓存，走事件折叠 | `sources:['events']` |
| `sessionQuery.readSession` 缺失或抛错（会话损坏/读盘失败） | 不抛错；尝试 live/缓存投影给四桶 | `gaps` 含 `events-unavailable`、`complete:false`、`sources` 为投影来源、reasoning/routes/turns/steps/counts 为空/0 |
| 投影与事件均不可用 | 返回不可读 `SessionReading` | `sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、`seqFrom:0,seqTo:-1`、四桶 0、无 reasoning/routes |
| `resolveHeader` / `filterSessions` 抛错或找不到 | 仅影响缓存来源，仍可 live 投影或事件折叠；都没有则不可读 | 对应 sources/gaps |
| `deriveTurnTokenUsage` 抛错/返回 undefined | 捕获，该轮计 `excludedTurns` 并加 `unproven-turns`（缺边界则 `incomplete-turns`） | `complete:false`，其余完整轮汇总仍输出 |
| 轮次无 reasoning 或无 routes | 对应可选汇总整体省略 | 不填 0、不部分求和；`coverage.reasoningReports < usageReports` 可辅助判断 |
| 后代枚举 `traceSession` 抛错/`complete:false` | 沿用 fail-open（空 ids + complete false，logger.warn），不向工具抛错 | `subagents.coverage.complete:false`、`gaps:['descendants-incomplete']`、可选 `unresolvedParentId` |
| 后代不可读 | 不计入 `count`/桶/计数，不伪造零值 | `gaps:['unreadable-descendant']`、`complete:false`（顶层与 subagents） |
| 非法工具参数 | 由 `defineTool` schema 校验拦截 | `ToolArgsError`，不进入 `deps.read` |
| delta 快照缺失/被 LRU 淘汰 | 首次/重来以 0 为基线，返回完整累计窗口 | 正常结果（`seqFrom:0`），不报错 |
| 快照/事件畸形字段 | 纯折叠跳过非法样本/事件，不抛错 | 尽力读数，必要时 gaps 标记 |

### Monitoring

- 不新增日志等级或遥测出口；沿用组合根 `logger.warn`（仅 fail-open 枚举失败或装配异常时，一次一条）。不在事件回调/读数路径输出敏感信息或完整 payload。工具输出即可观测面（`sources`/`gaps`/`complete`）。

## Testing Strategy

### 单元测试（纯模块）

1. `usage-fold.spec.ts`：v1 `data.usage` 与 v2 stream 尾 `usage` chunk 得到同一四桶；同键同值不重复计、同键替换、`llm/retry-started` 关槽、`assistant/attempt` finish 关槽后续同键累加；窗口样本扫描的 turns/steps/usageReports/reasoningReports；畸形事件跳过；结果与宿主 `tokenUsage` 投影语义（fixture）一致（需求 1.3, 2.1, 2.2, 4.1, 4.3）。
2. `usage-projection.spec.ts`：live 正常/`meta.error`/值缺 key/形状非法/`asOfSeq` 非数；缓存正常/未命中/服务抛错/跨格式不接受；服务缺失/方法缺失（需求 1.2, 1.3, 2.3）。
3. `turn-usage.spec.ts`：完整轮含 reasoning/routes 求和与去重；混合轮缺 reasoning 整体省略；缺 routes 整体省略；未闭合轮/缺 `turn/end`/边界完整但 derive undefined/越界带用量轮计 `excludedTurns` 与对应 gaps；空日志 `reasoningState='none'`；derive 注入抛错降级；路线首次出现顺序（需求 2.2, 2.5, 3.1–3.4）。
4. `usage-reader.spec.ts`：live 投影主路径（`sources:['projection']`、`seqFrom:0`、`seqTo`）；冷会话缓存命中（`projection-cache`）；缓存水位滞后回退 `events`；无投影服务/无缓存走 `events`；事件不可读 + 投影可用（`events-unavailable`、complete false）；全部不可读（`unreadable-session`、`seqTo:-1`）；空日志可读（complete true、`seqTo:-1`）；reasoning 省略与 `reasoningRatio` 条件；delta 首次/后续/空窗口/基线缺失/reasoning 省略/路由省略；>256 会话淘汰后最早会话 delta 重置；重复查询幂等；`sessionId=''` 不可读；事件/采样错误不抛（需求 1, 2, 3.5, 4）。

### 集成/契约测试

5. `rollup.spec.ts`：scope 直通；`session-with-subagents` 合并可读后代（含冷后代/投影+事件混合来源）；不可读后代不计入 count/桶并加 `unreadable-descendant`；reasoning 合并（none 不阻塞、unreported 阻塞、reported 求和）；coverage 计数/sources/gaps/complete 合并；枚举 `complete:false`/抛错 fail-open 与 `unresolvedParentId`；delta 只作用目标，后代读累计且不吃游标；顶层 seq/turns/steps/routes 仅来自目标；空后代 complete 判据（需求 1.5, 2.2, 2.3, 3.5）。
6. `install.spec.ts`：只订阅一次 `session/event`；有效 id 更新、空 id 忽略、无事件返回 undefined（需求 1.6）。
7. `tools/session-usage.spec.ts`：注册一个工具且名/description 覆盖四桶、完整轮 reasoning/routes、coverage、scope/mode、只读；参数仅两可选枚举、非法参数 schema 拦截不触达 read；新输出 schema 全对象 `additionalProperties`；省略语义（未上报 reasoning、routes/subagents/ratio 条件）；新 coverage/sources/gaps/completeTurns/excludedTurns 白名单投影；routes 仅 {provider,model}；不可读形状；render 单行 JSON；无 price/cost/amount（需求 1.4, 1.6, 2, 3.3, 3.4, 5.1）。
8. `apply.spec.ts`：生产组合根引用 `createUsageReader`、`installActiveSessionTracker`、`sessionProjections` 与 `traceSession`；真实 `dsh-tools` 的 `register` 校验链下 `session_usage` 输出通过 `validateJsonSchemaValue`；注册顺序仍 `session_usage` → `cost_route_pick`；不读 `snapshotEvents`（需求 1.6, 5.1）。

### 文档与运行期验证

9. README（中英）、`docs/projects/internal-contracts/cost-panel.md` §2.1 与 `docs/limits/cost-panel.md` 的字段描述、旧→新对照、覆盖度/兜底语义与仍有限制与实现一致；§2.1 同步为新 `session_usage` 契约（含 `coverage` 与省略条件）且 §2.2 不变；limits 删除「冷会话降级/订阅起点之前不可用/内存线性累积」旧限制并补充新限制（投影不含 reasoning、未结束轮不可补、缓存可能滞后/不挂载、不可读降级）与人工验证项（真实宿主 projcache 是否挂载、真实冷会话投影读取）（需求 5.1–5.5）。
10. 性能/内存：不新增基准测试；以 reader 单测的「>256 会话淘汰」和代码审查（无常驻逐槽 Map）作为约束证据；真实长会话压测归人工验证项，不谎称已证实。

## Optional Sections

### Security Considerations

无新增认证、凭据或隐私面。`session_usage` 仍只读、不输出金额/密钥/原始事件 payload；事件与投影数据仅在内存内折叠为计数与路线名。不引入网络请求或文件写入。

### Performance & Scalability

- 单次读取会对目标与每个后代调用 `sessionQuery.readSession`（live-preferred），时间与日志长度线性相关；不常驻索引、不后台预读。投影缓存只用于四桶，不替代为 reasoning 所需的日志读取；缓存命中且水位达标时避免事件折叠的四桶计算。
- 常数内存：`UsageEventFold` O(1) 状态；`UsageReader` 不保存事件/逐槽 Map；delta LRU 上限 256。对长会话的 CPU 成本以只读请求频率为界，不在本规格引入缓存层。

### Migration Strategy

无持久化 schema/数据迁移；这是一次代码与输出契约变更。发布影响：
1. 依赖安装新增 `@deepseek-ai/dsh-token-meter`（peer/dev，0.4.x）；宿主需提供该包（0.4.0-rc 基线已含；若缺失由加载器按 peer 缺失处理）。
2. 工具输出字段语义变化（见 Old → New 表）；旧调用方与旧测试需迁移；工具 schema 校验在真实宿主中按新白名单执行。
3. 回滚只需恢复旧包版本；本特性不写任何持久化数据，不产生迁移/清理步骤。
