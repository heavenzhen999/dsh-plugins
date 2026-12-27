# 设计文档

## Overview

**Purpose**：把 `dsh-cost-panel` 的只读单 provider 额度工具换成「额度路由」——一份由用户排定顺序的列表，按实例额度状态与当前闲忙时段逐条判定，输出「此刻该用哪一档」。
**Users**：在同一面板上并存多家多实例订阅的用户（排列表、看可用态），以及需要选模型的调用方（取结论）。
**Impact**：`opencode_go_quota` 与其 opencode-go 专属阈值组下线；判定从「单家三窗口阈值」变为「多实例 + 多条目 + 两档限制模式 + 峰谷时段」；新增一个只读结论入口。

### Goals

- G1 优先级列表：条目 = Config Provider 实例 + 模型 + 思考等级（可选默认档）+ 时段声明，顺序即优先级。
- G2 两档限制模式：每实例可选「阈值限制」或「不可用限制」，命中即跳过并落到下一条。
- G3 结论入口：用一个只读工具替代 `opencode_go_quota`，只投影结论与原因，不碰凭据。
- G4 原型定稿：优先级列表与实例限制模式两块界面在 Design 阶段落进设计台，实现期只按原型落码。

### Non-Goals

- 不按路由结论自动切换模型或改写会话设置；本 spec 只输出判定。
- 不重新定义 Config Provider 实例、凭据与阈值的存储与语义。
- 不新增取数通道，不改 adapter 与错误分级。
- 不做历史曲线、低额告警与用量分析。

## Boundary Commitments

### This Spec Owns

- 路由条目的数据模型 `RouteEntry`（实例引用、模型、思考等级、时段声明）与它的顺序语义。
- 两档限制模式 `LimitMode` 的定义、默认值与判据；**存储位置在本 spec 的路由配置内，不改 `ConfigProviderInstance`**（理由见下）。
- 路由判定纯函数 `evaluateRoute` 及其跳过原因枚举 `RouteSkipReason`。
- 进程内路由结论的内存态（host 侧单例）与只读结论工具 `cost_route_pick`。
- `opencode_go_quota` 的下线：工具注册、schema、白名单测试、open-code-go 专属阈值组与其钉死断言。
- 本 spec 的界面原型（`route.html`、`add-route.html`，以及 `settings.html` 里的限制模式段控件）与对应 i18n 键。

**为什么 `LimitMode` 不挂到 `ConfigProviderInstance` 上**：该实体由已批准的 `20261114-cost-panel-config-providers` 拥有且已进入 `tasks-generated`；往它的契约里追加字段会让那份 spec 的实现与测试基线同步漂移。本 spec 以实例 `id` 为键存限制模式，用户可见行为（「每个实例各自选停用口径」）不变，归属仍然单一。

### Out of Boundary

- Config Provider 实例的新增、编辑、删除、损坏态（归 `20261114-cost-panel-config-providers`）。
- 额度取数、渠道状态码口径、降级与重试（沿用既有 `behaviors/` 与 adapter）。
- 模型自动切换、会话设置改写、跨会话的路由策略记忆。
- 历史曲线、告警、用量报表。

### Allowed Dependencies

- 上游先决：`20261114-cost-panel-config-providers` 已实现——本 spec 消费其 `ConfigProviderInstance`（`id` / `label` / `sourceProviderId` / `kind` / `broken` 派生态）与实例列表端点。**该先决未满足时本 spec 无法开工**。
- `behaviors/pricing.ts` 的 `tierAt(atMs, idleBusy, presetOffPeak) → PriceTierName`：闲忙判定唯一来源，本 spec 不自建峰谷表。
- `behaviors/quota.ts` 的 `QuotaEvaluation` / `QuotaThresholds` / `QuotaReason`：窗口判定的既有真源，本 spec 只读。
- `behaviors/balance-cache.ts` 的 `BalanceView` 与 `status: ChannelCode | 'disabled'`（`ok` / `no-credentials` / `unsupported` / `unauthorized` / `error` / `disabled`）。
- `behaviors/harness-providers.ts` 的 settings 读取面，本 spec 扩展它返回 `(provider, model)` 对。
- 依赖方向：`shared/` ← `behaviors/` ← `routes/` ← `client/`；浏览器侧不得 import Node 侧（`R-1-CM-TYPE-6`）。

### Revalidation Triggers

- `ConfigProviderInstance` 的字段或 id 生成规则变化。
- `QuotaReason` / `ChannelCode`（`BalanceView.status` 另含 `disabled` 一枚）枚举增删（跳过原因的映射表要跟着改）。
- `tierAt` 的签名或峰谷语义变化。
- 路由配置的持久化位置或 schema 默认值变化。
- i18n 键重命名（原型文案与字典逐字对齐，改名即原型失效）。

## Architecture

### Existing Architecture Analysis

