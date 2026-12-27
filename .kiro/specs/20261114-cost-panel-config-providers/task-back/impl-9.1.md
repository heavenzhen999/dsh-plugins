---
STATUS: READY_FOR_REVIEW
TASK: 9.1 定时与手动刷新改为按实例
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-9.1.log
---

## 变更摘要

两条刷新触发（定时 / 手动）改为**按实例逐个取数**，取数缓存键由 provider 改成实例 id：损坏实例不进取数队列、余额位留空；单实例失败与本轮退避互不牵连；实例读数随 `InstanceStateView.quota` 下发，设置卡「当前值」列、Sidebar 额度条（`quotaOf` 接线）与详情弹层三面读同一份；详情的时间位由头部单处改为**逐段**。六项门禁全绿（`check:standards` 亦为 0）。

门禁实测（`task-back/impl-9.1.log` 首段）：typecheck / test（53 文件、1325 例）/ build / lint / fmt:check / check:repo / check:standards 全 `RC=0`。

目录：`## 改动文件` · `## 六个判断` · `## 投影形状` · `## 测试用例` · `## 变异实验` · `## 设计台缺口` · `## 未做与待决`

## 改动文件

**host**

| 文件 | 改动 |
| --- | --- |
| `src/behaviors/balance-scheduler.ts` | 新增按实例的取数轮（`runInstance` / `executeInstances` / `instanceQuotaOf`）、逐实例账本与两个出口（`getInstanceQuotas` / `getInstanceFailStreak`）；`tick` 按「有无实例」分派；`refreshNow` 同时清两种口径的退避；`refreshProvider` 在实例形态下不发请求 |
| `src/behaviors/harness-providers.ts` | 新增 `isInstanceDiscovered(instance, active)`：host 侧损坏态的唯一判据（与 client `isInstanceBroken` 同一份发现结果） |
| `src/routes/state.ts` | `buildInstanceState` / `buildInstanceViews` / `buildInstanceListResponse` 接 `getInstanceQuota` 缝，实例投影带 `quota` |
| `src/routes/shared/route-face.ts` | 依赖面新增 `getInstanceQuota?` |
| `src/routes/refresh.ts` | 应答带 `instances`（`buildInstanceViews` 同一份组装） |
| `src/shared/protocol.ts` | 新增 `InstanceQuotaStatus` / `InstanceQuotaWindowView` / `InstanceQuotaView`；`InstanceStateView.quota?`；`RefreshResponse.instances?` |
| `src/index.ts` | 注入 `getActive`（发现快照）、`resolveInstanceKey`（宽口径实例凭据链）、`getInstanceQuota`；实例凭据缝收成一个 `instanceSourceDeps()` |

**client**

| 文件 | 改动 |
| --- | --- |
| `src/client/behaviors/instance-quota.ts`（新） | 读数三面共用的渲染投影：`stripReadingOf`（host code → 字典文案 + 金额文本）、`readoutCellText`（设置卡当前值列）、`formatPercent` / `amountTextOf`；`StripQuota*` 类型归口于此 |
| `src/client/behaviors/api.ts` | 逐实例行归一（`normalizeInstanceRows` + `normalizeQuota`，白名单不做类型断言）；`postRefresh` 归一 `instances` |
| `src/client/behaviors/store.ts` | 刷新应答带 `instances` 时一并落 state（不补读 `/state`） |
| `src/client/index.ts` | `quotaOf` 接线（只取该实例自己的 `quota`，语言切换现绑） |
| `src/client/components/panels/instance-strip-card.tsx` | 读数类型改为再导出（形状归口 `behaviors/instance-quota.ts`） |
| `src/client/components/panels/view.ts` | `formatPercent` 改为再导出（与设置卡当前值列同一个格式化点） |
| `src/client/components/panels/instance-dialog.tsx` | 时间位由头部单处改为逐段（`data-dialog-when=<id>` = 该段投影的 `when`）；删除 `latestFetchedAt` |
| `src/client/components/panels/instance-dialog.module.css` | 新增 `.itemWhen`（`.when` 保留为基础样式，字号/色/等宽数字逐值不变） |
| `src/client/components/settings/readout.ts` | `readoutText(t, quota, column)`（9.1 的接入点，仍可 `vi.spyOn`） |
| `src/client/components/settings/config-provider-card.tsx` | 阈值列补 `dimension`，当前值列按列位取读数 |

