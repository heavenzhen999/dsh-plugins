# 差距分析：20261228-cost-panel-quick-add

> 输入：`.kiro/specs/20261228-cost-panel-quick-add/requirements.md`（当前 `approvals.requirements.approved = false`，按已生成草稿继续分析）与 `brief.md`。
> 分析日期：2026-12-28。

## 1 分析摘要

- **范围**：在 dsh-cost-panel 设置卡实例区新增「快速添加」入口与弹窗；由 host 用确定规则（官方通道按官方身份 + 自定义通道按官方端点地址精确匹配）计算候选，client 展示多选列表并顺序调用既有创建接口。
- **主要挑战**：① 现有 `providerCandidates` 只有 id/label，`baseUrl` 在 `activeChannels` 里而 client store 当前丢弃它；② 官方端点事实不完整（`opencode-go` 无代码常量，`open-design` 端点来自 AMR）；③ 创建接口一次一条且当前 UI 吞掉错误，确认批量创建需要部分失败处理；④ UI 设计门已启用，新增弹窗需先出 `ui-design.md` 与 Open Design 屏稿；⑤ 未完成的相邻 spec `20261219-config-page-panel-refine` 会碰同一批设置卡文件。
- **建议**：采用混合方式——host 新增纯匹配模块、client 新增独立快速添加弹窗组件，只对 `/state` 契约、store/api、设置卡接线做最小扩展；复用现有单条创建接口顺序提交，不新增批量接口。
- **工作量与风险**：工作量 **S**（1–3 天，无新依赖、沿用既有发现/弹窗/创建链路）；风险 **中**（官方端点事实待核实、UI 门与相邻 spec 文件面协调）。

## 2 现状调查

### 2.1 关键资产与集成面

