# 设计文档

## Overview

**Purpose**：把 `dsh-session-notification` 的触发判定收窄到「只主会话」，并给同一挂起请求加有界判重，消除「等待回答期间同一个提问反复播报」。

**Users**：在 Web GUI 里开着多个会话（含子代理）工作的使用者。他们希望提问出现时只被提醒一次，不因后台会话活动或面板开合被反复打断。

**Impact**：帧构建从「宿主持有什么就输出什么」变为「只输出主会话行」；引擎的挂起派发新增最多 10 条的已播记忆。状态表规模从长期超过 512 降到主会话数量级，容量淘汰不再被触发。

## Goals

- 帧只承载 `origin === 'main'` 的会话行，子代理与来源未知行不入帧。
- 同一 `(sessionId, kind, key)` 在最近 10 次播放内只播一次。
- 主会话完成音、首帧基线、宿主面缺失降级等既有行为不变。
- 文档只描述一种帧语义，版本按 lockstep 推进。

## Non-Goals

- 不改宿主任何代码，不向宿主提投影需求。
- 不引入归档集合查询（`workspaces.archivedSessionIds`）。
- 不改引擎的容量淘汰算法、不改三类事件的判据与声音选择。
- 不改 `20261110-session-notification-trigger-align` 的任何文件及其 `spec.json` 状态。

## Boundary Commitments

### This Spec Owns

- 帧的输出范围契约：`statusFrameOf` 只返回主会话行（本 spec 定义的唯一权威）。
- 引擎「已播请求记忆」的语义、容量（10）与失效规则。
- `docs/limits/session-notification.md` 中帧语义与判重窗口的登记。
- 版本 `0.7.0 → 0.7.1` 的 lockstep 点位。

### Out of Boundary

- 宿主的会话状态面、挂起交互发布语义与 key 生成。
- 归档会话的排除（若将来需要，另立条目；本 spec 只依赖「不在列表 → unknown → 不入帧」这一既有路径）。
- 子代理发声需求（若将来需要单列子代理提醒，另立条目扩张帧范围）。
- 语音素材、播放链、设置卡壳与实时写入。

### Allowed Dependencies

- 宿主 `ctx.uiSession.sessionStatus`（每会话一行的状态快照，dsh ≥ `0.1.6-alpha.2`）。
- 宿主 `ctx.sessions.list.byId`（只读，仅取 `origin`）。
- 本插件既有模块：`src/client/behaviors/status-frame.ts`、`engine.ts`、`sounds.ts`、`shared/config.ts`。

### Revalidation Triggers

- 宿主 `SessionStatus` 增加新字段或改变行集合构成。
- 宿主的挂起交互发布改为「同 key 不产生撤下帧」或改变 key 生成规则。
- 出现需要子代理或归档会话参与判定的新需求。
- 帧中主会话数量逼近 `MAX_SESSIONS`（512）。

## Architecture

### Existing Architecture Analysis

- 分层：`client` 组合根（`index.ts`）负责接线；`behaviors/status-frame.ts` 是纯函数适配层；`behaviors/engine.ts` 是判定层；`behaviors/sounds.ts` 是播放层。
- 既有不变量：引擎不持有订阅、不计时、不发网络请求；首帧只基线；`origin !== 'main'` 一律丢弃；同一帧内不产生重复声音。
- 本次保持的边界：适配层与判定层分离，引擎仍不感知宿主；播放链不变。

### Architecture Pattern & Boundary Map

```mermaid
flowchart LR
    subgraph Host[Host client services]
        HS[sessionStatus snapshot]
        HL[sessions.list byId]
    end
    subgraph Plugin[Plugin client]
        SF[StatusFrameBuilder]
        TE[TriggerEngine]
        SP[SoundPlayer]
    end
    HS --> SF
    HL --> SF
    SF --> TE
    TE --> SP
```

**Architecture Integration**：
- 选定模式：适配层过滤 + 判定层有界判重，两层各自承担可测的单一职责。
- 领域边界：帧的「包含谁」归适配层；「响不响」归判定层。
- 保留的既有模式：纯函数帧构建、帧差分、注入式播放、首帧基线。
- 新组件的理由：不新增组件，仅在两个既有组件内加约束。
- Steering 符合度：单包自包含、无跨包依赖、失败静默降级。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 前端 / 客户端 | TypeScript（仓库既有 tsconfig）、Vitest | 帧构建与引擎判定 | 不新增依赖 |
| 后端 / 服务 | 宿主 DSH `ui-session` / `ui-user-questions` | 仅作为状态来源 | 只读，不改 |
| 数据 / 存储 | 内存 `Map` / `Set` | 状态表与已播记忆 | 均为进程内、无持久化 |
| 消息 / 事件 | 宿主 `HostObservable` 订阅 | 帧推送 | 订阅在 fiber 卸载时解绑 |
| 基础设施 / 运行时 | pnpm workspace、tsdown | 构建与门禁 | 沿用既有脚本 |

