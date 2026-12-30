STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.4.log
RED: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.4-red.log
GREEN_SINGLE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-2.4-green.log
---

# 任务 2.4 实现报告：配置热更新重算

## 变更摘要

- **`packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`**（536 → 567 行，边界内）：
  - `handleConfigChange()`（:521）由空骨架改为现取配置重算全部状态：`reconcileAll()` 重判等待中的完成候选（按新 `waitForSubagents` / `waitForBackground` 增减条件），随后对每条挂起请求 `rescheduleRepeat()` 重排重复计时；整段包 `try/catch`，重算异常不外抛、后续信号继续（design Error Handling）。稳定窗口（`settling`）与已结束候选不动，窗口不重开。
  - `rescheduleRepeat()`（:208，取代原 `armRepeat`）成为重复链唯一排程入口（新请求与配置变更共用）：事件开关关闭或间隔为 0 时撤计时并把 `nextRepeatAt` 置空（暂停）；否则从 `lastRemindedAt` 起算下一约期，**已过期立即到期**（`expireRepeat` 推网格）。
  - `reconcileWaiting()`（:377）在 `waitingJobs` 不成立时改调 `dropBackground()`（:114）：同时撤后台计时与 `backgroundDeadlineAt`，避免已撤销的后台等待仍被 `tick` 判超时强制发出；重新开启后台等待时由 `armBackground` 从当前时刻另起 30 秒。
  - `repeatIntervalMs(config)`（:171）改吃调用方已读到的配置；新增 `intervalOf()`（:87）承接 `repeatIntervalMinutes` 的缺省回落，满足 `R-HOST-DEFAULT-SCHEMA`（不在 schema 外对 `config.<field>` 写 `??`，与既有 `flagOf` 同形）。
  - 未触碰：`shared/**`、`signal-source.ts`、`host/index.ts`、`tasks.md`；`host` 组合根对 `loader/volatile-update` 的订阅按交接归 6.1。
- **`packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`**（779 → 988 行）：新增 `提醒引擎：配置热更新` 共 11 条用例（其中 1 条为设计约束回归钉，见「评审重点」），并加 `configWith()` 局部构造器模拟保存后的整份新配置。
- **TDD 形态**：行为任务无现成 flag 承载点，按标准 RED → GREEN（与 2.1–2.3 一致）。RED 在实现之前跑，日志 `impl-2.4-red.log`：`Tests 10 failed | 47 passed (57)`，失败均为「新配置未生效」的断言缺失（`expected [] to have a length of 1 but got +0` / `expected 1 to be +0` 等），不是笔误或编译错误；GREEN 同一文件 `57 passed`（`impl-2.4-green.log`）。

## RED 证据（实现之前）

```
$ ../../node_modules/.bin/vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1
RED_RC=1
 Test Files  1 failed (1)
      Tests  10 failed | 47 passed (57)
 × 等待后台任务时关闭等待开关立即发出完成提醒，原超时到点不再补发
 × 等待子 Agent 时关闭等待开关立即发出完成提醒且同一段空闲只发一次
 × 等待子 Agent 中开启后台等待后仍要等后台任务结束
 × 重复提醒中把间隔改小到已过期时立即到期并按新节拍继续
 × 重复提醒中把间隔改大后从最近提醒时间重排
 × 重复间隔改为 0 时清除重复计时
 × 关闭事件开关暂停重复计时，重新开启后按遗留约期重排
 × 事件关闭期间新挂起请求不排计时，重新开启后开始重复
 × 静音时段从下一次判定起生效，解除后下一次判定即提醒
 × 系统提醒开关与间隔同批变更时下一次判定同时生效
```

RED 采集方式：把 `reminder-engine.ts` 临时还原为 2.3 提交版本（`git checkout --`），跑上述命令落盘后原样取回，`cmp` 校验取回内容与实现版本逐字节一致（`restore-ok`）。因此 RED 对应的是**最终测试集**。

## 最终门禁（`task-back/impl-2.4.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `TEST_RC=1`；`Test Files 1 failed \| 22 passed (23)`、`Tests 1 failed \| 401 passed (402)`；唯一失败为既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`，由 4.3 / 5.1 承接（review-2.1 / 2.2 / 2.3 已记录），本任务未改配置面 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=0` |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `HOST_RC=0`，`check:host通过（扫描 6 项）` |
| 静态检查 | `oxlint -c .oxlintrc.json` 两文件 | `OXLINT_RC=0`，0 warnings / 0 errors |

过程记录：首轮 `TYPECHECK_RC=2`（用例里写了 `repeatIntervalMinutes: 20`，不在 `0/5/10/15/30` 值域）→ 改为 30 并复跑；随后 `R-HOST-DEFAULT-SCHEMA` 命中 `config.repeatIntervalMinutes ?? …` 一处 → 以 `intervalOf()` 收口（与 `flagOf` 同形），复跑转绿。

## 需求 → 实现位 → 用例

