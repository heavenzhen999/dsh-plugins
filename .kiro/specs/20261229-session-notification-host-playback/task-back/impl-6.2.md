# impl-6.2 验证多页面、无页面与通知点击路径

## 任务与边界

- 任务：`tasks.md` 6.2（Integration test）；边界 `_Boundary: Integration test`，依赖 4.3、6.1。
- 生产改动：**无**。任务为验证类，新增集成测试，不改 `src/`，不改 `tasks.md`，不提交。
- 新增文件：`packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（10 条用例）。
- 位置：`tests/integration/` 不在 `.repo-lint.yaml` 布局表允许集，`check:repo` 因此新增红；按 `R-TEST-IMPORT-FACE`（跨多面 spec 落入任一面目录即合法）改放镜像目录 `tests/host/routes/`，用例与断言未改。

## Task Brief

- 验收标准（可观察行为）：
  1. 两个客户端页面同时连着播放通道时，一次提醒只响一声；页面关闭后事件由剩余页面接住，仍只响一声。
  2. 播放帧与通知帧各按角色投递：只开播放连接的页面不弹通知。
  3. 页面全部关闭后，系统提醒走宿主原生通知通道；点击通知把对应 `sessionId` 交给导航端口。
  4. 会话不存在（返回 false）、导航抛错、导航返回拒绝的 Promise 时，点击被忽略且不抛错。
  5. 宿主没有任何原生通知能力时，声音照常播放且不抛错；播放实现抛错时系统通知照常送达。
  6. 无页面且系统提醒关闭时不投递任何系统通知，也不抛错。
- 完成定义：新增 spec 覆盖上述行为；全包测试、typecheck、`r-test` 门禁全绿；证据落盘。
- 设计约束（`design.md` 对应节）：
  - 播放与通知时序：`play` 帧只投给一条 `role=play` 连接，`notify` 帧只投给一条 `role=notify` 连接，同角色多连接任选其一，不串投、不缓存、不重放。
  - `SystemNotifier` 通道优先级：`role=notify` 客户端优先 → 宿主原生 `NativeNotifierPort` 回退 → 能力缺失静默（`isAvailable()` 为 false）。
  - 通知点击：客户端路径注入 `openSession`，宿主原生路径注入 `NavigationPort`；会话不存在或导航失败忽略、不报错。
  - 测试策略：集成测试用真实组件，只有 HTTP 长连接与平台通知以内存替身替换；`TimerPort` 可注入、不依赖真实 30 秒等待。
- 验证方式：`pnpm -C packages/dsh-session-notification test`、`pnpm -C packages/dsh-session-notification typecheck`、`node scripts/check/r-test/index.mjs`。

## 用例清单（10 条）

真实组件：组合根 `src/host/index.ts`（组 A）、`createPlaybackHub`、`createEventsHandler`（真实 SSE 路由，含信任围栏与 role 白名单）、`createReminderEngine`、`createReminderDispatcher`、`createSystemNotifier`、`createNativeNotifier`、`createPlaybackBridge`、`createNotificationBridge`。

替身只有三处：HTTP 长连接（路由写出的 SSE 块回灌给桥的连接，等价浏览器 `EventSource`）、平台通知构造面（Electron `Notification` 替身，记录展示与点击）、Web Audio 播放实现（`play` 回调，node 环境无音频设备）。

组 A「多页面同时在线」（经组合根 `apply`，两个页面各开 play / notify 两条真实连接）：

1. 两个页面同时在线时，一次完成提醒只在第一个页面响一次，且只弹一条通知；点击该通知把 `sessionId` 交给 `openSession`。
2. 先到页面关闭后，下一次完成提醒由剩余页面接收，仍然只响一次（总响声数 2，页面各 1）。
3. 播放帧与通知帧按角色投递：只开播放连接的页面不弹通知，只开通知连接的页面不出声。

组 B「页面全部关闭后的系统提醒」（真实引擎 → 分派器 → 系统通知通道 → 原生端口）：

4. 有页面时通知走客户端通知桥；页面关闭后同一完成提醒改走宿主原生通知（Electron 替身被构造并 `show()`，正文为固定模板）。
5. 点击原生通知时导航端口收到 `main-1`。
6. 会话已不存在（导航返回 false）时点击被忽略且不抛错。
7. 导航抛错、导航返回拒绝的 Promise 时点击被忽略，且不产生未处理拒绝。

组 C「降级路径」：

8. 宿主无任何原生通知能力（`createNativeNotifier` 平台桥探测不到命令、无 Electron）时 `isAvailable()` 为 false；完成提醒照常播放声音，平台命令未被调用，不抛错。
9. 播放实现抛错时不外抛，系统通知照常送达。

组 D「无页面且系统提醒关闭」：

10. 无页面、`systemNotification=false` 时既不投递原生通知，也不抛错。

## 测试先行与敏感性证据

本任务无生产实现，先写测试、首跑即绿（10/10，`task-back/impl-6.2-red.log`）。为证明用例不是空壳，对生产行为做了两次临时变异（跑完即 `git checkout` 还原，工作区无残留）：

| 变异 | 改动点 | 结果 |
| --- | --- | --- |
| 单播改成同角色广播 | `dispatcher.ts` 的 `send` 投给该角色全部连接 | 失败 2 条：用例 1、2（`2 failed / 8 passed`，`task-back/impl-6.2-mutation1.log`） |
| 去掉原生回退 | `system-notifier.ts` 客户端未投递时不再走原生端口 | 失败 4 条：用例 4、5、6、7（`4 failed / 6 passed`，`task-back/impl-6.2-mutation2.log`） |

即：多页面单响由集线器单播守住，无页面系统提醒与点击跳转由「客户端优先、原生回退」守住。

## 验证结果（证据落盘）

日志：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-6.2.log`

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification test` | RC=0，24 个测试文件 / 445 条用例全通过（含本任务 10 条） |
| `pnpm -C packages/dsh-session-notification typecheck` | RC=0，无 TS 报错 |
| `node scripts/check/r-test/index.mjs` | RC=0，`check:test 通过（扫描 5 项）` |
| `pnpm check:repo` | RC=1，唯一红为既有 `.research: R-REPO-LAYOUT`（本任务未新增条目） |
| `pnpm exec oxfmt --check packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts` | RC=0 |

## 需求与设计对照

- 需求：1.1（用例 1–3）、1.2（用例 4）、1.3（用例 10）、5.4（用例 3、4：有页面用浏览器通知、无页面用宿主原生）、5.6（用例 1、5、6、7）、5.7（用例 4）、8.3（用例 9）、8.4（用例 8）。
- 设计：`System Flows` 的「播放与通知时序」「完成与等待状态机」（用例 4–10 经真实引擎与稳定窗口推进）、`PlaybackHub` 与 `host/routes/events.ts`（用例 1–3）、`SystemNotifier`（用例 4–10）、`PlaybackBridge` / `NotificationBridge`（全部用例）、`Error Handling`（用例 6–10）、`Testing Strategy` 的「集成测试」与「E2E/UI 测试」等价面。

## 注意（CONCERNS）

- 断言的是「客户端/原生两个通道里实际发生的投递与点击」，未断言通知中心里肉眼可见的样式；声音以注入的 `play` 回调记录（node 环境无 Web Audio），真实音频链路由既有 `sounds.spec.ts` 覆盖。
- 平台命令桥（`osascript` / `notify-send` / PowerShell）在用例 8 以「探测不到命令」形态出现，只验证降级；命令模板本身仍由 `system-notifier.spec.ts` 覆盖，本任务未在真实 GUI 环境点验系统通知外观。
- `apply` 组合根内的原生端口按平台真实探测装配，因此「原生可投递」与「无原生能力」两条分支在集成层分别经注入端口与平台覆盖构造，未改动组合根签名。
