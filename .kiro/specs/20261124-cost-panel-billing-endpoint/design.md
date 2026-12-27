# 设计文档

## Overview

**Purpose**：让成本面板按读数方案分别确定计费端点，使计费与推理不同域的三家（Open Design、Command Code、OpenRouter）在用户零配置的前提下恢复读数。

**Users**：使用这三家订阅的 DSH 用户，在侧边栏额度条、实例详情与设置卡上查看额度并据此判断阈值与额度路由是否可用。

**Impact**：读数端点的来源从「一律取通道的模型推理地址」改为「按读数方案解析」，端点与凭据在受影响的方案上回到同一来源；既有四家的行为不变。

### Goals

- 五套读数方案各自有明确的计费端点来源，并在代码里穷举可查。
- 三家在当前用户配置下恢复读数：Open Design 两窗、Command Code 两窗加月度剩余、OpenRouter 余额。
- 同域方案（DeepSeek、OpenCode Go）零回归：数值、阈值判定与地址跟随行为都不变。

### Non-Goals

- 实例级「计费基址」输入项（未来若需自建中转再立）。
- 端点协议自动识别（用户仍在新增弹窗手选读数方案，`20261123` 需求 2.6 / 3.1 不变）。
- 把「无可用读法」拆成与「读取失败」并列的新状态。
- 历史曲线、告警、自动切换模型。

## Boundary Commitments

### This Spec Owns

- 「读数方案 → 计费端点」的解析规则（五套方案各一条），以及该规则的唯一实现位置。
- OpenRouter 缺通道地址时回落官方默认这一例外，及其适用范围（仅该方案）。
- Open Design 计费端点取本地 AMR 档案 `profiles.prod.apiUrl`，与该方案已有凭据同源。
- `docs/limits/cost-panel.md` 中「固定私有地址」与「自建中转不兼容」的登记文本。

### Out of Boundary

- 凭据解析顺序与 `amrOnly` 分支（`credentials.ts` 不动）。
- 通道发现与 `activeChannels[].baseUrl` 的读取契约（`harness-providers.ts` 不动）。
- 调度器的绑定、退避与并发策略（`balance-scheduler.ts` 源码不动）；其既有「openrouter 缺端点即 no-endpoint」的用例按 Overrides 迁移（见 Testing Strategy）。
- 适配器内部的路径拼接与响应解析（`open-design.ts` / `command-code.ts` / `openrouter.ts` / `deepseek.ts` / `opencode-go.ts` 均不动）。
- 实例 schema、新增弹窗、设置卡与 client 渲染面。

### Allowed Dependencies

- 既有 `readAmrProfile`（`src/behaviors/amr-config.ts`）：只读，返回 `{ apiUrl, controlKey } | null`，永不抛错。
- 既有 `ChannelBinding` / `AdapterContext` / `FetchBalanceOptions` 形态与注入缝（`fetchImpl`、`now`、`dimension`）。
- 既有错误视图工厂 `failureView`、`okView` 与 `BalanceHttpError` 归一。
- 不新增第三方依赖，不引入新的运行时前置条件。

### Revalidation Triggers

- `AdapterContext.baseUrl` 的语义从「通道地址」变为「计费根」：任何未来新增的适配器或读数消费方若假设它是通道地址，必须重新校验。
- `FetchBalanceOptions` 增字段：任何自建调度层或测试替身若按位置而非按名传参，需重新校验。
- 读数方案集合变化（新增第六套方案）：`billingBaseOf` 的 `switch` 会因 `never` 断言编译失败，必须补规则。
- `docs/limits` 中的固定地址变更：需重新核对该方案的读数与登记。

## Architecture

### Existing Architecture Analysis

