# 设计文档
> 状态（2026-12-11）：结构面（两级导航、包详情页无配置节、组件详情页承载验证 / 状态 / 说明、`config.enabled` 退场的形态面）已由 `.kiro/specs/20261211-config-page-basics-rules` 取代；`plugins.row.config` 行槽注册器能力限定收窄保留，本文件其余正文按原样留存。

## Overview

**Purpose**：把 `dsh-figma-mcp` 的配置页从包详情页的整包配置卡迁到组件详情页的行配置槽，交付与 `01-figma-mcp.html` 两级页一致的结构：一级包详情页只由宿主绘制包信息与组件列表，二级组件详情页只承载验证段、状态段与说明块。

**Users**：装 `dsh-figma-mcp` 并使用 Figma 桌面的用户；维护共享配置槽与 figma 包的实现者。

**Impact**：删掉 `config.enabled` 这第二个启用闸，行开关成为唯一的加载边界；配置面保留为**空面**（空 schema + 空值面，模块根仍原样再导出 `Config`）；桥从「插件加载即挂载」改为「首次必要工具调用或测试时懒挂载」；`BridgeStatusSnapshot` 从 7 字段收敛为 6 字段，测试连接改为复用常驻客户端。

## 前置裁定（2026-12-06，照抄 A-01 与 §8 Q1）

界面六条：

1. 两级导航：插件列表 → 包详情页（一级）→ 组件详情页（二级），面包屑与标题按稿。
2. 包详情页不出现配置节（本包配置全在行上；宿主对包级配置槽只传 `view: 'page'`、不传 `form`）。
3. 配置落 `plugins.row.config`：shared 新增行槽注册器（宿主契约已存在 `ui-plugin-manager/src/client/slot-contract.ts:167`，row 页传 `{ view: 'page', form }`）。
4. 组件详情页 = 验证段 → 状态段 → 说明块。
5. 组件页无参数段、无字段行。
6. 组件页无保存、无恢复默认、无草稿。

连带四条：

7. `config.enabled` 删字段：`shared/config.ts` 只剩空值面（`ConfigValues` 无字段、`CONFIG_DEFAULTS` 为空对象），`behaviors/config.ts` 只剩空 schema（裁定 11）。
8. 桥改懒挂载（首次工具调用或「测试连接」时启动）。
9. `BridgeStatusSnapshot.enabled` 退场（7 → 6 字段），牵动 `routes/status.ts:22-24` 与卡的 `status.enabled` 分支、`mount.ts:144` 的门。
10. `cordis.patch.yml` 的 `insert.config` 同批删（否则装上就是 schema 不认的键）。
11. 配置面**不删净**（2026-12-08 作者裁定）：`src/shared/config.ts` 留空值面，`src/behaviors/config.ts` 留一张空 schema `z.object({})`，包根 `src/index.ts` 以 `export { Config } from './behaviors/config.ts'` 原样再导出——宿主按模块根的 `Config` 派生设置面，空 schema 表达的正是「本包没有字段」。

两条代价（如实记）：

- `BridgeState` 四态不变，但 `unmounted` 的语义从「未启用」改成「未挂载（未探测 / 启动失败）」；状态段的「未启用」分支与「桥未启动」分支随之退场，不另造替代档。
- 协议体少一个字段属对上游的形态变更；`GET /status` 的消费面（卡、测试）必须同批改，不能留旧字段兼容层。

首用风险：`plugins.row.config` 仓内从未用过（现状读数 0），风险在注册器与 `form` 注入面；任务里必须有一条 3081 实测（组件页 `[data-plugin-config]` = 1、包详情页 = 0），并写明前提（3081 在跑、插件已 build 后重链）。

## Boundary Commitments

### This Spec Owns

- 共享包的行槽注册器、`plugins.row.config` 槽名常量与对应导出/测试；行槽注册项 key 形态为 `<包名>#<行 id>`。
- `dsh-figma-mcp` 的注册点从 bundle 槽迁到 row 槽；组件页的段结构、状态映射、说明块与取数面。
- `config.enabled` 的退场面：值面、schema、patch、协议字段、route 覆盖、mount 门、卡分支。
- 桥的懒挂载语义、测试连接复用常驻客户端、`figma_status` 不触发挂载。
- 四档状态映射与包字典文案的收敛（徽章 + 说明句双键）。

### Out of Boundary

