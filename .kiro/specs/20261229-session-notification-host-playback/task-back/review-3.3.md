---
STATUS: APPROVED
TASK: 3.3
RC: 1
EVIDENCE: task-back/impl-3.3.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.3 实现提醒分派器（_Boundary: ReminderDispatcher_；需求 1.1, 1.2, 4.6, 5.1, 5.2, 5.3, 8.4）
- MECHANICAL_RESULTS:
  - Tests: FAIL（`pnpm -C packages/dsh-session-notification test`，RC=1；`Tests 1 failed | 454 passed (455)`。唯一失败为既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源 > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`，快照差异恰为 2.x 新增 5 个配置键在客户端行为入口缺失，与本任务 diff 无交集，由 4.3 / 5.1 承接；`dispatcher.spec.ts` 19/19 通过）
  - TBD/TODO/FIXME/HACK/XXX grep: CLEAN（0 命中，两个改动文件）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（`tsc --noEmit` RC=0；`oxlint --deny-warnings` RC=0；`oxfmt --check` RC=0；`node scripts/check/r-host/index.mjs` RC=0，扫描 6 项）
  - Boundary: WITHIN（仅 `src/host/behaviors/dispatcher.ts`、`tests/host/behaviors/dispatcher.spec.ts`；未触 `host/index.ts`、`system-notifier.ts`、`shared/**`、`tasks.md`）
  - Boundary audit: CLEAN（分派器只消费 `ReminderDecision` 的两个门禁结果位，不自行判定事件开关/静音/页面存在性；依赖方向 Dispatcher → PlaybackHub / SystemNotifier 与 design.md:76-78 一致；未把下游行为上推，也未造跨边界新依赖）
  - RED phase: VERIFIED（`task-back/impl-3.3-red.log`：`Tests 11 failed | 8 passed (19)`，失败原因 `TypeError: createReminderDispatcher is not a function`；GREEN 同命令 `19 passed`，断言未回改）
- FINDINGS:
  1. [Suggestion] 去重记录上限 256 用 FIFO 淘汰最早一条（`dispatcher.ts:85`、`dispatcher.ts:105-111`），使 design.md:436「同一 `occurrenceId` 在 dispatcher 内只分派一次」在超过 256 条后不再无条件成立。实测不构成阻塞：引擎每次 emit 都新建 occurrenceId（`reminder-engine.ts:151-157`），重复提醒各自拿新 id，同一 id 二次分派在正常运行中不可达；design 同句只要求「内存集合有限清理」，未给数值与淘汰策略，取舍已由用例显式固定（`dispatcher.spec.ts`「分派记录有上限」）。
  2. [FYI] 播放帧 `volume` 未在分派器钳制，属取值单一真源的正确选择：宿主 config schema 已 `z.number().min(0).max(100)`（`shared/config.ts:29`），客户端行为入口另有同值域校验（`client/index.ts:96-98`）；在分派器再钳一次会造出第二份值域事实。前提是 6.1 装配传入 schema 之后的配置读取器，不得传未校验来源。
  3. [FYI] `dispose` 不释放注入的 `hub` / `notifier` 属正确所有权划分：`hub` 同时注入 events 路由（design.md:471、475），释放归 6.1 组合根；分派器只清自己的进程内去重集合并停止后续分派，与 tasks.md「释放时清理资源」不冲突，用例已固定 dispose 幂等且释放后不再分派。
  4. [FYI] 实现报告的三处自述（去重上限、音量不钳制、dispose 不释注入通道）均与 design / 需求不矛盾，无须整改；残余风险只剩 6.1 的实际接线（读取器来源、hub/notifier 的单一释放点）。
- REMEDIATION: N/A（APPROVED）
- SUMMARY: 分派器契约、双通道独立异常边界、门禁不在分派器重判、按 occurrence 幂等与 dispose 语义均与 design / 需求逐条对应，验证证据自跑可复现，改动未越出 ReminderDispatcher 边界。

## 证据明细

独立复跑（评审者本人执行，非引用实现者结论）：

| 检查 | 命令 | RC |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | 1（唯一失败为既有旧红，见上） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | 0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | 0（`check:host通过（扫描 6 项）`） |
| 静态检查 | `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-session-notification` | 0 |
| 格式 | `npx oxfmt --check <两个改动文件>` | 0 |
| 占位 / 密钥扫描 | `grep -nE 'TBD|TODO|FIXME|HACK|XXX'` / `grep -ci 'apikey\|api_key\|secret\|password'` | 0 命中 |

改动面核对：`git status --porcelain` 中 tracked 修改仅 `packages/dsh-session-notification/src/host/behaviors/dispatcher.ts` 与 `tests/host/behaviors/dispatcher.spec.ts` 两项。

需求逐条落地核对：1.1（单播 + 同 occurrence 一次）→ 用例「同一决定重复投递只分派一次」「两路各收到一帧」；1.2 / 5.1（无页面、不判聚焦）→ `dispatcher.ts:146-157` 不读任何连接或页面状态，用例「没有播放连接时仍尝试系统通知」；4.6（重复提醒受开关与静音）→ 门禁在 `reminder-engine.ts:150-168` 收口，分派器只读 `decision.sound` / `decision.system`；5.2（同时发出、互不替代）→ 两段独立 if + 独立 try/catch，双向抛错用例；5.3（系统提醒关闭）→ 用例「系统提醒关闭时只播放声音」；8.4（无通知能力时声音继续）→ 通知抛错用例与音量读取失败回退 `CONFIG_DEFAULTS.volume` 用例。
