---
STATUS: READY_FOR_REVIEW
TASK: 10.4 版本 lockstep 与已知限制登记
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-10.4.log
---

## 变更摘要

- 五处版本 lockstep 同值 0.7.0 → **0.8.0**（minor；依据见下），无第六处点位。
- `docs/limits/cost-panel.md`：抬头抬到 v0.8.0；把「实例增删改会触发插件重挂」按 10.3 的证据**就地拆成两件**（自动重读=已证实 / 重挂载=仍未证实）；新登记 4 条实例化限制；把两条「9.1 落地前恒为无数据」的已闭合限制合并成一条收口条目；实例块补 `## 实例化的已知限制（v0.8.0 收尾）` 小标题，并把误挂在实例块里的「两项键表缺陷」段移回「已知功能缺口」节。
- 包 `README.md`：简介 / 侧栏段 / 设置卡段 / `/host` 端点表 / 配置段全部改为实例口径（含 5 条端点、`configProviders[]` 字段表、旧 `providers` 行只作迁移与凭据发现）。
- 只改版本与文档：`git status --porcelain` 恰 5 个文件，零行为代码改动；未 commit、未动 `tasks.md` 勾选。

## 版本递增幅度与依据

**minor：0.7.0 → 0.8.0。**

1. `docs/limits/cost-panel.md` 里已有 5 条标注「v0.8.0 起」，逐条核对其内容**全部指向本 spec 的任务**（8.2 删旧卡 / 9.1 逐实例取数 / 10.2 损坏态接线 / 8.1「前往设置」落点 / 8.1 焦点管理），无一条属别的 spec：`grep -rn '0\.8\.0' docs/limits/` 的 5 处命中全在 cost-panel 文件内，行 55/58/59/60/61。
2. 本 spec 的规模属破坏性变更：配置单位由 `providers.<id>` 改为 `configProviders[]`（含迁移闸门），新增 5 条 REST 端点与 8 个新组件、删除旧单卡与浮层，故不得走 patch。
3. 同轮核对：文件里其余「v0.7.0 起」标注是开发期戳（本 spec 早期票面留下），按「沿革刻度保留」处置，本票不改（列入待决）。

## 全部 lockstep 点位（文件:行 = 值）

| # | 点位 | 取值 |
|---|---|---|
| 1 | `packages/dsh-cost-panel/package.json:3` | `"version": "0.8.0",` |
| 2 | `packages/dsh-cost-panel/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.8.0')` |
| 3 | `packages/dsh-cost-panel/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.8.0')` |
| 4 | `packages/dsh-cost-panel/README.md:3` | `> 当前版本：**v0.8.0**` |
| 5 | `docs/limits/cost-panel.md:3` | `> 对应当前版本：**v0.8.0**` |

复核命令与补充核查：`grep -rn '0\.7\.0' packages/dsh-cost-panel/{package.json,README.md,src/version.ts,tests/version.spec.ts} docs/limits/cost-panel.md README.md`——改后除 4 处**沿革刻度**（README:63,66,70,87,95,101,107 与 limits 行内「v0.7.0 起/已删」叙述）外无残留；仓根 `README.md` 无本包版本号（仅 `v0.7.2` 作卡头举例、非本包点位），`cordis.patch.yml` 无版本字段，`src/client/components/settings/cost-panel-settings-card.tsx:493` 读 `PLUGIN_VERSION.version` 而非字面量，故无第六处。

## 新增的限制条目（改后原文，4 条）

- **provider 在 DSH 侧消失即判损坏，实例卡保留（v0.8.0 起，据实登记）**：实例关联的 provider 从 DSH 发现结果里消失后，卡**不消失、不静默报错**，转为「已损坏」——禁编辑内容、零额度请求、只留删除一项，并说明可经 DSH 侧把 provider 改好后自动恢复（需求 4.1–4.5）。判据只有一条「在不在发现结果里」：host 侧 `isInstanceDiscovered`（`src/behaviors/harness-providers.ts:238`）与 client 侧 `isInstanceBroken`（`src/client/behaviors/instance-kind.ts:40`）求的是同一份发现快照，不存在「host 判损坏、client 判正常」的分叉；恢复路径由 `tests/client/recovery-three-face.spec.tsx` 的 C1 钉住。不修的理由：实例承载凭据引用与三窗口阈值，静默清理等于丢用户配置；自动修复要跨到宿主写 provider，本包没有那个写面。

