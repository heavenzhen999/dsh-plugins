# dsh-cost-panel 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装与配置（见 [包 README](../../packages/dsh-cost-panel/README.md)）。本包依赖的宿主槽位、官方 DOM 锚点、官方样式模块与官方会话事件面都不是公开 API，任一项改名或结构变更的默认后果是**静默失效**（不报错、不崩，功能消失或数值回退）。

## 依赖的非公开契约

- **宿主按包配置槽**
  - 字面量：卡经 shared `registerBundleConfigPage` 注册到官方 keyed 槽 `plugins.bundle.config`：槽 key 逐字等于包名 `@heavenzhen999/dsh-cost-panel`，取数用配置命名空间 NS（profile 条目 id `heavenzhen999-dsh-cost-panel`，同时作注册项
    `locale`），注册项不带 `order`，卡序与落位由宿主决定
  - 失效后果：宿主不声明该槽、或槽 key 与包名不一致 → 本卡**静默不出现**（无报错可查）；同一 key 第二次注册 → 宿主直接抛错（shared 注册器按 `ctx` 去重，重复注册连取数都不发生）；`configForms` 缺席 → 页面按字段默认值成页并给一句范围说明
- **侧边栏槽的 owner / kind**
  - 字面量：`sidebar.footer.action` 的真实声明在 `@deepseek-ai/dsh-client-ui-sidebar`（**不在**本包 SDK 依赖内），本包按上游 `.d.ts` 做本地 `SlotMap` 镜像
  - 失效后果：上游改 owner / kind → 镜像不自动跟随，槽注册与渲染在运行期不匹配（余额卡不出现）
- **设置卡样式自持**
  - 字面量：卡的块级几何与色值全部由本包 `src/client/components/settings/settings-card.module.css` 自持：`.card` 是竖排块容器（`data-cost-panel-card`），实例条 `.instanceCard` 与空态 `.empty` 用 `0.5px` 描边、`--dcp-line` 与宿主 `--dsw-radius-md` 圆角，间距取本文件 `--dcp-*` token。这些数值的最初来源是官方 `ui-settings-plugins/PluginCard.module.css`，该模块不在 0.4.0-rc.1 基线内，没有可跟随的上游来源
  - 失效后果：自持取值与宿主卡列分叉 → 一列圆角折叠卡里出现"无边框 + 恒展开"的异类，且宿主改版不会自动跟随。守卫：`tokens.spec.ts` 扫本文件字面量色值；[shell-css-consistency.spec.ts](../../packages/dsh-plugin-shared/tests/client/components/shell-css-consistency.spec.ts) 只覆盖共享组件 module 的键面与插件 CSS 的页面底色 token 纪律，不比对卡壳几何
- **宿主会话事件与用量投影面（非公开契约）**
  - 字面量：`session/event` 三种事件的 payload 形状：`assistant/message`（`data.usage`）、`assistant/attempt`（`data.stream` 尾部 chunk 的 usage）、`llm/retry-started`（`data.turn` / `data.step`）；`sessionQuery.traceSession()` 的返回形状（`ids` / `complete` / `unresolvedParentId`）；`sessionQuery.readSession(id)` / `filterSessions()` 的会话事件日志与 header 形状；`sessionProjections.getProjections(session, ['tokenUsage'])` 与 `getProjectionsFromCache(header, ['tokenUsage'])` 的快照形状（`asOfSeq` / `values.tokenUsage` 四桶 / `meta.tokenUsage.error`）；`@deepseek-ai/dsh-token-meter/client` 的 `deriveTurnTokenUsage()` 返回字段与生命周期判定
  - 失效后果：形状变更 → 投影适配拒收并回退事件折叠、读数偏差、轮次证明失败（`excludedTurns` / `unproven-turns`）或 `subagents` 枚举不全（**静默**，只表现为数字变化、`complete:false` 或缺口码）；本包不直接读会话 JSONL 文件，事件日志只经宿主 `sessionQuery.readSession` 读取，无可读事件且无投影时返回不可读读数
- ****五套读数方案的计费端点来源**（按方案解析，不等于「通道地址」）**
  - 字面量：`deepseek` / `opencode-go`：通道自身的模型推理地址（计费与推理同域，随通道地址变化）；`command-code`：固定计费根 `https://api.commandcode.ai/alpha/billing`（该家推理地址是 `/provider/v1`，实际请求 `GET {该根}/credits`）；`openrouter`：通道地址，
    通道未配地址时回落 `https://openrouter.ai/api/v1`（实际请求 `GET {端点}/credits`）；`open-design`：本地 AMR 档案的 `profiles.prod.apiUrl`（两跳 `GET {apiUrl}/api/v1/workspaces/current` →
    `GET {apiUrl}/api/v1/workspaces/{id}/billing/funding-check`；端点与凭据同源 = 同一份档案的 `controlKey`，凭据面见「已知功能缺口」的凭据唯一来源条目）
  - 失效后果：**后果＝报错 / 拒绝**（该家红点 + 失败码 + 界面读取失败），不静默失效、不崩、不波及其它方案与其它实例。① **固定源两家（`command-code` / `open-design`）用的是厂商私有计费地址**，无公开契约、不承诺稳定性：上游改名 / 改路径 / 下线，或地址不可达（`timeout` / `network-error` 等既有 reason）→
    该方案读数降级为失败（`error` + `http-<status>` / `timeout` / `network-error`，卡片、实例名与阈值保留）；「上游变更时的安全降级」由集成用例 `packages/dsh-cost-panel/tests/host/behaviors/balance.spec.ts` 的「计费地址 404 → error(http-404)，401 →
    unauthorized（需求 2.5 / 2.6 不混淆）」承接。② **自建中转通道不兼容（通道指向自建中转时该方案的读数不成立）**：这两家的端点不取自通道地址，既不会改打中转地址、也拿不到中转侧的额度——要么读到厂商自己那份账，要么该根拒绝这枚中转凭据而表现为该家失败；端点不可由 `providers.<id>.baseUrl` 覆盖。③ **本地 AMR 档案缺失 / 不可读**
    → `error` + `no-endpoint`，零请求（不解析凭据、不发网络），且按需求 4.1 不跨厂商回落（不改用其它厂商的地址或凭据）；同域两套在「通道未配地址且方案自身无地址」时同样是 `error` + `no-endpoint`、零请求。

## 已知功能缺口（不修的理由）

- **A6 零落盘口径（限定读数链路）**：会话用量读数**不落盘**（本包不写任何会话用量文件；事件日志经宿主 `sessionQuery.readSession` 读取、投影经宿主服务读取，本包只持有有界 delta LRU 快照）。直接证据：`~/.dsh/cost-panel/sessions/`（即 `<DSH_HOME>/cost-panel/sessions/`）**目录不存在**——本版已无创建该目录的代码路径。**例外（不在「零落盘」断言范围）**：余额面仍落盘
  `<DSH_HOME>/cost-panel/balance-cache.json`（存上次成功余额与 `fetchedAt`，`mode 0o600`、目录 `0o700`、tmp + rename 原子替换、序列化后自检命中 `apiKey` 即拒写，**不含**任何密钥字段）——这是"重启首帧即显示上次余额"的代价，不做关闭开关。断言范围只覆盖会话用量读数链路。**缓存收件判据**：
  `status` 为成功（`ok`）**且**至少带一项可用数值（绝对额 `total`、剩余额 `remaining`、百分比 `percentUsed` 之一，或三维度百分比 `percentByWindow` 非空）；订阅窗口通道（`currency: null`，无币种、只有百分比）的视图**也会**入缓存。失败占位**仍不入库**（v0.7.0 起已无"禁用占位"这一形态），
  因此本轮没有合格视图时跳过写盘、不覆盖历史成功值。**新鲜度口径（v0.7.0）**：缓存文件里的视图**不带** `stale` 标志（该字段已整体删除），载入回填也不置位——值有多旧由各自的 `fetchedAt` 自证，host 读取面同样不再按 `now() - fetchedAt > refreshMs` 二次判定「过期」（卡面因此没有「已过期」徽标；hover 的 `title`
  诊断改按 `fetchedAt` / `status` 判定，能力保留）。