- 判定是纯函数：`evaluateOpencodeGoQuota(view, thresholds?, now?)` 把 `now` 显式 `void` 掉，并在注释里声明判定不读时钟。**本 spec 的判定必须读时钟**（峰谷），因此不复用该入参形态，另立 `evaluateRoute(input)` 把时刻从 `tier` 入参带进来，让 `tierAt` 成为唯一的时钟消费者。
- 刷新链是**拉取式、无事件总线**：`balance-scheduler` 用 `setInterval`（默认 300 000 ms）驱动取数，消费方靠 `getBalances()` 取当前视图。本 spec 沿用拉取式，不引入订阅总线；唯一的越界触点是 `tick()` 在 `finally` 里调一次可选回调 `onRound?`（缺省 no-op、抛错吞掉），组合根注入 `routeStore.recompute()`——它不新增定时器、不新增订阅面，重算失败只影响结论新鲜度。
- provider 发现只到 provider 粒度：`HarnessActiveProviders { activeRoutes, activePanels }`，`activeRoutes` 是 `deepseek-official` / `opencode-go` 这样的 route 名，**不含 model**。而 settings 里 `agent-default-model` 与 `subagent-model-selection.allowedModels[]` 都是 `{ provider, model }` 形态——model 候选可得，只差把读取面扩出来。
- 思考等级在 settings.yaml 里没有载体：它属于 DSH 侧的模型能力声明，本仓不另立枚举。条目把它存为可选字符串，缺省即「默认档」。
- 峰谷判定已存在：`tierAt` 处理时区回退、跨零点窗口与 `mode: 'off' | 'auto' | 'custom'` 三种形态，本 spec 直接调用。

### Architecture Pattern & Boundary Map

```mermaid
flowchart LR
  subgraph host["host 侧"]
    HP["harness-providers<br/>settings 读取（扩展 model）"] --> RC["route-config<br/>条目 + 限制模式"]
    BC["balance-cache<br/>BalanceView"] --> RV["evaluateRoute<br/>判定纯函数"]
    RC --> RV
    Q["quota.ts<br/>窗口判定"] --> RV
    P["pricing.ts tierAt<br/>峰谷判档"] --> RV
    RV --> RS["route-store<br/>结论内存态"]
    RS --> T["cost_route_pick<br/>只读工具"]
    API["routes/route.ts<br/>REST 端点"] --> RC
    API --> RS
  end
  subgraph client["浏览器侧"]
    UI["route-panel.tsx<br/>优先级列表"] --> API
    SHELL["cost-panel-settings-card.tsx<br/>卡壳：写限制模式 + 触发重读"] --> API
    UI2["config-provider-card.tsx<br/>限制模式控件（纯 props）"] --> SHELL
  end
```

**Architecture Integration**

- 选定模式：纯函数判定 + 派生内存态 + 只读投影，与既有 `quota.ts` / `balance-cache` 同风格。
- 领域边界：判定归 `behaviors/route.ts`，配置归 `behaviors/route-config.ts`，投影归 `behaviors/route-store.ts`；浏览器侧只经 REST 读写，不 import Node 侧。
- 保留的既有模式：错误信封 `toFailure()`、`Parent` / `Ctx` 注入、`satisfies` 锁 i18n 字典、工具注册四步。
- 新组件理由：`route.ts` 与 `quota.ts` 分开是因为时钟语义相反；`route-store.ts` 独立是因为工具与 REST 两个消费方共用同一份结论。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| ---- | ----------- | ---------------- | ---- |
| 浏览器 UI | React + 既有 `.module.css` | 优先级列表、限制模式控件 | 复用 `cost-panel-settings-card.tsx` 的挂载方式 |
| 宿主运行时 | DSH 插件生命周期（cordis） | 结论内存态、读取 balance 视图 | 拉取式，不引入总线 |
| 数据 / 存储 | `settings.yaml`（既有 schema 面） | 路由条目与限制模式 | 不开新文件，schema 落 `behaviors/config.ts`，值面在 `shared/config.ts`（`R-1-HS-CFG-1`） |
| 工具面 | DSH tool 注册 | `cost_route_pick` | 沿用 `opencode-go-quota.ts` 的注册四步 |
| 验证 | vitest（单进程） | 判定表驱动、端点、UI 快照 | `--maxWorkers=1` |

## File Structure Plan

### Directory Structure

```
packages/dsh-cost-panel/src/
├── shared/
│   ├── route.ts                  # 新增：RouteEntry / LimitMode / RouteVerdict 类型
│   ├── types.ts                  # 修改：加 ModelCandidate（不动 ConfigProviderRow）
│   └── config.ts                 # 修改：路由配置值面与默认值（schema 在 behaviors/config.ts）
├── behaviors/
│   ├── config.ts                 # 修改：加路由配置 schema（R-1-HS-CFG-1）
│   ├── route.ts                  # 新增：evaluateRoute 判定纯函数
│   ├── route-config.ts           # 新增：条目与限制模式的读写与归一
│   ├── route-store.ts            # 新增：结论内存态单例
│   ├── balance-scheduler.ts      # 修改：tick 收尾调可选回调 onRound（唯一外溢触点）
│   ├── quota.ts                  # 修改：导出通用三窗口判定，供 route 复用
│   ├── harness-providers.ts      # 修改：发现结果补 (provider, model) 对
│   └── pricing.ts                # 不改（tierAt 直接复用）
├── routes/
│   ├── index.ts                  # 修改：清单追加额度路由三条
│   ├── route.ts                  # 新增：列表读写与结论读取端点
│   └── shared/
│       ├── route-face.ts         # 修改：依赖面 / 守卫 / 写响应助手扩到额度路由
│       └── config-write.ts       # 新增：实例数组写面（恒写全量、失败原样回滚）
├── tools/
│   ├── cost-route-pick.ts        # 新增：只读结论工具
│   ├── opencode-go-quota.ts      # 删除
│   └── index.ts                  # 修改：换注册
├── client/
│   ├── settings/
│   │   ├── route-panel.tsx       # 新增：优先级列表 UI
│   │   ├── route-panel.module.css # 新增：列表与新增弹窗样式
│   │   ├── config-provider-card.tsx  # 修改：实例卡加限制模式段控件（阈值区按通道窗口现状保留）
│   │   └── cost-panel-settings-card.tsx  # 修改：挂载 route-panel
│   ├── behaviors/
│   │   └── route-api.ts          # 新增：客户端读写封装
│   └── i18n/index.ts             # 修改：新增文案键
└── index.ts                      # 修改：注册同步
```