**测试 / 文档**

| 文件 | 改动 |
| --- | --- |
| `tests/behaviors/scheduler-instances.spec.ts`（新） | 7 例：缓存键=实例 / 损坏不进队列 / 失败隔离与退避 / 手动刷新按实例 / 各自刷新时刻 / 投影纯函数 / 无实例形态不回归 |
| `tests/routes/refresh-instances.spec.ts`（新） | 3 例：应答逐实例读数（同 provider 两张各一条）/ 无读数则键缺席 / `balances` 兼容面仍在 |
| `tests/client/components/settings/readout-instance.spec.ts`（新） | 6 例：逐列取值 / 金额 / 非 ok 逐档写破折号 / 原因 code 翻译 / 窗口透传 / 失败态时刻 |
| `tests/behaviors/apply.spec.ts` | 三个既有真实装配用例锁定「无实例形态」（`configProviders: []`）；新增「实例形态零网络 + 读数 `disabled`」一例 |
| `tests/client/client-inject.spec.ts` | `quotaOf` 由「缺席」改为「已接线」的钉值 + 投影行为 |
| `tests/client/components/panels/instance-dialog.spec.tsx` | 头部最大时刻用例改为逐段时刻用例（三个不同时刻 + 头部无时间位） |
| `tests/client/behaviors/store.spec.ts` | 新增「刷新应答带 `instances` 即落 state，且不读 `/state`」 |
| `tests/client/components/settings/config-provider-card.spec.tsx` | 适配 `readoutText` 新签名 |
| `docs/todo/20261117-cost-panel-detail-per-segment-time.md`（新） | 设计台缺口登记 |

## 六个判断

### 判断 1 · 缓存键与投影形状：读数放进 `InstanceStateView.quota`，不另立读数表

**结论**：新增实例级读数类型 `InstanceQuotaView`，作为 `InstanceStateView.quota?` 随 `/state`、实例写端点与 `/refresh` 一起下发。

理由：

1. **三面一致性靠「同一个对象」而不是「同一个 id」**。设置卡当前值列、额度条 `quotaOf`、详情段三处拿到的就是**同一个** `quota` 引用；另立「实例读数表」会多一次 `id → 读数` 的 join，缺一条就退化成「一处有数、一处破折号」，而这正是需求 7.1 要防的形态。
2. **出口唯一**。三条出口共用 `buildInstanceViews`（`routes/state.ts`）一份组装，读数来源只有 `scheduler.getInstanceQuotas()` 一处。
3. **投影是实例级，不是 provider 级**。`InstanceQuotaView` **没有** `providerId` 字段（`BalanceView` 有，同一 provider 两张实例会拿到同一个键——那正是本票要消灭的口径）；也没有把 `ProviderCardConfig` 这类 host 载荷身份塞进来（那份类型仍只做逐家下发）。
4. **可行性两档**：`undefined` = 本面不下发读数（旧 host / 非读数出口），渲染面按无数据态；`status: 'disabled'` = 本轮**没有发起请求**（损坏实例），既不是失败也不是零额度。

### 判断 2 · 退避与失败隔离：另起一套按实例 id 的账本，公式逐字保留

**结论**：`lastByInstance` / `instanceFailStreak` / `instanceRetryNotBefore` / `instanceSignature` 四个 Map 以实例 id 为键；`FAIL_STREAK_BACKPRESSURE = 3`、`refreshMs × 2^k`、封顶 `MAX_REFRESH_MS`（1 小时）、「到点必再试、不永久跳过」全部原样搬运。

- **为什么不直接改键**：`getFailStreak()` 与既有 638 行 provider 口径用例仍服务「无实例形态」（新装 / 实例删空 = 既有五家固定卡形态，见 `shared/types.ts` 的 `configProviders` 注释）。两套账本对应两种拓扑，不是同一事实的两个来源——数据面由「实例数组是否为空」单点决定（`hasInstances()`）。
- **失败合并语义与 provider 口径同构**：失败但不为空值时保留上次成功的数值与 `fetchedAt`，只换本轮 `status` 与 `reason`（`fetchedAt` 早于本轮即自证「数值是上一次成功的」，不需要额外标志位）。
- **签名不含 provider 级 `apiKey`**：实例取数走实例自己的凭据链，`config.providers[p].apiKey` 参与不到这次请求；折进签名会让「改了别家 key」误清本实例的账。签名取 `sourceProviderId | kind | credentialRef | baseUrl | progressDimension`。