## File Structure Plan

### Directory Structure

```
packages/dsh-session-notification/
├── src/client/
│   ├── index.ts               # 组合根：装配、订阅与播放分派（只验证，不改判定）
│   └── behaviors/
│       ├── status-frame.ts    # 帧构建：新增 main-only 过滤
│       └── engine.ts          # 判定：新增有界已播记忆
├── tests/client/
│   ├── behaviors/
│   │   ├── status-frame.spec.ts   # 断言改为「非主会话不入帧」
│   │   └── engine.spec.ts         # E7/E16b 改预期，新增判重窗口用例
│   ├── client-inject.spec.ts      # 订阅帧只含主会话
│   └── e2e-playback.spec.ts       # 端到端：子代理活动不发声
├── tests/version.spec.ts      # 版本断言
├── package.json               # 版本 0.7.1
├── src/version.ts             # 版本常量
└── README.md                  # 版本抬头 + 描述

仓库根 docs/limits/session-notification.md   # 帧语义与判重窗口登记
```

### Modified Files

- `packages/dsh-session-notification/src/client/behaviors/status-frame.ts` — 在 `statusFrameOf` 内按 `origin` 过滤；文件头注释与 `StatusRow` 契约说明同步改写。
- `packages/dsh-session-notification/src/client/behaviors/engine.ts` — 新增已播记忆常量与查重写入；文件头不变量补充一条。
- `packages/dsh-session-notification/tests/client/behaviors/status-frame.spec.ts` — 子代理 / 列表缺失行的断言改为「不在帧中」。
- `packages/dsh-session-notification/tests/client/behaviors/engine.spec.ts` — E7、E16b 改为「同 key 不再发」，补窗口内/窗口外/新 key 三条用例。
- `packages/dsh-session-notification/tests/client/client-inject.spec.ts` — 断言推入引擎的帧只含 `main` 行。
- `packages/dsh-session-notification/tests/client/e2e-playback.spec.ts` — 补「子代理行不产生任何播放」的端到端用例。
- `packages/dsh-session-notification/package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/session-notification.md` — 版本与文档 lockstep。

## System Flows

```mermaid
flowchart TD
    A[Frame pushed] --> B[StatusFrameBuilder]
    B --> C{origin is main}
    C -- no --> D[drop row]
    C -- yes --> E[StatusRow in frame]
    E --> F[TriggerEngine handleFrame]
    F --> G{pending edge}
    G -- yes --> H{in play memory}
    H -- yes --> I[silent]
    H -- no --> J[play and remember]
    G -- no --> K{running true to false}
    K -- yes --> L[play completed]
    K -- no --> M[update baseline]
```

**流程级决策**：

- 过滤发生在成帧阶段，引擎拿到的帧里不存在非主会话行，因此「首帧基线」的条目数与主会话数一致。
- 已播记忆只参与挂起派发；`completed` 边不查重也不写入，因为它由 `running` 值变化驱动，不存在请求标识。
- 记忆按插入序淘汰，容量 10；命中即静默，不重置条目位置（避免一次重现不断续命）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | 子代理变化静默 | StatusFrameBuilder | `statusFrameOf` | 帧过滤 |
| 1.2 | 列表外会话按来源未知静默 | StatusFrameBuilder | `statusFrameOf`、`originOf` | 帧过滤 |
| 1.3 | 同帧只按主会话判定 | StatusFrameBuilder | `statusFrameOf` | 帧过滤 |
| 2.1 | 同请求反复出现不重播 | TriggerEngine | `startEngine` | 差分 + 判重 |
| 2.2 | 短暂缺席后同标识重现不播 | TriggerEngine | `startEngine` | 差分 + 判重 |
| 2.3 | 新标识出现再播 | TriggerEngine | `startEngine` | 差分 + 判重 |
| 3.1 | 主会话停下响完成音 | TriggerEngine | `startEngine` | running 边 |
| 3.2 | 同空闲态重复上报不重播 | TriggerEngine | `startEngine` | running 边 |
| 3.3 | 首帧只基线 | TriggerEngine | `startEngine` | 首帧基线 |
| 4.1 | 无状态快照不启动判定 | ClientAssembly | `apply` | 装配守卫 |
| 4.2 | 无列表行全按来源未知 | StatusFrameBuilder | `statusFrameOf` | 帧过滤 |
| 5.1 | 文档只描述一种帧语义 | DocsAndVersion | README、limits | 文档 |
| 5.2 | 版本 lockstep 一致 | DocsAndVersion | package.json、version.ts | 发布 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| StatusFrameBuilder | client/behaviors | 把宿主状态面翻成只含主会话的帧 | 1.1, 1.2, 1.3, 4.2 | `sessionStatus`（P0）, `sessions.list`（P1） | Service |
| TriggerEngine | client/behaviors | 把帧差成发声事件并做请求判重 | 2.1, 2.2, 2.3, 3.1, 3.2, 3.3 | StatusFrameBuilder（P0）, 播放分派（P0） | Service, State |
| ClientAssembly | client | 装配订阅、配置读取与播放分派 | 4.1 | TriggerEngine（P0）, 宿主服务（P1） | State |
| DocsAndVersion | 文档/发布 | 登记帧语义与判重窗口，推进版本 | 5.1, 5.2 | 无 | 文档 |

