# 调研与设计决策

## 概要

- **功能**：`20261114-cost-panel-config-providers`。调研分两轮：第一轮定候选面的口径（known / selectable 两层），第二轮定凭据来源与它在候选面里的判据。
- **调研范围**：扩展（既有插件 + 既有宿主面），按轻量发现流程执行。
- **关键发现**：
  - 存活宿主上 provider 配置**不在** `$DSH_HOME/settings.yaml`，而在 profile 的 `cordis.patch.yml`，经宿主 `settings` 服务生效。
  - `llm-pi-ai.providers` 的键已包含 `command-code` / `open-design`，与面板 provider id 同名，且两段都带 `apiKeyEnv`。
  - 候选面此前由「三条官方路由的映射表求交」得出，故这两家被静默丢弃；DeepSeek 的入选依赖 `allowedModels` 偶然命中。
  - 凭据解析表 `PANEL_DISCOVERY_ROUTES` 对 `command-code` / `open-design` 恒为空数组，等于凭据链第二步不给这两家开门；同时面板自有 `providers[p].apiKey` 仍作链首步骤，构成与 DSH 并行的第二个凭据来源。
  - 实例级凭据存在两套口径：`/state` 的标记走窄口径（只认实例自己的 `credentialRef`），取数走宽口径（含路由发现）；写入面关闭后新建实例没有 ref，标记恒假。

## 调研日志

### 宿主配置的真源位置

- **背景**：用户报告新增实例弹窗的 provider 候选为空；需要确认插件读的配置面与宿主实际配置面是否一致。
- **参考来源**：`~/.dsh-plugins-workspace/profiles/web/cordis.patch.yml`、`~/.dsh/profiles/web/cordis.patch.yml`、DSH 源码 `packages/settings/settings/src/index.ts:302-332`。
- **发现**：
  - 两个 home 下都**不存在** `settings.yaml`（只有 `.bak-20260910-210513` 与 557 字节的 `.imported`）。
  - profile patch 以 `- id: <短名>` + `name: <包名>` + `config:` 的形式承载生效值；`agent-default-model`、`llm-pi-ai`、`llm-deepseek`、`llm-deepseek-account`、`subagent-model-selection-settings` 都在其中。
  - `SettingsForms.describe()` 返回的 `ns` 就是 `entry.options.id`（短名），与 patch 的 `- id:` 一致。
- **影响**：发现面必须以 `settings` 服务为主来源，`settings.yaml` 只能作回落；这也解释了同一响应里凭据 `configured: true` 而候选为空的现象（凭据走服务、候选走文件）。

### `llm-pi-ai.providers` 的实际键集

- **背景**：确认「DSH 里配了很多 provider 但候选只有三个」的减法发生在哪一步。
- **参考来源**：`~/.dsh-plugins-workspace/profiles/web/cordis.patch.yml`（`llm-pi-ai` 段）。
- **发现**：`providers` 的键为 `opencode-go`、`openrouter`、`command-code`、`open-design`，条目形态含 `api` / `baseURL` / `apiKeyEnv` / `displayName` / `models`。
- **影响**：键名与 `PanelProviderId` 同名，映射表可用恒等别名；被丢弃的两家是求交那一步减掉的，不是没读到。

### DeepSeek 的来源

- **背景**：DeepSeek 能出现在候选里，但依据不明确。
- **参考来源**：同一 patch 的 `agent-default-model`、`subagent-model-selection-settings`、`llm-deepseek`、`llm-deepseek-account` 段。
- **发现**：
  - `agent-default-model.provider` = `opencode-go`；`allowedModels` 里恰有 `deepseek-official`。
  - `llm-deepseek.config.models` 是 DeepSeek 官方直连的模型清单（非空即代表该通道已配置）。
  - `llm-deepseek-account.config.modelOverrides` 是账号体系的模型覆盖，**不含** provider 语义。
- **影响**：`llm-deepseek.config.models` 是 `z.array(catalogModel).default(DEFAULT_MODELS)`（DSH `packages/llm/llm-deepseek/src/config.ts:98`），**默认清单恒非空**——拿它当「已配置」判据等于把「插件装载」当「用户配好了这家」。故判据改为「该通道的凭据可解析」；`llm-deepseek-account` 不具 provider 语义，必须排除。

