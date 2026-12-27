---
- STATUS: APPROVED
- VERDICT: APPROVED
TASK: 9.1 定时与手动刷新改为按实例
REVIEWER: review-9-1
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-9.1.log
---

# Review — 任务 9.1 定时与手动刷新改为按实例

评审对象：`requirements.md` 4.3 / 6.1 / 7.4、`design.md`（刷新一致性 / 损坏态判定）、`tasks.md:206-214`、
`task-back/impl-9.1.md` + 工作区未提交改动（27 条 = 21 改 + 6 新，含 2 份文档与 4 个源码/测试新文件）。
只读；变异一律 `cp` 备份 / `cp` 还原 / `cmp` 逐字节，全程未用 `checkout / restore / stash / reset`。

## 一、必查清单逐条判定

| # | 条目 | 判定 | 我方实测判据（证据均为本次跑出） |
|---|---|---|---|
| 1 | 缓存键换成实例 | **真改** | `executeInstances` 逐个实例调 `runInstance`，无任何按 `sourceProviderId` 的去重（`balance-scheduler.ts:672-698`）。变异 M1（把 provider 去重塞回队列过滤）→ **2 failed**：`缓存键是实例` 与 `手动刷新同样按实例展开`，均 `AssertionError: expected 1 to be 2`。磁盘缓存仍 provider 键（`cache.load()` 只 seed provider `snapshot`/`lastByProvider`，实例路径既不读也不写）→ 见裁决 ① + 发现 S2 |
| 2 | 退避与失败隔离按实例 | **成立** | 四个账本键均为实例 id（`:376-379`）；`FAIL_STREAK_BACKPRESSURE=3`（`:54`）、`MAX_REFRESH_MS=3_600_000`=1h（`shared/types.ts:350`）、`2 ** (next - FAIL_STREAK_BACKPRESSURE + 1)` 封顶式与 provider 口径逐字同式（实例 `:639-646` vs provider `:496-503`）。A 败 B 成被断言：`失败隔离与退避按实例` 断言 `streaks a=3 / b=0`、第 4 轮 `deepseek` 3→4；变异 M3b → **1 failed `expected 3 to be 4`**。旧 provider 账本残留调用已核：`clearBackpressure(providerId)` 仅 `runProvider` 内 3 处（`:448/466/490`），`failStreak`/`retryNotBefore` 只出现在 provider 路径与 `refreshNow`/`refreshProvider`（`:746-766`），实例形态一律走 instance 账本 |
| 3 | 损坏实例 | **成立，且两份判据同基集** | host 判据 `isInstanceDiscovered` = `active.activePanels.includes(...)`（`harness-providers.ts:236-243`）；client 用的 `/state.providerCandidates` 是 `active.activePanels` 的逐项投影（`routes/state.ts:72-81`），两处同源同基集，供数者都是同一个 `probe.refreshActive()`（`index.ts:366` 注入调度器、`:436` 注入路由）。零请求/零数值：`quota = { status:'disabled', fetchedAt:0 }` 且无 `windows/remaining/currency`；恢复后立即取数靠损坏分支现清退避（`:683-685`）。变异 M2（`isInstanceDiscovered` 恒真）→ **2 failed**：`expected 1 to be +0`、`expected 'no-credentials' to be 'disabled'`（含 `apply.spec` 实例形态零网络） |
| 4 | 两条触发 | **成立**（`?provider=` 见 S3） | 定时：`tick` 按 `hasInstances()` 分派（`:556-560`）；手动：`refreshNow` 清两种口径的退避**到期**（不清连败数，与 provider 口径同义，`:744-750`）。「全量但内部展成逐实例」成立：详情脚只有一颗刷新钮、逐段加钮会偏离设计，而取数本身逐实例——缓存键/隔离/各时刻三条要求都不因此失效。`RefreshResponse.instances?` 让手动刷新一次请求换新三面读数、**不补读 `/state`**（`store.ts:256-262`；`store.spec` 钉 `getState` 调用数 0） |
| 5 | 弹层逐段时间 + 设计台缺口 | **成立** | `data-dialog-when={instance.id}`（`instance-dialog.tsx:213`），值 = 该段 `readout.when`（= 该实例 `fetchedAt`，`instance-strip-card.tsx:234`）；损坏段早返回、无时间位（`:171-187`）。M4（所有段取首段读数）→ **4 failed**（`expected '03:05' to be '08:30'` 等）；M5（host 用本轮时刻顶替各自 `fetchedAt`）→ **2 failed**（`expected 1794894857852 to be 1700000000000`）。`docs/todo/20261117-cost-panel-detail-per-segment-time.md` 五段齐（位置/标准值·现状/影响/建议，38 行）；`design/` 与 `app.css` 零改动（`git status --porcelain design/` 空） |
| 6 | 顶层 `balances` 留着 | **不动可接受**（表述见 S1） | 自行复核 `src/client/**`：`balances` 只出现在 `behaviors/api.ts`（反序列化归一）与 `behaviors/store.ts`（状态簿记）；`provider.balance` 仅 `api.ts:354` 归一、`dataAsOf` 仅 `api.ts:392` + `store.ts:72/115/220` —— **无任何 panel/settings/behaviors 组件读取**，与实现者自述一致 |
| 7 | `apply.spec.ts` 三例锁「无实例形态」 | **边界改动成立，不掩盖真问题**（见下「边界判断」） | 三例断言的是 provider 口径产物（真实 fetch 次数、缓存 seed 首帧），在实例形态下不可达；新增用例覆盖实例形态（零网络 + `disabled`）。产品级「无发现 → 全损坏」不是 9.1 引入 |
| 8 | 三面一致性前瞻 | **前提成立** | 设置卡读 `instance.quota`（`config-provider-card.tsx:411`）；额度条与详情共用一个 `quotaOf`，取值都是 `getState().instances.find(id).quota`（`client/index.ts:176-182`）；传输层只归一一次（`api.ts` `normalizeQuota`）——三面拿的是同一个 `InstanceQuotaView`，无各自解码。遗留口径差见 S5 |

