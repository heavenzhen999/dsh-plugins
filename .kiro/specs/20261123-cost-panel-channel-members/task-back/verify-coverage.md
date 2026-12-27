需求覆盖=22/22  未满足=无

# 特性级校验 · 覆盖矩阵 / 触发器承接 / 设计对齐与边界审计

- 范围：`20261123-cost-panel-channel-members`（提交 `53a59ab3^..d5815b13`，16 个提交，含 6.1–6.3）
- 测试证据：`task-back/impl-6.3.log`（`Test Files 76 passed (76)` / `Tests 1892 passed (1892)`、`TEST_RC=0`、`TYPECHECK_RC=0`、`FMTCHECK_RC=0`），本次未重跑套件
- 判定口径：实现位必须真的做了这件事，且测试位在该事坏掉时会变红（按用例名 + 断言判断，关键处已开 spec 读断言）

## 目录

- §1 证据与取样口径 — L21-L26
- §2 需求覆盖矩阵（22 条） — L27-L55
- §3 Revalidation Triggers 承接（4 条） — L56-L66
- §4 File Structure Plan vs 实际 — L67-L85
- §5 依赖方向 — L86-L94
- §6 边界溢漏与新增依赖 — L95-L108
- §7 跨任务契约一致性 — L109-L121
- §8 阻塞任务与 Implementation Notes 台账 — L122-L143
- §9 本报告判定 — L144-L146

## §1 证据与取样口径

1. 需求条目逐条取自 `requirements.md:20-61`（需求 1 四条、需求 2 六条、需求 3 四条、需求 4 四条、需求 5 四条 = 22）。
2. 实现位一律给「文件 + 函数/分支」，行号为本 worktree 当前 HEAD 的实际行号。
3. 「跑红条件」一列只在用例名不足以自明时补，避免把断言抄成正文。

## §2 需求覆盖矩阵（22 条）

