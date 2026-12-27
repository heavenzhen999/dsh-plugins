---
- STATUS: APPROVED
- VERDICT: APPROVED
TASK: 10.2 损坏态自动恢复
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-10.2.log
---

## 结论摘要

1. **实现面正确且最小**：本票唯一生产改动是 `cost-panel-settings-card.tsx:383` 把
   `state.providerCandidates` 传给实例卡——判据源与新增弹窗（同文件 `:416`）、详情弹层
   （`sidebar-strip-panel.tsx:158`）**同一份** `state`，无第二来源；接线前该 prop 确实没传
   （`git show HEAD:` 实证），`isInstanceBroken` 的 `undefined → false` 确实是 fail-open。
2. **四条 bullets 的判法诚实**：①②③「已成立、未改实现」逐条复核成立（判据见 §1 表），
   ④「不成立、本票补齐」属实且是**实质缺陷**（真实装配下设置卡永远进不了损坏态，需求
   4.1/4.5 在设置卡这一面不成立；`design.md:133` 明写三面读同一份 state）。
3. **测试是真链路测试**：C1/C2/C3 走 `makeRoutes` × `createApiClient` × `createCostPanelStore`
   × `setCostPanelStore`，与生产组合根同形；R1/R2/R3 走真 `createHarnessProviderProbe` +
   可变「磁盘」。6 条变异（含我自加的 M6）全部语法有效、全红、断言失败、`cmp` 逐字节还原。
4. **六项门禁两轮全绿**（变异前 / 还原后）：`TC=0 TEST=0(1340) BUILD=0 LINT=0 FMT=0 REPO=0`。
5. **无实质缺陷 → 放行**。三条待裁决均判「可接受」，附 4 条 Suggestion（登记类）与 4 条 FYI；
   其中一条是**同类空转的残留风险**（组合根 `getActive` 接线无测试钉住），建议随 10.4 处理。

## 目录

| 节 | 行号 |
| --- | --- |
| §1 必查清单逐条判定 | 37-54 |
| §2 接线缺陷核实 (a)(b)(c) + 同类空转排查 | 55-118 |
| §3 三条待裁决意见 | 119-126 |
| §4 变异实验表 | 127-142 |
| §5 还原证明 | 143-150 |
| §6 门禁与机械检查 | 151-165 |
| §7 严重级别发现汇总 | 166-177 |

## §1 必查清单逐条判定

