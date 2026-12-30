# Brief: 20261228-cost-panel-quick-add

## Problem

cost-panel 新增实例时要手选两级：先选一个 DSH 已配置的通道（Model Provider），再选一个读数方案（余额获取方案）。读数方案目前一律不预填、不推断，用户得自己记住每家通道对应哪套方案；官方通道和直连官方地址的自定义通道本可以确定匹配，却每次都要手动选一遍，选错还会表现为读数失败。

## Current State

- 新增实例只有手动弹窗 `AddProviderDialog`（`packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx`）：两级下拉，读数方案明确「一律手选、不按通道推断、不按通道收窄」（`20261123-cost-panel-channel-members` 的既定口径）；第一级候选来自 `/state` 的 `providerCandidates`（`{ providerId, label }[]`，已按凭据可解析过滤，账号类与 Open Design 特例在候选内）。
- 实例写入口为单条 `POST /instances`（host 生成 id、自动补默认名、单条落盘），`sourceProviderId` 与 `kind` 创建后不可改；已有实例已持久化 `kind`，无迁移需求。
- 发现快照 `activeChannels` 已含每个通道的 `id` / `baseUrl` / `account`，由 `/state` 原样下发；但 client store 目前未搬运 `activeChannels`，且「建议方案」没有计算点。`/state` 里 `providerCandidates` 与 `activeChannels` 出自同一份发现快照。
- 已知官方端点事实（仓内可查）：`deepseek` 取 `https://api.deepseek.com` origin（配置默认 `/anthropic`）；`openrouter` 默认 `https://openrouter.ai/api/v1`；`command-code` 推理地址 `https://api.commandcode.ai/provider/v1`（计费走固定根）；`opencode-go` 无端点常量，`20261123` 调研记录过 `https://opencode.ai/zen/go/v1` 与 `https://opencode.ai/inference/go/v1`（响应形状是否同构未实测）；`open-design` 端点与凭据只来自本机 AMR 档案，与通道 `baseUrl` 无关；`deepseek-account` 走宿主账号服务，读数不使用方案与端点。
- 项目启用 UI 设计门（`.kiro/settings/rules/ui-design-gate.md` 存在）：新增设置卡按钮与弹窗属于屏级界面结构变化，需先判定 `ui_design.required` 并走 Open Design 出稿。
- 相邻 spec `20261219-config-page-panel-refine` 处于 `tasks-generated` 未完成，触碰 `settings-card` 组件 / CSS / 测试，与本功能存在文件面重叠（业务范围不同）。

## Desired Outcome

- 保留现有手动添加流程不变（两个下拉、不预填、不推断，历史配置与实例照旧）。
- 在设置卡实例区新增「快速添加」入口：点击后自动列出可确定匹配的候选——「当前已发现的通道 ∩ 尚无实例 ∩ 能确定匹配到读数方案」，每条显示通道名与匹配到的方案；列表默认全选、可取消勾选，用户点一次确认后创建选中的实例并刷新；没有可添加项时给出空态提示并引导手动添加。
- 匹配只在确定时命中，且由 host 一处计算：
  1. 官方通道 id 白名单：`deepseek-official` / `deepseek-account` → `deepseek`，`opencode-go` → `opencode-go`，`openrouter` → `openrouter`，`command-code` → `command-code`，`open-design` → `open-design`；官方通道若配置了非官方 `baseUrl`（被改到网关 / 中转），不参与快速添加。
  2. 自定义通道：`baseUrl` 规范化后精确命中已登记的官方端点规则（主机 + 路径形态，不做包含 / 前缀匹配）才匹配；`open-design` 不按 `baseUrl` 匹配（只认官方 id）；空地址、命中多个、未知地址一律不参与快速添加。
- 不参与快速添加的通道（中转 / 自建网关、改过地址的官方通道、歧义或空地址等）留给用户走手动添加入口；不新增「自动探测中转额度」能力。
- 快速添加创建的实例与手动创建同库同形（`sourceProviderId`、`kind`、默认名称、默认阈值），`kind` 照常落库；已有实例不做迁移或改写。

## Approach

**路径 C：新建单份 spec。** 交互选方案 A（弹窗列表确认式）：「快速添加」弹窗展示 host 算好的建议列表（默认全选可取消），一次确认创建选中项。匹配逻辑放 host 一处（纯函数 + 显式常量表），`/state` 下发可选的建议字段，client 只展示与编排创建，不复制规则表。创建沿用现有单条 `POST /instances` 顺序执行（不新增批量接口），完成后统一 `reload()` 一次；部分失败需可观测反馈。UI 新增弹窗与入口按 UI 设计门流程出稿。

## Scope