| 资产 | 现状 | 与需求的关系 |
| --- | --- | --- |
| `packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts` | `DiscoveredChannel { id, baseUrl, account }`；`baseUrlOf` 对 `deepseek-official` 取配置地址 origin/默认 `https://api.deepseek.com`，其余通道只认配置的 `baseURL`，未配置为 `null`，不读取目录 `defaultBaseURL`（测试已钉住）；`credentialRefOf` 产出凭据引用，`open-design` 刻意留空 | 提供通道 id、`baseUrl`、账号标记，是匹配规则（官方按 id、自定义按地址）的输入 |
| `packages/dsh-cost-panel/src/host/routes/state.ts` | `buildCandidates` 一次遍历发现快照 + 凭据状态：账号类直接候选、凭据不可解析进 `providerUnavailable`；`/state` 下发 `providerCandidates: { providerId, label }[]`、`providerUnavailable`、`activeChannels: { id, baseUrl, account }[]` | 候选资格（「当前可作新增候选」）与 `baseUrl` 来自同一快照；适合在这里组装快速添加建议 |
| `packages/dsh-cost-panel/src/shared/protocol.ts` | `ProviderCandidate` 只有 `providerId/label`；`StateResponse` 含可选 `providerCandidates` / `providerUnavailable` / `activeChannels`；`CreateInstancePayload { sourceProviderId, kind, label?, thresholds? }` | 需要新增可选的快速添加建议字段（或等价结构）；创建复用 `CreateInstancePayload` |
| `packages/dsh-cost-panel/src/shared/constants.ts` / `config-runtime.ts` | `PANEL_PROVIDERS` 五套方案；`CHANNEL_LABELS` 登记六条官方通道显示名；`normalizeChannelId` 只把旧 `deepseek` 归一到 `deepseek-official` | 方案与通道显示名的既有真源；仓内**没有**官方通道 id ↔ 读数方案的完整映射，需要新增白名单常量 |
| `packages/dsh-cost-panel/src/host/behaviors/billing-base.ts` | `deepseek`/`opencode-go` 取通道 `baseUrl`（同域）；`command-code` 固定计费根 `https://api.commandcode.ai/alpha/billing`；`openrouter` 缺地址回落 `https://openrouter.ai/api/v1`；`open-design` 取 AMR `apiUrl` | 官方端点事实来源之一；`opencode-go` 无端点常量；`command-code` 推理地址与计费根不同 |
| `packages/dsh-cost-panel/src/host/routes/instance-collection.ts` | `POST /instances` 一次创建一条：host 生成 id、缺省名按同 provider 占用追加序号、读当前整表后 `persistInstances` 整表落盘；无批量接口；不校验通道 × 方案兼容性 | 快速添加可复用；顺序调用需处理部分失败，并行会互相覆盖 |
| `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx` | `addOpen` 控制手动弹窗；`createInstance` 单条 `api.createInstance(...)` → `store.reload()` → 关窗，错误被 `.catch(() => {})` 吞掉；实例列表末尾是 `data-instance-add` 按钮（第 617 行）；`addOpen` 打开 `AddProviderDialog`（第 629 行） | 快速添加入口、弹窗状态与多选创建编排的落点；现有测试对列表 DOM 顺序与错误反馈有限制 |
| `packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx` | 两级 `Select`（通道 + 读数方案），方案一律手选、不推断；用宿主 `Modal` + `Button` | 手动弹窗必须保持不变；快速添加弹窗可复用宿主 `Modal` 形态，不能影响此组件 |
| `packages/dsh-cost-panel/src/client/behaviors/api.ts` / `store.ts` | `normalizeStateView` 已解析 `activeChannels`，但 `CostPanelState` / `freezeState` / `EMPTY_STATE` 没有 `activeChannels` 字段，实际被丢弃；`providerCandidates` 有保留 | 若由 host 下发快速添加建议，需要在 `store` 增加字段并归一；不建议 client 自建规则表 |
| `packages/dsh-cost-panel/src/client/i18n/index.ts` | `KEY` 映射 + 中文/英文两份字典集中在此；`locale/zh.json`、`locale/en.json` 只放 meta（被 `tests/locale-meta.spec.ts` 锁定） | 新按钮/弹窗/空态/失败态文案需在 `KEY` 与中英字典三处同步 |
| `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css`、`tests/client/components/settings/tokens.spec.ts`、`settings.spec.tsx` | 有 `LAYOUT_CLASSES` 白名单、`css.*` 双向一致断言、token/禁字面量色值等约束；`settings.spec.tsx` 对 `data-instance-add` 末位与空态 DOM 顺序有断言 | 新增入口与可能的弹窗样式需遵守；新增入口会触碰既有 DOM 断言 |
| `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` | 宿主 `Checkbox` 未镜像到替身；`Switch` 等已镜像 | 若快速添加列表使用宿主 `Checkbox`，需补替身或改用已镜像控件/原生 checkbox |
| `.kiro/settings/rules/ui-design-gate.md`、模板 | 已启用 UI 设计门；本项目 spec 的 `ui_design.required = true` 已登记；`ui-design.md` 与 SC-1 / SC-2 的 Open Design 屏稿尚未产出 | 需求批准后、`design.md` 前必须完成 UI 契约与稿面 |

### 2.2 约定与既有约束

- **分层与依赖方向**：host 负责发现、候选、匹配与持久化；client 只消费 `/state` 与实例写接口。既有规范要求「候选与说明行由 host 一次遍历下发、client 不自行推算差集」，快速添加建议应保持同一方向。
- **手动入口规则**：`20261123-cost-panel-channel-members` 明确「读数方案由用户手选、面板不猜、不预填」；该规则继续约束 `AddProviderDialog`，快速添加是独立入口，不改其行为与测试。
- **实例契约**：`sourceProviderId` 与 `kind` 创建后不可变；实例 id/缺省名由 host 生成；存储领域与 schema 不在本次范围；已有实例无迁移。
- **测试放置**：host 测试在 `tests/host/routes/`（如 `state-provider-candidates.spec.ts`）与 `tests/host/behaviors/`（如 `harness-providers.spec.ts`、`billing-base.spec.ts`）；client 测试在 `tests/client/components/settings/`（`settings.spec.tsx`、`add-provider-dialog.spec.tsx`、`add-instance-chain.spec.tsx`）与 `tests/client/behaviors/`；i18n 测试在 `tests/client/i18n/`。
- **提交/门禁**：仓内单包测试是全量运行（`-- <name>` 不生效）；验收命令输出 ≤40 行且带退出码；不推远端；UI 门与实现/测试同批收口。

### 2.3 相邻规格与文件面重叠

