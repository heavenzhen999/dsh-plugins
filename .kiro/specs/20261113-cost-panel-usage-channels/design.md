# 设计文档

## Overview

**Purpose**：为 `dsh-cost-panel` 增加 Command Code 与 Open Design 两条订阅窗口额度通道，使面板覆盖用户实际在用的五家 provider。

**Users**：面板使用者（在侧栏轮播与 hover 浮层卡上看额度）、插件维护者（在同一份 registry 与凭据链上继续扩展）。

**Impact**：通道数由三家变五家；`PanelProviderId` 与配置键集扩展两键；凭据解析链新增「本地 AMR 配置」这一来源（仅 Open Design 走）；设置卡把「低额阈值 / 进度维度」的可见性判据从 provider 名改为通道类别。客户端渲染代码、降级文案体系、调度周期与失败重试口径均不变。

### Goals

- 两家各出一条 percent 通道：只显示 5 小时窗与周窗的已用百分比与重置时间，无凭据时降级为 `no-credentials` 且零网络请求。
- 月窗一律省略；不展示 Open Design 的钱包余额；不新增只读工具（三项已拍板）。
- 复用既有 `AdapterContext` → `BalanceView` 管线与 `getJson` 失败分级，零新增第三方依赖。
- 设置卡与面板低额提示对全部 percent 通道一视同仁。

### Non-Goals

- Command Code 的真机验证（本机无 key；作为已知限制登记，不阻塞交付）。
- 额度缓存、历史曲线、低额告警、`balanceUsd` 的任何展示形态。
- 为两家新增 `*_quota` 只读工具（`tools/index.ts` 不动）。
- 改造客户端渲染结构、`/state` 协议或 Open Code Go 通道的行为。
- 不做 provider 白名单式的按名硬编码展示差异。

## Boundary Commitments

### This Spec Owns

- 两条新通道的请求编排、窗口识别、数值解析与降级口径（含 reason code）。
- 「本地 AMR 配置」这一凭据来源的读取、解析边界与失败归一。
- `PanelProviderId` / `PANEL_PROVIDERS` / `PROVIDER_LABELS` / `PROVIDER_KINDS` 两键扩展与「类别判定」这条唯一展示判据。
- 两家 provider 的配置行（schema 键 + 默认值）与设置卡项目集合的一致性。
- 两份端点文档登记（`docs/limits/cost-panel.md`）与 README 通道数量表述。

### Out of Boundary

- `AdapterContext`、`KeyResolver`、`getJson`、`BalanceView` 的契约形态：本 spec 只消费，不修改其字段与语义。
- 客户端卡片版式、`cardTexts` 的模板判据、locale 文案体系（不新增文案 key）。
- DSH 的 credentials 服务与 `settings` 服务：不接管、不写入。
- `pricing-table` 的 token 价表内容：两家无价表，不虚构条目。
- Open Code Go 的三窗行为（含它的月窗展示）。

### Allowed Dependencies

- `src/shared/types.ts` 的类型与常量（`PanelProviderId`、`BalanceView`、`WindowDimension`）——两侧共用面。
- `src/behaviors/balance/adapter.ts` 的 `AdapterContext` / `failureView` / `okView` / `parseAmount` / `toFailure`，以及 `http.ts` 的 `getJson`。
- Node 内建模块 `node:fs` / `node:path` / `node:os`（**仅限 `src/behaviors/**`**，`src/client/**` 不得引用含这些导入的模块）。
- 依赖方向：`shared/` ← `behaviors/` ← `routes/`、`index.ts`；`client/` 只依赖 `shared/` 与自身。

### Revalidation Triggers

- `AdapterContext` 或 `KeyResolver` 的签名变化。
- `BalanceView.percentByWindow` / `WindowUsage` 的字段或 `WindowDimension` 枚举变化。
- AMR 配置文件的结构变化（`profiles` / `prod` / `apiUrl` / `controlKey` 任一改名）。
- 两家端点路径或窗口时长语义变化（`durationSeconds` 取值、`windowLimits` 键名）。
- `PANEL_PROVIDERS` 顺序变化（轮播顺序、`/state.members` 与既有测试断言同步）。

## Architecture

### Existing Architecture Analysis

包内是**五面 + `shared/`** 的六面布局：`behaviors/`（host 逻辑与 IO）、`routes/`（`/state` 与刷新端点）、`client/`（React 卡片与设置卡）、`tools/`（只读工具）、`commands/`（本包无）、`shared/`（类型与值面常量，两侧共用）。

既有通道管线（不改动）：

