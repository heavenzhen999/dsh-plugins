---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 1
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- `packages/dsh-session-notification/src/host/behaviors/dispatcher.ts`（80 → 161 行）：在既有播放集线器之后新增 `ReminderDispatcher` 边界——`DISPATCHED_OCCURRENCE_LIMIT=256`、`ReminderDispatcherOptions`（`hub` / `notifier` / `readVolume`）、`ReminderDispatcher`（`dispatch` / `dispose`）与 `createReminderDispatcher`。`decision.sound` 为真时投播放帧（`occurrenceId` / `kind` / `volume`），`decision.system` 为真时投通知帧（`occurrenceId` / `sessionId` / `kind`）；两路各自包 try/catch，一路抛错不外抛、不影响另一路。同一 `occurrenceId` 只分派一次：进程内 Set 记录，越界按登记顺序淘汰最早一条；`dispose` 清空记录并停止后续分派（幂等），不释放注入的集线器与通知通道（生命周期归 6.1 装配）。音量每次分派现取，读取抛错时按 `CONFIG_DEFAULTS.volume` 投递。文件头 JSDoc 就地改写为「集线器 + 分派器」两段职责。
- `packages/dsh-session-notification/tests/host/behaviors/dispatcher.spec.ts`（8 → 19 例）：新增 11 例——双通道各收一帧且帧字段齐全（经真实 `createPlaybackHub` + 真实 `createSystemNotifier` 组合验证）、播放抛错通知照常、通知抛错播放照常、系统提醒关闭只发声、声音关闭只通知、无播放连接仍通知且不抛、同决定重复投递只一次、不同 occurrence 各自分派、释放后停止分派且幂等、音量读取抛错回退默认音量、记录上限淘汰最早一条。
- 未改 `host/index.ts`（6.1 装配）、`system-notifier.ts`、`shared/**`、`tasks.md`；无提交。

## 证据明细

目录：TDD 21–33 ｜ 最终验证 34–47 ｜ 需求映射 48–60 ｜ 设计对应 61–70 ｜ 未覆盖与风险 71–。

### TDD：标准 RED → GREEN

本任务无既有 flag 承载点（`host/index.ts` 归 6.1 装配；判定引擎的 flag 面在 2.x，分派器尚未被任何装配引用），按标准 RED → GREEN 执行，未使用 Feature Flag Protocol。

RED（`task-back/impl-3.3-red.log`，实现前只跑目标文件）：

```
$ pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/dispatcher.spec.ts --maxWorkers=1
TypeError: createReminderDispatcher is not a function
Test Files  1 failed (1)
     Tests  11 failed | 8 passed (19)
```

失败原因是「被测行为整体缺失」：`createReminderDispatcher` 与 `DISPATCHED_OCCURRENCE_LIMIT` 尚不存在，11 个新用例全部停在 `is not a function`（既有 8 个集线器用例仍绿），而不是断言写错。

GREEN（`task-back/impl-3.3-green.log`，同一命令）：

```
 ✓ tests/host/behaviors/dispatcher.spec.ts (19 tests) 5ms
     Tests  19 passed (19)
```

实现后未改写任何断言（只做实现）。无 flag 摘除步骤。

### 最终验证（`task-back/impl-3.3.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `RC=1`；`Test Files 1 failed \| 25 passed (26)`、`Tests 1 failed \| 454 passed (455)`（较 3.2 基线 +11 例）；唯一失败为既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5） > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`，由 4.3 / 5.1 承接 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `RC=0`（`task-back/impl-3.3-typecheck.log`） |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `RC=0`（`check:host通过（扫描 6 项）`，`task-back/impl-3.3-host.log`） |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | `RC=0`（`check:test通过（扫描 5 项）`，`task-back/impl-3.3-check-test.log`） |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | `RC=0`（`check:docs通过（扫描 12 项）`，`task-back/impl-3.3-check-docs.log`） |
| 静态检查 | `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-session-notification` | `RC=0`（`task-back/impl-3.3-lint.log`） |
| 格式 | `npx oxfmt --check`（本任务 2 个文件） | `RC=0`（`All matched files use the correct format.`，`task-back/impl-3.3-fmt.log`） |