- `20261123-cost-panel-channel-members`、`20261124-cost-panel-billing-endpoint`、`20261216-cost-panel-provider-credentials`、`20261216-cost-panel-storage-domain` 均为 `implementation-complete`；本次不修改它们的产物，只在新入口内使用既有的通道、方案、凭据与存储语义。
- `20261219-config-page-panel-refine` 为 `tasks-generated` 且未完成，其任务会触碰 `settings-card.module.css`、`settings-card.tsx` 或 `tests/client/components/settings/settings.spec.tsx`（实际路径经 `20261216` 目录迁移后的位置），与快速添加的入口/弹窗接线存在文件面重叠；业务范围不冲突，但实施顺序需在设计阶段明确或先合入。

## 3 需求-资产映射与差距

| 需求 | 现有可复用资产 | 差距（Missing / Unknown / Constraint） |
| --- | --- | --- |
| 需求 1：快速添加与手动添加并存 | `settings-card.tsx` 的 `data-instance-add` 按钮、`addOpen`、`AddProviderDialog`；宿主 `Modal`/`Button` | **Missing**：快速添加入口、弹窗开关与组件。**Constraint**：手动弹窗保持「不预填、不推断」；`settings.spec.tsx` 的 A1/A2 对列表末位与空态有 DOM 断言，新增入口需调整断言且不改动手动流程 |
| 需求 2：候选识别规则 | 发现快照 `activeChannels[].id/baseUrl/account`；`state.ts` `buildCandidates` 的候选过滤；`constants.ts` 方案与通道表；`billing-base.ts` 部分端点事实 | **Missing**：官方通道 id ↔ 读数方案白名单；每套方案的官方端点规则表（仅自定义通道）；`baseUrl` 规范化与精确匹配；「尚无实例」资格过滤；建议结果下发结构。**Unknown**：`opencode-go` 官方端点（仅 `20261123` 调研记录 `https://opencode.ai/zen/go/v1` 与 `https://opencode.ai/inference/go/v1`，响应形状未实测）。**Constraint**：匹配规则必须在 host 一处计算，client 不得复制规则表；官方通道只按官方身份匹配、不读取地址；`open-design` 不得凭自定义地址匹配 |
| 需求 3：候选展示与选择 | `add-provider-dialog.tsx` 的宿主 `Modal` 形态；共享 `Select`；`settings-card` 的列表样式与 CSS 约束；i18n 字典结构 | **Missing**：快速添加弹窗 UI（候选列表、通道名 + 方案名、默认全选、取消/重选）；空态提示与引导；相关 `KEY` 中英文字典；弹窗样式模块。**Constraint**：`tests/stubs/ui-primitives.ts` 未镜像 `Checkbox`；`settings-card.module.css` 有类名白名单与 token 规则；`locale/*.json` 只放 meta，UI 文案不得放进去 |
| 需求 4：创建结果与失败处理 | `api.createInstance`、`store.reload`、`POST /instances` 单条创建（host 生成 id/默认名/阈值默认值） | **Missing**：顺序创建多条编排、创建中状态与防重复提交、部分失败/全部失败的反馈与重试呈现；`settings-card` 现有 `createInstance` 的 `.catch(() => {})` 不满足可观测要求。**Constraint**：范围外不新增批量接口，需顺序调用并处理部分成功；创建后统一 reload 一次；新实例默认属性由现有 host 逻辑给齐 |
| 需求 5：与既有实例和手动入口共存 | 实例存储/读取面、侧边栏与详情弹窗共享 `store.instances`；`configProviders` 现状 | **Missing**：无（实现不改存储与实例 schema；只需验证既有展示面与路由消费新实例）。**Constraint**：不得迁移/改写已有实例；已存在任意实例的通道不进快速添加（仍可手动再加）；不得改变手动入口校验与结果 |

## 4 实施方式选项

### 方案 A：扩展现有组件

- **做法**：把匹配规则与常量直接放进 `src/host/routes/state.ts`（或 `harness-providers.ts`）并在 `providerCandidates` 上扩展字段；把快速添加弹窗逻辑直接写进 `settings-card.tsx`；在现有 `createInstance` 上加循环创建；扩展 `protocol.ts` / `store.ts` / `api.ts` / i18n 字典。
- **改动文件**：`harness-providers.ts` 或 `state.ts`、`protocol.ts`、`store.ts`、`api.ts`、`settings-card.tsx`、`i18n/index.ts`、相关测试；不新增行为模块与组件文件。
- **兼容性**：`/state` 只追加可选字段时旧 host/client 兼容可保；但把规则塞进 `state.ts` 重混「发现/组装」与「匹配策略」，client 组件继续膨胀。
- **取舍**：新增文件最少、初期最快；风险是 `state.ts` 职责变杂、`settings-card.tsx` 体量继续增长，匹配规则难以独立测试与复用。

