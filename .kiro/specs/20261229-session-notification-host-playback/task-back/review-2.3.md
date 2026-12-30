---
STATUS: APPROVED
TASK: 2.3
RC: 1
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

APPROVED。独立复跑（21:39）：包内 `test` **RC=1**，唯一失败仍是 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`（review-2.1:28 已记录的既有旧红，由 4.3/5.1 承接；本任务 diff 只动 `reminder-engine.ts` 与其 spec，未触配置面）；`reminder-engine.spec.ts` 46 条全绿。`typecheck` RC=0、`node scripts/check/r-host/index.mjs` RC=0（`扫描 6 项`）、两文件 oxlint RC=0。边界 **WITHIN**（`git status --porcelain` 中包内只有这两个被改文件）。实现者三项 CONCERNS 逐条独立判定后**全部成立**：门禁口径与 design 一致性、事件关闭后重复链排程属 2.4、`pending` 早于 snapshot 静默丢弃符合需求 2.4 与 1.4；无阻塞项。

## 证据明细

### 1. 机械检查（本轮复跑，日志 `/tmp/r23-*.log`）

| 检查 | 命令 | 结果 |
|---|---|---|
| 包测试 | `pnpm -C packages/dsh-session-notification exec vitest run --maxWorkers=1` | RC=1；`Test Files 1 failed \| 22 passed (23)`、`Tests 1 failed \| 390 passed (391)`；唯一失败为上述旧红 |
| 引擎用例 | `vitest run tests/host/behaviors/reminder-engine.spec.ts` | RC=0；`Tests 46 passed (46)` |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0，`check:host通过（扫描 6 项）` |
| 静态检查 | oxlint 两文件 | RC=0，0 warnings / 0 errors |
| 占位标记 | grep `TBD\|TODO\|FIXME\|HACK\|XXX` 两文件 | 0 处 |
| 密钥 | grep `api_key\|secret\|token\|password\|bearer` 两文件 | 0 处 |
| 坐标注释 | grep `(任务\|需求\|票) ?N` 两文件 | 0 处 |
| 全局计时器 | grep `setTimeout\|setInterval\|Date.now` 引擎 | 0 处（`new Date(timers.now())` 仅做本地时间换算，时钟仍来自 `TimerPort`） |

旧红归因：失败断言在 `settings.spec.tsx:734`（客户端行为入口回落值与 `CONFIG_DEFAULTS` 逐键比较），本任务未改 `shared/config.ts` / `fields.ts` / `types/config.ts` / 客户端入口，与 2.3 无因果；同红在 review-2.1 / review-2.2 记录，属控制者声明范围。

### 2. 实现者 CONCERNS 独立判定

1. **门禁口径（事件关闭 / 静音 → 不产出 decision；系统关闭 → `decision.system=false`）→ 成立。** design `System Flows` 第 204 行写明「所有通道检查静音与对应开关后再生成 `ReminderDecision`」，`ReminderEngine` 第 382 行写明「任何输出前检查 `isQuietAt`；命中时丢弃该次输出且不安排补发」；需求 6.2「静音全部提醒」、6.4「不补发」、5.3「系统提醒关闭时声音仍按原规则播放」分别对上「不产出 / 维持原节拍 / `sound=true, system=false`」。`systemNotification` 参与决定而事件开关与静音不参与，属 design 分工，不是两套口径。
2. **事件关闭时重复链仍排程（暂停留给 2.4）→ 成立，且未越界。** design 第 381 行与 tasks 2.4 原文都把「关闭即暂停计时、重开且仍挂起时重排」归 `handleConfigChange`；本任务只做输出门禁，`handleConfigChange` 保持骨架是边界内的正确取舍。附带事实：`lastRemindedAt` 在输出被拦下时仍按出现时刻写入，正是 2.4 重排所需的锚点，未留下缺口。
3. **`pending` 早于 `snapshot` 静默丢弃 → 成立。** 需求 2.4 要求「来源不明保持静默」（fail-closed），需求 1.4 要求首帧只登记当前状态、不补发历史；缓冲会让历史请求在首帧后重新响，与 1.4 冲突。残余风险记录为 FYI-2（属 `HostSignal` 契约面，非本任务可解）。

### 3. 需求 → 实现位 → 用例（抽检后成立）

| 需求 | 实现位 | 用例 |
|---|---|---|
| 1.5 同键只发一次初始提醒 | `ingestPendingActive` 同键 return | 「同一请求键重复上报只发一次初始提醒」 |
| 2.3 / 2.4 主会话提问授权即提醒、子 Agent 与来源不明静默 | `ingestPendingActive` 的 `origin !== 'main'` 早退 | 「主会话出现提问时立即发出一次提醒」「子 Agent…」「来源不明…」 |
| 2.5 / 4.3 处理即停 | `ingestPendingClosed`、`ingestTurnEnd(aborted)`、`retirePending` | 「请求被处理后立即停止重复并清空计时」「回合中止时失效…」（`clock.pending()===0`） |
| 4.1 / 4.2 间隔关闭只一次、按间隔持续 | `armRepeat` / `expireRepeat` 固定网格 | 「重复间隔为 0 时…」「未处理时按设定间隔持续提醒」（9:59 不发 / 10:00 发 / 20:00 再发） |
| 4.4 新请求替换重置计时 | `retirePending` + 按 now 重建记录 | 「新请求替换旧请求时重置计时…」（6 / 10 / 16 分三观察点） |
| 4.5 完成不排重复 | `emitCompleted` 不触碰挂起集合 | 「完成提醒不安排重复计时」 |
| 4.6 重复受开关与静音约束 | `expireRepeat` 同走 `emitDecision` | 「系统提醒关闭时重复提醒同样只走声音通道」「跨午夜…」 |
| 6.1 / 6.2 / 6.6 空列表 / 命中 / 多组 | `quietNow` + `isQuietAt` | 三条静音门禁用例 |
| 6.3 / 6.4 跨午夜、结束不补发 | `shared/quiet-hours.ts` 跨午夜分支 + `next += interval` 无队列 | 「跨午夜…结束不补发」「静音期间到期的重复不发出…」 |
| 8.1 静默降级不抛错 | `configOf` 回落默认值、`emitDecision` try/catch、`ingest` try/catch | 「配置读取抛错时按默认值提醒且不外抛」「输出抛错时不外抛…」 |

### 4. 测试质量与 RED

`task-back/impl-2.3-red.log` 真实存在：实现前 `46 tests | 14 failed`，失败项覆盖初始提醒、同键去重、间隔重复、间隔 0、处理停止、请求替换、aborted、tick 驱动、三项事件开关、系统通道两条、静音命中、跨午夜、静音期内到期；失败消息为「决策数组为空」，属行为缺失型红，不是笔误红。RED 中即通过的 10 条为负向/默认路径断言（子 Agent 静默、来源不明静默、空静音、静音外照常、完成不排重复、降级两条等），承担「不过度抑制」的反向守护，非空转断言。移除 `emitDecision` / `ingestPending*` 任一入口都会让上表用例回红。

### 5. 边界审计

- 边界 **WITHIN**：改动仅 `src/host/behaviors/reminder-engine.ts`（+164/-20）与 `tests/host/behaviors/reminder-engine.spec.ts`；`shared/**`、`signal-source.ts`、`host/index.ts`、`tasks.md` 未触碰。
- 无隐藏耦合：引擎只依赖 `shared/config`、`shared/reminder-types`、`shared/quiet-hours`、`shared/sound` 类型，未 import dispatcher / hub / notifier，未提前替 3.x 决定通道行为；`emit` 仍只经注入端口。
- 未把下游行为拉进上游：系统通知的「不发」仍由 `decision.system=false` 交给 3.3，播放的「无连接即静默」仍留给 3.1。
- 有意变更（非漂移）：完成提醒 `system` 从 2.2 的恒 `true` 改为读配置，属需求 5.3 与 design 第 384 行「`sound`/`system` 已包含系统开关」的落实。

### 6. 非阻塞项

- **FYI-1**：`ingestTurnEnd` 只对 `reason === 'aborted'` 失效挂起请求。若某会话的 `pending active=false` 丢失而回合以 `completed`/`error` 收尾，重复链会按 10 分钟一直响到进程退出。design 第 380 行把停止面限定为 `active=false` 或 key 替换，故本任务不构成违规；建议 2.4 或 6.1 评估是否对任意 `turnEnd` 兜底失效。
- **FYI-2**：`snapshot` 只带会话与 jobs 可用性，不带在册挂起请求，因此插件启动瞬间已经打开的提问/授权（以及早于 snapshot 到达的 `pending`）不会被提醒。属 `HostSignal` 契约面（2.1 / design 风险段），本任务按 fail-closed 处理无违规，留给 7.1 校验时点名。
- **FYI-3**：`pendings` 每会话只保留一条记录（同会话并发 question+approval 时新的替换旧的），与需求 4.4「新请求替换旧请求」和 design 第 380 行「新 key 替换时重置计时」一致，但与 Data Models 第 378 行「挂起请求集合」措辞不完全同形；DSH 单回合只挂一个交互，风险可忽略，建议在 7.1 跨任务一致性核对时统一措辞。
- **FYI-4**：`quietNow` 每次输出重解析静音文本（≤1024 字符、行数极少），未加缓存；成本可忽略，此处不加缓存可避免配置热更新的失效耦合，符合最小实现口径。
