---
STATUS: DONE
TASK: verify-design
RC: 0
EVIDENCE: task-back/verify-design.md
---

# verify-design · 20261113-cost-panel-usage-channels

范围：design.md 的 File Structure Plan / Architecture / Boundary Commitments 与 `db01769~1..HEAD`（= `7d6bcc8..e479298`，工作区 clean）的落地事实逐条对齐。代码批次 `db01769`（52 文件）、文档与版本批次 `e479298`（10 文件）合计 62 项变更；本报告把 26 项 spec 过程产物（`read-index.md` + `task-back/impl-*` + `review-*`）单列，不计入特性文件面。

结论摘要：**计划内未落地 0 项；计划外文件 11 项（6 项已在 spec 文本登记、5 项未登记）；新引入依赖违规 0 项（既有反向边 1 项）；Out of Boundary 越界命中 0 项；漂移 6 条（均为登记/表述级，无行为级违规）。**

## 文件结构对照

依据：design 111-163（File Structure Plan）、design 542-568（Testing Strategy 指定了实际测试面）。

### A1 计划内已落地（19 项）

| design 位置 | 计划项 | 落地 |
| --- | --- | --- |
| 119-120 | `src/shared/types.ts`、`src/shared/config.ts` | M，两键 + `PROVIDER_KINDS` + 五键默认值 |
| 123 | `src/behaviors/amr-config.ts`（新，唯一 `node:fs` 落点） | A，140 行；`node:fs`/`node:os`/`node:path` 三内建 |
| 124 | `src/behaviors/credentials.ts` | M，第三级 + `CredentialSource` 扩 `'amr-profile'` + `amrProfile?` 注入缝 |
| 125 | `src/behaviors/config.ts` | M，schema 五键 + `defaultRow` 五行 |
| 126 | `src/behaviors/pricing-table.ts` | M，`PricedProviderId = Extract<…>`，`PROVIDER_PRESETS` 仍 3 条 |
| 128 | `src/behaviors/balance/registry.ts` | M，`CHANNELS`/`ADAPTERS` 各 +2，`kind: ProviderKind` 引用 `PROVIDER_KINDS` |
| 129 | `src/behaviors/balance/command-code.ts`（新） | A，117 行，单跳 `/credits` |
| 130 | `src/behaviors/balance/open-design.ts`（新） | A，228 行，两跳 + 端点三级回落 |
| 131 | `src/client/components/settings/provider-panel.tsx` | M，`isPercentChannel`；`isQuotaToolChannel` 单家保留 |
| 132 | `src/index.ts` | M，`amrProfile: () => readAmrProfile(process.env)` 一行装配 |
| 135 | `tests/behaviors/amr-config.spec.ts`（新） | A |
| 136 | `tests/behaviors/credential-chain.spec.ts` | M（含 `stubEnv('AMR_HOME')`） |
| 137 | `tests/behaviors/config.spec.ts` | M |
| 138 | `tests/behaviors/pricing-table.spec.ts` | M |
| 140 | `tests/behaviors/balance/command-code.spec.ts`（新） | A |
| 141 | `tests/behaviors/balance/open-design.spec.ts`（新） | A |
| 142 | `tests/behaviors/balance/balance.spec.ts` | M |
| 143 | `tests/client/components/settings/settings.spec.tsx` | M，按 `PERCENT_IDS`/`MONEY_IDS` 分组断言 |
| 162 | `README.md` + `docs/limits/cost-panel.md` + 版本五处 | 五处逐字 `0.7.0`（`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`README.md:3`、`docs/limits/cost-panel.md:3`） |

### A2 计划内未落地：**0 项**

design 目录树的 New/Modified 与 Testing Strategy 点名的测试面全部有落点；`BalanceView` / `WindowUsage` 按 design 155「不改」兑现（`shared/types.ts` diff 内仅一条注释提及 `percentByWindow`，无契约改动）；`adapter.ts` / `http.ts` 与 `git log` 零改动，印证 design 38「只消费不修改」。

### A3 计划外文件：11 项

| # | 文件 | 状态 | 变更性质 | spec 登记 |
| --- | --- | --- | --- | --- |
| 1 | `src/client/components/panels/view.ts` | M | `PROVIDER_COLORS` 键类型放宽为 `Readonly<Partial<Record<…>>>` | tasks 133 + `docs/todo/20261114-cost-panel-rail-colors.md` |
| 2 | `src/behaviors/harness-providers.ts` | M | `PANEL_DISCOVERY_ROUTES` 补两家空数组 + 注释 | tasks 134（归 4.2） |
| 3 | `tests/behaviors/scaffold.spec.ts` | M | `PANEL_PROVIDERS` 长度 3→5 | tasks 134（归 1.2） |
| 4 | `tests/behaviors/scheduler.spec.ts` | M | 五键夹具 + 断言参数化为 `PANEL_PROVIDERS` | design 556 |
| 5 | `tests/client/components/panels/panels.spec.tsx` | M | 新增「command-code 只有周窗 → 一行维度 + 标橙」 | design 561 |
| 6 | `docs/todo/20261114-cost-panel-rail-colors.md` | A | rail 圆标缺色登记（含位置/标准值/现状/影响/建议 + 回填后收回键类型） | tasks 133 |
| 7 | `src/client/components/settings/settings-model.ts` | M | 三处注释口径（`lowThresholdPercent` / `progress` / `warnThreshold`） | tasks 1.2 文字覆盖；**design 文件计划未列** |
| 8 | `tests/behaviors/apply.spec.ts` | M | 五键夹具 + `stubEnv('AMR_HOME', dir)` 隔断真实家目录 | **未登记** |
| 9 | `tests/behaviors/cache.spec.ts` | M | 五键夹具 | **未登记** |
| 10 | `tests/routes/index.spec.ts` | M | `members` 三家→五家、顺序断言 | **未登记**（design 57 隐含要求同步） |
| 11 | `tests/shared/types.spec.ts` | A | 69 行：`PANEL_PROVIDERS` 顺序 / `PROVIDER_LABELS` / `PROVIDER_KINDS` 真源断言 | **未登记** |

其中 8/9/10/11 属「扩键连带测试面」，性质与已登记者同构（夹具补行、断言改数），不改变任何生产契约；缺的是**登记**，不是**控制**。

## 架构与依赖方向

### 组件图逐边核对（design 77-91）

| design 边 | 实测 | 结论 |
| --- | --- | --- |
| `State → Scheduler → Registry` | `routes/state.ts`、`balance-scheduler.ts` 本批零改动 | 一致 |
| `Registry → KeyResolver → credentials` | `registry.ts` 调 `keyResolver`，`credentials.ts` 三级链 | 一致 |
| `Cred→Amr`、`Od→Amr`（两次读文件，design 195 刻意） | `credentials.ts:23` + `open-design.ts:23` 各自 import `readAmrProfile` | 一致 |
| `Registry → cc / Od` | `ADAPTERS` 两条映射 | 一致 |
| `Cc → Http`、`Od → Http` | 均 import `getJson`；`http.ts` 未改 | 一致 |
| `Client → Shared`、`Settings → Shared` | `provider-panel.tsx` 仅从 `shared/types.ts` 取 `PROVIDER_KINDS` | 一致 |

`amr-config.ts` 作为唯一 `~/.amr` 读点成立：全仓 `node:fs` 落点 4 处（`balance-cache.ts`、`harness-providers.ts`、`amr-config.ts`，以及 `open-design.ts` 仅**注释**提到 `node:fs`，无导入），其中读 AMR 的只有 `amr-config.ts`；`open-design.ts` 通过 `OpenDesignDeps.readProfile` 注入缝消费，符合「两个消费方都只调它，不各自解析文件」（design 96）。

### import 方向实测

- `src/behaviors/**` → `src/client/**`：0 处（`rg "from '.*client/" src/behaviors src/routes src/index.ts` 空）。
- `src/client/**` → `node:fs|node:path|node:os`：0 处（`R-1-CM-TYPE-6` 成立；`pnpm check:repo` 的 `imports` 段同款判据，design 566）。
- `src/client/**` 命中的 `../behaviors/` 全部是 `src/client/behaviors/`（浏览器侧 store/api），非 host 面，非违规。
- `src/shared/**` → `src/behaviors/**`：1 处，`src/shared/config.ts:40` 引 `DEFAULT_QUOTA_THRESHOLDS`。已核实为**既有**事实（`fc24718` 引入，本批零改动），且该文件头部自带「无循环」论证。design 49 的 `shared/ ← behaviors/` 是简化表述，未声明这一例外 → 见漂移 D5。
- 两家新适配器只依赖 `shared/types.ts` + `balance/adapter.ts` + `balance/http.ts` + `amr-config.ts`，未越层。

**新引入依赖违规：0。** 零第三方包（`package.json` diff 仅 `version` 一行，design 99 `R-1-CM-RT-9` 兑现）。

## 边界审计

### C1 Out of Boundary 五项：均未被触碰（越界命中 0）

| # | design 36-42 声明 | 核实方式 | 结论 |
| --- | --- | --- | --- |
| 1 | `AdapterContext` / `KeyResolver` / `getJson` / `BalanceView` 只消费不修改 | `git log db01769~1..HEAD -- adapter.ts http.ts` 空；`shared/types.ts` diff 无 `BalanceView`/`WindowUsage`/`percentByWindow` 契约行 | 未碰 |
| 2 | 客户端卡片版式、`cardTexts` 模板判据、locale 文案（不新增 key） | `src/client/components/panels/**` 仅 `view.ts` 注释+键类型；`locales.ts` 不在变更集；`panels/*.tsx` 零改动（只改测试） | 未碰 |
| 3 | DSH `credentials` / `settings` 服务不接管不写入 | `credentials.ts` diff 只加第三级**读**；无 `credentials.set` / `settings.update` 新增调用 | 未碰 |
| 4 | `pricing-table` token 价表不虚构 | `providerId: '` 计数 = 3；`PricedProviderId` 为三键 `Extract` | 未碰 |
| 5 | Open Code Go 三窗行为（含月窗展示） | `src/behaviors/balance/opencode-go.ts` 不在变更集；其月窗展示面 `cardTexts` 未改 | 未碰 |

补充：`src/tools/`、`src/commands/`、`src/behaviors/balance-scheduler.ts`、`src/routes/` 均零改动 —— 「为两家新增 `*_quota` 只读工具」未发生；`provider-panel.tsx` 反把剩余额度下限三行从 `isPercentChannel` 块中拆出，改由 `isQuotaToolChannel = id === 'opencode-go'` 单家门控（注释明写「其余通道没有对应工具」），是对该禁令的**正向加固**而非绕过。

### C2 职责归属：三处易混边界均未串味

| 职责 | design 归属 | 实测 | 结论 |
| --- | --- | --- | --- |
| quota 阈值判据 | `behaviors/quota.ts` 常量 + `opencode_go_quota` 工具（design 38/40 边界外） | `quota.ts` 零改动；两家新通道有配置行默认值但无读点、无工具、无设置行 | 未串味 |
| 类别判据唯一性 | design 32「类别判定这条唯一展示判据」 | `PROVIDER_KINDS` 是唯一真源：`registry.ts` 的 `kind` 引用它、`provider-panel.tsx:176` 读它、`balance.spec.ts:123` 用 `spec.kind === PROVIDER_KINDS[id]` 钉死；`src/` 内 `'opencode-go'` 字面量仅剩展示色、配额工具门控、价表键与既有注释，无第二处类别判定 | 成立 |
| 凭据读取 | design 31「本地 AMR 配置」+ 158 第三级注入缝 | 门控 `providerId === 'open-design'` 在解析器内；`safeAmrProfile` 兜抛错；`apiKey` 是唯一明文出口，`/state` 与 `reason` 均不含 | 成立 |
| 端点回落 | design 157（registry `defaultBaseUrl`）+ 56（三级回落） | `open-design.ts:120-137`：`ctx.spec.baseUrl` → 档案 `apiUrl` → `ctx.baseUrl`；`command-code.ts` 单跳只吃 `ctx.baseUrl` | 成立，无重复归属 |

安全面同步复核：`AMR_HOME` / `~/.amr` 读取点只读单文件、`readTextFile` 吞异常、不写不缓存（design 574）；`command-code.ts` 月窗恒不映射、`okView(..., null, ...)` 币种恒 `null`、`no-usage-windows` 为稳定码；`open-design.ts` 两跳串号 → `workspace-mismatch` 且不保留第一跳结果（design 195）。

### C3 新依赖与共享所有权

- 未声明新运行时依赖；未新增异步面；未新增日志出口（design 108/540 兑现）。
- 共享所有权唯一增量：`PROVIDER_KINDS` 由 host 与 client 两侧读同一份声明（design 9），无第二份字面量（`registry.ts` 已把原 `'money'|'percent'|'unsupported'` 字面量换成引用）。

### C4 控制器两处裁决：登记恰当

1. **1.1 扩 `view.ts` 键类型 + todo 登记**：tasks 133 写明改法与「不新增色值字面量」，`docs/todo/20261114-cost-panel-rail-colors.md` 含完整五字段（位置/标准值/现状/影响/建议）并写明回填后**收回** `Record<PanelProviderId, string>`。属「扩键的合法连带」，非越界；登记完备，可在设计补色值后闭环。
2. **批次级提交裁决**：tasks 132 的裁决与 git 实况吻合 —— `db01769` 一次性承载 1.1–4.4 的代码+测试（52 文件），`e479298` 承载 5.1/5.2 的文档、版本五处与复选框。中间态必被 pre-commit 全量门禁拦下的理由与事实一致，裁决成立。

## 漂移清单

| # | 位置 | 依据 | 现状 | 影响 | 建议 |
| --- | --- | --- | --- | --- | --- |
| D1 | `src/client/components/settings/settings-model.ts` | design 153-162 的 Modified Files 未列本文件 | 本批修改 3 处 JSDoc 口径（`lowThresholdPercent` / `progress` / `warnThreshold` 改称「订阅窗口类通道」），零行为变化；tasks 1.2「收紧既有『仅 Open Code Go 消费』类注释」已文字覆盖 | 低。文件结构计划与落地差 1 项，端到端可追溯性靠 tasks 文字而非 design 兜住 | 把该文件补入 design 的 Modified Files（下一次 spec 修订时），或在 tasks 的归属补充段列出 |
| D2 | `tests/shared/types.spec.ts`（新，69 行） | design 146-151 只规划 3 份新测试；542-561 亦未列本文件 | 断言 `PANEL_PROVIDERS` 顺序/末尾两项、`PROVIDER_LABELS` 无多余键、`PROVIDER_KINDS` 三类取值 | 低。属正向增强（1.1 常量真源的独立断言，强于仅靠 `scaffold.spec` 计数），但计划外 | 登记到 design 的单元测试清单（`types.spec.ts` 第 6 条）或 tasks 1.1 |
| D3 | `tests/behaviors/apply.spec.ts`、`tests/behaviors/cache.spec.ts`、`tests/routes/index.spec.ts` | design 542-568 测试策略未列这三份 | 均为五键夹具补行（+ `apply.spec.ts` 补 `stubEnv('AMR_HOME')`；`routes/index.spec.ts` 把 `members` 断言改五家） | 低。夹具连带是扩键的必然结果，但 design 57 只要求「`/state.members` 与既有测试断言同步」而未点名文件 | 在 design 的回归段补一行「扩键连带测试面清单」，或并入 tasks 的归属补充段 |
| D4 | 凭据链第三级缺省实现（`credentials.ts:262` → `readAmrProfile(process.env)`） | design 158 只声明注入缝与缺省实现；未声明其对**测试隔离**的连带义务 | 现有 3 份 spec 需自行 `stubEnv('AMR_HOME')`：`credential-chain.spec.ts:168`、`apply.spec.ts:222`、`amr-config.spec.ts`；`credentials.spec.ts` 未 stub 但安全（其解析目标不含 `open-design`，门控使 AMR 读取零调用） | 中低。未来任何「遍历全部 provider 断言无凭据 / 零网络」的新用例，会在开发机存在 `~/.amr/config.json` 时静默变绿或变红——环境依赖不显式 | 把「新增解析全 provider 的用例必须 `stubEnv('AMR_HOME')`」写进 design 的测试策略（或升为 vitest `setupFiles` 全局默认 `AMR_HOME=<tmp>`），并顺手在 `credentials.spec.ts` 补同一 stub 作防线 |
| D5 | `src/shared/config.ts:40` → `../behaviors/quota.ts` | design 49 声明方向 `shared/ ← behaviors/`（即 behaviors 依赖 shared），未列反向例外 | 存在 shared→behaviors 反向边，由 `fc24718` 引入，本批零改动；`shared/config.ts` 头部自带「无循环」论证（`behaviors/config.ts → shared/config.ts → behaviors/quota.ts → …`） | 低（既有债，非本 spec 引入，但 design 的 Allowed Dependencies 与实际不符，后续按 design 校验会误判） | 二选一：把 `DEFAULT_QUOTA_THRESHOLDS` 上移 `shared/` 消除反向边；或在 design 49 显式登记该既有例外 |
| D6 | `src/behaviors/amr-config.ts:57` 的 `expandTilde` / `:73-76` 的 `resolveAmrHome` | design 148 只描述「读 `AMR_HOME`（默认 `~/.amr`）下的 `config.json`」 | 实现对 `AMR_HOME` 取值额外做了 `~` / `~/` / `~\` 展开，空白值视为未设置 | 低。属于比设计更宽容的行为（`AMR_HOME=~/x` 可用），无人依赖时无副作用；但 design 未声明，若他处另有路径归一约定会分叉 | 在 design 148 或 Data Models 段补一句 `AMR_HOME` 的取值归一规则（含空白视为未设置），使契约完整 |

### 未构成漂移的观察

- `OPEN_DESIGN_API_KEY` / `COMMAND_CODE_API_KEY` 两个 env 回退名写在 registry 的 `ChannelSpec.envKey`，design 157 未点名具体变量名但未排除；与既有三家同构，不判漂移。
- `open-design.ts` 注释提到 `node:fs` 但无导入 —— 仅注释，非落点违规（design 148「唯一触碰 `node:fs` 的新文件」仍成立）。
- Command Code 的窗口身份按 `windowLimits.{fiveHour,weekly}` 键名而非时长（Open Design 才按时长），与 design 149 一致，非不一致。
