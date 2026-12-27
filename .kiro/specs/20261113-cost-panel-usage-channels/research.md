# 调研与设计决策

## 概要

- **功能**：`20261113-cost-panel-usage-channels`
- **调研范围**：扩展（既有 `dsh-cost-panel` v0.6.0 的三条余额通道上加两条同构的订阅窗口通道）
- **发现方式**：轻量发现（`design-discovery-light.md`）。一手依据是 `历史计划文档`（Open Design 已真机验证、Command Code 由三家独立实现互证），代码侧证据来自逐文件读取 `packages/dsh-cost-panel/src/**`（不含一次性通读全仓）。
- **steering 现状**：`.kiro/steering/` 只有 `roadmap.md`（`product.md` / `tech.md` / `structure.md` 缺失）。项目上下文取自 `roadmap.md` 的阶段 3、仓库根 `AGENTS.md`、`.kiro/specs/20261113-cost-panel-usage-channels/brief.md` 与包内既有实现的注释契约。设计不得据此推断未写明的产品边界。

**关键发现**：

1. **新增通道不需要改客户端渲染**。`client/panels/view.ts` 的 `cardTexts` 以**数据形状**判模板（`percentByWindow` 或旧字段 `percentUsed` 在场 → 窗口型），`windowLines` 以 `WINDOW_ORDER` 逐维派生、缺维直接跳过；`client/panels/balance-row.tsx` 无任何 provider 名特判。
2. **唯一按 provider 名写死的展示点是设置卡**：`client/settings/provider-panel.tsx:173` 的 `const isOpenCodeGo = id === 'opencode-go'` 同时决定「低额阈值」与「进度维度」两项是否出现（行 241–279）。新增 percent 家若不改这里，会拿到与 Open Code Go 不一致的设置面。
3. **host 侧三条装配全部由常量驱动**：`routes/state.ts` 的 `members` = `[...PANEL_PROVIDERS]`；`balance-scheduler` 遍历 `listChannels()`；`registry.fetchBalance` 依 `ChannelSpec.kind` 与 `keyResolver` 分流。新增两家的改动集中在常量表、凭据解析链与两个适配器。
4. **类型面会强制补一处**：`behaviors/pricing-table.ts:47` 的 `PRICING_URL` 是 `Readonly<Record<PanelProviderId, string>>`——新增 provider 即编译报错，即使该家没有 token 价表。

## 调研日志

### 既有通道管线（host）

- **背景**：判断「加一条通道」要动哪些层。
- **发现**：
  - `registry.ts` 的 `Bob = (ctx: AdapterContext) => Promise<BalanceView>`，`ADAPTERS` 是按 `PanelProviderId` 的全键 `Record`（新增 provider 即编译期强制补适配器）。
  - `fetchBalance` 的三级分流顺序固定：`kind==='unsupported'` → `unsupported`（零请求）；`resolveKey` 空 → `no-credentials`（零请求）；否则组 `ctx` 调适配器。**`no-credentials` 与零网络请求由这一层保证**，适配器无需重复判定。
  - `AdapterContext.baseUrl` 由 `resolveBaseUrl(spec)` 得（`spec.baseUrl ?? defaultBaseUrl`，去尾斜杠）；`AdapterContext` 不含 env 读取。
  - `credentials.ts` 是两级解析链（步骤 1 显式 `apiKey`；步骤 2 DSH 路由发现的凭据引用），**每周期重新 resolve、不缓存**，异常一律归一为 `{value:null, source:'none'}`。
- **影响**：新增两家沿用同一管线；Open Design 的本地文件来源挂在「步骤 3」，不改动步骤 1/2 的判定顺序与语义。

### 既有通道管线（client）

