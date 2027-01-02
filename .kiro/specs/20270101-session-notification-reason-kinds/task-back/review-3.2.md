---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## 变更摘要

- 边界内：`git diff --stat` 恰为 4 个允许文档（README 中英、内部契约、limits），+20/−14；`src/**`、`tests/**`、`tasks.md`、`package.json`、`assets/**` 零改动。
- 中英 README 事实对齐实现：完成提醒、系统提醒两处口径改为「成功 / 出错 / 被阻塞发完成提醒，被中止静默」，并补「标题固定、正文按原因固定、无会话内容」，四句与 `NOTIFICATION_OUTCOME_BODIES` 逐字一致。
- 内部契约补全五件事实：信号源归一（`blocked` + 其余兜底 `unknown`，只读 `reason.kind`）、引擎消费主会话最近原因并在根重入/读取后清除、挂起在 `aborted` / `error` / `blocked` 收敛、`notify` 帧可选原因、共享 `notificationBodyOf` 固定正文与原生端口同一解析。
- limits 删除「宿主状态不含结束原因」，改为四类归类 + `unknown` 按完成处理、不读宿主未读/失败投影、旧客户端混版忽略原因不丢通知、不接 TTS 与语音不按原因区分。
- 旧口径与绝对路径零残留：4 文件中「不论成败 / regardless of success / 不含结束原因 / 仅中止 / `/Users/` / `/home/` / `/Applications/`」全 `(none)`；占位标记与密钥模式 `(none)`。
- 门禁独立复核：`check/r-docs` `RC=0`（12 项）、`check/r-repo` `RC=0`（6 项），全文落 `task-back/review-3.2.log`。

## 证据明细

### 机械检查

- 测试：本任务为 `_Boundary: Documentation_`，工作区无 `src/**` / `tests/**` 改动，沿用本 feature 落盘证据 `task-back/impl-3.1.log`「Tests 519 passed (519)」（产生于最后一次代码提交 `27a3d0e` 之后，按要求不重跑）。
- TBD/TODO/FIXME/HACK/XXX（4 文件）：`(none)`。
- 密钥/凭据模式（4 文件）：`(none)`。
- 静态检查：文档面无 oxfmt 管辖——`.oxfmtrc.json` 的 `ignorePatterns` 含 `docs/**` 与 `README*.md`，四文件全被排除，`RC=2` 属预期，无格式面改动需求。
- 边界：`WITHIN`（4 文件 = 派发允许清单；`git status --porcelain` 另只有回执/日志未跟踪项）。
- 边界审计：`CLEAN`——文档只记既有判定链事实，未把判定推向下游、未新增组件或依赖描述、未引入跨边界协作叙述。
- RED phase：`N/A`（文档类任务，无行为断言）。

### 事实逐条核对（文档 ↔ 实现）

- 四类归类与兜底：`signal-source.ts:69-73` `turnEndReasonOf` 只读 `reason.kind`，四值原样、其余/缺失/非对象 → `unknown` ⇒ 契约 L22 与 limits L14 一致，且文档未出现「读取取消防因 / 错误详情」类越界描述。
- 按原因完成提醒：`reminder-engine.ts:339-347` `emitCompleted` 取原因后 `aborted` 直接 return（无声音、无通知、无补发），其余走 `emitDecision('completed', …, reason)` ⇒ 两份 README 与契约 L18 / L24、limits L14 一致。
- 最近一次原因与清除：`:277-283` 每条记录覆写 `lastTurnKind`；`:331-337` `takeTurnKind` 读取即清除、默认 `unknown`；`:454-466` 仅根自身重入 `running` 时清空上段原因（`ingestActivity` 只在 `rootId === signal.sessionId` 时调 `applyRootActivity`）⇒ 契约 L24 三段描述与 Main 段事实成立。
- 挂起收敛：`:269-283` `retiresPending` = `aborted|error|blocked`，`completed|unknown` 不清 ⇒ 契约 L25、limits L14 一致。
- 帧契约与兼容：`reminder-types.ts:56-58` `notify` 的 `reason?`；`dispatcher.ts:146-155` 仅 `notify` 带原因、`play` 不带；`notification-bridge.ts:92-97` 用 `TURN_END_KINDS` 白名单、非法/缺失只丢字段；旧客户端（`8942881^` 版 `parseNotifyFrame`）只校验必需字段 ⇒ limits L16「忽略原因、不丢通知、旧完成文案」成立。
- 固定正文单一真源：`reminder-types.ts:91-108` 三句与回退规则；`notification-bridge.ts:148` 与 `system-notifier.ts:158-192`（`defaultText` → `notificationBodyOf`，`notify({ sessionId, kind, reason? })`）同源 ⇒ 契约 L27 / L28、README 两句、limits L14 一致。
- 不读宿主投影：`grep -rn "completionUnread|completionFailed|sessionStatus" packages/dsh-session-notification/src/` 无命中 ⇒ limits L15、契约 L29 成立（字段名出处见 `research.md:10,66,69`，非自造）。
- 不接 TTS / 无新素材：`4604fab..HEAD` 文件面无 `package.json`、`assets/**`、配置字段变更 ⇒ limits L17 与 README「九项配置」不变成立。

### 一致性与不越界

- 中英 README 事实一一对应（开篇与「三类事件」「系统提醒」三处）；英文未抄中文字面文案，但「按原因固定正文、中止不发、正文不含会话内容/路径/凭据」四件事实齐备，不构成口径差异。
- 无关段未动：diff 只落在原因相关句段，`play` 帧、等待策略、静音时段、重复提醒、点击跳转等既有描述原样保留；limits 其余 9 条限制未被改写。
- 未改 `tasks.md`、未提交、未新增配置文件；文档内无本机绝对路径。

### 发现（非阻塞）

1. `Suggestion`：`docs/projects/internal-contracts/session-notification.md:12` 的共享真源清单列出 `NOTIFICATION_OUTCOME_BODIES` / `notificationBodyOf`，但未列仍在使用中的 `NOTIFICATION_BODIES`（提问 / 授权正文）；L27 已说明这两类正文不变，事实无冲突，补上名字可让清单与导出面 1:1。
2. `FYI`：`docs/limits/session-notification.md:14` 把「四类归类 / 按原因正文 / 挂起收敛」三件事并入一条，定位略费力，但与本文件其余条目同等密度，属既有风格，不要求改。
3. `FYI`：回执 `task-back/impl-3.2.md:19` 称「日志与回执按 `*.log` 规则未跟踪」，实际 `*.log` 被 `.gitignore:12` 忽略、`impl-3.2.md` 只是尚未 `git add`（`git check-ignore` 对后者返回 1）。仅为措辞精度，不影响本任务结论。