| 需求 | 实现位（文件 · 函数/分支） | 测试位（spec · 用例） | 结论 |
| --- | --- | --- | --- |
| 1.1 | `behaviors/harness-providers.ts` · `collectHarnessRoutes()`（:636）四个探测面 + `toActiveProviders()`（:779）；不再与 `PANEL_PROVIDERS` 求交 | `tests/behaviors/harness-providers.spec.ts` · 「自定义通道与官方直连同列：不与任何预置名单求交」（:384） | 满足 |
| 1.2 | 判据单点 `isAccountChannel()`（:64，`ACCOUNT_CHANNEL_IDS` :45 + `-account` 后缀）；减法在候选处 `routes/state.ts` · `buildCandidates()` 的 `channel.account` 分支（:99-102） | `harness-providers.spec.ts` · 「判据只有一处：命中登记表或以 `-account` 结尾即账号类」（:53）、「deepseek-official 是普通 API key 通道，不被误判为账号类」（:423）；`tests/routes/state-provider-unavailable.spec.ts` · U1「账号登录通道 → account-credential，即使凭据可解析也不进候选」（:201） | 满足 |
| 1.3 | `createHarnessProviderProbe().refreshActive()`（:826）每轮重读 settings 服务/文件；`src/index.ts:438` 与 `:503` 的 `getActive: () => probe.refreshActive()` 把「刷新即重发现」接到调度与 `/state` | `harness-providers.spec.ts` · 「刷新跟随配置：移除或改名后，下一次 refreshActive 的标识随之消失或更名」（:435）、「端点变更后下一次 refreshActive 反映新值」（:750） | 满足 |
| 1.4 | `collectHarnessBaseUrls()`（:688）读 `llm-pi-ai.providers.<id>.baseURL` → `toActiveProviders()` 的 `baseUrl`（:787，缺失 `null` 不回落）；取数侧 `balance/registry.ts` · `fetchBalance()`（:115-123）只用 `binding.baseUrl`，凭据只用 `binding.channelId` | `harness-providers.spec.ts` · 「文件路径：端点读自 `llm-pi-ai.providers.<id>.baseURL`」（:692）、「服务路径：同一路径」（:710）、「每通道用自己的端点：两家的端点互不串用」（:725）、「未配端点 → null（方案表不再提供默认端点）」（:739）；`tests/behaviors/scheduler-instances.spec.ts` · :142 断言 `fake.bindings` 逐字含各自通道与端点；`tests/behaviors/scheduler.spec.ts` · :380「端点取通道的发现结果：面板配置行的 baseUrl 不参与」 | 满足 |
| 2.1 | `routes/state.ts` · `buildCandidates()`（:93-108）：`credentials.get(id).configured === true` 放行；凭据表由 `makeStateRoute()`（:298-311）逐通道解析一次 | `tests/routes/state-provider-candidates.spec.ts` · P1「非预置通道 opencode-go-2 有凭据 → 进候选」（:192）、S1「200 + 候选逐项等于真源口径」（:238） | 满足 |
| 2.2 | 同 `buildCandidates()` 的 `no-credentials` 分支（:103-105）；弹窗逐条渲染 `client/settings/add-provider-dialog.tsx` · `reasonKeyOf()`（:98）→ 不可选行（:185） | `state-provider-unavailable.spec.ts` · U2「凭据不可解析的普通通道 → no-credentials」（:213）；`tests/client/components/settings/add-provider-dialog.spec.tsx` · U1「两条不可选条目：说明行逐条含 label 与各自原因」（:483） | 满足 |
| 2.3 | 同 `buildCandidates()` 的 `account-credential` 分支（:99-101）；文案 `client/i18n/index.ts` · `KEY.instanceUnavailableReasonAccountCredential`（zh :247 / en :368，值「账号登录通道，不是 API key 通道」） | `state-provider-unavailable.spec.ts` · U1（:201）；`add-provider-dialog.spec.tsx` · U4「两档原因各自映射到不同文案，互不串台」（:546）；`tests/client/i18n/readout-status-copy.spec.ts` · S6（:61） | 满足 |
| 2.4 | `buildCandidates()` 里**没有第三条判据**：全函数不读 `kind` / 不读端点形状 / 不查方案表（函数体 :93-108 可逐行核） | `state-provider-candidates.spec.ts` · P1 的反例自证「若实现按『本面板支持该通道读数』过滤，这里就会消失」（:196 `expect(PANEL_PROVIDERS).not.toContain('opencode-go-2')`）；P3 同为单门反例 | 满足 |
| 2.5 | 通道以 `ChannelId` 原值逐条入表（`buildCandidates()` 按发现顺序遍历，无按厂商/方案的去重）；绑定与取数各自独立（`balance-scheduler.ts` · `runInstance()` :649-682） | `state-provider-candidates.spec.ts` · U4「每个发现通道恰好在其中一张表出现一次（并集 = 通道全集）」（:238，任何去重都会红）+ P1；`tests/behaviors/channel-members-e2e.spec.ts` · 「两条同方案通道同时存在：各自读数与阈值判定互不影响」（:390）；`tests/client/channel-label-display.spec.tsx` · 「同一方案的两条通道标题不同」（:105） | 满足 |
| 2.6 | `routes/shared/instance-ops.ts` · `validateCreate()`（:206-214：`sourceProviderId` 与 `kind` 均必填、通道 `isChannelId`、方案 ∈ 五套）；弹窗两级各自独立 state，`ready = providerId !== '' && kind !== ''`（`add-provider-dialog.tsx` :113-126） | `add-provider-dialog.spec.tsx` · C1「三项未齐的每一档：确认钮 disabled 且点击不交回」（:118）、C3「选定 provider 后第二级仍为空、确认仍关态（不预填、不推断）」（:164）、S1/S2（:602/:619） | 满足 |
| 3.1 | `behaviors/balance-scheduler.ts` · `runInstance()` 绑定三要素（:657-661）：`scheme = instance.kind`、`baseUrl = channelBaseUrlOf(active, sourceProviderId)`、`channelId = sourceProviderId`；分派 `balance/registry.ts` · `fetchBalance()`（:130-135 `ADAPTERS[binding.scheme]`） | `scheduler-instances.spec.ts` · :142（通道名 `chan-left` + 方案 `opencode-go` 仍按方案取数，断言 `bindings` 逐字） | 满足 |
| 3.2 | `readCacheKeyOf()`（:286-288）四分量 NUL 拼接 + `lastReadByKey` 以该键存取（:662/691/705）；配置变化检测同键（:665） | `scheduler-instances.spec.ts` · :200「缓存键含端点：改一条通道的端点后只有它换源」、:465「缓存键四分量：通道 / 方案 / 端点 / 维度，缺一都会撞键」 | 满足 |
| 3.3 | `runInstance()` 失败分支（:695-709）：失败但有历史成功值时 `{...previous, status, reason}`，名称/阈值不在读数里故天然保留；视图侧 `registry.ts` · `failureView()` 只换状态位 | `scheduler-instances.spec.ts` · :307「撤掉通道 key → 该实例 no-credentials，且数值与 fetchedAt 保留」、:336「超时 → error，其余实例照常」；`channel-members-e2e.spec.ts` · :449-459 断言损坏实例 `label` / `thresholds` 保留 | 满足 |
| 3.4 | `shared/protocol.ts` · `InstanceQuotaStatus`（:195-202）四态 + `client/behaviors/instance-quota.ts` · `REASON_KEY`（:113-118：三档各自一键，`disabled` 走卡片「已损坏」另编） | `scheduler-instances.spec.ts` · :250「失败归一：四态互不合并」；`tests/client/i18n/readout-status-copy.spec.ts` · S1「三档失败态各自映射」（:28）、S2「四态文案两两不等」（:34）、S3「各自点明本档语义」（:40） | 满足 |
| 4.1 | `ConfigProviderInstance` 形状 `shared/types.ts:397-405`（`sourceProviderId` + `kind` 并列）；schema `behaviors/config.ts` · `instanceSchema`（:163-168，`z.string().min(1)` + 五套 union）；创建校验 `validateCreate()`（:206-226），`panelChannelOf` 等式已删 | `tests/shared/channel-identity.spec.ts` · 「同一通道可建多个实例，各持自己的方案」（:67）；`tests/routes/instances.spec.ts` · 「通道不属预置五家也允许创建」（:336）+ L1「连续创建两张同 provider 实例」（:274）；`tests/routes/instances-integration.spec.ts` · :395；`scheduler-instances.spec.ts` · :179「同通道同方案的两条实例：各发一次请求」 | 满足 |
| 4.2 | 判据 `harness-providers.ts` · `isChannelDiscovered()`（:317）+ `isInstanceDiscovered()`（:335）；零请求落地 `balance-scheduler.ts` · `executeInstances()`（:730-734：`continue` 出队 + `status:'disabled'` + 清退避账） | `tests/routes/state-instance-broken.spec.ts` · B3「通道从发现结果里移除 → 实例转为损坏」（:198）；`channel-members-e2e.spec.ts` · :424（`requests` 逐字只有存活通道的请求、`beta.quota.status === 'disabled'`、`fetchedAt === 0`） | 满足 |
| 4.3 | 无持久化标志位：`executeInstances()` 每轮取 `discovery()`（:727）重算存在性，复现即回到取数队列；`clearInstanceBackpressure()`（:635）在损坏分支清零，恢复后首轮不被退避挡住 | `state-instance-broken.spec.ts` · B5「通道复现 → 下一份快照即解除损坏态并恢复读数」（:254）；`tests/behaviors/scheduler-recovery.spec.ts` · R1「移出→放回：下一轮 tick 自己恢复取数（不调任何手动刷新手势）」（:160） | 满足 |
| 4.4 | 单快照同源：`routes/state.ts` · `makeStateRoute()` 只取一次 `deps.getActive()`（:292），候选/不可选（:316）与 `instances[].broken`（:321-323）都由它派生；client 侧 `client/behaviors/instance-kind.ts` · `isInstanceBroken()`（:46）只读下发布尔 | `state-instance-broken.spec.ts` · B4「同一次发现快照驱动三处」（:220）；`state-provider-candidates.spec.ts` · S4「一次组装只取一次发现结果」（:262）；`tests/client/behaviors/instance-broken.spec.ts` · :41（`broken:false` + `no-credentials` 读数仍不损坏）、:78（禁止 client 侧出现 `isChannelDiscovered`/`isInstanceDiscovered`/`activePanels`） | 满足 |
| 5.1 | `client/behaviors/channel-label.ts` · `channelNameOf()`（:23-25）`CHANNEL_LABELS[id] ?? id`；真源 `shared/types.ts` · `CHANNEL_LABELS`（:89-95）；三面（`config-provider-card.tsx:75`、`instance-strip-card.tsx:37`、`instance-dialog.tsx:64`）统一取 `channelLabel()` | `tests/client/channel-label-display.spec.tsx` · 「已登记通道取通道显示名，未登记回落通道原名」（:74）、「实例卡：缺失显示名时回落通道原名」（:101）；`channel-identity.spec.ts` · 「已知通道取品牌显示名（通道名而非方案名）」（:190） | 满足 |
| 5.2 | `channelLabel()` 撞名后缀（:36-37：`peers` 内另有**不同**通道落到同一显示名才追加 ` · <id>`）；`peers` 由调用面传整份实例列表（`instance-dialog.tsx:272`、`cost-panel-settings-card.tsx:458`） | `channel-label-display.spec.tsx` · 「同一列表内两条通道显示名相同时，冲突项各自追加通道标识后缀」（:86）、「实例卡：两条撞名的通道并列仍可区分」（:115）、Sidebar（:125）、详情弹层（:135） | 满足 |
| 5.3 | `add-provider-dialog.tsx` · `ready`（:121）→ `disabled={!ready}`（:203）；候选为空时渲染缺项说明 `data-add-dialog-missing="providers"`（:150-153） | `add-provider-dialog.spec.tsx` · S4「通道候选为空：说明该级缺项、下拉零项、确认禁用」（:649）、C1「三项未齐的每一档：确认钮 disabled」（:118） | 满足 |
| 5.4 | `channelNameOf()` 只读 `CHANNEL_LABELS`，全文件不引 `PROVIDER_LABELS`（`channel-label.ts:14` 唯一 import）；`PROVIDER_LABELS` 仅剩方案下拉消费（`add-provider-dialog.tsx:87`） | `channel-label-display.spec.tsx` · 「不拿方案品牌名顶替通道名（需求 5.4）」（:79）+「实例卡：同一方案的两条通道标题不同」（:105） | 满足 |