1. `routes/state.ts` 以 `PANEL_PROVIDERS` 决定成员与顺序，逐家调 `buildProviderState`。
2. `balance-scheduler` 以 `listChannels()` 遍历通道，把 `config.providers[id].progress.dimension` 作为 `dimension` 透传，周期刷新并缓存 `BalanceView`。
3. `registry.fetchBalance(spec, keyResolver)` 三级分流：`unsupported` → `no-credentials`（`resolveKey` 空）→ 组 `AdapterContext` 调适配器；适配器永不抛错。
4. `credentials.createCredentialResolver` 每周期重新 resolve，两级：显式 `apiKey`、DSH 路由发现。
5. 客户端 `cardTexts` 依数据形状选模板：`percentByWindow` 在场即窗口型，逐维派生百分比行，缺维跳过；低额判定 = `100 - percent < lowThresholdPercent`。

### Architecture Pattern & Boundary Map

选定的模式是**端口—适配器**：registry 是端口，一家一个适配器；本 feature 只加两个适配器与一个「本地配置读取」出向依赖，不动端口形状。

```mermaid
graph TB
    State[state route] --> Scheduler[balance scheduler]
    Scheduler --> Registry[registry fetchBalance]
    Registry --> KeyResolver[credential key resolver]
    KeyResolver --> Cred[credentials resolve chain]
    Cred --> Amr[amr config reader]
    Registry --> Cc[command code adapter]
    Registry --> Od[open design adapter]
    Od --> Amr
    Cc --> Http[getJson]
    Od --> Http
    Client[client cardTexts] --> Shared[shared types constants]
    Settings[settings provider panel] --> Shared
```

**Architecture Integration**：

- 选定模式：端口—适配器（沿用）。理由：两家与 `opencode-go` 同构，唯一差异在凭据来源与窗口识别方式，适配器是最小改动面。
- 领域边界：`amr-config.ts` 是**唯一**读 `~/.amr` 的模块；两个消费方（凭据链判有无、适配器取端点）都只调它，不各自解析文件。
- 保留的既有模式：`failureView` / `okView` 统一产出、`no-credentials` 零请求、逐窗省略 + 主维度回填、单家失败不阻塞其余家。
- 新组件理由：`amr-config`（新出向依赖必须落 `behaviors/`）、两个适配器（端点与响应形态不同，无法共用解析）。
- Steering 符合度：`R-1-HS-CFG-1`（schema 在 `behaviors/config.ts`、值面在 `shared/config.ts`）、`R-1-HS-CFG-6`（凭据不进日志/错误/明文落盘）、`R-1-CM-TYPE-6`（client 不 import Node 侧）、`R-2-CM-DEGRADE-1/2/3`（降级不抛错、每条降级路径有 spec、不伪造数据）、`R-1-CM-RT-9`（不新增依赖）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / client | React + 既有 `panels` / `settings` 组件 | 渲染两家卡片与设置行；仅改设置卡的类别判定 | 不新增组件与文案 key |
| 后端 / behaviors | TypeScript + 原生 `fetch` | 两个适配器、AMR 读取、凭据链第三级 | 复用 `getJson`，零新依赖 |
| 数据 / 存储 | 本机 `~/.amr/config.json`（只读） | Open Design 的凭据与端点来源 | 不写、不缓存、不回传 |
| 消息 / 事件 | 无 | — | 无新增异步面 |
| 基础设施 / 运行时 | Node（`node:fs` / `node:path` / `node:os`） | 读文件与拼路径 | 只允许出现在 `src/behaviors/**` |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/
├── src/
│   ├── shared/
│   │   ├── types.ts                    # 改：PanelProviderId / PANEL_PROVIDERS / PROVIDER_LABELS /
│   │   │                               #     PROVIDER_KINDS（新增常量）/ WindowDimension 注释
│   │   └── config.ts                   # 改：CONFIG_DEFAULTS.providers 补两键
│   ├── behaviors/
│   │   ├── amr-config.ts               # 新：AMR 配置文件读取与解析（唯一 node:fs 落点）
│   │   ├── credentials.ts              # 改：第三级来源（仅 open-design）+ CredentialSource 扩值
│   │   ├── config.ts                   # 改：schema providers 补两键 + defaultConfig 补两行
│   │   ├── pricing-table.ts            # 改：PRICING_URL 键类型改为 PricedProviderId
│   │   └── balance/
│   │       ├── registry.ts             # 改：CHANNELS / ADAPTERS 各补两条；kind 引用 PROVIDER_KINDS
│   │       ├── command-code.ts         # 新：Command Code /credits 适配器
│   │       └── open-design.ts          # 新：Open Design 两跳适配器
│   ├── client/settings/provider-panel.tsx  # 改：isOpenCodeGo → isPercentChannel（读 PROVIDER_KINDS）
│   └── index.ts                        # 改：向 createCredentialResolver 注入 AMR 读取（默认真实实现）
└── tests/
    ├── behaviors/
    │   ├── amr-config.spec.ts          # 新：文件缺失 / 无 prod / 多档无 prod / AMR_HOME
    │   ├── credential-chain.spec.ts    # 改：第三级命中与门控
    │   ├── config.spec.ts              # 改：键集与默认值补两家
    │   ├── pricing-table.spec.ts       # 改：PRICING_URL 收窄后仍钉三家
    │   └── balance/
    │       ├── command-code.spec.ts    # 新：信封 / 缺窗 / cap<=0 / 全空降级 / 401 / 5xx
    │       ├── open-design.spec.ts     # 新：duration 认窗 / 单窗 / 重复 / 串号 / 空响应
    │       └── balance.spec.ts         # 改：通道顺序与 kind 一致性断言
    └── client/settings/settings.spec.tsx  # 改：两家显示低额阈值 + 进度维度