### 方案 B：新建组件

- **做法**：新增 host 行为模块承载「通道 → 读数方案」匹配纯逻辑与常量表；新增独立 client 组件（`quick-add-dialog.tsx` 与对应 CSS）与独立创建编排；`/state` 只新增可选的建议载荷，设置卡仅挂入口与弹窗开关；store/api/i18n 做字段与文案接入。必要时在 routes 层加一个轻量的组装函数复用现有 `buildCandidates` 结果。
- **改动文件**：新 host 匹配模块；新 client 弹窗组件与样式；`state.ts`、`protocol.ts`、`domain.ts`（如 `StateView` 需要）、`store.ts`、`api.ts`、`settings-card.tsx`、`i18n/index.ts`、测试、README/limits。
- **兼容性**：不改手动弹窗、实例 schema、存储、凭据、计费端点；新增行为模块与组件可独立单测；需同步新字段的 store 归一与测试替身。
- **取舍**：关注点分离清晰、契合既有「host 行为模块 + client 组件」布局；新增文件与接口字段略多，需为弹窗样式与 DOM 断言调整既有测试。

### 方案 C：混合方式（推荐倾向）

- **做法**：在方案 B 的基础上只做必要扩展——host 新建纯匹配模块（官方身份白名单 + 自定义端点表 + 规范化 + 资格判定），由 `/state` 路由在同一份发现快照与实例列表上调用并下发可选建议字段（不用 `activeChannels` 之外的二次发现）；client 新建独立 `quick-add-dialog` 组件处理列表/多选/创建中/失败态，`settings-card.tsx` 仅新增入口按钮、打开前刷新、弹窗状态与顺序创建回调；复用现有手动弹窗、宿主 `Modal`、单条创建接口与 `store.reload()`；不新增批量接口。
- **取舍**：比 A 多出 2–3 个新文件，但匹配规则、候选展示与创建编排边界清晰、可独立测试；不改既有手动路径与数据模型，回滚面小；仍需处理 `20261219` 相邻 spec 的文件面协调与 UI 设计门产出。
- **边界建议（供设计阶段裁决）**：
  - 建议字段放在 `/state` 响应（可选键），形状含 `providerId`、`label`、`kind`（必要时附匹配依据）；client 不持有白名单/端点表。
  - 候选资格 = 同一份发现快照中的 `providerCandidates` ∧ 尚无实例（按 `sourceProviderId` 存在任意实例即排除）∧ 匹配成功；`open-design` 只经官方 id；账号通道按官方 id。
  - 创建复用 `api.createInstance` 顺序循环，收集成功/失败结果；期间禁用确认并展示处理中；本地记录成功项并从当前候选剔除，完成后统一 `reload()`，按需求 4 呈现全部成功/部分失败/全部失败。
  - 弹窗使用宿主 `Modal`（与 `AddProviderDialog` 同形态）或独立组件；多选控件设计阶段决定用宿主 Checkbox（补替身）或既有控件。

## 5 工作量与风险

- **工作量：S（1–3 天）**。理由：复用既有发现快照、候选过滤、宿主 `Modal`、共享 `Select`、单条创建接口与 i18n 骨架；无新第三方依赖、无存储/凭据/计费语义变更；主要新增量是匹配规则/规范化、快速添加弹窗与顺序创建编排，且需额外计入 UI 门稿面与相邻 spec 协调时间。
- **风险：中**。理由：① 自定义通道端点表与规范化边界（尤其 `opencode-go` 响应形状）需在实现前固定；② 官方通道按身份匹配、不读取地址，不存在官方地址改写分支；③ 与 `20261219-config-page-panel-refine` 同改设置卡文件/测试；④ 弹窗新增 UI 需先过 UI 设计门并补多选控件替身；但无架构转向与外部服务集成风险。

## 6 面向设计阶段的建议与调研项