### client/behaviors

#### StatusFrameBuilder

| 字段 | 细节 |
|-------|--------|
| Intent | 把宿主每会话状态行翻成帧，只保留主会话 |
| Requirements | 1.1, 1.2, 1.3, 4.2 |

**Responsibilities & Constraints**

- 计算 `origin` 三态：列表行缺失 → `unknown`；`origin === 'subagent'` → `subagent`；其余 → `main`。
- 只把 `origin === 'main'` 的行写入输出帧。
- 不持有状态、不订阅、不计时。

**Dependencies**

- 入向：`sessionStatus` 快照 — 状态源（P0）
- 入向：`sessions.list.byId` — 只取来源证据（P1）
- 出向：TriggerEngine — 帧（P0）

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
export interface StatusFrameBuilderService {
  statusFrameOf(
    statuses: ReadonlyMap<string, StatusSourceRow>,
    rowsById: Readonly<Record<string, { origin?: string } | undefined>>,
  ): StatusRow[]
  kindOfPending(value: string | null | undefined): EventKind | null
}
```

- 前置条件：两个入参可为空。
- 后置条件：输出只含 `origin === 'main'` 的行；每个会话至多一行；空入参返回空数组。
- 不变量：`subagent` 与 `unknown` 行不出现在任何输出中。

**Implementation Notes**

- 集成：过滤在 `originOf` 计算之后、`frame.push` 之前完成，`kindOfPending` 与挂起字段的构造顺序不变。
- 校验：以 `status-frame.spec.ts` 的「子代理 / 列表缺失行」用例改为「不出现在帧中」为准。
- 风险：宿主若新增 `origin` 取值，`originOf` 走「非 subagent 即 main」的既有口径，需在 Revalidation Triggers 中复核。

#### TriggerEngine

| 字段 | 细节 |
|-------|--------|
| Intent | 帧差分判定发声，并对同一挂起请求做有界判重 |
| Requirements | 2.1, 2.2, 2.3, 3.1, 3.2, 3.3 |

**Responsibilities & Constraints**

- 首帧只登记基线不发声；`running` 值不变不发；`origin !== 'main'` 一律丢弃。
- 挂起派发前查已播记忆（`(sessionId, kind, key)`），命中静默；播放后写入并按插入序淘汰到 10 条。
- `completed` 边不查重、不写入记忆。
- 状态表容量 `MAX_SESSIONS = 512` 保留为不可达兜底。

**Dependencies**

- 入向：StatusFrameBuilder 帧（P0）
- 入向：`getConfig()` 配置读值（P0）
- 出向：播放分派（P0）

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### Service Interface

```typescript
export const MAX_SESSIONS = 512
export const MAX_PLAY_MEMORY = 10

export interface EngineDeps {
  getConfig(): Readonly<Config>
  statusSubscribe(fn: (rows: readonly StatusRow[]) => void): () => void
  play(kind: EventKind, cfg: { volume: number }): void
}

