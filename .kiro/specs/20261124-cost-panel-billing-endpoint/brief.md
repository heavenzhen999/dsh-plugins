# Brief: 20261124-cost-panel-billing-endpoint

## Problem

成本面板有三家实例的读数恒失败（真机 `/state` 的原因码：Open Design `http-404`、Command Code `http-404`、OpenRouter `no-endpoint`），用户看不到额度，且界面上只有一句「读取失败」，看不出是地址错。

根因不是网络、不是凭据、也不是响应解析，而是**把「推理端点」当成了「计费端点」**：v0.11.0 之后，每条通道的端点只取 DSH 模型配置里的 `baseURL`（模型推理用的 OpenAI 兼容地址），适配器在其后拼接各家的计费相对路径。计费与推理同域的三家（DeepSeek 的 `{origin}/user/balance`、OpenCode Go 与 opencode-go-2 的 `*/go/v1/usage`）因此正常；计费在另一个主机或路径的两家恒 404；没配 `baseURL` 的一家根本没有端点可用。

## Current State

- `20261123-cost-panel-channel-members` 已实现并随 v0.11.0 发版（tasks 26/26、`task-back/` 36 份回执）。它把端点收窄为「唯一来源 = 通道」（`design.md:177` 删掉 AMR 档案 `apiUrl` 与内建默认地址的回落；`design.md:278` 缺端点即 `null`、不回落），并把读数方案改为用户在新增弹窗里手选（需求 2.6、3.1）。
- 现状因此是**按设计发生**：三家读不出不是实现缺陷，是这套设计没有「计费端点」这个概念。
- 凭据侧已有一处不对称特判：`open-design` 的 key 只取 AMR `profiles.prod.controlKey`（`credentials.ts` 的 `amrOnly`），而端点取 `amr-link` 网关通道 —— 地址与钥匙来源错位（上一轮「恒 401」修的是钥匙，地址没跟着换）。
- 真实计费端点已在本仓登记并实测（`docs/limits/cost-panel.md:15`）：Command Code `https://api.commandcode.ai/alpha/billing`、Open Design `https://amr-api.open-design.ai`；本机 `~/.amr/config.json` 的 `profiles.prod.apiUrl` 即后者。未鉴权探测可区分「路由不存在」与「只缺鉴权」：错地址 404、正确地址 401。
- OpenRouter 的计费路径 `https://openrouter.ai/api/v1/credits` 与推理基址同根，但该 provider 在 DSH 配置里没有 `baseURL`，面板读不到端点就早返回失败。

## Desired Outcome

- 三家各自能读出数，且用户不需要为任何一家手工填写地址。
- 端点与凭据成对取自同一来源：同一家的地址与钥匙来自同一处登记，结构上不再出现「A 家的钥匙敲 B 家的门」。
- 计费与推理同域的几家行为与今天完全一致（零回归）。

## Approach

按方案声明端点来源（五条分派规则，落在端点解析的单点上；适配器不改）：

| 读数方案 | 计费端点来源 | 与今天的差异 |
| --- | --- | --- |
| `deepseek` | 通道 `baseURL` 的 origin | 不变 |
| `opencode-go` | 通道 `baseURL`（`/usage` 同域） | 不变 |
| `openrouter` | 通道 `baseURL`；缺则回落官方默认 `https://openrouter.ai/api/v1` | 从「无端点即失败」改为可读 |
| `command-code` | 常量 `https://api.commandcode.ai/alpha/billing` | 从 404 改为可读 |
| `open-design` | AMR 档案 `profiles.prod.apiUrl`（与 `controlKey` 同源）；档案不可用则无可用端点 | 从 404 改为可读，且与钥匙同源 |

`20261123` 设计里「端点唯一来源 = 通道」的前提由本 spec 的 design 显式取代（在 Overrides 表声明），其需求 2.6 / 3.1（手选方案、不按通道名推断方案）不变。

## Scope

- **In**：端点解析单点（读完数方案与通道，产出计费根）；`open-design` 恢复读 AMR `apiUrl`（复用既有 `amr-config.ts` 的 `readAmrProfile`，不新增 `node:fs` 面）；`openrouter` 缺 `baseURL` 时的官方默认回落；三家的绑定与失败分级用例；`docs/limits/cost-panel.md` 端点表改写；版本 lockstep 五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`）。
- **Out**：不做端点协议自动识别（保留手选方案）；不做实例级「计费基址」字段（若未来出现「自建中转也要读」的需求，再以可选字段升级）；不改另外四家的字段映射与阈值语义；不在本轮把「无可用读法」从「读取失败」里拆成新状态（登记 `docs/todo/`）；不做历史曲线与告警；不动 `历史计划归档`。

## Boundary Candidates

- 端点解析（读数方案 + 通道 → 计费根）：本 spec 的核心接缝，全部改动集中于此。
- `open-design` 的 AMR 地址复用：只新增读取者，不改 `amr-config.ts` 的解析契约。
- `openrouter` 的默认回落：只在通道 `baseURL` 缺失时生效。
- 三家的失败分级与用例：错端点 404、缺端点、401 各自落到既有三态。
- `docs/limits` 端点表与版本 lockstep。

## Out of Boundary

- 凭据链（`credentials.ts` 的 `amrOnly` 特判保持原样，本 spec 不重写解析顺序）。
- 通道发现（`harness-providers.ts` 的 `activeChannels[].baseUrl` 读取契约不变）。
- client 渲染面三态与「读取失败」文案（`instance-quota.ts` 不动）。
- 实例契约与新增弹窗（`20261114-cost-panel-config-providers` 的 schema 不动）。

## Upstream / Downstream

- **Upstream**：`20261123-cost-panel-channel-members`（实例与端点契约、发现结果）、`20261113-cost-panel-usage-channels`（两家私有端点登记与解析器）、本机 `~/.amr/config.json`。
- **Downstream**：阈值路由与 `cost_route_pick`（三家读数恢复后重新可用）；未来「自建中转可读」的迭代。

## Existing Spec Touchpoints

- **Extends**：无。不改 `20261123` 的任何条款；其 `design.md:177` / `:278` 的「端点唯一来源」由本 spec 的 design 在 Overrides 表中显式取代，不留双口径。
- **Adjacent**：`20261114-cost-panel-config-providers`（实例 schema，只读不写）、`20261114-cost-panel-quota-router`（读数消费方，不反向改契约）。

## Constraints

- 无新增第三方依赖；端点规则是代码常量（登记的是端点形状，登记面不可消除）。
- Command Code 与 Open Design 的计费端点均为**私有端点**，无公开契约：上游改名或下线即断，本 spec 只保证「按登记地址取数、失败照常分级」，不承诺稳定性（沿用 `docs/limits/cost-panel.md:15` 登记）。
- **待核实（design 阶段第一件事）**：`openrouter` 在 DSH 侧不配 `baseURL` 时是否确实使用 `https://openrouter.ai/api/v1` 默认值。若 DSH 的默认值是别的地址，则改判为「无端点 → 无可用读法」，不做回落。
- 常量计费根意味着 `command-code` / `open-design` 指向自建中转的通道读不了官方账单（会把官方账单读成失败而不是造假数）；该限制登记进 `docs/limits/cost-panel.md`。
- 验收命令输出 ≤40 行 + 退出码；worktree 内首次开工先 `pnpm install --frozen-lockfile`；PR 一律 merge commit。