小结：22 条全部满足；无「部分满足」项。

## §3 Revalidation Triggers 承接（4 条）

| # | 触发器（design.md:56-59） | 承接任务 | 落盘 |
| --- | --- | --- | --- |
| T1 | `ConfigProviderInstance` 字段集合或语义变化 → `20261114-cost-panel-quota-router` 复核读取与校验 | 6.3 | `task-back/impl-6.3.md` 变更摘要 1/5/6；提交 `d5815b13`；`routes/route.ts`（`RouteInstanceOption.sourceProviderId` / `balanceViewOf` / `resolveRouteTier` 入参放宽）、`routes/shared/route-face.ts`、`client/behaviors/route-api.ts`、`client/behaviors/api.ts`、`client/behaviors/store.ts`、`client/settings/route-panel.tsx`；用例 `tests/routes/route.spec.ts`、`tests/client/behaviors/route-api.spec.ts` |
| T2 | `InstanceQuotaStatus` 枚举变化 → 显示面（Sidebar / 详情）与 i18n 复核 | 5.1（预防性复核） | `task-back/impl-5.1.md`；`client/behaviors/instance-quota.ts` · `REASON_KEY`（:113-118）；`tests/client/i18n/readout-status-copy.spec.ts`（S1–S5）。**前提未发生**：`git diff 53a59ab3^..HEAD -- src/shared/protocol.ts` 可见 `InstanceQuotaStatus` 的值集一字未改（改动只在 `ProviderUnavailableView.reason` 与注释），故本触发器属「按预案做的复核」而非「被触发的复核」；`unsupported` 残值见 §6-B3 |
| T3 | `ModelCandidate.provider` 类型放宽 → 路由面板候选集变化，quota-router 门禁与工具入参复核 | 6.3 | `src/routes/route.ts` · `attachReasoningEfforts()`（:153-170：改为 `const provider = group.id`，删除 `HARNESS_TO_PANEL` 映射与过滤）；`routes/refresh.ts` · `providerQuery()`（入参放宽）；`impl-6.3.md` 摘要 1/2/5；用例 `route.spec.ts`（非预置通道思考等级、`?provider=opencode-go-2` → 200） |
| T4 | 发现结果字段（`activeChannels`）形状变化 → host 与 client 所有损坏态判据复核 | 4.2（+6.2 归一） | `harness-providers.ts` · `isChannelDiscovered()`（:317，唯一判据）与 `isInstanceDiscovered()`（:335）；`client/behaviors/instance-kind.ts` 判据注释随 host 同步；`shared/config.ts` · `normalizeChannelId()`（:229）/`migrateLegacyProviders()`（:331）接住旧标识；用例 `state-instance-broken.spec.ts`（B1–B5）、`scheduler-recovery.spec.ts`、`client/behaviors/instance-broken.spec.ts` |

