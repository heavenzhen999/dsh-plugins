---
STATUS: READY_FOR_REVIEW
TASK: 9.4
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.4.log
---

# 任务 9.4 实现报告：集成回归：当前会话提示音、标题与等待时序

## 变更摘要

- 仅修改 `packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（10 → 21 例，新增 11 例），未改生产源码、tasks.md、其他测试或仓库配置，未提交。
- 测试辅助扩展：
  - `makeHost` 支持可选的 `sessions` / `sessionTitle` 宿主服务，经 `ctx.get(name)` 暴露，供真实组合根与标题查询读取；新增 `applyHost`、`makeTitleServices`（可指定原始标题、模拟会话查找或标题读取抛错，并记录调用次数）、`titleLookupOf`（复用真实 `createSessionTitleLookup`）、`subagentStatus`、`emitJob`。
  - `composeRuntime` 支持可选 `resolveSessionTitle`，用于原生通知回退的同进程真实组件装配；既有调用保持不变。
- 新增「端到端：当前会话完成时的提示音与标题通知」5 例：通过真实宿主组合根、事件流路由、真实播放桥与通知桥（当前页面同时打开两条角色连接），覆盖有标题（含换行/空白规范化）、标题服务缺失、空标题、标题读取抛错、会话查找抛错。每例断言当前查看的主会话完成时声音帧照常播放且只响一次、客户端通知标题位固定为 `DeepSeek Harness`、正文为对应标题模板或固定文案回落、标题只读取一次（会话查找抛错时不继续读标题）、推进 5 秒后无重复声音/通知。
- 新增「端到端：宿主标题到原生通知回退」2 例：无 `notify` 连接时用真实 `createSessionTitleLookup` + `createSystemNotifier` + `createNativeNotifier`（Electron 替身）与真实播放集线器/路由/播放桥，断言原生通知携带规范化标题正文、标题读取抛错时回落固定文案且不外抛；同时断言声音照常、点击导航回 `main-1`、无重复投递。
- 新增「端到端：等待后稳定期、唤醒取消与超时后新任务」4 例：全部走真实宿主组合根并注入 `agent/status`、子代理状态与 `session/event` 的后台任务注册/结算，配合假时钟：
  1. 子代理运行中主会话结束 → 初始树稳定窗口后进入等待；子代理结束后 1199ms 仍无输出，满 1200ms（`POST_WAIT_SETTLE_MS`）只发一次声音与带标题通知。
  2. 后稳定期第 600ms 主会话唤醒 → 本轮取消且越过原到期点无提醒；再次空闲经初始树稳定窗口 1199/1200ms 边界后只提醒一次。
  3. 后台任务注册后主会话结束 → 任务未结算期间保持静默；结算后 1199ms 无输出，满 1200ms 只发一次带标题完成提醒。
  4. 任务 1 超时 30 秒进入后稳定期；窗口内第 400ms 注册任务 2 不重置倒计时、到期重判仍回等待且不发提醒；任务 2 结算后经 1199/1200ms 边界只发一次带标题提醒；随后结算已超时任务 1 并再推进 30 秒不再产生声音/通知。
- 所有新增用例在 `finally` 中关闭页面连接并卸载/释放运行时，清理后断言 `vi.getTimerCount() === 0`，覆盖无泄漏计时器/订阅与不重复提醒。

## 证据明细

- RED 验证（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-9.4-red.log`）：
  - 8.1–9.3 生产实现已在本任务开工前落地，目标工作树直接运行新用例为绿（首次运行 1 个测试自身断言写错——`sessions.get` 抛错时不应调用 `sessionTitle.get`，修正后 21/21 通过，非生产缺陷）。
  - 为确认新用例能抓住真实缺口，在临时 worktree 中用同一测试文件验证：
    - 标题接线缺口（基线 commit `0cfd9be`，8.4 后、9.1/9.2/9.3 前）：`Tests 10 failed | 11 passed (21)`，`TITLE_RED_RC=1`；标题存在时通知正文仍为固定文案且标题查询未被调用，等待用例同样因标题正文缺失失败。
    - 等待时序/任务等待缺口（当前 HEAD 临时 worktree 中将 `reminder-engine.ts` 换为 8.3 前 `5923bae` 版本）：`Tests 4 failed | 17 passed (21)`，`WAIT_RED_RC=1`；4 个等待用例在后稳定期到期前（1199ms 处）就收到完成提醒或未等待后台任务。
  - 两个临时 worktree 已删除，未改动目标工作树生产源码。
- 单文件验证：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/routes/host-playback-notification.spec.ts --maxWorkers=1` → `Test Files 1 passed (1)`、`Tests 21 passed (21)`，`SINGLE_SPEC_RC=0`。
- 全包测试：`pnpm -C packages/dsh-session-notification test` → `Test Files 25 passed (25)`、`Tests 548 passed (548)`（9.3 后 537 例 + 本任务 11 例），`FULL_TEST_RC=0`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TYPECHECK_RC=0`。
- oxlint：`pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts` → `Found 0 warnings and 0 errors.`，`OXLINT_RC=0`。
- 需求对照：
  - 2.6：当前正在查看的主会话（当前页同时持有真实播放桥与通知桥）完成时同时播放提示音并按配置投递通知；标题存在/缺失/空值/读取抛错/会话查找抛错各例均断言声音照常且仅一次。
  - 3.7 / 3.8：子代理或后台任务解除后 1199ms 无输出、满 1200ms 仅提醒一次，后台超时同样经后稳定期。
  - 3.9：后稳定期内主会话唤醒取消本轮，再次空闲重新走稳定窗口后只提醒一次。
  - 3.10：后台超时后记录任务 1，超时后新注册任务 2 仍被等待；任务 2 结算/超时后仅再提醒一次，已超时任务不产生重复提醒。
  - 5.8 / 5.9：标题存在时宿主组合根的 notify 帧经客户端通知桥生成带规范化标题的正文；标题服务缺失、空标题、会话查找或标题读取抛错时回落固定文案仍投递客户端通知与原生通知，不阻断声音。
  - 5.10：标题路径只影响通知正文，所有标题存在/异常场景中 play 帧与声音记录不受影响且只响一次。
  - 5.11：通知标题位固定为 `DeepSeek Harness`，正文仅由固定模板与规范化会话标题构成，未包含消息正文或凭据；断言按字面正文精确匹配。
- 设计对照：覆盖 Testing Strategy「集成测试」中的标题端到端与等待端到端两条（主会话结束 → 子代理结束 → 主会话唤醒；后台超时只发一次、超时后新任务仍被等待）。跨层装配沿用现有集成测试架构：宿主组合根、事件流路由、判定引擎、分派器、系统通知通道、播放桥与通知桥均为真实组件，仅 HTTP 长连接与浏览器通知/Electron 构造面以内存替身替换；`notify` 帧经真实路由写入内存连接后回灌真实通知桥，再由通知桥构造通知。原生回退因真实组合根的原生平台探测依赖运行平台，改用同进程真实 `createSessionTitleLookup`、`createSystemNotifier`、`createNativeNotifier` 与真实播放链装配覆盖，属现有测试架构无法注入平台替身时的同进程真实组件覆盖。
- CONCERNS：无生产实现缺陷暴露；未运行 `pnpm check:all`（任务未要求，留待 10.1）。跨浏览器/Electron 宿主进程的真实 UI 通知展示仍由 E2E/UI 层与 10.1 校验，本任务按现有测试架构在同进程覆盖到通知输出与客户端通知桥展示。
