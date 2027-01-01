---
STATUS: APPROVED
TASK: 8.3
RC: 0
EVIDENCE: task-back/review-8.3.log
---

## 评审结论

任务 8.3（等待解除后重开稳定期并按任务排除超时，边界 `ReminderEngine`）在边界内实现且符合规格。真实 `git diff` 仅改 `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`（+87/-17）与 `tests/host/behaviors/reminder-engine.spec.ts`（+332/-29）；`shared/reminder-types.ts`、信号源、宿主装配、客户端与 `tasks.md` 均未改动，工作区无提交。所有验证命令实测通过，未发现阻塞问题，结论 APPROVED。

## 机械检查（2027-01-01 复跑，明细见 `task-back/review-8.3.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 引擎单测 | `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/reminder-engine.spec.ts --maxWorkers=1` | RC=0，1 文件 / 74 用例全过 |
| 包全量测试 | `pnpm -C packages/dsh-session-notification test` | RC=0，24 文件 / 481 用例全过 |
| 包 typecheck | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 边界 lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <两个改动文件>` | RC=0，0 warning / 0 error |
| 宿主规则门禁 | `node scripts/check/r-host/index.mjs` | RC=0（扫描 6 项通过） |
| diff 空白检查 | `git diff --check` | RC=0 |
| 占位标记 | 两个改动文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 |
| 密钥模式 | 两个改动文件 grep 凭据类词 | 0 命中 |

## RED 阶段证据

`task-back/impl-8.3-red.log` 显示实现前运行单文件测试为 `RED_VITEST_RC=1`、`21 failed | 53 passed (74)`。失败项均为行为断言失败：旧实现等待条件清空即发声、旧 jobs 计数形状与 `jobIds` 集合不符、配置变更立即发出、缺少 1200ms 后稳定期与超时任务排除；无导入或语法错误。失败清单与任务验收项对应，RED 证据有效。

## 判断检查

- **验收标准覆盖**（tasks.md 8.3）：
  - 初始 250/1200ms 稳定窗口未改变：`armSettle` 仍按 `waitsSubagents && hasDescendant` 选 `TREE_SETTLE_MS`/`SETTLE_MS`；既有 `249/250` 与 `1199/1200` 窗口用例保持通过。
  - 最后等待条件解除进入固定 1200ms 后稳定期：`reconcileWaiting`（`reminder-engine.ts:435-449`）在无子 Agent 且无未超时后台任务时调用 `armPostWaitSettle`（`:396-409`），入口只清稳定/后台计时、置 `settleOrigin='postWait'`，不清空 `timedOutJobIds`；配置关闭等待条件同样经 `reconcileWaiting` 进入该路径。
  - 后稳定期内主会话重新运行取消本轮、后代/新任务不重置倒计时：主会话根运行经 `applyRootActivity` → `resetCandidate` 清计时并回到 idle（`:484-500`）；后代 `activity` 与新 `jobs` 仅走 `reconcileWaiting`，因 `phase !== 'waiting'` 直接返回，不触碰后稳定期计时器。
  - 到期重判：`expirePostWait`（`:412-432`）现取配置，按当前 `descendantRunning` 与不在 `timedOutJobIds` 中的活跃 jobId 重判；任一成立回 `waiting` 并按需重新布防后台计时，否则 `emitCompleted` 一次；`settleOrigin` 与状态身份在计时回调与 `tick` 双路径校验。
  - 后台 30 秒超时：`expireBackground`（`:361-368`）把当时该根全部活跃 jobId 记入 `timedOutJobIds`，且 `hasUntimedOutJobs` 过滤已超时 ID；无子 Agent 时走 `armPostWaitSettle`，有子 Agent 时保持 `waiting`，待其结束后再进入 1200ms；超时后新 jobId 不在集合中，仍构成等待条件并可再次触发 30 秒超时。
  - jobs 不可用按无后台任务：`ingestJobs` 不可用时清空 `activeJobs` 并置 `jobsAvailable=false`；`rootActiveJobIds` 在不可用时返回空数组，`reconcileAll` 推动进入后稳定期。
  - 超时集合生命周期：`resetCandidate` 与 `createRootState` 初始化空集合，`emitCompleted` 经 `resetCandidate` 清空，下一次主会话运行开启新候选；后稳定期入口不复用会清空集合的重置路径。
- **需求一致性**：需求 3.3、3.4、3.7、3.8、3.9、3.10 的可观察行为均由上述状态迁移与用例承载。
- **设计一致性**：实现对应 design.md 的「完成与等待状态机」、`ReminderEngine` Responsibilities & Constraints/Contracts/Implementation Notes、Data Models 的 `CompletionCandidate`/`ActiveJobSet`/`timedOutJobIds`、Error Handling 与 Testing Strategy；对外 `ReminderEngine` 接口不变，计时全走注入 `TimerPort`，无直接全局定时器。
- **边界审计**：改动面仅 `ReminderEngine` 源码与对应单测；未把标题读取、系统通知、信号源或宿主装配逻辑拉入本边界，无新增跨边界依赖或共享所有权；`POST_WAIT_SETTLE_MS` 与 jobs 信号 `jobIds` 形状均为上游既有契约。
- **测试质量**：新增 11 例并同步改写旧断言，覆盖 1199/1200ms 边界、后稳定期内主会话唤醒取消、后代/新后台任务不重置倒计时且到期回 waiting、稳定期内配置变更不重启计时且到期按新配置重判、后台超时只发一次与已超时任务不重入等待、超时有子 Agent 保持 waiting、超时后新 jobId 触发再次等待（结束与再超时两路）、jobs 转不可用进入后稳定期、新候选清空超时集合。断言均通过公开接口与伪计时器验证；退回旧实现会令相关用例失败，无搭架子用例。
- **错误处理与清理**：`ingest`/`handleConfigChange` 异常捕获不外抛；`configOf` 读取异常回落默认值；`dispose` 清空所有计时器、挂起、根、会话与活跃任务集合；`tick` 与计时器回调均按阶段、状态身份与 `settleOrigin` 防旧计时器误触发。
- **非阻塞说明**：`expireSettle` 与 `expirePostWait` 的到期重判段存在少量重复代码；两处因阶段来源校验不同而分开，当前改动量小、行为清晰，不构成接受前必须整改的问题。
