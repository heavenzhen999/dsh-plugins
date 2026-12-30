# 6.1 装配宿主组合根与生命周期 — 实现报告

## Task Brief

- **验收标准**（要求 1.1–1.5、5.7、7.6、8.1、8.2）：
  1. 一次 `apply` 后语音与事件流两条路由都注册，且事件流路由登记的连接落在与分派器、系统通知通道**同一个** `PlaybackHub` 上——一次完成事件能经「宿主事件 → 信号源 → 引擎 → 分派器 → 集线器 → SSE」到达 `role=play` 与 `role=notify` 各一条连接。
  2. `loader/volatile-update` 触发后引擎按新配置重算：未处理重复提醒从 30 分钟间隔改 5 分钟后按 5 分钟到期。
  3. 卸载后重新装配只保留一套路由与一套订阅（`session/event`、`agent/status`、`loader/volatile-update` 各 1），且一次完成事件只产出一帧播放。
  4. 卸载释放全部资源：路由摘除、订阅清零、事件流连接 `end()`、推进时钟不再产帧、volatile 变更不再驱动已释放的引擎。
  5. 缺少可选宿主服务时静默降级：无 `webServer` 时不注册路由且装配不抛错，其余装配照常并可卸载；`sessions` / `agents` 服务全缺时推进完成信号不抛错。
- **完成定义**：`src/host/index.ts` 组合根（+ 新增 `src/shared/config-runtime.ts` 现值投影）、`routes/{index,events}.ts` 改为集线器必填、`behaviors/system-notifier.ts` 新增 `createSessionNavigation`、`tests/host/routes/host-entry.spec.ts` 重写为组合测试、`tests/host/routes/events.spec.ts` 与 `tests/host/behaviors/system-notifier.spec.ts` 补例、两份 docs 同步。
- **设计约束**：`ctx.effect` 持有全部装配并交出 disposer；`ctx.on` 直接订阅 `loader/volatile-update`（不包 effect）；集线器单实例注入 dispatcher / events 路由 / SystemNotifier；原生通知通道必接 `NavigationPort`；路由注册只在 effect 内、经 `makeRoutes` 纯工厂；配置文件与默认值真源仍是 `CONFIG_DEFAULTS`。
- **验证方式**：包测试 + typecheck + `scripts/check/r-host`、`r-test`、`r-docs`、`r-client`；组合层 fake ctx 覆盖装配 / 重入 / 卸载 / 配置变更。

## TDD 证据

- **RED（组合层）**：`task-back/impl-6.1-red.log` —— 先写组合测试并跑，8 例红：
  - `一次完成事件经判定引擎与共享集线器投到播放与通知各一条连接`：`expected [] to have a length of 1`（集线器未共享，帧到不了连接）
  - `触发 volatile 配置变更后未处理重复提醒按新间隔到期`：同上（无订阅、无重算）
  - `卸载后重新装配只有一套路由与一套订阅`：`expected +0 to be 1`（无 volatile 订阅）
  - `卸载摘除路由、清空订阅并关闭事件流连接`：`expected false to be true`（连接未关闭）
  - `卸载后推进时钟不再产生帧` / `卸载后 volatile 配置变更不再驱动已释放的引擎`：仍有帧写入
  - `宿主缺少 webServer 时静默跳过路由且装配不抛错`：订阅缺失（信号源未装配）
- **RED（导航端口）**：`task-back/impl-6.1-red-nav.log` —— 把 `createSessionNavigation().openSession` 变异为恒 `false` 后跑 `system-notifier.spec.ts`，3 例红（`macOS 可解析 open 时点击打开会话深链`、`会话标识进入深链前按 URL 编码`、`Windows 经 cmd 的 start 打开深链`），撤销变异后全绿。
- **GREEN**：`task-back/impl-6.1.log` —— 23 文件 / 435 例全绿（基线 419 例 + 新增 16 例：组合 9、事件流 2、会话导航 5）。