承接数 4/4，无「无承接」条目。

## §4 File Structure Plan vs 实际

**清单内（design.md:129-171）17 个路径：全部真被改过，零漏项。**
`shared/types.ts`、`shared/protocol.ts`、`shared/config.ts`、`behaviors/harness-providers.ts`、`behaviors/credentials.ts`、`behaviors/config.ts`、`behaviors/balance/registry.ts`、`behaviors/balance/adapter.ts`、`behaviors/balance-scheduler.ts`、`routes/state.ts`、`routes/shared/instance-ops.ts`、`client/settings/add-provider-dialog.tsx`、`client/settings/config-provider-card.tsx`、`client/panels/instance-strip-card.tsx`、`client/panels/instance-dialog.tsx`、`client/behaviors/instance-kind.ts`、`client/i18n/index.ts`、`src/index.ts`、`tests/**` —— 逐一在 `git diff --name-status 53a59ab3^..HEAD` 中命中。

**清单外 src 文件 16 个（design 清单未回写，但均在 task-back 回执里点名，无「悄悄改」）：**

| 组 | 文件 | 申报位置 | 与 design 的关系 |
| --- | --- | --- | --- |
| 适配器 5 个 | `behaviors/balance/{deepseek,opencode-go,openrouter,command-code,open-design}.ts` | impl-3.1/3.2 回执 | design:163 正文已要求 `failureView`/`okView` 首参放宽并「从 `ctx.channelId` 取标识」，清单未列文件。**只改署名首参，字段解析零改动**（逐文件 diff 已核，符合 Out of Boundary「五套解析本次不动」） |
| 路由 3 个 | `routes/route.ts`、`routes/refresh.ts`、`routes/shared/route-face.ts` | {impl,review}-6.3、tasks.md 注 151 | 6.3 的下游对齐；`route.ts` 已被 tasks.md 注 151 显式点名，`refresh.ts`/`route-face.ts` 只在 6.3 回执中申报（见 §6-B1） |
| client 6 个 | `behaviors/api.ts`、`behaviors/channel-label.ts`（**新增**）、`behaviors/instance-quota.ts`、`behaviors/route-api.ts`、`behaviors/store.ts`、`settings/cost-panel-settings-card.tsx` | impl-4.1/5.1/5.2/5.3/6.3 回执 | 类型放宽的强制点 + 5.2/5.3 的 `peers` 接线；`channel-label.ts` 的文件虽未列入清单，但 design:373 已把 `channelLabel(id, peers)` 作为契约点名 |
| client 1 个 | `settings/route-panel.tsx` | impl-6.3、tasks.md 注 158 | 6.3 把行名回落表从方案域改到 `CHANNEL_LABELS`（原注 158 的待裁决项已由 6.3 落地） |
| host 1 个 | `behaviors/credential-state.ts` | review-2.3:14、impl-4.1 | 凭据投影改为按通道键；形状未变 |