### 运行时验证

- **背景**：区分「插件没读到」与「宿主没给」。
- **参考来源**：`GET /api/dsh-cost-panel/state`（GUI `127.0.0.1:3081`）。
- **发现**：`providerCandidates: []`，同响应中 `deepseek` 与 `opencode-go` 的 `credential.configured` 均为 `true`、`ref` 已解析。
- **影响**：同一进程内两条链路结论相反，坐实「候选面的数据源选错」，与取数能力无关。

### 凭据来源与候选面的第三判据

- **背景**：用户反馈「新增弹窗里 Command Code 缺席，只报『凭据不可解析』」，以及「为什么每个实例还要配凭据、不能直接用 DSH 已配好的」。
- **参考来源**：`~/.dsh-plugins-workspace/profiles/web/cordis.patch.yml:38-42`（`command-code`：`apiKeyEnv: COMMAND_CODE_API_KEY`、`baseURL`、`models`）与同文件 `open-design` 段（`apiKeyEnv: OPEN_DESIGN_API_KEY`）；`src/behaviors/harness-providers.ts` 的 `PANEL_DISCOVERY_ROUTES` 与 `collectHarnessRoutes`；`src/behaviors/credentials.ts` 的三级链与实例级两个入口；`src/routes/state.ts` 的实例投影。
- **发现**：
  - 两家都在 `llm-pi-ai.providers` 的对象键里，会被 `collectHarnessRoutes` 收进 `activeRoutes`，也经 `HARNESS_TO_PANEL` 映射到面板成员——即「发现」与「存在判定」都已正确。
  - 减法是 `PANEL_DISCOVERY_ROUTES['command-code'] = []` 与 `['open-design'] = []`：凭据链第二步没有发现目标，只剩链首的面板自有 `apiKey` 与 `open-design` 的 AMR 兜底，于是 `command-code` 恒判「凭据不可解析」→ 出候选表 → 进说明行。
  - 面板自有 `providers[p].apiKey`（`credentials.ts` 步骤 0）是 DSH 之外的第二个凭据来源；写入面虽已关闭，读面仍在。
  - `/state` 的 `credentialConfigured` 用 `resolveInstanceOwnCredential`（只认实例 ref），而取数用 `resolveInstanceCredential`（含路由发现）。写面关闭后新建实例的 ref 为空 → 标记恒为「未配置凭据」，与取数结论相反。
  - 触点规模：`credentialRef` / `credentialConfigured` / 实例级解析入口在 `src` 16 个文件、`tests` 35 个文件出现。
- **影响**：结论是候选面第三判据不必改语义（仍是「凭据可解析」），要改的是**凭据解析的归属层**——从实例/面板自有迁到 DSH 的 provider 路由；发现目标表补齐后 `command-code` 自然回到候选，实例级凭据面可整层删除。

## 架构模式评估

候选面口径的三个候选：

| 选项 | 描述 | 优势 | 风险 / 局限 |
| --- | --- | --- | --- |
| A 面板成员 ∩ DSH 已配置 | 映射表补齐到五家，候选由发现结果求交得出 | 与「只从已配置通道里选」的既有语义一致；未配置的通道不出现 | 依赖宿主 provider 键名稳定 |
| B 面板五家恒全出 | 候选恒等于 `PANEL_PROVIDERS` | 实现最简、永不为空 | 用户可选到 DSH 里没配的通道，得到一张恒无数据的卡 |
| C DSH 全量 provider | 候选 = 配置里所有 provider | 与模型页一眼对齐 | 面板外的 provider 无 adapter，违反「不伪造数值」 |

选 **A**：它只在既有判据上补齐映射与来源，不改变「候选 = 已配置」的语义，也不引入无 adapter 的条目。

## 设计决策

### 决策：候选面拆成 known / selectable 两层