- **A2′ 与旧面板的口径差异**：本版读数**不含计价、不含金额**，数据来源为宿主 `tokenUsage` 投影（live / 投影缓存）为主、经宿主 `sessionQuery.readSession` 读取事件日志兜底并归集完整轮 reasoning / routes；本包不直接读会话 JSONL 文件、不落盘用量，与旧的「会话 JSONL + 计价换算」口径不同。旧版能力已**整体移除**：会话费用统计、价表（预设 + per-provider `priceTable`）、`estimate`、账本与 `priceOverrides`；官方 `stat-dialog`
  费用注入区块与插件自带 chip 一并删除，**无替代 UI**（费用不再出现在界面上）。不修的理由：用户裁定"只留读数、不输出金额"，双口径会让同一数据出现两处解释。
- **schemastery 对已删键原样透传**：`idleBusy` / `priceTable` / `priceOverrides`，以及 v0.7.0 删除的 `enabled` / `forceInCarousel` / `autoDisabledAt` / `autoDisableReason`（逐家行内）、顶层 `autoDisable` 与逐家
  `progress.show`（进度条显隐开关，v0.7.0 起进度条恒按 `progress.dimension` 显示）等**未声明键**不会被 schema 拒绝，而是**原样透传不报错**（`tests/host/behaviors/config.spec.ts` 已固化该行为）。据实口径：**旧配置里的残留旧键不会崩，被忽略透传，且 v0.7.0
  起这些键已无任何读点**（清理与否都不影响行为）。不修的理由：透传是 schemastery 的既有行为，收窄需要额外拒绝逻辑，而残留键不影响任何生效路径。
- **「键名迁移留待后续」的保留 locale 键**：本版只删不迁，改名留待后续版本。①`chipCurrencyCNY` / `chipCurrencyUSD` / `settingsPriceInvalidNumber` —— 键名仍含 `chip` / `Price` 字样，但**消费面仍在**（分别用于余额卡币种符号与设置卡数值校验提示），故保留原键名；②`settingsHint`
  —— **文案已改而键名未变**（现文案为"余额轮播与 Provider 设置。"，键名仍叫 `settingsHint`）。不修的理由：改名需同时改键集类型与两份 spec 的键登记表，属独立提交面，本版不做。
- **`session_usage` 只读工具的形状要点**：参数仅两个——`scope`（`'session'` 缺省 / `'session-with-subagents'`）、`mode`（`'cumulative'` 缺省 / `'delta'` = 自本会话上次调用以来），**不提供**时间窗 / 轮次 / 模型筛选；非法值在 schema 层被拦截。
  返回形状：`scope` / `mode` / `sessionId` / `asOf`（**epoch ms**，不是 ISO 串）/ `seqFrom` / `seqTo`（目标会话本次实际覆盖的事件序号闭区间，空或未覆盖为 `0..-1`）/ `turns` / `steps` /
  `buckets`（四桶 `uncachedInputTokens` / `cacheReadTokens` / `cacheWriteTokens` / `outputTokens` 恒出，`reasoningTokens` 仅完整轮全部上报时出现）/ `coverage`（`complete` / `sources` / `gaps` / `usageReports` /
  `reasoningReports` / `completeTurns` / `excludedTurns`，`subagents.coverage` 可带 `unresolvedParentId`）恒出；`reasoningRatio`、`routes[]`（仅 `{provider, model}` 去重清单）与 `subagents`（仅 `scope='session-with-subagents'`）条件出现，不存在的键不输出。
  省略与占位语义：**未上报 ≠ 0**——`buckets.reasoningTokens` / `routes` 在任一完整轮缺上报或归因时整体省略，绝不填 `0` 或部分求和；`reasoningRatio` 仅在累计模式、reasoning 可证、`complete:true` 且 `outputTokens>0` 时出现；delta 省略 `routes` 与 `reasoningRatio`。
  来源与完整性：事件日志经宿主 `sessionQuery.readSession` 读取，四桶按 live `tokenUsage` 投影（`projection`）→ 投影缓存（`projection-cache`，不跨格式）→ 事件折叠（`events`）选源；不可读为 `seqFrom:0` / `seqTo:-1` / `sources:['none']` / `gaps:['unreadable-session']` / `complete:false`，与真实空会话（`complete:true`、合法来源）区分。缺口码全表：`unreadable-session` / `unreadable-descendant` / `events-unavailable` / `incomplete-turns` / `unproven-turns` / `descendants-incomplete`。完整契约见 [内部契约 §2.1](../projects/internal-contracts/cost-panel.md)。
- **`opencode_go_quota`「无法判定」被读成「不可用」（已下线口径，v0.10.0 起不修）**：该工具已在 v0.10.0 由 `cost_route_pick` 取代并连同具名判定一起删除；它当时在抓取失败、从未成功、或三个窗口一个都没有数据时一律回 `available:false`，在 `available` 这一个字段上「额度真的不够了」与「没有数据」
  **不可区分**——抓取链路故障期（凭据写错、通道限流、宿主刚启动还没跑完首轮刷新）里，模型读到的是「不可用」而非「未知」，据此做降档/拒答决策时会把「没数据」当成「没额度」。**历史不修的理由**：调用方要的是**二值放行信号**，`available` 保持严格布尔才不给下游留三态分支；不确定性由 `reason`（`no-data` / `fetch-failed` vs
  `<维度>-exhausted`）与 `sourceStatus` 显式承载。**新口径**：`cost_route_pick` 不再返回 `available`，数据缺失与明确不可用改由 `skipped[].skipReason` 区分（`status-missing` = 额度状态缺失、`unavailable` = 明确不可用），阈值能力改为**按实例各自配置**（实例卡的限制模式 +
  该实例自身的三窗口下限），不再有单 provider 专属的阈值结构。
