# Brief: 20261114-cost-panel-config-providers

## Problem

cost-panel 现在按 provider 固定出卡：DeepSeek、OpenCode Go、Command Code、Open Design、OpenRouter 各一张，一个 provider 只对应一份凭据与一组阈值。用户在同一家（OpenCode Go）上有多个模型与多份订阅，而 DSH 同一个 provider 只能配一份凭据——第二份订阅的额度读不到，也无法按订阅分别设阈值。Sidebar 常驻信息是「整卡 + 全 provider 浮层」，一屏只放得下一条，信息密度不足。

## Current State

- `packages/dsh-cost-panel` v0.7.0。取数面是 `src/behaviors/balance/` 下的 adapter（`deepseek` / `openrouter` / `opencode-go` / `command-code` / `open-design`）+ `registry.ts`；契约是 `(ctx: AdapterContext) => Promise<BalanceView>`，失败经 `toFailure()` 归一，永不抛错。
- 凭据解析在 `src/behaviors/credentials.ts`：显式 `providers[p].apiKey` → 路由发现 `apiKeyEnv` → AMR 配置（`src/behaviors/amr-config.ts`）。整条链按 provider id 单份取，没有「同一 provider 多份」的表示。
- 设置面：`src/client/components/settings/cost-panel-settings-card.tsx` 与 `provider-panel.tsx` 按 `PANEL_PROVIDERS` 枚举渲染固定卡；`pricing-table.ts` 提供每家预设。
- 显示面：`src/client/components/panels/balance-footer-card.tsx`（常驻卡）、`balance-row.tsx`、`hover-group.tsx`（浮层）、`view.ts`、`tokens.ts`；数据经 `src/client/behaviors/store.ts` 与 `api.ts`。
- 刷新链：`src/behaviors/balance-scheduler.ts` + `balance-cache.ts`，定时与手动两条触发已在。
- Figma：`02 · 插件 cost-panel` 页有 `02.1 · 配置项页面`（四变体，`dialog` → `card/cost-panel` → 5 张 `provider-card/*`）与 `02.2 · 显示组件`（`card/balance` + `popover/providers`），全部是「固定 provider 列表」形态。
- 只读工具 `session_usage` 与 `opencode_go_quota` 已注册；本 spec 不改工具面（归 `20261114-cost-panel-quota-router`）。

## Desired Outcome

1. 设置卡出现「新增」按钮，点击弹窗：先选一个已在 DSH 模型里配置好的 provider，再选该 Config Provider 的额度类型（DeepSeek / OpenRouter / OpenCode / OpenCode Go / Open Design Go / Command Code），生成一张具名的实例卡。
2. 同一 DSH provider 可挂多张 Config Provider 实例卡，每实例独立凭据与阈值；新增按钮是增加入口，不再是「自动对齐到当前 provider」。
3. 源 provider 被删除后实例卡保留并显示「已损坏」：不可编辑内部内容，只能删除或修复（重新指向有效 provider）。
4. Sidebar 常驻改为小卡片：内部一排两列，每格一个实例的 provider 名与额度结果；点击出弹窗，显示该实例的全部配置。

## Approach

- 引入「Config Provider 实例」作为新的配置实体：`{ id, label, sourceProviderId, kind, credentialRef, thresholds }`，值面落 `src/shared/config.ts`，schema 落 `src/behaviors/config.ts`（`R-1-HS-CFG-1`）。
- 旧配置（按 provider 单份）在加载时迁移成实例数组；无旧值时给空数组，不做隐式补位（`R-1-HS-CFG-5`：默认值只落 schema `default`）。
- 凭据解析链改为按实例解析：`resolveCredentials(instance)` 复用现有三级链，`credentialRef` 指向该实例自己的凭据键。
- 设置卡改「实例列表 + 新增弹窗 + 实例卡」三段；实例卡沿用既有卡壳与行项控件，不新造控件。
- 显示面改「两列小卡片 + 详情弹窗」：每格只放 provider 名与额度结论，弹窗复用实例卡的完整配置。
- 原型先行：Design 阶段把上述界面在 Figma `02 · 插件 cost-panel` 页画成四变体，实现阶段按原型落码。

## Scope

- **In**：Config Provider 数据模型与迁移；按实例的凭据解析装配；设置卡新增按钮、选择弹窗、实例卡、损坏态、删除与修复；Sidebar 两列小卡片与详情弹窗；Figma `02.1` / `02.2` 重画与 `02.3`（损坏态补充板，按需）；`src/client/i18n` 文案；版本 lockstep 五处与 `docs/limits/cost-panel.md`。
- **Out**：优先级列表、闲时/忙时、阈值模式、替换 `opencode_go_quota`（归 `20261114-cost-panel-quota-router`）；adapter 取数与错误分级；历史曲线、低额告警、额度缓存。

## Boundary Candidates

- 数据模型与迁移：schema、值面、旧值兼容。
- 凭据解析装配：实例 → 凭据三级链。
- 设置卡 UI：新增/弹窗/实例卡/损坏态。
- 显示面 UI：两列卡片 + 详情弹窗。
- Figma 原型：`02.1` / `02.2` / `02.3` 的画板与节点。

## Out of Boundary

- 不接管 DSH 的 credentials 服务；不把任何凭据写进设置卡、日志或错误响应（`R-1-HS-CFG-6`）。
- 不做 provider 白名单硬编码，实例差异一律由 `kind` 决定。
- 不新增第三方依赖（`R-1-CM-RT-9`）。

## Upstream / Downstream

- **Upstream**：v0.7.0 的 `AdapterContext` / `BalanceView` / `getJson`；`20261113-cost-panel-usage-channels` 落地的 Command Code 与 Open Design 两条通道。
- **Downstream**：`20261114-cost-panel-quota-router` 消费实例与阈值做优先级路由；ui-plus 若挂额度徽章可复用同一份 `BalanceView`。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261113-cost-panel-usage-channels`（adapter/registry 只读复用，本 spec 不改取数与错误分级）；`20261114-cost-panel-quota-router`（共享 Config Provider 契约，拆分依据见 roadmap 阶段 4）。

## Constraints

- `R-1-HS-CFG-1`（schema 落 `behaviors/config.ts`、值面留 `shared/config.ts`）、`R-1-HS-CFG-5`（默认值真源只在 schema `default`）、`R-1-HS-CFG-6`（凭据不进日志、错误响应与明文落盘）。
- `R-1-CM-TYPE-6`（浏览器侧不得 import Node 侧）；`R-1-CM-RT-9`（不新增依赖）；`R-2-CM-DEP-2`（版本 lockstep 五处）；`R-1-CM-TEST-1`（`tests/` 镜像 `src/`）。
- `R-2-CM-DEGRADE-1/2/3`（可选能力缺失降级不抛错、每条降级路径要有 spec、降级不得伪造数据）——「源 provider 已删」的损坏态属于其中一条。
- `R-2-CL-FIGMA-*`（`docs/standards/2-client-Figma设计稿.md`）：四变体排布、Section 分区、命名与 §7.8 侧栏配方；文案取自 `src/client/i18n` 的 `zh` 字典。
- **原型硬约束**：Design 阶段必须完成原型定稿并落 Figma `02 · 插件 cost-panel` 页（`02.1` 配置项页面 / `02.2` 显示组件 / 按需 `02.3` 边界与备注），`design.md` 增「界面原型」节列出画板清单、节点命名与落点；实现阶段只按原型落码，不改形态。