- `docs/standards/**` 的条款修订：`R-2-CL-CFG-19` 的「参数 → 验证 → 状态」三段与 `R-2-CL-CFG-11` 的启用字段口径，与本 spec 的裁定冲突；本 spec 按 DECISION §5/§7 执行，标准面另立规则面 spec（不并入本条）。
- `docs/limits/<pkg>.md` 的版本 lockstep、包 README 与根 README 的文档回填（归 S8 / 发布批次）。
- `docs/todo/20261206-补漏清单.md` 的条目状态更新（归 S15）。
- E-07 的假绿判活口径（`pingStateOf` 仍把 `ping` 成功当插件已连）与 E-04 的真机黄档/徽章读数。
- 宿主 `ui-plugin-manager` 的实现与契约变更；本 spec 只消费既有契约。
- 稿面本身（OD 项目一行不改）；像素比对与视觉回归不做。

### Allowed Dependencies

- 宿主已声明的 `plugins.row.config` 槽（keyed；注入 `{ view, form }`）与 `slots.inject` / `slots.register` 服务面。
- 共享包既有的 `ConfigPageTranslate`、`configPageText`、`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 与宿主 `Button` / `Tag` / `StateDot`。
- 宿主 `plugin-inventory` 的 `enabled: !entry.disabled` 生命周期：行关即整包不加载。

### Revalidation Triggers

- 行槽注入面字段变化（`view` / `form`）或 key 形态变化。
- `BridgeState` 集合变化、`BridgeStatusSnapshot` 字段数变化。
- 宿主 `plugin-inventory` / `ui-plugin-manager` 的行生命周期变化。
- 共享包行槽注册器的导出面或去重语义变化。

## 现状（2026-12-07 实测）

读数与命令见 `requirements.md` 的「现状」节（同一事实不存两份）。本设计依赖的三条结论：行槽仓内零使用、共享包只有整包槽注册器、`enabled` 在协议体与 mount 门中各有一处。

## Architecture

### Existing Architecture Analysis

- 现有 figma 配置页是一个整包槽注册项：`registerBundleConfigPage` 用 `ctx.configForms.get(NS)` 造 `SettingsFormModel`，包装成三段卡（参数 / 验证 / 状态），参数段就是唯一字段 `enabled`。
- 现有桥由 `apply` 里的 `sync()` 按 `enabled` 挂载，`loader/volatile-update` 驱动重挂；工具与技能注册也以 `enabled` 为门。
- 现有状态卡用 `status.enabled` 区分 `unmounted` 的两种含义（未启用 / 桥未启动）；协议体 7 字段。
- 需要保持的集成点：`GET /figma-mcp/status` 与 `POST /figma-mcp/test` 的响应体形状（除 `enabled` 退场外）、5 个工具名与审批接线、`registerPluginLocale` 的 NS。

### Architecture Pattern & Boundary Map

```mermaid
flowchart TB
  subgraph Host["宿主（既有契约，不改）"]
    PM["PluginManagerPage<br/>包详情页 / 行详情页"]
    ROW["plugins.row.config<br/>keyed: 包名#行id"]
    LIFE["plugin-inventory<br/>行关 → 整包不加载"]
  end
  subgraph Shared["dsh-plugin-shared"]
    REG["registerRowConfigPage<br/>（新增）"]
    SLOT["PLUGINS_ROW_CONFIG_SLOT"]
  end
  subgraph Figma["dsh-figma-mcp"]
    CREG["client 注册点<br/>rowId = ENTRY_ID"]
    PAGE["组件页<br/>验证 → 状态 → 说明"]
    API["card-api<br/>GET /status · POST /test"]
    MOUNT["BridgeMount<br/>懒挂载 + probe"]
    ROUTES["routes/status · routes/test"]
    TOOLS["5 个 figma_* 工具"]
  end
  PM --> ROW --> REG
  REG --> PAGE
  PAGE --> API --> ROUTES --> MOUNT
  TOOLS --> MOUNT
  LIFE --> Figma
  SLOT --- REG
```

**Architecture Integration**：选定「共享注册器 + 包内页面」模式，注册器只负责槽位、key、locale 与 view 分支，页面组件只消费 `t` 与 `api`；桥的挂载从配置驱动改为调用驱动，状态面与工具面共用一个 `BridgeMount`。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / client | React（宿主 primitives） | 行槽注册器、组件页、状态段 | 不新增第三方依赖 |
| host / 路由 | `dsh-host-webserver` | status / test 两条路由 | 复用既有 |
| 桥 | `@figwright/mcp@0.6.0` | 懒挂载的常驻 MCP 客户端 | 不升级 |
| 配置 | 宿主 settings / profile 行 | 空配置面（无字段） | `config.enabled` 退场；空 schema 仍由模块根导出 |

## File Structure Plan

### Directory Structure

```
packages/dsh-plugin-shared/
  src/client/contracts/slot-names.ts        # 新增 PLUGINS_ROW_CONFIG_SLOT
  src/client/behaviors/row-config-slot.ts   # 新增行槽注册器（唯一新文件）
  src/client/index.ts                       # 转出注册器与类型
  README.md                                 # 导出 → 使用方清单登记
  tests/client/behaviors/row-config-slot.spec.tsx