- 既有模式：调度器产出「一次读数 = 一份通道绑定」；registry 按方案查 `ADAPTERS` 并组装 `AdapterContext`；适配器只负责相对路径、鉴权头与响应解析。
- 必须保持的集成点：`/state` 的实例读数形状（`InstanceQuotaView`）、错误三态（`no-credentials` / `unauthorized` / `error`）、缓存键 `[channelId, scheme, baseUrl, dimension]` 的组成方式。
- 被绕过的技术债：`20261123` 把「端点唯一来源 = 通道」写进设计，导致计费端点无处可放；本设计补回这一维度而不回改其条款。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Scheduler[BalanceScheduler] --> Registry[fetchBalance]
    Registry --> Rule[billingBaseOf]
    Rule --> Amr[AMR profile]
    Registry --> Credentials[keyResolver]
    Registry --> Adapter[Balance adapter]
    Adapter --> Vendor[Vendor billing API]
```

- 关键决策：规则解析（`billingBaseOf`）是纯函数，只吃「方案、通道地址、AMR 档案读取器」，不触网络、不读配置；registry 是唯一的调用点。
- 依赖方向：`registry → billing-base → amr-config`；`billing-base` 不反向依赖 registry、调度器或适配器。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node.js（宿主）、TypeScript | 端点规则与 registry 改动 | 无新增依赖 |
| 存储 | 本地文件 `~/.amr/config.json`（只读） | Open Design 的计费端点来源 | 读取失败按「无端点」处理 |
| 测试 | vitest | 规则单测与 registry 集成 | 沿用既有 `fetchImpl` / `amrProfile` 注入缝 |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/
├── src/behaviors/balance/
│   ├── billing-base.ts          # 新：方案到计费端点的纯函数规则（唯一解析点）
│   ├── registry.ts              # 改：归一通道地址后调用规则，把结果作为 AdapterContext.baseUrl
│   └── deepseek.ts / opencode-go.ts / openrouter.ts / command-code.ts / open-design.ts
│                                # 不改：五个适配器只吃 AdapterContext.baseUrl
├── tests/behaviors/balance/
│   ├── billing-base.spec.ts     # 新：五套方案与缺失分支的穷举单测
│   └── balance.spec.ts          # 改：registry 级断言，补三家 URL 与 no-endpoint 用例
└── （版本位）package.json / src/version.ts / tests/version.spec.ts / README.md
docs/limits/cost-panel.md        # 改：端点表改写，登记固定地址与自建中转不兼容
```

### Modified Files

- `packages/dsh-cost-panel/src/behaviors/balance/billing-base.ts` — 新建；导出 `billingBaseOf` 与两个常量（Command Code 计费根、OpenRouter 默认根）。
- `packages/dsh-cost-panel/src/behaviors/balance/registry.ts` — `FetchBalanceOptions` 增加 `amrProfile?: () => AmrProfile | null`；`fetchBalance` 在归一通道地址后调用 `billingBaseOf`，`null` 早返回 `no-endpoint`，否则以其为 `AdapterContext.baseUrl`。
- `packages/dsh-cost-panel/tests/behaviors/balance/billing-base.spec.ts` — 新建；逐方案断言返回值与缺失分支。
- `packages/dsh-cost-panel/tests/behaviors/balance/balance.spec.ts` — 补三家 URL、OpenRouter 回落、Open Design 无 AMR 档案时不发请求、401/404 分级。
- `docs/limits/cost-panel.md` — 端点表改写；登记固定地址、自建中转不兼容、AMR 缺失呈现为读取失败。
- 版本 lockstep 五处：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`。

## System Flows

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant R as Registry
    participant B as BillingBase
    participant K as Credentials
    participant A as Adapter
    S->>R: binding scheme and channel url
    R->>B: scheme and channel url
    B-->>R: billing base or null
    alt billing base missing
        R-->>S: error no-endpoint
    else billing base resolved
        R->>K: resolve key by channel
        K-->>R: key or none
        alt key missing
            R-->>S: no-credentials
        else key resolved
            R->>A: context with billing base
            A-->>R: balance view
            R-->>S: balance view
        end
    end
```