- **背景**：确认展示面是否需要为两家写代码。
- **发现**：
  - `cardTexts` 的红态只渲染原因文案（`panelNoCredentials` / `panelError` 等），不渲染数字；`fetchedAt===0` 且非 ok 才提前返回。
  - `windowLines` 的 low 判定 = `100 - percent < config.lowThresholdPercent`（默认 5）；`CardConfig` 由 host 下发的 `lowThresholdPercent` 与 `progress.dimension` 构成。
  - 卡片顺序 = `providerRank`（`PANEL_PROVIDERS.indexOf`），故**只改常量顺序即可**决定轮播顺序。
- **影响**：client 侧只需把设置卡的 provider 名特判换成按类别判定，其余零改动。

### 本地凭据来源（Open Design）

- **背景**：`~/.amr/config.json` 是唯一可行凭据面（API key 打不通计费端点，cookie 与 CLI 子进程已否决）。
- **发现**：文件结构 `{profiles:{prod:{apiUrl, controlKey, …}}}`；实测 `apiUrl = https://amr-api.open-design.ai`、`controlKey` 42 字符。`AMR_HOME` 可覆盖目录。
- **影响**：新增一个只读配置读取模块，落 `src/behaviors/`（`R-1-CM-TYPE-6`：含 `node:*` 导入的文件不得被 `src/client/**` 引用）。

### 两家端点的契约与数值形态

- **背景**：确定解析规则与「缺数据即省略」的判定点。
- **发现**：
  - Command Code：`GET {base}/credits`，`windowLimits.{fiveHour,weekly}` 各给 `{cap, used, resetAt}`；百分比须自算；外层可能包 `{data:…}`。
  - Open Design：两跳 `workspaces/current` → `workspaces/{id}/billing/funding-check`；`codingPlan.windows[]` 里 `durationSeconds` 是窗口身份（18000 / 604800），credits 是十进制字符串。
  - 两家的月窗口径在上游都不权威（Open Design 的 Go 档根本没有月窗），省略键与既有 `quota.ts` 的「无数据窗口整个键省略」一致。
- **影响**：两家适配器都把「窗口是否有效」收在单窗解析函数里，缺窗即不写该键；全部无效才降级。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 结论 |
| --- | --- | --- | --- | --- |
| A：复用既有 adapter 管线，新增两个适配器 + 一个配置读取模块 | 与 `opencode-go` 同构 | 零 client 改动、零新依赖、失败口径统一 | 每家一份解析代码（两家结构确有差异，无法再抽象） | **选定** |
| B：为两家抽一个通用「窗口型适配器」基类/工厂 | 参数化字段路径与窗口识别 | 少一份重复结构 | 两家窗口识别方式根本不同（cap/used 百分比 vs duration 秒数 + credits 字符串），参数化后比两份实现更难读 | 否决 |
| C：把本地文件读取塞进适配器、绕过凭据解析链 | 少改一处装配 | 适配器依赖文件系统与家目录，`no-credentials` 零请求语义在 registry 外重造 | 否决 |

## 设计决策

### 决策 1：provider 键与显示名

- **背景**：需要两个稳定的 `PanelProviderId`。
- **备选**：`commandcode` / `command-code` / `command_code`；`opendesign` / `open-design`。
- **选定**：`command-code` 与 `open-design`（kebab-case，与既有 `opencode-go` 一致）；显示名 `Command Code` / `Open Design` 进 `PROVIDER_LABELS`（品牌名不翻译，不进 locale 字典）。
- **理由**：id 会进配置文件键与 `/state` 载荷，与显示名解耦可让品牌改写不动配置。
- **取舍**：`PROVIDER_LABELS` 是 `Partial<Record<…>>`，漏登记会回落成 id 原文（渲染不炸，但观感退化），故由测试钉住两家标签存在。

### 决策 2：通道类别（kind）的单一真源