### 边界判断（第 7 条，重点）

**不是「把未配置发现误判成 provider 消失」，不可判 Blocker。** 依据三条：

1. 「损坏」的判据（不在发现交集内）与空发现时的表现（全部损坏）**早于本票**由 5.4 定下，`design.md`「损坏态判定」第 1–2 步即「求交、不在交集内 → broken」；client 从 5.4 起就按同一份 `providerCandidates` 判损坏，本票只是让 host 取数向已存在的徽标口径对齐，**没有新增产品语义**。
2. 三例被改为 `configProviders: []` 后仍在测活代码：无实例形态是「用户删空实例」这一可达拓扑（`configProviders: []` 正是迁移闸门与空态持久化形态，`design.md:154-155`），其 provider 抓取与缓存 seed 路径仍会被执行。它们断言的旧行经 1.2 迁移生成实例、测试环境无发现 → 全损坏，属测试夹具与产线的错配，不是产品缺陷被掩盖。
3. 新用例反向钉住了「实例形态在无发现环境零请求 + `disabled`」，即本票真正的新产线行为有覆盖。

如实录一条**残余风险**（S4）：probe 读不到/读坏 DSH settings 时也返回 `EMPTY_ACTIVE`，「确实没有 provider」与「发现不可用」被压成同一种表现，UI 只有「已损坏」一档、零请求。属设计层缺一档，非本票越界；建议 10.4 登记或让 probe 暴露读取状态。

## 二、四条待裁决项的意见