- 判定顺序保持不变：先判端点、再判凭据——与既有 `fetchBalance` 的早返回次序一致，避免同域方案的状态迁移。
- Open Design 的 AMR 读取发生在 `BillingBase` 分支内，且只在该方案命中；读取返回 `null` 时按「无端点」处理，不抛错。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 按方案确定计费地址 | BillingBaseResolver、BalanceRegistry | `billingBaseOf` | 读数流程 |
| 1.2 | 地址与凭据同源 | BillingBaseResolver（`amr-profile` 分支） | `billingBaseOf` | 读数流程 |
| 1.3 | 不要求用户填地址 | File Structure Plan（无 schema / UI 改动） | — | — |
| 2.1 | Open Design 恢复两窗 | BillingBaseResolver（`amr-profile`） | `billingBaseOf` | 读数流程 |
| 2.2 | Command Code 恢复两窗加月度 | BillingBaseResolver（`constant`） | `billingBaseOf` | 读数流程 |
| 2.3 | OpenRouter 恢复余额 | BillingBaseResolver（`official-default`） | `billingBaseOf` | 读数流程 |
| 2.4 | 已有实例不需重建 | 调度器保持不变（读数按实例下发） | — | 读数流程 |
| 2.5 | 鉴权拒绝显示未授权 | 既有 `BalanceHttpError` 归一 | `getJson` | 错误处理 |
| 2.6 | 地址不存在显示读取失败 | 既有 `error` 视图 | `failureView` | 错误处理 |
| 3.1 | 同域方案零回归 | BillingBaseResolver（`channel` 分支） | `billingBaseOf` | 读数流程 |
| 3.2 | 读数跟随通道地址变化 | 既有发现结果直传 | — | 读数流程 |
| 3.3 | 同域方案无新配置项 | File Structure Plan | — | — |
| 4.1 | 地址缺失时读取失败且不发请求 | BalanceRegistry（早返回） | `fetchBalance` | 读数流程 |
| 4.2 | 单实例失败不拖累其它 | 调度器既有逐实例并发（不改） | — | 读数流程 |
| 4.3 | 不跨厂商回落 | BillingBaseResolver（规则穷举） | `billingBaseOf` | 错误处理 |
| 5.1 | 固定私有地址登记 | `docs/limits/cost-panel.md` | — | — |
| 5.2 | 上游变更时安全降级 | 既有错误分级 | `getJson` | 错误处理 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| BillingBaseResolver | 读数规则层 | 把读数方案翻译成计费端点 | 1.1, 1.2, 2.1–2.3, 3.1, 4.3 | AmrProfile（P0） | Service |
| BalanceRegistry | 读数装配层 | 解析端点与凭据并调用适配器 | 1.1, 4.1, 2.5, 2.6 | BillingBaseResolver（P0）、keyResolver（P0） | Service |
| 适配器（既有） | 协议适配层 | 相对路径与响应解析 | 2.1–2.3 | — | 不变 |
| 限制登记（文档） | 运维面 | 记录固定地址与不兼容 | 5.1, 5.2 | — | — |

### 读数规则层

#### BillingBaseResolver

| 字段 | 细节 |
| --- | --- |
| Intent | 按读数方案返回计费端点；取不到时返回 `null` |
| Requirements | 1.1, 1.2, 2.1, 2.2, 2.3, 3.1, 4.3 |

**Responsibilities & Constraints**

- 唯一实现「方案 → 计费根」的规则处；不读 env、不触网络、不缓存。
- 只对 Open Design 触发 AMR 读取，其余方案不触碰文件系统。
- 返回值已去尾斜杠；`null` 表示该方案此刻没有可用端点（由调用方转成 `error` + `no-endpoint`）。

**Dependencies**

- 入向：`ReadingSchemeId`、通道地址（`string | null`）、AMR 读取器（`() => AmrProfile | null`）。
- 外部：`~/.amr/config.json`（仅 Open Design，P1）。
- 出向：无。

**Contracts**：Service [x]

##### Service Interface

