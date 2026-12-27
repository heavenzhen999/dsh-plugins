# Brief: 20261117-session-notification-tree-idle-completion

## Problem

把 DSH 当多会话工作台使用的人（同时开着十余个会话、经常派子代理跑长任务，然后切到别的标签页或别的应用）遇到的痛点是：**子代理任务跑完、侧栏出现绿色「任务已完成」状态点时，提醒插件不响**。

v0.7.1 把参与判定的会话范围收窄到主会话后，绿色完成点与完成音在实现上完全不相交——绿点只由宿主的 `completionUnread` 产生，而 `completionUnread` 只为「不被主视图 retain 的会话」置位；这些会话恰恰是子代理会话，而子代理行在成帧处就被丢弃。结果是要么盯着侧栏等，要么事后才发现任务早就结束了。

## Current State

实测代码路径（v0.7.1，`a9a21e3`）：

- 成帧处只放主会话行：`status-frame.ts:76-79` 对 `origin !== 'main'` 的行 `continue`，子代理行与列表缺失行进不了帧。
- 发声许可只放行主会话：`engine.ts:73-76` 的 `shouldPlay` 对 `origin !== 'main'` 直接返回 `false`。
- 完成判定是逐行差分：`engine.ts:147` 在单行 `running` 由 `true` 变 `false` 时立即派发 `completed`，没有树的概念，也不等待族内其它会话。
- 宿主的绿点语义：`ui-session/src/client/index.ts:508-513` 只在 `running` 转空闲且 `!isMain(sessionId)` 时置 `completionUnread`，主视图会话不置位。
- 曾有过树级判定：`51c5bca`（v0.2.0）以「整棵子树 busy→idle」驱动完成音，`4c36cfc`（对齐 `sessionStatus`）把该判定连同 `SETTLE_MS` / `TREE_SETTLE_MS` 一起删除，同批删掉了 failed 通道。

## Desired Outcome

主会话及其全部子代理都停下时，提醒插件响一次完成音；响不响与用户当前看哪个会话、侧栏展开到哪一行无关。子代理单独停下而整棵树仍在忙时保持静默，任务真正结束时只响一声。

## Approach

恢复「树空闲」语义，按当前架构适配：

1. **帧范围回到全部会话**：成帧不再丢弃子代理行，行上携带 `parentId`（取自 `ctx.sessions.list.byId[id].parentId`），`origin` 三态保留但只作发声许可用。
2. **引擎按根聚合**：沿 `parentId` 上溯到根（无父且 `origin === 'main'` 的会话），根子树内任一行 `running === true` 即整树 busy。
3. **busy→idle 边 + settle**：由忙转闲时启动计时（无后代的根 250 ms、有后代的根 1200 ms，沿用 v0.2.0 的取值），到期仍空闲才派发一次 `completed`；计时期间任一行重新 `running` 即取消。
4. **提问 / 授权通道不动**：子代理行的 `question` / `approval` 仍因 `origin` 判定保持静默，也不进入已播记忆。

## Scope

- **In**：
  - `status-frame.ts` 的成帧范围与行字段（`parentId`）。
  - `engine.ts` 的完成判定由逐行差分改为按根聚合 + settle；引擎从「不计时」变为含定时器，需注入时钟并在 `stop()` 清理挂起计时。
  - `client/index.ts` 装配：除 `sessionStatus` 外同时订阅 `ctx.sessions.list`，树结构变化即重算。
  - 对应的单元测试与端到端播放测试改写。
  - `docs/limits/session-notification.md`、包 `README.md` 的判定范围与延迟说明，版本号 0.7.1 → 0.7.2（六个 lockstep 点位）。
- **Out**：
  - 子代理的提问 / 授权发声（仍静默）。
  - 「主会话先停就先响一声」的并存语义（本 feature 明确不做，见下方取舍）。
  - 宿主 `ui-session` / GUI 的绿点与状态呈现。
  - failed / 错误音通道、声音素材与音量、系统通知与 toast。
  - 其余插件包。

## Boundary Candidates

- **成帧面**（`status-frame.ts`）：哪些会话进帧、行上带哪些字段。
- **判定面**（`engine.ts`）：树如何聚合、何时算「整树空闲」、settle 计时。
- **装配面**（`client/index.ts`）：订阅哪些宿主快照、树结构变化如何触发重算。

## Out of Boundary

- 「哪一声算完成」的语义边界之外：成功 / 出错 / 中止仍由同一个完成音表达（宿主 `sessionStatus` 不携带结束原因，沿用 `20261110-session-notification-trigger-align` 的口径）。
- 子代理会话的提问与授权提醒。
- 主视图会话自身的绿点行为（宿主所有，不改）。

## Upstream / Downstream

- **Upstream**：
  - `20261110-session-notification-trigger-align`：三类事件的判据基线、语音单链与静默纪律。
  - `20261116-session-notification-frame-scope`：本 feature 取代其「只按主会话判定」的范围口径（见下节）。
  - 宿主面：`ctx.uiSession.sessionStatus`（`running` / `pendingInteraction` / `completionUnread`）与 `ctx.sessions.list.byId`（`origin` / `parentId`）。两者都不是公开 API，任一项改名或结构变更的默认后果是静默失效。
- **Downstream**：
  - 若将来要让子代理的提问 / 授权也发声，需在本 feature 的树聚合上再扩一条通道。
  - `docs/limits/session-notification.md` 的「子代理从不参与判定」条需要随本 feature 改写。

## Existing Spec Touchpoints

- **Extends**：`20261110-session-notification-trigger-align`（沿用其事件判据与播放链，不改其需求）。
- **Supersedes**：`20261116-session-notification-frame-scope` 的
  - 需求 1（只有主会话参与判定，含验收 1.1「子代理运行状态变化时保持静默」与 1.3「只按主会话的行判定」）；
  - 需求 3.1（主会话由运行转为空闲即播完成音）——改为整树空闲才播。

  沿本仓惯例，被取代的历史 spec 文件不改，取代关系只记在本 brief 与新 spec 的需求里。
- **Adjacent**：宿主 `ui-subagent`（子代理会话在侧栏与面板中的行结构）；若其间对 `parentId` 的投影方式有变，树的根判定会跟着变。

## Constraints

- **版本**：0.7.1 → 0.7.2（patch 位 +0.0.1，用户指定）。lockstep 六处：`packages/dsh-session-notification/package.json`、`src/version.ts`、`tests/version.spec.ts`、`tests/package-assets.spec.ts`、`README.md`、`docs/limits/session-notification.md`。
- **不得改动宿主包**：树结构只从 `sessions.list.byId` 的 `parentId` / `origin` 结构读取，不引入 `@deepseek-ai/*` 值依赖（browser 纯度门）。
- **引擎新增定时器**：现有不变量「本组件不计时」（`engine.ts:19-20`）要改；计时必须可注入（`fake timers` 友好），且 `stop()` 清掉挂起计时，否则卸载后仍会发声。
- **帧容量复核**：`MAX_SESSIONS = 512` 与已播记忆 `MAX_PLAY_MEMORY = 10` 是「帧只承载主会话」时的取值，帧范围扩张后要确认是否仍成立。
- **帧里会话消失**：按 idle 处理、由 settle 窗口吸收抖动；这条要在需求里写清，避免实现者自选。
- **取舍（已定，不另议）**：主会话停下而子代理仍在跑时**不提前响**，等整树空闲。代价是长尾子代理会让完成提示延后；换来的是一个任务只响一声、与视图无关。