- **无归属通道的 provider 加不进实例，面板对它恒无数据（v0.8.0 起，据实登记）**：实例的额度类型 `kind` 必须与关联 provider 成对——`isCompatiblePair` 的判据是 `panelChannelOf(kind) === sourceProviderId`（`src/routes/shared/instance-ops.ts:127-128`），而 `panelChannelOf` 只认面板五家；登记留位的 `opencode`（`CONFIG_PROVIDER_KINDS` 的第六项，`src/shared/types.ts:303`）没有归属通道，一律判 `incompatible-kind`，创建面因此**加不进来**。表现是恒无数据而非取数失败：新增弹窗第一级候选只出 `/state` 的 `providerCandidates`，这类 provider 连候选都不出现；手改 `settings.yaml` 也过不了 schema——`sourceProviderId` 的枚举从 `PANEL_PROVIDERS` 派生（`src/behaviors/config.ts:160`）。若将来 registry 放开通道而 adapter 仍缺席，调度器走 `spec === undefined` 分支写 `status: 'unsupported'`、零请求（`src/behaviors/balance-scheduler.ts:605-609`），三面按「无公开余额接口」渲染。不修的理由：adapter 与 registry 是取数能力，新增一家要端点调研与真机验收，属取数任务；本版只把「加不进来 / 无公开接口」这一结果写清楚，不伪造数值。

- **实例读数只进内存、不落盘，重启后首帧是无数据态（v0.8.0 起，据实登记）**：实例读数存在调度器的 `instanceSnapshot` 这个内存 Map 里（`src/behaviors/balance-scheduler.ts:381,694,773`），唯一的落盘出口 `commit()` 只在 provider 形态的 `execute()` 里被调用（同文件 `:520-528`），`executeInstances()` 不写盘。后果：重启 / 插件重挂后首帧的 `/state` **不带** `quota` 字段（`src/routes/state.ts:91,109` 缺省不下发），client 侧 `stripReadingOf` 对 `undefined` 返回「无读数」（`src/client/behaviors/instance-quota.ts:176-177`、`instanceReadingOf:207-208`），三面渲染成无数据态（破折号 / 原因句），**不是**加载骨架、更不是 `0`。与「余额面重启首帧即显示上次余额」的既有例外是两种口径。不修的理由：`balance-cache.json` 的键是 provider（`src/behaviors/balance-cache.ts`），实例读数要落盘得另建一套键与失效口径，而写盘正是「首帧显示旧值」的来源；本版按「不落盘 = 不显示陈旧读数」处理，宁可首帧空一次。

- **`providers[].balance` 与 `dataAsOf` 在实例形态下不刷新（v0.8.0 起，据实登记）**：`/state` 的 `providers[].balance`（`src/routes/state.ts:241-249`）与顶层 `dataAsOf`（同文件 `:270-273,321`）仍按 provider 口径组装，而实例形态的一轮（`executeInstances()`）**不更新** provider 快照——调度器对它的原话是「本形态下它不参与取数、保持原值」（`src/behaviors/balance-scheduler.ts:665-666`）。后果：机器上有旧的 `balance-cache.json` 时，这两个字段读到的是上一次 provider 形态的**陈旧真值**（构造期把缓存载入 `snapshot`，同文件 `:398-410`）；没有缓存文件时读到 `pending-first-refresh` 占位与 `dataAsOf: 0`。**任何消费方都不得把这两个字段当实例读数**——实例读数走 `instances[].quota`；当前 client 侧只有 `api.ts` / `store.ts` 的解析与字段搬运，没有任何渲染面读它们。不修的理由：删这两个字段要连 client 侧的解析、store 字段与 `/state` 的 `providers` 组装一起删（端点还靠它下发 provider 行配置与计费档），属另一次改动；本版以本条目锁定「不得当实例读数用」。

## 就地改写的条目（改后原文，5 条）