## 实现要点（按文件）

- `src/host/index.ts`：组合根。effect 内按序创建 `PlaybackHub` → `SystemNotifier`（`createNativeNotifier({ navigation: createSessionNavigation() })`）→ `ReminderDispatcher`（现取音量）→ `ReminderEngine`（`SYSTEM_TIMERS` + `readConfig`）→ `HostSignalSource`（订阅信号 + 首帧快照 ingest）→ 用同一 hub 注册 `makeRoutes({ events: { hub } })`；`ctx.on('loader/volatile-update')` 在 effect 外订阅、经闭包句柄调 `engine.handleConfigChange()`；disposer 按「路由 → 订阅 → 信号源 → 引擎 → 分派器 → 通知通道 → 集线器」释放。模块 JSDoc 与 effect 标签改为 `host-runtime`（不再写「语音路由」）。
- `src/shared/config-runtime.ts`（新增）：`readConfigValues(config)` 把 volatile 引用逐项 `.get()` 成 `ConfigValues`；配置未注入时回落 `CONFIG_DEFAULTS`。落在 `src/shared/config-runtime.ts` 是 `R-HOST-CURRENT-VALUE` 唯一认可的投影落点（其余源码不得把 `.get()` 结果绑定到变量/字段）。
- `src/host/routes/events.ts`：删掉未注入时自建集线器的分支，`EventsEndpointOptions.hub` 必填（3.1 交接项）；`makeEventsRoute` 形参同为必填。
- `src/host/routes/index.ts`：`RouteFaceDeps.events` 必填，`makeRoutes(deps)` 不再有默认空 deps——组合根漏注入 hub 在编译期即失败。
- `src/host/behaviors/system-notifier.ts`：新增 `createSessionNavigation`（`NavigationPort` 实现）——装配期探测一次默认浏览器打开命令（darwin `open`、linux `xdg-open`、win32 `cmd /c start ""`），点击打开 `dsh://open?session=<id>` 深链，命令缺失 / 失败 / 抛错一律返回 `false` 不抛。3.2 交接项的「原生通道必接导航端口」由组合根 `createNativeNotifier({ navigation: … })` 落地。
- 测试：`tests/host/routes/host-entry.spec.ts` 重写为组合层 fake ctx（记录路由注册、事件订阅、effect disposer，`unload()` 模拟 fiber 卸载）；`events.spec.ts` 补「经 `makeRoutes` 装配的连接登记进注入集线器」与「连接 error 按角色注销」；`system-notifier.spec.ts` 补 5 例会话导航。

## 交接项处置

- **3.1（自建集线器 / 405·403·400·HEAD·role / 断开清理）**：自建分支删除并升为类型必填，`host-entry` 用「帧能否到达连接」证明共享生效；事件流的 405 / 403 / 400 / HEAD / role / 断开（close + error）在 `events.spec.ts` 各有用例。
- **3.2（原生通道必接 NavigationPort / 不反复探测 / 命令桥无点击登记）**：组合根注入 `createSessionNavigation()`；能力探测只在装配期一次；「平台命令桥无点击回调」写进 `docs/limits/session-notification.md`「已知功能缺口」。
- **3.1 / 3.2（JSDoc 与 effect 标签、降级登记、事件名）**：JSDoc/标签已更正；组合根未新增 `ctx.get` 降级点（`sessions` / `agents` 的读取口仍在 `signal-source.ts` 并已登记 `session-notification-sessions` / `session-notification-agents`），`check:test` 绿；配置变更用 `loader/volatile-update`（与仓内既有组合根同形）。
- **4.3（docs 事实失同步）**：`docs/projects/internal-contracts/session-notification.md` 与 `docs/limits/session-notification.md` 已就地改写为当前架构（宿主判定、9 项配置、事件流 role 与单播、系统通知通道与点击限制、`sessions.open` 缺失不跳转、`sessions` / `agents` 降级）；`check:docs` 绿。`docs/项目结构.md` 无需改（新增文件落在既有 `host/behaviors/*.ts`、`shared/*.ts` 槽位，该文件不含逐包清单）。

