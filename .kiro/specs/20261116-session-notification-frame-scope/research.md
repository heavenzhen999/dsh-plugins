# 调研与设计决策

## 概要

- **功能**：`20261116-session-notification-frame-scope`
- **调研范围**：扩展（既有插件 `dsh-session-notification` 的触发面收窄 + 判重补齐）
- **关键发现**：
  - 帧构建把宿主全部会话行纳入状态表，条目数长期高于引擎容量上限 512，按插入序淘汰把「正在等待回答的主会话」逐帧踢出，重现时被当成新请求重复播报；
  - 「同 key 重现再播」不只来自容量淘汰：宿主在揭示/收起提问卡时先撤下再发布同一个 key，撤下与恢复各发一帧，引擎按现有差分同样会再播；
  - 引擎现有测试 E7、E16b 把「同 key 重现再发」钉为预期行为，补齐判重必须同时改这两条测试的预期。

## 调研日志

### 帧范围与容量淘汰

- **背景**：使用者报告「等待回答期间同一个提问隔几十秒重复响一次」，一页、无操作、无刷新。
- **参考来源**：本插件 `src/client/behaviors/status-frame.ts`、`src/client/behaviors/engine.ts`；宿主 `packages/client/ui-session/src/client/index.ts`。
- **发现**：
  - 宿主 `sessionStatus` 的行集合 = `sessions.list.byId ∪ running ∪ pendingSnapshot ∪ completionUnread`（宿主 `ui-session/src/client/index.ts:545-551`），包含子代理与历史会话；
  - 插件 `statusFrameOf` 对传入的每个会话都建一行，不做筛选；引擎 `MAX_SESSIONS = 512`，帧尾按插入序淘汰最老条目；
  - 运行时日志（临时诊断注入 `lib/client.js`，已还原）实测：`[sn-evict] size=513 drop=2213f890` 与 `[sn-frame] 2213f890 main run ?->true pend -/- -> question/<key>:1` 成对出现，间隔 15–60 秒，与使用者听到的响声节奏一致；
  - 被淘汰的会话下一帧重现时走 `prev === undefined` 分支，因带 `pendingKind` 直接派发。
- **影响**：帧构建必须只输出主会话行；引擎的容量淘汰保留为不可达兜底。

### 同 key 重现的第二条来源

- **背景**：确认「只做帧过滤」是否足以满足「同一请求不再播报」。
- **参考来源**：宿主 `packages/client/ui-user-questions/src/client/index.ts:124-136`（`reveal` = `unpublish()` 后同 `pending` 再 `publish()`）、`packages/client/ui-session/src/client/index.ts:486-506`（`publishPendingInteractions`）、`:730-739`（`samePendingInteractions` 按对象引用比较）。
- **发现**：撤下时快照从「1 条」变「0 条」，`samePendingInteractions` 必然返回 false 并发帧；重新发布再发一帧。引擎收到「有 K → 无 K → 有 K」，按现有差分会在第三帧再播一次。
- **影响**：需求 2.2 不能只靠收窄帧范围满足，需要在判定层加「同一挂起请求只播一次」的记忆。

### 宿主侧 key 的稳定性

- **背景**：排除「宿主每次重建卡片导致 key 变化」的可能。
- **参考来源**：宿主 `ui-user-questions/src/client/contract/slots.ts:275-306`。
- **发现**：有 `callId` 时 key 为 `question:<sessionId>:<callId>`；无 `callId` 时 key 为 `question:<页面级随机前缀>:<自增序号>`，前缀在页面生命周期内不变。实测日志中前缀 `83c83a4339` 与 `40272cdbd5` 在多轮播报间均保持稳定、序号恒为 `:1`，说明宿主未重建卡片。
- **影响**：本次不需要改 key 生成；若宿主重建卡片会产生新 key，按新请求处理，符合需求 2.3。

### 既有测试的预期锁定