- **偏好方式**：方案 C（混合），匹配规则独立成 host 纯模块；client 独立弹窗组件，设置卡只做接线。设计阶段需明确「建议字段是随 `/state` 下发还是新增读取接口」以及「候选资格与实例列表的取数时机」。
- **Research Needed**：
  1. **自定义通道官方端点与规范化**：核实 `deepseek`（origin `https://api.deepseek.com`）、`openrouter`（`https://openrouter.ai/api/v1`）、`command-code`（`https://api.commandcode.ai/provider/v1`）、`opencode-go`（`https://opencode.ai/zen/go/v1` 与 `https://opencode.ai/inference/go/v1`）的准确主机/路径形态；是否接受协议大小写、尾斜杠、端口、子路径差异；如何避免 `opencode-go` 两路径之外的误匹配；确认 `open-design` 永不按自定义地址匹配。`opencode-go` 端点事实目前只有 `20261123` 调研记录、响应形状未实测，需在本阶段或实现前核实。
  2. **打开弹窗时的刷新时机**：每次点击「快速添加」先调用 `store.reload()` 读取最新 `/state`，再打开弹窗（用户 2026-12-28 已定）；创建成功后本地记录成功项并从当前候选剔除，reload 失败也不重复创建。
  3. **候选资格边界**：已损坏实例是否计入「尚无实例」（建议按 `sourceProviderId` 任意实例存在即排除）；账号通道与 `open-design` 在 `providerCandidates` 中的凭据特例；同通道多实例的允许路径仅保留在手动入口。
  4. **部分失败交互**：弹窗在部分失败时保留还是关闭、失败项如何重试、创建中如何禁用/提示（需与 UI 门的状态覆盖一致）；是否记录失败清单到界面。
  5. **UI 门产出**：SC-1（设置卡实例区，含快速添加入口）、SC-2（快速添加弹窗）的 `ui-design.md` 与 Open Design 屏稿/状态（默认、空、创建中、错误；无权限是否不适用）；与 `20261219-config-page-panel-refine` 的实施顺序/文件面协调。
  6. **控件与测试替身**：多选列表使用宿主 `Checkbox`（需更新 `tests/stubs/ui-primitives.ts`）还是既有已镜像控件；`settings.spec.tsx` 的 A1/A2 与 `settings-card.module.css` 白名单需同批调整。
- **设计阶段需带入的决策点**：匹配模块放置与公开函数形状；`/state` 新增字段命名与旧 host 兼容；匹配表的真源位置（集中一处、与 `billing-base.ts` 的关系）；创建编排的错误模型与状态机；UI 文案键与文档/limits 收口范围。

---

## 7 设计阶段补充（2026-12-28，kiro-spec-design）

### 7.1 采用的指引与发现方式

- 已加载并遵循：`kiro-heaven-custom`、`session-hygiene`、`design-dispatch`（新增 UI 稿只经 Open Design MCP `start_run` 生成，不手写 HTML）、`model-routing`（只用于需要派发子代理的场合）。
- 功能类型按「扩展（既有系统）」处理：复用 `/kiro-validate-gap` 的差距分析与既有代码勘察结论，没有引入新依赖或外部服务，不执行完整外部调研。
- UI 门：`ui_design.required = true`（新增快速添加入口与弹窗），本阶段先产出 SC-1 / SC-2 的 Open Design 稿面与 `ui-design.md`，再进入 `design.md`。

### 7.2 设计综合（泛化 / 采纳 / 简化）

- **泛化**：快速添加是「通道 × 读数方案」确定匹配的一个投影视图。把匹配做成 host 纯函数 + 数据表（官方通道白名单、官方端点表），由 `/state` 在同一份发现快照与实例列表上生成建议；后续新增方案只需加表项，不新增服务、存储或扫描入口。
- **采纳**：复用既有候选取数（`buildCandidates` 与发现快照）、宿主 `Modal` / `Button` / `Checkbox`、共享 i18n `fill`、`api.createInstance`（单条 `POST /instances`）与 `store.reload()`；不引入新库、不新建批量接口、不改凭据发现、存储与计费端点。
- **简化**：不新增持久化字段、配置项或迁移；建议列表随 `/state` 以可选字段下发，旧 host 缺席按 `[]` 处理；client 不保存第二份匹配规则表。

### 7.3 设计决策