| # | 必查项 | 判定 | 我自己跑出来的判据 |
| --- | --- | --- | --- |
| 1 | 条款① 自动解除（判「成立、未改实现」是否诚实） | **成立** | 生产组合根 `src/index.ts:366`（调度器）与 `:436`（`/state`）均为 `getActive: () => probe.refreshActive()`；`refreshActive()` 每次 `readFile(settingsPath)` 再 `parseHarnessSettings`，无缓存快照（`harness-providers.ts:411-423`）；`balance-scheduler.ts:675` `if (isInstanceDiscovered(instance, active)) continue` → 损坏实例不进队列。用例 R1 实测：`fetchBalance` 计数 `1 → 1 → 2`、`fetchedAt` 严格前进、`disk.reads() >= 3`（证明每轮真读盘）。全操作用例只 `scheduler.start()` + 推假定时器，未调 `refreshNow()` / `refreshProvider()`（调度器 deps 里根本没注入这两项）。 |
| 2 | 条款② 零用户操作 | **成立** | 两条常驻定时器：host `balance-scheduler.ts:712-721` `setInterval(clampRefreshMs(refreshMs))`；client `store.ts:185-192` `setInterval(pollBalances)` → `GET /state`。C1 零点击、零 `reload()`，只 `advanceTimersByTimeAsync(REFRESH_MS)` 推进**一格**轮询三面即翻面；全程请求日志 `method !== 'GET'` 为空。 |
| 3 | 条款③ 不改凭据与阈值 | **成立** | 恢复路径只有读缝（`getConfig` / `getActive` / `fetchBalance` / `resolveInstanceKey`），`routes/state.ts` 组装点无写入口。R3：`JSON.stringify(config)` 逐字不变、`thresholds` `toEqual` 原值、实例对象 `toBe(instance)`（引用不变，防重建）。C3：全程请求零非 GET、零 `/instances` 命中，`chain.persisted()` 与 seed 逐字相等。两面互不覆盖（内存面 vs HTTP/落盘面）。 |
| 4 | 条款④ 三面同步脱离损坏态 | **属实缺口 + 修法正确** | 见 §2。 |
| 5 | 退避账清账 | **成立，M1 复现** | 清账点 `balance-scheduler.ts:677` → `clearInstanceBackpressure`（`:557-560` 置 `streak=0` + 删 `retryNotBefore`）。删该行（M1）后全包 `1 failed / 1339 passed`，红因 `AssertionError: expected 9 to be 10`，红掉的正是 R2——与实现者结论逐字一致。R2 的正向锚也成立：破碎前 `+30min` 那一轮 `count` 停在 9 且 `reason === 'backpressure'`（证明退避确实封顶 1h），恢复后 `streak === 1`（新的一笔账）。 |
| 6 | 恢复瞬间形态 | **成立** | 单点门未动（`instance-quota.ts` 本票零改动，`git status` 无该文件）：`usableAmountTextOf` `:161-163`、`usableWindowsOf` `:244-245` 均 `quota.status !== 'ok' → 空`；`REASON_KEY` 无 `disabled` 档 → 直接落破折号。C2 三面读数逐个 `toBe(DASH)`，且三个读数面文本 `expect(text).not.toMatch(/\d/)` 全不命中（不写 `0`、不复活旧值）。**10.1 收敛点未被破坏**：两扇门仍是同一处，本票没有在渲染面新增任何「能不能落地」的判据。 |
| 7 | 夹具校正是否只改夹具 | **是（夹具校正）** | `git diff -U0 -- tests/client/components/settings/` 里含 `expect(` 的变更行 **0 条**、含 `it(` 的变更行 **0 条**；只改 `mountState` 的候选表缺省（`?? []` → `?? candidatesOf(instances)`）与 D4 显式传 `[]`（原语义「无候选」保留）。这是**必然校正**：接线补齐后 `[]` 语义是「一个 provider 都没发现」= 损坏，而这些用例测的是改名/凭据入口（要求卡可用）。 |
| 8 | 规范 `R-1-CM-TYPE-2` | **通过** | `pnpm lint` RC=0（oxlint `dsh/no-as-never` 在其中）；`grep -rn 'as never' src/ tests/` 仅 1 条命中且是 `src/client/index.ts:110` 的**解释性注释**（本票未改该文件）。 |
| 9 | 规范 `R-1-CL-I18N-4` + 无字面色值 | **通过（本票零样式改动）** | `git status --porcelain -uall` 无 `.css`、无 `styles/`；`grep -cE '\.css|styles/'` = 0。新增文案只在测试里，且全部取字典（`zh[KEY.panelUnavailable]` / `zh[KEY.instanceBroken]` / `zh[KEY.instanceBrokenNote]`），零硬编码中文。 |
| 10 | 规范 `R-2-CM-PKG-3` | **通过** | `pnpm check:repo` RC=0（`halves` 段的二级目录 / 根文件白名单零命中）；本票未新建 `src/client/` 下目录或根文件。 |
| 11 | 残留占位标记 / 密钥 | **干净** | 5 个改动文件 `grep -nE 'TBD|TODO|FIXME|HACK|XXX'` 零命中；无任何凭据模式（改动面只有 props 接线 + 测试）。 |
| 12 | `tasks.md` 勾选未被改 | **未被改** | `git status` 不含 `tasks.md`；`:224` 仍是 `- [ ] 10.2 损坏态自动恢复`。 |
| 13 | 回执诚实性 | **属实（附一处口径修正）** | 复现 M1/M2/M3/M4/M5 全部命中，断言文案逐字相同。差异只在失败**计数**：实现者按「受影响的最小 spec」跑（`impl-10.2.log:44` 自述「跑受影响的最小 spec」），我按全包跑 → M2 `3 → 5`、M3 `1 → 13`、M4 `2 → 15`（多出来的都落在 5.4/5.6/9.1 的既有组件级用例上）。这是**运行范围**差异，不是虚报：其红掉的用例集合是我的子集。 |