## 验证结果

| 命令 | 日志 | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test` | `impl-6.1.log` | RC=0；23 文件 / 435 例全绿 |
| `pnpm -C packages/dsh-session-notification typecheck` | `impl-6.1-typecheck.log` | RC=0 |
| `node scripts/check/r-host/index.mjs` | `impl-6.1-check-host.log` | RC=0（6 项） |
| `node scripts/check/r-test/index.mjs` | `impl-6.1-check-test.log` | RC=0 |
| `node scripts/check/r-docs/index.mjs` | `impl-6.1-check-docs.log` | RC=0（12 项） |
| `node scripts/check/r-client/index.mjs` | `impl-6.1-check-client.log` | RC=0 |
| `pnpm -C packages/dsh-session-notification build` | `impl-6.1-build.log` | RC=0（`lib/` 与 `src/` 同步，`voice.spec` 装配门读的是新产物） |
| `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification` | `impl-6.1-lint.log` | RC=0（140 规则、0 告警） |
| `node scripts/check/r-code/index.mjs` | `impl-6.1-check-code.log` | RC=1，既有红（见下） |
| `node scripts/check/r-pkg/index.mjs` | `impl-6.1-check-pkg.log` | RC=1，既有红（见下） |
| `node scripts/check/r-repo/index.mjs` | `impl-6.1-check-repo.log` | RC=1，既有红（`.research/` 未跟踪目录） |

**边界外既有红**（与本任务 diff 无交集，未在边界内修）：

- `R-CODE-SHARED-TYPES-CONFIG-FILE`：`src/shared/types/config.ts` 的接口声明形态（任务 1.2 带入）。
- `R-PKG-SHARED-CONFIG-FILE`：`src/shared/config.ts` 的 `REPEAT_INTERVAL_MINUTES` 导出与声明顺序（任务 1.2 带入）。
- `R-PKG-SHARED-USAGE` ×3：`guardRoute` / `createRouteErrorWriter` 使用方清单缺本包（3.1 带入）、`SettingsResetButton` 使用方清单写「无」（5.1 带入）。
- `R-REPO-LAYOUT`：`.research/` 未跟踪目录。

## 需要评审注意的点

1. **直接连调 `apply` 两次（中间不卸载）会得到两套订阅**：`ctx.on` 由 fiber 自动解绑、按 `R-HOST-ON-AUTO-UNBIND` 不得包 effect，故「重复 apply 不重复注册」依赖平台先释放旧 fiber（`R-HOST-APPLY-REENTRANT` 的第二条）。组合测试按「卸载 → 再装配」建模（与本仓其它组合根一致）。
2. **导航端口只保证尽力跳转**：`dsh://open?session=<id>` 交给平台默认浏览器 / 协议处理器；宿主未注册该协议或忽略 `session` 参数时点击只拉起窗口或无效果（返回 `false` 被忽略）。已写入 limits 的「已知功能缺口」，若要确定的会话定向跳转需要宿主提供按会话打开的能力。
3. **README 仍是旧事实**：`packages/dsh-session-notification/README.md:5` 写「**只做声音**：不产生系统通知…」，`:69-72` 只列 4 个配置键；`README.en.md` 同。不在本任务文字边界内（design 的 README 同步条目未落到任何任务的票面），提请控制器指派（5.1 或 7.x）。
4. **装配期能力探测有真实子进程**：`createNativeNotifier` / `createSessionNavigation` 在装配期各探测一次命令（`which` / `where`），组合测试会真跑十余次探测；探测只读、不投递（测试里 `role=notify` 连接始终在场，原生通道不会被执行）。
5. **SSE 响应写仍在 `host/behaviors/event-stream.ts`**（3.1 评审的 Suggestion）：共享包没有流式写出口，本任务未扩散改面，维持原状。
