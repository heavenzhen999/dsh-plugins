---
STATUS: APPROVED
TASK: 2.4
RC: 1
EVIDENCE: task-back/impl-2.4.log
---

## 变更摘要

APPROVED。独立复跑（21:55–21:57）：引擎用例 57/57 绿；包内 `test` **RC=1**，唯一失败是既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`（review-2.1/2.2/2.3 同记录，由 4.3/5.1 承接）；`typecheck` RC=0；`node scripts/check/r-host/index.mjs` RC=0（扫描 6 项）；两文件 oxlint RC=0；占位标记 / 密钥 / 坐标注释各 0 处。边界 **WITHIN**（包内只有 `reminder-engine.ts` 与其 spec 被改）。RED 证据独立核对成立：2.3 引擎下 57 例中 10 条失败、第 11 条为 design.md:381「稳定窗口不重开」的回归钉，失败清单与报告逐条一致。实现者三条自述判定：重排以 `lastRemindedAt` 为基准 **符合** design.md:381 原文；静音/事件关闭期错过的节拍不逐条补 **符合**（既有 spec:703/722 仍绿）；撤销后台等待一并清 `deadline` **正确**且更省（`tick` 不再对已撤销等待判超时）。两项非阻塞建议见 F1/F2，均属语义需钉死而非缺陷。

## 证据明细

### 1. 机械检查（本轮复跑）

| 检查 | 命令 | 结果 |
|---|---|---|
| 引擎用例 | `vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` | RC=0；`Tests 57 passed (57)` |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=1；`Test Files 1 failed \| 22 passed (23)`、`Tests 1 failed \| 401 passed (402)`；唯一失败 `settings.spec.tsx:734` 旧红 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0；`check:host通过（扫描 6 项）` |
| 静态检查 | `oxlint -c .oxlintrc.json` 两文件 | RC=0；0 warnings / 0 errors |
| 占位标记 | grep `TBD\|TODO\|FIXME\|HACK\|XXX` 两文件 | 0 处 |
| 密钥 | grep `api_key\|secret\|password\|bearer\|token` 两文件 | 0 处 |
| 坐标注释 | grep `(任务\|需求\|票) ?[0-9]` 两文件 | 0 处 |
| 全局计时器 | grep `setTimeout\|setInterval\|Date.now` 引擎 | 0 处（`new Date(timers.now())` 仅做本地换算） |
| 跳过用例 | grep `\.only\|\.skip\|\.todo` | 0 处 |

### 2. RED 证据与测试质量

- `impl-2.4-red.log`：`Tests 10 failed | 47 passed (57)`，失败均为新配置未生效的断言（`toHaveLength(1)` 等），且是对最终测试集测得的；`impl-2.4-green.log`：`57 passed`。两份与报告一致，**RED 成立**。
- 新增 11 条用例（spec:743–944）全部驱动真实引擎，仅注入伪计时器与可改写配置读值，无桩、无假路径；断言均为外部可观察的 decision 序列与 `clock.pending()`，去掉 `handleConfigChange` 的逻辑即失败（RED 已验证），符合「测试证明所需行为」。
- 既有 46 条用例零删改（spec diff 为纯新增 209 行），固定 6.4 自然结束路径的 spec:703「跨午夜静音…结束后按原节拍继续且不补发」与 spec:722 仍绿，说明 2.4 未回归 2.3 的静音不变式。

### 3. 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
|---|---|---|
| 3.3 后台等待开启时等到任务结束 | `reconcileWaiting:377`（现取 `waitForBackground`）+ `armBackground` | spec:779（子 Agent 结束后仍不发，任务归零才发） |
| 3.4 30 秒超时且不无限等待 | `armBackground:353` / `expireBackground:344` / `dropBackground:114` | spec:743（20s 处关闭即发，再推 20s 不补发，`pending()===0`） |
| 3.5 关闭后台等待直接判定 | `reconcileWaiting:387` 的 `waitsBackground` 现取 | spec:743、spec:799 |
| 4.2 按间隔持续、间隔变更重排 | `rescheduleRepeat:208`（从 `lastRemindedAt` 起算、过期立即到期） | spec:817（30→5 立即到期并推进网格）、spec:832（5→30 从最近提醒重排）、spec:849（间隔 0 清计时） |
| 4.6 重复受事件开关约束 | `rescheduleRepeat:211`、`ingestPendingActive:252` | spec:864（关闭暂停、重开按遗留约期重排）、spec:887 |
| 4.6 / 6.2 静音与系统开关现取 | `emitDecision:151`（`quietNow` / `flagOf(systemNotification)` 每次现取） | spec:905（静音期两次到期 0 发出）、spec:926（同批变更后 `system=false`） |
| 7.6 保存即生效无需重启 | `handleConfigChange:521` 现取配置重算 | 以上 11 条；`loader/volatile-update` 订阅归 6.1（tasks.md:130/133，`_Depends: 2.4`），本任务只交方法契约，未越界 |

无新造状态字段：重算只更新既有 `waitingSubagents` / `waitingJobs` / `backgroundDeadlineAt` / `nextRepeatAt` / `lastRemindedAt`，与 design.md:604–619 一致；异常吞掉符合 design.md:640。

### 4. 边界审计

改动面 = `src/host/behaviors/reminder-engine.ts` + 同目录 spec，均在 `_Boundary: ReminderEngine_` 内；未触 `shared/**`、`signal-source.ts`、`host/index.ts`，未新增跨边界依赖，未把装配/订阅职责提前拉进引擎。`intervalOf:87` 与既有 `flagOf:82` 同形，默认值仍引用 `CONFIG_DEFAULTS`，`check:host` 6 项全绿。

### 5. 发现

- **F1（Suggestion）**：`handleConfigChange:526` 对**任何**配置变更都无条件 `rescheduleRepeat`，于是「重锚 + 已过期立即到期」（:220–223）也适用于与重复间隔无关的变更。配置式解除静音会在非节拍时刻补发一次（spec:905 断言 23:50 立即发出），而 design.md:382 的「静音结束后按原节拍继续」只在**时间自然结束**路径成立（spec:703/722）。该行为由 design.md:381「已过期则立即到期」授权且与需求 4.2 一致，**不阻塞**；但 `impl-2.4.md`「静音/关闭期错过的约期不补」需加限定（重开后若已过期会立刻发一次）。建议在 `rescheduleRepeat` 上补一行注释，或补一条「配置解除静音后的首个节拍」用例，防止后续把该差异当回归改回。
- **F2（Suggestion）**：`dropBackground:114` / `reconcileWaiting:390` 在 `waitingJobs` 不成立时清掉 `backgroundDeadlineAt`，任务重新出现后 `armBackground:353` 从当次判定另起 30 秒；而 design.md:379 的锚点是「从进入后台等待时开始」。实测该偏差不可观测：任务归零且无子 Agent 等待时当次即发（spec:779），超时后 `jobsTimedOut` 使后续任务不再纳入等待（:388）——因此**不构成「无限等待」**。但它目前只是涌现结果、无用例固定；建议补一条「任务归零后再起、子 Agent 仍等待」的用例把语义钉死（重新起算 30 秒 or 沿用原 deadline）。
- **F3（FYI）**：`settings.spec.tsx:734` 旧红与 2.4 无因果（diff 未触客户端与配置面），归 4.3/5.1，与 review-2.1–2.3 记录一致；本任务 RC=1 即由此而来。
- **F4（FYI）**：design.md:640「配置变更处理中任何异常被吞掉并保持原状态」由 :523–529 `try/catch` 结构性满足，无该路径的单测（配置读取抛错与输出抛错另有 spec:946/967）；非阻塞。

### 6. 归档

未改代码、未改 `tasks.md`、未提交；本报告为唯一新增产物。