- **背景**：需求 6.2 要求「按类别而非 provider 名」决定设置项与低额提示。
- **备选**：① client 侧维护一份 percent 家白名单；② `/state` 为每家下发 `kind`；③ `shared/types.ts` 导出 `PROVIDER_KINDS`，host 与 client 共用。
- **选定**：③。`PROVIDER_KINDS: Readonly<Record<PanelProviderId,'money'|'percent'|'unsupported'>>`，`registry.CHANNELS` 的 `kind` 直接引用它，设置卡用 `PROVIDER_KINDS[id] === 'percent'`。
- **理由**：`shared/` 是浏览器与进程两侧都能引用的唯一面（`R-1-CM-TYPE-6` 禁止 client 引 `behaviors/`）；不新增 `/state` 字段，避免为纯展示判定扩协议。
- **取舍**：`kind` 从此有两处引用但只有一处声明（真源仍是常量表）；`ChannelSpec.kind` 的联合类型改为引用该常量的值类型，避免两套字面量漂移。
- **后续**：`tests/behaviors/balance/balance.spec.ts` 增一条「`CHANNELS[i].kind === PROVIDER_KINDS[id]`」一致性断言。

### 决策 3：本地配置读取模块的落点与职责

- **背景**：`~/.amr/config.json` 需要 `node:fs`，且两个消费方（凭据链、适配器）各需一部分字段。
- **备选**：① 模块返回整份 profile（`apiUrl` + `controlKey`），两个消费方各自取；② 拆两个函数分别取端点与密钥。
- **选定**：①。`behaviors/amr-config.ts` 导出 `readAmrProfile(env)`（纯解析 + `node:fs` 读取）与 `AMR_DEFAULT_HOME`；解析失败/缺 `prod`/多档无 `prod` 一律返回 `null`，永不抛错。
- **理由**：一个文件一次读，避免两次 read 的不一致；「是否算有凭据」的唯一判据留在凭据链，「请求打到哪个域」留在适配器。
- **取舍**：每轮刷新会读两次同一文件（凭据链一次、适配器一次），文件体量 <2KB、周期 5 分钟，代价可忽略；换来的是 `KeyResolver` 与 `AdapterContext` 契约零改动（既有三家的装配链不受影响）。
- **后续**：`AMR_HOME` 支持测试注入（环境对象可传参，不直接读 `process.env`）。

### 决策 4：凭据链第三级的位置与门控

- **背景**：需求 3 要求「文件不存在 → 未配置凭据、零网络」。
- **选定**：`createCredentialResolver` 在步骤 2 之后加步骤 3：仅当 `providerId === 'open-design'` 时调用 `readAmrProfile`，取 `controlKey`（去空白后非空）→ `source:'amr-profile'`；否则返回原有 `{...NO_CREDENTIAL}`。`CredentialSource` 联合追加 `'amr-profile'`。
- **理由**：既有两级顺序不变（显式配置仍最高优先级）；门控让 Command Code 与其余三家完全不走文件系统。
- **取舍**：新增来源名会出现在设置卡的「来源」只读展示上（`settingsCredentialSource` 文案模板），需确认文案模板能容纳新值——它是 `{source}` 插值，无需新增 key。
- **后续**：`tests/behaviors/credential-chain.spec.ts` 增加「amr 来源命中 / 文件缺失回落 none / 其它 provider 不走该级」三条。

### 决策 5：Open Design 端点（apiUrl）的取值

- **背景**：请求必须打到 AMR 配置里的 `apiUrl`，不能硬编码域名。
- **备选**：① 改 `KeyResolver` 返回 `{key, endpoint}`（跨层改契约）；② 扩展 `/state` 下发端点（污染展示面）；③ 适配器内调 `readAmrProfile` 取 `apiUrl`，显式 `baseUrl` 配置优先。
- **选定**：③。适配器 `baseUrl = 配置覆盖 ?? amr.apiUrl ?? spec.defaultBaseUrl`。
- **理由**：不触碰既有 `KeyResolver`/`AdapterContext` 契约（三家既有装配零风险）；`apiUrl` 只在真正发请求处需要。
- **取舍**：适配器对文件系统有依赖，但它在 `behaviors/` 面内，且失败即回落默认域并自然降级。