非 src 清单外改动：`design/cost-panel-sidebar/add-instance.html`（设计稿随文案改）、`.kiro/specs/**`（本 spec 过程产物）。

**结论：DRIFT(16)** —— 判定为「design 的 File Structure Plan 已过期（未回写实现实际改动面）」，不是「改了清单外文件且未申报」。tasks.md 注 157 已就其中 `CreateInstancePayload.sourceProviderId` 放宽一事要求补记；本次核对另补：`src/shared/protocol.ts:371-395` 的 `CreateInstancePayload.sourceProviderId` 已实际放宽为 `ChannelId`（design:157 的 Modified Files 未列）。

## §5 依赖方向

- client → host：**无**。`src/client/**` 对 `../behaviors/*` 的 import 全部指向 `src/client/behaviors/*`（自有子目录），非宿主模块；`grep "from '\.\./\.\./behaviors\|from '\.\./\.\./routes" src/client/` 零命中。
- shared → behaviors/routes：**一处，且是特性基线前既有**。`src/shared/config.ts:48` `import { DEFAULT_QUOTA_THRESHOLDS } from '../behaviors/quota.ts'`；`git show 53a59ab3^:packages/dsh-cost-panel/src/shared/config.ts` 同样存在，同处注释已声明「无循环：`behaviors/config.ts → shared/config.ts → behaviors/quota.ts → …`」，本特性未新增此类依赖。
- behaviors/routes/index → client：**无**（`grep` 零命中）。
- 第三方依赖：`packages/dsh-cost-panel/package.json` 在本次范围内零改动（符合 design:52「不得新增第三方依赖」）。

