# Brief: 20261116-session-notification-frame-scope

## Problem

`dsh-session-notification` 在「主会话等待回答」期间会周期性重复播放提问音：实测同一个会话（`session-8ef8b615-…-14da2213f890`）在页面无操作的情况下每隔 15–60 秒响一次，`question` 语音重复 4 次以上。

根因是**帧范围与状态表容量的组合缺陷**，链路已由运行时日志坐实：

1. `statusFrameOf` 把宿主 `sessionStatus` 的**全部**行翻成帧——宿主的行集合是 `sessions.list.byId ∪ running ∪ pending ∪ completionUnread`（宿主 `ui-session/src/client/index.ts:545-551`），长期在 512 行以上；
2. 引擎状态表按插入序淘汰（`engine.ts:32`，`MAX_SESSIONS = 512`），正在等待回答的主会话因为一直不更新插入序，成了最老条目，**每帧都被踢掉**（日志 `[sn-evict] size=513 drop=2213f890`）；
3. 下一帧该会话重新出现 → 走「首次观测」分支（`prev === undefined`）→ 因带 `pendingKind` 直接派发 → **播放一次**；
4. 踢 → 重现 → 播 → 重新插入 → 再次成为最老 → 循环成立。

症状与「提问」本身无关，发声节奏就是帧的节奏，所以表现为「隔一会儿自己响一下」。

## Current State

实测基线 v0.7.0（`lib/client.js` 由 master `ddf941d` 之前的 `4c36cfc` 构建）：

- `src/client/behaviors/status-frame.ts`（90 行）：`statusFrameOf` 遍历全部 `SessionStatus` 行建帧，每个输入会话恰好一行；`origin` 三态（`main` / `subagent` / `unknown`）已在帧内算好。
- `src/client/behaviors/engine.ts`（145 行）：`MAX_SESSIONS = 512`，帧尾 `evictOldest` 按插入序淘汰；`prev === undefined` 且 `pendingKind !== null` 时直接派发（设计意图是需求 2.6「消失后重现」）。
- 引擎只对 `origin === 'main'` 发声（`shouldPlay`），`subagent` 与 `unknown` 行进来纯占位。
- 关键事实：子代理行与「不在 `sessions.list.byId` 里、只出现在 running/pending 集合」的行，永远不会发声，却照样把状态表撑到容量上限。

## Desired Outcome

1. 帧只承载 `origin === 'main'` 的行；`subagent` 与 `unknown` 在构建阶段即被丢弃。
2. 状态表条目数等于主会话数（正常为个位数到几十），`MAX_SESSIONS` 的淘汰逻辑保留但不可达。
3. 同一 `(sessionId, kind, key)` 不会因为容量淘汰而重复播报；会话从帧中消失后再出现（同 key）不补发。
4. `docs/limits/session-notification.md` 的帧语义描述与实现一致，不出现新旧两说。

## Approach

**在适配层收窄帧，判定层不动。**

`statusFrameOf` 继续按现有口径计算 `origin`（保持需求 1.5 / 6.4 的 fail-closed 判定），但在建行后丢弃 `origin !== 'main'` 的行。引擎侧一行不改：`evictOldest` 保留为防御性兜底，差分与首帧基线语义全部沿用。

理由：

- 引擎的唯一发声源就是 `main` 行，非 `main` 行入表没有任何判定价值；
- 过滤放在「宿主面 → 帧」的适配层，符合现有分层（适配层跟宿主换代、判定层不变）；
- 不需要新增宿主服务注入、不需要定时器、不需要改淘汰算法——把问题消在源头，而不是给淘汰机制打补丁。

已排除的备选：

- **引擎按 `(sessionId, kind, key)` 去重**：能压住症状，但状态表仍被撑满、每帧仍在踢，且掩盖「帧范围错误」这个真问题。
- **改淘汰策略（不踢带挂起的行）**：把复杂度堆到判定层，且「全是挂起」时仍有边界，治标。
- **帧构建时注入 `workspaces.archivedSessionIds` 过滤归档会话**：归档会话若仍在 `sessions.list.byId` 里，main-only 过滤挡不住；但归档集合不在会话行上（`SessionSummary` 无 `archived` 字段），引入服务注入会多一条降级分支。本次不做，登记为后续。

## Scope

- **In**：`src/client/behaviors/status-frame.ts` 的帧过滤；`tests/**` 对应断言（帧行集合、`unknown` 行不出现）；引擎侧「淘汰后重现不播」的回归测试（用构造帧钉住兜底语义）；`docs/limits/session-notification.md` 帧语义段落；版本 lockstep 点位。
- **Out**：`engine.ts` 的差分与淘汰实现；宿主 `ui-session` / `ui-user-questions`；归档集合注入；trigger-align spec 的任何文件（含其 `spec.json` 的 phase 漂移）。

## Boundary Candidates

- **帧构建面**：`status-frame.ts` 的过滤与文档注释（「每个输入会话恰好一行」需改写为「只输出主会话行」）。
- **回归面**：`status-frame` 单测 + 引擎「容量淘汰后重现」的回归用例。
- **事实登记面**：`docs/limits/session-notification.md` 与版本 lockstep。

## Out of Boundary

- 不引入 workspace 服务注入来排除归档会话（待实测「归档会话是否仍在 `byId`」后再立条目）。
- 不改引擎淘汰算法、不加跨帧去重集合。
- 不校正 `20261110-session-notification-trigger-align` 的 `spec.json` 状态漂移（该 spec 已实现但 phase 仍为 `tasks-generated`）。
- 不动宿主侧任何代码。

## Upstream / Downstream

- **Upstream**：宿主 `ctx.uiSession.sessionStatus`（每会话一行）、`ctx.sessions.list.byId`（只取 `origin`）。
- **Downstream**：若将来引擎需要感知子代理状态（例如「子代理完成」单独提醒），需要另行扩张帧范围——届时以新条目提出，不回退本次收窄。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261110-session-notification-trigger-align`。本 spec **取代**其 `design.md:193`（「帧是全量语义，每次携带当时全部会话状态行」）与 `design.md:259`（容量上限 512 的实际可达性）两条口径；历史 spec 文件不改，取代关系只在本 spec 内声明。

## Constraints

- 版本 lockstep：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` 抬头、`docs/limits/session-notification.md` 抬头。
- 单包测试命令恒跑全包（`-- <name>` 过滤不生效）。
- 提交前 `pnpm check:all` 九项全绿；PR 走 merge commit。
- 文档遵守「就地改写」：`limits` 里失效的帧描述直接改，不追加补丁式说明段。
