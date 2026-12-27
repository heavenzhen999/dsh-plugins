# Brief: 20261113-cost-panel-usage-channels

## Problem

用户在 Command Code 与 Open Design（Go 套餐）上有额度，但 `dsh-cost-panel` 读不到，只能开网页控制台看还剩多少。面板已有 opencode-go 的 percent 通道，缺的是这两家的取数实现。

## Current State

- `packages/dsh-cost-panel` v0.6.0。适配器契约是 `(ctx: AdapterContext) => Promise<BalanceView>`，永不抛错，失败经 `toFailure()` 归一；`getJson(url, {apiKey, timeoutMs, fetchImpl})` 已覆盖 Bearer + 超时 + 错误分级。
- `opencode-go.ts`（88 行）是同构样板：单次 GET、逐窗解析、非法/缺失窗口不写该键、三窗全空才降级 `failureView('no-usage-windows')`；client 侧 `windowLines` 用 `WINDOW_ORDER.flatMap`，缺窗直接跳过。**新增通道不需要改 client**。
- 凭据解析链只有两级：`providers[p].apiKey` 显式值，或 DSH 路由发现 `apiKeyEnv` ref；没有「读本地文件取 secret」的先例。
- `~/.amr/config.json` 的 `controlKey` 与 `apiUrl` 目前无任何落点；`src/shared/` 零 `node:*` 导入，面隔离要求 `~/.amr` 读取只能落 `src/behaviors/`。
- 调研报告 `历史计划文档`：Open Design 已用真实账号真机验证（两次 Bearer GET），Command Code 契约由三家独立实现互证但**未真机验证**。

## Desired Outcome

面板出现两条新通道：Command Code 显示 5h 与周两个窗口，Open Design 显示 5h 与周两个窗口；无凭据时降级为 `no-credentials` 而不是报错，也不发任何网络请求。全程不新增第三方依赖。

## Approach

- 两个 percent 通道，各自一个 adapter 文件，整段复用 `opencode-go.ts` 的「逐窗省略 + 主维度回填」结构。
- **Command Code**：走既有凭据解析链（用户在设置卡显式配 `user_…` key）。baseUrl 定为 `https://api.commandcode.ai/alpha/billing`，请求 `/credits`；`windowLimits.fiveHour` → `rolling`、`weekly` → `weekly`；`usedPercent = used / cap × 100`，`cap <= 0` 判该窗无效；外层 `{data: …}` 信封要能解开；月窗**省略**（D1）。
- **Open Design**：`src/behaviors/` 新增 AMR 配置读取模块（`AMR_HOME` 默认 `~/.amr`，取 `profiles.prod.{apiUrl, controlKey}`，多条 profile 且无 `prod` 判 `no-credentials`），作为凭据解析链的第三个来源，挂进 `createCredentialResolver`。两次 GET：`{apiUrl}/api/v1/workspaces/current` → `{apiUrl}/api/v1/workspaces/{id}/billing/funding-check`。按 `durationSeconds` 认窗（`18000` → `rolling`、`604800` → `weekly`），不看数组顺序；credits 是十进制字符串，按整数解析，`limitCredits <= 0` 判该窗无效；两次响应的 `workspaceId` 不相等判 `error`；月窗**恒省略**、`currency` 为 `null`、不显示 `balanceUsd`（D2）。
- 不加 `*_quota` 只读工具（D3）；registry 注册两行；`provider-panel.tsx` 里 `id === 'opencode-go'` 的低额阈值特判改为按 `ChannelSpec.kind` 判定，否则新 percent 家拿不到同一段展示。

## Scope

- **In**：两个 adapter 与测试；AMR 配置读取模块与测试；registry / 凭据解析装配；`PanelProviderId` / `PANEL_PROVIDERS` / `PROVIDER_LABELS` 与设置卡 provider 行；`pricing-table` 的 preset 条目（如该表强制要求）；文档（README「三家」口径改写、`docs/limits/cost-panel.md` 登记两条私有端点风险与未验证事实）；版本 lockstep 五处。
- **Out**：Command Code 真机验证（本机无 key，作为已知限制登记）；`balanceUsd` 展示；`*_quota` 只读工具；不改 client 渲染与降级口径；不改 opencode-go。

## Boundary Candidates

- adapter 层：两家各自的请求/解析/错误分级。
- 凭据来源层：AMR 配置读取模块 + resolver 装配点。
- 注册与展示面：registry、类型枚举、设置卡行、`provider-panel` 的特判改为按 kind。

## Out of Boundary

- 不接管 DSH 的 credentials 服务，不把 `controlKey` 写进设置卡或日志。
- 不做额度缓存、不做历史曲线、不做低额告警。
- 不按 provider 白名单硬编码展示差异（只按 `kind`）。

## Upstream / Downstream

- **Upstream**：`packages/dsh-cost-panel` v0.6.0 的 `AdapterContext` / `BalanceView` / `getJson`；`历史计划文档` 的契约与真机响应。
- **Downstream**：后续新增 provider 通道可复用「`behaviors/` 读本地配置文件作凭据来源」这条先例；ui-plus 将来若要挂额度徽章，复用同一份 `BalanceView`。

## Existing Spec Touchpoints

- **Extends**：无（cost-panel 尚无 spec）。
- **Adjacent**：`docs/limits/cost-panel.md` 需续写已知限制；`20261113-ui-plus-session-info` 不共享源码面。

## Constraints

- `R-1-HS-CFG-1`（schema 落 `behaviors/config.ts`、值面留 `shared/config.ts`）、`R-1-HS-CFG-5`（默认值真源只在 schema `default`）、`R-1-HS-CFG-6`（凭据不得进日志、错误响应与明文落盘）。
- `R-1-CM-TYPE-6`（浏览器侧不得 import Node 侧）——决定 `~/.amr` 读取只能落 `behaviors/`。
- `R-1-CM-RT-9`（不新增依赖）、`R-2-CM-DEP-2`（版本 lockstep 五处）、`R-1-CM-TEST-1`（`tests/` 镜像 `src/`）。
- `R-2-CM-DEGRADE-1/2/3`（可选能力缺失降级不抛错、每条降级路径要有 spec、降级不得伪造数据）——对应「缺窗省略键」与 `no-credentials`。
- 私有端点改名即断，必须登记为已知限制，不承诺稳定性。