| # | 事项 | 意见 | 级别 |
|---|---|---|---|
| ① | 余额缓存仍按 provider 键、实例读数不跨重启 | **本票登记即可，不要求改实现**。tasks.md 的「缓存键」指取数去重键，那条已真改（M1 为证）；磁盘缓存是另一件事（重启 seed），改形状要带版本迁移，属 10.x。但**登记时必须改口径**：见 S2（首帧不是 `loading`，是「无读数 → 破折号」）与 S1（`balances` 不是「恒占位」） | Suggestion |
| ② | `providers[].balance` / `dataAsOf` 恒占位、本票不动 | **可接受**。它是 `StateView` 必填兼容面，删要连带 `normalizeStateView` 与 20+ 用例；且占位值是 `status:'pending'` + `dataAsOf:0`，自描述、被误读成「零额度」的风险低。但「恒占位」不成立（有旧缓存文件时是陈旧真值，见 S1），10.x 收口时应一并删而不是留着当占位 | Suggestion |
| ③ | `apply.spec.ts` 三例锁「无实例形态」 | **同意，不要求改成真修**。理由见上「边界判断」；真修需要给测试注入虚构发现结果，反而会把「测试替身决定产品行为」写进夹具 | 同意 |
| ④ | 「只刷新单张实例」需新增 `POST /refresh?instance=<id>` + 逐段钮 | **本票不做可接受**（详情只有一颗刷新钮，逐段钮是设计缺口，属新形态）。但现行 `?provider=` 在实例形态下**静默 200 + 未刷新**（`balance-scheduler.ts:757`）建议改为 400/409 或回执标 `skipped`，别留给将来调用方一个「ok:true 但没刷」的假回执（S3） | Suggestion |

## 三、变异实验（8 条，含点名项；全部语法有效，`AssertionError` 复核）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 失败原因 |
|---|---|---|---|---|
| M1（点名） | `behaviors/balance-scheduler.ts:684` | `.filter((i) => quotas.get(i.id) === undefined)` → 追加 `&& instances.findIndex(o => o.sourceProviderId === i.sourceProviderId) === instances.indexOf(i)`（**缓存键退回 provider**） | `scheduler-instances.spec.ts` › 缓存键是实例；› 手动刷新同样按实例展开 | 2 failed / `AssertionError: expected 1 to be 2`（×2） |
| M2 | `behaviors/harness-providers.ts:242` | `return active.activePanels.includes(instance.sourceProviderId)` → `return true`（损坏分支失效） | `scheduler-instances.spec.ts` › 损坏实例不进队列；`apply.spec.ts` › 9.1 实例形态零网络 | 2 failed / `expected 1 to be +0`、`expected 'no-credentials' to be 'disabled'` |
| M3′（无效靶，如实记录） | `behaviors/balance-scheduler.ts:471` | 退避判定改为「任一实例有到期时间即跳过」——**该片段首现于 `runProvider`（provider 路径）**，实例形态不走它 | 无 | 0 failed（RC=0）——变异落在死路径，不构成判据 |
| M3b（重做，正确靶） | `behaviors/balance-scheduler.ts:610-612` | `const due = instanceRetryNotBefore.get(id)` + `if (streak >= 3 && due !== undefined && now() < due)` → `if ([...instanceRetryNotBefore.values()].some((at) => now() < at))`（退避不分实例） | `scheduler-instances.spec.ts` › 失败隔离与退避按实例 | 1 failed / `AssertionError: expected 3 to be 4`（B 被 A 的退避连坐） |
| M4 | `client/panels/instance-dialog.tsx:278` | `quota={quotaOf?.(instance.id)}` → `quota={quotaOf?.(instances[0]?.id ?? '')}`（全段取同一份读数 = 8.1 的同步口径） | `instance-dialog.spec.tsx` › 9.1 逐段刷新时间；› 两实例各带各的读数；› 3 数值/2 分隔点；› 一段损坏两段正常 | 4 failed / `expected '03:05' to be '08:30'`、`[ '80%','57%','33%' ]` vs `[ '9%',… ]`、`length 1` vs `3` |
| M5 | `behaviors/balance-scheduler.ts:279` | `fetchedAt: view.fetchedAt` → `fetchedAt: Date.now()`（时刻统一到本轮） | `scheduler-instances.spec.ts` › 各实例刷新时间不再同步；› 实例读数投影（纯函数） | 2 failed / `expected 1794894857852 to be 1700000000000`、深比不等 |
| M6 | `client/behaviors/instance-quota.ts:170` | `const dash = t(KEY.panelUnavailable)` → `const dash = '0%'`（无数据写成零额度） | `readout-instance.spec.ts` 3 例 + `config-provider-card.spec.tsx` C8/C9/C10/C17/C17b | 9 failed / `[ '0%','0%','0%' ]` vs `[ '—','—','—' ]`、`'0%'` vs `'—'` |
| M7 | `behaviors/balance-scheduler.ts:257` | `remainingPercent: clampPercentBand(100 - usage.percentUsed)` → 去掉 `100 -`（已用/剩余不换算） | `scheduler-instances.spec.ts` › 缓存键是实例（窗口逐值）；› 实例读数投影 | 2 failed / `expected [ Array(3) ] to deeply equal [ Array(3) ]` |

