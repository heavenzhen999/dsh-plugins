---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- README 中英：完成提醒事实由「不论成败」改为成功 / 出错 / 被阻塞发完成提醒、中止静默；系统提醒段补「标题固定、正文按原因固定（成功 / 出错 / 被阻塞各一句）、无会话内容」。
- 内部契约：补 `TURN_END_KINDS` 与 `notificationBodyOf` / `NOTIFICATION_OUTCOME_BODIES`；信号源原因归一（`blocked` 新增、其余/缺失兜底 `unknown`、只读 `reason.kind`）；引擎消费主会话最近原因并在根重入/读取后清除；挂起在 `aborted` / `error` / `blocked` 收敛、其余不清；`notify` 帧可选 `reason`；原生端口可选原因走同一解析；不读写宿主未读/失败投影；事件表 `completed` 行同步。
- limits：删除「宿主状态不含结束原因」，改为只区分四类 + 其他兜底按完成处理、不读 `completionUnread` / `completionFailed`、旧客户端混版忽略原因不丢通知、不接 TTS 且语音不按原因区分、中止静默不补发、挂起在出错/阻塞/中止收敛。
- 仅改 4 个允许文档；未新增配置、未改 tasks.md / 源码 / 测试；文档内无本机绝对路径。

## 证据明细

- 日志 `task-back/impl-3.2.log`：四个文件 grep「不论成败 / regardless of success / 不含结束原因 / 只按三种类 / 仅中止清挂起 / `/Users/` / `/Applications/`」均 `(none)`。
- 门禁：`node scripts/check/r-docs/index.mjs` → `RC_DOCS=0`（check:docs 通过，扫描 12 项）；`node scripts/check/r-repo/index.mjs` → `RC_REPO=0`（check:repo 通过，扫描 6 项）。
- 格式：`pnpm exec oxfmt --check` 四文件 `RC_FMT=2`，原因是四者均落在 `.oxfmtrc.json` 的 `ignorePatterns`（`docs/**`、`README*.md`）内，输出「All matched files may have been excluded by ignore rules」；文档面不受 oxfmt 管辖，无格式改动需求。
- 事实核对（源码）：`src/shared/reminder-types.ts` 的 `TURN_END_KINDS` / `NOTIFICATION_OUTCOME_BODIES` / `notificationBodyOf`；`src/host/behaviors/signal-source.ts` 的 `turnEndReasonOf`（只读 `reason.kind`）；`src/host/behaviors/reminder-engine.ts` 的 `lastTurnKind`、`retiresPending`、读取后清除与 `aborted` 静默；`src/host/behaviors/dispatcher.ts` 的 `reason` 透传（`play` 帧不带）；`src/host/behaviors/system-notifier.ts` 的 `defaultText(kind, reason)` 与原生端口 `notify({ sessionId, kind, reason? })`；`src/client/behaviors/notification-bridge.ts` 的 `TURN_END_KINDS` 白名单解析与 `notificationBodyOf` 取正文。
- 改动面：`git status --porcelain` 仅 4 个允许文档（`packages/dsh-session-notification/README.md`、`README.en.md`、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md`）；日志与回执按 `*.log` 规则未跟踪。
