---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 仅在装配级 spec 内新增真实信号源装配（`createHostSignalSource` → 引擎 → 分派器 → 事件流路由 → 播放/通知桥）与 5 个 describe、14 条用例，生产源码零改动。
- 覆盖原因从宿主 `session/event` `turn/end` 到客户端正文与原生正文：成功/出错/阻塞/其他/缺原因四类正文、`notify.reason`、`play` 帧保持旧形状。
- 中止停稳不产生任何帧与原生通知且不补发，下一段原因不继承。
- 挂起重复在出错/阻塞/中止时停止，成功/其他不清除；等待子 Agent 与后台任务期间不提前提醒，结束按主会话原因发出。
- 兼容降级：缺原因旧帧、非法原因值、只认旧形状的消费路径都不丢通知并回退完成文案。
- 宿主 `completionUnread` / `completionFailed` 只读校验（前后原样），静音时段、完成开关、系统提醒开关、多页面单播与 occurrenceId 去重不回归。
- 收紧 `makeHost` 支持注入宿主服务（会话目录），供只读投影与首帧快照用例使用；既有 10 条用例行为不变。

## 证据明细

- 改动文件：`packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（+510/−5），未触碰 `src/**`、未改 tasks.md、未提交。
- 新增用例清单（describe / it）：
  - 原因链路：宿主回合结束到客户端与原生通知 —— 四类原因+缺原因的客户端正文与播放次数；`notify.reason` 序列与 `play` 帧键集合；无页面时原生回退正文与固定标题；中止静默（帧/浏览器通知/原生通知均为空）且下一段只提醒一次。
  - 挂起重复提醒按终态原因收敛 —— 出错/阻塞/中止后不再重复；成功/其他原因继续按 5 分钟节拍重复。
  - 兼容降级 —— 缺原因旧帧仍显示「会话已完成」；带 `reason:error` 的新帧经旧消费路径显示旧完成文案、经新客户端显示「会话出错」；`reason:'interrupted'` 只忽略该字段不丢帧。
  - 原因链路不触碰宿主状态投影与既有门禁 —— 会话对象 `completionUnread`/`completionFailed` 前后恒等；静音时段、`completed.enabled=false`、`systemNotification=false` 三条门禁；等待子 Agent（`TREE_SETTLE_MS`）与等待后台任务（`job/registered` → `job/settled`）；两页面单播 + `hub.send` 同 `occurrenceId` 两次只弹一条。
- 验证命令与结果（全文见 `task-back/impl-3.1-focused.log`、`task-back/impl-3.1.log`）：
  - 聚焦装配级 spec：`RC=0`，`Tests 24 passed (24)`、`Test Files 1 passed`。
  - 包全量：`pnpm -C packages/dsh-session-notification test` → `RC=0`，`Tests 519 passed (519)`、`Test Files 24 passed`，失败 0 条。
  - 包类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`。
  - 格式：`pnpm exec oxfmt --check <改动文件>` → 干净（`All matched files use the correct format.`）。
  - `git status --porcelain` 仅一行 ` M packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（task-back 日志被 `*.log` 忽略）。
- 红相证据：首跑 23 条用例中 2 条失败（`notify` 第 5 帧原因期望、原生回退前置条件），逐条对照 design.md 后确认是用例期望错误而非实现缺陷，按契约改用例而非改实现；失败原文与判读见 `task-back/impl-3.1.log` 的「RED（首跑，生产源码未改）」节。