## 四、还原证明

```
RESTORED_OK packages/dsh-cost-panel/src/behaviors/balance-scheduler.ts
RESTORED_OK packages/dsh-cost-panel/src/behaviors/harness-providers.ts
RESTORED_OK packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx
RESTORED_OK packages/dsh-cost-panel/src/client/behaviors/instance-quota.ts
CMP_OK  balance-scheduler.ts / harness-providers.ts / instance-dialog.tsx / instance-quota.ts
```

备份点 `/tmp/mut-9-1/*.bak`；每条实验后 `cp` 覆盖还原并 `cmp` 逐字节（零差异）。还原后 `git status --porcelain -uall`
仍为 27 条（21 M + 6 `??`），与变异前逐项相同；未新增/删除任何文件。

## 五、门禁 RC

| 轮次 | typecheck | test | build | lint | fmt:check | check:repo | check:standards |
|---|---|---|---|---|---|---|---|
| 变异前 | 0 | 0（53 文件 / **1325** 例） | 0 | 0 | 0 | 0 | 0 |
| 还原后复跑 | 0 | 0（53 文件 / **1325** 例） | 0 | 0 | 0 | 0 | 0 |

## 六、机械检查

- `R-1-CM-TYPE-2`（无 `as never`）：diff 与 4 个新文件零命中；`check:repo` RC=0。
- `R-1-CL-I18N-4`（样式落点/同名同目录/无运行期注入）：新增样式只进 `panels/instance-dialog.module.css`；无 `createElement('style')`。
- `R-2-CM-PKG-3`（client 目录落点）：新文件 `src/client/behaviors/instance-quota.ts` 落 `behaviors/`（落点表内），`src/client/` 根仍只有 `index.ts`；`check:repo` RC=0。
- `R-1-HS-CFG-6`（无明文凭据）：diff 无任何凭据字面量；`reason` 只下发 code，`resolveInstanceKey` 只把值交给 adapter，不落盘不打印。
- 新样式无字面色值：`.itemWhen` 仅 `flex: none` + `margin-left: 2px`。
- 组件零硬编码中文：新投影文案全走 `KEY`（`REASON_KEY` / `panelUnavailable` / `chipCurrency*`），中文只出现在注释。
- 新增 `TBD/TODO/FIXME/HACK/XXX`：diff 与 4 个新文件零命中。
- `tasks.md` 未被改动（不在 `git status` 清单内）。

## 七、发现

**Blocker：无。Important：无。**