### 判断 3 · 损坏实例：沿用 5.4 的判据，host 侧只补一个求交函数

- host 新增 `isInstanceDiscovered(instance, active)`（`behaviors/harness-providers.ts`），判据 = `sourceProviderId ∈ active.activePanels`，与 client `client/behaviors/instance-kind.ts` 的 `isInstanceBroken`（求交 `/state` 的 `providerCandidates` = 同一份发现结果的形状投影）**同口径、同基集**——没有第二套判据。
- 行为：损坏实例**不进队列**（零请求），读数位 `{ status: 'disabled', fetchedAt: 0 }`（无 `windows` / `remaining` / `currency`，不伪造），并清掉它的退避账，使 provider 恢复后第一轮即可取数（需求 4.5）。

### 判断 4 · 两条触发：都改成按实例；手动取「全量但内部展开成逐实例」

- **定时**：`tick()` 在实例形态下跑 `executeInstances()`（逐实例并发取数）。
- **手动**：`refreshNow()` 同样跑实例轮，并清掉全部实例的**退避到期时间**（不清连败计数，与 provider 口径逐字相同）。
- **为什么不做「按实例刷新」的独立入口**：详情脚只画了一个「刷新余额」钮（`design/cost-panel-sidebar/detail.html:127`），逐段加钮会偏离设计；而「一次点击刷新全部实例」在语义上就是全量。取数本身仍逐实例进行，故「缓存键是实例」「失败隔离」「各自的刷新时刻」三条要求都成立。
- **应答带 `instances`**：`RefreshResponse.instances?` 让手动刷新**一次请求**就把三面读数换新（`store.spec.ts` 既有用例钉着「一次 `postRefresh`、不读 `/state`」，故不补读 `/state`）。
- `POST /refresh?provider=<id>`（`refreshProvider`）在实例形态下**原样返回快照、不发请求**：provider 级快照已不是数据面，刷它只会骗调用方。

### 判断 5 · 逐段刷新时间：已落地，设计台缺口已登记

- 详情每段出一个时间位 `data-dialog-when="<实例 id>"`，值 = 该段读数投影的 `when`（`HH:mm` / 「刷新中」/ `—`），与额度条右上角**同源同口径**；损坏段只出说明、不出时间位（需求 4.1）；头部不再有时间位。
- 做法与仓库规矩一致：实现按 spec（`tasks.md` 9.1 第 4 条），设计台 HTML 未改，缺口登记到 `docs/todo/20261117-cost-panel-detail-per-segment-time.md`（位置 / 标准值 / 现状 / 影响 / 建议五段齐，含「补稿后回填现状并追加结论、不删条目」）。

### 判断 6 · provider 级 `balances` 留着，但实例形态下不再刷新

- **留**：它是 `StateView` 的**必填**兼容面（`types.ts` 注释明写「client 半区以它们为唯一读取面」），`/state` 与 `/refresh` 都带，client store 照常写 `balances`。动它要连带改 `normalizeStateView` 与 20+ 用例，且 10.1/10.4 还要收口，本票不碰。
- **不刷新**：调度器在实例形态下只跑实例轮，provider 快照保持占位（`pending-first-refresh`），`dataAsOf` 恒 0。影响面已核实：7.2/8.2 删旧单卡后，`src/client/**` 里**没有任何**组件读 `providers[].balance` / `balances` / `dataAsOf`（`rg` 复核，仅 store 与注释提及），故不构成可见退化。
- 若将来要真正移除，应连同 `ProviderState.balance` 一起收口，属 10.x 或另立票。

## 投影形状

`InstanceQuotaView`（host 组装，随实例走）：

| 字段 | 含义 | 设置卡当前值列 | 额度条 / 详情 |
| --- | --- | --- | --- |
| `status` | `ok` / `loading` / `no-credentials` / `unsupported` / `disabled` / `unauthorized` / `error` | 非 `ok` 一律 `—` | 决定状态点档位与次行形态（`disabled` → 无数据态） |
| `reason?` | host 降级 code | 不读 | `stripReadingOf` 翻成字典文案（`panelUnsupported` / `panelNoCredentials` / `panelError`） |
| `fetchedAt` | 最近一次**成功**取数时刻 | 不读 | 时间位（`HH:mm` / 破折号）；详情逐段时间就是它 |
| `windows?` | 逐窗口**剩余**百分比（已用→剩余在 host 换算） | 按列位取自己那一个窗口 | 次行「短名 + 值」，着色按实例自己的阈值 |
| `remaining?` / `currency?` | 绝对余额的原始金额与币种（未格式化） | 拼成 `¥82.40` | 同左 |