- **背景**：需求 1.3 / 1.4 / 1.5 / 1.6 / 4.6。评审指出「DSH 已配置」若以插件默认值为判据会恒真，需求不可唯一测试。
- **考虑过的备选**：① 承认「DeepSeek 恒列」（判据保留装载语义）；② 候选只列「凭据可解析」的通道（选定）；③ 只列 `agent-default-model` / `allowedModels` 明确指向的通道（漏掉用户在模型页单独配好的家）。
- **选定的做法**：两层分离——**known** = 面板成员 ∩ DSH 配置存在（供 `broken` 派生）；**selectable** = known ∩ 凭据可解析（供新增弹窗）。`HARNESS_TO_PANEL` 扩为五家别名表，发现来源以 `settings` 服务四命名空间为主、`settings.yaml` 回落。
- **理由**：两个问题不同——「provider 还在不在」决定实例是否损坏，「能不能读数」决定它能不能被选中。合成一层会让 key 失效被误判成 provider 消失（4.6 禁止），或让装载即入选、产出恒空卡。
- **取舍**：面板外的自定义 provider（`deepseek-modlens` / `tokenrouter`）仍不进 known——没有 adapter；但它们按 1.5 在弹窗说明行里点名，不静默消失。
- **后续事项**：单测钉住两层分离、DeepSeek 不靠默认 models 入选、凭据缺失的家不进 selectable 但仍在 known、配置与凭据变化后下一次 `/state` 跟随。

### 决策：发现每请求现取，不跨请求缓存

- **背景**：`/state` 是 client 轮询端点，`getActive` 现为 `() => probe.refreshActive()`；`describe()` 每次遍历全部 profile 条目。
- **考虑过的备选**：① 每请求现取（选定）；② 短 TTL 缓存（如 2s）；③ 接宿主配置变更事件。
- **选定的做法**：每请求现取，`/state` 组装时调一次 `refreshActive()`，不做跨请求缓存。
- **理由**：把 1.6「下一次刷新时跟随」变成唯一可测口径（= 下一次 `/state`），实现最简、无失效窗口；代价是每次组装多跑一次 `describe()`。
- **取舍**：profile 条目多时 `/state` 变慢；若日后成为瓶颈，改 TTL 必须同时改 1.6 的判据，否则测试失去判据。
- **后续事项**：单测断言一次 `/state` 只触发一次发现。

### 决策：不可选条目要在弹窗里点名

- **背景**：模型页可见的 provider 数会多于候选数（账号条目、面板外通道、凭据缺失的家），用户无从判断缺的是哪一类。
- **考虑过的备选**：① 静默省略（`docs/limits` 登记即可）；② 弹窗说明行点名原因（选定）。
- **选定的做法**：对「DSH 已配置但未入选」的 provider 显示一条只读说明行，点名不可选原因（本面板不支持读数 / 凭据不可解析），不提供点击入口。
- **理由**：bug 报告的原始困惑就是「明明这么多为什么只有三个」；只修数据不对齐、不解释差集，同类困惑会以新 bug 回归。
- **取舍**：多一个文案键（`instanceCandidatesHint`）与一条渲染分支，无交互成本。
- **后续事项**：单测覆盖说明行的条目集合与原因文案，且说明行内无可交互控件。

### 决策：`HARNESS_TO_PANEL` 保持别名表语义，不做成员表

- **背景**：映射表此前被当作「哪些路由算面板通道」的过滤器，导致缺口。
- **考虑过的备选**：把 `PANEL_PROVIDERS` 直接当候选来源（B）；或让映射表兼做取数能力登记。
- **选定的做法**：映射表只回答「这个路由名/键名对应哪个面板成员」，取数能力仍由 `PROVIDER_KINDS` 与 adapter registry 决定。
- **理由**：两个问题不同源——前者是命名归一，后者是取数能力；合成一张表会让「新增一家通道」同时要改两处语义。
- **取舍**：新增通道时要在三处登记（`PANEL_PROVIDERS`、`PROVIDER_KINDS`、`HARNESS_TO_PANEL`），换来的是每处职责单一。

### 决策：凭据来源收敛到 provider 级，实例不再持有凭据

