---
STATUS: READY_FOR_REVIEW
TASK: 10.2 损坏态自动恢复
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-10.2.log
---

## 变更摘要

- **判定结论**：四条 bullet 里三条已由 5.4 / 9.1 落地（自动解除、零用户操作、零写配置），
  第四条「三处显示面同步脱离损坏态」**不成立**——设置卡从未把 `providerCandidates` 传给
  实例卡，`isInstanceBroken` 恒走「候选面缺席 = 不知道 = 不损坏」的 fail-open 分支，
  真实装配下设置卡**永远进不了损坏态**。本票补齐该接线（一行）。
- 实现改动 1 处：`src/client/components/settings/cost-panel-settings-card.tsx:383`（+ 4 行说明）。
- 新增用例 6 条（host 3 + 三面 3）；既有测试夹具 2 处随之校正（候选表从 `[]` 改为按实例派生）。
- 六项门禁全绿：`TC=0 TEST=0(1340 例) BUILD=0 LINT=0 FMT=0 REPO=0`；5 条变异全红且原因均为
  `AssertionError`，还原后 `cmp` 逐字节一致。

## 四个条款的逐条判定

### ① provider 重新出现在发现结果中 → 自动解除损坏并恢复取数

**已成立**（未改实现）。核对判据：

- 发现结果每轮现读：生产组合根把 `getActive` 接到 `probe.refreshActive()`
  （`src/index.ts:366` 调度器、`src/index.ts:436` `/state`），`refreshActive()` 每次重读
  `settings.yaml`（`src/behaviors/harness-providers.ts:413-423`），不是缓存快照。
- 损坏判据单点：`isInstanceDiscovered`（`harness-providers.ts:238-243`，与 `activePanels`
  求交）；client 半区 `isInstanceBroken`（`client/behaviors/instance-kind.ts:40-46`）。
- 队列纳入：`executeInstances` 只跳过「不在发现结果里」的实例，其余逐实例 `runInstance`
  （`balance-scheduler.ts:668-699`）。

用例 **R1** 钉住：改盘（移出）→ 一轮 tick 零请求 + 读数 `disabled`；再改盘（放回）→ **同一轮**
tick 就重新发起取数且读数回到 `ok`（`fetchedAt` 前进，证明是新取的数不是复活旧值）；
全程未调用 `refreshNow()` / `refreshProvider()`。

### ② 恢复过程不需要用户操作

**已成立**（未改实现）。核对判据：host 侧 `start()` 起 `setInterval(refreshMs)`，每轮
`tick()` 内含一次发现重读（`balance-scheduler.ts:702-721` + `:659-660`）；client 侧 store
以 `refreshMs` 轮询 `GET /state`（`client/behaviors/store.ts:185-230`），`/state` 每请求
现取发现结果（`routes/state.ts:288`）。两条都是常驻定时器，恢复不需要任何点击。

用例 **C1** 钉住：不点任何按钮、不调 `reload()`，只用假定时器推进**一格轮询**
（`advanceTimersByTimeAsync(REFRESH_MS)`），三面同时脱离损坏态；请求日志里**没有**任何
`POST /refresh`（`requests.filter(method !== 'GET') === []`）。

### ③ 恢复不改写实例的凭据与阈值

**已成立**（未改实现）。核对判据：恢复路径上的依赖面只有读缝（`getConfig` / `getActive` /
`fetchBalance` / `resolveInstanceKey`），调度器与 `/state` 都没有写配置的入口；唯一写面是
实例写端点（`POST/PATCH/DELETE /instances`），恢复不经过它。

用例 **R3** 钉住：整段「损坏 → 恢复」后 `JSON.stringify(config)` 逐字不变、`credentialRef` 与
`thresholds` 逐值不变、实例对象**引用**仍是同一个（防「重建一份实例」式改写）。
用例 **C3** 钉住：走真路由 + 真 store 时，恢复全程请求日志零非 GET、零 `/instances` 命中，
落盘实例数组与 seed 逐字相等（`credentialRef` / `thresholds` 都在）。