1. **S1（Suggestion，回执表述与事实不符）**「`providers[].balance`/`dataAsOf` 恒占位、`dataAsOf` 恒 0」在存在缓存文件时不成立。定位：`balance-scheduler.ts:397-412` 构造期即用 `cache.load()` seed `snapshot`/`lastByProvider`；实例形态 `executeInstances` 从不调 `commit()`，故 `getBalances()` 冻结在 seed 值（有旧缓存文件时是**陈旧真值**、`dataAsOf` 非 0）。修法（仅改述，不改码）：改为「实例形态下 `balances` 不刷新，取模块装载时的 seed 值；无缓存文件时才是 `pending` 占位」，并写明 client 无消费点。**10.4 / docs-limits 不得据此写成「恒占位」**。
2. **S2（Suggestion，同上）** 待决项 ① 的「重启首帧实例读数为 `loading`」与实现不符：`instanceSnapshot` 初值空 Map（`:381`）且实例路径不读盘缓存 → 首帧 `quota` 键**缺席**（`refresh-instances.spec` 第 2 例已钉「实例尚无结论 → 键缺席」），client 落「无数据态 + 时间位破折号」（`instance-strip-card.tsx:231`），不是「刷新中」；host 唯一的 `status:'loading'` 产出点 `:695` 在当前代码下不可达（每个在册实例要么 `disabled` 要么已 settled），故「刷新中」实际只在测试注入读数时出现。影响：首帧用户看到一闪破折号（最长一个 `refreshMs`），不是 loading。修法：10.4 按「首帧无读数（破折号）」登记；若要 loading 观感需在 host 侧给出 `loading` 档（本票不做，属 10.x）。
3. **S3（Suggestion）** 实例形态下 `refreshProvider` 静默返回快照、200 `ok:true` 且**未刷新**（`balance-scheduler.ts:756-757`）。当前无 client 调用点（`cost-panel-settings-card.tsx:176` 只发全量），但语义上是假回执。修法：404/409，或在 `/refresh` 应答里带 `skipped: true`；至少写进 10.4。
4. **S4（Suggestion）** 发现读取失败 fail-closed：`probe.refreshActive()` 读不到/读坏 settings 时返回 `EMPTY_ACTIVE`（`index.ts:366/436`）→ 全部实例「已损坏」、零请求，UI 没有「发现不可用」这一档。「无发现 = 无 provider = 损坏」本身是 5.4 的既定判据（非本票引入），但把两种情形压成一档会让用户在 DSH 配置读不出时只看到「已损坏」。修法：10.4 登记为已知限制，或让 probe 暴露读取状态、损坏态区分「provider 不存在 / 发现不可用」。
5. **S5（FYI，10.1 前瞻）** 设置卡当前值列对非 `ok` 一律写 `—`（`instance-quota.ts:171`），而额度条/详情写**原因文案**（`stripReadingOf`）。10.1 的「失败原因在三个渲染点上逐字相同」在设置卡这一面当前没有落点——10.1 需要决定给阈值行补原因位，还是把该条口径限定为「数值与状态一致」。
6. **S6（FYI）** host 判损坏用 tick 时刻的发现、client 用 `/state` 时刻的候选表（同一个 probe、两次读）。provider 刚消失/刚恢复的边界上，一个 `refreshMs` 内可能出现「徽标已变、读数未变」，但不会伪造数值（`disabled`/无读数都不写数），自愈于下一轮——10.2 的「一轮刷新后徽标消失且读数恢复」正好覆盖这个窗口。

## Review Verdict

- VERDICT: **APPROVED**
- TASK: 9.1
- MECHANICAL_RESULTS: Tests PASS（1325/1325，RC=0）；TBD/TODO grep CLEAN；Secrets grep CLEAN；Static checks PASS（typecheck/lint/fmt/repo/standards 全 0）；Boundary WITHIN（21 改 + 6 新全在 `packages/dsh-cost-panel/**` 与 `docs/todo/**`、`task-back/**`）；Boundary audit CLEAN；RED phase VERIFIED（8 条变异含 M3′ 无效靶的如实记录）
- SUMMARY: 缓存键、退避/隔离、损坏判定三件事都是真改且有判别力，`apply.spec` 三例属合法夹具边界而非掩盖，可放行；四条待裁决全部同意「本票不做」，但 S1/S2 的回执措辞须在 10.4 落文档前更正。
