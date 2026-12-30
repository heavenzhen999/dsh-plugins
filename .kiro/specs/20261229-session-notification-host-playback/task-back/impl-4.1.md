---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 1
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- `packages/dsh-session-notification/src/client/behaviors/playback-bridge.ts`（新增，121 行）：播放桥边界——`EventSourceLike`（只含 `addEventListener('play')` 与 `close`）、`PlaybackBridgeOptions`（`endpoint?` / `play?` / `eventSourceFactory?`）、`PlaybackBridge`（`start` / `dispose`）与 `createPlaybackBridge`。端点缺省由 `reminderEventsEndpoint(PLAYBACK_ROLE)` 构造，`PLAYBACK_ROLE` 取自共享 `SINK_ROLES[0]`，文件内无 `?role=play` 裸字面量；缺省播放走 `playKindSound(kind, { volume })`（音量 0–100，与既有链一致）。`play` 帧解析后按 `occurrenceId` 在连接内去重再播放，记录先写后播；`parsePlayFrame` 丢弃非播放帧、坏 JSON、字段缺失、事件种类越界与音量非有限数的数据。`start` 幂等（已有连接不再建），建连异常静默；`dispose` 幂等，先关连接再清空去重集合。播放异常 try/catch 静默不外抛；断线不干预（交给 `EventSource` 自重连）；不读会话状态、不读配置、不判定提醒，也不 import host 文件（`:11-13` 仅 shared 类型/常量与 `sounds.ts`）。
- `packages/dsh-session-notification/tests/client/behaviors/playback-bridge.spec.ts`（新增，174 行，9 例）：假连接 + 播放桩覆盖任务五项可观察完成，另加端点覆写、默认声音链、畸形帧忽略、`dispose` 幂等与「重连后同一 occurrence 可再播」。
- 未改 `client/index.ts`（4.3 接线）、未改 `sounds.ts` 内部、未改 `shared/**`、未改 `tasks.md`；无提交。

## 证据明细

目录：TDD 22–49 ｜ 最终验证 50–63 ｜ 需求映射 64–72 ｜ 设计对应 73–80 ｜ 未覆盖与风险 81–。

### TDD：标准 RED → GREEN

本任务无既有 flag 承载点（播放桥尚未被任何装配引用，运行时唯一入口在 `client/index.ts`，归 4.3），按标准 RED → GREEN 执行，未使用 Feature Flag Protocol。

RED（`task-back/impl-4.1-red.log`，实现前只跑目标文件）：

```
$ pnpm -C packages/dsh-session-notification exec vitest run tests/client/behaviors/playback-bridge.spec.ts --maxWorkers=1
 FAIL  tests/client/behaviors/playback-bridge.spec.ts [ tests/client/behaviors/playback-bridge.spec.ts ]
Error: Cannot find module '/src/client/behaviors/playback-bridge.ts'
 Test Files  1 failed (1)
      Tests  no tests
```

失败原因是「被测行为整体缺失」：`createPlaybackBridge` / `EventSourceLike` 尚不存在，整个 suite 停在 import 解析，而不是断言写错。

GREEN（`task-back/impl-4.1-green.log`，同一命令）：

```
 ✓ tests/client/behaviors/playback-bridge.spec.ts (9 tests) 5ms
     Tests  9 passed (9)
```

实现后未改写任何断言。GREEN 后仅对「建连不补响」补了一行断言（`expect(h.play).not.toHaveBeenCalled()`），属同用例内的收紧、不涉及新行为。

### 最终验证（`task-back/impl-4.1*.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `RC=1`；`Test Files 1 failed \| 26 passed (27)`、`Tests 1 failed \| 463 passed (464)`；唯一失败为既有旧红 `settings.spec.tsx:734`「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」（差 5 个新键），由 4.3 / 5.1 承接 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `RC=0`（`impl-4.1-typecheck.log`） |
| 客户端纯度门禁 | `node scripts/check/r-client/index.mjs` | `RC=0`（`check:client通过（扫描 8 项）`，`impl-4.1-check-client.log`） |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | `RC=0`（`impl-4.1-check-test.log`） |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | `RC=0`（`impl-4.1-docs.log`） |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `RC=0`（`impl-4.1-host.log`） |
| 静态检查 | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <本任务 2 文件>` | `RC=0`，0 warning 0 error（`impl-4.1-lint.log`） |
| 格式 | `pnpm exec oxfmt --check <本任务 2 文件>` | `RC=0`（`impl-4.1-fmt.log`） |
| 代码门禁（既有红） | `node scripts/check/r-code/index.mjs` | `RC=1`，唯一违规 `shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（该文件多出 `RepeatIntervalMinutes` 类型别名，由已提交的 1.2 `215899b` 引入；本任务未碰该文件） |
| 仓库布局门禁（既有红） | `node scripts/check/r-repo/index.mjs` | `RC=1`，唯一违规根目录 `.research`（既有未跟踪调研目录，非本任务产物） |
| 包门禁（既有红） | `node scripts/check/r-pkg/index.mjs` | `RC=1`，`dsh-plugin-shared/README.md` 的 `createRouteErrorWriter` / `guardRoute` 使用方清单未登记 `dsh-session-notification`（3.x 路由接入导致；本任务未 import 共享包） |