1. **建议载荷形状**：`StateResponse.quickAddSuggestions?: QuickAddSuggestion[]`，每项 `{ providerId, label, kind }`（`providerId` 与实例 `sourceProviderId` 同域，`label` 沿用候选展示名，`kind` 为读数方案）；由 `/state` 用同一份 `activeChannels`、`providerCandidates` 与当前实例列表计算，候选过滤沿用 `providerCandidates`（凭据可解析或账号类），不再二次发现。
2. **官方通道匹配**：DSH 官方通道 id 白名单 `deepseek-official` / `deepseek-account` → `deepseek`、`opencode-go` → `opencode-go`、`openrouter` → `openrouter`、`command-code` → `command-code`、`open-design` → `open-design`。官方通道一律只按官方 id 匹配，不读取也不校验 `baseUrl`；通道地址被改写（代理、中转等）不改变匹配结果或排除该通道。
3. **自定义通道匹配**：只有自定义通道按每套方案的官方端点表做精确匹配（协议 `https:`、主机小写、去默认端口、去尾斜杠、无凭据/查询/片断，路径形态必须一致；不做包含/前缀/模糊匹配；命中多个方案即不匹配）。端点表（初版，供实现与设计核实）：`deepseek` = `https://api.deepseek.com`（只有该地址可直接复用现有 `/user/balance` 计费路径，`/anthropic` 等推理路径不登记）；`openrouter` = `https://openrouter.ai/api/v1`；`command-code` = `https://api.commandcode.ai/provider/v1`（计费根固定为 `https://api.commandcode.ai/alpha/billing`）；`opencode-go` = `https://opencode.ai/zen/go/v1`、`https://opencode.ai/inference/go/v1`（`20261123` 调研记录存在，响应形状未实测）；`open-design` 不设地址规则（仅官方 id）。
4. **候选资格**：候选 = 在 `providerCandidates` 中 ∧ 当前 `configProviders` 中不存在同 `sourceProviderId` 的任意实例（含损坏实例）∧ 匹配到唯一方案；顺序沿用候选表顺序（按通道 id 字典序）。
5. **创建与失败**：弹窗确认后按候选顺序逐个调用现有 `POST /instances`（`{ sourceProviderId, kind }`，host 生成 id / 缺省名 / 默认阈值），不新增批量接口；创建期间禁用复选框与按钮并显示「添加中…」；每次打开弹窗前先 `reload()` 刷新状态；创建后本地记录成功 `providerId` 并立即从当前弹窗候选剔除（不依赖 reload 成功），再 `reload()` 同步；全部成功后关闭弹窗；部分失败时失败项保留在弹窗中并展示告警（可重试）；全部失败时实例列表不变并展示失败提示；`reload()` 失败沿用既有 `instanceReloadFailed` 提示口径，不回滚已创建实例，本地剔除仍防止重复提交。
6. **组件边界**：新增 host `quick-add.ts` 纯模块与 client `quick-add-dialog.tsx` / `quick-add-dialog.module.css`；`settings-card.tsx` 只做入口按钮、弹窗开关与顺序创建编排；`protocol.ts` / `domain.ts` / `api.ts` / `store.ts` 只搬运新字段；`i18n/index.ts` 补 `KEY` 与中英文字典；宿主 `Checkbox` 需在 `tests/stubs/ui-primitives.ts` 补忠实替身。
7. **UI 交付**：SC-1 成本面板设置卡实例区（含快速添加入口）、SC-2 快速添加弹窗（默认 / 空 / 加载中 / 错误）；稿面与 `ui-design.md` 经 Open Design MCP 更新与写入，屏 ID 与覆盖矩阵在 `requirements.md` / `ui-design.md` 两边对齐。

### 7.4 风险与待核实项

- `opencode-go` 两个官方端点的响应形状是否同构仍未实测（既有 `20261123` 已知未验证项）；本设计按既有方案适配器处理，不新增探测。
- 官方通道按官方身份匹配、不读取地址：通道地址被环境变量或配置改写时不改变匹配；每次打开弹窗前先等待一次 `/state` 刷新（用户已接受先刷新状态）。
- 未完成的相邻 spec `20261219-config-page-panel-refine` 与本次共享设置卡组件 / CSS / 测试文件面，实施顺序需协调或先行收口。
- Open Design 稿面（SC-1 / SC-2）与 `ui-design.md` 必须先于 `design.md` 生成并批准；`design-dispatch` 装订的验收口径（渲染截图、状态齐备、无字面量值）需在稿面任务中执行。