### New Files

| 文件 | 职责 |
| ---- | ---- |
| `src/shared/route.ts` | `RouteEntry`、`RouteWindow`、`LimitMode`、`RouteSkipReason`、`RouteVerdict` 与 `DEFAULT_LIMIT_MODE`；纯类型与常量，无运行时依赖 |
| `src/behaviors/route.ts` | `evaluateRoute(input): RouteVerdict`；只做判定，不读文件、不发请求、不读时钟 |
| `src/behaviors/route-config.ts` | 条目增删改序与限制模式的读写、归一与校验（未知实例 id 的条目在读取时剔除） |
| `src/behaviors/route-store.ts` | 单例持有最近一次 `RouteVerdict`，供工具与 REST 读取；无状态迁移 |
| `src/routes/route.ts` | `GET /cost-panel/route`（配置 + 结论）、`POST /cost-panel/route/entries`（增删改序）、`POST /cost-panel/route/limit-mode` |
| `src/routes/shared/config-write.ts` | 实例数组写面：走宿主 `configEditor.edit` 落盘（恒写全量数组、删空写 `[]`、失败原样回滚） |
| `src/tools/cost-route-pick.ts` | `cost_route_pick` 工具定义与注册；出参即 `RouteVerdict` 的投影 |
| `src/client/components/settings/route-panel.tsx` | 优先级列表卡片：条目行、可用态、跳过原因、增删改序、新增行 |
| `src/client/components/settings/route-panel.module.css` | 优先级列表与新增弹窗样式（`data-*` 钩子由组件持有） |
| `src/client/behaviors/route-api.ts` | 浏览器侧 `fetch` 封装与错误信封解包 |
| `tests/behaviors/route.spec.ts` | 判定表驱动测试（两档 × 四类原因 × 时段） |
| `tests/behaviors/route-config.spec.ts` | 归一、悬空条目剔除、顺序调整 |
| `tests/behaviors/route-store.spec.ts` | 单例读写与覆盖语义 |
| `tests/client/components/settings/route-panel.spec.tsx` | 列表渲染、跳过原因、空态、增删改序交互 |
| `tests/tools/cost-route-pick.spec.ts` | schema 白名单与出参形状 |
| `tests/routes/route.spec.ts` | 端点读写、状态码（400 / 409 / 500）与同请求重算 |
| `tests/routes/route-integration.spec.ts` | 端点 → 配置 → 判定 → 结论内存态的端到端联动 |
| `tests/shared/route.spec.ts` | `shared/route.ts` 的类型谓词与默认值 |
| `tests/client/behaviors/route-api.spec.ts` | 浏览器侧封装：路径、请求体、错误信封解包 |
| `tests/client/i18n/route-locales.spec.ts` | 路由文案键与 design 文案清单对齐 |
| `tests/tools/residual-scan.ts` | 残留扫描引擎：旧工具名与单 provider 阈值组（脚本与用例同一份口径） |
| `tests/tools/residual-scan.spec.ts` | 残留扫描的用例侧入口 |

### Modified Files

| 文件 | 改什么、为什么 |
| ---- | -------------- |
| `src/behaviors/quota.ts` | 把 opencode-go 的具名判定抽成通用三窗口判定（入参不变），供 `route.ts` 复用；`evaluateOpencodeGoQuota` 随工具一并下线 |
| `src/behaviors/harness-providers.ts` | 发现结果补 `models: { provider, model }[]`，来源 `agent-default-model` 与 `subagent-model-selection.allowedModels[]`；`activeRoutes` / `activePanels` 形状不变；`models` 落子类型 `HarnessDiscovery`，基类型 `HarnessActiveProviders` 不动（其构造点散在 `balance-scheduler.ts` 等边界外文件） |
| `src/shared/types.ts` | 加 `ModelCandidate`；`ProviderQuotaConfig` / `ConfigProviderRow` 不动 |
| `src/shared/config.ts` | 加路由配置值面（`RouteConfig` 接口与默认值，默认空列表 + 空映射）；schema 落 `src/behaviors/config.ts`（`R-1-HS-CFG-1`） |
| `src/behaviors/config.ts` | 加路由配置 schema（条目数组 + 限制模式映射），默认空列表 + 默认 `threshold`；schema 面只在此处，`src/shared/**` 不 import schemastery |
| `src/tools/index.ts` | 移除 `opencode-go-quota`，注册 `cost-route-pick` |
| `src/index.ts` | 注册面同步：路由装配段由端点任务承接、工具注册段由工具切换任务承接（第 360 行附近） |
| `src/behaviors/balance-scheduler.ts` | 加可选回调 `onRound?`：`tick()` 的 `finally` 内调一次，缺省 no-op、抛错吞掉；组合根注入 `routeStore.recompute()`——本 spec 在「无事件总线」口径下的唯一外溢触点 |
| `src/routes/index.ts` | 路由清单追加额度路由三条（读面 / 条目写面 / 限制模式写面），排在实例面之后 |
| `src/routes/shared/route-face.ts` | 依赖面与守卫扩到额度路由：`routeConfig` / `routeStore` 注入项、写响应助手与信封复用 |
| `src/client/components/settings/config-provider-card.tsx` | 实例卡加限制模式段控件（未设置按阈值档）；阈值三行已按该实例的 `PROVIDER_WINDOWS` 裁剪，本 spec 不改裁剪口径 |
| `src/client/components/settings/cost-panel-settings-card.tsx` | 在实例列表之后挂载 `route-panel` |
| `src/client/i18n/index.ts` | 新增路由与限制模式文案键（`KEY` / `CostPanelKey` / `zh` / `en` 四处） |
| `tests/client/components/settings/config-provider-card.spec.tsx` | 补限制模式段控件的渲染与切换用例；既有阈值三行断言按通道窗口保持不变 |
| `README.md`、`docs/limits/cost-panel.md` | 「两个只读工具」口径改为「`session_usage` + `cost_route_pick`」，旧工具名只作已下线说明 |
| 版本 lockstep 五处 | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`packages/dsh-cost-panel/README.md`、`docs/limits/cost-panel.md` |

