# Brief: 20261114-cost-panel-quota-router

## Problem

`opencode_go_quota` 是只读工具，口径固定为 opencode-go 一家、三窗口阈值判定（rolling / weekly / monthly，默认 20/10/10）。它回答不了两个问题：多家多实例并存时「此刻该用哪一档模型」，以及 DeepSeek 这类闲时/忙时不同计价的模型「现在算不算便宜档」。用户还需要在「额度到阈值就停」与「真的不可用才停」两种停用口径之间切换，目前都不存在。

## Current State

- 只读工具两个：`session_usage` 与 `opencode_go_quota`（README 口径）。后者判定纯函数在 `src/behaviors/quota.ts`，阈值三窗口初值取 schema 缺省 20/10/10，注册与 schema 白名单测试在 `tests/tools/opencode-go-quota.spec.ts`。
- `opencode_go_quota` 的阈值是 opencode-go 专属：`tests/client/components/settings/settings.spec.tsx` 已钉死「P3 quota 三行仅 opencode-go」，其余 provider 不出现该组。
- 刷新链已具备：`src/behaviors/balance-scheduler.ts`（定时）+ `balance-cache.ts`（缓存）+ client 侧手动刷新（`src/client/behaviors/api.ts`）。
- Config Provider 实例、每实例凭据与阈值由 `20261114-cost-panel-config-providers` 引入；本 spec 消费该契约，不重新定义。
- 模型面：DSH provider 与模型的对应关系在 `src/behaviors/harness-providers.ts`；思考等级来自模型能力声明，本仓不另立枚举。

## Desired Outcome

1. 删除 `opencode_go_quota` 工具及其 opencode-go 专属阈值组，替换为「额度路由」能力。
2. 新增优先级列表：每条 = Config Provider + Model + 思考等级；模型有闲时/忙时之分时，条目可声明只用于闲时、只用于忙时、或两者兼用。
3. 每实例两档限制模式：阈值限制（到达阈值即视为不可用）与不可用限制（实际不可用才停用）。命中限制的实例在路由中跳过，落到下一优先级。
4. 路由列表每行显示「此刻是否可用」，随 cost-panel 的定时刷新与手动刷新一起变动。
5. 路由结果常驻内存，由一个 Tool 暴露给模型（替代原 `opencode_go_quota` 的取用入口）。

## Approach

- 路由条目的数据模型随 Config Provider 落同一份 schema；判断函数是纯函数（输入：实例额度快照 + 条目声明 + 当前时刻，输出：可用/跳过与原因），与 `quota.ts` 现有的纯函数风格一致。
- 闲时/忙时用「变体」表达：条目带 `window` 声明（`offpeak` / `peak` / `both`），判断时按当前时刻落峰谷表；峰谷时刻表落 `src/shared/`，不进 `behaviors/` 的网络面。
- 两档限制模式是每实例字段，默认沿用现有阈值语义（阈值限制）；「不可用限制」只在快照明确报不可用时才跳过（`R-2-CM-DEGRADE-3`：降级不得伪造数据，快照缺失不等于不可用）。
- 常驻内存：路由结果写进程内单例（host 侧），由新 Tool 读取；Tool 只投影结论与原因，不返回凭据。
- 原 `opencode_go_quota` 的删除是破坏性变更：先让新 Tool 覆盖同一信息面，再删旧注册、旧 schema 与旧测试；`docs/limits/cost-panel.md` 登记迁移说明。
- Figma：`02.1` 增「优先级列表」原型区（条目行、可用态、跳过原因），四变体齐备。

## Scope

- **In**：路由条目模型与峰谷判定纯函数；两档限制模式；内存态与刷新订阅；新 Tool 的注册、schema 与契约测试；删除 `opencode_go_quota`（含其设置组、测试与 README 口径）；`docs/limits/cost-panel.md`；Figma `02.1` 优先级列表原型；版本 lockstep 五处。
- **Out**：不重新定义 Config Provider 实例与凭据（归 `20261114-cost-panel-config-providers`）；不改 adapter 取数；不做自动切换执行（本 spec 只回答「该用哪个」，不代用户切换模型）；不做历史曲线与告警。

## Boundary Candidates

- 路由模型与峰谷判定：纯函数 + 表驱动测试。
- 限制模式：实例字段与跳过判据。
- 内存态与刷新：与 `balance-scheduler` / `balance-cache` 的订阅关系。
- Tool 面：新工具名、schema、投影字段、旧工具下线。
- Figma 原型：`02.1` 内的优先级列表区。

## Out of Boundary

- 不自动改写 DSH 的模型路由或会话设置；只输出判定。
- 不把凭据、请求头或完整响应写进 Tool 输出与日志（`R-1-HS-CFG-6`）。
- 不新增第三方依赖（`R-1-CM-RT-9`）。

## Upstream / Downstream

- **Upstream**：`20261114-cost-panel-config-providers` 的 Config Provider 实例、凭据与阈值；`src/behaviors/balance-scheduler.ts` / `balance-cache.ts` 的刷新链；`src/behaviors/quota.ts` 的现有判定风格。
- **Downstream**：模型侧改由新 Tool 取「此刻该用哪档」；后续若做自动降级/路由切换，复用同一份判定结果。

## Existing Spec Touchpoints

- **Extends**：无（`opencode_go_quota` 的阈值组被本 spec 显式删除，属破坏性替换，不是扩展）。
- **Adjacent**：`20261114-cost-panel-config-providers`（依赖其实例与阈值）；`20261113-cost-panel-usage-channels`（adapter 只读复用）。

## Constraints

- `R-1-HS-CFG-1` / `R-1-HS-CFG-5` / `R-1-HS-CFG-6`（配置落点与凭据保密）。
- `R-1-CM-TYPE-6`（浏览器侧不得 import Node 侧——路由判定与内存态落 host 侧）；`R-1-CM-RT-9`；`R-2-CM-DEP-2`（版本 lockstep 五处）；`R-1-CM-TEST-1`。
- `R-2-CM-DEGRADE-1/2/3`（降级不抛错、每条路径有 spec、不伪造数据）——快照缺失与实例不可用必须给出不同原因，不得混为一谈。
- 删除 `opencode_go_quota` 属破坏性变更：`docs/limits/cost-panel.md` 与包 `README.md` 的「两个只读工具」口径要同步改写，不留旧名。
- `R-2-CL-FIGMA-*`：优先级列表原型按该标准四变体与命名落 `02.1`；文案取自 `src/client/i18n` 的 `zh` 字典。
- **原型硬约束**：Design 阶段完成优先级列表原型定稿并落 Figma `02 · 插件 cost-panel` 页，`design.md` 增「界面原型」节列出画板清单、节点命名与落点；实现阶段按原型落码。