```ts
import type { ReadingSchemeId } from '../../shared/types.ts'
import type { AmrProfile } from '../amr-config.ts'

/** Command Code 的计费根：其推理地址为 /provider/v1，计费在 /alpha/billing。 */
export const COMMAND_CODE_BILLING_BASE = 'https://api.commandcode.ai/alpha/billing'

/** OpenRouter 未配置通道地址时使用 DSH 的默认地址。 */
export const OPENROUTER_DEFAULT_BASE = 'https://openrouter.ai/api/v1'

/**
 * 解析某读数方案的计费端点。
 * @param scheme 读数方案
 * @param channelBaseUrl 已归一的通道模型推理地址（无尾斜杠；缺失为 null）
 * @param readAmrProfile AMR 档案读取器（惰性，只在 open-design 分支调用；读取失败应返回 null）
 * @returns 计费端点（无尾斜杠）或 null（该方案此刻无可用端点）
 */
export function billingBaseOf(
  scheme: ReadingSchemeId,
  channelBaseUrl: string | null,
  readAmrProfile: () => AmrProfile | null,
): string | null
```

- 前置条件：`channelBaseUrl` 已由调用方归一（去尾斜杠、空白已转 `null`）。
- 后置条件：`deepseek` / `opencode-go` 原样返回通道地址；`command-code` 返回常量；`open-design` 返回 AMR 的 `apiUrl`（无档案为 `null`）；`openrouter` 返回通道地址，缺失时返回默认常量。
- 不变量：不抛错；不返回空白串；不返回带尾斜杠的地址。

##### Implementation Notes

- 补齐方案：`switch` 穷举 `ReadingSchemeId`，末支用 `const exhaustive: never = scheme` 保证新增方案时编译期报错。
- 风险：私有地址变更时规则本身不报错，表现为读数失败；由 `docs/limits` 承载登记。

### 读数装配层

#### BalanceRegistry（改动）

| 字段 | 细节 |
| --- | --- |
| Intent | 解析计费端点与凭据，组装 `AdapterContext` 调用适配器 |
| Requirements | 1.1, 4.1, 2.5, 2.6 |

**Responsibilities & Constraints**

- 端点解析后置：先归一通道地址，再调 `billingBaseOf`，`null` 早返回 `no-endpoint`，不解析凭据、不发请求。
- 新增可选注入 `amrProfile`（形态与既有 `fetchImpl` / `now` 一致），缺省 `readAmrProfile(process.env)`。
- 除端点来源外，`fetchBalance` 的其余行为（超时、错误归一、`okView`/`failureView`）不变。

**Contracts**：Service [x]

##### Service Interface

```ts
export interface FetchBalanceOptions {
  timeoutMs?: number
  fetchImpl?: typeof fetch
  now?: () => number
  dimension?: WindowDimension
  /** AMR 档案读取（仅 open-design 使用；测试注入替身）。 */
  amrProfile?: () => AmrProfile | null
}

export async function fetchBalance(
  binding: ChannelBinding,
  keyResolver: KeyResolver,
  options?: FetchBalanceOptions,
): Promise<BalanceView>
```

- 前置条件：`binding.baseUrl` 是通道的模型推理地址（可为 `null`）。
- 后置条件：成功时 `AdapterContext.baseUrl` 为计费端点；失败时返回失败视图，`fetchedAt` 为 0。
- 不变量：永不抛错；凭据不进入任何错误文本。

## Overrides（对既有 spec 的显式推翻）

| 被推翻条款 | 原文要点 | 本设计取代为 |
| --- | --- | --- |
| `20261123-cost-panel-channel-members` design.md:177 | Open Design「端点只取绑定端点，删掉 AMR 档案 `apiUrl` 与内建默认地址的回落」 | Open Design 的计费端点取 AMR 档案 `profiles.prod.apiUrl`，与其 `controlOnly` 凭据同源 |
| `20261123-cost-panel-channel-members` design.md:278 | 「`baseUrl` 读不到即 `null`，读数时失败，不回落到方案默认值」 | 一般规则保留；OpenRouter 为例外：通道未配地址时回落 DSH 的默认地址 `https://openrouter.ai/api/v1` |

| 既有实现口径（`balance-scheduler.ts:12-18` 的文字声明、`tests/behaviors/scheduler-instances.spec.ts:310-336`、`tests/behaviors/apply.spec.ts:303-305`） | 「通道不配端点即绑定失败、零请求、不回落方案默认端点」；「无发现结果时五家一律 `no-endpoint`」 | 该口径对 OpenRouter 不再适用：缺通道地址时回落官方默认并发起请求；Command Code 因固定计费根恒可解析。迁移两处既有用例：scheduler 的 openrouter 分支改为命中默认地址；apply 的「五家全 `no-endpoint`」改为 deepseek / opencode-go 仍 `no-endpoint`、command-code / openrouter 落 `no-credentials`、open-design 在空 `AMR_HOME` 下恒 `no-endpoint`。其余断言不变 |