### Removed Files

| 文件 | 理由 |
| ---- | ---- |
| `src/tools/opencode-go-quota.ts` | 被 `cost_route_pick` 替代；阈值能力转到每实例配置上 |
| `tests/tools/opencode-go-quota.spec.ts` | 随工具下线；其 schema 白名单断言迁到 `cost-route-pick.spec.ts` |

## System Flows

### 路由判定

```mermaid
flowchart TD
  A[取条目列表 + 实例列表 + 限制模式] --> B{实例存在且未损坏?}
  B -- 否 --> B1[跳过：instance-broken] --> Z[取下一条]
  B -- 是 --> C{条目时段声明匹配当前档位?}
  C -- 否 --> C1[跳过：out-of-window] --> Z
  C -- 是 --> D{有 BalanceView 且 status=ok?}
  D -- 无视图/非 ok 且非 unauthorized --> D1[跳过：status-missing] --> Z
  D -- status=unauthorized --> D2[跳过：unavailable] --> Z
  D -- 是 --> E{该实例限制模式}
  E -- threshold --> F{任一窗口剩余低于下限?}
  F -- 是 --> F1[跳过：threshold-reached] --> Z
  F -- 否 --> G[自身可用]
  E -- unavailable --> H{全部窗口剩余为 0?}
  H -- 是 --> H1[跳过：unavailable] --> Z
  H -- 否 --> G
  G --> G2{已有推荐?}
  G2 -- 否 --> G3[成为推荐] --> Z2
  G2 -- 是 --> G4[跳过：lower-priority] --> Z
  Z --> Z2{还有条目?}
  Z2 -- 是 --> A
  Z2 -- 否 --> I[推荐为空，输出 skipped 全表]
```

**流程层决策**：判定按列表顺序逐条完整评估、不短路——每条都走完判定表，第一个自身可用的条目成为推荐，其后自身可用但未当选的条目标 `lower-priority`（可用但优先级低），其余按判定表落五类跳过原因。故 `skipped` 覆盖全部未入选条目，UI 对每一行都有可展示的状态。两档限制模式的差异只发生在「有 `ok` 视图」的分支上；无视图与 `unauthorized` 两档同判，避免「不可用限制」把数据缺失当成可用。

### 列表变更与结论传播

```mermaid
sequenceDiagram
  participant U as 用户
  participant UI as route-panel
  participant R as REST /cost-panel/route
  participant C as route-config
  participant S as route-store
  participant T as cost_route_pick
  U->>UI: 上移/删除/改时段
  UI->>R: POST /cost-panel/route/entries
  R->>C: 写入并归一
  C-->>R: 新条目列表
  R->>S: 重算结论并覆盖
  R-->>UI: 返回配置 + 结论
  T->>S: 读取最近结论
```