```

### New Files

- `src/behaviors/amr-config.ts` — 读 `AMR_HOME`（默认 `~/.amr`）下的 `config.json`，解析出 `{apiUrl, controlKey}`；任何异常归一为 `null`。它是**唯一**触碰 `node:fs` 的新文件，且必须留在 host 面。
- `src/behaviors/balance/command-code.ts` — 单跳 GET `/credits`，解 `data` 信封，按 `windowLimits.{fiveHour,weekly}` 逐窗算百分比。
- `src/behaviors/balance/open-design.ts` — 两跳 GET（`workspaces/current` → `funding-check`），按 `durationSeconds` 认窗，校验 `workspaceId` 一致。
- 三份测试文件见目录树，职责与源码一一镜像（`R-1-CM-TEST-1`）。

### Modified Files

- `src/shared/types.ts` — 两个新 provider 键、显示名、`PROVIDER_KINDS` 常量；`BalanceView` 与 `WindowUsage` 不改。
- `src/shared/config.ts` / `src/behaviors/config.ts` — 配置键集从三键扩到五键；默认值仍只有 `CONFIG_DEFAULTS` 一个真源（`R-1-HS-CFG-5`）。
- `src/behaviors/balance/registry.ts` — 两条 `ChannelSpec`（`kind:'percent'`、`defaultBaseUrl` 分别为 `https://api.commandcode.ai/alpha/billing` 与 `https://amr-api.open-design.ai`）、两条 `ADAPTERS` 映射、`kind` 类型改为引用 `PROVIDER_KINDS` 的值类型。
- `src/behaviors/credentials.ts` — 步骤 3「本地 AMR 配置」（仅 `open-design`），`CredentialSource` 追加 `'amr-profile'`，新增可注入依赖 `amrProfile?`。
- `src/client/components/settings/provider-panel.tsx` — `const isOpenCodeGo = id === 'opencode-go'` 改为 `const isPercentChannel = PROVIDER_KINDS[id] === 'percent'`；两处使用点（低额阈值、进度维度）随之换名。
- `src/behaviors/pricing-table.ts` — 新增内部类型 `PricedProviderId`，`PRICING_URL` 键收窄；`PROVIDER_PRESETS` 不新增条目。
- `src/index.ts` — `createCredentialResolver({... amrProfile: () => readAmrProfile(process.env)})` 装配一行；不改变服务就绪钩子与刷新时序。
- `README.md`（包内）、`docs/limits/cost-panel.md`（仓库根）、版本五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md:3`、`docs/limits/cost-panel.md:3`）。

## System Flows

### Open Design 两跳取数

```mermaid
sequenceDiagram
    participant Sch as scheduler
    participant Reg as registry
    participant Cred as credentials
    participant Amr as amr config
    participant Od as open design adapter
    participant Api as amr api
    Sch->>Reg: fetchBalance spec and keyResolver
    Reg->>Cred: resolve open-design
    Cred->>Amr: readAmrProfile
    Amr-->>Cred: apiUrl and controlKey
    alt 无 prod 档案或文件缺失
        Cred-->>Reg: source none
        Reg-->>Sch: no-credentials 零请求
    else 有控制密钥
        Cred-->>Reg: controlKey
        Reg->>Od: AdapterContext
        Od->>Amr: readAmrProfile 取 apiUrl
        Od->>Api: GET workspaces current
        Api-->>Od: workspaceId
        Od->>Api: GET funding-check
        Api-->>Od: codingPlan windows
        Od-->>Reg: BalanceView ok
    end
```

流程级决策：两次读 AMR 文件是刻意的（凭据链判有无、适配器取端点），换来 `KeyResolver`/`AdapterContext` 契约零改动；第二跳失败时整家降级为 `error`，不保留第一跳的部分结果。

### 窗口判定与降级

```mermaid
graph TB
    Start[收到响应] --> Shape{响应形状可解析}
    Shape -- 否 --> Fail[error 对应 reason]
    Shape -- 是 --> Windows[逐窗解析]
    Windows --> Valid{该窗有效}
    Valid -- 否 --> Skip[省略该窗]
    Valid -- 是 --> Keep[写入 percentByWindow]
    Skip --> All{是否还有有效窗}
    Keep --> All
    All -- 有 --> Ok[okView 主维度回填]
    All -- 无 --> Empty[error no-usage-windows]