export function startEngine(deps: EngineDeps): () => void
export function shouldPlay(config: Readonly<Config>, kind: EventKind, origin: OriginEvidence): boolean
```

- 前置条件：`statusSubscribe` 会立即回调一次首帧。
- 后置条件：返回的停止函数幂等，停止后迟到的帧回调被忽略。
- 不变量：同一 `(sessionId, kind, key)` 在最近 10 次播放内只播一次；同一帧内不产生重复声音。

##### State Management

- 状态模型：`states: Map<sessionId, { running, pendingKind, pendingKey }>`；`played: Set<string>`（键为 `sessionId|kind|key`，插入序即淘汰序）。
- 持久化与一致性：均为进程内状态，页面刷新即重置；与既有「跨刷新不保证去重」的登记一致。
- 并发策略：同步执行，无并发写。

**Implementation Notes**

- 集成：查重逻辑收敛在挂起派发单点（首帧外的新会话重现与常规差分两处共用），避免两处各写一遍。
- 校验：E7/E16b 改为「同 key 不再发」；新增「窗口内不重播」「窗口外再播」「新 key 必播」三条用例。
- 风险：窗口外的同 key 重现会再播一次，需在 limits 登记。

### client

#### ClientAssembly

| 字段 | 细节 |
|-------|--------|
| Intent | 装配订阅、配置读取、播放分派与生命周期 |
| Requirements | 4.1 |

**Implementation Notes**

- 集成：`statusSource` 缺失时直接返回，不启动引擎（既有守卫保持）。
- 校验：`client-inject.spec.ts` 断言推入引擎的帧只含 `main` 行。
- 风险：无。

### 文档/发布

#### DocsAndVersion

| 字段 | 细节 |
|-------|--------|
| Intent | 让说明文档、限制文档与版本号对同一事实只有一种说法 |
| Requirements | 5.1, 5.2 |

**Implementation Notes**

- 集成：`docs/limits/session-notification.md` 的帧语义段改写为「只主会话入帧」，并新增「判重窗口 10」与「窗口外重现会再播」两条限制。
- 校验：lockstep 点位与 `tests/version.spec.ts` 一致。
- 风险：无。

## Data Models

### Domain Model

- 帧 (`StatusRow[]`)：一次全量快照的投影，本 spec 后只含主会话行。
- 已播记录 (`PlayRecord`)：一次挂起派发的标识三元组，用于在窗口内抑制重复。

### Logical Data Model

**结构定义**：

| 实体 | 字段 | 类型 | 说明 |
|------|------|------|------|
| StatusRow | `sessionId` | `string` | 会话标识 |
| StatusRow | `running` | `boolean` | 缺失按 `false` |
| StatusRow | `pendingKind` | `EventKind \| undefined` | 仅 `question` / `approval` |
| StatusRow | `pendingKey` | `string \| undefined` | 请求标识 |
| StatusRow | `origin` | `'main' \| 'subagent' \| 'unknown'` | 本 spec 后输出恒为 `'main'` |
| PlayRecord | `sessionId` | `string` | — |
| PlayRecord | `kind` | `'question' \| 'approval'` | 完成音不入此表 |
| PlayRecord | `key` | `string` | 与 `pendingKey` 同值 |

**一致性与完整性**：

- `PlayRecord` 以字符串拼接键存储（`sessionId|kind|key`），`Set` 插入序即淘汰序。
- 容量 10，超出即删最老；命中不刷新位置。
- 帧与记忆均为进程内状态，无跨刷新一致性问题。

## Error Handling

### Error Strategy

- 帧构建：入参为空是合法输入，返回空数组；不改抛错行为。
- 引擎：停止后迟到的帧回调直接忽略；订阅建立失败沿用组合根「先解绑再上抛」的既有处理。
- 记忆与状态表：`Map` / `Set` 操作无外部失败面，不做额外降级。

### Error Categories and Responses

- **宿主面缺失**（4.1）：组合根读到 `sessionStatus === undefined` 直接返回，不启动引擎、不抛错。
- **列表行缺失**（4.2）：帧构建把该会话按 `unknown` 丢弃，引擎不发声。

### Monitoring

不新增埋点。排障依赖既有测试与 limits 登记。

## Testing Strategy

### 单元测试

1. `status-frame.spec.ts`：主会话行保留；子代理行不入帧；列表缺失行不入帧；空入参返回空数组。
2. `engine.spec.ts`：同一帧内不产生重复声音；首帧只基线；`running` 值不变不发。
3. `engine.spec.ts`（本次新增/改写）：E7 与 E16b 改为「同 key 不再发」；窗口内同 key 重现静默；窗口外（第 11 条之后）同 key 重现再播；新 key 一律再播。

### 集成测试

1. `client-inject.spec.ts`：订阅回调推入引擎的帧只含 `main` 行。
2. `e2e-playback.spec.ts`：构造「子代理会话大量进出」的帧序列，断言播放次数为 0。

### 端到端 / 手工验证

1. 在真实 GUI 中让主会话发起提问，等待期间制造子代理活动，确认只响一次。
2. 点击提问卡揭示/收起，确认不再额外播报。
3. 归档一个会话后确认其动静不再引发播报（依赖宿主把它踢出列表）。

### 性能 / 规模

- 帧规模从数百行降到主会话数量级；无新增计时器与网络请求。

## Migration Strategy

- 版本 `0.7.0 → 0.7.1`，无数据迁移、无配置迁移。
- `docs/limits/session-notification.md` 就地改写帧语义段，并新增两条限制：判重窗口 10、窗口外重现会再播一次。