**结论：CLEAN**（唯一例外为基线既有、已注释说明的 `shared → behaviors/quota.ts`，不计入本次违规）。

## §6 边界溢漏与新增依赖

对照 design.md:29-52：

| # | 溢漏点 | 性质 | 影响 |
| --- | --- | --- | --- |
| B1 | `routes/refresh.ts` · `providerQuery()`：入参校验从「必须命中 `PANEL_PROVIDERS`」放宽为「任意非空通道标识」，并删除 `400 bad-provider` 分支 | **边界外契约扩张**：`POST /refresh` 的错误封套变了，design 的 File Structure Plan 与 Boundary Commitments 都没声明这条；6.3 回执已申报 | `?provider=` 写错不再 400，转由刷新链「本轮无变化」返回 200；客户端 `postRefresh` 的入参同时放宽（`client/behaviors/api.ts`），故无「工具认、实例不认」分叉。**无验收标准承接**，建议登记为已核实的管理性变更 |
| B2 | `balance-scheduler.ts` · `runInstance()` 的 `dimension = progressDimensionOf(providerRowOf(config, instance.sourceProviderId))`（:655-656） | **「通道 == 方案」等式的残留**：进度维度仍按**通道名**去查以方案为键的旧行表 | `opencode-go` 通道恰好命中旧行、`opencode-go-2` 恒回落 `rolling`；即同一特性的两个通道拿到不同展示维度，且用户无法为自建通道选维度。不违反任何验收标准（3.x 只约束方案/端点/凭据），但与「通道与方案两域正交」的架构承诺不一致 |
| B3 | `InstanceQuotaStatus` 仍含退役值 `unsupported`（`shared/protocol.ts:199`），并连带 `shared/types.ts:165` 的 `ChannelCode`、`behaviors/balance/adapter.ts:23` 的 `AdapterFailureStatus`、`client/behaviors/api.ts:245` 的白名单 | **已申报的枚举残值**（tasks.md 注 5.1 交 7.1 拍板） | 无生产者（src 全域只有类型与白名单引用），故不产生行为；但「状态闭集」这一契约在实现（7 值）与 design 的 Error Handling 表（4 态，design:423-428）之间不一致。建议：保留（作兜底）并把 design 表补一句「`unsupported` 为不可达兜底档」 |