```

「有效」在最严格意义上包含：上限为正、已用量可解析、窗口身份可识别。`resetsAt` 不可解析时**不**使窗口失效，只省略该字段（`opencode-go` 的既有口径）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 两家各一张通道卡 | `client/panels`（零改动） | `/state.balances` | — |
| 1.2 | 既有顺序不变、新增追加 | `shared/types.ts` `PANEL_PROVIDERS` | 常量表 | — |
| 1.3 | 五家独立快照 | `registry.fetchAllBalances` | `Promise.allSettled` | — |
| 1.4 | 无凭据显示既有降级形态 | `registry` + `client/panels/view.ts` | `BalanceView.status` | 窗口判定与降级 |
| 2.1 | 5h 与周两窗百分比与重置时间 | `command-code` 适配器 | `BalanceView.percentByWindow` | — |
| 2.2 | 解 `data` 信封 | `command-code` 适配器 | 内部 `unwrap` | — |
| 2.3 | cap 非正/不可解析 → 省窗 | `command-code` 适配器 | 单窗解析 | 窗口判定与降级 |
| 2.4 | 部分窗可解析只显示部分 | `command-code` 适配器 | `percentByWindow` 部分键 | 窗口判定与降级 |
| 2.5 | 全窗无效 → 请求失败 | `command-code` 适配器 | `failureView('error','no-usage-windows')` | 窗口判定与降级 |
| 2.6 | 不显示月窗 | `command-code` 适配器 | 不写 `monthly` 键 | — |
| 2.7 | 401/403 → 凭据无效 | `getJson` + `toFailure` | `BalanceHttpError` | — |
| 2.8 | 5xx/超时/网络 → 请求失败可重试 | `getJson` + `toFailure` | `BalanceHttpError` | — |
| 3.1 | AMR prod 档案作凭据 | `amr-config` + `credentials` | `readAmrProfile` | Open Design 两跳取数 |
| 3.2 | 文件缺失/不可解析 → 未配凭据且零请求 | `credentials` 步骤 3 + `registry.resolveKey` | `CredentialResolution` | Open Design 两跳取数 |
| 3.3 | 多档无 prod → 未配凭据 | `amr-config` | `readAmrProfile` 返回 null | — |
| 3.4 | `AMR_HOME` 覆盖目录 | `amr-config.resolveAmrHome` | 环境注入 | — |
| 3.5 | 运行期更新下轮重读 | `credentials`（不缓存）+ `amr-config` | 每周期现读 | — |
| 3.6 | 只读两字段、不 spawn、不读 cookie | `amr-config` | 字段白名单 | — |
| 4.1 | 先识别工作区再取窗口 | `open-design` 适配器 | 两跳编排 | Open Design 两跳取数 |
| 4.2 | 按 `durationSeconds` 认窗 | `open-design` 适配器 | 窗口匹配表 | — |
| 4.3 | 重复 duration → 请求失败 | `open-design` 适配器 | `duplicate-window-duration` | 窗口判定与降级 |
| 4.4 | 单窗亦展示 | `open-design` 适配器 + `view.ts` | 部分键 | — |
| 4.5 | 上限非正/credits 非整数 → 省窗 | `open-design` 适配器 | 整数解析 | — |
| 4.6 | `workspaceId` 不等 → 请求失败 | `open-design` 适配器 | `workspace-mismatch` | — |
| 4.7 | 不显示月窗与钱包余额 | `open-design` 适配器 | 不读 `balanceUsd` | — |
| 4.8 | 无币种形态 | `okView(providerId, null, …)` | `currency: null` | — |
| 5.1 | 单家失败只影响该卡 | `registry` / `scheduler` | `allSettled` | — |
| 5.2 | 不显示推测百分比 | 两个适配器 | 省窗而非补数 | 窗口判定与降级 |
| 5.3 | 凭据不明文出日志/错误/面板 | `amr-config` / `getJson` / `client` | 掩码与 reason 白名单 | — |
| 5.4 | 密钥只用于当轮鉴权 | `credentials` / 适配器 | 无持久化 | — |
| 6.1 | 设置卡项目集合一致 | `client/settings/provider-panel.tsx` | `PROVIDER_KINDS` | — |
| 6.2 | 按类别判定设置项 | `shared/types.ts` + 设置卡 | `PROVIDER_KINDS` | — |
| 6.3 | 低额提示同一套样式 | `client/panels/view.ts`（零改动） | `lowThresholdPercent` | — |
| 7.1 | 已知限制登记 | `docs/limits/cost-panel.md` | 文档 | — |
| 7.2 | 零新增依赖 | `package.json`（不改） | — | — |
| 7.3 | 测试镜像 | `tests/**` 四个新增/五个修改 | — | — |
| 7.4 | 版本 lockstep 与 README 表述 | 版本五处 + `README.md` | — | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| AMR 配置读取 | behaviors（出向 IO） | 解析本机 AMR 配置 | 3.1–3.6, 5.3, 5.4 | `node:fs`（P0） | Service |
| Command Code 适配器 | behaviors（balance） | 单跳取 5h/周窗 | 2.1–2.8, 5.2 | `getJson`（P0） | Service |
| Open Design 适配器 | behaviors（balance） | 两跳取窗口并校验串号 | 4.1–4.8, 5.2 | `getJson`（P0）、AMR 读取（P0） | Service |
| 通道类别常量 | shared | 类别判定的单一真源 | 1.2, 6.2 | 无 | State |
| 凭据链第三级 | behaviors（credentials） | 从 AMR 取控制密钥 | 3.1–3.3, 3.5 | AMR 读取（P0） | Service |
| 设置卡类别判定 | client | 两家设置项与 Open Code Go 一致 | 6.1, 6.2 | 通道类别常量（P0） | — |

### behaviors

#### AMR 配置读取

| 字段 | 细节 |
| --- | --- |
| Intent | 把本机 AMR 登录配置解析成「端点 + 控制密钥」 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 5.3, 5.4 |

**Responsibilities & Constraints**

- 只读 `{AMR_HOME 或 ~/.amr}/config.json`；只取 `profiles.prod.apiUrl` 与 `profiles.prod.controlKey`，其余字段忽略。
- 永不抛错：读失败、非 JSON、字段缺失/非字符串/空白、多档但无 `prod` → `null`。
- 不缓存（调用方每周期现调）；不回传前端、不打印、不落盘。

**Dependencies**

- 入向：`credentials.ts` — 判有无凭据与取密钥（P0）。
- 入向：`open-design` 适配器 — 取 `apiUrl`（P0）。
- 外部：`node:fs` / `node:path` / `node:os` — 读文件与展开家目录（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```ts
export interface AmrEnv { AMR_HOME?: string }

export interface AmrProfile {
  /** 计费接口根地址（已去尾斜杠）。 */
  apiUrl: string
  /** 控制密钥（已 trim；永不出现在日志与错误消息中）。 */
  controlKey: string
}