「已用 → 剩余」的换算放在 host（`instanceQuotaOf` / `windowsOf`），格式化与着色放在 client（`behaviors/instance-quota.ts` + `instance-strip-card.tsx`）：host 没有 i18n、也不该知道实例阈值；client 不做二次换算，避免三面各算一遍。

## 测试用例

| 用例 | 断言什么 | 为什么非恒真 |
| --- | --- | --- |
| `scheduler-instances.spec.ts` › 缓存键是实例 | 两张实例指向同一 `opencode-go`，一轮后该 provider 被调 **2** 次（`toBe(2)`），且两个实例各有自己的读数 | 缓存键若仍是 provider，去重后只剩 1 次——正是「看起来正常」的假绿形态（变异 M1 实测红） |
| › 损坏实例不进队列 | 一损坏 + 两正常：`countOf('command-code') === 0`、`total() === 2`；损坏读数 `status='disabled'` 且 `fetchedAt/windows/remaining/currency` 全缺 | 只要损坏实例进队列，请求计数或读数位立刻翻面（M2 实测红） |
| › 失败隔离与退避按实例 | A 连败三轮 → `streak a=3 / b=0`、A 结论 `unauthorized`、B `ok`；第 4 轮（退避窗口内）只跳过 A（`deepseek` 由 3 → 4） | 退避若不分实例，B 会被一起跳过（M3 实测 `expected 3 to be 4`） |
| › 各自刷新时刻 | 两家返回不同 `fetchedAt`，读数逐值相等且 `not.toBe` 彼此 | host 若把本轮时刻统一成一份，两个值相等（M5 实测红） |
| › 手动刷新按实例展开 | `refreshNow()` 后同 provider 两张实例各发一次（`toBe(2)`），且两条读数是不同对象 | 与「缓存键」同一条防线的第二入口（M1 同一变异即红） |
| `instance-dialog.spec.tsx` › 逐段刷新时间 | 三段 `fetchedAt` 互不相同 → 三段各自显示 `03:05` / `08:30` / `12:41`；头部无时间位；无读数段写 `—` | 取最大值（8.1 同步口径）会让三段全等；退回头部则段内查不到（M4 实测红） |
| `apply.spec.ts` › 实例形态零网络 | 真实 `apply()` + 迁移出的实例 + 空发现：`fetch` 零调用，每条实例 `quota.status === 'disabled'` | 接线漏了 `getActive` 会变成「全部正常取数」，漏了 `getInstanceQuota` 则 `quota` 缺席 |
| `refresh-instances.spec.ts` › 应答逐实例读数 | 同 provider 两张实例拿到**不同** `fetchedAt` / 窗口剩余；`balances` 原样带回 | 按 provider 顶替会让两条读数逐字相同 |
| `readout-instance.spec.ts` › 逐列 / 非 ok 逐档 | 三列取各自窗口（8/57/33）；金额 `¥82.40`；`error/loading/disabled/no-credentials/unsupported` 五档与「读数缺席」一律 `—`（显式排除 `0` / `0%` / 空串） | 写 0 的实现会让 9 条既有断言同时红（M6 实测） |
| `store.spec.ts` › 刷新落实例读数 | 应答带 `instances` 即落 state，且 `getState` 调用数仍为 0 | 「只落 balances」会让额度条等下一次轮询；「补读 /state」会多一次 `getState` |
| `client-inject.spec.ts` › `quotaOf` 接线 | `typeof quotaOf === 'function'`，按 id 只取该实例自己的 `quota`，未知 id / 无读数 → `undefined` | 未接线时恒 `undefined`；按 provider 顶替会让未知 id 也有值 |