## §2 接线缺陷核实

### (a) 缺陷描述是否属实 —— 属实

- `git show HEAD:…/cost-panel-settings-card.tsx` 的 `ConfigProviderCard` 渲染块（原 `:355-376`）
  只传 `key / instance / thresholds / t / disabled / statusOf / onThreshold / onRename /
  onDelete / onCredential` —— **没有** `providerCandidates`。
- `config-provider-card.tsx:219` 该 prop 是**可选**（`providerCandidates?: readonly ProviderCandidate[] | undefined`），
  故 typecheck 抓不到；其文档 `:214-218` 自述「损坏态判定的唯一依据」「缺席 = 候选面尚未接线（不判损坏）」。
- `instance-kind.ts:40-46` 实测：`if (candidates === undefined) return false` —— 缺席 → **不损坏**（fail-open）。
  于是接线前设置卡这一面恒 `broken === false`，损坏徽标与锁定永不出现。
- 交叉印证：`git show HEAD:tests/client/components/settings/settings.spec.tsx | grep -c '损坏|broken'` = **0**，
  即 5.4→10.2 之间设置卡这一面从未有过损坏态断言；M5（撤回本票那一行）让 C1 全包 `1 failed`、
  `AssertionError: expected 'false' to be 'true'` → 该行是**承重**的。

### (b) 修法是否最小且正确 —— 最小且正确

- 传的是 `state.providerCandidates`，`state` 来自卡组件内的 `useCostPanelState()`（`:122`，订阅
  store 单例），生产里 store 由 `client/index.ts:154-162` 装配；与 `:416`（AddProviderDialog
  `providers`）、`sidebar-strip-panel.tsx:158`（InstanceDialog）读同一份，**无第二个来源**
  （`grep -rn providerCandidates src/` 全量核对）。
- 没有把缺失语义搞混：`store.ts` 的 `providerCandidates` 是非可选 `readonly ProviderCandidate[]`，
  故经此路径 `undefined` 分支**不会被走到**——「缺席 = 不知道」保留给组件级测试与旧 host 归一，
  生产语义恒为「有值（`[]` = 已知的空）」。
- 改动为 +5 行（1 行 props + 4 行注释），无其它生产改动（`git diff --stat` 仅 1 个 src 文件）。

### (c) 5.4 为何没发现 + 同类空转排查

5.4 没发现是**结构性**的，不是单纯疏忽：

| 环节 | 当时的实际状态 |
| --- | --- |
| 5.4 的 `_Boundary` | `client/settings/config-provider-card_` —— 只到卡片组件 |
| 5.4 的「可观察完成」 | 「**构造一个损坏实例**，渲染出徽标与恰好一个可用操作」—— 组件级构造即可满足 |
| `design.md:142` 追溯行 | `4.1–4.5 损坏态 → harness-providers.ts 交集、config-provider-card.tsx、scheduler 跳过` —— **没写设置卡的渲染点** |
| `review-5.4.md` 的核查面 | §1 量的是「判定唯一依据…**无第二来源**」（卡内），§8 量边界正好落在卡片；FYI-1 已摸到相邻的 `normalizeStateView` 兼容性问题，但没有反问「这个 prop 在生产里谁传」 |

