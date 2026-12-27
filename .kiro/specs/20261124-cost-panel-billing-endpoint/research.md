# 调研与设计决策

## 概要

- **功能**：`20261124-cost-panel-billing-endpoint`
- **调研范围**：扩展（既有 `dsh-cost-panel` 的读数通道）
- **关键发现**：
  1. 三家读不出数的成因不是网络、凭据或解析，而是端点来源被收窄为「通道的模型推理地址」：计费与推理不同域的两家把计费路径拼到了推理地址上（返回 404），未配地址的一家在请求发出前即判失败。
  2. 三家的真实计费地址都可离线确定：Command Code 与 Open Design 已登记在 `docs/limits/cost-panel.md:15`，Open Design 的地址与本机 `~/.amr/config.json` 的 `profiles.prod.apiUrl` 一致；OpenRouter 的 DSH 默认地址已核实为 `https://openrouter.ai/api/v1`。
  3. 端点解析今天没有独立位置：调度器只把通道 `baseURL` 塞进绑定，registry 直接把它当计费根传给适配器。放在哪一层决定改动面与回归风险。

## 调研日志

### 端点来源现状

- **背景**：定位三家「读取失败」的成因。
- **参考来源**：`src/behaviors/balance-scheduler.ts`（`runInstance` 组装绑定）、`src/behaviors/balance/registry.ts:120-140`（`fetchBalance` 组装上下文）、`src/behaviors/harness-providers.ts:527-535`（`activeChannels[].baseUrl` 只读 `llm-pi-ai.providers.<id>.baseURL`，缺即 `null`）。
- **发现**：绑定里只有一个 `baseUrl`，registry 归一后直接填进 `AdapterContext`，适配器在其后拼相对路径。代码里没有任何按读数方案改写端点的地方。
- **影响**：需要一个「读数方案 → 计费端点」的解析点；适配器契约（`AdapterContext.baseUrl` 为计费根）保持不变，故适配器可零改动。

### 三家计费地址与探测方法

- **参考来源**：`docs/limits/cost-panel.md:15`（两家私有端点登记）、本机 `~/.amr/config.json`、对三家的未鉴权请求。
- **发现**：未鉴权探测可区分「路由不存在」与「只缺鉴权」——`api.commandcode.ai/provider/v1/credits` 返回 404（`not a registered route`），`api.commandcode.ai/alpha/billing/credits` 返回 401；`amr-link.open-design.ai/v1/api/v1/workspaces/current` 返回 404，`amr-api.open-design.ai/api/v1/workspaces/current` 返回 401；`openrouter.ai/api/v1/credits` 返回 401。
- **影响**：Command Code 的计费根必须含 `/alpha/billing` 前缀；Open Design 的计费根是另一个主机（`amr-api`），既不是通道的推理地址，也不能由它推导。

### 凭据与地址的同源性

- **参考来源**：`src/behaviors/credentials.ts`（`OPEN_DESIGN_CHANNEL` 与 `amrOnly` 分支，`amrProfile` 注入缝）、`src/behaviors/amr-config.ts:119`（`readAmrProfile` 返回 `{ apiUrl, controlKey } | null`）。
- **发现**：Open Design 的凭据只取 AMR `controlKey`，而端点取 `amr-link` 通道——地址与钥匙来自两处。其余四家的凭据来自通道的 `apiKeyEnv` 或宿主账号服务，地址与凭据天然同源。
- **影响**：Open Design 的计费根应与凭据同取 AMR profile，一处读取同时满足需求 1.2。

### DSH 侧默认地址核实

- **参考来源**：`~/Workspaces/deepseek-harness-dev/packages/llm/llm-pi-ai/src/provider-data.generated.ts:37` —— `openrouter: { env: ['OPENROUTER_API_KEY'], defaultBaseURL: 'https://openrouter.ai/api/v1' }`。
- **发现**：DSH 在 OpenRouter 通道未配 `baseURL` 时使用的默认地址就是该值。
- **影响**：需求 2.3 的回落有事实依据，回落地址与 DSH 实际使用的地址一致，不会掩盖「未配置」这一事实（未配置时 DSH 本身也用该地址）。

### 端点解析的放置位置

| 选项 | 描述 | 优势 | 风险 / 局限 |
| --- | --- | --- | --- |
| 放在调度器 | 绑定前按方案算出计费根 | 改动一行 | 调度器要知道方案细节；绑定里 `baseUrl` 语义从「通道地址」变成「计费根」，缓存键与配置变化签名的含义随之漂移 |
| 放在 registry（选定） | `fetchBalance` 内先解析、再组装上下文 | 方案知识与 registry 同处；调度器、适配器、client 全不动 | registry 多一个依赖（AMR 读取），需要一个注入缝供测试 |
| 放在各适配器 | 每家自己定基址 | 每家自洽 | 三条规则散落；Open Design 会重复读 AMR；测试要在三个文件各写一遍 |