| 需求 | 实现位（`reminder-engine.ts`） | 用例（`reminder-engine.spec.ts`） |
| --- | --- | --- |
| 3.3 后台等待开启时等到任务结束 | `reconcileWaiting:377` 现取 `waitForBackground` 并 `armBackground` | 「等待子 Agent 中开启后台等待后仍要等后台任务结束」（子 Agent 结束后仍不发，任务归零才发） |
| 3.4 后台等待 30 秒超时 | `armBackground` / `expireBackground`；撤销经 `dropBackground:114` | 「等待后台任务时关闭等待开关立即发出完成提醒，原超时到点不再补发」（20s 处关闭即发，再推进 20s 不补发） |
| 3.5 关闭后台等待直接判定 | `reconcileWaiting:377` 的 `waitsBackground` 现取 | 同上（关闭后立即发出 `completed`，`pending()===0`） |
| 4.2 未处理按间隔持续 | `rescheduleRepeat:208` 从 `lastRemindedAt` 起算、过期立即到期 | 「重复提醒中把间隔改小到已过期时立即到期并按新节拍继续」（30→5 分钟：第 6 分钟立即发，第 10 分钟再发） |
| 4.2 间隔变更重排 | 同上 | 「重复提醒中把间隔改大后从最近提醒时间重排」（5→30：原 5 分钟点不发，第 30 分钟发） |
| 4.2 间隔 0 关闭 | `rescheduleRepeat:208`（`intervalMs<=0` 清约期） | 「重复间隔改为 0 时清除重复计时」（`pending()===0`，其后 1 小时不发） |
| 4.6 重复受事件开关约束 | `rescheduleRepeat:208` 事件关闭即撤计时；`emitDecision` 现取静音与系统 | 「关闭事件开关暂停重复计时，重新开启后按遗留约期重排」「事件关闭期间新挂起请求不排计时，重新开启后开始重复」 |
| 4.6 重复受静音与系统约束 | `emitDecision` 的 `quietNow` / `flagOf(systemNotification)` 每次现取 | 「静音时段从下一次判定起生效，解除后下一次判定即提醒」「系统提醒开关与间隔同批变更时下一次判定同时生效」（改后决定 `system=false`） |
| 6.2 命中静音全部静默不补发 | `emitDecision` 早退；静音期内网格照常推进 | 「静音时段从下一次判定起生效…」（静音期两次到期 0 次发出，解除后只发一次） |
| 7.6 保存即生效无需重启 | `handleConfigChange:521` 现取配置重算等待条件与重复链 | 以上全部 11 条；另含等待子 Agent 开关两条（3.1/3.2 同机制：「等待子 Agent 时关闭等待开关立即发出完成提醒且同一段空闲只发一次」） |

## design 约束对照

- **ReminderEngine「配置即时生效」段（design.md:381）**：`handleConfigChange()` 现取配置重算全部状态——已有完成候选按新开关增减等待条件（稳定窗口不重开、不重复触发）；挂起请求按新间隔重排（0 清计时、>0 从 `lastRemindedAt` 起算、已过期立即到期）；事件开关关闭即暂停该事件后续输出与重复计时，重开且请求仍挂起时重排；静音与系统提醒开关在下一次输出判定时现取。
- **System Flows（design.md:183）**：「配置变更事件进入同一状态机：重算等待条件并按新配置重排重复计时」——复用既有 `reconcileWaiting`，未新造第二套判定路径。
- **Data Models（design.md:604-619）**：复用 `PendingInteraction.lastRemindedAt / nextRepeatAt` 与 `CompletionCandidate` 的 `waitingSubagents / waitingJobs / backgroundDeadlineAt`；未新增状态字段，重算只更新既有字段。
- **Error Handling（design.md:640）**：「配置变更事件处理中任何异常都被吞掉并保持原状态」——`handleConfigChange` 整段 `try/catch`。
- **Testing Strategy（design.md:656）**：「配置热更新：改变重复间隔重排现有计时、关闭等待后台/子 Agent 后立即重判、事件关闭暂停重复、重新开启恢复」——11 条用例逐项落地，全部走注入伪计时器，不依赖真实等待。

## 评审重点

1. **RED 集合是 10 条，第 11 条有意不参与**：「稳定窗口进行中改等待开关不重开窗口，窗口到期按新策略判定」在旧骨架下天然通过，它是 design.md:381「稳定窗口不重开」的回归钉——会失败的实现是在 `handleConfigChange` 里重开 `settling` 窗口（300ms 处改成 1200ms 窗口起点 → 断言 1199ms 前 0 次会在错误实现下变成 250/1500ms 处发出）。与既有「配置变更通知不打断进行中的稳定窗口也不提前提醒」共同守护该约束。
2. **重排基准是 `lastRemindedAt`（design 原文）**：静音/事件关闭期间错过的约期不补，重开后若已过期只发一次并按网格推进（两条事件/静音用例各断言「只 +1」）。
3. **2.3 遗留第 2 条已收口**：事件关闭时重复链不再排程（此前照网格空转）；2.3 用例「提问事件关闭时不发提问提醒也不重复」仍绿（重点从「排程但不产出」变为「不排程」）。
4. **`dropBackground` 的行为收窄**：后台等待撤销后 `backgroundDeadlineAt` 一并清除，`tick` 不再对已撤销的等待判超时；重新开启时 30 秒窗口从当次判定重新起算（design「等待开始/结束都以宿主时间计算」）。
5. **组合根不在本任务**：`host/index.ts` 与 `loader/volatile-update` 订阅属 6.1；本任务只保证方法契约（`handleConfigChange()` 幂等、可重复调用、无副作用堆积）。
6. 既有旧红 `settings.spec.tsx`（4.5 契约）非本任务因果；`.research/` 会让 `check:r-repo` 红属既有状态（review-2.2 F8）。

## 自审

- `git status --porcelain`：包内仅上述两个文件被修改；未新增/删除文件，未改 `tasks.md`，未提交。
- 两文件 `TBD|TODO|FIXME|HACK|XXX` 0 处；`(任务|需求|票) ?数字` 形态 0 处。
- 无 mock/桩/假路径：计时、配置、输出全部为注入端口，测试走真实引擎；`dispose` 仍清全部计时器（含重复计时），沿用既有用例。
- 运行时取用均有真实导入：`RepeatIntervalMinutes` 仅作类型导入，`CONFIG_DEFAULTS` 值导入，`isQuietAt` / `parseQuietHours` 值导入未改。

## 交接元信息

provider `open-design` / model `deepseek-v4.1-flash` / reasoning_effort `high`。
