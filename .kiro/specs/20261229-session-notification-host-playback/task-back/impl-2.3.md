---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.3.log
---

# 任务 2.3 实现报告：未处理重复提醒与静音门禁

## 变更摘要

- **`packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`**（402 → 536 行，边界内改动）：
  - 挂起请求：`pending` 信号只对已登记为 `origin === 'main'` 的会话建立 `PendingRecord`（`sessions` 查不到即静默）；同键重复上报只发一次初始提醒；`active=false` 立即停链并清计时；同会话新键替换旧键，旧键停链、新键从出现时刻重置约期。
  - 重复链：`repeatIntervalMinutes=0` 只提醒一次且不排计时；其余允许值按 `lastRemindedAt + 间隔` 排链，到期后按 `nextRepeatAt` 的固定网格推进（不因静音漂移、不补发），`tick()` 与注入计时器都能驱动到期且不双发。
  - 回合中止：`turnEnd: aborted` 显式失效该会话挂起请求（停止重复计时），承接 2.1 评审交接项「aborted 可能没有 `tool/result`」。
  - 输出门禁：新增统一出口 `emitDecision(kind, sessionId)`，事件开关（completed/question/approval 的 `enabled`）、`systemNotification`、静音时段（`parseQuietHours` + `isQuietAt`，时钟取 `timers.now()`）在此收口；完成提醒与重复提醒同一出口。2.2 遗留的 `sound`/`system` 恒 `true` 已由「事件开关 + 静音 → 不产出决定，系统开关 → `system=false`」取代。
  - 生命期：`dispose()` 清全部重复计时器；`tick()` 先推进到期重复再推进完成候选。
  - 未触碰：`handleConfigChange()` 仍是骨架（2.4 的重排逻辑未实现），`shared/**`、`signal-source.ts`、`host/index.ts`、`tasks.md` 均未改。
- **`packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`**（445 → 779 行）：新增 24 条用例（挂起请求与重复 11、输出门禁 5、静音门禁 6、降级 2），并给伪计时器/装配加可选本地起点 `startMs`、新增 `pending` / `turnEnd` / `localAt` 三个构造器。
- **TDD 形态**：行为任务无现成 flag 承载点，按标准 RED → GREEN；RED 为「行为缺失型」失败（`expected [] to have a length of 1 but got +0`），日志 `impl-2.3-red.log`，14 条新用例先红后绿。

## 证据明细

### 1. RED（实现之前，`task-back/impl-2.3-red.log`）

```
$ ../../node_modules/.bin/vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1
Test Files  1 failed (1)
     Tests  14 failed | 32 passed (46)
```

失败项即本次新行为：初始提醒、同键去重、间隔重复、间隔 0、处理后停止、请求替换、aborted 失效、tick 驱动、完成/提问/授权事件开关、系统开关（两条）、静音命中、跨午夜、静音期间到期。失败消息为「决策数组为空」，证明断言依赖缺失行为而非笔误。

### 2. 最终门禁（`task-back/impl-2.3.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `TEST_RC=1`；`Test Files 1 failed \| 22 passed (23)`、`Tests 1 failed \| 390 passed (391)`；唯一失败是既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`，由 4.3 / 5.1 承接（review-2.1 / review-2.2 已记录），本任务未改配置面 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=0` |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `HOST_RC=0`，`check:host通过（扫描 6 项）` |
| 静态检查 | `oxlint` 两文件 | `OXLINT_RC=0`，0 warnings / 0 errors |

首轮曾触发 `R-HOST-DEFAULT-SCHEMA` 两处（`quietHours`、`systemNotification` 在 schema 外写 `??` 回退），已按既有 `flagOf(config.x, CONFIG_DEFAULTS.x)` 形态与「缺省按空静音」改写，复跑转绿。

### 3. 需求 → 实现位 → 用例