### 决策 6：定价表的键类型收窄

- **背景**：`PRICING_URL: Readonly<Record<PanelProviderId,string>>` 会因新增 provider 编译报错，但两家都没有可引的 token 价表。
- **选定**：在 `pricing-table.ts` 内引入 `type PricedProviderId = 'deepseek' | 'opencode-go' | 'openrouter'`，`PRICING_URL` 改为 `Readonly<Record<PricedProviderId,string>>`；`PROVIDER_PRESETS` 不新增条目。
- **理由**：定价表的职责是「有 token 价表的家」，新增通道是订阅额度，无价可列；不虚构条目也不放宽既有「`pricingUrl` 非空」契约。
- **取舍**：新类型与 `PanelProviderId` 有一处重复枚举，但它是「有价表者」的显式清单，日后加价表才扩。

### 决策 7：两家的解析与降级口径

- **Command Code**：`usedPercent = used/cap×100`；`cap<=0`、`used` 非有限数、`resetAt` 非可解析时间 → 该窗省略（`resetAt` 缺失不影响百分比有效性，只省 `resetsAt`）。外层先试 `data` 信封。全部窗口无效 → `error` + `no-usage-windows`。月窗不写。
- **Open Design**：窗口按 `durationSeconds` 精确匹配（`18000`→rolling、`604800`→weekly）；同 duration 出现两次 → `error` + `duplicate-window-duration`；`limitCredits<=0` 或 credits 非安全整数 → 该窗省略；`percentage = used/limit×100` 钳到 `[0,100]`。两跳响应的 `workspaceId` 不等 → `error` + `workspace-mismatch`。月窗不写、`currency: null`、不读 `balanceUsd`。
- **理由**：与既有 `opencode-go` 的「逐窗省略 + 主维度回填 + 全空降级」完全同构，client 无需新分支。

## 风险与缓解

- **Command Code 契约未真机验证** — 解析层对缺失/异形字段一律走「省略该窗」，最坏结果是两家之一显示 `error`，不影响其余通道；登记进 `docs/limits/cost-panel.md`。
- **两条私有端点改名即断** — 同上，登记为已知限制，不承诺稳定性；不为断链做重试放大（沿用既有 10s 超时 + 5 分钟周期）。
- **`funding-check` 的 advisory 语义（`validUntil` 仅 1 分钟）** — 展示用途可接受，登记为「预览而非权威账本」。
- **AMR 文件在多档位账号下无 `prod`** — 判 `no-credentials`（不猜档位），由用户在 `vela login` 后产生 `prod`。
- **两次读 AMR 文件可能出现瞬时不一致** — 影响面仅为「有凭据但端点读不到」，此时适配器回落 `defaultBaseUrl` 并发起一次请求，失败即降级为 `error`，不产生错误数值。
- **`/state` 与轮播成员从三家变五家** — `routes/state.ts` 与 `view.ts` 均由 `PANEL_PROVIDERS` 驱动，属预期变更；需同步既有测试里对成员数量的断言。

## 参考资料

- `历史计划文档` — 两家端点的契约、真机响应、已否决备选与待拍板项（D1/D2/D3 已由人拍板）。
- `packages/dsh-cost-panel/src/behaviors/balance/opencode-go.ts` — 同构样板（逐窗省略 + 主维度回填）。
- `packages/dsh-cost-panel/src/behaviors/credentials.ts` — 两级解析链形态与「不缓存、永不抛错」纪律。
- `packages/dsh-cost-panel/src/shared/types.ts` — `PanelProviderId` / `PROVIDER_LABELS` / `BalanceView` / `percentByWindow` 契约。
- `AGENTS.md` 与 `.kiro/steering/roadmap.md` 阶段 3 — 目录命名、验收命令形态、版本 lockstep 与「一份 spec 两家 provider」的拍板。