- **后代枚举可能不全（fail-open）**：`subagents.count` 只计"枚举到**且可读**"的后代（不含目标自身与不可读后代）；`traceSession()` 返回 `complete:false`（祖先链断裂）或抛错时 `descendantEnumerator` 返回 `{ ids: [], complete: false }`（只 `warn`，不抛错），`count` 只是**下界**，由 `subagents.coverage.complete:false`、`gaps:['descendants-incomplete']` 与可选 `unresolvedParentId` 暴露；不可读后代不计入 `count` / 桶 / 计数，并加 `unreadable-descendant`。出处：组合根 `src/host/index.ts` 的 `descendantEnumerator` 包装。
- **未上报 / 不可证 reasoning 的通道**：`buckets.reasoningTokens`、`routes` 与 `reasoningRatio` **整体省略**（绝不填 `0`，不部分求和）；未结束、缺结束边界或无法证明的轮次按 turn 去重计入 `coverage.excludedTurns` 并给出 `incomplete-turns` / `unproven-turns`；可信度由 `coverage.reasoningReports` 与 `usageReports`、`completeTurns` 与 `excludedTurns` 暴露；本包**不**替调用方决定是否降档。
- **`settings` 服务可达性已证实，且 `describe` 是唯一设置读面（rc.2 复核）**：第三方插件能稳定拿到 `settings` 服务，读法只有一条——`describe({ redactSecrets: true })` 的脱敏投影（宿主不提供 `get(ns)` 兼容读取面，本包也不再按任何其它形态取数）；provider 发现与 `/state`
  的凭据引用都走这同一条读面，`apiKey` 在投影里恒为 `undefined`，本包只取 `apiKeyEnv` / `baseURL` 与模型配置。拿不到 `settings` 服务 → 该通道跳过（无端点、无引用、不进候选），**不回落任何配置文件**；用户只能**手改宿主的 provider 配置**（profile 的 `cordis.patch.yml`，经 settings
  服务生效；v0.7.0 起设置卡不提供密钥 / 网关输入，卡上是只读凭据面 + 阈值/进度配置）。
- **凭据唯一来源 = DSH 模型配置里该 provider 那一份，面板没有凭据面（v0.9.0 收口）**：实例**不再持有凭据**——18.2 起实例 schema 去掉了 `credentialRef`，实例只承载关联 provider、额度类型、名称与三窗口阈值；凭据一律经宿主凭据服务解析：发现探针从脱敏设置投影取该通道的凭据引用名（`apiKeyEnv`，
  `src/host/behaviors/harness-providers.ts` 的 `credentialRefOf`），再经 `ctx.credentials.resolve(ref)` 取数与来源（`src/host/behaviors/credentials.ts`）；面板不读 `apiKey` 明文、不自行生成掩码，`masked` 只取宿主
  `credentials.describe(ref).masked`（宿主给不出即 `null`）。**唯一例外是 Open Design**——该家 DSH 侧配的是模型网关（`amr-link`）密钥，对计费接口（`amr-api`）恒 401，两种钥匙不通用，故它不取宿主引用、只认本机 AMR 档案的
  `profiles.prod.controlKey`（`source: 'amr-profile'`，是**唯一来源**而非兜底：即便 DSH 为该通道配了 `apiKeyEnv`，解析结果仍是控制密钥），发现目标表里该家刻意留空；同一 provider 的多张实例各按该 provider 当前的凭据取数，跨实例的读数数值关系不作约定（需求 2.7 已改为不断言数值关系；本期 Open
  Design 只有一份 AMR 控制密钥，故其多实例读数同源）。界面侧：设置卡、实例卡与新增弹窗都**不提供**凭据输入控件、凭据状态标记或进入凭据界面的入口（需求 2.6），凭据弹层与相关文案键已随 19.3 删除；旧配置里残留的 `credentialRef` 键按 schema 未知键语义剥离、不再经任何界面或 `/state` 下发（写通道把它列为忽略键，
  `src/host/routes/instance-ops.ts:61-65`）。不修的理由：凭据值持久化是宿主职责，插件自建写入通道会与解析链形成双口径，且与「凭据明文不进配置」的边界互相撕扯。`writable`（取 `credentials.describe(ref).writable`）与 `configured` / `source` / `masked`
  仅作**只读展示**面下发、只落在 provider 行，不出现在实例视图上；deployment 未挂 `@deepseek-ai/dsh-api-settings-controller` 时 `writable=false`，展示与解析不受影响。
- **连续失败不再有"自动禁用"兜底**（v0.7.0 语义变更）：R4（连续失败 N 次 → 写回 settings 关闭该家）与逐家 `enabled` / `forceInCarousel` 开关、顶层 `autoDisable` 总开关整体移除；五家**一律抓取、一律进面板**，"可用"的唯一判据 = 有凭据（`credential.configured`）。后果：
  凭据写错或通道不可达的家会**长期反复失败**，只在连续失败 ≥ `FAIL_STREAK_BACKPRESSURE`(3) 次后按 `refreshMs × 2^k` 指数退避、封顶 1 小时（到点仍会重试，不会永久冻结）——面板上表现为该家一直红点，不会自动消失，需用户自行修配置。
- **「缺名称」的判据是 `label` 缺省或空串 `''`，只含空白的名称不算缺名称**（任务 6.2 / 需求 1.5、1.3；2026-11-17 裁决：不改行为，登记为已知限制）。表现：行内改名写入 `'   '` 这类全空白名后，卡片名称位**渲染为一片空白**，用户无法辨认这是哪张卡，也没有「未命名」标记（额度条取的是窗口短名与读数，不取实例名，本限制只落在卡片名称位）。口径出处：
  `src/host/routes/instance-ops.ts` 的「缺名称」判定只比 `label === ''`——把空白也算缺名就必须先 `trim()` 再判空，与同一条需求明文的「不做裁剪或去重改写」直接冲突，故实现选了不违反明文的一侧。**不修的理由**：这是「原样保存」的直接代价，改展示层回退（仅空白 → 显示 provider 名 + 「未命名」标记）
  会引入第二个名称口径（落库值与展示值分叉），须由需求层先裁决；本版维持落库值即展示值。
- **两条订阅窗口通道的实测口径（2026-11-19 真机复核）**：①**Command Code 已真机验证**——`GET https://api.commandcode.ai/alpha/billing/credits`（Bearer `user_…`）返回
  `{credits:{belowThreshold,creditThreshold,monthlyCredits,purchasedCredits,freeCredits}, windowLimits:{limited,exceeded,fiveHour:{used,cap,exceeded,resetAt},weekly:{…}}, sandboxAccess, sandboxMinutes
  }`；5h 与周窗按 `used/cap` 算已用百分比，**月度只有 `monthlyCredits`（剩余 credits，无上限字段）**，故面板按金额展示、不设阈值。②**Open Design 实测只返回两窗**——`funding-check` 的 `codingPlan.windows[]
  ` 只有 `durationSeconds` 18000 与 604800，**没有月窗**，故该家的阈值行不出现「月」；计费检查仍是预览语义（`fundingSnapshot.validUntil` 约一分钟）。③**OpenCode Go 的 `percent` 是已用比例**（`100 -
  percent` = 剩余，三窗 5h / 周 / 月），面板显示剩余。应对口径不变：**不认识就省略该窗**，最坏降级为 `failureView(id,'error','no-usage-windows')`，不编造数值。
