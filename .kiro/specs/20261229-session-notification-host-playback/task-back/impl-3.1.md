---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-3.1.log
---

# 任务 3.1 实现报告：单播播放集线器与事件流路由

## 变更摘要

- **`packages/dsh-session-notification/src/host/behaviors/dispatcher.ts`**（新增，80 行）：本次只落 `PlaybackHub`（分派器留 3.3）。`createPlaybackHub()` 按 `SinkRole` 维护登记顺序数组；`send(frame)` 以 `frame.type` 取目标角色，只向该角色下第一条能写入的连接投递（`send` 返回 true 即止）；写入失败即从角色链移除并 `close` 该连接、转向下一条；角色链空或全部失败返回 `false`——**不排队、不缓存、不重放**。`register` 返回幂等注销函数；`hasSink(role)` 供通知通道选择；`dispose()` 关闭全部已登记连接后清空。共享契约只有 `role`/`send`，故宿主侧以可选 `close?()` 扩展（`PlaybackSink extends ReminderSink`），`ReminderSink` 值形态仍可直接登记。
- **`packages/dsh-session-notification/src/host/routes/events.ts`**（新增，106 行）：`GET|HEAD /dsh-session-notification/events?role=play|notify`。判定顺序 = 信任围栏（403 `{error:{code:'untrusted'}}`）→ 方法（非 GET/HEAD 裸 405 + `Allow: GET, HEAD`，与本包语音端点同形）→ role 白名单（`SINK_ROLES` 成员判定，非法/缺失 400 `{error:{code:'role'}}`）→ HEAD 只回 200 + 事件流头（不登记）→ GET 建流并登记 sink；`res.on('close'|'error')` 时先注销再关流。角色取值只引用共享常量与 `EVENTS_ENDPOINT_PATH`，URL 里不写角色字面量。
- **`packages/dsh-session-notification/src/host/behaviors/event-stream.ts`**（新增，71 行）：SSE 写出口。`openEventStream(res)` 写 200 + `text/event-stream` 头并 `flushHeaders`，帧格式 `event: <type>\ndata: <JSON>\n\n`；心跳 `event: ping\ndata: {}\n\n` 每 15s（`EVENT_STREAM_HEARTBEAT_MS`，`unref`），连接关闭或写入抛错即停表；`write` 在已关流时返回 `false`，驱动集线器换下一条连接。放 `behaviors/` 而非 `routes/` 的原因见 CONCERNS。
- **`packages/dsh-session-notification/src/host/routes/index.ts`**（19 → 24 行）：`RouteFaceDeps` 增加 `events?: EventsEndpointOptions`，面清单返回 `[makeVoiceRoute, makeEventsRoute]`，仍直接返回对象字面量 `{ routes: [...] }`。
- **测试**：新增 `tests/host/behaviors/dispatcher.spec.ts`（8 例）与 `tests/host/routes/events.spec.ts`（12 例）；因路由清单从 1 条变 2 条，边界内同步改 `tests/host/routes/host-entry.spec.ts`（注册/卸载断言 1 → 2）与 `tests/client/behaviors/e2e-playback.spec.ts` 的 S5 用例（对照组 `register` 调用次数 1 → 2，描述改为「不注册任何路由」）。
- **未触碰**：`host/index.ts`（组合根装配归 6.1）、`SystemNotifier`、`ReminderDispatcher`、`shared/**`、`tasks.md`；无提交。

## 证据明细

### 1. TDD：先红后绿（行为任务，按标准 RED → GREEN，无 flag 承载点）

RED 在实现之前跑全包套件并落盘 `task-back/impl-3.1-red.log`：

```
$ pnpm -C packages/dsh-session-notification test
FAIL tests/host/behaviors/dispatcher.spec.ts
FAIL tests/host/routes/events.spec.ts
FAIL tests/host/routes/host-entry.spec.ts
Test Files  4 failed | 21 passed (25)
     Tests  1 failed | 398 passed (399)
Error: Cannot find module '../../../src/host/behaviors/dispatcher.ts'
Error: Cannot find module '../../../src/host/routes/events.ts'
```

