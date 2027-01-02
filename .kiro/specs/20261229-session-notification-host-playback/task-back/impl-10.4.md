---
STATUS: READY_FOR_REVIEW
TASK: 10.4
RC: 0
EVIDENCE: task-back/manual-verify-10.4.md
---

## 变更摘要

- **运行时人工核对**（隔离 `DSH_HOME` + 真实 `dsh 0.4.0-rc.2` web profile + headed Chrome 159 + 可编程 mock LLM）：执行 `feat-go.md` §4 的 8 条真实浏览器/界面交互面，并真实触发后台 `bash` 等待与 `subagent` 等待两条时序链；完整观测与限制见 `task-back/manual-verify-10.4.md`。
- **修复人工核对发现的缺陷（需求 5.6）**：`packages/dsh-session-notification/src/client/index.ts` 的 `sessionOpenerOf` 把通知点击交给不存在的 `ctx.get('sessions').open`，可选链使点击静默失效；改为运行时的视图导航 `ctx.get('uiWorkspace').openSession(sessionId)`（`inject` 不新增，缺失时仍静默降级）。真实浏览器复测：点击前视图为「延迟标题会话」，点击后切回「人工核对会话」。
- **回归与降级登记**：`tests/client-inject.spec.ts` G14 改用 `uiWorkspace.openSession` 替身并断言点击调用；旧实现下该用例红（1 failed / 12 passed），恢复后绿（13/13）。`docs/standards/05-测试与能力降级.md` 新增 `session-notification-ui-workspace` 登记行，G14 加 `// degrade: session-notification-ui-workspace` 标记。
- **文档就地更正**：`docs/limits/session-notification.md`、`docs/projects/internal-contracts/session-notification.md` 中通知点击入口由 `ctx.get('sessions').open` 改为 `ctx.get('uiWorkspace').openSession`。
- **完成断言与任务簿记**：`task-back/feat-go.md` 由 `MANUAL_VERIFY_REQUIRED` 更新为 `FEATURE_GO`（观测面限制见报告 §5）；`tasks.md` 追加 10.4 任务并更新 `## 验证证据`；`spec.json` 的 `updated_at` 与 `evidence.manualVerify` 回写；新增本文件与 `manual-verify-10.4.md`。

## 验证摘要

- 包测试修复后：`pnpm -C packages/dsh-session-notification test` → 25 文件 / 548 用例全过；typecheck 通过；build 通过。
- 修复前红转绿：`vitest run tests/client-inject.spec.ts` 旧实现 1 failed / 12 passed，新实现 13 passed。
- 全量门禁与日志：`task-back/check-all-10.4.log`（最终树上的 `pnpm check:all`，见 `tasks.md` 验证证据节）。
- 人工核对面结果：设置页 9 字段/保存/重载/即时开关/静音时段校验通过；双页单响单通知通过；关闭全部页面后原生 `osascript` 命令真实执行（rc=0）；带标题与无标题固定文案均通过；拒绝通知权限后声音照常且无错误；当前查看会话完成仍响铃并通知通过；点击跳转在修复后通过。
- 等待时序：后台任务轮结束到通知 31,455 ms（250 + 30,000 + 1,200 + 5 ms），任务结算后无重复；新任务轮结束到通知 31,468 ms；子 Agent 结束后的父自动续跑轮结束到通知 1,202 ms；等待期间无提前提醒。
- 未在真实运行中单独构造的分支（后稳定期内重新运行取消、1199/1200 ms 边界、配置变更重判等）仍由既有注入计时器单测与集成测试覆盖，报告 §4.3 已列明。

## 观测面限制（详见 `manual-verify-10.4.md` §5）

- 声音只观测到真实 Web Audio 的 `AudioBufferSourceNode.start` 调用，未做声学可听性测量。
- 无页面时的 `osascript display notification` 观测到 rc=0 与固定模板/标题参数，未截屏通知中心横幅；该命令桥没有点击回跳能力，Electron 桌面通知点击未在本次 web profile 中实测。
- 浏览器通知点击调用的是真实 `Notification` 实例的 `onclick` 处理函数，未在 OS 横幅上做物理鼠标点击；会话不存在的点击分支由 G14 单测覆盖。
- 静音时段的运行时抑制未在真实时钟下等待验证（已保存并回读时段设置），由 `quiet-hours` 与引擎单测覆盖。

## 回写范围

- 生产代码：`packages/dsh-session-notification/src/client/index.ts`。
- 测试：`packages/dsh-session-notification/tests/client-inject.spec.ts`。
- 规则登记：`docs/standards/05-测试与能力降级.md`。
- 说明：`docs/limits/session-notification.md`、`docs/projects/internal-contracts/session-notification.md`。
- spec：`task-back/manual-verify-10.4.md`、`task-back/impl-10.4.md`、`task-back/feat-go.md`、`tasks.md`、`spec.json`。
- 未推送远端；未改动其它包；未提交 `.log` 文件（命中 `.gitignore`）。