### ④ 恢复后三处显示面同步脱离损坏态 —— **不成立，本票补齐**

**缺口**：`CostPanelSettingsCard` 渲染 `ConfigProviderCard` 时**没有**传
`providerCandidates`（该 prop 的文档写明它是「损坏态判定的唯一依据」）。于是设置卡这一面
`isInstanceBroken(instance, undefined) === false`，**损坏徽标与锁定永远不出现**；这样的面谈不上
「脱离损坏态」，需求 4.1 在真实装配下也不成立（5.4 的验收只覆盖了卡片组件本身，
`tests/client/components/settings/settings.spec.tsx` 里此前没有任何 broken 断言）。

**补了什么**：`cost-panel-settings-card.tsx:383` 传 `providerCandidates={state.providerCandidates}`
——与新增弹窗第一级列表（同文件 `:416`）、详情弹层（`panels/sidebar-strip-panel.tsx:158`）读
**同一份**发现结果，三面不存在第二个来源。

用例 **C1** 钉住：损坏态下设置卡 `data-broken="true"` + 徽标 + 恢复说明 + 当前值列 `—`，详情段
`data-dialog-broken="true"` + 徽标，额度条无窗口数值、原因位 `—`；恢复后三面同步翻面，且
三面读数**互相相等**（`strip == settings`、`dialog == settings`），另留一条字面锚
`{rolling:'8%', weekly:'57%', monthly:'33%'}` 防「三处同错」。

> 额度条这一面没有「损坏徽标」槽位（设计稿只给设置卡与详情），它的损坏态形态就是无数据
> （`—` + 状态点 `idle`），恢复形态是数值回来——10.2 的「三面同步脱离」在条面按此口径可观察。

## 三个自判点

### 自判点 1 · 退避账清理时机

**结论：实现已在损坏路径清账，恢复后第一轮立即取数，无缺陷。**

- 清账点：`executeInstances` 对每个损坏实例先 `clearInstanceBackpressure(instance.id)`
  （`balance-scheduler.ts:677`，同时把读数置 `disabled`）。
- 因此损坏期间每一轮 tick 都把该实例的连败计数与退避到期时间清掉；provider 回来后那一轮
  `runInstance` 的退避门（`:611-616`，要求 `streak >= 3 且 now < due`）不可能再命中。
- 用例 **R2** 用「连败 9 次 → 退避指数 2^7 撞上限 → 到期 = 1 小时」构造封顶态：窗口内
  （+30 分钟）的 tick 只跳过（计数停在 9、读数 `reason: 'backpressure'`）；移出 → 零请求；
  放回 → **下一轮就发请求**（计数 9 → 10），而此时距封顶那一轮只过了 31 分钟。
- **反向自证（M1）**：删掉 `:677` 这行清账后 R2 立刻红（`expected 9 to be 10`），说明这条
  用例量的正是清账机制本身，不是别的东西。
- **已知边界（不属 4.5，登记待决）**：若「移出」与「放回」都发生在同一个 tick 间隙内、调度器
  从未观察到损坏，则本轮不构成损坏恢复，既有的失败退避照旧生效。要覆盖这种情形得在
  「broken → discovered」过渡上再清一次账；那与「损坏期间清账」重复，按最小实现不做。

### 自判点 2 · 恢复瞬间的读数形态

**结论：三面一律写 `—`（无数据态），不写 `0`、不复活旧值、不给危险色。**

- 恢复瞬间 host 端读数仍是上一轮损坏时留下的 `{ status: 'disabled', fetchedAt: 0 }`（没有
  `windows` / `remaining`）。三面的取值门都在 `client/behaviors/instance-quota.ts`：
  `usableWindowsOf` / `usableAmountTextOf` 都以 `status === 'ok'` 为前置门，非 `ok` 一律不落地
  数值；`disabled` 不在 `REASON_KEY` 里（`:102-107`），故不出原因句、直接落到破折号。