**流程层决策**：写操作在同一次请求内完成「落配置 → 重算 → 覆盖内存态 → 回传」，因此界面看到的新顺序与新结论必然同源；定时刷新只更新余额视图并触发重算，不改配置。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| ---- | ---- | ---- | ---- | ---- |
| 1.1 | 条目＝实例+模型+思考等级 | `RouteEntry` | `route-config` 读写 | 列表变更 |
| 1.2 | 新增条目三步选择 | `route-panel.tsx` | `POST /route/entries` | 列表变更 |
| 1.3 | 无可用模型则禁用确认 | `route-panel.tsx` | `GET /route`（带 `models`） | — |
| 1.4 | 行内显示序号/实例/模型/等级 | `route-panel.tsx` | 同上 | — |
| 1.5 | 实例删除即移除条目 | `route-config.ts` | 读取时剔除悬空 | 列表变更 |
| 2.1 | 条目可声明三种时段 | `RouteWindow` | `POST /route/entries` | 判定 |
| 2.2 | 「两者皆可」两段都参与 | `evaluateRoute` | — | 判定 |
| 2.3 | 仅闲时在忙时跳过 | `evaluateRoute` | — | 判定 |
| 2.4 | 仅忙时在闲时跳过 | `evaluateRoute` | — | 判定 |
| 2.5 | 列表标出当前时段与参与态 | `route-panel.tsx` + `tierAt` | `GET /route` 带 `tier` | — |
| 3.1 | 每实例两档限制模式 | `LimitMode` | `POST /route/limit-mode` | 判定 |
| 3.2 | 阈值档：任一窗口达标即跳过 | `evaluateRoute` + `quota.ts` | — | 判定 |
| 3.3 | 不可用档：未报不可用即参与 | `evaluateRoute` | — | 判定 |
| 3.4 | 不可用档：明确不可用即跳过 | `evaluateRoute` + `ChannelCode` | — | 判定 |
| 3.5 | 无视图两档同判 status-missing | `evaluateRoute` | — | 判定 |
| 3.6 | 改口径一次刷新内生效 | `route-config.ts` → `route-store.ts` | `POST /route/limit-mode` | 列表变更 |
| 4.1 | 上移下移改顺序并影响结论 | `route-config.ts` | `POST /route/entries` | 列表变更 |
| 4.2 | 删除条目不动其余顺序 | `route-config.ts` | 同上 | 列表变更 |
| 4.3 | 改模型/等级只动该条 | `route-config.ts` | 同上 | 列表变更 |
| 4.4 | 空列表显示空态 | `route-panel.tsx` + `RouteVerdict` | `GET /route` | — |
| 4.5 | 列表变化后结论立即反映 | `route-store.ts` | 同一请求内重算 | 列表变更 |
| 5.1 | 每行显示是否可用 | `route-panel.tsx` | `RouteVerdict` | — |
| 5.2 | 跳过原因分四类 | `RouteSkipReason` | `RouteVerdict` | 判定 |
| 5.3 | 沿用定时与手动刷新 | `route-store.ts` | 既有刷新链 | 列表变更 |
| 5.4 | 状态变化不重排顺序 | `route-panel.tsx` | 按 `entryId` 定位 | — |
| 5.5 | 首个可用标为推荐 | `evaluateRoute` | `RouteVerdict.recommended` | 判定 |
| 6.1 | 提供结论取用入口 | `cost-route-pick.ts` | DSH tool | — |
| 6.2 | 结论给实例/模型/等级 | `RouteVerdict` | 同上 | — |
| 6.3 | 无可用时列各条原因 | `RouteVerdict.skipped` | 同上 | 判定 |
| 6.4 | 结论不含凭据 | `route-store.ts` 投影 | 出参白名单 | — |
| 6.5 | 空列表与跳过情形区分 | `RouteVerdict`（`entriesEmpty`） | 同上 | — |
| 7.1 | 移除旧工具 | `tools/index.ts` | — | — |
| 7.2 | 不出现单 provider 专属阈值组 | `config-provider-card.tsx` | — | — |
| 7.3 | 阈值能力按实例可用 | `config-provider-card.tsx` | `POST /provider`（既有） | — |
| 7.4 | 文档改写为新入口 | `README.md`、`docs/limits/cost-panel.md` | — | — |
| 7.5 | 文中旧名标注已下线 | 同上 | — | — |
| 8.1 | 设置卡与列表同一结论 | `route-store.ts` 复用 `BalanceView` | — | — |
| 8.2 | 取数失败沿用降级口径 | `evaluateRoute` → `status-missing` | — | 判定 |
| 8.3 | 增删改后同步更新 | `routes/route.ts` 单请求内收口 | — | 列表变更 |
| 8.4 | 损坏实例给出独立原因 | `RouteSkipReason.instance-broken` | — | 判定 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| ---- | --------- | ---- | -------- | -------- | ---- |
| `evaluateRoute` | behaviors | 条目顺序 × 额度视图 × 时段 → 结论 | 1.1, 2.2–2.4, 3.1–3.5, 5.5, 8.2, 8.4 | `quota.ts`(P0)、`tierAt`(P0) | Service |
| `route-config` | behaviors | 条目与限制模式的读写、归一、悬空剔除 | 1.2, 1.5, 3.6, 4.1–4.3, 4.5 | settings schema(P0) | Service |
| `route-store` | behaviors | 最近结论的单例持有与投影 | 5.3, 6.4, 8.1, 8.3 | `evaluateRoute`(P0) | State |
| `cost_route_pick` | tools | 只读结论工具 | 6.1–6.3, 6.5 | `route-store`(P0) | API |
| `routes/route.ts` | routes | 配置与结论的 REST 面 | 1.2, 2.5, 3.6, 4.1–4.3 | `route-config`(P0) | API |
| `route-panel` | client | 优先级列表 UI | 1.2–1.4, 2.5, 4.4, 5.1, 5.2, 5.4 | `route-api`(P0) | State |
| `config-provider-card`（增量） | client | 限制模式段控件（纯 props，不直连端点） | 3.1, 7.2, 7.3 | 卡壳 `cost-panel-settings-card`(P1)：映射读写与重读触发都在卡壳 | State |

### behaviors

#### evaluateRoute

| 字段 | 细节 |
| ---- | ---- |
| Intent | 按列表顺序完整判定每个条目此刻可用性，第一条可用即推荐，其后可用者标 `lower-priority` |
| Requirements | 1.1, 2.2, 2.3, 2.4, 3.1–3.5, 5.5, 8.2, 8.4 |

**Responsibilities & Constraints**

- 纯函数：不读文件、不发请求、不读时钟（`tier` 由调用方 `resolveRouteTier` 用 `tierAt` 算好传入，含 `flat` 回落）。
- 不变量：`skipped` 覆盖全部条目，`recommended` 至多一个且必然不在 `skipped` 里。
- 不变量：判定顺序＝`entries` 数组顺序，不排序、不按 id 重排。

**Dependencies**：入向 `quota.ts` 的通用三窗口判定（P0）、`ProviderPriceTierName`（P0）；出向无。

##### Service Interface