- **背景**：需求 1.3 / 1.12 / 2.6 / 2.7 / 5.7。候选面第三判据需要一个唯一可测的凭据来源；实例级凭据与「面板不管理凭据」自相矛盾。
- **考虑过的备选**：① 保留实例级 `credentialRef`，只把 `/state` 的标记改宽口径（最小改动，但两套口径仍并存，凭据界面的存在仍无理由）；② 保留只读凭据展示（上一轮口径，用户已否决）；③ 凭据整体归 provider、实例与所有界面不再有凭据面（选定）。
- **选定的做法**：`credentialRef` 从实例值面、schema、`/state` 投影与所有界面移除；凭据链只剩 provider 级一条（DSH 路由显式 `apiKey` → 路由 `apiKeyEnv` → 仅 `open-design` 的 AMR）；`PANEL_DISCOVERY_ROUTES` 补齐五家，`command-code` 指向 `llm-pi-ai.providers.command-code`。
- **理由**：DSH 里一个 provider 只有一份凭据，实例再存一份必然与它打架；收敛后「可解析」只有一个定义，候选面、取数、说明行三处读同一个结论。
- **取舍**：同 provider 的多实例共用一份凭据，额度结论相同，实例只差名称与阈值——多实例从「多份订阅各读各的」退化为「同一额度按多套阈值各判一次」。这是需求 2.7 的显式口径，不是遗漏。
- **后续事项**：单测钉住五家发现目标、`command-code` 进候选、凭据消失后不判损坏、同 provider 两实例额度逐字相同、卡片与 `/state` 无任何凭据字段。

### 决策：面板自有 `providers[p].apiKey` 退场，只留迁移判据

- **背景**：`credentials.ts` 步骤 0 读 `config().providers[providerId].apiKey`——那是本包 v0.6 时代的凭据写面，写入已关闭但读面仍在，等于与 DSH 并行的第二个来源。
- **考虑过的备选**：① 保留读面（兼容旧配置里仍有值的用户）；② 完全移除该字段（迁移判据「这一行当年是否配置过」会丢信号，只配了 key 的旧行会被判为未配置而漏迁）。
- **选定的做法**：读面退场（不参与解析），字段与 `role('secret')` 保留在旧 `providers` 行里仅供迁移判定；任何界面与 `/state` 都不回传它的值。
- **理由**：凭据只能有一个来源（需求 1.12），而迁移的完整性依赖「旧行配过什么」这一历史信号，两者不冲突。
- **取舍**：schema 上仍留着两个只是迁移用的字段，属已知冗余；迁移窗口过后可另开一票清理。

## 风险与缓解

- 宿主改 provider 条目 id 或键命名 — 发现退回 `settings.yaml`（通常为空），此时 known 与 selectable 同时为空：表现为候选为空且全部实例判损坏。已登记 `docs/limits/cost-panel.md`，并把「四命名空间」写进 Revalidation Triggers。
- 面板外 provider 被误加进 known — 「本面板支持读数」与 `PROVIDER_KINDS` 双重约束；单测钉住 `tokenrouter` 这类键不进 known，但必须出现在不可选说明行里。
- 每请求 `describe()` 拖慢 `/state` — 已知取舍；若改为 TTL，须同步修 1.6 的「下一次刷新」判据，否则该需求失去可测性。
- 候选表被 client 缓存导致与实际配置不同步 — 候选只经 `/state` 下发，store 每次重读整体替换，不做本地缓存。
- 同 provider 多实例重复取数 — 已知代价：额度结论相同但各发一次请求。不去重是有意取舍（去重要把缓存键与凭据归属绑在一起）；若日后成为负担，按 provider 聚合取数再投影。
- 发现目标表写错命名空间 — 该家会永久不可选且不报错。用「五家发现目标齐全」的单测钉住表内容，而不是只测行为。

## 参考资料

- `packages/settings/settings/src/index.ts:302-332` — `SettingsForms.describe()` 的 `ns` 与 `value` 形状（本机 DSH 实现 checkout）。
- `~/.dsh-plugins-workspace/profiles/web/cordis.patch.yml` — 存活宿主的 profile 配置（判定本机实际键集的证据）。
- `docs/limits/cost-panel.md` — 跨通道组合、候选面来源与降级口径的已知限制登记。