即缺口源头是 **spec 追溯表漏写一个渲染点**，5.4 的验收口径与边界都允许多数「假 props」通过。
精确表述应当是「**5.4 / 5.6 的损坏态验收是组件级空转**」，而不是「5.4 到 10.2 之间所有」：
`impl-10.1.md`/`review-10.1.md` 的 `损坏` 计数为 0（10.1 只量读数一致性），`impl-9.1.md` 虽提到
设置卡但只针对「当前值列」读数，未声称损坏态。

**同类空转排查（我做的）**：① 枚举 `src/client/**/*.tsx` 全部可选非回调 props（9 项）；
② 逐个反查真实渲染点；③「孤儿组件」扫描（每个 `.tsx` 是否被 `src` 内其它文件 import）。

| 可选 prop（判定输入类） | 真实装配点 | 结论 |
| --- | --- | --- |
| `ConfigProviderCard.providerCandidates` | 仅 `cost-panel-settings-card.tsx:383` | **本票修的就是这一处**；M5 证明承重 |
| `InstanceDialog.providerCandidates` | `sidebar-strip-panel.tsx:158` | 已接线；我自加 M6（删该行）→ C1 红，说明这条接线**有用例钉住**，不是第二处空转 |
| `AddProviderDialog.providers / kinds` | `cost-panel-settings-card.tsx:416-417` | 已接线（`kinds` 传的是真源 `CONFIG_PROVIDER_KINDS`，非占位） |
| `InstanceStripCard.quotaOf / carouselMs` | 由 `sidebar-strip-panel` 内部传（`CAROUSEL_MS`） | 已接线 |
| `SidebarStripPanel.quotaOf / openSettings` | `client/index.ts:178` / `:180` | 已接线（`quotaOf` 按实例 id 取，非按 provider 猜映射） |
| 设置卡座位适配（shared `{scope}` → 卡 `{scope, api, t}`） | `settings/register.ts:117` | 已接线，且 `settings.spec.tsx:1049-1079` G2 **直接调用 seat** 断言 `scope/api/t` 三个 props 对齐 |
| 孤儿组件 | — | **0**：全部 `src/client/**/*.tsx` 都被 `src` 内文件 import |

**结论**：除本票修的那一处，**没有第二处「靠假 props 过、真实装配未接线」**。但存在一条**同族
残留风险**（不是本票缺陷，也不影响本票验收）：host 侧发现结果的两处组合根接线
（`index.ts:366` / `:436` 的 `getActive: () => probe.refreshActive()`）**无任何用例钉住**——全包
测试（`scheduler-recovery.spec.ts`、`scheduler-instances.spec.ts`、`harness-providers.spec.ts`、
`client-inject.spec.ts`）都自己注入 `getActive` 或只断言 `inject`/槽名，`client-inject.spec.ts:276`
只核对 `slots.injectCalls` 顺序。若将来有人把 `getActive` 去掉，host 用例不会红，而同一次改动
会让条款①在真实装配下失效。级别 FYI，建议随 10.4 或后续票补一条「组合根 deps 有 `getActive`
且等于 `probe.refreshActive`」的断言。

## §3 三条待裁决意见

