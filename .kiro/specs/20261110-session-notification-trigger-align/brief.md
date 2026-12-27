# Brief: 20261110-session-notification-trigger-align

## Problem

`dsh-session-notification` 的「响不响、响哪一种」由三套互不同源的判据拼合而成：浏览器侧会话列表快照差分（`running` 边）、整棵会话树忙闲（树级 settle）、宿主 `/kind` 校准（区分 failed 与 completed）。三套判据各自维护一份私有状态（`lastRunning` / `turnCount`、`busy` / `epoch`、kind 缓存 + TTL），任何一环与宿主脱节都会表现为「该响没响 / 响错种类 / 同一片段双响」，而 GUI 会话行左侧的状态点（转圈 / 琥珀 / 绿 / 灰）走的是另一条数据面，插件行为与用户看到的界面常常对不上。

使用者直观感受是「明明看到绿点却没声音」「明明失败了却响完成音」「子会话跑完响得比主会话还早」。

## Current State

实测规模（HEAD `fc24718`）：

- `src/behaviors/host-events.ts` 205 行：订阅 `session/event`，把 `turn/end.reason.kind` 归并成 completed / failed，写 `(sessionId → kind)` 有界缓存（128 条 / 30min）。
- `src/routes/kind.ts` 82 行：`GET /dsh-session-notification/kind?sessionId=`。
- `src/client/behaviors/engine.ts` 704 行：会话级 settle（`SETTLE_MS` 250ms）+ 树级 settle（`TREE_SETTLE_MS` 1200ms）+ turn 指纹防重 + `calibrateKind` fetch + `failedThisEpisode` 抑制标记。
- `src/client/index.ts` 361 行：按宿主世代归一两种 pending 面（`sessionStatus` / 旧 `pendingInteractions`）。
- 事件种类 4 类（`completed` / `failed` / `question` / `approval`）。
- 测试：`engine.spec.ts` 730 行、`host-events.spec.ts` 176 行、`kind.spec.ts` 103 行。

关键事实：宿主给浏览器侧的 `SessionStatus` 只有 `running` / `pendingInteraction` / `completionUnread` 三项，**没有「这一轮成功还是失败」**；浏览器侧 `nodeKinds` 运行时恒空（`engine.ts:251` 注释自述）。因此 failed 音实际上只能由 `/kind` 校准提供，这也是要保留整条 host 事件桥的唯一理由。

## Desired Outcome

1. 触发只读一个数据面：`uiSession.sessionStatus` 的每会话一行（`running` / `pendingInteraction`），`origin` 由 `sessions.list.byId` 补齐。
2. 事件种类降为三类：`completed` / `question` / `approval`；`failed` 全链删除。
3. 每个主会话 `running` 由 true 变 false 即响一声 `completed`（不看 `completionUnread`）；失败那一轮同样用 `completed` 那一声。
4. `plan-review` 继续并入 `question` 音。
5. host 半区只剩 `/voice` 一条静态转发（`session/event` 订阅、kind 缓存、`/kind` 路由整体删除）。
6. 旧世代宿主（≤ `0.1.6-alpha.1`，只有 `pendingInteractions`）不再适配：引擎不启动、整包静默、不报错，登记为已知限制。
7. 版本 `0.5.2` → `0.6.0`；存量 `settings.yaml` 里的 `failed:` 行被 schema 原样忽略（实测 schemastery 对未知键不做校验也不丢弃）。

## Approach

**相邻两帧的行差分**。engine 只消费一帧 `StatusRow[]`（`sessionId` / `running` / `pendingKind` / `pendingKey` / `origin`）：

- `running` true→false → `completed`；
- `pendingInteraction` 出现且 `kind`+`key` 与上一帧不同 → `question`（`question` / `plan-review` 归一）或 `approval`；
- 首帧只基线化，不补发；子代理与未知来源静默；行 `enabled: false` / `sound: none` 静默。

不设定时器：宿主 `running` 落定就是「停下」的权威时刻，`completed` 与另外两类一样即时发声。

**已排除的备选**：

- **保留 failed 的折中**（树级 settle + `/kind` 校准不变，仅把「何时响」换成宿主行边）：收益只有一半，仍要养一条 host 事件桥与一个端点。
- **跟 GUI 绿点（completionUnread）**：主视图会话跑完将永不提醒（即使使用者切到其它浏览器标签页），失败也一并静默，且 `completionUnread` 是持续态、还需额外维护「已擦除」去重。

## Scope

- **In**：单包 `dsh-session-notification` 的源码、测试、`README.md`、`docs/limits/session-notification.md`、根 `README.md` 里的一行描述、`assets/voice/*/failed.mp3` 删除、版本号 `0.6.0` 的 lockstep 点位。
- **Out**：语音资产的其它改动、设置卡壳与实时写入语义、其余 9 个插件、`历史计划归档`（冻结历史）、条款与门禁脚本。

## Boundary Candidates

- **触发判定面**：`src/client/behaviors/engine.ts` 重写 + `src/client/index.ts` 装配改造。
- **host 面收缩**：删 `src/behaviors/host-events.ts` 与 `src/routes/kind.ts`，`src/index.ts` 的 `apply` 只注册语音路由。
- **事件种类面**：`src/shared/sound.ts`、`src/shared/config.ts`、`src/behaviors/config.ts`（schema）、`src/client/i18n/index.ts`、`src/client/components/settings/notifications-section.tsx`、`assets/voice/{zh,en}/failed.mp3`。
- **事实登记面**：包 `README.md`、`docs/limits/session-notification.md`、根 `README.md` 描述行、版本 lockstep。

## Out of Boundary

- 不改宿主 GUI、不向宿主提投影需求（「让 `SessionStatus` 带上结束原因」只作为后续候选记录）。
- 不引入按会话 / 按工作区区分的声音配置。
- 不引入 `completionUnread` 的已读语义与擦除去重。
- 不为旧世代宿主保留降级路径。

## Upstream / Downstream

- **Upstream**：宿主 `ctx.uiSession.sessionStatus`（dsh ≥ `0.1.6-alpha.2`）、`ctx.sessions.list.byId`（取 `origin`）、`ctx.webServer.register`（语音路由）。
- **Downstream**：若将来宿主在 `SessionStatus` 里补「结束原因」字段，本 spec 删掉的 failed 音可以低代价恢复——这是唯一一条会让第三份输入重新出现的路径，登记为后继续工作候选。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261104-spec-settings-card-migration`（设置卡壳与实时写入契约——本次只在卡内少渲染一行事件、删除对应 i18n 键，不改壳的读写通路）、`20261104-spec-shell-path-write`（壳写入通路——同上，不动 `commitPath` 语义）。

## Constraints

- 版本 lockstep 共 6 处：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` 抬头、`README.md` 的 yaml 示例注释、`docs/limits/session-notification.md` 抬头。
- 存量配置兼容：删 schema 字段不会报错（schemastery 不校验未知键），也不会自动清理用户 `settings.yaml`。
- 测试成本：`pnpm -C packages/dsh-session-notification test -- <name>` 的参数过滤不生效，恒跑全包。
- 提交前 `pnpm check:all` 九项全绿；PR 走 merge commit，不 squash / rebase。
- 本仓约定「就地改写」：README 与 limits 里失效的描述直接改原文，不追加补丁式说明段；升级沿革条目可以新增，但不得与现状并存两说。