/** 解析 AMR 登录配置；不可用时返回 null（永不抛错）。 */
export function readAmrProfile(env: AmrEnv | undefined): AmrProfile | null

/** 配置目录（`AMR_HOME` 优先，默认 `~/.amr`）。 */
export function resolveAmrHome(env: AmrEnv | undefined): string
```

- 前置条件：无（可在任何时刻调用）。
- 后置条件：返回值的 `apiUrl` 非空且无尾斜杠，`controlKey` 非空；否则 `null`。
- 不变量：本模块不得写文件、不得缓存、不得把 `controlKey` 放进任何错误对象。

**Implementation Notes**

- 集成：`index.ts` 以 `readAmrProfile(process.env)` 注入到凭据链；适配器直接 import 同函数。
- 校验：`tests/behaviors/amr-config.spec.ts` 覆盖「文件缺失 / 非 JSON / 无 `prod` / 多档无 `prod` / 字段空白 / `AMR_HOME` 覆盖 / 尾斜杠归一」。
- 风险：不同 `vela` 版本字段可能增删；本模块只读两字段，新增字段不影响。

#### Command Code 适配器

| 字段 | 细节 |
| --- | --- |
| Intent | `GET {base}/credits` 取 5h 与周窗的已用百分比 |
| Requirements | 2.1–2.8, 5.2 |

**Responsibilities & Constraints**

- 请求：`getJson(`${ctx.baseUrl}/credits`, {apiKey, timeoutMs, fetchImpl})`。
- 形状：先取内层 `data`（若为对象）再取 `windowLimits.fiveHour` / `windowLimits.weekly`；`usedPercent = used / cap * 100`，`cap<=0` 或任一值不可解析 → 该窗省略；`resetAt` 不可解析只省 `resetsAt`。
- 月窗不写；`currency: null`；全部窗口无效 → `failureView(id,'error','no-usage-windows')`。

**Dependencies**

- 外部：Command Code 私有计费路由（P0，未真机验证）。

**Contracts**：Service [x] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `{base}/credits` | `Authorization: Bearer <user_…>`、`Accept: application/json` | `{credits?, windowLimits?:{fiveHour?,weekly?}}` 或 `{data: …}` | 401/403 → `unauthorized`；5xx/超时/非 JSON → `error` |

##### Service Interface

```ts
/** 拉取 Command Code 两窗用量；永不抛错。 */
export function fetchCommandCodeBalance(ctx: AdapterContext): Promise<BalanceView>
```

**Implementation Notes**

- 集成：`registry.ADAPTERS['command-code']`。
- 校验：信封与裸响应两种形状、`cap=0`、`cap<0`、`used` 缺失、`resetAt` 非法、两窗全空、401、500。
- 风险：契约未真机验证——解析一律「不认识就省略该窗」，最坏降级为 `no-usage-windows`。

#### Open Design 适配器

| 字段 | 细节 |
| --- | --- |
| Intent | 两跳取 `codingPlan.windows[]`，按窗口时长映射到 5h/周 |
| Requirements | 4.1–4.8, 5.2 |

**Responsibilities & Constraints**

- 端点解析：`ctx.spec.baseUrl`（显式配置）优先，否则 `readAmrProfile(env)?.apiUrl`，再否则 `ctx.baseUrl`。
- 第一跳 `GET {apiUrl}/api/v1/workspaces/current` → `workspaceId`（非空字符串）；缺失即 `error` + `workspace-id-missing`。
- 第二跳 `GET {apiUrl}/api/v1/workspaces/{workspaceId}/billing/funding-check` → `codingPlan.windows[]`；响应 `workspaceId` 与第一跳不等 → `error` + `workspace-mismatch`。
- 窗口识别：`durationSeconds === 18000` → `rolling`；`=== 604800` → `weekly`；同 duration 出现两次 → `error` + `duplicate-window-duration`；未知 duration 忽略。
- 数值：`parseCredits(value)` 只接受十进制整数字符串/整数（`/^\d+$/` 且 `Number.isSafeInteger`）；`limitCredits<=0` 或 `usedCredits` 不可解析 → 该窗省略；`percent = used / limit * 100`，钳到 `[0,100]`。
- `resetsAt` 由 `resetsAt`（ISO）解析；非法只省略该字段。
- 不读 `balanceUsd`、`currency` 恒 `null`、月窗恒不写。

**Dependencies**

- 外部：Open Design AMR 计费接口（P0，2026-11-12 真机验证，`funding-check` 为 advisory 语义）。

**Contracts**：Service [x] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `{apiUrl}/api/v1/workspaces/current` | `Authorization: Bearer <controlKey>` | `{workspaceId, planId, …}` | 401/403 → `unauthorized`；其余非 2xx → `error` |
| GET | `{apiUrl}/api/v1/workspaces/{id}/billing/funding-check` | 同上 | `{workspaceId, codingPlan:{windows:[…]}, …}` | 同上 |

##### Service Interface

```ts
/** 拉取 Open Design 套餐窗口；永不抛错。 */
export function fetchOpenDesignBalance(ctx: AdapterContext): Promise<BalanceView>
```

**Implementation Notes**

- 集成：`registry.ADAPTERS['open-design']`。
- 校验：正常两窗、只有周窗、重复 duration、串号、`limitCredits:'0'`、`usedCredits` 非数字、`windows` 缺失、401、超时。
- 风险：`fundingSnapshot.validUntil` 仅 1 分钟，属预览语义；展示周期 5 分钟可接受。

#### 凭据解析链第三级

| 字段 | 细节 |
| --- | --- |
| Intent | 为 `open-design` 增加「本地 AMR 配置」凭据来源 |
| Requirements | 3.1, 3.2, 3.3, 3.5, 5.4 |

**Responsibilities & Constraints**

- 顺序：显式 `apiKey` → DSH 路由发现 → （仅 `open-design`）AMR `controlKey`；每周期现取、不缓存。
- 新增可注入依赖 `amrProfile?: () => AmrProfile | null`，缺省 `readAmrProfile(process.env)`；注入点让测试无需真实家目录。
- `CredentialResolution.source` 联合追加 `'amr-profile'`。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```ts
export type CredentialSource = 'explicit-key' | 'discovered' | 'amr-profile' | 'none'

