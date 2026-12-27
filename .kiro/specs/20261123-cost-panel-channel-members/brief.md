# Brief: 20261123-cost-panel-channel-members

## Problem

用户在 DSH 的 `llm-pi-ai.providers` 里自建通道（实际例子：`opencode-go-2`，配了自己的 `OPENCODE_GO_2_API_KEY` 与 `https://opencode.ai/inference/go/v1`）后，成本面板既不给它读数，也不让它出现在「新增 Config Provider」的候选里，只在弹窗里列一行「本面板不支持读数」。

用户被挡在门外的理由不成立：面板真正缺的是「这个通道怎么读」，而不是「这个通道不能用」。一条通道名没进别名表，就被说成能力不支持，且连选都不让选——这既误导，也让自建通道永远没有读数入口。

## Current State

- **成员是常量**：`PANEL_PROVIDERS` 五行、`PanelProviderId` 五家联合类型，`PROVIDER_KINDS` / `PROVIDER_WINDOWS` / `PROVIDER_LABELS` 都以「键集恒等于五家」为前提（`src/shared/types.ts`）。
- **通道名到成员靠常量表**：`HARNESS_TO_PANEL` 五行（`src/behaviors/harness-providers.ts`），表外通道一律 `unsupported`。
- **候选口径**：存在集合 ∩ 凭据可解析（`src/routes/state.ts` 的 `buildProviderCandidates`）；不可选条目 = 全量通道 \ 候选（`buildProviderUnavailable`），原因只有 `unsupported` / `no-credentials` 两档。
- **读数按 providerId 精确取 adapter**：`ADAPTERS` 五条（`src/behaviors/balance/registry.ts`），adapter 内部还硬编码自己的 providerId 字面量。
- **实例绑定面板成员**：`ConfigProviderInstance.sourceProviderId` 是 `PanelProviderId`；损坏态判据是 `activePanels.includes`（`isInstanceDiscovered`）。

## Desired Outcome

- **成员 = 通道**：DSH 当前发现的每个 provider id 就是一个成员。每个通道一张卡、用**该通道自己的** `baseURL` 与 `apiKeyEnv`，`opencode-go` 与 `opencode-go-2` 各读各的。
- **候选 = 全部发现的通道 − 账号类，且凭据可解析**。除账号类外，不再因为「读法没登记」被挡在下拉外。
- **读数按端点协议适配**：协议 = host / 路径前缀 + 相对路径 + 解析器 + 认证头。通道的 `baseURL` 落在某协议下就用该协议读，**不看通道名**；`opencode-go-2` 落在 `*/go/v1` 协议下，自动用 `/usage` 读法、端点与凭据都取它自己的。
- **无协议通道仍可建卡**：读数区显示「该通道无可用读法」，不是「本面板不支持读数」，卡片照常存在。
- **`deepseek-account` 是唯一被排除的条目**：它是账号登录通道，只有账号 token（`x-dsh-auth-token`）、没有 API key，任何读法都用不上；原因文案改为「账号登录通道，非 API key 通道」。
- **推翻既有契约**：`20261114-cost-panel-config-providers` 需求 1.3（三条件候选）、1.4（只有账号凭据的条目排除）、4.6（损坏态用 `activePanels`），以及 `PANEL_PROVIDERS` 固定五家的顺序承诺。

## Approach

**选定的方案：通道即成员 + 端点协议适配。**

- 发现面从「通道名 ∩ 五家别名表」改为「发现到的全部通道」，账号类走一条独立的排除判据（判据在 design 定）。
- 成员表由发现结果派生；类型面从「五家联合类型」放宽为「通道标识 + 五家元数据查表 + 未知通道默认值」。
- 读数层拆成两层：**协议表**（端点形状）与**通道绑定**（该通道的 baseURL / key）。协议表仍是代码常量，这是不可避免的——余额与用量没有统一协议，五家的返回结构互不相通。
- 实例的 `sourceProviderId` 改为通道标识；损坏态判据改为「该通道是否仍在发现结果里」。

**为什么不是别的**：

- **逐通道登记**（在别名表里补一行）：每加一个通道改一次代码，用户已明确否掉。
- **名字规则归族**（去掉 `-数字` 后缀匹配五家）：用户已否掉；且它把两个通道并成一个成员，一个成员只有一把 key、一个 baseURL，两条通道的用量会搅成一格。
- **塞进 `20261114-cost-panel-config-providers`**：该 spec 三阶段均已批准并已实现，改它的核心前提会让其 design 与收尾证据反复失效；照阶段 5 的先例，新开 spec 用 Overrides 声明推翻条款。

## Scope

- **In**：
  - 通道发现：全部通道 + 账号类排除判据。
  - 成员与类型面的动态化：`PanelProviderId` 的放宽、三张元数据表的「已知查表 + 未知默认」、`PROVIDER_LABELS` 回落通道名。
  - 读数适配：端点协议表、通道到协议的绑定、协议命中后的读数通路、未命中的降级态（新原因码）。
  - 候选与原因口径：候选 = 全部通道 − 账号类，凭据不可解析仍不进候选（保留该说明档）；不可选条目的原因从两档改三档。
  - 实例绑定与损坏态：`sourceProviderId` 改通道标识，损坏态判据改「通道是否仍在发现结果」。
  - 界面与文案：新增弹窗的下拉候选、实例卡的通道名展示、无读法态的读数区、原因文案（中英双语）。
  - 测试与文档：`docs/limits/cost-panel.md` 与包 README 受影响条目的改写，版本 lockstep。