失败原因是「被测行为整体缺失」（模块不存在，新用例一条都没跑绿）+ host-entry 因清单含 events 而红，符合预期；实现后同一套件只剩既有旧红。GREEN 后未再重写测试断言（仅格式整理）。

### 2. 最终门禁（`task-back/impl-3.1.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `TEST_RC=1`；`Test Files 1 failed \| 24 passed (25)`、`Tests 1 failed \| 421 passed (422)`；唯一失败是既有旧红 `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`，由 4.3 / 5.1 承接（本任务未改配置面与设置卡） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `TYPECHECK_RC=0` |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `HOST_RC=0`，`check:host通过（扫描 6 项）` |
| 静态检查 | `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-session-notification` | `LINT_RC=0` |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | `check:test通过（扫描 5 项）` |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | `check:docs通过（扫描 12 项）` |
| 格式 | `npx oxfmt --check`（本任务 8 个文件） | `All matched files use the correct format` |

`node scripts/check/r-code/index.mjs` 当前红，命中 `shared/types/config.ts` 的 `R-CODE-SHARED-TYPES-CONFIG-FILE`；该文件由已提交的任务 1.2 引入、本任务未改（`git status` 无该路径），属边界外既有红，见 CONCERNS。

### 3. 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 1.1 多页面同一事件只响一次 | `dispatcher.ts:60` `send`（只取角色链第一条）；`events.ts:93` 每个连接登记一个 sink | 「同角色两条连接只收到一份帧，后登记的连接保持静默」「两个 role=play 连接只收到一份播放帧」 |
| 1.3 无页面且系统提醒关闭时不提醒（且不报错） | `dispatcher.ts:60` 无连接返回 `false`，不缓存 | 「无对应角色连接时不缓存，随后登记的连接不补收旧帧」「通知帧不会投给只有播放连接的页面，返回未投递」 |
| 5.4 客户端以浏览器/Electron 通知展示（按角色通道） | `events.ts:46` `parseRole` 白名单 + `events.ts:88` sink `role` | 「role=play 连接登记为播放连接并写出事件流响应头」「通知帧投给 role=notify 连接而不落到播放连接」 |
| 5.7 无页面时重复/系统提醒仍按规则（宿主侧通道不依赖页面） | 集线器无连接即 `false`，由上层（3.2/3.3）决定回退；本任务只保证单播语义 | 「同角色连接全部写入失败时返回未投递并清空该角色」 |
| 8.3 播放通道异常静默降级 | `dispatcher.ts:65` 写失败换下一条 + `:29` `closeQuietly` 吞错；`event-stream.ts:60` 写抛错停表返回 false | 「写入失败的连接被移除，同一帧改投同角色下一条连接」 |
| 路由面（design PlaybackHub 表） | `events.ts:74` `guardRoute`（403/405）→ `:77` role（400）→ `:83` HEAD 200 → `:87` 建流 → `:93` 登记 → `:94` 断开注销；`event-stream.ts:32` 心跳 + 关闭停表 | 「非法 role 返回 400 错误信封且不登记连接」「缺少 role 参数返回 400」「非 GET/HEAD 返回 405 与 Allow 头」「不可信来源返回 403」「跨站标记的来源同样返回 403」「HEAD 返回 200 与事件流头，不登记连接也不开流」「连接关闭后按角色从集线器注销」「心跳按间隔写入 ping 事件，连接关闭后停止」 |

### 4. design 约束对照