### 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 1.1 多页面同一事件只响一次（客户端侧） | `playback-bridge.ts:87-96` 播放帧按 `occurrenceId` 去重后才播；一页一条 `role=play` 连接，同角色单播由宿主 3.1 保证 | 「同一 occurrence 的重复帧只播放一次，不同 occurrence 各自播放」 |
| 1.4 首帧/重开只登记不补发 | `playback-bridge.ts:99-108` 只建立推送连接，无拉取/游标代码；建连本身不发声 | 「用共享常量构造 role=play 地址并只建一条连接」（含建连后播放桩未被调用） |
| 8.3 声音不可用/未授权时静默跳过、不报错 | `playback-bridge.ts:91-95` try/catch 吞掉播放异常；声音链自身也静默 | 「播放抛错静默不外抛，且不影响后续帧」 |
| 任务可观察完成：role=play 连接 | `:81` 端点由共享常量构造；`:17` `EventSourceLike` 供注入 | 「用共享常量构造 role=play 地址并只建一条连接」「端点可由调用方覆写」 |
| 任务可观察完成：播放帧只播放一次 | `:88-90` 去重加记录 + 取帧内 kind / volume 播放 | 「按帧内事件类型与音量播放一次」「默认走既有声音播放链」 |
| 任务可观察完成：重复帧忽略 | `:89` 命中记录直接返回（记录先写后播，播放失败也不重放） | 「同一 occurrence 的重复帧只播放一次…」 |
| 任务可观察完成：播放失败不抛 | `:91-95` | 「播放抛错静默不外抛，且不影响后续帧」 |
| 任务可观察完成：卸载后连接关闭 | `:109-120` 关连接 + 清空去重，幂等 | 「关闭连接并可重复调用不重复关闭」「清空去重记录，重连后同一 occurrence 可再次播放」 |

### 设计对应

- `design.md` §Components and Interfaces → `PlaybackBridge`：`PlaybackBridgeOptions` / `PlaybackBridge` 的 `start` / `dispose` 逐项实现；行为项「解析 play 帧 → 调 playKindSound → 异常捕获 → 按 occurrenceId 去重」「断开交给 EventSource 自动重试、关闭时关连接并清空去重」「依赖 sounds.ts、不 import host」全部落地。
- `design.md` §Components and Interfaces → `PlaybackHub`（宿主侧，3.1 已实现）：客户端只引用 `shared/reminder-types.ts` 的 `SINK_ROLES` / `SinkRole` / `ReminderFrame` 与 `reminderEventsEndpoint`，不引用 host 文件。
- `design.md` §System Flows → 播放与通知时序：`SSE play(occurrenceId, kind, volume) → playKindSound` 一段由本桥承担，桥不做通知、不做判定。
- `design.md` §File Structure Plan：源码落 `src/client/behaviors/playback-bridge.ts`，测试落 `tests/client/behaviors/playback-bridge.spec.ts`。
- `design.md` §Error Handling → 播放通道异常（8.3）：「客户端播放异常吞掉、不重试不报错」对应 `:91-95`；无连接时静默跳过由宿主侧 `hub.send` 返回 false 承担，桥不补发。
- `design.md` §Testing Strategy 单元测试 → `playback-bridge.spec.ts`：帧播放、去重、卸载关闭；能力/权限降级属通知桥（4.2）。

### 未覆盖与风险

- 与 design 字面的一处偏离：`PlaybackBridgeOptions.endpoint` 在 design 里是必填，实现改为可选、缺省由 `reminderEventsEndpoint(PLAYBACK_ROLE)` 构造。理由是任务要求「端点由共享常量构造、URL 不写裸 role 字面量」——若必填，构造责任就落到 4.3 的装配处，那里会重新出现拼 URL。调用方仍可覆写（有用例覆盖）。
- `EventSourceLike` 的监听器形参取 DOM `Event`、在 `:88` 处收窄读 `data`：若声明成 `{ data: string }` 这类更窄的形参，真实 `EventSource` 因 `EventListener` 形参不兼容而无法赋给该接口，缺省工厂就不成立；此处保留「真实实现可赋值」优先。
- 去重集合只在 `dispose` 清空，`EventSource` 自身重连（未 `dispose`）不清空：design 写「本次连接内去重」，本实现把一次 `start…dispose` 视为一次连接，故自动重连期间的重复帧同样被抑制（宿主不补发历史帧，行为无害）。
- 畸形帧（事件种类越界、音量非有限数）按丢弃处理而非用默认值补齐：design 未规定；取「不猜测」以对齐静默降级（8.1/8.3）。
- 建连异常静默（`:99-108`）不重试：浏览器 `EventSource` 自身带重连，工厂抛错（如全局无 `EventSource`）时按无能力静默，需由装配层再 `start` 才重试。
- 三项既有门禁红（`check:code` / `check:repo` / `check:pkg`）均与本任务无关且不在本任务边界内，未修；提交前需由承接任务或控制器处置，否则 `check:all` 不会全绿。