### 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 1.1 多页面同一事件只响一次 | `dispatcher.ts:130-133` 同一 `occurrenceId` 只分派一次；播放帧交 `hub.send` 定向单播（`dispatcher.ts:62-72`，单播语义由 3.1 保证） | 「同一决定重复投递只分派一次」「两路各收到一帧」 |
| 1.2 无页面且系统提醒开仍能提醒 | `dispatcher.ts:146-157` `decision.system` 为真即调 `notifier.notify`，路径不读取任何客户端连接或页面存在性 | 「没有播放连接时仍尝试系统通知，声音静默跳过且不抛错」 |
| 4.6 重复提醒同样受开关与静音约束 | 门禁在引擎侧收口进 `decision.sound` / `decision.system`；分派器只按这两个字段执行（`dispatcher.ts:134`、`:146`），不自行判定事件开关或静音 | 「系统提醒关闭时只播放声音，不调用通知通道」「声音关闭时只发系统通知，不投播放帧」 |
| 5.1 系统提醒不判断页面开关/聚焦 | 同 1.2：`system` 为真即投递，无页面/聚焦判断 | 「两路各收到一帧」（通知帧经真实 `createSystemNotifier` 落到 `role=notify` 连接） |
| 5.2 声音与系统提醒同时发出、互不替代 | `dispatcher.ts:134-157` 两段独立 if，各自 try/catch | 「两路各收到一帧」「播放通道抛错时系统通知照常投递」「系统通知通道抛错时播放照常投递」 |
| 5.3 系统提醒关闭不发系统提醒、声音照常 | `dispatcher.ts:146` 只在 `decision.system` 为真时进通知通道 | 「系统提醒关闭时只播放声音，不调用通知通道」 |
| 8.4 无系统通知能力时声音继续、系统提醒静默跳过 | `dispatcher.ts:121-127` 音量读取异常回退默认；`:148-157` 通知通道异常吞掉 | 「系统通知通道抛错时播放照常投递，分派不抛错」「音量读取抛错时按默认音量投递，不阻断分派」 |

补充：任务可观察完成要求的「双通道并行」在用例 1 用真实集线器 + 真实系统通知通道组合验证，不是双替身对打。

### 设计对应

- `design.md` §Components and Interfaces → `ReminderDispatcher`：契约逐字实现（`dispatch(decision)` / `dispose()`）；依赖 `PlaybackHub`、`SystemNotifier`、音量读取器三项注入；行为「`sound` 真投播放、`system` 真投通知、两路互不等待、任一抛错被捕获」。
- `design.md` §Components and Interfaces → `PlaybackHub`：复用 3.1 实现，未改其接口；播放帧形状取自 `shared/reminder-types.ts` 的 `ReminderFrame`（`occurrenceId` / `kind` / `volume`），通知帧含 `occurrenceId` / `sessionId` / `kind`。
- `design.md` §System Flows → 播放与通知时序：`ReminderEngine → Dispatcher → (PlaybackHub | SystemNotifier)` 的顺序与帧字段一致；所有门禁在引擎侧已收口，分派器不再判定开关与静音。
- `design.md` §Data Models：`ReminderDecision` 四字段读取、`ReminderFrame` 两种帧构造；不变量「运行态只在宿主进程内，不跨重启保留」对应进程内 Set 与 `dispose` 清空。
- `design.md` §File Structure Plan：分派器落在 `host/behaviors/dispatcher.ts`（与 3.1 集线器同文件），测试落在 `tests/host/behaviors/dispatcher.spec.ts`。
- `design.md` §Error Handling：播放写失败、通知失败均不外抛；`dispose` 幂等。
- `design.md` §Testing Strategy 单元测试 → `dispatcher.spec.ts`：双通道并行、系统提醒开关、有无播放连接、（通知失败回退与原生回退由 3.2 的 `system-notifier.spec.ts` 覆盖）。

### 未覆盖与风险

- 去重记录上限 `256` 是本任务自定的有界值：design 只写「内存集合有限清理」，未给数值。副作用是超出上限后最早一条 occurrence 若再次投递会再分派一次（用例「分派记录有上限」显式固定这一取舍）。如需更强保证，须由 design 指定上限或改为按时间窗淘汰。
- `dispose` 只清去重记录、不释放注入的 `hub` / `notifier`：两者是共享资源，由 6.1 组合根统一释放；若 6.1 先释放 hub 而分派器仍存活，播放帧只会拿到 `send() === false`，行为无害。
- 播放帧 `volume` 直接透传配置刻度（0–100，与 design 数据契约示例 `80` 一致），未在分派器钳制；值域由配置 schema 的 `min(0).max(100)` 承担。替代音量读取器（测试注入）若返回越界值会原样下发。
- 未改 `host/index.ts`，因此当前运行期尚未有装配引用 `createReminderDispatcher`；包测试全绿不代表该服务已上线，接线验收在 6.1。