**前置（重挂条目摘掉 ③）**：原「③client 侧 store 是否自动重读**未证实**——重挂可能让面板短暂回到首帧骨架态，也可能因 client bundle 未重载而拿不到新实例列表。」整句删除，原 `**未覆盖**` 段里重复的重挂缺口也收敛为一句「缺口归下一条」。
1. **实例增删改会触发插件重挂（v0.7.0 起，据实登记）**：实例写操作（`POST` / `PATCH` / `DELETE /api/dsh-cost-panel/instances*`）的落盘通路是宿主 `configEditor.edit`（`settings.mutate` 走不通——`configProviders` 不能标 volatile，否则 schema 输出变成 `{ get() }` 引用、`readConfigValues()` 的 `.map()` 直接抛）。`edit` 内部先 `fiber.resolveConfig(next)`、再走 loader 的 reconcile ⇒ **每次写入都会重挂本插件**。影响面：①调度器 `scheduler.stop()` / 再 `start()`，余额快照与连续失败退避计数从头开始（内存态，不落盘）；②四条 REST 路由随之重新注册（旧 disposer 先摘、新路由再挂，注册表短暂出现「摘完未挂」的空档）。**「失败全量回滚」的责任方是宿主**：`configEditor.edit` 在 reconcile 抛错时先 `writeFileAtomic(path, before)` 回写原文件再抛（`packages/boot/config-editor/src/index.ts:143-150`），本包端点与写缝都不持有配置副本、失败路径上不补写。**未覆盖**：本例描述的机制无宿主级测试（缺口归下一条「仍未证实」条目）。不修的理由：本条是宿主写通路的既有形态，本包无法在不自建持久化通路的前提下避开重挂；换通路（`settings.mutate` + 给该键标 volatile）会直接破坏读面（本段首句的 schema 输出判据）。
2. **实例写入是否真的触发插件重挂载 = 仍未证实（v0.8.0 起，据实登记）**：上一条的「每次写入都会重挂本插件」是从宿主 `configEditor.edit` 的实现读出来的（先 `fiber.resolveConfig(next)`、再走 loader 的 reconcile），**真实路径零单测**——`tests/behaviors/apply.spec.ts` 的 stub ctx 无 `configEditor`，3.4 的集成测试只覆盖端点级成功/失败与错误信封、**不含**重挂验证。因此「重挂后面板是否短暂回到首帧骨架态」「client bundle 是否随之重载」两件事仍无人验证，该缺口当前无任务承接。不修的理由：验证它需要能注入真实 `configEditor` 的宿主级测试床，本包测试面没有；本版以「登记为未证实」取代一次无法落地的用例。
3. **client 侧删除后的自动重读 = 已证实（v0.8.0 收口，任务 10.3）**：删除链路是 `api.removeInstance(id)` → `store.dropInstance(id)` → `store.reload()`（`src/client/components/settings/cost-panel-settings-card.tsx:301-321`），三面读同一份 `instances`，摘一处即三面同帧生效；重读**确实发生**由 `tests/client/components/settings/delete-chain.spec.tsx` 的 D1（请求计数钉住重读）与 D2（逐档删到零）钉住，重读失败另有 D4 覆盖。也就是说：写后能否看到新列表**不取决于**插件重挂——client 自己调 `reload()`，故它不属上一条的未知项。
4. **实例读数已接线，原「9.1 落地前恒为无数据」两条限制已闭合（v0.8.0 收口，9.1 + 10.1）**：设置卡「当前值」列与 Sidebar 额度条的逐实例读数都取 `InstanceStateView.quota`（三面共用 `src/client/behaviors/instance-quota.ts` 的窗口 / 金额两条判据），不再有「读数为空是因为没有数据源」这一形态；原先收敛的两个单点仍在——设置卡侧 `src/client/components/settings/config-provider-card.tsx:411` 的 `readoutText(t, instance.quota, readoutColumn)`、额度条侧 `src/client/index.ts:178` 的 `quotaOf`（挂载面经 `src/client/components/panels/register.ts` 的 `SidebarPanelDeps.quotaOf` 传入）。钉值用例已按接线后的口径改写：`tests/client/components/settings/config-provider-card.spec.tsx` 的 C17 / C17b、`tests/client/three-face-consistency.spec.tsx` 的 C1–C6。现存的口径缺口改由本节「实例读数只进内存、不落盘」与「`providers[].balance` 与 `dataAsOf` 不刷新」两条承载。
5. **手动刷新现为全量，单家刷新入口随旧卡删除（v0.8.0 起，据实登记）**：详情弹层脚的「刷新余额」接 `store.refreshNow()`（全量、纯读，由用例 D9 钉住）；旧的逐 provider「刷新」钮随 8.2 删除的 `balance-row` / `hover-group` / `balance-footer-card` 一并移除。口径依据：需求 7.4 只要求「定时 + 手动」两类触发、未点名单家粒度，设计稿 `design/cost-panel-sidebar/detail.html` 脚上只有一枚「刷新余额」，故不视为能力回退。单家刷新能力本身仍在：`src/client/behaviors/store.ts:88,292` 的 `CostPanelStore.refreshProvider` 与 `src/behaviors/balance-scheduler.ts:168,752` 的 `refreshProvider` 都保留，只是当前**没有界面入口**。9.1「定时与手动刷新改为按实例」只把取数改成逐实例（`refreshNow()` 仍是全量触发、逐实例取数），**没有**顺手补单家 / 单实例的刷新入口——下一轮不要以为本版还有单家刷新按钮。

