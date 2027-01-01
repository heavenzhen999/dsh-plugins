---
STATUS: READY_FOR_REVIEW
TASK: 9.5
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.5.log
---

# 任务 9.5 实现报告：说明与静态门禁收口

## 变更摘要

- `packages/dsh-session-notification/README.md`、`packages/dsh-session-notification/README.en.md`：
  - 就地改写完成提醒等待说明：初始稳定窗口 250 / 1200 毫秒保持不变；最后一个等待条件清空或后台任务超时后走 1200 毫秒稳定期；超时任务按 jobId 排除、不再触发等待或重复提醒，超时后新出现的后台任务仍等待；等待或稳定期内主会话重新运行取消本轮。
  - 补充系统通知标题语义：标题位固定 `DeepSeek Harness`，正文包含规范化会话标题（三类事件各有模板）；标题缺失、读取失败或无可用标题回落不含标题的固定文案；标题仅作用于通知通道，不影响声音触发与播放；通知不含消息正文或凭据。
  - 删除旧的「超时后按超时发出」「等待期间会话重新运行即取消」口径。
- `docs/projects/internal-contracts/session-notification.md`：
  - 更新共享线协议导出（`POST_WAIT_SETTLE_MS`、`notificationBody`、`notify.sessionTitle`、`HostSignal` 的 `jobIds`）。
  - 更新信号源按 `data.jobId` / `data.owner` 维护并发布完整活跃 `jobIds` 集合；标题读取由 `SessionTitleLookup` 独占。
  - 重写完成提醒契约：初始窗口、后稳定期与初始窗口互不替代、期内主会话根重跑取消、后代运行/新任务不重置计时、到期按当前配置与活跃 `jobIds` 重判、超时任务记入 `timedOutJobIds` 按 jobId 排除且超时后新任务仍等待、`emitCompleted` 清空集合。
  - 新增系统通知标题与回落契约：投递时经 `sessions.get` + `sessionTitle.get` 取标题、规范化/120 码点截断、固定标题位与三类带标题模板、无标题/异常回落固定文案、客户端与原生通道共享同一标题与正文，标题不进入 `ReminderDecision` 与声音路径。
  - 同步组合根注入标题查询、通知桥改用 `notificationBody`、源码与测试布局；删除旧「到期强制发出」「后代结束后发出」「等待期间任一会话重新运行取消」口径。
- `docs/limits/session-notification.md`：
  - 判定与播放契约补充通知标题位、正文模板、缺失回落、仅通知通道且不影响声音、不含消息正文或凭据。
  - 稳定窗口限制补充 1200 毫秒后稳定期与取消条件；后台等待上限改为超时进入后稳定期、按 jobId 排除已超时任务、超时后新任务仍等待、仍有子 Agent 时先等其结束。
  - 「同一段只发一次」的取消口径改为主会话重新运行；「依赖的非公开契约」新增会话标题服务的读取面、规范化与失效回落。
- `packages/dsh-session-notification/src/shared/reminder-types.ts`：仅更新 `BACKGROUND_WAIT_TIMEOUT_MS` 的常量注释为「到期把当时活跃任务记入已超时集合并进入后稳定期」，不改行为代码。
- 整改（独立评审 `review-9-5` 的 REJECTED 项）：
  - 对 4 个测试文件运行 `pnpm exec oxfmt` 仅做格式化（不改语义）：`packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts`、`packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts`、`packages/dsh-session-notification/tests/host/routes/host-entry.spec.ts`、`packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`。
  - 按 R-DOCS-TODO-FILE 就地规范 `docs/todo/20270101-session-notification-premature-completion.md`：首行改为 `# 已裁决：…`，第 2 行空行，第 3 行状态行与第 4 行 `> 类型：议题 ｜ 落点：…` 补齐；正文重组为恰 5 节（前四节为前因 / 现状 / 需要考虑的点 / 候选选项，第五节为裁决），原证据链、复现/验证手法、候选方案与用户决策记录全部保留，原跨节引用同步改为 §3。
- 边界：仅修改上述 6 份既有文档/注释、4 个测试文件（仅格式化）、待办登记档及本任务报告/日志；未改 `tasks.md`、CHANGELOG/历史记录段落、其它生产代码；无提交、无新增补丁段落。

## 证据明细

- 全包测试：`pnpm -C packages/dsh-session-notification test` → `Test Files 25 passed (25)`，`Tests 548 passed (548)`，RC=0。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- 文档门禁：`pnpm check:docs` → RC=0（整改后无违规）。
- 格式检查：`pnpm fmt:check` → RC=0（整改后无格式问题）。
- lint：`pnpm lint` → RC=0。
- 仓库静态门禁：`pnpm check:repo` → RC=0。
- 待办档正文保留核对：对比 `HEAD` 版本，除按要求替换的状态行外，原正文所有非空行均在新文件中保留；新增 2 行为类型行与裁决节说明，未删除原有证据、方案与决策内容。
- 变更自查：`git diff --stat` 为 10 files changed, 112 insertions(+), 108 deletions(-)；修改内容无本机绝对路径；目标文档中旧「强制发出」「超时后本轮不再等待」「任一会话重新运行即取消」等口径已清除。
- 需求对照：3.7 / 3.10 的后稳定期 1200 毫秒、初始 250 / 1200 毫秒不变、按 jobId 排除已超时任务与超时后新任务仍等待；5.8 / 5.9 / 5.11 的固定标题位、规范化会话标题正文、缺失/异常回落固定文案、仅通知通道且不影响声音、不携带消息正文或凭据。
- 设计对照：与 design.md 的 `File Structure Plan`、`ReminderProtocol`、`HostSignalSource`、`ReminderEngine`、`SessionTitleLookup`、`SystemNotifier`、`NotificationBridge` 及 `Testing Strategy` 表述一致。
- 完整日志见交付日志 `.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.5.log`（含全部整改与复跑命令输出及 RC）。

## CONCERNS

- 独立评审 `review-9-5` 指出的两项失败已整改并复验：`pnpm check:docs` 由 RC=1 变为 RC=0（R-DOCS-TODO-FILE 违规已按规范修复）；`pnpm fmt:check` 由 RC=1 变为 RC=0（4 个测试文件仅由 `oxfmt` 格式化）。
- 复核结果：`pnpm check:docs`、`pnpm fmt:check`、`pnpm -C packages/dsh-session-notification test`、`pnpm -C packages/dsh-session-notification typecheck`、`pnpm lint`、`pnpm check:repo` 全部 RC=0；无剩余阻断项。