- **PlaybackHub 位置与接口**：`host/behaviors/dispatcher.ts`（按 File Structure Plan；分派器 3.3 后续同文件）；`register` / `send` / `hasSink` / `dispose` 与 design 契约一致，`register` 形参为 `PlaybackSink`（`ReminderSink` + 可选 `close`，结构上仍是 `ReminderSink`）。
- **定向单播**：「play 帧只选 `role='play'`、notify 帧只选 `role='notify'`；同角色按登记顺序选一个，写失败移除并尝试下一个；该角色无连接返回 `false`；不缓存不重放」逐条落到 `send` 的取角色 + while 换链，并各有独立用例。
- **端点契约**：`GET|HEAD`、`role` 必填白名单、`200 text/event-stream`、事件名 `play` / `notify` / `ping`、错误 `403 / 405 / 400`；路径取 `EVENTS_ENDPOINT_PATH`（R-HOST-PATH-SHARED），角色取 `SINK_ROLES`。
- **围栏与响应 IO**：`guardRoute` 是 handler 第一段（R-HOST-LOOPBACK-GUARD），错误走 `createRouteErrorWriter` 闭集满键表 + `{error:{code}}` 信封，405 用共享 `writeEmpty`（R-HOST-IO-HELPERS / R-HOST-ERROR-ENVELOPE）；路由面不出现绝对路径字面量。
- **文件契约**：`makeRoutes(deps: RouteFaceDeps): { routes: [...] }` 直接返回对象字面量，两个动作文件各一条路由定义，清单恰好导出这一个 `makeRoutes`（R-HOST-ROUTES-FACTORY / R-HOST-ROUTES-INDEX-FILE，`check:host` 已过）。
- **共享层**：只复用 `shared/reminder-types.ts` 的 `SINK_ROLES` / `SinkRole` / `ReminderFrame` / `ReminderSink` 与 `shared/protocol.ts` 的 `EVENTS_ENDPOINT_PATH`，不新增共享导出、不改 1.4 契约。
- **不做**：组合根注入（6.1）、`SystemNotifier`（3.2）、`ReminderDispatcher`（3.3）、客户端桥（4.x）。

## CONCERNS

1. **R-HOST-IO-HELPERS 对 SSE 无合规形态**：共享包只有 `writeJson` / `writeEmpty` / `writeBytes` 三个一次性写出口，长连接必须 `writeHead` + 逐帧 `write` 后保持响应不结束。为避免在 `host/routes/**` 内出现被该条命中的 `res.writeHead` / 带负载 `res.end`，逐帧写与响应头落在 `host/behaviors/event-stream.ts`，路由只保留判定与登记。若评审认为这条属于「绕过门禁」而非「分层」，正确修法是给共享包补一个流式写出口（例如 `writeEventStream`）并把 `event-stream.ts` 并进去——该改动在 `dsh-plugin-shared`，超出本任务边界，故未做。
2. **释放路径要到 6.1 才闭环**：未注入 `hub` 时事件流端点自建一个集线器（`events.ts:71`），组合根 6.1 注入共享集线器后，`hub.dispose()` 会经 sink 的 `close` 关闭全部长连接。当前装配（`host/index.ts` 调 `makeRoutes()` 不传 deps）在插件卸载时只摘路由、在途 SSE 连接保留到客户端断开；装配归 6.1，本任务按指示未改 `host/index.ts`。
3. **405 不带错误信封**：方法拒绝走裸 `405 + Allow`，与本包既有语音端点一致；design 的 PlaybackHub 表也只要求 `405 / 403 / 400` 状态，不要求 405 有体。403 / 400 均为 `{error:{code}}` 信封。
4. **既有旧红两处（非本任务引入）**：① `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`，按交接由 4.3 / 5.1 承接；② `scripts/check/r-code/index.mjs` 命中 `shared/types/config.ts` 的 `R-CODE-SHARED-TYPES-CONFIG-FILE`（该文件由任务 1.2 提交，本任务未改）。两处都未在边界内修，留待对应任务处理。
5. **测试替身边界**：路由用例用记录型 `ServerResponse` 替身（`writeHead` / `flushHeaders` / `write` / `end` / `on`），信任围栏用最小请求面（`headers.host` + `socket.localAddress` + `sec-fetch-site`），不启动真实 HTTP 服务；真实 `webServer` 的长连接生命周期仍属 design Open Question，未在本任务验证。