- **Out**：
  - 不做名字规则 / 族表 / 前缀归一。
  - 不做逐通道登记（别名表补行）。
  - 不改任何一家读法协议的解析细节（`/usage`、`/credits`、`/user/balance` 的字段映射保持现状）。
  - 不做模型自动切换、历史曲线、低额告警。

## Boundary Candidates

- **B1 发现与排除**：全量通道的来源（settings 服务 / 文件回落）+ 账号类排除判据，只产出一份「可用通道」集合。
- **B2 成员与类型面**：通道标识的类型、元数据查表与未知通道默认值，供 host 与 client 共用。
- **B3 端点协议与绑定**：协议表、通道→协议的绑定、读数分派；协议表不外泄到界面层。
- **B4 候选与原因口径**：候选表、不可选条目、三档原因的唯一产出点。
- **B5 实例与损坏态**：`sourceProviderId` 的类型与损坏态判据。
- **B6 界面与文案**：弹窗、实例卡、无读法态、i18n 两语。

## Out of Boundary

- 不接管 DSH 侧的模型配置（面板仍只读）。
- 不提供凭据管理入口；凭据值不进日志、错误响应、界面。
- 不为未知通道发明读法，也不把「读取失败」伪装成「无读法」。
- 不承诺「任意通道都能读」：能读与否取决于它的端点是否落在已知协议下。

## Upstream / Downstream

- **Upstream**：DSH 的 settings 服务与 `settings.yaml`（通道发现来源，既有读取面不动）；`20261114-cost-panel-config-providers` 的实例契约（`ConfigProviderInstance`、设置卡、新增弹窗）作为基础。
- **Downstream**：`20261114-cost-panel-quota-router`（已 `impl-completed`）依赖 `ConfigProviderInstance.sourceProviderId` 的类型；本 spec 放宽该类型时必须一并核对它的读取与校验，工具入参的通道校验口径不得留双口径；`docs/limits/cost-panel.md` 的既有缺口条目。

## Existing Spec Touchpoints

- **Extends**：无（不新增条款到既有 spec）。
- **Overrides**：`20261114-cost-panel-config-providers`
  - 需求 1.3「只把同时满足三条件的 provider 列为候选」→ 改为「全部发现的通道 − 账号类，且凭据可解析」。
  - 需求 1.4「只存在账号凭据、没有 provider 通道的条目排除」→ 保留但收窄为「账号类判据」，并与新原因档对齐。
  - 需求 4.6「判定 provider 是否存在时与新增弹窗使用同一份发现结果」→ 语义保留，判据从 `activePanels` 改为通道集合。
  - `PANEL_PROVIDERS` 固定五家与「新增通道只能追加在尾部」的顺序承诺 → 失效，由本 spec 的通道顺序规则取代（design 定）。
- **Adjacent**：`20261113-cost-panel-usage-channels`（五家 adapter 的实现来源）、`20261114-cost-panel-quota-router`（下游消费者）。这两份不改条款，只核对兼容。

## Constraints

- 无新增第三方依赖；沿用原生 `fetch`、`node:fs`。
- 端点协议表是代码常量：余额与用量没有统一协议，这是本 spec 无法消除的登记面；它登记的是**端点形状**，不是通道名。
- **待 research 验证（design 阶段第一件事）**：`https://opencode.ai/inference/go/v1` + `/usage` 的返回形状是否与 `https://opencode.ai/zen/go/v1/usage` 同构（两者未授权均返回 401，端点存在；形状未验）。若不同构，协议表要按路径前缀分两条，或 `opencode-go-2` 落到无读法态——这个结论直接决定需求是否成立。
- 账号类判据必须在 design 定死：优先按 provider 目录的来源（`llm-deepseek-account` 注册），名字后缀兜底；不得留两套口径。
- 版本 lockstep 五处：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`。
- 验收命令输出 ≤40 行 + 退出码；worktree 内首次开工先 `pnpm install --frozen-lockfile`；PR 一律 merge commit。
- spec 目录名固定 `<YYYYMMDD>-<feature-name>`；本目录名即 `20261123-cost-panel-channel-members`。

## Open Questions（design 阶段裁决）

1. 账号类排除判据：provider 来源 vs 名字后缀，能否两者都覆盖且只有一套判定。
2. 通道排序规则：取代 `PANEL_PROVIDERS` 的固定顺序后，卡片按什么排（发现顺序 / 字典序 / 用户排序）。
3. 无读法态是否复用 `ChannelCode` 还是新增 `no-reader`；该态与「凭据不可解析」「读取失败」在界面上的区分度。
4. 协议表命中冲突时（同一 baseURL 能套两条协议）的优先级。