packages/dsh-figma-mcp/
  cordis.patch.yml                          # 删 insert.config
  src/shared/config.ts                      # 值面清空：ConfigValues 无字段、CONFIG_DEFAULTS 为 {}
  src/shared/protocol.ts                    # BridgeStatusSnapshot 6 字段
  src/behaviors/config.ts                   # 保留空 schema z.object({})（裁定 11）
  src/behaviors/mount.ts                    # 懒挂载 + probe
  src/behaviors/probe.ts                    # 删除（逻辑并入 mount）
  src/routes/status.ts                      # 响应体 = 挂载快照
  src/routes/test.ts                        # probe 走 mount
  src/routes/shared/route-face.ts           # 依赖面收敛
  src/routes/index.ts                       # 随依赖面同步
  src/index.ts                              # 无 config 入参；原样再导出空 Config；工具/技能恒注册；卸载释放
  src/client/index.ts                       # inject 收敛；注册行槽页
  src/client/components/settings/register.ts           # 行槽注册点 + 座位
  src/client/components/settings/figma-mcp-component-page.tsx  # 改为组件页（无参数段）
  src/client/components/settings/figma-mcp-fields.ts   # 删除（无字段表）
  src/client/components/settings/card-api.ts           # 6 字段类型与无字段探测
  src/client/i18n/index.ts                  # 状态文案收敛、删字段键
  src/client/components/settings/figma-mcp-component-page.module.css  # 去参数段样式
  tests/**                                  # 客户端、mount、路由、i18n 用例改写
```

### Modified Files

- `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`：不动；行槽注册器另立文件，避免整包槽语义被拉伸。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`：新增一条常量；既有常量不动。
- `packages/dsh-figma-mcp/src/client/components/settings/register.ts`：注册入口、座位、注释全部改行槽口径。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-component-page.tsx`：内容改为「组件页」；文件名随组件改名（`R-1-CL-VIEW-1` 要求基名 PascalCase 与导出名一致），测试文件仍名 `figma-mcp-settings-card.spec.tsx`，只改 import 指向；不再接收 `state` / `actions`。
- `packages/dsh-figma-mcp/src/index.ts`：删 config 读取、`syncTools` 门、volatile 监听；保留空 `Config` 的再导出（裁定 11）；工具与技能恒注册；卸载释放 mount。

## System Flows

### 两级导航

```mermaid
flowchart LR
  LIST[插件列表] -->|点插件名| PKG[包详情页（一级）]
  PKG -->|点组件行| ROWPAGE[组件详情页（二级）]
  ROWPAGE -->|返回| PKG
```

包页由宿主渲染，本包不在包页注册任何内容；组件页的页头由宿主渲染，本包只渲染验证段、状态段、说明块。

### 懒挂载与测试

```mermaid
sequenceDiagram
  participant U as 用户/模型
  participant C as 组件页
  participant T as 工具/测试路由
  participant M as BridgeMount
  participant B as 桥进程
  U->>C: 打开组件页
  C->>M: status()（只读）
  M-->>C: unmounted（未挂载）
  U->>C: 点「测试连接」
  C->>T: POST /figma-mcp/test
  T->>M: probe()
  M->>M: ensureMounted()
  M->>B: spawn + ping + list_files（仅一次）
  B-->>M: 读数
  M-->>T: ProbeOutcome
  T-->>C: 结果行
  C->>M: GET /status（重拉）
  M-->>C: 四态之一
```

### 状态读数

```mermaid
stateDiagram-v2
  [*] --> unmounted
  unmounted --> dependency-missing: ensureMounted 解析不到入口
  unmounted --> unmounted: 挂载/判活失败
  unmounted --> plugin-disconnected: ping 成功但插件未连
  unmounted --> ready: ping 成功且插件在连
  plugin-disconnected --> ready: 插件连上
  ready --> plugin-disconnected: 插件断开
```

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1, 1.2, 1.3, 1.4, 1.5, 1.6 | 两级导航与包页边界 | 宿主 `PluginManagerPage`、本包注册点 | `plugins.row.config` | 导航流 |
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7 | 组件页段结构与无字段 | `FigmaMcpComponentPage`、`card-api` | `{ t, api }`、`GET /status`、`POST /test` | 验证流 |
| 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7 | 行槽注册器与落位 | `registerRowConfigPage`、`register.ts` | `RowConfigPageOptions`、槽 meta | 注册流 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7 | `config.enabled` 退场 | `shared/config.ts`、`protocol.ts`、`routes/status.ts`、`mount.ts` | 6 字段快照 | 状态流 |
| 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7 | 行开关唯一边界与懒挂载 | `mount.ts`、`routes/test.ts`、`src/index.ts` | `ensureMounted` / `probe` | 懒挂载流 |
| 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8 | 状态段四档与读数 | `FigmaMcpComponentPage`、i18n | 状态映射、双键 | 状态流 |

## Components and Interfaces

### dsh-plugin-shared · 行槽注册器

**Intent**：把「一个包的某一行」的配置页接到宿主 `plugins.row.config`，不改动整包槽注册器。

| 字段 | 细节 |
| --- | --- |
| Requirements | 3.1–3.7 |
| Owner | dsh-plugin-shared |

**Responsibilities & Constraints**

- 槽 key：`<packageName>#<rowId>`；`rowId` 取 profile 条目 id（figma = `heavenzhen999-dsh-figma-mcp`）。
- 注册项：`{ name: PLUGINS_ROW_CONFIG_SLOT, key, locale: namespace }`；不带 `order`。
- `view: 'summary'` 只渲染一行摘要（复用 `CONFIG_PAGE_KEY.summary`）；`view: 'page'` 渲染卡。
- 不读 `configForms`、不造 `SettingsFormModel`、不挂 `SettingsForm`；接受宿主 `form` 但不消费、不透传。
- 去重语义与整包槽注册器一致：同一 ctx 同一 key 返回同一外层 disposer；disposer 清去重表并重新可注册。

**Service Interface**

```ts
export interface RowConfigCardProps {
  t: ConfigPageTranslate
}

export interface RowConfigPageOptions {
  packageName: string
  rowId: string
  namespace: string
  card: ComponentType<RowConfigCardProps>
}

/** 宿主行槽注入面；form 只接收、不消费。 */
export interface RowConfigViewProps {
  view?: 'summary' | 'page'
  t?: ConfigPageTranslate
  form?: unknown
}