其余边界均守住，逐一核过：五套方案字段解析零改动（B1 之外的 adapter diff 只有 `ctx.channelId` 署名）；优先级路由判定规则未变（`route.ts` 只有类型放宽与别名表退役）；两档限制模式未动；凭据增删轮换未动；候选处不存在「自动判断通道能不能读」的第三条判据（`buildCandidates()` 函数体可逐行核）。

**未声明的新增依赖：无**（无第三方依赖、无跨包 import、无新增 settings 命名空间读取面）。

## §7 跨任务契约一致性

| # | 契约 | 矛盾点 | 判定 |
| --- | --- | --- | --- |
| C1 | `BalanceScheduler` 接口 | design:359-364 声明 `getInstanceQuotas()` / `refresh(): Promise<void>` / `isInstanceBroken(instance): boolean`；实现 `balance-scheduler.ts:198-220` 是 `refreshNow(): Promise<BalanceView[]>`、`refreshProvider()`、`getInstanceQuotas()`，**没有** `refresh()` 与 `isInstanceBroken()`；损坏判定在 `executeInstances()`（:730）内用 `isInstanceDiscovered()` 就地做 | 设计文档与实现不符（行为已落地，接口名与位置不同）。建议改 design 的契约块，不改实现 |
| C2 | `ChannelBinding.baseUrl` | design:357 类型写 `string`，同一节正文（:366）与实现（`registry.ts:53`）都是 `string | null`；`fetchBalance()`（:120-123）以 `null` 走 `no-endpoint` 零请求 | **design 自相矛盾**，实现随正文。建议 design 类型改 `string | null` |
| C3 | 凭据解析形状 | design:300-305 `ChannelCredentialResolution {configured, source, ref, masked}`；实现 `credentials.ts:136-138` 是判别联合 `{state:'configured', ref, source} | {state:'no-credentials'}`，`masked` 只在 `/state` 投影（`credential-state.ts`）出现 | tasks.md 注 2.3 已申报、交本报告裁决。**裁决：以实现为准**——判别联合比「布尔 + 三个可选键」更难写错，且把掩码挡在解析返回之外（红线更稳）；design 该节应就地改写。功能无影响（候选门读的是 `/state` 投影的 `configured`） |
| C4 | `/state.activeChannels` 元素类型 | design:413 写 `DiscoveredChannel[]`；实现是 `shared/types.ts:31` 的 `ChannelSnapshot[]`（形状对等、shared 层不能引 behaviors，注释已说明） | 命名漂移，无行为影响；`state-provider-candidates.spec.ts` T2（:181）以结构对等钉住。建议 design 改名对齐 |
| C5 | 写端点校验 | `tests/client/components/settings/add-provider-dialog.spec.tsx:145,202` 的注释仍称「真实端点会判 400 `incompatible-kind`」「会被 `isCompatiblePair` 判 400」；而本特性已删除该等式校验（`grep -rn "isCompatiblePair\|incompatible-kind" src/` 零命中） | **测试注释与实现矛盾**（用例本身不经 host、不发请求，故不红）。属陈旧注释，建议就地改写 |
| C6 | 旧原因码/旧判据 | `packages/dsh-cost-panel/README.md:165` 仍列 `unknown-provider` / `incompatible-kind`；`docs/limits/cost-panel.md:60,63` 仍把 `activePanels` / `panelChannelOf` / `isCompatiblePair` 描述为当前机制 | **文档面与实现矛盾**（tasks.md 注 150 明确「文档收口归 5.x / 7.1」，仍未做）。这是 7.1 必须闭的一项 |

