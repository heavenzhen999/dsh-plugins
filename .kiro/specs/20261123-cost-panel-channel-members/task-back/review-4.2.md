---
VERDICT: APPROVED
TASK: 4.2
---

## 核查摘要

- 改动面：7 个文件（`src/behaviors/harness-providers.ts`、`src/index.ts` 仅注释、`src/client/behaviors/instance-kind.ts`，外加 4 个 spec），全部落在 `_Boundary: ChannelDiscovery, InstanceCard_`；未碰 client 文案/展示、`routes/route.ts`、候选判据（`routes/state.ts` 未改）。
- 判据唯一：新增 `isChannelDiscovered(channelId, active)` 只读 `activeChannels` 成员关系；`isInstanceDiscovered` 委托它，不再自带第二份求交。凭据、端点、账号标记、方案名均不参与（`harness-providers.spec.ts` 三条新用例覆盖账号类算存在、方案名 `deepseek` 不等于通道、端点缺失仍存在）。
- 同源：`routes/state.ts:290` 每请求只 `deps.getActive()` 一次，候选/不可选（:310）与 `broken`（:316）共用该 `active`，且 `activeChannels` 原样下发；B4 与 E10 用「两张表并集 = 快照通道集」「快照逐项相等」「getActive 调用次数 = 1」正面钉住，不为派生面另起一次发现。
- client 无本地推算：`instance-kind.ts` 只读 `loaded.broken`（`undefined` → 不损坏）；新增结构用例扫 `src/client/**`，禁止出现 `isChannelDiscovered` / `isInstanceDiscovered` / `activePanels`，并禁止判定模块出现候选表/不可选表/`activeChannels` 字样；`src` 内 `activePanels` 零残留。
- 零请求与自动恢复：调度 `balance-scheduler.ts:708` 损坏即 `continue` 并清退避账；`scheduler-instances.spec.ts`（四态 + 损坏零请求）、`scheduler-recovery.spec.ts`（恢复后恢复取数）均在绿；本票 B5 新增「消失→恢复→下一份快照即解除且恢复读数」。
- 证据核对（未复跑全量）：FAIL 名集合 4.1 基线 79 条 → 本票 74 条，消除 5（`state-instance-broken` B1–B4 + `state-instances` E7）、新增 0；typecheck 错误行集合 45 → 37，消除 8（该两文件）、新增 0；日志 mtime 14:02:49 晚于源码 14:02:05，属新鲜证据。
- 定向复跑（唯一一次，理由：独立核实被消除的 5 条与新增用例全绿）：`npx vitest run` 上述 4 个 spec `--maxWorkers=1`，RC=0，`4 passed` / `73 passed`。
- RED 成立：`impl-4.2.red.log` 4 failed / 69 passed，`TypeError: isChannelDiscovered is not a function` ×3 + `instance-kind.ts 里出现 activePanels`，与验收相关。
- 卫生：改动文件无 `TBD/TODO/FIXME/HACK/XXX`、无 `any`、无硬编码凭据；`oxfmt --check` 全绿（648 文件）。
- 结论：边界内行为与证据自洽，旧标识归一推迟成立（见下），放行。

## 发现明细

### 1. 旧标识归一（`deepseek` → `deepseek-official`）推迟到 6.2 — **裁决：成立，放行并要求 6.2 接住**（FYI，无整改）

驳回不了，理由三条，互相独立：

1. **规格已把它派给 6.2**：`tasks.md:112-114` 的 6.2「旧配置兼容回归」写「旧实例（通道与方案同名）在升级后不损坏、不丢失阈值、读数行为不变；可观察：旧配置样本读入后实例数、阈值、损坏态与升级前一致」。「旧实例升级后不损坏」正是归一要买到的结果，故本票不做不通背 spec。
2. **在 4.2 里做会撞 design 的明文禁令**：`design.md:135` 要求 `behaviors/harness-providers.ts` 的「别名表退役」。在 `isChannelDiscovered` 里塞 `deepseek → deepseek-official` 就是往发现面新立一张别名表，与 design 相反；而唯一合法的归一 chokepoint 是实例读入投影（`shared/config.ts:294 migrateLegacyProviders` / `readConfigValues`），属 `InstanceStore` 边界，不在本票 `ChannelDiscovery, InstanceCard` 之内。
3. **实现者的技术判断成立**：`migrateLegacyProviders:304-310` 产出 `sourceProviderId = kind = 旧 panel 名`（`deepseek`）。只改判定则旧实例「不损坏」但凭据链解析 `llm-pi-ai.providers.deepseek` 仍无此键、调度也绑不到端点 → 换成 `no-credentials`/`error` 的另一种错状态，且同一事实分两处维护。二者都不对，一次归一是对的。

放行同时**要求 6.2 接住以下三项**（本评审不改 `tasks.md`，据 `tasks.md:112-116` 原文执行即可）：

- 一张「旧方案名 → 现通道标识」别名表（`deepseek` → `deepseek-official`，其余同名恒等）；
- 在实例读入投影处一次性归一，使落库的 `sourceProviderId` 与全部下游消费点只见现通道标识；
- 一条集成用例：「旧配置样本升级后实例数、阈值、损坏态、读数与升级前一致」。

**必须一并注意**：本票把 `tests/routes/state-instances.spec.ts` 的 E7 从 `sourceProviderId: 'deepseek'` 改成 `'deepseek-official'`，仓内**已无任何用例覆盖旧实例升级路径**；在 6.2 落地前，旧 `deepseek` 实例会稳定判为已损坏、零取数（属计划内中间态，非静默：卡片给 `disabled` 态文案）。6.2 若被跳过或删减，这条就成了真缺口。

### 2. `isChannelDiscovered` 入参取 `HarnessActiveProviders` 而非 design 的 `HarnessDiscovery`（FYI）

`design.md:285` 写的是 `active: HarnessDiscovery`。实现取基类型，理由是调度器缺省降级快照（`{ activeRoutes: [], activeChannels: [] }`）不带 `models`，且 `HarnessDiscovery extends HarnessActiveProviders`，参数放宽对沿契约取 `HarnessDiscovery` 的调用方仍成立，非静默替换。不阻塞。

### 3. 保留 `isInstanceDiscovered` 作为第二个对外入口（FYI）

design 的 Contracts 只列 `isChannelDiscovered`，实现保留 `isInstanceDiscovered` 并委托前者，判定本体仍只有一处（`state.ts:164/316`、`balance-scheduler.ts:708`、`route.ts:310/594` 全部经委托）。两处名字但零逻辑重复，可接受；后续如需收敛，应在收尾任务统一，不在本票。

### 4. client 结构用例的严格度（Suggestion，非阻塞）

`tests/client/behaviors/instance-broken.spec.ts` 对 `src/client/**` 全文匹配 `isChannelDiscovered` / `isInstanceDiscovered` / `activePanels` 字面量，注释里出现该词也会红。这是有意的红线，但后续若在 client 注释里引用宿主判据名，需要改写成描述而非符号。`api.ts:456` 的 `activeChannels` 形状校验是 `/state` 兼容面透传，不参与判定，未被该用例涉及，属预期。