- **三面额度结论同值，失败原因只在额度条与详情两处逐字出现（任务 10.1 / 需求 7.1–7.3；2026-11-17 收敛）**：设置卡「当前值」列、Sidebar 额度条与详情弹层读的是**同一个** `InstanceStateView.quota`，取值经 `src/client/behaviors/instance-quota.ts`
  两条判据各判一次（`usableWindowsOf` 判窗口格「有没有数」、`usableAmountTextOf` 判金额「能不能落地」，`readoutCellText` / `stripReadoutOf` 只做格式化与「读数行 / 原因行」的形态分派），故同一实例在三面的窗口数值逐字相同，非 `ok` 结论（加载中 / 失败 / 无凭据 / 无公开接口 / 损坏未取数）
  三面一律不落地数值。**差异只在失败原因的落点**：额度条与详情写字典原因文案（`余额获取失败` / `无公开余额接口` / `未配置凭据`，两处出自同一个 `stripReadoutOf` 的 `reason`），设置卡当前值列写设计稿的无数据口径 `—`——该列是 `5h 8% ≥ 20%` 形态的三列窄格，设计台旧批稿子的设置屏（稿已于 2026-12-07 移出仓，见
  `20261206-补漏清单.md` D-01）里 `.thr dd` 只有正文色（同屏 `18%` 低于 `≥ 20%` 仍按正文色画），同屏第四张卡的 `.thr dd` 写的就是 `—`，没有放整句原因的位置。档位色同理只在额度条与详情出，两面逐字相同（同一个 `toneClassOf`），设置卡不染色——**这条由 C2 的九条结构断言与 C2b 的行为断言钉住**：C2
  判设置卡当前值格的类名集合**逐字等于**它自己模块的单个值样式类（不是拿额度条模块的 `hot` / `out` 去比：两个 CSS module 的哈希不同域，跨模块比较恒真，整改轮前那条 `not.toContain` 即此，变异 M6 证实它抓不住任何东西）、并判该格不带 `data-window-tone` 属性 / 内联样式 / 条侧取色类名；C2b
  判「只渲染设置卡这一面时取色函数 `toneClassOf` 调用 0 次」，并留「条 / 详情那一侧 >0 次」的对照证明 spy 不是空转。变异 M6（给该格挂 `hot` 类并按暖色绘制）实测 C2 转红、M10（设置卡复用 `toneClassOf`）实测 C2 与 C2b 双红（明细见 `task-back/fix-10.1.md`）。**抓不到的边界**（判据面是
  `[data-thr-value]` 这个节点自身）：只要该节点自己的**类集合、`data-*` 属性、内联样式**三者都不变，就抓不到——包括改设置卡模块里 `.thrValue` 自身那条规则的 `color`，以及**改祖先 `[data-thr-cell]` 加档位类、再用后代选择器 `.thrCell.hot .thrValue{color}` 染色**（实测该形态 9 例全绿）。
  这两类都属样式表内部改动，不是本组用例能拦的。**不修的理由**：把原因塞进当前值列会在三个窄格各重复一遍整句，且要改设计稿已定的无数据形态；验收口径因此收敛为「三面对同一实例给出同一结论（数值逐字相同 / 无数据一律 `—`），失败原因在额度条与详情两处逐字相同」。用例：`tests/client/three-face-consistency.spec.tsx`（C1 / C2 / C2b
  / C3 / C3b / C4a / C4b / C5 / C6，共 9 例）。

**两项键表缺陷（只记事实）**：①「**必须删**」键表与实际消费面冲突 3 键——`chipCurrencyCNY` / `chipCurrencyUSD` / `settingsPriceInvalidNumber` 被列入删除清单，但 `src/client/components/panels/view.ts` 与
`src/client/components/settings/number-field-row.tsx` 仍在消费，
且「必须保留」清单未列它们；②`settingsHint` 在「必须删」与「必须保留」**两张清单中均遗漏**，而 `src/client/components/settings/settings-card.tsx` 仍在消费。执行期以「消费面仍在 → 保留」处置，键名迁移留待后续版本。

## `session_usage` 读数的旧→新对照、仍有限制与人工验证项

- **旧→新口径对照与已消除的旧限制**：

