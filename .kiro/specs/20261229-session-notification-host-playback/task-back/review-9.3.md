---
STATUS: APPROVED
TASK: 9.3
RC: 0
EVIDENCE: task-back/review-9.3.log
---

## 审查依据

对照 `requirements.md` 需求 5 第 8、9、11 条（5.8/5.9/5.11）；`design.md` 的 `SessionTitleLookup`（含 Contracts 与 Implementation Notes）、`SystemNotifier`（Responsibilities/标题解析时机/文案与回落）、Host Integration（Modified Files 中 `host/index.ts`）、Data Contracts & Integration、Error Handling（标题不可用/宿主生命周期）、Testing Strategy（`host-entry.spec.ts` 装配测试与标题端到端条目）；`tasks.md` 任务 9.3 与 `_Boundary: Host composition_`。实际复阅：

- 真实 `git diff`：仅 `packages/dsh-session-notification/src/host/index.ts`（+4）与 `packages/dsh-session-notification/tests/host/routes/host-entry.spec.ts`（+166/-5）两文件改动；另有未跟踪的 `task-back/impl-9.3.md`。`tasks.md`、`session-title.ts`、`system-notifier.ts`、dispatcher、routes、客户端、共享协议均未改动。
- `host/index.ts` 完整阅读：`createSessionTitleLookup(ctx as unknown as SessionTitleLookupContext)` 在 `ctx.effect` 回调内、`createSystemNotifier` 之前创建；`resolveSessionTitle: (sessionId) => titleLookup.resolve(sessionId)` 注入通知通道；`inject` 仍为 `['webServer']`，未新增必需注入项；`ctx.effect` disposer 顺序未变（`reload` 置空 → 路由释放 → 信号停止 → engine/dispatcher/notifier/hub dispose），`createNativeNotifier({ navigation: createSessionNavigation() })` 与 `notifier.dispose()` 均保留。标题查询为无状态闭包，无订阅、无定时器、无写回，effect 释放后不持有外部资源。
- `session-title.ts`（8.4 产出，本轮未改）完整阅读：仅在 `resolve(sessionId)` 时经 `ctx.get('sessions').get(sessionId)` 与 `ctx.get('sessionTitle').get(session)` 读取，任一服务/方法缺失或抛错均返回 `undefined`，规范化后输出单行标题；不读消息正文或凭据。
- `system-notifier.ts`（9.1 产出，本轮未改）相关路径：`notify(frame)` 在 `disposed` 为真时直接返回，否则经 `resolveTitle` 调用注入的解析器一次（解析器抛错返回 `undefined`），仅标题存在时把 `sessionTitle` 写入 notify 帧或原生入参，缺失时保持原帧形状；原生通知 `dispose` 幂等。标题解析只位于通知路径，声音路径未触及。
- `host-entry.spec.ts` 完整阅读（251–546 行为存量用例，449–545 行为本任务新增 14 例）：`makeHost` 仅增加可选 `sessions`/`sessionTitle` 注入面；新增 `makeTitleServices`（记录 `sessions.get`/`sessionTitle.get` 次数、可模拟两处抛错）、`applyHost`、`EVENT_KINDS` 与 `EVENT_TRIGGERS`（完成经 running→idle→推进稳定窗；提问经 `tool/call` `ask_user_question`；授权经 `approval/asked`）。

## 机械检查结果（本轮独立复跑，日志见 `task-back/review-9.3.log`）

- 单文件：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/routes/host-entry.spec.ts --maxWorkers=1` → RC=0，1 file / 26 tests passed。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，25 files / 537 tests passed。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- oxlint（两改动文件，`--deny-warnings`）→ RC=0，0 warnings / 0 errors。
- `node scripts/check/r-host/index.mjs` → RC=0，`check:host通过（扫描 6 项）`。
- 占位标记（TBD/TODO/FIXME/HACK/XXX）：CLEAN（0 匹配）。
- 密钥/凭据模式：CLEAN（0 匹配）。
- 边界：WITHIN（仅 `host/index.ts` 与 `host-entry.spec.ts`；`task-back` 为报告产物）。
- 边界审计：CLEAN（无新增订阅、路由、effect 或跨边界隐藏依赖；组合根仅做装配接线）。
- RED 阶段：VERIFIED（`impl-9.3-red.log` 显示 `5 failed | 21 passed (26)`，失败为三类「有标题时通知帧携带规范化后的当前会话标题」、卸载后不再读取标题、二次装配只读取一次标题，均与缺失的标题注入直接相关）。

## 判断检查与发现

1. 真实性与需求一致性（完全满足）：生产装配把 `SessionTitleLookup.resolve` 注入 `SystemNotifier`，三类事件完成/提问/授权通知帧均带规范化后的当前会话标题（`修复\n登录流程` → `修复 登录流程`），且仅在投递时各读取一次（`getSession`/`getTitle` 各 1 次，装配后未投递前 0 次）；5.8 满足。服务缺席（无 `sessions`/`sessionTitle`）、`sessions.get` 抛错、`sessionTitle.get` 抛错三种条件下三类事件均仍产出 notify 帧、无 `sessionTitle` 字段、正文回落 `NOTIFICATION_BODIES[kind]`，5.9 满足。组合根只传递规范化标题，读取面限于 `sessions.get` 与 `sessionTitle.get().title`，5.11 满足。
2. 生命周期与释放（满足）：标题查询在 effect 内创建且无订阅/定时器；卸载后三类事件与推进 10 分钟均不再调用 `getSession`/`getTitle`、不再产出帧；二次装配后路由仍为 `[voice, events]` 两条、`session/event`/`agent/status`/`loader/volatile-update` 订阅各 1、一次完成通知仅读取标题一次。原生适配器与 `NavigationPort` 装配保留、`notifier.dispose()` 幂等并在 disposer 中调用。
3. 测试质量（满足）：14 个新用例均通过真实 `mod.apply` 装配 + fake 宿主 ctx，经组合根路由建立 SSE 连接并走真实信号源/引擎/分派器/通知通道链路断言；移除标题注入或解析器接线时「有标题」「卸载后」「二次装配」用例即失败（RED 已证实）。缺失/抛错两类回落在装配层以无 `sessionTitle` 字段 + `notificationBody` 回落固定文案断言；原生通知路径与标题解析失败不影响声音由 9.1 单测覆盖，端到端声音并行由 9.4 承接，与任务边界一致。
4. Suggestion（非阻塞）：`卸载后不再读取标题也不产出通知` 用例中「事件发射不再触达引擎」同时依赖 `makeHost.unload()` 清空监听集合与 `engine.dispose()`，因此它并不单独证明 `notifier.dispose()` 的守卫本身；该守卫由 `system-notifier.spec.ts` 的 dispose 用例覆盖，组合根装配层的可观察结果已成立。
5. FYI：`ctx as unknown as SessionTitleLookupContext` 与既有 `HostSignalSourceContext` 的结构投影写法一致，`resolve` 时经 `ctx.get` 懒读取，符合 design「从可选服务现取」约定。

## 结论

实现真实、完整，恰在 `Host composition` 边界内：标题能力在 effect 内创建并注入通知通道，缺席/失败回落固定文案且不阻断，卸载与二次装配无累积、无重复释放；所有指定验证命令本轮独立复跑 RC=0。未发现阻断项，接受任务 9.3。