## README 改了什么（`packages/dsh-cost-panel/README.md`）

- **简介**（5–11 行）：由「侧栏轮播五家 Provider 余额卡」改为「配置单位是 **Config Provider 实例**——一个实例 = 关联的 DSH provider + 额度类型 + 一份凭据 + 一组三窗口阈值，同一 provider 可有多个实例」。
- **功能段**：标题 `### 侧边栏余额轮播` → `### 侧边栏实例额度条`；删掉「hover 浮层纵向罗列当前全部可用卡」「侧栏卡悬停描边 / 浮层宽限 / `groupItem` 常驻」等描述（对应组件已在 8.2 删除），补上实例额度条的两行形态与轮播位置、点条开实例详情弹层、读数唯一真源 `/state` 的 `instances[].quota`、三面同结论、损坏实例不进取数队列、折叠态不渲染。
- **设置卡段**：删「Provider 行不折叠 / 五家由间隔线区隔 / 行标题 `Provider - <显示名>` / 卡内项目按 `PROVIDER_KINDS[id] === 'percent'` 决定」这套按 provider 出卡的描述，改为实例列表 + 两级新增弹窗 + 实例卡「当前值 + 阈值」（无数据一律 `—`）+ 只读凭据弹层 + 损坏态 + 删除链路（`removeInstance → dropInstance → reload`）。
- **`/host` 段**：`webServer` 从「注册两条端点」改为「五条（2 读 + 3 写）」；端点表补 `POST /api/dsh-cost-panel/instances`、`PATCH|DELETE /api/dsh-cost-panel/instances/<id>`，并注明前三条 `exact`、后两条 `prefix`；补写端点拒绝码 `bad-request` / `invalid-field` / `unknown-provider` / `unknown-kind` / `incompatible-kind`。
- **配置段**：按「配置单位是实例」重写——`configProviders` 是持久化键（键缺省 = 未迁移闸门，`[]` = 用户已删空），字段表换成 `id` / `label` / `sourceProviderId` / `kind` / `credentialRef` / `thresholds` + `refreshMs`；旧 `providers.<id>.apiKey` / `.baseUrl` 两行保留并标注「旧行键」；顺带修正两处失真要（`src/host/config.ts` → `src/shared/config.ts` + `src/behaviors/config.ts`；`tests/host/config.spec.ts` → `tests/behaviors/config.spec.ts`）。
- **沿革保留**：`v0.7.0` 打头的历史子弹（一律抓取 / 已删开关 / 删 `stale` / 卡面平面化）按「追溯刻度」原样保留。

## 旧口径检索结果

命令与结果（完整输出在 `.log` 的 `== E2 ==` 段）：

```
grep -rn '固定出卡|provider 一张卡|逐家阈值|自动重读未证实|单卡|轮播五家|按 provider 固定' \
  packages/dsh-cost-panel/README.md docs/limits/cost-panel.md
RC_E2=1   # 零命中
```

- `固定出卡` / `provider 一张卡` / `逐家阈值` / `自动重读未证实` / `单卡` / `轮播五家`：两文档**均零命中**。
- `自动重读` 在改前唯一命中的就是「实例增删改会触发插件重挂」的 ③，已按 10.3 拆成两条（已证实 / 仍未证实）。
- 残留的合理沿革（不算旧口径，保留）：`docs/limits` 51 行的「旧「按 provider 单张卡」的展示形态」、`README.md` 的 `v0.7.0 …` 历史子弹。代码注释里的「不再按 provider 枚举出卡」（`cost-panel-settings-card.tsx:379`、`tests/client/components/settings/settings.spec.tsx:4,443,467`）是否定陈述，不在文档面，且本票不改行为代码。