- 具体形态：设置卡三格 `—`（`readoutCellText`）、额度条原因位 `—` + 状态点 `idle`
  （`stripReadoutOf`）、详情段说明 `—`（`data-dialog-note`）。
- 用例 **C2** 钉住：三面都不再是损坏态（徽标缺席），读数面逐个断言 `—`，且
  `settings / strip / dialog` 三个读数面文本都不含数字（证明没写 `0`、也没复活旧值）。
  这条不改动 10.1 的收敛点——三面仍然只在 `instance-quota.ts` 两扇门里判「能不能落地」。

### 自判点 3 · 凭据与阈值不被改写

**结论：恢复路径上没有任何写配置的调用；已用两条互相独立的断言钉住。**

- R3：配置快照逐字不变 + 实例对象引用不变（防「重建实例」）。
- C3：HTTP 日志零非 GET、零 `/instances` 命中（防「用一次 PATCH 把实例修好」这类实现）+
  落盘数组与 seed 逐字相等（`credentialRef` / `thresholds` 逐值）。
- 反向方向：M5 把接线撤掉后 C1 红——证明 C1 量的确实是设置卡对候选表的真实消费。

## 改动文件清单

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx` | `:383` 传 `providerCandidates={state.providerCandidates}`（+4 行说明注释）。**唯一实现改动**。 |
| `packages/dsh-cost-panel/tests/behaviors/scheduler-recovery.spec.ts` | 新增（host 侧 3 例）。 |
| `packages/dsh-cost-panel/tests/client/recovery-three-face.spec.tsx` | 新增（三面 3 例）。 |
| `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` | `mountState` 的候选表缺省改为按实例派生（新增 `candidatesOf`）；D4 显式给 `providerCandidates: []`。 |
| `packages/dsh-cost-panel/tests/client/components/settings/credential-dialog.spec.tsx` | `mountState` 补按实例派生的候选表。 |

> 两处既有夹具的改动原因：接线补齐后「候选表 = `[]`」在语义上等于「DSH 侧一个 provider 都没
> 发现」，那是**损坏态**，而这些用例原本在测改名 / 凭据入口（要求卡面可用）。真实装配里实例
> 存在就意味着该 provider 已配置，故夹具改为按实例派生候选，用例意图与断言一字未改（D4 要测
> 「无候选」，改为显式传空数组）。

## 测试用例清单

| 用例 | 断什么 | 为何非恒真 |
| --- | --- | --- |
| R1 移出→放回 | 发现结果改动后，**下一轮 tick** 自己恢复取数（请求数 1→1→2）+ 读数 1 次 `ok`→`disabled`→`ok`，`fetchedAt` 前进 | 只断言「结果看起来对」会被「损坏期偷偷取数」或「复活旧值」蒙过；这里量请求计数与取数时刻的前进。删清账（M1）/ 让发现恒 true（M2）都让它红。 |
| R2 退避账 | 连败 9 次撞 1 小时封顶后：损坏期零请求，放回后**窗口内**（+31 分钟）立即取数（9→10），且连败从 1 重新起算 | 若不清账，恢复轮会命中退避门、计数停在 9 → 红（M1 实测）。另有一条正向锚：+30 分钟的 tick 必须**不**取数，否则「账压根没封顶」也会让「立即取数」恒真。 |
| R3 零写配置 | 恢复全程 `JSON.stringify(config)` 不变、`credentialRef`/`thresholds` 逐值不变、实例对象引用不变 | 若恢复路径顺手重写实例（例如把空的 `credentialRef` 归一化），快照或引用断言必红；恒真断言（如只比同一个对象）被对象引用这条排除。 |
| C1 三面同步 | 损坏态三面各自出徽标/说明/无数据；恢复后三面同时翻面，且三面读数**互相相等** + 一条字面锚；请求日志零非 GET | 三面互比而不是比字面量，防「三处同错」；零非 GET 防「靠一次手动刷新/一次 PATCH 才恢复」。M3/M4/M5 三条变异分别让它红。 |
| C2 恢复瞬间形态 | 已被发现但尚未取到数时：三面都不是损坏态，读数面一律 `—`，且读数面文本不含任何数字 | 若某面写 `0`、或复活上一次的数值（`lastByInstance` 的旧值），数字断言红。M4 让它红（候选表没更新 → 仍判损坏）。 |
| C3 零写配置（链路面） | 损坏一轮 + 恢复一轮全程只有 `GET /state`；落盘实例数组与 seed 逐字相等 | 这是与 R3 互补的另一面：R3 量内存快照，C3 量 HTTP 面与落盘面，任一处写配置都会红。 |

## 变异实验

全部变异语法有效（只改取值/删一行，无 PARSE_ERROR），红因逐条核对为 `AssertionError`；
还原一律 `cp` 备份覆盖，末尾 `cmp` 逐字节一致（日志里每条的 `CMP_RESTORED_OK`）。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 红因 |
| --- | --- | --- | --- | --- |
| M1 | `src/behaviors/balance-scheduler.ts:677` | `clearInstanceBackpressure(instance.id)` → `void instance.id` | R2 | 1 failed / `AssertionError: expected 9 to be 10` |
| M2 | `src/behaviors/harness-providers.ts:242` | `return active.activePanels.includes(instance.sourceProviderId)` → `void active; void instance; return true` | R1、R2、R3 | 3 failed / `expected 2 to be 1`、`expected 'error' to be 'disabled'`、`expected 3 to be 2` |
| M3 | `src/client/behaviors/instance-kind.ts:45` | `return !candidates.some(...)` → `void candidates; void instance; return false` | C1 | 1 failed / `expected 'false' to be 'true'` |
| M4 | `src/client/behaviors/store.ts:217` | 删 `providerCandidates: view.providerCandidates,` | C1、C2 | 2 failed / 两条 `expected 'true' to be 'false'` |
| M5 | `src/client/components/settings/cost-panel-settings-card.tsx:383` | 删 `providerCandidates={state.providerCandidates}`（撤回本票修复） | C1 | 1 failed / `expected 'false' to be 'true'` |

M1 即票面要求的反向自证（「故意让恢复路径不清退避账必须红」）；M5 是「本票修复前代码真的
不满足条款」的机械证明。

## 未做与待决

**未做**（按票面硬约束）：未 commit、未改 `tasks.md` 勾选、未 `git add` 任何 `.log`；
未新增 `styles/`、未在 `src/client/` 下新建二级目录、未新增根下源文件；未改任何样式与文案
（本次不涉及 i18n，无 `var(--dcp-*)` 与字面色值变动）。

**待决 1 · 接线归属**：`providerCandidates` 的接线缺口出自 5.4 / 5.5 的交付面（5.4 的
_Boundary_ 只写到卡片组件），本票按「恢复后三面同步脱离损坏态」补齐并改了 2 处既有夹具。
若评审认为该接线应回填 5.4 而不是留在 10.2，代码面不需要再动（实现相同），只是回执归属问题。

**待决 2 · 同版本外的旧 host**：`normalizeStateView` 对「响应缺 `providerCandidates` 字段」
回落 `[]`（`client/behaviors/api.ts:379`），按 5.4 的口径「空数组 = 已知的空」→ 实例全判损坏。
本包 host/client 同版本发布，混版才会遇到；若要 fail-open 应改回落 `undefined`，但那会与 5.4
的「`[]` = 已知空」口径正面冲突，故本票不动，登记待决。

**待决 3 · 未观察到的损坏**：见自判点 1 的「已知边界」——若移出与放回都落在同一 tick 间隙内，
不进损坏路径、退避账不清；是否需要在「broken → discovered」过渡上补一次清账，留待评审裁决
（本票按最小实现不做，因为对已观察到的损坏而言它是重复动作）。