`20261123` 的需求条款（2.6 手选方案、3.1 按选定方案与通道地址取数）不被推翻；本设计只替换其设计层的端点来源结论。

## Error Handling

### Error Strategy

失败一律归一为视图、不抛错；端点解析失败在凭据解析之前早返回，保持既有状态次序。

### Error Categories and Responses

- **端点缺失**（通道未配地址且方案无自身地址，或 AMR 档案不可用）→ `error` + `no-endpoint`，零请求（需求 4.1）。
- **鉴权拒绝**（401 / 403）→ `unauthorized`，界面显示未授权（需求 2.5）。
- **地址或路径不存在**（其余非 2xx）→ `error` + `http-<status>`，界面显示读取失败（需求 2.6）。
- **超时 / 网络 / 非 JSON** → `error` + 既有 reason，语义不变。
- **响应可解析但无窗口** → 既有 `no-usage-windows` / `invalid-credits` 分支不变。

### Monitoring

不新增日志与指标；沿用既有的 `onError` 回调与失败视图原因码（`/state` 可读）。

## Testing Strategy

### 单元测试（`billing-base.spec.ts`）

- 五套方案各返回预期端点：同域取通道地址、Command Code 取常量、OpenRouter 有配置取配置、Open Design 取 AMR `apiUrl`。
- 缺失分支：OpenRouter 无通道地址回落到默认；Open Design 无 AMR 档案返回 `null`；通道地址为空且方案无自身地址返回 `null`。
- 不变量：不带尾斜杠、不返回空白串、不抛错；AMR 读取器在非 Open Design 方案上零调用。

### 集成测试（`balance.spec.ts`）

- 五套方案分别命中预期 URL（`fetchImpl` 捕获）并通过适配器解析出预期视图。
- `open-design`：注入 AMR 替身时命中 `amr-api` 计费路径；未注入且无法读取时不发请求、返回 `no-endpoint`。
- 错误分级：401 返回 `unauthorized`；404 返回 `error`；两者互不混淆（需求 2.5 / 2.6）。
- 回归：`deepseek` 与 `opencode-go` 的 URL、解析结果与改动前一致。
- 用例迁移：`scheduler-instances.spec.ts` 的 openrouter 缺端点用例改为命中默认地址并发起一次请求；其它方案缺端点仍为 `no-endpoint` 且零请求。
- 用例迁移：`apply.spec.ts` 的「无发现结果时五家全 `no-endpoint`」改为 deepseek / opencode-go 仍 `no-endpoint`、command-code / openrouter 落 `no-credentials`（端点已解析、凭据仍缺），open-design 在空 `AMR_HOME` 下恒 `no-endpoint`。
- 同源断言走真实档案：在 `AMR_HOME` 指向的临时目录写一份同时含 `apiUrl` 与 `controlKey` 的 `config.json`，经真实凭据链与真实 registry 取数，断言请求主机取自 `apiUrl`、鉴权头取自同一文件的 `controlKey`（做法见既有 `credential-chain.spec.ts:455`）。
- 替身分两档：registry 级用例（`balance.spec.ts`）注入 `amrProfile` 替身；路由级用例（`apply.spec.ts`、路由 `/state` 用例）沿用既有的 `AMR_HOME` 指向空临时目录的隔离方式（`apply.spec.ts:228-231`），不为调度层新增接线口。
- 集成点回归：`/state` 的实例读数形状不变；缓存键仍按通道地址（不是计费根）构成，既有四分量撞键用例继续守护。

### 验证命令

- `pnpm -C packages/dsh-cost-panel test`（全包，过滤参数不生效）。
- `pnpm -C packages/dsh-cost-panel typecheck`。
- 输出 ≤40 行、必须带退出码；门禁类命令全文落盘只回退出码与尾部。