| 旧限制 / 旧口径 | 新口径 | 迁移影响 |
| --- | --- | --- |
| 冷会话降级：只从订阅起点计；订阅起点之前的历史事件不可用（依赖已 deprecated 的 `Session.snapshotEvents()` 内存快照，冷会话无 `Session` 实例） | 冷会话与历史会话经宿主 `tokenUsage` 投影（live 或 `getProjectionsFromCache`）或 `sessionQuery.readSession` 事件日志读取；`seqFrom` / `seqTo` 为实际覆盖闭区间（累计从 0 起），空或未覆盖为 `0..-1` | 不再以订阅起点作为下界；调用方按 `seqFrom..seqTo` 与 `coverage` 判断覆盖范围 |
| 读数只在插件加载后累积（进程重启 / 插件热重载后内存态丢失） | 每次读取按需解析来源，不常驻逐会话索引；reasoning / routes 从事件日志的完整轮归集 | 不再有「加载点」下界，也没有 `coverage.reasoningFromSeq` |
| 内存随轮数线性累积：每会话常驻 `counts` / `reasoningBySlot` 两个 `(turn, step)` 映射 | `UsageEventFold` O(1) 折叠、读取器不保存事件或逐槽 Map；仅 delta 维护上限 256 项的 LRU 快照（`seqTo`、四桶、reasoning 状态与可选值），淘汰后重置基线 | 常驻内存不再随轮次 / 步骤或会话数线性增长；超 256 会话淘汰后的下一次 delta 以 0 为基线重算 |
| `coverage` 只有 `usageReports` / `reasoningReports` / `reasoningFromSeq?`，顶层无 `complete` | 新增 `complete` / `sources` / `gaps` / `completeTurns` / `excludedTurns`，移除 `reasoningFromSeq`；顶层与 `subagents.coverage` 均有 `complete` | 调用方改读 `complete` / `gaps` 判断可信度；`reasoningFromSeq` 不再存在 |
| `routes[]` 为 `{provider, model, reports, buckets}` 逐事件累积 | `routes[]` 仅为 `{provider, model}` 去重路线清单，来自完整轮；不带逐路由桶 | 需要逐路由 token 拆分的调用方需另建数据源 |
| `reasoningRatio` 只要 reasoning 存在且 output>0（含部分覆盖） | 仅累计模式、reasoning 可证、`coverage.complete===true` 且 `outputTokens>0` 时出现 | 不完整读数不再给出可能失真的比例 |
| `buckets.reasoningTokens` 逐事件按槽累积 | 完整轮聚合且全部完整轮都上报时才出现；明确上报 0 保留 0，否则整体省略 | 未结束轮不补算；部分轮缺上报时整体省略 |
| 不可读会话返回 `seqFrom:0` / `seqTo:0` 的全零读数 | 不可读：`seqFrom:0` / `seqTo:-1`、`sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、四桶 0、无 reasoning / routes | 与真实空会话（`complete:true`、合法来源）可区分 |
| `complete:false` 仅表示后代枚举下界 | 还区分 `unreadable-session` / `unreadable-descendant` / `events-unavailable` / `incomplete-turns` / `unproven-turns` / `descendants-incomplete` 缺口 | 调用方按 `gaps` 区分缺失类型 |

- **仍存在的限制（据实登记）**：
  - **投影不含 reasoning**：live 投影与投影缓存只提供四桶（`uncachedInputTokens` / `cacheReadTokens` / `cacheWriteTokens` / `outputTokens`）；`buckets.reasoningTokens`、`routes`、`completeTurns` / `excludedTurns` 只能从经 `sessionQuery.readSession` 读到的事件日志按完整轮归集。事件日志不可读而投影可用时，四桶仍给出，但 reasoning / routes / ratio 省略、`complete:false`、`gaps:['events-unavailable']`。
  - **未结束轮不可补**：缺 `turn/end` 的未闭合轮、边界完整但 `deriveTurnTokenUsage()` 返回 `undefined` / 抛错、完整段之外带用量样本的轮次不补算、不混入精确汇总，按 turn 去重计入 `excludedTurns` 并给出 `incomplete-turns` / `unproven-turns`；仅当至少有一个完整轮且全部完整轮都上报 reasoning 时才给 `buckets.reasoningTokens`，全部完整轮都具备 `provider/model` 归因时才给 `routes`，否则整个字段省略（未上报 ≠ 0）。
  - **投影 / 缓存可能水位滞后而回退事件折叠**：投影或缓存只有在快照合法、无 `meta.tokenUsage.error` 且 `asOfSeq >= 事件尾部 seq` 时才采用；水位滞后、值缺失、形状非法或解码失败时按「live 投影 → 投影缓存 → 事件折叠」依次回退。投影缓存只认当前会话格式版本（读取不传 `acceptLowerFormatVersion`，**不跨格式**）。
  - **投影服务 / 缓存可能未挂载或缺失**：宿主未挂载 `sessionProjections`、方法缺失、调用抛错或快照畸形 → 降级事件折叠；缓存行不存在 / 解码失败 → 回退事件折叠；事件日志也读不到 → `unreadable-session`。服务在调用时惰性求值，启动后挂载也能读到，但挂载与否取决于宿主运行期。
  - **事件日志不可读时无法证明轮次 / 计数**：`sessionQuery.readSession` 缺失、抛错（会话损坏 / 读盘失败）时，`turns` / `steps` / `usageReports` / `reasoningReports` / `completeTurns` / `excludedTurns` 为 0、无 reasoning / routes / ratio、`complete:false`、`gaps:['events-unavailable']`（若投影可用，四桶来自投影且 `seqFrom:0`、`seqTo` 取投影水位 `asOfSeq`）。
  - **单次读取成本随日志长度线性**：每次读取对目标与每个后代经 `sessionQuery.readSession` 读取事件日志并折叠 / 归集完整轮，时间与日志长度线性相关；不常驻索引、不后台预读、不引入缓存层。常驻状态只有 delta LRU（上限 256），超过上限淘汰最久未用项，该会话下次 delta 以 0 为基线重算。
  - **无可用来源时降级为不可读**：事件与投影都不可用时返回 `seqFrom:0` / `seqTo:-1`、`sources:['none']`、`gaps:['unreadable-session']`、`complete:false`、四桶 0、无 reasoning / routes / ratio；任何 seam 异常都转为缺口码 / 不可读，不向模型抛错。四桶为 0 时须结合 `sources` / `gaps` / `complete` 判断，不得当作真实零用量。

- **工具注册的运行时校验与人工验证项**。已闭合：①`session_usage` 经**真实** `@deepseek-ai/dsh-tools` 的 `ToolRuntime.register` 跑完整校验链（`output.render` 必须是函数 + `assertSupportedJsonSchema` 保留字校验 + 保留名 `run_code` 检查）
  并断言执行产物通过真实 `validateJsonSchemaValue`，见 `tests/host/behaviors/apply.spec.ts` 的 M2 用例；②原注册处那次以 `never` 强行绕过参数形状检查的类型断言，已随 3.2「工具面拆分为一动作一文件」一并移除——旧的单文件工具注册面已不存在，工具面现落在
  `src/host/tools/session-usage.ts` / `src/host/tools/cost-route-pick.ts` / `src/host/tools/index.ts`，且该断言未被搬到新落点；`session_usage` 的参数与 `output.schema` 形状现由 `src/host/tools/*.ts` 直接 `defineTool` 声明并受
  `tsc` 检查。**仍需真实宿主运行期 / 人工验证，尚未自动化证实**：①真实宿主是否挂载 `ctx.sessionProjections`、真实冷会话调用 `getProjectionsFromCache` 是否命中；②真实冷会话 / 历史会话经投影缓存或 `sessionQuery.readSession` 的实际读取结果与水位；③真实长会话运行期表现（单次读取耗时 / CPU、delta 快照超过 256 项后的淘汰与重置、常驻内存表现）；④`register()` 返回的 disposer 是否随插件 fiber 卸载、热重载是否重复注册未证实；人工验收（`dsh plugin --profile web add` + 重启后核对余额卡 / 设置卡 / 工具清单）仍需由人执行，执行会话不触碰真实 `~/.dsh` profile。

## 实例化的已知限制（v0.8.0 起；v0.17.0 改为持久化领域）

- **实例与路由的唯一真源是持久化领域 `cost_panel`，写入不再触发插件重挂（v0.17.0 起，迁移后事实）**：领域声明为版本 1、单表 `state`、唯一键 `current`，记录两个可选字段 `configProviders` 与 `route`（字段缺失 = 从未持久化，与已持久化的空数组 / 空映射严格区分）。`POST` / `PATCH` /
  `DELETE /api/dsh-cost-panel/instances*` 与路由条目、限制模式写面都在同一进程内先经 zod 校验、再异步写入该记录；成功后立即可读，**调度器、四条 REST 路由注册与内存态都不重启**。失败语义：领域未就绪 / 形状非法 / 后端持久化失败一律原样上抛 → 端点 `500 write-failed`，写入前的有效数据不被覆盖；存量记录不合法时领域
  `open` 直接拒绝并进入失败态（不备份跳过）。
- **仅「导入成功后清旧配置键」会触发一次宿主重载（v0.17.0 起，迁移后事实）**：首次启用且领域为空、旧配置里仍有 `configProviders` / `route` 时，旧值先规范化为领域记录并等待写入成功，之后才用宿主 `configEditor.edit` 删除这两个旧键——该 `edit` 走宿主 loader 收敛，**会重挂本插件一次**；
  持久化与失败回滚均由宿主负责（`writeFileAtomic` 回写原文件），本包不持有配置副本。清键失败只告警：领域数据仍是唯一有效真源、读取不再回落旧键，清理在下次启动或下一次成功写入后重试；`configEditor` 缺席同理。重载后领域非空、旧键已清，不再导入也不再清键。
- **宿主未提供领域存储服务时按只读降级（v0.17.0 起，据实登记）**：装配期 `ctx.get('storageDomain')` 取不到（或领域 `open` 失败）时 `apply` 不阻塞、不抛错：读取回落旧解析配置投影（`configProviders` / `route` 旧键，够旧形态使用），写入一律失败（端点 `500 write-failed`，不静默丢弃、
  不改写插件配置）；服务在启动后才出现时，下一次读取触发惰性打开，就绪后读写恢复并读回已持久化的数据。该读取口的降级由 `tests/host/behaviors/storage-domain.spec.ts` 带 `// degrade: cost-panel-storage-domain` 的用例钉住。
- **旧 `providers` 行保持只读，回退版本看不到领域中的实例与路由（v0.17.0 起，据实登记）**：旧行不迁移、不退役、不改写；领域记录的 `configProviders` 字段**缺失**时仍按既有规则由 `providers` 行生成实例，字段一旦存在（含空数组）就不再生成。回退到旧包版本时，旧版本只看到已被清除的插件旧键与旧 `providers` 行，
  **看不到**领域里的实例与路由——领域数据保留、不删除，重新升级后恢复读取；本包不回写旧键，以免出现双源。
- **client 侧删除后的自动重读 = 已证实（v0.8.0 收口，任务 10.3）**：删除链路是 `api.removeInstance(id)` → `store.dropInstance(id)` → `store.reload()`（`src/client/components/settings/settings-card.tsx:301-321`）
  三面读同一份
  `instances`，摘一处即三面同帧生效；重读**确实发生**由 `tests/client/components/settings/delete-chain.spec.tsx` 的 D1（请求计数钉住重读）与 D2（逐档删到零）钉住，重读失败另有 D4 覆盖。写后能否看到新列表由 client 自己调 `reload()` 决定，不依赖插件重挂。

- **旧 provider 行三个可编辑字段在实例化后无卡面写入面（v0.8.0 起，据实登记）**：`providers.<id>.warnThreshold` / `lowThresholdPercent` / `progress.dimension` 原本由设置卡按 provider 逐行编辑；改为实例卡后，卡面只编辑实例的三窗口阈值（`updateInstance`），
  这三个字段不再有写入面。读到旧值仍按原语义生效（余额告警阈值、低额百分比、进度条维度），要改只能手改宿主的 provider 配置（profile 的 `cordis.patch.yml`，经 settings 服务生效）。不补写入面的理由：它们服务的是旧「按 provider 单张卡」的展示形态，实例化后同一 provider 可能有多个实例、字段归属不再唯一；
  若后续确实需要按实例配置告警阈值，应在实例 schema 上新增同名字段，而不是回到 provider 行写面。
- **实例读数已接线，原「9.1 落地前恒为无数据」两条限制已闭合（v0.8.0 收口，9.1 + 10.1）**：设置卡「当前值」列与 Sidebar 额度条的逐实例读数都取 `InstanceStateView.quota`（三面共用 `src/client/behaviors/instance-quota.ts` 的窗口 / 金额两条判据），不再有「读数为空是因为没有数据源」这一形态；
  原先收敛的两个单点仍在——设置卡侧 `src/client/components/settings/config-provider-card.tsx:411` 的 `readoutText(t, instance.quota, readoutColumn)`、额度条侧 `src/client/index.ts:178` 的 `quotaOf`（挂载面经
  `src/client/components/panels/register.ts`
  的 `SidebarPanelDeps.quotaOf` 传入）。钉值用例已按接线后的口径改写：`tests/client/components/settings/config-provider-card.spec.tsx` 的 C17 / C17b、`tests/client/three-face-consistency.spec.tsx` 的 C1 / C2 / C2b / C3
  / C3b / C4a /
  C4b / C5 / C6。现存的口径缺口改由本节「实例读数只进内存、不落盘」与「`providers[].balance` 与 `dataAsOf` 不刷新」两条承载。
- **侧栏折叠态（`wide=false`）不显示额度条（v0.8.0 起，据实登记）**：折叠侧栏宽 56px、槽位可用宽度仅 36–40px，而额度条是 250×48 的两行网格——设计台**没有**折叠形态的稿。挂载面 `src/client/components/panels/sidebar-strip-panel.tsx` 在 `wide=false` 时返回
  `null`（不渲染破版），
  代价是折叠时整条不可见，相比上一代少了那个 32×32 首字母圆标入口。不修的理由：首字母圆标属上一代表现形态，本 spec 的设计稿未覆盖折叠态，自造形态会与将来的设计稿分叉。**结论（2026-12-06 裁，A-05：不提供折叠入口）**：本形态不提供折叠入口——用户折叠侧栏后额度条整条不可见、展开即恢复；上一代的 32×32 首字母圆标入口属**能力回退**，不回补。登记见
  `docs/todo/20261117-cost-panel-strip-collapsed.md`；宽度口径（设计 250 vs 槽位实宽 248，额度条卡按 `width: 100%` 跟随槽位、无 `max-width` 护栏）见 `docs/todo/20261117-cost-panel-strip-width.md`。
- **「前往设置」/「打开设置」只导航到侧栏「插件」主面板里本插件的详情页，不打开设置面板本身（v0.8.0 起，据实登记）**：DSH 0.2.x 的 client 侧只暴露 `pluginNavigation.openBundle(packageName)` 这一个插件设置导航口（设置面板自身的打开状态由 `ui-settings-general` 的 shell store 自持，
  没有可用的服务面），故空态「前往设置」与详情脚钮共用 `src/client/index.ts` 的 `openSettingsSurface`。**具体行为**：点击后进入**侧栏「插件」主面板 → 该包（`@heavenzhen999/dsh-cost-panel`）的详情页**。本包的实例列表卡注册在宿主按包配置槽 `plugins.bundle.config`（槽 key 逐字取包名）
  ，由宿主渲染在包详情页 Settings 页签、Components 之前，故从该入口进来即能看到实例列表。**后果（据实登记）**：按钮文案叫「设置」，实际只是导航到详情页、不打开设置面板本身。**服务缺席时**（`ui-plugin-manager` 未装、或该 ctx 上取不到 `pluginNavigation`）：点击**无反应**——不抛错、不降级成别的面板、不改任何实例配置；`SidebarStripPanel`
  拿到 `undefined` 的 `openSettings` 时连入口都回落静态态（`data-static="true"`、`cursor: default`），不假装可点。不修的理由：打开设置面板本身并定位到某页签需要 DSH 侧的服务面，属宿主能力，本包内无法凭现有服务拼出；一旦该服务出现，只改 `openSettingsSurface` 一处。
  接线前的退化（`onOpenSettings` 未接、空态点了不动）已随任务 8.2 消除，由 `tests/client/components/panels/sidebar-strip-panel.spec.tsx` 的 D5/D6 钉住（空态点击调起一次设置导航、详情脚钮同源），服务缺席的「点击无反应」由 D7/D10 钉住（回落静态态、点击不抛错且无副作用）。
- **`document.hidden` 的暂停判据是「另写一份等价实现」而非复用（v0.8.0 起，据实说明）**：挂载面 `src/client/components/panels/sidebar-strip-panel.tsx` 的 `useDocumentHidden` 与 store 侧 `src/client/behaviors/store.ts` 的
  `isDocumentHidden`
  是**两处各自实现**（8.2 删除旧卡 `balance-footer-card` 后只剩这两处）。没有抽公共钩子的理由：挂载面要的是**订阅型**判据（`useSyncExternalStore` 读 `document.hidden`，可见性一变就重渲染），store 要的是**取样型**判据（每次轮询前读一次）；两者形态不同，硬合成一个钩子会把 React 依赖塞进
  behaviors。两处读的是同一个 `document.hidden`，行为等价、不会出现「轮询停了而轮播还在走」的错位。评审已判可接受（`task-back/review-7.2.md`）。
- **新增实例弹窗的二级下拉用共享 `Select` 的胶囊外貌，与设计台 `radius-sm` 方框偏离（v0.8.0 起，据实登记）**：设计台旧批稿子的新增实例屏（稿已于 2026-12-07 移出仓，见 `20261206-补漏清单.md` D-01）的两个字段是 `radius-sm` 方框，实际实现两级都用 `dsh-plugin-shared` 的 `Select`（胶囊
  trigger + 浮层菜单）。偏离的成因是「共享控件的基础外貌由 `dsh-plugin-shared` 单点定义、消费包不得另造」这条既有纪律：要严格贴稿得先改 shared 的 `Select` 外貌，属 shared 的公共面，不在本包内解决。影响面仅视觉（形态、圆角、展开层是浮层菜单而非内联选项列表），字段宽度、两级顺序、文案与关态逻辑均与设计稿一致。出处：
  `src/client/components/settings/add-provider-dialog.tsx` 与 `add-provider-dialog.module.css` 的模块头注。
- **手动刷新现为全量，单家刷新入口随旧卡删除（v0.8.0 起，据实登记）**：详情弹层脚的「刷新余额」接 `store.refreshNow()`（全量、纯读，由用例 D9 钉住）；旧的逐 provider「刷新」钮随 8.2 删除的 `balance-row` / `hover-group` / `balance-footer-card` 一并移除。口径依据：需求 7.4 只要求「定时 +
  手动」两类触发、未点名单家粒度，设计台旧批稿子的详情弹层（稿已于 2026-12-07 移出仓，见 `20261206-补漏清单.md` D-01）脚上只有一枚「刷新余额」，故不视为能力回退。单家刷新能力本身仍在：`src/client/behaviors/store.ts:88,292` 的 `CostPanelStore.refreshProvider` 与
  `src/host/behaviors/balance-scheduler.ts:168,752` 的 `refreshProvider` 都保留，只是当前**没有界面入口**。9.1「定时与手动刷新改为按实例」只把取数改成逐实例（`refreshNow()` 仍是全量触发、逐实例取数），**没有**顺手补单家 / 单实例的刷新入口——下一轮不要以为本版还有单家刷新按钮。
- **详情弹层 `z-index: 40` 是与同包弹层对齐的新口径，不是旧浮层的 990（v0.8.0 起，据实登记）**：8.2 删除的 provider 浮层用 990，新详情弹层 `src/client/components/panels/instance-dialog.module.css` 的 `.overlay` 用 40，
  与同包另一处弹层（`src/client/components/settings/add-provider-dialog.module.css`）同值。旧不变量只剩一半：**「低于模态 1000」仍满足**；**「高于 100 级提示层」不再满足**（40 低于官方 tooltip 一类 100 级层）。不视为破版的判据：`.overlay` 是
  `position: fixed; inset: 0`
  的整屏遮罩面板，不参与侧栏内容的层叠上下文，侧栏常规内容压不住它；用例 D4 只钉「`< 1000` 且等于 `add-provider-dialog` 的 `.overlay`」，不钉真实层级顺序。若将来出现「详情弹层与 100 级提示层同屏」的场景，需重新裁决层级。
- **5.4 / 5.6 的损坏态验收曾是组件级空转，真实装配的接线到 10.2 才补上（v0.8.0 起据实登记；14.3 起机制改写）**：5.4 落地时损坏判据依赖 `ConfigProviderCard` 上一个可选的候选表 prop（`providerCandidates`，缺席 = 「不知道 → 不损坏」的 fail-open），而 `SettingsCard` 在
  10.2 之前**从未把候选表传下去**，于是设置卡这一面在真实装配下**永远进不了损坏态**——5.4/5.6 的用例都是直接给卡片喂候选表，绕过了组合点，故当时全绿。10.2 补接线后由 `tests/client/recovery-three-face.spec.tsx` 的 C1 三面互比钉住。**当前机制（14.3 起）**：该 prop 已从组件上移除，损坏态改由 host
  用「存在」集合（`behaviors/harness-providers.ts` 的 `activeChannels`）与 `sourceProviderId` 求交后派生 `instances[].broken`，随 `/state` 与 `/refresh` 下发；client 的 `isInstanceBroken` 只读该布尔、不做任何推算（`broken === undefined`
  按「不知道 → 不损坏」）。留痕口径：5.4 票面正文不改，缺口归 10.2 补漏。同族的残留风险：组合根 `src/host/index.ts:417,472` 的 `getActive: () => probe.refreshActive()` 是生产把发现结果接到发现器刷新的唯一接线，**已由 `tests/host/behaviors/discovery-convergence.spec.ts`
  的 R1/R2（`:140-179`，真实 `apply()` + `vi.mock` 计数替身）钉住**——「生产真的每轮重读发现面」不再只靠人工核对；`/state` 与 `/refresh` 两条消费面由 16.1 的调用点收敛用例与 16.2 的跟随用例覆盖。
- **详情弹层（`instance-dialog`）缺焦点管理（v0.8.0 起，据实登记）**：已声明 `role="dialog"`（`src/client/components/panels/instance-dialog.tsx:279`），但没有焦点陷阱（打开后 Tab 仍可走到遮罩后的侧栏内容）、没有 `aria-modal`、关闭后不把焦点归还触发元素。旧
  provider 浮层本来也没有焦点管理，
  故这不是 8.2 删除的既有能力，属 8.1 起就存在的 a11y 已知缺口。补齐需同时做焦点陷阱、`aria-modal` 与焦点归还三件（打开即聚焦弹层、Esc/遮罩关闭后焦点回到触发条），缺任一件都会变成半真声明——只补 `aria-modal` 而仍可用 Tab 走进遮罩后内容，对外宣称的模态性就是假的。故 8.3 判为**只登记不改**；不修，需求层提出再补（2026-12-06
  裁）。
- **provider 在 DSH 侧消失即判损坏，实例卡保留（v0.8.0 起，据实登记）**：实例关联的 provider 从 DSH 发现结果里消失后，卡**不消失、不静默报错**，转为「已损坏」——禁编辑内容、零额度请求、只留删除一项，并说明可经 DSH 侧把 provider 改好后自动恢复（需求 4.1–4.5）。判据只有一条「在不在「存在」集合里」，且**只在 host
  一处求值**：`src/host/behaviors/harness-providers.ts:335` 的 `isInstanceDiscovered`（查 `activeChannels`）→ `src/host/routes/state.ts` 派生 `instances[].broken` 随 `/state` 与 `/refresh` 下发 → client 的
  `isInstanceBroken`（`src/client/behaviors/instance-kind.ts:44`）只读该布尔（`broken === undefined` 按「不知道 → 不损坏」），不拿候选表推算、不看凭据面，故不存在「host 判损坏、client 判正常」的分叉；恢复路径由 `tests/client/recovery-three-face.spec.tsx`
  的 C1 钉住。不修的理由：实例承载名称与三窗口阈值，静默清理等于丢用户配置；自动修复要跨到宿主写 provider，本包没有那个写面。
- **provider 发现只认宿主 `llm` 目录 + settings 脱敏投影，已无配置文件回落（rc.2 收口）**：通道存在性来自 `ctx.llm.listProviders()`，设置定位来自 `ctx.llm.listConfigurableProviders()` 的目录条目（`settingsNs` / `settingsPath`），本包按该路径从
  `settings.describe({ redactSecrets: true })` 的脱敏投影里取 `apiKeyEnv` / `baseURL` 与模型配置。旧路径已整体删除：不读 `$DSH_HOME/settings.yaml`、不内置命名空间探测表、不按宿主 profile 条目 id 猜测。后果：`llm` 缺席 → 空集（无通道可发现）；`settings` 缺席或目录条目缺
  `settingsNs` / `settingsPath`（或路径不是字符串数组）→ 通道仍在 `activeChannels`（`baseUrl: null`、无端点 / 引用 / 模型），不进候选表、以 `no-credentials` 进说明行，不报错。两种降级态分别由带 `// degrade: cost-panel-llm` /
  `// degrade: cost-panel-settings` 的用例钉住。
- **候选面与说明行的三条边界（v0.8.1 起，据实登记；v0.9.0 改口径）**：①**说明行只列进不了候选的通道**——`providerUnavailable` 与候选表出自同一次遍历（`src/host/routes/state.ts` 的 `buildCandidates`），遍历对象是发现结果的 `activeChannels`；
  被判入说明行的只有凭据不可解析一类（`no-credentials`），两表互斥、互补，同一 provider 不会两边都在；账号登录类自 v0.11.0 起不再进说明行（它直接进候选，读数走宿主账号服务的钱包接口，`account-credential` 类型保留但不再产出）。②**凭据可解析的自建通道与预置通道同等进候选**——候选表 = 「在发现结果里存在」∩（账号登录类 或
  凭据可解析），成员由发现结果决定，判据不区分预置条目与自建条目；凭据不可解析时该通道从候选表消失、以 `no-credentials` 进说明行，而在用实例照常取数、不判损坏（凭据面不参与损坏判定，完整口径归上一节的损坏条目）。③**说明行的条目集合与顺序由 host 定死**——顺序 = 发现结果路由的字典序，client 只渲染、不排序、不自行推算差集；该键缺席（旧 host）
  时说明行整体不渲染，不报错。不修的理由：三处都是既定口径——候选面按「可选取数」收窄是有意为之（凭据不解析的家选进去也读不到数），说明行按全量通道列出才是需求 1.5「不得静默省略」的落点；把面板外通道塞进候选表需要 adapter，属取数任务，不是本次候选面的缺陷。
- **通道与读数方案可任意组合，组合错了只表现为读不出该通道的数（当前机制）**：`kind` 与 `sourceProviderId` 不再断言相等，实例可以「任意通道 × 五套方案」组合；写端点只校验两件事——`kind` 属于五套方案（否则 `400 unknown-kind`）、通道标识非空（空串或非字符串 → `400 invalid-field`），不校验两者同名或同族。
  读数时**计费端点与相对路径由读数方案决定**（五套方案各一条，见「依赖的非公开契约」的端点表）、**凭据由通道决定**；例外是 `open-design`——端点与凭据同取本地 AMR 档案的 `profiles.prod.apiUrl` / `controlKey`。故组合错了只表现为读不出该通道的数：同域三套（`deepseek` / `opencode-go` /
  `openrouter`）指到不实现该接口的通道上会失败（`error` / `unauthorized` 态、无数值）；固定源两家不随通道走，绑到自建中转上要么读到厂商自己那份账、要么该根拒绝这枚中转凭据而失败（见「依赖的非公开契约」的端点表 ②）。两种情况都不会读到别的通道的数；缓存键含通道、方案、端点、窗口四个分量（其中「端点」分量实为通道地址 `binding.baseUrl`，
  不是解析后的计费根；见 `src/host/behaviors/balance-scheduler.ts` 的 `readCacheKeyOf`），互不污染。不修的理由：组合是否真能读数是取数能力问题（端点要调研、要真机验收），不是校验面能判定的；本包不伪造数值，也不替用户猜某通道该配哪套方案。
- **快速添加的匹配表是代码内静态清单，不做运行时探测（据实登记）**：候选资格 = 「在候选表里 ∧ 没有同 `sourceProviderId` 的实例 ∧ 能确定匹配一套读数方案」；官方通道只按官方 id 映射（`src/host/behaviors/quick-add.ts` 的 `OFFICIAL_CHANNEL_KINDS`，不读也不校验通道地址），自定义通道只按该文件的 `OFFICIAL_ENDPOINT_RULES`（五条已登记端点）做「协议 + 主机 + 路径」精确比对。后果：①上游改官方通道 id、或改端点的主机 / 路径 → 该通道**静默不进**快速添加候选（不报错，表现只是弹窗里少一行），用户仍可手动添加；②中转 / 自建网关、空地址、同时命中多套方案的地址、以及用自定义地址指向 Open Design 的通道**永不进候选**——本包不识别中转、也不读取中转侧额度（组合读不到数的表现见上一条）。不修的理由：自动识别中转需要端点探测与协议嗅探，误判会造出读不出数的实例，与「只在确定时命中」的需求边界冲突；扩表只改一处常量。
- **实例读数只进内存、不落盘，重启后首帧是无数据态（v0.8.0 起，据实登记）**：实例读数存在调度器的 `instanceSnapshot` 这个内存 Map 里（`src/host/behaviors/balance-scheduler.ts:381,694,773`），唯一的落盘出口 `commit()` 只在 provider 形态的两处被调用（定义于同文件 `:525`，调用见
  `:540` 的 `execute()` 与 `:553` 的 `refreshOne`），`executeInstances()` 不写盘。后果：重启 / 插件重挂后首帧的 `/state` **不带** `quota` 字段（`src/host/routes/state.ts:91,109` 缺省不下发），client 侧 `stripReadingOf` 对 `undefined`
  返回「无读数」（`src/client/behaviors/instance-quota.ts:176-177`、`instanceReadingOf:207-208`），三面渲染成无数据态（破折号 / 原因句），**不是**加载骨架、更不是 `0`。与「余额面重启首帧即显示上次余额」的既有例外是两种口径。不修的理由：`balance-cache.json` 的键是
  provider（`src/host/behaviors/balance-cache.ts`），实例读数要落盘得另建一套键与失效口径，而写盘正是「首帧显示旧值」的来源；本版按「不落盘 = 不显示陈旧读数」处理，宁可首帧空一次。
- **`providers[].balance` 与 `dataAsOf` 在实例形态下不刷新（v0.8.0 起，据实登记）**：`/state` 的 `providers[].balance`（`src/host/routes/state.ts:241-249`）与顶层 `dataAsOf`（同文件 `:270-273,321`）仍按 provider 口径组装，
  而实例形态的一轮（`executeInstances()`）**不更新** provider 快照——调度器对它的原话是「本形态下它不参与取数、保持原值」（`src/host/behaviors/balance-scheduler.ts:665-666`）。后果：机器上有旧的 `balance-cache.json` 时，这两个字段读到的是上一次 provider
  形态的**陈旧真值**（构造期把缓存载入 `snapshot`，同文件 `:398-410`）；没有缓存文件时读到 `pending-first-refresh` 占位与 `dataAsOf: 0`。**任何消费方都不得把这两个字段当实例读数**——实例读数走 `instances[].quota`；当前 client 侧只有 `api.ts` / `store.ts` 的解析与字段搬运，
  没有任何渲染面读它们。不修的理由：删这两个字段要连 client 侧的解析、store 字段与 `/state` 的 `providers` 组装一起删（端点还靠它下发 provider 行配置与计费档），属另一次改动；本版以本条目锁定「不得当实例读数用」。

## 共存与冲突结论

- 与官方 `StatsPills` 的共存面只剩**样式**：注入的同行样式把 `[data-slot="conversation.composer.dock"]` 槽与其内的官方 stats 行排成一行（本版起本包不再往该槽注册任何节点）。
- `sidebar.footer.action` 与 ui-cordis 的 `cordis-panel`（`order = 0`）错开：本包 `order = 100`。
- 两条路由统一前缀 `/api/dsh-cost-panel`，与同 profile 其他插件无路由争用。
- `session_usage` 与官方工具面无命名冲突（短名唯一）；本包不注册斜杠命令，命令面零占用。