```typescript
export interface RouteInstanceView {
  id: string
  label: string
  broken: boolean
}

export interface RouteEvaluationInput {
  entries: readonly RouteEntry[]
  instances: ReadonlyMap<string, RouteInstanceView>
  views: ReadonlyMap<string, BalanceView | undefined>
  limitModes: Readonly<Record<string, LimitMode>>
  thresholds: Readonly<Record<string, QuotaThresholds>>
  tier: ProviderPriceTierName
}

export function evaluateRoute(input: RouteEvaluationInput): RouteVerdict
```

- 前置条件：`entries` 已剔除悬空条目（由 `route-config` 保证）；`tier` 已由调用方算好。
- 后置条件：返回的 `skipped` 逐一对应输入条目。
- 不变量：同一输入必得同一输出。

##### State Management

- 状态模型：无状态。结论由 `route-store` 持有。
- 并发策略：纯函数，无并发问题。

**Implementation Notes**

- 两档限制模式的差异只落在「有 `ok` 视图」分支；缺失视图与 `unauthorized` 两档同判，避免不可用档把数据缺失当可用。
- 跳过原因复用既有 `QuotaReason` 的分流结果，不新造窗口语义。

#### route-config

| 字段 | 细节 |
| ---- | ---- |
| Intent | 路由条目与限制模式的持久化读写与归一 |
| Requirements | 1.2, 1.5, 3.6, 4.1, 4.2, 4.3, 4.5 |

**Responsibilities & Constraints**

- 写入前归一：非法 `window` → `both`；未知 `instanceId` → 剔除；未知 `LimitMode` → `threshold`。
- 顺序即优先级：`entries` 数组顺序是唯一优先级真源，不引入独立 `priority` 字段（避免双真源漂移）。
- 悬空剔除在**读取时**做（实例被删后条目自动消失），不在写入时级联删除。

**Dependencies**：入向 `shared/config.ts` 的 schema（P0）、实例列表（P0）。

##### Service Interface

```typescript
export function readRouteConfig(instances: readonly RouteInstanceView[]): RouteConfig
export function addEntry(input: NewRouteEntry): RouteConfig
export function updateEntry(input: Partial<RouteEntry> & { id: string }): RouteConfig
export function removeEntry(id: string): RouteConfig
export function moveEntry(input: { id: string; delta: -1 | 1 }): RouteConfig
export function setLimitMode(input: { instanceId: string; mode: LimitMode }): RouteConfig
```

- 后置条件：每个函数返回归一后的完整配置，调用方不需要再归一。
- 不变量：`moveEntry` 在边界处为幂等空操作（首条上移、末条下移不改顺序）。

**Implementation Notes**

- 落点沿用既有 settings schema 面，不开新文件（`R-1-HS-CFG-1`）。
- 条目 id 由 `route-config` 生成（稳定，删除后不复用）。

#### route-store

| 字段 | 细节 |
| ---- | ---- |
| Intent | 持有最近一次 `RouteVerdict`，供工具与 REST 共用 |
| Requirements | 5.3, 6.4, 8.1, 8.3 |

**Responsibilities & Constraints**

- 单例：`update(verdict)` 覆盖写，`current()` 读最近一次。
- 投影白名单：对外只出 `RouteVerdict` 字段，不携带 `BalanceView` 原始对象（凭据与完整响应不外泄）。
- 刷新绑定：既有定时刷新与手动刷新各调一次 `recompute()`，不新增定时器；单家刷新（`refreshProvider`）不经 `tick`——实例形态下它不发请求、直接返回当前快照，无新数据即无结论可重算。

##### State Management

- 状态模型：进程内单值，不落盘（重启后由首次 `recompute()` 补齐）。
- 持久化与一致性：与 `balance-cache` 的方向一致——余额视图落盘，判定结论不落盘（结论可随时重算）。

**Implementation Notes**

- 结论与配置同源：写操作在同一请求内重算并覆盖，界面看到的新顺序与新结论必然一致。

### tools

#### cost_route_pick

| 字段 | 细节 |
| ---- | ---- |
| Intent | 替代 `opencode_go_quota` 的只读结论入口 |
| Requirements | 6.1, 6.2, 6.3, 6.5 |

##### API Contract

| 方法 | 端点 | 请求 | 响应 | 错误 |
| ---- | ---- | ---- | ---- | ---- |
| tool | `cost_route_pick` | 无入参 | `RouteVerdict` 投影（`tier` / `entriesEmpty` / `recommended?` / `skipped[]`） | 结论缺失时返回 `entriesEmpty: true` 与空 `skipped`，不抛错 |

- 出参 schema 为白名单形状，与 `RouteVerdict` 一一对应，不多不少。
- 不含 `BalanceView`、凭据、请求头、完整响应体。

### routes

#### routes/route.ts

| 方法 | 端点 | 请求 | 响应 | 错误 |
| ---- | ---- | ---- | ---- | ---- |
| GET | `/cost-panel/route` | — | `{ config, verdict, tier, models, instances }` | 500 错误信封 |
| POST | `/cost-panel/route/entries` | `{ op: 'add' \| 'update' \| 'remove' \| 'move', entry }` | `{ config, verdict }` | 400 参数非法、409 实例不存在 |
| POST | `/cost-panel/route/limit-mode` | `{ instanceId, mode }` | `{ config, verdict }` | 400 非法 mode |