## 引用真实性抽查（5 项，命令 + 输出见 `.log` 的 `== E3 ==` 段）

| # | 文档里的引用 | 核实结果 |
|---|---|---|
| 1 | `src/client/behaviors/instance-kind.ts:40` 的 `isInstanceBroken` | `sed -n '40p'` 输出 `export function isInstanceBroken(`——命中 |
| 2 | `src/behaviors/balance-scheduler.ts:605-609` 的 `spec === undefined` 分支 | 输出注释「该 provider 没有面板取数通道…」+ `return { status: 'unsupported', … }`——命中 |
| 3 | `src/routes/shared/instance-ops.ts:127-128` 的 `isCompatiblePair` | 输出 `return panelChannelOf(kind) === sourceProviderId`——命中 |
| 4 | `src/shared/types.ts:303` 的 `CONFIG_PROVIDER_KINDS` | 输出 `[...PANEL_PROVIDERS, 'opencode']`——命中 |
| 5 | `tests/client/components/settings/delete-chain.spec.tsx` 的 D1 / D2 / D4 | `grep -c "D1 \|D2 \|D4 "` = 5 行命中（D1 / D2 / D3 / D4 标题齐） |

另抽查并命中：`src/client/index.ts:178`（`quotaOf:` 接线）、`src/client/components/settings/config-provider-card.tsx:411`（`readoutText(t, instance.quota, readoutColumn)`）、`tests/client/components/settings/config-provider-card.spec.tsx:487,515`（C17 / C17b）、`tests/client/recovery-three-face.spec.tsx` 的 C1、`src/routes/state.ts:91,109,241-249,270-273,321`、`src/behaviors/balance-scheduler.ts:381,398-410,520-528,665-666,694,773`。**行号错认已就地修正**：原「手动刷新」条引 `store.ts:88,272` / `scheduler.ts:140,491`，实测为 `store.ts:88,292` / `scheduler.ts:168,752`。

## 未做与待决

1. **仓根 `README.md:12`** 的包简介仍是「侧边栏 provider 余额轮播 + 设置页配置卡」——不在本票点名的文件面（版本 lockstep 五处 + docs/limits + 包 README）内，未改；要一并改口径请裁决。
2. **`docs/limits` 的 v0.7.0 戳**：本 spec 早期票面留下的「（v0.7.0 起，据实登记）」仍写 0.7.0，而本轮发布是 0.8.0。按「沿革刻度保留」未改；若要求全文件统一到发布版本，需控制器裁决（改动量：6 条戳）。
3. **「无对应 adapter 的 provider」口径按代码收紧**：票面原话是「加入后恒为无数据」，但实际创建面 `isCompatiblePair` 直接判 `incompatible-kind`、schema 的 `sourceProviderId` 枚举也只含面板五家，故实际表现是**加不进来**（面板对它恒无数据），我把两条路径都写进了条目而不是照抄「加入后恒为无数据」。若要求严格贴票面表述，需回改。
4. **结构小动**：实例块原先挂在「读数索引的内存特征与验证缝（v0.4.0 收尾）」标题下（41 行之后的 43 / 51–65 全是实例条目），已补 `## 实例化的已知限制（v0.8.0 收尾）` 小标题并把误挂其中的「两项键表缺陷（只记事实）」段移回「已知功能缺口」节。如判为越界可撤回这两处。
5. **未 commit**（票面要求）；`.log` 未 `git add`，也未 `git add -f`。`tasks.md` 勾选未动。
6. 合并说明：原「实例卡『当前值』列在 9.1 / 7.1 落地前只显示破折号」与「Sidebar 额度条的读数在 9.1 落地前恒为无数据态」两条，随 9.1 + 10.1 落地已不成立（读数已接 `instances[].quota`），按「同一事实不得新旧并存」合并为一条**收口条目**（原接入点 `readoutText` / `quotaOf` 保留记录），现存口径缺口由本轮新增的「实例读数只进内存」与「`providers[].balance` 与 `dataAsOf` 不刷新」两条承载。