- **背景**：补齐判重会改变既有行为，需要评估测试影响面。
- **参考来源**：`tests/client/behaviors/engine.spec.ts:142`（E7）、`:257`（E16b）、`tests/client/behaviors/status-frame.spec.ts:39-52`（子代理 / 列表缺失行断言）。
- **发现**：E7「消失后重现再发：同类新请求即使沿用同 key 也再发一次」与 E16b「淘汰后重现只按现值处理」把本次要修正的行为写成了断言；`status-frame.spec.ts` 断言子代理行与 `unknown` 行「存在于帧中」。
- **影响**：实现时必须同步改写这些断言，不能为了保绿删测试。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|------|
| 只收窄帧范围 | 帧构建只输出 `origin === 'main'` 的行 | 改动最小，状态表自然缩到十几个条目，容量淘汰不可达 | 满足不了「同 key 重现」的第二条来源（揭示/收起） | 已否；不足以覆盖需求 2.2 |
| 只加引擎判重 | 引擎记录已播请求，同 key 不再播 | 直接满足需求 2.2 的全部来源 | 状态表仍被全部会话撑满，每帧仍在淘汰，掩盖真问题 | 已否；治标 |
| 收窄帧范围 + 有界引擎判重 | 两者都做，判重记忆有界（最近 10 次） | 源头消除容量压力，判重覆盖揭示抖动；内存占用可预期 | 判重窗口超出后同 key 可能再播一次 | 选定 |

## 设计决策

### 决策：帧构建阶段过滤非主会话行

- **背景**：状态表被全部会话撑满，容量淘汰周期性踢掉等待中的主会话。
- **考虑过的备选**：① 引擎侧识别「淘汰后重现」；② 提高容量上限；③ 改淘汰策略（不踢带挂起的会话）。
- **选定的做法**：`statusFrameOf` 在算完 `origin` 后丢弃 `subagent` 与 `unknown` 行，只把主会话行放进帧。
- **理由**：引擎的唯一发声源就是主会话行，其余行入表没有任何判定价值；过滤放在「宿主面 → 帧」的适配层，符合既有分层，判定层不感知。
- **取舍**：宿主将来若需要按子代理发声，得重新扩张帧范围（已在边界之外声明）。
- **后续事项**：`status-frame.spec.ts` 中「子代理行存在于帧」的断言需改为「不入帧」。

### 决策：引擎维护有界的已播请求记忆

- **背景**：揭示/收起同 key 重发会让引擎再播一次。
- **考虑过的备选**：① 不判重，登记为已知限制；② 无界记忆；③ 按请求结束信号清除。
- **选定的做法**：引擎维护一个最多 10 条、按插入序淘汰的记忆，条目为 `(sessionId, kind, key)`；挂起派发前查重，命中即跳过，播放后写入；完成音（completed）不进入该记忆。
- **理由**：10 条足以覆盖「同一请求在一次突发抖动内重现」的场景，内存与行为都可预期；完成音是 `running` 边，不涉及请求标识，无需记忆。
- **取舍**：超过 10 次其它播放之后同 key 重现仍会再播一次，属登记限制。
- **后续事项**：需改 E7/E16b 两条测试的预期，并补「窗口内不重播、窗口外再播、新 key 必播」三条用例。

### 决策：版本按修正发布推进

- **背景**：本次是行为修正，不新增对外能力。
- **选定的做法**：`0.7.0 → 0.7.1`，按既有 lockstep 点位同步。
- **理由**：无新功能面，patch 版号与语义一致。
- **取舍**：不改原 spec。`20261110-session-notification-trigger-align` 的 `spec.json` 状态漂移一并保留原样。

## 风险与缓解

- 判重窗口外的同 key 重现仍会再响一次 — 登记到 `docs/limits/session-notification.md`，说明窗口大小与语义。
- 宿主将来把子代理也纳入提醒需求 — 帧范围收窄后需要新条目扩张，已在边界之外声明。
- 测试改写可能被误读为「为保绿删断言」 — E7/E16b 改为相反预期并在测试注释中注明本次修正的原因。

## 参考资料

- 宿主 `ui-session`：`~/Workspaces/deepseek-harness/packages/client/ui-session/src/client/index.ts`（状态行集合、挂起快照发布）
- 宿主 `ui-user-questions`：`~/Workspaces/deepseek-harness/packages/client/ui-user-questions/src/client/index.ts`（卡片揭示/收起与 key 生成）
- 本插件：`packages/dsh-session-notification/src/client/behaviors/status-frame.ts`、`engine.ts`
- 既有 spec：`.kiro/specs/20261110-session-notification-trigger-align/design.md`（`:193` 全量帧契约、`:259` 容量上限）