| # | 待裁决 | 我的意见 | 级别 / 动作建议 |
| --- | --- | --- | --- |
| ① | 接线缺口的归属 | **10.2 补漏成立**（代码面相同、回执归属）。判据：需求 4.1/4.5 的成立面是「**三处显示面**」，10.2 是首个以三面整体为验收单元的票；而 5.4 的 `_Boundary` 与 `design.md:142` 追溯行都只到 `config-provider-card.tsx`，其「可观察完成」也是组件级构造。故这不是 5.4 实现者越界，也不是其评审偷懒，而是 **spec 追溯表少写一个渲染点** 的欠账，由第一个把三面当整体的票补齐最自然。 | **Suggestion**：留痕即可。建议由 **10.4（版本 lockstep 与已知限制登记）** 在 `docs/limits/cost-panel.md` 记一行「设置卡渲染点曾漏接 `providerCandidates`，10.2 补齐；5.4 验收为组件级」；不必新开文件、不必改 5.4 正文（若要追溯，只在其回执末尾加一句括注，不与原结论并存两套事实）。 |
| ② | `normalizeStateView` 缺字段回落 `[]` | **可接受，且混版基本不是现实场景**。判据：本包一个 npm 包同时导出两半——`package.json` 的 `exports['.']`（host）与 `exports['./client']`（client）取自同一次构建，`dsh.client` 声明也在同一份 package.json，版本 `0.7.0` 唯一。危险的组合是「新 client + 旧 host」（缺字段 → `[]` → 全实例判损坏），而这要求新前端包由旧 host 进程发出，在同一包/同一进程下不成立；现实里只会出现「旧 client + 新 host」，该方向安全（新 host 发真值，旧 client 照常读）。 | **Suggestion**：在 `api.ts:379` 落一句注释说明「同包发版、混版不可达，故按 5.4 口径折 `[]`（已知的空）」，把这条推理从回执搬进代码；**不要改行为**（改 `undefined` 会与 5.4「`[]` = 已知空」正面冲突，且无现实收益）。若要登记，并入 10.4 的 limits 一行，不新增 docs 条目。 |
| ③ | 同 tick 内移出→放回是否补清账 | **不必补，可接受**。判据：调度器每轮只看**当轮**快照（`balance-scheduler.ts:671-672`），若移出与放回都落在同一 tick 间隙，该实例**从未进入损坏态**，也就无「损坏态自动解除」可言（条款①量的是从损坏到恢复）；此时它走的仍是 9.1 的既有失败退避（`2^k × refreshMs`，封顶 `MAX_REFRESH_MS`，到点必再试），与 4.3/4.5 不冲突。补一次 broken→discovered 过渡清账需要维护「上一轮发现集合」这个新状态面，属**超出最小实现**的机制，且对已观察到的损坏是重复动作。 | **Suggestion**：把该边界写入 10.4 的 limits 一行（现状 + 影响面：仅在「同 tick 内移出又放回且已连败 ≥3」时恢复被既有退避延迟，上限 1h）。若控制器要求覆盖，另开小票实现「过渡清账」，不要把机制塞进本票。 |

## §4 变异实验（我用全包 `pnpm -C packages/dsh-cost-panel test` 跑，每条后 `cp` 还原）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 实测失败数 / 红因 | 语法 |
| --- | --- | --- | --- | --- | --- |
| M1 | `src/behaviors/balance-scheduler.ts:677` | `clearInstanceBackpressure(instance.id)` → `void instance.id` | R2 | `1 failed / 1339 passed`｜`AssertionError: expected 9 to be 10` | PARSE_HITS=0 |
| M2 | `src/behaviors/harness-providers.ts:242` | `return active.activePanels.includes(...)` → `return active.activePanels.length >= 0` | R1、R2、R3、9.1 两条 | `5 failed / 1335`｜`expected 'no-credentials' to be 'disabled'`、`expected 1 to be +0` | PARSE_HITS=0 |
| M3 | `src/client/behaviors/instance-kind.ts:45` | `return !candidates.some(...)` → `return candidates.length < 0`（恒不坏） | C1、C18、C18b、C19、C19b… | `13 failed / 1327`｜`expected 'false' to be 'true'` | PARSE_HITS=0 |
| M4 | `src/client/behaviors/store.ts:217` | 删 `providerCandidates: view.providerCandidates,` | C1、C2、N1、N2… | `15 failed / 1325`｜`expected 'true' to be 'false'` | PARSE_HITS=0 |
| M5 | `src/client/components/settings/cost-panel-settings-card.tsx:383` | 删 `providerCandidates={state.providerCandidates}`（撤回本票修复） | C1 | `1 failed / 1339`｜`AssertionError: expected 'false' to be 'true'` | PARSE_HITS=0 |
| M6（我自加） | `src/client/components/panels/sidebar-strip-panel.tsx:158` | 删 `providerCandidates={state.providerCandidates}`（拆详情面接线） | C1 | `1 failed / 1339`｜`AssertionError: expected 'false' to be 'true'` | PARSE_HITS=0 |