## 架构模式评估

- 既有模式：**方案 registry + 适配器**——`ReadingSchemeId` 决定相对路径与解析器，适配器只吃 `AdapterContext`。
- 本特性的模式：在 registry 内增加一个**纯函数解析层**（方案 + 通道地址 + AMR 档案 → 计费根），不引入新组件类型、不新增依赖方向。适配器层与调度层保持原样。

## 设计决策

### 决策：端点解析放在 registry，并写成纯函数

- **背景**：需要一个位置把「方案」翻译成「计费根」，且不能污染调度器的绑定语义。
- **考虑过的备选**：调度器解析（绑定语义漂移）、适配器各自解析（规则散落）。
- **选定的做法**：`billing-base.ts` 暴露纯函数 `billingBaseOf(scheme, channelBaseUrl, readAmrProfile)`；registry 在归一通道地址后调用它，把结果作为 `AdapterContext.baseUrl`。
- **理由**：registry 是方案知识的既有归属地；纯函数便于穷举五套方案的单元测试；适配器契约不变，回归面最小。
- **取舍**：registry 的 `FetchBalanceOptions` 增加一个可选注入项（AMR 读取），与既有 `fetchImpl` / `now` 的注入形态一致。
- **后续事项**：AMR 读取只在 Open Design 分支发生（惰性），避免其它方案每轮触盘。

### 决策：不为五套方案建「规则表」抽象

- **背景**：五条规则形态不同（通道地址、常量、AMR、回落）。
- **考虑过的备选**：`Record<ReadingSchemeId, Rule>` 数据表 + 通用解释器。
- **选定的做法**：一个 `switch` 穷举五个分支，`default` 用 `never` 断言保证新增方案时编译期报错。
- **理由**：表驱动需要为三种形态定义配置字段与解释逻辑，收益仅是「少一个 switch」；需求只要求当前五套方案正确，不要求运行期扩展。
- **取舍**：新增一套读数方案要改这个函数；这是可接受的显式登记面。

### 决策：OpenRouter 缺地址时回落官方默认，其余方案缺即失败

- **背景**：需求 2.3 要求 OpenRouter 可读，需求 4.1 要求地址取不到时显示读取失败。
- **考虑过的备选**：全部方案都回落内建默认（会把「通道没配地址」掩盖成成功）、全部不回落（OpenRouter 恒失败）。
- **选定的做法**：仅 OpenRouter 在通道地址为空时使用 `https://openrouter.ai/api/v1`；Command Code 与 Open Design 使用固定地址；DeepSeek 与 OpenCode Go 仍用通道地址。
- **理由**：该默认值即 DSH 对 OpenRouter 的实际默认（已核实），回落不制造与事实不符的读数。
- **取舍**：`20261123` 设计里「端点缺失即失败、不回落」的一般规则对 OpenRouter 出现例外，需在 Overrides 中显式声明。

### 决策：不新增第四种读数状态

- **理由**：需求 4.1 把「地址取不到」归入既有的「读取失败」；新增状态要动 client 渲染面与文案，超出本 spec 边界。

## 风险与缓解

- **私有端点变更**：Command Code 与 Open Design 的计费地址无公开契约，上游改名即断 → 在 `docs/limits/cost-panel.md` 登记为固定地址与不承诺稳定性，失败时照常降级为读取失败（需求 5.2）。
- **AMR 档案缺失**：Open Design 的地址与钥匙同时取不到，界面呈现为「读取失败」而不是「凭据不可解析」（registry 先判端点）。这是需求 4.1 的口径，需在 limits 中写明「登录 AMR 后恢复」。
- **自建中转通道**：Command Code 与 Open Design 固定官方地址，指向自建中转的通道读不到官方账单 → limits 登记该不兼容。
- **重复读盘**：AMR 读取放在 Open Design 分支内惰性执行，其它方案零额外 IO。

## 参考资料

- `docs/limits/cost-panel.md:15` — 两家私有计费端点的既有登记与实测口径。
- `packages/dsh-cost-panel/src/behaviors/balance/registry.ts` — 端点与凭据的组装点。
- `packages/dsh-cost-panel/src/behaviors/credentials.ts` — Open Design 的 AMR-only 凭据分支。
- `~/Workspaces/deepseek-harness-dev/packages/llm/llm-pi-ai/src/provider-data.generated.ts:37` — OpenRouter 的 DSH 默认地址。