- `GET` 的 `models` 是 `(provider, model)` 候选，供条目弹窗选择；`instances` 供实例选择。
- 写操作在同一请求内完成落配置、重算与覆盖内存态。
- 全局档位：取当前实例列表**首个**实例的 `sourceProviderId` 预设，经 `tierAt` 判定；该家无闲时窗口（`offPeak: null`）或无对应预设时落 `flat`——与 `/state` 的 `tierOf` 同一口径。`flat` 下时段声明不再排除条目，全部条目都参与路由（见判定表）。

### client

#### route-panel

| 字段 | 细节 |
| ---- | ---- |
| Intent | 优先级列表卡片：展示 + 增删改序 + 新增弹窗 |
| Requirements | 1.2, 1.3, 1.4, 2.5, 4.4, 5.1, 5.2, 5.4 |

**Implementation Notes**

- 读面自持：挂载取一次 `GET /route`；之后既有两条刷新触发（余额轮询 / 手动刷新）写入 store 快照、以及卡壳重挂的重读节拍，都会让它再读一次，条目可用态因此随结论更新——对应 5.3。
- 状态更新按 `entryId` 定位，不按数组下标（避免刷新后顺序跳变触发重排）——对应 5.4。
- 列表为空时只出空态与新增行，不渲染表头（对应 4.4）。

#### config-provider-card（增量）

| 字段 | 细节 |
| ---- | ---- |
| Intent | 为每个实例卡加限制模式分段控件；阈值区维持按通道窗口呈现的现状 |
| Requirements | 3.1, 7.2, 7.3 |

**Implementation Notes**

- 阈值三行已由实例卡按 `PROVIDER_WINDOWS[sourceProviderId]` 的列过滤裁剪，本 spec 不改裁剪口径；`provider-panel.tsx` 不再承载阈值，保持不动。
- 限制模式段控件落在实例卡首行，读 `limitModeByInstance`，未设置时按 `threshold` 显示。

## Data Models

### Domain Model

`RouteEntry` 是值对象，不是聚合根：它只描述「用哪个实例的哪个模型」，生命周期由 `RouteConfig` 整体管理。`LimitMode` 是每实例的属性，与实例的阈值并列，但**存储在本 spec 的配置里**（以实例 id 为键），因此 `ConfigProviderInstance` 的契约不动。

不变量：一个条目只能指向一个存在的实例；同一实例可被多个条目引用（不同模型或不同时段声明是合法组合）。

### Logical Data Model

| 实体 | 字段 | 类型 / 约束 |
| ---- | ---- | ----------- |
| RouteConfig | `entries` | `RouteEntry[]`，数组顺序即位次真源 |
| | `limitModeByInstance` | `Record<string, LimitMode>`，缺键 = `threshold` |
| RouteEntry | `id` | 稳定标识，删除后不复用 |
| | `instanceId` | 必须存在于实例列表，否则读取时剔除 |
| | `model` | 非空字符串，来自 `(provider, model)` 候选或手填 |
| | `reasoningEffort` | 可选；空 = 该模型默认档，不伪造具体等级 |
| | `window` | `'offPeak' \| 'peak' \| 'both'`，非法回落 `both` |
| RouteVerdict | `tier` | `ProviderPriceTierName`，判定当时的档位回显（`flat` = 无法判定峰谷） |
| | `entriesEmpty` | 列表为空时为 true，与「有条目全被跳过」区分 |
| | `recommended?` | 至多一个，含 `entryId` / `instanceLabel` / `model` / `reasoningEffort?` |
| | `skipped` | `RouteEntryVerdict[]`，覆盖全部未入选条目（含可用但优先级低的 `lower-priority`） |

**一致性与完整性**：`limitModeByInstance` 的键随实例删除而成为孤儿——读取时按当前实例列表投影，孤儿键不参与判定也不清理（保留以便实例修复后恢复原口径）。

### 判定表

| 情形 | 阈值限制 | 不可用限制 |
| ---- | -------- | ---------- |
| 实例不存在或 `broken` | `instance-broken` | `instance-broken` |
| 时段声明与当前档位不符 | `out-of-window` | `out-of-window` |
| 档位无法判定（`flat`：该家无峰谷差异或无预设） | 时段判定恒通过：忽略「仅闲时」/「仅忙时」声明，条目照常往下判 | 同左 |
| 无 `BalanceView` | `status-missing` | `status-missing` |
| `status = 'unauthorized'` | `unavailable` | `unavailable` |
| `status ∈ {no-credentials, unsupported, error, disabled}` | `status-missing` | `status-missing` |
| `status = 'ok'` 且一个窗口都没数据、且不是绝对余额制（无 `remaining` / `total`） | `status-missing` | `status-missing` |
| `status = 'ok'` 且为绝对余额制实例（只有 `remaining` / `total`，无百分比窗口）、余额 > 0 | 可用 | 可用 |
| 同上且余额见底（`remaining` ≤ 0） | `threshold-reached` | `unavailable` |
| `status = 'ok'` 且任一窗口剩余 < 下限 | `threshold-reached` | — |
| `status = 'ok'` 且全部窗口剩余 = 0 | `threshold-reached` | `unavailable` |
| 其余 | 可用 | 可用 |

**顺序语义**：表中「可用」指条目自身判定通过。推荐取第一个可用条目；其后自身可用的条目并不算被跳过，但为了让每一行都有可展示状态，统一以 `lower-priority` 计入 `skipped`，界面标注「可用但优先级低」。

## 界面原型

原型唯一来源是设计台 `design/cost-panel-sidebar/`：本 spec 对应 `route.html` 与 `add-route.html` 两屏，实例的限制模式段控件由本 spec 实现时加入 `settings.html` 的实例卡首行（config-providers 交付时该控件尚不存在）。Figma 稿自本次起停止维护。

