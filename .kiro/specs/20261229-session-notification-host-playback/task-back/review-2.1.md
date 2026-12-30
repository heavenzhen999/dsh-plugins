---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

APPROVED（第 2 轮，补录后）。上轮唯一阻塞项 F1 已闭合：`docs/standards/05-测试与能力降级.md` 登记表追加 `session-notification-agents` / `session-notification-sessions` 两行（代码位置 97/107 与 spec 路径均指向本任务文件），`node scripts/check/r-test/index.mjs` 独立复跑 **RC=0**（`check:test通过（扫描 5 项）`）。整改只动登记表两行，`signal-source.ts` 与 spec 的 mtime 仍为 20:57:32 / 20:58:38，实现代码零改动，上轮的类型检查、host 门禁与 19 条用例结论继续有效。

## 证据明细

### 1. 整改核对（本轮）

| 项 | 核对方式 | 结果 |
|---|---|---|
| 登记表增量 | `git diff -- docs/standards/05-…md` | 仅 +2 行，置于「降级点登记」表尾；键前缀、来源 `ctx-get`、四列格式与既有行一致 |
| 是否越界改条款 | 同 diff | 无条款/判定逻辑改动，只加登记行 |
| 实现代码是否被顺带修改 | `git status` + `stat` | 两个实现文件 mtime 未变（20:57:32 / 20:58:38），diff 面只有该文档 1 文件 2 行 |
| test 门禁 | `node scripts/check/r-test/index.mjs` | **RC=0**，`check:test通过（扫描 5 项）` |
| RC 落盘 | `impl-2.1.log` / `impl-2.1.md` | 日志已追加 `$ node scripts/check/r-test/index.mjs` + `RC=0`；报告第 55 行记「补录前后 RC=1 → RC=0」 |

### 2. 机械检查（第 1 轮独立复跑，代码未变故沿用）

| 检查 | 命令 | 结果 |
|---|---|---|
| 包测试 | `pnpm test`（packages/dsh-session-notification） | RC=1，`Tests 1 failed \| 344 passed (345)`；唯一失败 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`（4.3/5.1 承接，控制者已声明）；`signal-source.spec.ts (19 tests)` 通过 |
| 类型检查 | `pnpm typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0，`check:host通过（扫描 6 项）` |
| 占位标记 / 密钥 | grep 两个实现文件 | 0 处 / 0 处 |
| 边界 | 与 `_Boundary: HostSignalSource_` 比对 | WITHIN：`src/host/behaviors/signal-source.ts` + 其 spec；`shared/reminder-types.ts` 未改，`host/index.ts` 未装配（无 Feature Flag 的说法成立） |

### 3. 宿主契约核对（实现者未引类型即通过 typecheck，故按宿主实产独立核对）

- `session/event` 签名 `(session: Session, event: SessionEvent)`，`SessionEvent = { type, seq, time, data }`；`Session.id`、`SessionHeader.{parentSession, origin:'subagent', delegationDepth}` 存在（`@deepseek-ai/dsh-session` 0.1.1-rc.2 types）→ `identityOf` / `onSessionEvent` 读法成立。
- `agent/status` 载荷 `{ agent, status }`，`AgentStatus = 'idle' | 'running'` → 只收两状态成立；`ctx.agents.list(): Agent[]`、`Agent.session` 成立。
- `approval/asked { id, toolName, callId?, reason? }`、`approval/decided { id, outcome }`（宿主 asar 内事件校验器原文）→ 取 `data.id` 作 key 成立，拒绝/取消统一落 `active=false`（需求 4.3）。
- `job/registered` / `job/settled` 由 jobs 模块 `session.append(…, { jobId, owner, kind, label, startedAt, …settlement })` 追加到 owner 会话 → 经 `session/event` 观察成立，`data.owner` 字段名与实现一致。
- `turn/end` 的 `reason.kind` 实际有 `completed | aborted | blocked | error | max-tokens | interrupted`；实现取前三种、其余归 `unknown`，与 design 固定的四值联合一致（`blocked` / `interrupted` 不再可区分属 design 取舍）。

### 4. RED 阶段

`impl-2.1-red.log`：实现前同文件 `Error: Cannot find module '../../../src/host/behaviors/signal-source.ts'`，`Tests no tests`。属「功能缺失」型 RED，非搭架子；判 VERIFIED（弱形态，见 F2）。

### 5. 需求与验收覆盖（任务卡两条 + 11 条需求）

- 订阅归一化齐备：`session/event`（turnEnd / approval·question pending / jobs）+ `agent/status`（activity）；`snapshot()` 读会话目录与 `agents` 运行态，`jobsAvailable` 取「会话事件订阅是否成功」，未伪造基线（需求 1.4、2.1–2.4、3.3、3.6、4.3、8.1）。
- 「任一服务或事件不可用仍启动、不抛错」有 4 条用例，断言空/`false` 而非看起来正常的默认对象（R-TEST-DEGRADE-NO-FAKE 语义成立）。
- `dispose()` 幂等、解除两个宿主订阅、停止通知（用例断言 `released = ['session/event','agent/status']`）。
- 子来源与来源不明如实标注，放行/静默判定留在引擎（需求 2.2、2.4 不在本任务边界内）。

### 6. Findings（余项均不阻塞）

- **F1（上轮 Important，已闭合）**：降级点登记补录两行，`check:test` RC=0。
- **F2（Suggestion，承接 2.3）**：`questionKeys` 与 `pending active=true` 只在 `tool/result` 与 `dispose` 回收；回合被中止（`turn/end: aborted`）时问询收不到 `tool/result`，挂起会留到进程结束。实现者已把「处理即停」交给引擎，建议 2.3 的验收明确「aborted 回合使该会话挂起失效」，否则重复提醒可能不停（需求 2.5 / 4.3）。
- **F3（FYI）**：RED 为模块不存在型，非断言失败型；本仓同类任务同形，不单独计为缺口。
- **F4（FYI）**：`jobsAvailable` 用「`session/event` 订阅成功」代理「后台任务能否观察」，未用 design 允许的 `ctx.jobs`；因 job 事实只经该事件流可见，语义成立，提示 6.1 装配时不要引入第二个口径。
- **F5（FYI）**：`impl-2.1.log` 中包测试 / typecheck / host 三条命令仍无 `RC=`（退出码只在报告正文），只有补录的 `check:test` 带 `RC=0`；不影响本轮判定。