export function registerRowConfigPage(
  ctx: RowConfigSlotContext,
  options: RowConfigPageOptions,
): () => void
```

- 前置条件：`ctx.slots` 存在；`namespace` 已注册字典。
- 后置条件：槽上有一条 key 正确的注册项；disposer 调用后注册项消失。
- 不变量：卡组件不出现 `view` / `form` 键名；注册项不带 `order`。

### dsh-figma-mcp · 注册点

**Intent**：把 figma 的唯一行配置页注册到行槽，并注入取数面 `api`。

- `register.ts` 调 `registerRowConfigPage(ctx, { packageName: PACKAGE_NAME, rowId: ENTRY_ID, namespace: NS, card: seat })`。
- 座位：`({ t }) => <FigmaMcpComponentPage t={t} api={getApi()} />`；`api` 仍为模块级单例。
- `client/index.ts` 的 `inject` 收为 `['locale', 'slots']`（删 `configForms`）。
- 不再调用 `registerBundleConfigPage`；不再导出 `FIGMA_MCP_FIELDS`。

### dsh-figma-mcp · 组件页

**Intent**：组件详情页的本包内容；无字段、无保存、无恢复默认。

- props：`{ t: ConfigPageTranslate; api: FigmaMcpCardApi }`。
- 段：`data-config-section="verify"` → `data-config-section="status"` → 说明块（无段标记）。
- 验证段：`Button`（`disabled={testing}`）→ 提示句 / 结果行；结果行只在点过后出现。
- 状态段：`StateDot` + `Tag` + 说明句；映射见下表。
- 说明块：标题 + 三行 + 端口提示；`BRIDGE_PLUGIN_RELEASE_URL` 仍为链接真源。
- 挂载时拉一次读数；测试完成后重拉一次；测试结果只写验证段，不回填状态段。
- 不 import `SettingsFieldRow` / `SettingsForm` / `SettingsResetButton` / `booleanOnlyFieldRowLabels`。

**状态映射**

| 条件 | 档 | 徽章键 | 说明键 | 说明句动作 |
| --- | --- | --- | --- | --- |
| `testing` | 灰 | `statusTesting` | `statusTestingSummary` | 等结果或再点测试 |
| `status === null` | 灰 | `statusNoSurface`（徽章改「状态未知」） | `statusNoSurfaceSummary` | 重开本页重拉 |
| `ready` | 绿 | `statusReady` | `statusReadySummary` | 在会话里使用工具 |
| `plugin-disconnected` | 黄 | `statusPluginDisconnected`（改「桥已启动」） | `statusPluginDisconnectedSummary`（写插件未连 + 运行插件） | 运行 Figwright 插件 |
| `dependency-missing` | 红 | `statusDependencyMissing` | `statusDependencyMissingSummary` | 安装 `@figwright/mcp` |
| `unmounted` | 灰 | `statusNotMounted`（新增，「状态未知」） | `statusNotMountedSummary` | 首次工具调用或测试后启动 |
| 闭集外 | 灰 | `statusUnknown` | `statusUnknownSummary` | 重开本页 |

- 四档之外不新增档；灰档允许四个内部分支，但渲染色同为灰。
- `statusSnapshotPending*` / `statusUnmounted*` / `statusBridgeNotStarted*` 退场；`statusNoSurface` 的徽章改为「状态未知」。

### dsh-figma-mcp · 桥挂载

**Intent**：无配置驱动，首次需要桥的调用或测试时挂载；状态读取不挂载。

```ts
export interface BridgeMount {
  /** 懒挂载；并发调用合并为一次。 */
  ensureMounted(): Promise<void>
  /** 一次探测；先 ensureMounted，再复用同一客户端。 */
  probe(timeoutMs?: number): Promise<ProbeOutcome>
  /** 工具调用；内部先 ensureMounted。 */
  call(tool: string, args: Record<string, unknown>): Promise<BridgeCallOutcome>
  /** 只读快照；不触发挂载。 */
  status(): BridgeStatusSnapshot
  listFiles(): Promise<readonly BridgeFileEntry[]>
  dispose(): Promise<void>
}
```

- `ensureMounted`：`client !== null` 直接返回；否则串行解析入口 → `createClient` → `ping` → `list_files`；失败只写 `lastError` 与 `mountAttempted`，不抛。
- `status`：`client === null` 时按 `mountAttempted` 与 `entryPath` 区分 `unmounted` / `dependency-missing`；`client !== null` 时按 `lastPing` / `pluginConnected` 区分四态。
- `probe`：`ensureMounted` 后用同一客户端的 `ping` + `list_files` 组 `ProbeOutcome`（含 15s 预算）；不再 `createClient` 第二个实例。
- `figma_status` 只读 `status()`，不触发挂载；其余四个工具经 `call` 自动挂载。

### dsh-figma-mcp · 路由与配置退场

- `routes/status.ts`：`body = deps.mountStatus()`；删 `readConfig` 与 `enabled` 覆盖。
- `routes/test.ts`：`deps.probe()` 改由 mount 提供；请求体 413 围栏不变。
- `routes/shared/route-face.ts`：依赖面删 `readConfig`。
- `src/index.ts`：`apply(ctx)`（无 config）；恒调 `registerFigmaTools`；恒注册技能；删 `syncSkills` / `syncTools` 的 `enabled` 门与 `loader/volatile-update`；卸载 `mount.dispose()`。
- `cordis.patch.yml`：删 `config:` 子树。
- `behavior/config.ts`、`settings/figma-mcp-fields.ts`、`behaviors/probe.ts`：删除。

## Data Models

### BridgeStatusSnapshot（6 字段）

| 字段 | 类型 | 语义 |
| --- | --- | --- |
| `state` | `BridgeState` | `unmounted` / `dependency-missing` / `plugin-disconnected` / `ready` |
| `pluginVersion` | `string \| null` | 插件版本；未连接为 null |
| `fileCount` | `number` | 可达文件数 |
| `boundFile` | `string \| null` | 绑定的目标文件名 |
| `entryPath` | `string \| null` | 桥入口绝对路径 |
| `lastError` | `string \| null` | 最近一次失败原因 |

`unmounted` 的新语义：未探测或挂载失败；不再表示「配置里未启用」。

### ProbeOutcome

形状不变（`ok` / `elapsedMs` / `state` / `pluginVersion` / `fileCount` / `currentPage` / `error`），实现改由常驻挂载产出。

## 标准冲突与承接

- `R-2-CL-CFG-19` 要求 MCP 类配置页固定「参数 → 验证 → 状态」三段；本 spec 的组件页只有验证段、状态段与说明块。依据是 DECISION §5/§7（参数段在本包为空，整段不出现），与标准现行条文冲突。
- `R-2-CL-CFG-11` 以「启用字段」为对象；本 spec 删除该字段，行开关成为唯一门。依据是 DECISION §3 与 2026-12-06 §8 Q1。
- 两条标准的修订属规则面，另立 spec；本 spec 只在 UI 契约与设计里记明偏差与依据，不静默绕过。评审本条时按「DECISION 已裁、标准待改」判，不以现行条文判本 spec 违规。

## 代价与风险

1. `BridgeState` 四态不变、`unmounted` 语义改变；所有消费 `unmounted` 的地方（卡、测试、工具错误文案）必须一起改，不能只改卡。
2. 协议体少一个字段；`card-api` 的类型、路由响应体与测试断言同批改；旧字段兼容层不保留。
3. 首用风险：`plugins.row.config` 仓内从未使用，注册器、key 形态、`form` 注入面与宿主 `ledger.rows` 的配合未经验证；必须用 3081 实测兜底。
4. 真机黄档：`pingStateOf` 的假绿未修（E-07），真实环境取不到 `plugin-disconnected`；本 spec 只在替身下断言黄档，真机读数归 E-04/E-07。

## Error Handling

- 挂载失败（入口缺失 / 子进程失败 / 判活失败）：写 `lastError`，`status()` 落 `dependency-missing` 或 `unmounted`，插件保持加载；工具调用回 `bridge-down` 类结果。
- 探测失败：`ProbeOutcome.ok = false` + 错误码；验证段渲染失败结果，不回填状态段。
- 读数请求失败：`card-api.readBridgeStatus()` 回 `null`；状态段落灰档，不抛、不空白。
- 行槽缺 `slots` 服务：注册器无法落地，按现有注册点纪律抛错（共享包不静默吞）；缺 `configForms` 不影响注册。
- 行槽 key 不匹配（行 id 写错）：宿主不显示配置入口；实测任务必须核对 key 与 patch 行 id 逐字一致。

## Testing Strategy

- **单元（shared）**：行槽注册器的 meta（name / key / locale / 无 order）、summary/page 分支、`form` 存在与缺席、disposer 幂等与重注册。
- **单元（figma host）**：`ensureMounted` 并发只 spawn 一次；`status()` 不挂载；`call` 自动挂载；`probe` 复用同一客户端；挂载失败不抛；`dispose` 释放。
- **单元（figma client）**：组件页段序、无字段行、按钮/结果三态、状态映射四档、读数调用计数（打开 1 次、测试后 +1）、测试结果不回填状态。
- **集成/静态**：`grep` 读数（`plugins.row.config` ≥ 1、`config.enabled|values.enabled` = 0、协议 `enabled` 字段 = 0）；`pnpm -C packages/dsh-figma-mcp test`、shared test、typecheck。
- **实测（3081）**：包详情页 `[data-plugin-config]` = 0、组件页 = 1、`[data-settings-field-row]` = 0、无保存/恢复默认节点；导航可达。
- **不做**：像素比对、真实 Figma 黄档读数（E-04/E-07）、宿主实现测试。

## Migration Strategy

1. 本包 patch 删 `insert.config` 后，已安装的 profile 若保留旧的 `config.enabled` 条目，重装/重新 add 时以新 patch 覆盖；旧 profile 的残留键由实测任务核对，不写兼容层。
2. 构建顺序：shared 先 build，figma 再 build；3081 的 profile 符号链接指向当前 worktree 的 `packages/*`，重链后逐包 build（界面读 `lib/`）。
3. 回滚：本 spec 的提交可整体回滚；`config.enabled` 一旦删除，旧 profile 配置键需随 patch 一起回滚，不能只回滚代码。

## Supporting References

- `docs/todo/20261206-补漏清单.md` A-01、§8 Q1（裁决源）。
- `~/Workspaces/open-design-workspace/dsh-plugins/DECISION-two-level.md` §1–§5（结构决议）。
- `~/Workspaces/open-design-workspace/dsh-plugins/01-figma-mcp.html:183`（SC-01）、`:312`（SC-20）。
- 宿主契约：`packages/client/ui-plugin-manager/src/client/slot-contract.ts:167`、`PluginManagerPage.tsx:711`、`config-ledger.ts:36`。