内层一致性已逐条核过、无矛盾：`activeChannels`/`DiscoveredChannel` 在实现与注释、用例三处口径一致（T2 + `harness-providers.spec.ts:613` 形状断言）；`ConfigProviderInstance`（`sourceProviderId` + `kind`）在 `types.ts:397-405`、`config.ts:163-168`、`instance-ops.ts:206-226`、`channel-identity.spec.ts` 四处一致；`ProviderUnavailableView.reason` 两档在 `protocol.ts:325`、`api.ts:359`、`i18n` 两键、`state-provider-unavailable.spec.ts` T1（「恰为两档」）一致；缓存键四分量在 `readCacheKeyOf()`、其注释、`scheduler-instances.spec.ts:465` 三处一致。

## §8 阻塞任务与 Implementation Notes 台账

- `tasks.md` 内 `_Blocked:_` 条目：**零**（`grep "_Blocked:_\|Blocked:"` 无命中）。
- 未勾选任务：`7.1` / `7.2` / `7.3`（本报告即 7.1 的产物；7.2 断言与 7.3 证据落盘尚未开工，属计划内）。
- Implementation Notes 台账（14 条）现状：

| 条目 | 内容 | 现状 |
| --- | --- | --- |
| 注 150 | README / docs/limits 旧原因码收口 | **仍待处理**（见 C6） |
| 注 151 | 6.3 文件面须点名 `routes/route.ts` | 已履行（`git diff` 命中该文件） |
| 注 152 | 凭据解析形状交 7.1 裁决 | **本报告裁决**（C3） |
| 注 153 | 旧标识 `deepseek` 归一落点 | 已履行（`normalizeChannelId()` + 6.2 用例） |
| 注 154 | `client/behaviors/instance-kind.ts` 并非「不改」 | 已履行（5.1/5.3 接管，`git diff` 命中） |
| 注 155 | 6.2 一次性接住别名表 + 读入投影 + 集成用例 | 已履行（`channel-identity.spec.ts:141-181`） |
| 注 156 | `unsupported` 是否退役交 7.1 | **本报告给建议但未收口**（B3，保留待拍板） |
| 注 157 | design 清单补记 `CreateInstancePayload` 放宽 | **本报告已补记**（§4 末） |
| 注 158 | `route-panel.tsx` 行名回落口径 | 已由 6.3 落地（`route-panel.tsx:141-146` 改 `CHANNEL_LABELS`） |
| 注 159 | ①无实例老路径 ②`/state.providers[]` 凭据按方案名 | ②已收口（`state.ts:299-302` 用 `normalizeChannelId`）；①见下条 |
| 注 160 | 「无实例形态」残留「通道 == 方案」 | **本报告登记为「已核实、无需求承接」**：出口 `getBalances()` / `providers[].balance` 在 client 无渲染消费方（`providerById` 建表后无读取点，Sidebar 只读 `state.instances`），故不修行为正确；同族残留见 B2 |
| 注 161 | `optionNameOf` 回落表无测试钉住 | **仍待处理**：`grep -rn "optionNameOf" tests/` 零命中 |
| 注 148/149 | —（1.1/1.2 的中间态说明） | 已完成，无残留 |

## §9 本报告判定

22 条验收标准全部有「实现位 + 会红的测试位」两落点，4 条 Revalidation Triggers 均有承接任务与落盘；遗留的 6 处跨文档/注释矛盾与 3 处边界残留都不改变任一验收标准的成立，但需在 7.2 断言前把 C6（README/limits 旧原因码）、注 161（`optionNameOf` 无钉住）收口，否则「文档与实现一致」这一要件不成立。