- 6 条全部 RC=1、红因全为 `AssertionError`；`grep -cE 'PARSE|SyntaxError|Transform failed|Failed to parse'`
  六份日志**均为 0**（无 PARSE_ERROR 冒充红）。
- M1 即票面要求的反向自证，结论与实现者逐字一致；M5 是「本票修复前代码不满足条款④」的机械证明；
  M6 是我为「同类空转排查」加的——证明详情面接线**已被用例覆盖**，不是第二处空转。

## §5 还原证明

- 每条变异前 `cp <file> /tmp/mut-10-2/<Mn>.bak`，跑完 `cp` 覆盖回写，再 `cmp -s <bak> <file>`：
  **M1–M6 全部 `CMP=OK`**（六次 `cmp` 退出码均为 0）。
- 还原后 `git status --porcelain -uall` 与基线**逐行相同**（5 条 M + 2 条新文件 + 回执 md），
  无探针/临时 spec 残留；未使用 `git checkout --` / `git restore` / `git stash` / `git reset`。
- 变异明细日志：`/tmp/mut-10-2/M*.log`（本次评审的 `review-10.2.log` 收录了每条的红因摘要）。

## §6 门禁与机械检查

| 门禁 | 变异前 RC | 还原后 RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel test`（全包 1340 例） | 0（1340 passed） | 0（1340 passed） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 0 |
| `pnpm lint` | 0 | 0 |
| `pnpm fmt:check` | 0 | 0 |
| `pnpm check:repo` | 0 | 0 |

机械检查：占位标记 0（5 个改动文件）｜密钥 0｜`as never` 0（仅 `client/index.ts:110` 注释提及，
本票未改该文件）｜新增目录/根文件 0（`check:repo` halves 段零命中）｜样式与字面色值改动 0｜
`tasks.md` 未改｜`.log` 未 `git add`。

## §7 严重级别发现汇总

| 级别 | 数量 | 内容 |
| --- | --- | --- |
| Critical | 0 | — |
| Important | 0 | — |
| Suggestion | 4 | S1 接线归属留痕（→10.4 / `docs/limits/cost-panel.md`）｜S2 `api.ts:379` 补一句「同包发版、混版不可达」的理由注释（不改行为）｜S3 同 tick 内移出→放回的边界登记（现状 + 上限 1h 影响）｜S4 变异表建议标注「按受影响最小 spec 运行」（实现者回执的失败计数是全包子集，易被误读为虚报） |
| FYI | 4 | F1 `isInstanceBroken` 的 `undefined → false` 分支在真实管道**不可达**（store 恒给数组、`normalizeStateView` 折 `[]`），且仍无用例覆盖该分支（沿用 5.4 FYI-2）｜F2 组合根 `index.ts:366/436` 的 `getActive` 接线**无测试钉住**（同类空转的上一级残留风险）｜F3 损坏路径不清 `lastByInstance`（`:376/614/649`），但 `status !== 'ok'` 的两扇前置门让「恢复后取数失败复活旧值」在显示面**不可见**，结构上安全，不必改｜F4 实现者「5.4 到 10.2 之间所有损坏态验收都空转」宜收窄为「5.4 / 5.6 的组件级验收空转」（10.1 未声称损坏态） |

**一句话总结**：接线缺口属实且是本票最有价值的发现，修法最小正确；新增用例是真链路、判别力经
6 条变异（全红、全 `AssertionError`、全 `cmp` 还原）验证；六项门禁两轮全绿——**APPROVED**，
四条 Suggestion 全部是登记/留痕类，不阻断进入 10.3。
