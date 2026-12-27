# 调研日志：20261123-cost-panel-channel-members

## 调研范围

扩展类（既有 `dsh-cost-panel` 包的成员模型改造），按 `design-discovery-light.md` 执行：扩展点分析、依赖检查、集成风险评估。无新增第三方依赖，故无库选型调研。

## 代码集成点（实测）

| 位置 | 现状 | 对本特性的意义 |
| --- | --- | --- |
| `src/shared/types.ts:22-30` | `PanelProviderId` 五家联合类型 + `PANEL_PROVIDERS` 常量 | 成员面的根；需保留（作为读数方案），另立通道标识 |
| `src/shared/types.ts:325-328` | `ConfigProviderKind = PanelProviderId`、`CONFIG_PROVIDER_KINDS` | 额度类型 = 读数方案，值域不变 |
| `src/shared/types.ts:339-350` | `ConfigProviderInstance.sourceProviderId: PanelProviderId` | 需放宽为 `string`（通道标识） |
| `src/behaviors/config.ts:159-166` | `sourceProviderId` / `kind` 的 schema 均由 `PANEL_PROVIDERS` 派生 | `sourceProviderId` 改为非空字符串；`kind` 不动 |
| `src/shared/config.ts:295-314` | `migrateLegacyProviders` 用 `kind: id` | 新模型下仍成立（老值两域都合法），**无需数据迁移** |
| `src/behaviors/harness-providers.ts:54-60` | `HARNESS_TO_PANEL` 五条别名表 | 需退役：表外通道不再判 `unsupported` |
| `src/behaviors/harness-providers.ts:177-186` | `PANEL_DISCOVERY_ROUTES` 按 provider 列的凭据目标 | 需改为按通道名直接查 `llm-pi-ai.providers.<id>.apiKeyEnv` |
| `src/behaviors/harness-providers.ts:200-225` | 只读 `apiKeyEnv` | 需新增读 `baseURL`（通道自己的端点） |
| `src/routes/state.ts:74-135` | 候选 = 存在 ∩ 凭据；不可选两档原因 | 改：候选 = 全部通道 − 账号类，凭据不可解析；原因改 `account-credential` / `no-credentials` |
| `src/behaviors/balance/registry.ts:41-119` | `CHANNELS` 五条 spec + `ADAPTERS` | spec 的端点改由通道提供；adapter 的返回视图改带通道 id |
| `src/behaviors/balance-scheduler.ts:490,580,595,686` | 用 `instance.sourceProviderId` 去找 spec | 改为「按 `kind` 取方案、端点取通道的 baseUrl、凭据取通道」 |
| `src/routes/shared/instance-ops.ts:116-125` | `panelChannelOf(kind)`：断言 kind 归属它自己 | 删除该等式：`kind` 与 `sourceProviderId` 可以不同 |
| `src/client/components/settings/add-provider-dialog.tsx` | 两个下拉（provider / 额度类型），不可选条目两档文案 | 第二下拉语义改为「读数方案」，第一下拉候选放开 |
| `src/shared/protocol.ts:227-336` | `InstanceQuotaView` / `ProviderCandidate` / `ProviderUnavailableView` | 前两者 `providerId` 放宽为通道标识；不可选原因改枚举 |

## 外部验证

- `GET https://opencode.ai/zen/go/v1/usage`（无效 key）→ 401
- `GET https://opencode.ai/inference/go/v1/usage`（无效 key）→ 401
- `GET https://api.deepseek.com/user/balance`（无效 key）→ 401

三者均为 401 而非 404，说明端点在。**但 `inference` 与 `zen` 两版 `/usage` 的响应形状是否同构仍未验证**（需要真实 key）。本设计已不再依赖「自动识别端点形状」——读数方案由用户手选，端点用通道自己的——故该未验证项降级为「用户若选 `opencode-go` 方案去读 `opencode-go-2` 通道，需实测确认能读出数」，列入任务的可选验证。

## 设计决策

1. **通道与读数方案解耦**（用户 2026-11-23 定）：`sourceProviderId` = 通道（实例级，如 `opencode-go-2`）；`kind` = 读数方案（品牌级，五套，不重复）。卡片标识取通道。
2. **读法不自动识别**：不做端点协议匹配、不做名字归族、不做逐通道登记。读法由用户在下拉里手选，端点与凭据取所选通道。
3. **账号类排除判据**：常量 `ACCOUNT_PROVIDER_IDS = ['deepseek-account']`（来源：`llm-deepseek-account` 注册的 provider），外加「名字以 `-account` 结尾」兜底；不用名字前缀归族。
4. **不可选原因改两档**：`account-credential`（账号登录通道，无 API key）与 `no-credentials`（凭据不可解析）；`unsupported` 退役。
5. **无数据迁移**：老实例的 `sourceProviderId` 与 `kind` 取值在新值域内均合法（通道名仍是通道名，方案名仍是方案名），类型放宽即可。

## 综合

- **泛化**：把「五家成员」泛化为「通道 × 读数方案」两个正交维度。接口按两域设计（`ChannelId` / `ReadingSchemeId`），实现范围仍限于当前需求：不引入通用探测、不引入第三方协议表。
- **采纳与自建**：账单接口无业界标准（OpenRouter `/credits`、DeepSeek `/user/balance`、Command Code `/credits`、OpenCode `/usage` 字段各异），故读数方案必须自持代码；不引入任何外部适配层。
- **简化**：删除三样东西——`HARNESS_TO_PANEL` 别名表、端点协议匹配层、`unsupported` 读数档。三者都是「自动判断通道能不能读」的残留，在用户手选读法后不再需要。

## 风险

- 用户在同一通道上选错读数方案 → 取数失败。可观察、可改；不做预防性校验（会重新引入猜测）。
- `opencode-go-2` 的 `/usage` 形状若与 `zen` 不同，选了 `opencode-go` 方案的实例会显示读取失败——这属于方案与端点不匹配，不是本设计的缺陷。
- 账号类判据依赖名字约定；若未来账号插件换 provider 名，需同步常量（design 已列为约束）。