### 原型文件清单

| 文件 | 画布名 | 承载需求 |
| --- | --- | --- |
| `route.html` | dsh-cost-panel - 额度路由 | 1.4、2.5、4.1–4.5、5.1–5.5 |
| `add-route.html` | dsh-cost-panel - 新增路由条目 | 1.2、1.3、2.1 |
| `settings.html` | dsh-cost-panel - 实例设置 | 3.1（限制模式段控件，由本 spec 实现时加入；config-providers 实现阶段该控件不出现） |

### 设计 token

与 `20261114-cost-panel-config-providers` 共用 `design/cost-panel-sidebar/tokens.css`，不另立取值。

### 列表行

一行两段：左侧序号（等宽；首行 `text`，其余 `muted`）加实例名（13px 600），次行是「模型 · 思考等级 · 时段声明」；右侧是判定结果（状态点 + 文案）与操作（上移 / 下移 / 删除，`muted` 常驻、hover 加深）。

- 推荐行左缘一道 2px 竖线（`text`），不加底色。
- 跳过原因按 `RouteSkipReason` 六值直出文案（含「可用但优先级低」），不合并、不缩写。
- 损坏实例的名字转 `muted`，原因出「实例已损坏」。

### 新增条目

四步：实例 → 模型 → 思考等级 → 适用时段（三选一段控件）。

- 实例下拉右侧带额度类型副标；模型候选取该通道在 DSH 模型里的已配置模型。
- 思考等级取模型能力声明，取不到按默认档。
- 新增条目落队尾，顺序在列表上调。

### 文案键（i18n）

新增到 `src/client/i18n/index.ts` 的 `KEY` / `CostPanelKey` / `zh` / `en` 四处：`routeTitle`「额度路由」、`routeCardMeta`「当前：{tier}」、`routeCardDesc`「按顺序取第一条可用」、`routeAdd`「新增条目」、`routeEmpty`「尚无路由条目」、`routePickInstance`「选择实例」、`routePickModel`「选择模型」、`routePickEffort`「思考等级」、`routePickWindow`「适用时段」、`routeWindowOffPeak`「仅闲时」、`routeWindowPeak`「仅忙时」、`routeWindowBoth`「两者皆可」、`routeRecommended`「推荐」、`routeSkipThreshold`「达到阈值」、`routeSkipUnavailable`「额度不可用」、`routeSkipStatusMissing`「额度状态缺失」、`routeSkipOutOfWindow`「不在适用时段」、`routeSkipBroken`「实例已损坏」、`routeSkipLowerPriority`「可用但优先级低」、`routeTierPeak`「忙时」、`routeTierOffPeak`「闲时」、`routeTierFlat`「通用」、`routeNoModels`「该实例没有可用模型」、`limitModeLabel`「限制模式」、`limitModeThreshold`「阈值限制」、`limitModeUnavailable`「不可用限制」。设计稿文案与字典逐字一致。

### 落稿状态

`route.html`、`add-route.html`、`settings.html` 三处已在设计台完成，`check_design` 无问题。

## Error Handling

### Error Strategy

沿用既有降级口径：可选能力缺失不抛错，错误经 `toFailure()` / 错误信封归一。判定侧对一切不确定情形取保守侧（跳过 + 给出原因），不伪造可用性。

### Error Categories and Responses

| 情形 | 响应 |
| ---- | ---- |
| 条目指向的实例不存在 | 读取时剔除该条目，不报错 |
| 条目 `model` 为空 | 条目视为无效，跳过并出 `status-missing` |
| 写入请求参数非法 / 实例不存在 / 落盘失败 | 400 / 409 / 500 + 错误信封，配置保持原值 |
| 判定或覆盖内存态阶段抛错 | 500 + 错误信封，不回滚：按已写入值返回 |
| 余额视图缺失 | `status-missing`，与「确实不可用」区分 |
| 取数失败 | 沿用既有 `fetch-failed` → `status-missing` 映射 |

### Monitoring

不新增日志面；判定结论经工具与 REST 可查，沿用既有错误码。

## Testing Strategy

- 单元（判定表驱动）：两档 × 四类原因 × 三种时段声明的组合矩阵，重点覆盖「无视图」「`unauthorized`」「全部窗口为 0」三条边界。
- 单元（配置）：顺序调整幂等、悬空条目剔除、非法值归一。
- 单元（工具）：`cost_route_pick` schema 白名单与出参形状，断言不含凭据字段。
- 集成（REST）：一次 `POST /entries` 后配置与结论同源；定时刷新只更新结论不改配置。
- UI：列表渲染、四类跳过文案、空态、上移下移后顺序与结论同步。

## Security Considerations

- 结论投影不含 `apiKey` / `baseUrl` / 请求头 / 完整响应体（`R-1-HS-CFG-6`）；`route-store` 只存 `RouteVerdict`，不存 `BalanceView`。
- 浏览器侧不 import Node 侧（`R-1-CM-TYPE-6`）；候选模型列表不含任何凭据片段。

## Open Questions

1. 思考等级的候选值来源：DSH 模型能力声明不在本仓类型面内，实现时若拿不到候选，UI 退化为自由输入，判定侧按默认档处理。这不改判定语义，但要确认 DSH 侧是否已有可读的能力声明入口。
2. `OpenCode` 与 `OpenCode Go` 是否同端点两套餐——只影响候选模型的分组展示，不影响判定。