- **In**：
  - host 侧匹配模块：官方通道 id 白名单、官方端点规则表、`baseUrl` 规范化与精确匹配、候选资格判定（已发现 ∩ 有凭据候选 ∩ 尚无实例）、官方 id 但地址被改写的排除规则。
  - `/state` 建议列表字段（`protocol.ts` / `domain.ts` 与 host `state` 路由组装）；client `api` / `store` 搬运与归一。
  - 设置卡「快速添加」按钮、扫描结果弹窗（多选列表、全选/取消、空态）、确认创建流程、i18n 双语文案、样式。
  - 相关 host / client 测试、`README` / `docs/limits/cost-panel.md` 中受影响口径收口。
  - UI 设计门要求的 `ui-design.md` 与 Open Design 正式屏（按门规则执行）。
- **Out**：
  - 改动或删除现有手动添加流程、手动弹窗的「不预填」语义。
  - 自动识别中转 / 自建网关、通用端点协议探测、按名字归族。
  - 自动创建（无确认）、对已有实例的迁移 / 自动补建 / 改 kind。
  - 新增批量创建接口或原子批量落盘语义；改动凭据发现、存储领域、余额适配器与计费端点规则。
  - 改写既有已收口 spec 的产物。

## Boundary Candidates

- host 匹配与资格判定：白名单、端点规则表、`baseUrl` 规范化、排除规则、建议列表形状。
- host 下发面与 client 状态：`/state` 可选字段、`api.ts` / `store.ts` 的字段归一与刷新时机。
- client 快速添加 UI 与创建编排：入口按钮、弹窗、多选交互、顺序创建与部分失败处理、i18n 与样式。
- 验证与收口：host / client 测试、UI 门与设计稿、README / limits 口径、相邻 spec 文件面协调。

## Out of Boundary

- 手动弹窗内的自动预填或任何「猜测读数方案」行为。
- 任意通道 × 方案的兼容性校验（手动添加仍允许任意组合）。
- 为自定义中转提供额度读数能力（既有已知限制不变，不在此扩大）。
- 凭据输入 / 管理面、provider 配置写面、余额刷新调度、会话用量工具。

## Upstream / Downstream

- **Upstream**：`harness-providers` 发现快照（通道 id / baseUrl / 账号标记）、`state` 路由的候选与 `activeChannels`、`POST /instances` 创建接口、宿主 `Modal` / `Button` 与共享 `Select`、UI 设计门与 Open Design 流程。
- **Downstream**：后续新增读数方案或官方端点时需在端点规则表 / 白名单登记一行；未来若扩展其它自动识别能力须复用同一匹配模块，不在 client 另写一套。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261123-cost-panel-channel-members`（通道与方案正交、手动读数方案不推断——本功能作为独立快速添加入口，不改该口径）、`20261124-cost-panel-billing-endpoint`（计费端点来源规则不变）、`20261216-cost-panel-provider-credentials`（发现与凭据读取面不变）、`20261216-cost-panel-storage-domain`（存储与实例 schema 不变）；以上均为 `implementation-complete`，其产物不改写。`20261219-config-page-panel-refine`（`tasks-generated`，未完成）与本次共享设置卡组件 / CSS / 测试文件面，实施顺序需协调避免冲突。

## Constraints

- 规格产物只由 `/kiro-spec-*` 生成；目录 `20261228-cost-panel-quick-add`，`brief.md` 标题与目录名逐字一致。
- 匹配逻辑只在 host 一处计算；client 不维护副本规则；建议字段为可选新增，旧 host 缺席时不影响现有界面。
- `open-design` 只按官方 id 匹配，永不按 `baseUrl` 匹配；账号通道只按官方 id；官方通道 `baseUrl` 被改写（非官方端点）时不参与快速添加；`opencode-go` 官方端点事实需在 design / research 阶段核实（仓内仅有 `20261123` 调研记录的两条路径），只登记已核实的官方端点，不用猜测或模糊匹配。
- 复用现有 `POST /instances`，不新增批量接口；顺序创建需处理部分失败（已创建 / 失败可观测），完成后 reload 一次。
- 已存在的界面/测试约束：`settings.spec.tsx` 对列表末位 `data-instance-add` 与空态 DOM 顺序有断言，新增入口需同步调整断言；`tests/stubs/ui-primitives.ts` 未镜像 `Checkbox`（采用复选框需补替身或使用宿主已镜像控件）；`settings-card.module.css` 有 `css.*` / `LAYOUT_CLASSES` 白名单与 token 约束，新弹窗宜独立 module.css。
- UI 设计门：`.kiro/settings/rules/ui-design-gate.md` 存在，新增弹窗与入口预计 `ui_design.required = true`，在 requirements 阶段正式判定；设计稿经 Open Design 生成，不手写 HTML。
- 无新增第三方依赖；不推远端（非部署不推）；PR 一律 merge commit；验收/门禁命令输出 ≤40 行且带退出码。