export interface CredentialResolverDeps {
  // …既有字段不变
  /** 本地 AMR 配置读取（仅 open-design 消费）；缺省 = readAmrProfile(process.env)。 */
  amrProfile?: () => AmrProfile | null
}
```

- 后置条件：任何异常一律归一为 `{ref:null, value:null, source:'none', configured:false}`。

**Implementation Notes**

- 集成：`index.ts` 装配一行；其余 provider 走不到第三级（门控在 `resolve` 内）。
- 校验：命中 / 文件缺失回落 / 其它 provider 不调用（用计数桩断言零调用）。

#### 通道类别常量

| 字段 | 细节 |
| --- | --- |
| Intent | 一家一类的单一真源，供 host 与 client 共用 |
| Requirements | 1.2, 6.2 |

```ts
export type ProviderKind = 'money' | 'percent' | 'unsupported'

export const PROVIDER_KINDS: Readonly<Record<PanelProviderId, ProviderKind>> = {
  deepseek: 'money',
  'opencode-go': 'percent',
  openrouter: 'money',
  'command-code': 'percent',
  'open-design': 'percent',
}
```

- `registry.ChannelSpec.kind` 的类型改为 `ProviderKind`，`CHANNELS` 每项写 `kind: PROVIDER_KINDS[providerId]`，并由测试钉一致性。
- 设置卡以 `PROVIDER_KINDS[id] === 'percent'` 决定低额阈值与进度维度是否出现；**不得**恢复按 provider 名的特判。

#### 设置卡类别判定

| 字段 | 细节 |
| --- | --- |
| Intent | 让两家拿到与 Open Code Go 相同的设置项 |
| Requirements | 6.1, 6.2 |

**Implementation Notes**

- 改动点仅两处：变量名与判据（`id === 'opencode-go'` → `PROVIDER_KINDS[id] === 'percent'`），渲染结构不变。
- 校验：`tests/client/components/settings/settings.spec.tsx` 增断言——`command-code` 与 `open-design` 出现低额阈值与进度维度两项；`deepseek` / `openrouter` 不出现。

## Data Models

### Domain Model

本 feature 不引入新的持久化领域模型；唯一的新领域概念是「本机凭据档案」：

- **AmrProfile**（值对象）：`apiUrl` + `controlKey`。不可变、不落盘、生命周期为一次解析调用。
- **不变量**：`apiUrl` 去尾斜杠后非空；`controlKey` trim 后非空；不含任何其它字段（避免把整份登录态带进内存与日志）。

### Logical Data Model

复用既有 `BalanceView`（不改字段）：

| 字段 | Command Code | Open Design |
| --- | --- | --- |
| `status` | `ok` / `no-credentials` / `unauthorized` / `error` | 同左 |
| `currency` | `null` | `null` |
| `percentByWindow.rolling` | `fiveHour.used / cap * 100` | `durationSeconds=18000` 那窗 |
| `percentByWindow.weekly` | `weekly.used / cap * 100` | `durationSeconds=604800` 那窗 |
| `percentByWindow.monthly` | **不写** | **不写** |
| `percentUsed` / `resetsAt` | 由主维度（`ctx.dimension`，缺省 `rolling`）回填 | 同左 |
| `total` / `used` / `remaining` | 不写 | 不写（不读 `balanceUsd`） |
| `fetchedAt` | `ctx.now()`；失败恒 `0` | 同左 |

### Data Contracts & Integration

**窗口身份映射**

| 上游字段 | 取值 | 面板维度 | 备注 |
| --- | --- | --- | --- |
| `windowLimits.fiveHour` | 对象 | `rolling` | 键名即身份，缺键即无该窗 |
| `windowLimits.weekly` | 对象 | `weekly` | 同上 |
| `codingPlan.windows[].durationSeconds` | `18000` | `rolling` | 不看数组顺序 |
| `codingPlan.windows[].durationSeconds` | `604800` | `weekly` | Plus/Pro/Max 只有这一窗 |
| 其它 `durationSeconds` | — | — | 忽略（不报错） |

**数值解析**

| 来源 | 形态 | 规则 |
| --- | --- | --- |
| `cap` / `used`（Command Code） | number | `parseAmount`；非有限数 → 该窗无效 |
| `limitCredits` / `usedCredits`（Open Design） | 十进制字符串 | 仅 `/^\d+$/` 且 `Number.isSafeInteger`；否则该窗无效 |
| `resetAt`（Command Code） | ISO 字符串 | `Date.parse` 失败 → 仅省略该字段 |
| `resetsAt`（Open Design） | ISO 字符串 | 同上 |
| 百分比 | 计算值 | 钳到 `[0,100]`（Open Design）；Command Code 截断到 `[0,100]` 以容忍 `used>cap` |

## Error Handling

### Error Strategy

沿用既有「失败视图」策略：适配器永不抛错，错误统一经 `toFailure()` 归一为 `BalanceView`；单家失败不阻塞其余家（`Promise.allSettled`）；下一周期自然重试，不做指数退避。

### Error Categories and Responses

| 情形 | `status` | `reason` | 用户可见 |
| --- | --- | --- | --- |
| 无凭据（含 AMR 文件缺失/无 `prod`） | `no-credentials` | `no-credentials` | 「未配置凭据」，零网络请求 |
| 401 / 403 | `unauthorized` | `unauthorized` | 「凭据无效」 |
| 5xx / 其它非 2xx | `error` | `http-<status>` | 「请求失败」 |
| 超时 | `error` | `timeout` | 同上 |
| 网络失败 | `error` | `network-error` | 同上 |
| 响应非 JSON | `error` | `invalid-json` | 同上 |
| 全部窗口无效（Command Code / Open Design） | `error` | `no-usage-windows` | 同上 |
| 同 duration 重复（Open Design） | `error` | `duplicate-window-duration` | 同上 |
| 两跳 `workspaceId` 不等 | `error` | `workspace-mismatch` | 同上 |
| 第一跳缺 `workspaceId` | `error` | `workspace-id-missing` | 同上 |

`reason` 是稳定 code，`client/panels/view.ts` 只按 `status` 选文案、不解析 `reason`（`REASON_PENDING` 除外），故新增 reason 不需要改客户端；它们仍要避免携带任何凭据片段。

### Monitoring

无新增日志出口：本包不打印凭据，也不新增遥测。诊断手段是 `/state` 里对应通道的 `status` + `reason` + `fetchedAt`。

## Testing Strategy

### 单元测试

1. `tests/behaviors/balance/command-code.spec.ts` — 裸响应与 `{data:…}` 信封两种形状都解出两窗；`cap=0`/`cap<0`/`used` 缺失时该窗被省略、另一窗仍在；两窗全空 → `error` + `no-usage-windows`；`resetAt` 非法只省字段；401 → `unauthorized`；500 → `error`（reason `http-500`）；成功视图 `currency` 为 `null` 且不含 `monthly`。
2. `tests/behaviors/balance/open-design.spec.ts` — 两窗正常映射到 `rolling`/`weekly`（把 `windows` 数组**倒序**以证明不看顺序）；只有周窗时只出 `weekly`；重复 `604800` → `duplicate-window-duration`；串号 → `workspace-mismatch`；`limitCredits:'0'` 与 `usedCredits:'abc'` 各自省窗；`windows` 缺失 → `no-usage-windows`；第一跳缺 `workspaceId` → `workspace-id-missing`；成功视图无 `monthly`、无 `total`/`remaining`。
3. `tests/behaviors/amr-config.spec.ts` — 文件不存在 / 非 JSON / 缺 `profiles` / 有 `dev` 无 `prod` / 多档含 `prod` / `AMR_HOME` 生效 / `apiUrl` 尾斜杠归一 / `controlKey` 空白 → 逐条断言返回 `null` 或解析结果。
4. `tests/behaviors/config.spec.ts` — 五键 providers 的键集、默认值与 volatile 标记（由三键扩到五键）。
5. `tests/behaviors/pricing-table.spec.ts` — `PricedProviderId` 收窄后仍只有三家预设条目，且每家 `pricingUrl` 非空。

### 集成测试

1. `tests/behaviors/balance/balance.spec.ts` — `listChannels()` 顺序 = `PANEL_PROVIDERS`（五家）；`CHANNELS[i].kind === PROVIDER_KINDS[id]`；新增两家的 `defaultBaseUrl` 与 `kind` 固定值。
2. `tests/behaviors/credential-chain.spec.ts` — AMR 命中时 `source === 'amr-profile'`；文件缺失 → `source === 'none'` 且 `configured === false`；`deepseek` 等三家调用解析时 `amrProfile` 桩零调用。
3. `tests/behaviors/scheduler.spec.ts` — 五家通道全量刷新时 `Promise.allSettled` 保持顺序，一家失败不影响其余家的 `status`。

### UI 测试

1. `tests/client/components/settings/settings.spec.tsx` — `command-code` 与 `open-design` 出现「低额阈值」与「进度维度」行；`deepseek` / `openrouter` 不出现。
2. `tests/client/components/panels/panels.spec.tsx` — 五家 `BalanceView` 渲染出五张卡、顺序 = `PANEL_PROVIDERS`；`no-credentials` 卡只显示原因文案、无进度条与维度行；单窗（只有 `weekly`）渲染出一行维度。

### 回归与门禁

- 包级：`pnpm -C packages/dsh-cost-panel typecheck` 与 `pnpm -C packages/dsh-cost-panel test`（`AGENTS.md`：过滤不生效，恒跑全包；单 CPU 并发）。
- 仓库级：`pnpm check:repo`（`faces` / `imports` 段校验 `src/behaviors/**` 的 `node:*` 不被 client 引用）。
- 验收命令形态：输出 ≤40 行 + 退出码，全文落盘。

## Security Considerations

- **凭据面最小化**：`controlKey` 仅存在于 `AmrProfile` 与 `AdapterContext.apiKey` 两个瞬时值中；不进 `BalanceView`、不进 `reason`、不进日志、不进 `/state`。
- **错误消息纪律**：`BalanceHttpError` 的 message 只含 HTTP 状态与原因码（既有实现），新适配器复用同一路径，不自造含 URL/密钥的消息。
- **设置快照**：`config.providers[*].apiKey` 保持 `role('secret')`（`R-1-HS-CFG-6`）；新增两家自动继承同一 schema 行，无需额外声明。
- **文件读取范围**：只读一个已知路径的文件；不遍历目录、不跟随符号链接以外的副作用、不写入。

## Open Questions / Risks

- **Command Code 未真机验证**：首次真实使用可能暴露字段差异；缓解 = 逐窗宽容解析 + 全空降级 + 已知限制登记。
- **`funding-check` 的 advisory 语义**：`validUntil` 仅 1 分钟；面板 5 分钟刷新周期下只是「预览」。
- **两处读 AMR 的瞬时不一致**：只影响端点回落，不产生错误数值。
- **`/state` 成员从三家变五家**：既有测试中若有成员数量断言需同步（属预期变更，须在任务里显式点名）。