| 需求 | 实现位（`reminder-engine.ts`） | 用例（`reminder-engine.spec.ts`） |
| --- | --- | --- |
| 1.5 同一挂起请求多次上报只提醒一次 | `ingestPendingActive:210`（同键 return） | 「同一请求键重复上报只发一次初始提醒」 |
| 2.3 主会话提问/授权出现即提醒 | `ingestPendingActive:210` → `emitDecision:139` | 「主会话出现提问时立即发出一次提醒」 |
| 2.4 子 Agent / 来源不明静默 | `sessions.get(...)?.origin !== 'main'` 即 return（`:211`） | 「子 Agent 的提问与授权不建立挂起请求」「来源不明的挂起请求保持静默」 |
| 2.5 去重/处理/取消不重复 | `ingestPendingClosed:232`、`ingestTurnEnd:239`、`retirePending` | 「请求被处理后立即停止重复并清空计时」「回合中止时失效…」 |
| 4.1 间隔关闭只提醒一次 | `armRepeat`（`repeatIntervalMs()<=0` 清约期） | 「重复间隔为 0 时只提醒一次且不排计时」 |
| 4.2 按间隔持续直到处理 | `expireRepeat:177` → `scheduleRepeat` | 「未处理时按设定间隔持续提醒」（9:59 不发 / 10:00 发 / 20:00 再发） |
| 4.3 回答/拒绝/取消即停 | `ingestPendingClosed:232`、`ingestTurnEnd:239` | 同上两条（计时器 `pending()===0`） |
| 4.4 新请求替换旧请求重置计时 | `ingestPendingActive:210`（`retirePending` 后按 now 重建） | 「新请求替换旧请求时重置计时且不再提醒旧请求」（6 分 / 10 分 / 16 分三观察点） |
| 4.5 完成事件不排重复 | `emitCompleted` 只发一次，不进挂起集合 | 「完成提醒不安排重复计时」（`pending()===0`） |
| 4.6 重复同样受开关与静音约束 | `expireRepeat` 也走 `emitDecision:139` | 「系统提醒关闭时重复提醒同样只走声音通道」「跨午夜…」 |
| 6.1 空列表不静音 | `quietNow:132`（空文本不解析） | 「静音时段为空时提醒照常发出」 |
| 6.2 命中静音时全部静音 | `quietNow:132` → `emitDecision` 早退 | 「本地时间落入静音时段时不发完成与提问提醒」 |
| 6.3 跨午夜 | 复用 `shared/quiet-hours.ts` 的 `isQuietAt` | 「跨午夜静音期间不发出，结束后按原节拍继续且不补发」 |
| 6.4 结束后不补发 | `expireRepeat:177` 固定网格 `next += interval` 且无队列 | 同上（07:59:59 前 0 次，08:00 恰好 1 次，再 10 分钟 1 次） |
| 6.6 多组任一命中 | `isQuietAt` 的 `some` 语义 + 解析多行 | 「多组静音时段任一组命中即静音」 |
| 8.1 静默降级不抛错 | `configOf` 回落 `CONFIG_DEFAULTS`；`emitDecision` try/catch | 「配置读取抛错时按默认值提醒且不外抛」「输出抛错时不外抛且同一段空闲不重复提醒」 |

### 4. design 约束对照

- `ReminderEngine` 契约：`ingest` 新增 `turnEnd` / `pending` 两分支；`tick` 推进重复到期；`dispose` 清重复计时器；`handleConfigChange` 保持骨架。
- Data Models `PendingInteraction`：以 `PendingRecord`（`sessionId` / `kind` / `key` / `lastRemindedAt` / `nextRepeatAt`）落同一语义，`occurrenceSeq` 由全局 `createOccurrenceId()` 承担，未另建字段。
- Data Models 不变量：同一 key 只一条链；静音到期不入输出、不入补发队列；首帧基线不产生输出（pending 早于 snapshot 时因会话未登记而静默）。
- Error Handling：配置读取异常回默认值、输出异常吞掉、aborted 会话挂起显式失效。
- Testing Strategy：`reminder-engine.spec.ts` 覆盖 4.1–4.6、6.1–6.4、6.6 与门禁；静音判定用注入时钟，未依赖真实等待。

### 5. 边界与自审

- `git status --porcelain` 中包内只有两个被修改文件；`.kiro/**` 仅新增本任务日志与报告（`brief.md` / `requirements.md` / `research.md` / `spec.json` / `.research/` 为开工前既有未跟踪项）。
- 两文件 `TBD|TODO|FIXME|HACK|XXX` 0 处；`(任务|需求|票) ?数字` 样式 0 处（坐标型注释规则）。
- 无 mock/桩：计时、配置、输出均为注入端口，测试走真实引擎。

### 6. 交接与遗留（不阻塞）

1. **门禁表达口径**：静音命中与事件开关关闭时**不产出** `ReminderDecision`（依据需求 6.2/6.4 原文「静音全部提醒」「不发出且不补发」）；`systemNotification` 关闭时产出决定但 `system=false`、`sound=true`。若 2.5 的 dispatcher 期望「决定带门禁假值」以统一写帧，需在 2.5 适配。
2. **事件开关关闭时的重复链仍按网格排程**（只是不产出决定）；「关闭即暂停计时、重开重排」属 2.4 的 `handleConfigChange` 语义，本任务未越界。
3. `pending` 早于 `snapshot` 到达时静默丢弃（会话来源未知，符合 2.4 静默与首帧基线口径），未做缓冲。
4. 旧红 `settings.spec.tsx`（4.5 契约）非本任务因果；`.research/` 会使 `check:r-repo` 红（review-2.2 F8 既有）。
