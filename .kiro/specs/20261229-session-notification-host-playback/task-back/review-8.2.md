---
STATUS: APPROVED
TASK: 8.2
RC: 2
EVIDENCE: task-back/review-8.2.log
---

## 评审结论

任务 8.2（发布后台任务的活跃标识集合，边界 `HostSignalSource`）在边界内实现。真实 `git diff` 仅改 `packages/dsh-session-notification/src/host/behaviors/signal-source.ts`（+36/-19）与 `tests/host/behaviors/signal-source.spec.ts`（+112/-9），`tasks.md`、共享协议、引擎与其它源码均未改动，工作区无提交。任务原文的可观察完成项均有实现与用例承载。包级 typecheck 的 `RC=2` 经复跑确认仅剩 2 条下游 8.3 的旧 `activeCount` 引用，本任务两个改动文件零类型错误；结论 APPROVED。

## 机械检查（2027-01-01 复跑，明细见 `task-back/review-8.2.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 信号源单测 | `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1` | RC=0，1 文件 / 24 用例全过 |
| 包全量测试 | `pnpm -C packages/dsh-session-notification test` | RC=0，24 文件 / 470 用例全过 |
| 包 typecheck | `pnpm -C packages/dsh-session-notification typecheck` | RC=2，仅 2 条错误（见下） |
| 边界 lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <两个改动文件>` | RC=0，0 warning / 0 error |
| 宿主规则门禁 | `node scripts/check/r-host/index.mjs` | RC=0（扫描 6 项通过） |
| diff 空白检查 | `git diff --check` | RC=0 |
| 占位标记 | 两个改动文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 |
| 密钥模式 | 两个改动文件 grep 凭据类词 | 0 命中 |

typecheck 的 2 条错误全部属于后续任务 8.3（`ReminderEngine` 及其测试）：

1. `src/host/behaviors/reminder-engine.ts(486,58)`：`ingestJobs` 仍读 `signal.activeCount`。
2. `tests/host/behaviors/reminder-engine.spec.ts(146,44)`：jobs 测试工厂仍构造 `activeCount`。

`signal-source.ts` 与 `signal-source.spec.ts` 均未出现在错误列表；相对 8.1 评审时的 3 条，8.2 已消除信号源侧的类型错误，剩余 2 条确由 8.3 承接。

## RED 阶段证据

`task-back/impl-8.2-red.log` 显示实现前运行信号源单测为 `RED_VITEST_RC=1`、`8 failed | 16 passed (24)`。失败项包括旧 `activeCount` 形状与期望的完整 `jobIds` 集合不符、缺 `jobId` 用例、owner 回退用例，以及会话事件订阅失败时未向订阅方发送 `{ type: 'jobs', available: false }`；均与 8.2 验收项直接相关。实现者报告的红后测试笔误修正只调整回退用例的结算会话，不改变失败项与验收项的对应关系。

## 判断检查

- **验收覆盖**（tasks.md 8.2）：
  - 注册/结算按归属会话增删并发布完整集合：`signal-source.ts:167-181` 维护 `Map<sessionId, Set<jobId>>`，每次事件后以 `[...active]` 复制完整集合发布；用例 `signal-source.spec.ts:297-315` 断言 `j-1`、`j-1+j-2`、`j-2`、`[]` 四次完整快照。
  - 同会话多任务：同一用例覆盖两任务并存与逐一结算；`signal-source.spec.ts:317-334` 额外覆盖跨会话隔离。
  - 缺少有效任务标识忽略：`signal-source.ts:224-225` 经 `textOf` 拒绝缺失、空串与非字符串；用例 `:336-357` 覆盖缺失、空串、数字、`null` 与无 `data` 的注册/结算且断言活跃集合不变。
  - 归属回退：`signal-source.ts:226` 以 `data.owner` 优先、缺失回退 `identity.sessionId`；用例 `:359-389` 分别覆盖缺失 owner 回退与显式 owner 覆盖。
  - 不可用清空且不抛错：`jobsAvailable` 在订阅 `session/event` 失败时为 false，`subscribe` 立即投递 `{ type: 'jobs', available: false }`（`:251,257`），`snapshot()` 返回 `jobsAvailable: false`（`:264`）；用例 `:409-424` 断言订阅方收到不可用信号、快照标记不可用且不抛错。
- **需求一致性**：需求 3.3（后台任务全部结束才可发提醒）由完整活跃集合而非计数承载，逐一结算不会因计数漂移提前清空；需求 3.10（按 jobId 排除超时）由稳定 jobId 集合与结算未登记任务时保留他项承载（用例 `:391-407`）；需求 8.2（后台信息不可用不额外等待）由 `available:false` 信号与快照标记承载，消费端清空与重判归 8.3。
- **设计一致性**：实现对应 design.md:412,428-444,772,787,812；内部状态按 owner 保存 `Set<jobId>`，`job/registered` 加入、`job/settled` 移除，缺有效 `jobId` 忽略，owner 缺失回退事件会话，变化时发布完整 `jobIds`；不可用态仅携带 `available:false`；未引入标题、超时或引擎状态机逻辑。
- **边界审计**：改动面仅 `HostSignalSource` 源码与对应单测；未改 `shared/reminder-types.ts`、`reminder-engine.ts`、`host/index.ts`、客户端或 `tasks.md`。未把 8.3 的超时排除/后稳定期或 8.4 的标题读取推入信号源，无新的跨边界依赖或共享所有权。
- **测试质量**：断言精确比较信号数组，能检出旧计数形状、漏发完整集合、错误会话归属、缺失 id 未忽略与不可用信号缺失；移除实现或退回计数实现都会使新增/同步用例变红。非阻塞建议：可补一条同 `jobId` 重复注册/重复结算的幂等用例，当前由 `Set` 实现保证且既有用例已证明按 id 而非计数增删。
- **错误处理与清理**：订阅抛错由 `connect` 捕获并降级，监听器抛错由 `deliver` 逐个捕获；`dispose()` 置位、清监听器、清 `activeJobs` 并逆序释放订阅。`publish` 遍历监听器副本且事件间无共享可变快照，单线程下重入不会污染已发布集合。
- **非阻塞说明**：`applyJob` 对结算未登记任务或重复注册也会发布当前完整集合（`signal-source.spec.ts:391-407` 对此显式断言）。这是「完整集合快照」的超集，不破坏状态且不违反任务约束；按 jobId 的超时幂等由 8.3 消费端保证。