## 变异实验

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 失败原因 |
| --- | --- | --- | --- | --- |
| M1（点名项：缓存键） | `behaviors/balance-scheduler.ts:682` | `.filter((i) => quotas.get(i.id) === undefined)` → 追加 `all.findIndex((o) => o.sourceProviderId === i.sourceProviderId) === index` | `scheduler-instances.spec.ts` › 缓存键是实例；› 手动刷新同样按实例展开 | 2 failed / `AssertionError: expected 1 to be 2` |
| M2 | `behaviors/balance-scheduler.ts:675` | `if (isInstanceDiscovered(instance, active)) continue` → 追加 `|| instance.id.length > 0`（损坏分支失效） | `scheduler-instances.spec.ts` › 损坏实例不进队列；`apply.spec.ts` › 实例形态零网络 | 2 failed / `AssertionError: expected 1 to be +0`、`expected 'no-credentials' to be 'disabled'` |
| M3 | `behaviors/balance-scheduler.ts:613` | `if (streak >= FAIL_STREAK_BACKPRESSURE && due !== undefined && now() < due)` → `if ([...instanceRetryNotBefore.values()].some((at) => now() < at))` | `scheduler-instances.spec.ts` › 失败隔离与退避按实例 | 1 failed / `AssertionError: expected 3 to be 4` |
| M4 | `panels/instance-dialog.tsx:212-215 / :267-269 / :59` | 删段内时间位 + 头部加「各实例 `fetchedAt` 最大值」时间位 + 补 `formatClock` 导入（回到 8.1 形态） | `instance-dialog.spec.tsx` › 逐段刷新时间 | 1 failed / `AssertionError: expected undefined to be '03:05'` |
| M5 | `behaviors/balance-scheduler.ts:694-696` | 每条读数 `fetchedAt` 覆盖为 `Math.max(...quotas.fetchedAt)`（本轮时刻统一） | `scheduler-instances.spec.ts` › 各自刷新时刻；› 损坏实例不进队列 | 2 failed / `AssertionError: expected 1700000600000 to be 1700000000000`、`expected 1794894190692 to be +0` |
| M6 | `behaviors/instance-quota.ts:170` | `const dash = t(KEY.panelUnavailable)` → `const dash = '0%'` | `config-provider-card.spec.tsx` C8 / C9 / C10 / C17 / C17b / C21 等 | 9 failed / 全部 `AssertionError`（`expected [ '0%', … ] to deeply equal [ '—', … ]`） |

六条均为**语法有效**改动（不是 PARSE_ERROR），失败原因逐条核对为 `AssertionError`；每条实验后用 `cp` 备份覆盖还原，并以 `cmp` 逐字节验证（日志末尾逐条记录 `RESTORED_OK`）。未使用 `git checkout` / `restore` / `stash` / `reset`。

## 设计台缺口

`docs/todo/20261117-cost-panel-detail-per-segment-time.md`：`detail.html:87-90` 只有头部一处时间，逐段时间位不在设计稿里；实现按 spec 落地，设计台 HTML 与 `app.css` 未改。条目内含位置 / 标准值 / 现状 / 影响 / 建议与「补稿后回填结论、不删条目」的处置。

## 未做与待决

1. **余额缓存仍按 provider 键**（`behaviors/balance-cache.ts` 未动）：实例读数不落盘，重启首帧实例读数为 `loading`。改缓存形状要带版本迁移，且属 10.x 收口面；建议 10.4 在 `docs/limits/cost-panel.md` 登记「实例读数不跨重启保留」。本票未改 `docs/limits/**`（10.4 的票面）。
2. **实例形态下 `providers[].balance` / `dataAsOf` 恒为占位**：无任何 client 消费点（已 `rg` 复核），但仍是 `/state` 的必填字段。彻底移除需连同 `ProviderState.balance` 一起收口，属 10.x 或另立票。
3. **`apply.spec.ts` 三个既有真实装配用例改为「无实例形态」**：它们断言的是 provider 口径产物（真实 fetch / 缓存 seed），而 `makeConfig` 的旧行会经 1.2 迁移生成实例、9.1 起实例形态按实例取数（测试环境无发现 → 全损坏）。故显式灌 `configProviders: []` 保住其原意，并新增一条实例形态用例覆盖新产线；理由写进该文件注释。
4. **`?provider=` 单家刷新在实例形态下不发请求**（原样返回快照）。若将来要「只刷新某一张实例」，需新增 `POST /refresh?instance=<id>`（协议增量 + 详情逐段钮），属设计稿缺形态，届时同样按 §Figma 规则第 8 条登记。
5. 未 commit、未改 `tasks.md` 勾选（按票面要求）。
