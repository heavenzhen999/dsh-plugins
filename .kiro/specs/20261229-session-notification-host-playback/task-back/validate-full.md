RC=0 失败清单=无

STATUS: GO
TASK: 7.1
EVIDENCE: task-back/validate-full.log（命令全文落盘，916 行）

## 1 证据

**命令**：`pnpm check:all > task-back/validate-full.log 2>&1; echo RC=$?`（在 worktree 根执行一次，未另跑第二遍套件）。

- 套件 `RC=0`；`check:all 通过（15 项）`：`lint` / `fmt:check` / `check:repo` / `check:pkg` / `check:code` / `check:docs` / `check:test` / `check:host` / `check:client` / `check:config` / `check:gov` / `check:rule-cases` / `typecheck` / `test` / `build` 逐项 `ok`（log:900–914）。
- 全量套件段取自本次输出 `=== test ===`（log:61–752），9 包 295 个测试文件、5858 条用例全通过；本包 `dsh-session-notification` 24 文件 / 452 用例通过（log:711–712，较上轮 +1 即 F1 的锁步用例）。
- 失败清单：无。log 中唯一的 `FAIL` 字样出现在一条**否定用例的标题**里（log:113，figma-mcp 的「改写后同一断言 FAIL」），非失败记录。
- 代码状态：HEAD = `e466ddb`（7.1 整改，统一通知文案真源），证据产生后无代码改动；工作树除本报告外无改动（`git status --porcelain` 仅列本文件）。`.research/` 已移出，无该目录，`git ls-files` 计数为 0。

## 2 需求覆盖矩阵

路径简写：`impl` = `packages/dsh-session-notification/src/`，`tests` = `packages/dsh-session-notification/tests/`。行号取本次核对时的文件行号。

| 需求 | 实现位 | 测试位 | 状态 |
| --- | --- | --- | --- |
| 1.1 多页面同一事件只响一次 | `impl/host/behaviors/dispatcher.ts:62-72`（`hub.send` 定向单播）、`impl/host/index.ts:59`（集线器唯一实例）、`impl/client/behaviors/playback-bridge.ts:87-96`（occurrence 去重） | `tests/host/routes/host-playback-notification.spec.ts:385,410,431`、`tests/host/behaviors/dispatcher.spec.ts:68`、`tests/host/routes/events.spec.ts:116`、`tests/client/behaviors/playback-bridge.spec.ts:107` | 满足 |
| 1.2 无页面且系统提醒开仍可提醒 | `impl/host/behaviors/system-notifier.ts:121`（客户端失败/无连接→原生回退）、`:153`（原生端口）、`impl/host/index.ts:60-63`（必接原生端口与导航） | `tests/host/routes/host-playback-notification.spec.ts:453`、`tests/host/behaviors/system-notifier.spec.ts:141` | 满足 |
| 1.3 无页面且系统提醒关不发提醒 | `impl/host/behaviors/reminder-engine.ts:151-168`（`system` 取开关）、`impl/host/behaviors/dispatcher.ts:130-157`（无 `role=play` 连接即丢弃声音） | `tests/host/routes/host-playback-notification.spec.ts:586`、`tests/host/behaviors/dispatcher.spec.ts:277,305` | 满足 |
| 1.4 首帧/重开不补发历史 | `impl/host/behaviors/reminder-engine.ts:401-412`（`armed`）、`:447-463`（snapshot 只登记基线） | `tests/host/behaviors/reminder-engine.spec.ts:399,411`、`tests/host/routes/host-entry.spec.ts:268` | 满足 |
| 1.5 同一挂起重复上报只发一次 | `impl/host/behaviors/reminder-engine.ts:237-243`（`existing.key === signal.key` 直接返回） | `tests/host/behaviors/reminder-engine.spec.ts:592`、`tests/host/behaviors/signal-source.spec.ts:235,251` | 满足 |
| 2.1 主会话满足完成条件发完成提醒 | `impl/host/behaviors/reminder-engine.ts:318-323`（`emitCompleted`）、`:325-345`（`expireSettle`）、`:429-445`（`applyRootActivity`） | `tests/host/behaviors/reminder-engine.spec.ts:165,190,423,446,459` | 满足 |
| 2.2 仅子 Agent 状态变化保持静默 | `impl/host/behaviors/reminder-engine.ts:429-445`（只认根自身边沿）、`:465-479`（非根活动不建候选） | `tests/host/behaviors/reminder-engine.spec.ts:411,485` | 满足 |
| 2.3 主会话提问/授权出现即提醒 | `impl/host/behaviors/reminder-engine.ts:237-256`、`impl/host/behaviors/signal-source.ts`（`pending` 信号） | `tests/host/behaviors/reminder-engine.spec.ts:578`、`tests/host/behaviors/signal-source.spec.ts:235,251,273` | 满足 |
| 2.4 子 Agent 或来源不明挂起静默 | `impl/host/behaviors/reminder-engine.ts:238`（`origin !== 'main'` 返回） | `tests/host/behaviors/reminder-engine.spec.ts:674,685`、`tests/host/behaviors/signal-source.spec.ts:204` | 满足 |
| 2.5 去重/取消/处理后不重复 | `impl/host/behaviors/reminder-engine.ts:231-234`（`retirePending`）、`impl/host/behaviors/dispatcher.ts:130-133`（occurrence 幂等） | `tests/host/behaviors/reminder-engine.spec.ts:221,234,631`、`tests/host/behaviors/dispatcher.spec.ts:316,331` | 满足 |
| 3.1 等待子 Agent 开→等全部结束 | `impl/host/behaviors/reminder-engine.ts:332-345`、`:379-395`（`reconcileWaiting`） | `tests/host/behaviors/reminder-engine.spec.ts:255` | 满足 |
| 3.2 等待子 Agent 关→不等待 | `impl/host/behaviors/reminder-engine.ts:333,369`（`waitForSubagents=false` 走 `SETTLE_MS`） | `tests/host/behaviors/reminder-engine.spec.ts:273,282` | 满足 |
| 3.3 等待后台任务开→等结束 | `impl/host/behaviors/reminder-engine.ts:336,344`（`armBackground`）、`:481-489`（`ingestJobs`） | `tests/host/behaviors/reminder-engine.spec.ts:296` | 满足 |
| 3.4 后台超 30 秒按超时发出 | `impl/host/behaviors/reminder-engine.ts:355-363`、`impl/shared/reminder-types.ts:63` | `tests/host/behaviors/reminder-engine.spec.ts:322,349,533`、`tests/shared/reminder-types.spec.ts:115` | 满足 |
| 3.5 等待后台任务关→不等待 | `impl/host/behaviors/reminder-engine.ts:334,336`（`waitsBackground` 门） | `tests/host/behaviors/reminder-engine.spec.ts:312` | 满足 |
| 3.6 等待期间重新运行取消并重判 | `impl/host/behaviors/reminder-engine.ts:435-439`（变忙即 `resetCandidate`）、`:381-385` | `tests/host/behaviors/reminder-engine.spec.ts:365,385` | 满足 |
| 4.1 重复关闭只提醒一次 | `impl/host/behaviors/reminder-engine.ts:171-172`、`:218-221`（间隔 0 不排约期） | `tests/host/behaviors/reminder-engine.spec.ts:619` | 满足 |
| 4.2 按间隔持续提醒 | `impl/host/behaviors/reminder-engine.ts:180-205`（`scheduleRepeat`/`expireRepeat`）、`:529-535`（`tick`） | `tests/host/behaviors/reminder-engine.spec.ts:602,709` | 满足 |
| 4.3 回答/拒绝/取消立即停重复 | `impl/host/behaviors/reminder-engine.ts:259-263`、`:266-270`（`aborted` 失效挂起） | `tests/host/behaviors/reminder-engine.spec.ts:631,695` | 满足 |
| 4.4 新请求替换旧请求重置计时 | `impl/host/behaviors/reminder-engine.ts:239-255` | `tests/host/behaviors/reminder-engine.spec.ts:645` | 满足 |
| 4.5 完成事件不安排重复 | `impl/host/behaviors/reminder-engine.ts:318-323`（完成走 `emitCompleted`，不建 `PendingRecord`） | `tests/host/behaviors/reminder-engine.spec.ts:662` | 满足 |
| 4.6 重复受事件/系统/静音约束 | `impl/host/behaviors/reminder-engine.ts:151-168`（三种门禁统一出口）、`:192-205`（重复到期同样过门禁） | `tests/host/behaviors/reminder-engine.spec.ts:723,732,750,760,826,1006,1027` | 满足 |
| 5.1 系统提醒开→不判断页面/焦点 | `impl/host/behaviors/dispatcher.ts:146-157`、`impl/host/behaviors/system-notifier.ts:129-158`（全文无聚焦判断） | `tests/host/behaviors/dispatcher.spec.ts:222`、`tests/host/behaviors/system-notifier.spec.ts:83,96` | 满足 |
| 5.2 声音与系统提醒并行 | `impl/host/behaviors/dispatcher.ts:130-157`（两路独立、各自 catch） | `tests/host/behaviors/dispatcher.spec.ts:222,244,262`、`tests/host/routes/host-playback-notification.spec.ts:385` | 满足 |
| 5.3 系统提醒关→不发通知、声音照旧 | `impl/host/behaviors/reminder-engine.ts:161`、`impl/host/behaviors/dispatcher.ts:146` | `tests/host/behaviors/dispatcher.spec.ts:277`、`tests/host/behaviors/reminder-engine.spec.ts:750` | 满足 |
| 5.4 桌面系统通知 / Web 浏览器通知 | `impl/client/behaviors/notification-bridge.ts:133-147`（`Notification` API）、`impl/host/behaviors/system-notifier.ts:250`（Electron/平台桥选择） | `tests/client/behaviors/notification-bridge.spec.ts:116`、`tests/host/behaviors/system-notifier.spec.ts:193,299,321,342,364,387` | 满足 |
| 5.5 权限未授予/发送失败不阻断不抛错 | `impl/client/behaviors/notification-bridge.ts:134-141`、`impl/host/behaviors/system-notifier.ts:168,283`、`impl/host/behaviors/dispatcher.ts:146-156` | `tests/client/behaviors/notification-bridge.spec.ts:128,137,146,174`、`tests/host/behaviors/system-notifier.spec.ts:153,162,171,288`、`tests/host/behaviors/dispatcher.spec.ts:262` | 满足 |
| 5.6 点击通知回会话、会话不存在忽略 | `impl/client/behaviors/notification-bridge.ts:124-131,142-146`、`impl/client/index.ts:57-62`（`ctx.get('sessions').open`）、`impl/host/behaviors/system-notifier.ts:217,283,314` | `tests/client/behaviors/notification-bridge.spec.ts:206,217,225,237,250`、`tests/host/behaviors/system-notifier.spec.ts:520,538,557,575,592`、`tests/host/routes/host-playback-notification.spec.ts:479,495,513`、`tests/client-inject.spec.ts:465` | 满足 |
| 5.7 无页面仍执行重复与系统提醒 | `impl/host/behaviors/reminder-engine.ts`（判定与页面无关）、`impl/host/behaviors/system-notifier.ts:141-143`（原生回退）、`impl/host/index.ts:60-63` | `tests/host/routes/host-playback-notification.spec.ts:453`、`tests/host/behaviors/reminder-engine.spec.ts:602`（无客户端连接下的重复链） | 满足 |
| 6.1 静音列表为空不静音 | `impl/shared/quiet-hours.ts:92-95`、`impl/host/behaviors/reminder-engine.ts:144-148`（空文本短路） | `tests/shared/quiet-hours.spec.ts:124`、`tests/host/behaviors/reminder-engine.spec.ts:774` | 满足 |
| 6.2 命中任一时段静音全部提醒 | `impl/host/behaviors/reminder-engine.ts:143-148,154`（输出前判定） | `tests/host/behaviors/reminder-engine.spec.ts:783,793`、`tests/shared/quiet-hours.spec.ts:128` | 满足 |
| 6.3 跨 00:00 时段判断 | `impl/shared/quiet-hours.ts:39-45`（`start > end` 分支） | `tests/shared/quiet-hours.spec.ts:145,155`、`tests/host/behaviors/reminder-engine.spec.ts:810` | 满足 |
| 6.4 静音结束不补发 | `impl/host/behaviors/reminder-engine.ts:150-168`（拦下即丢）、`:199-204`（静音期到期只推约期） | `tests/host/behaviors/reminder-engine.spec.ts:810,826` | 满足 |
| 6.5 起止相同视为无效并拒绝保存 | `impl/shared/quiet-hours.ts:70-73,85-89`、`impl/client/components/settings/quiet-hours-editor.tsx:34,94-95,169-185` | `tests/shared/quiet-hours.spec.ts:45,112,164`、`tests/client/components/settings/settings.spec.tsx:1176,1199,1217,1234,1257` | 满足 |
| 6.6 多组时段任一命中即静音 | `impl/shared/quiet-hours.ts:94`（`some`） | `tests/shared/quiet-hours.spec.ts:135`、`tests/host/behaviors/reminder-engine.spec.ts:802` | 满足 |
| 7.1 保留原四项与试听/上传 | `impl/client/components/settings/settings-card.tsx:114-123`（`CONFIG_FIELDS` 九项）、`:333-455`（音量/事件行/复位）、`impl/client/behaviors/sounds.ts`、`custom-audio.ts` | `tests/client/components/settings/settings.spec.tsx:388,409,449,466,479,490,513,551,608,628,918`、`tests/client/behaviors/sounds.spec.ts` | 满足 |
| 7.2 两个等待开关默认开 | `impl/shared/config.ts:17-18`、`impl/shared/fields.ts:118-119`、`impl/host/behaviors/config.ts:33-34` | `tests/shared/config.spec.ts:43`、`tests/host/behaviors/config.spec.ts:78,121,198`、`tests/client/components/settings/settings.spec.tsx:900` | 满足 |
| 7.3 重复间隔下拉五选项默认 10 | `impl/shared/fields.ts:88-105`、`impl/host/behaviors/config.ts:22-25` | `tests/shared/config.spec.ts:51,117`、`tests/host/behaviors/config.spec.ts:213,220`、`tests/client/components/settings/settings.spec.tsx:900,975` | 满足 |
| 7.4 系统提醒开关默认开 | `impl/shared/config.ts:20`、`impl/shared/fields.ts:121`、`impl/host/behaviors/config.ts:36` | `tests/host/behaviors/config.spec.ts:198`、`tests/shared/config.spec.ts:43`、`tests/client/components/settings/settings.spec.tsx:900` | 满足 |
| 7.5 静音时段多组增删与校验 | `impl/client/components/settings/quiet-hours-editor.tsx:75-195`、`impl/client/components/settings/settings-card.tsx:297-330` | `tests/client/components/settings/settings.spec.tsx:1038,1051,1064,1079,1094,1125,1140,1158,1176,1291` | 满足 |
| 7.6 保存即时生效、旧键保留 | `impl/shared/config-runtime.ts:12-25`、`impl/host/index.ts:50-53,74`、`impl/host/behaviors/reminder-engine.ts:519-528`、`impl/host/behaviors/config.ts:28-39` | `tests/host/routes/host-entry.spec.ts:227`、`tests/host/behaviors/config.spec.ts:246,264`、`tests/shared/config.spec.ts:58,77`、`tests/host/behaviors/reminder-engine.spec.ts:837-1043`、`tests/client/components/settings/settings.spec.tsx:935,975,1000,1021` | 满足 |
| 8.1 状态数据不可用静默且不抛错 | `impl/host/behaviors/signal-source.ts:126-260`（能力标记 + 逐处 try/catch）、`impl/host/behaviors/reminder-engine.ts:492-518`（`ingest` 兜底） | `tests/host/behaviors/signal-source.spec.ts:148,161,325,358,374`、`tests/host/behaviors/reminder-engine.spec.ts:1046,1067` | 满足 |
| 8.2 信息缺失不额外等待 | `impl/host/behaviors/reminder-engine.ts:315-316`（`jobsAvailable=false` 读作 0）、`:369`（无后代走短窗口） | `tests/host/behaviors/reminder-engine.spec.ts:339,496,507` | 满足 |
| 8.3 声音失败静默不影响其他渠道 | `impl/client/behaviors/playback-bridge.ts:91-95`、`impl/host/behaviors/dispatcher.ts:134-145` | `tests/client/behaviors/playback-bridge.spec.ts:122`、`tests/host/behaviors/dispatcher.spec.ts:244`、`tests/host/routes/host-playback-notification.spec.ts:560` | 满足 |
| 8.4 无系统通知能力时声音继续 | `impl/host/behaviors/system-notifier.ts:168`（`isAvailable=false` 即返回）、`impl/client/behaviors/notification-bridge.ts:134-141` | `tests/host/behaviors/system-notifier.spec.ts:153,408`、`tests/host/routes/host-playback-notification.spec.ts:537` | 满足 |

统计：45 条需求 ID 全部有实现位与测试位，未满足 0 条；逐条证据即上表两列的文件与行号。

## 3 跨任务一致性

同一契约在实现、测试、文档三处的表述逐项核对（3 处对照，非单点抽看）：

| 契约 | 实现 | 测试 | 文档 | 结论 |
| --- | --- | --- | --- | --- |
| 事件流端点与角色 | `shared/protocol.ts:10`、`shared/reminder-types.ts:43,75-77` | `shared/reminder-types.spec.ts:33-42`、`host/routes/events.spec.ts:103-181` | 内部契约 §2 表格、limits「事件流端点」 | 一致 |
| 计时窗口 250 / 1200 / 30000 | `shared/reminder-types.ts:59-63` | `shared/reminder-types.spec.ts:115-123` | README:59、limits:15-16、内部契约:12 | 一致 |
| 静音时段格式与 1024 上限 | `shared/quiet-hours.ts:21,48-77` | `shared/quiet-hours.spec.ts:57-83,145-171` | 内部契约:29、README 字段表 | 一致 |
| 九项配置键与默认值 | `shared/config.ts:12-22`、`host/behaviors/config.ts:28-39` | `shared/config.spec.ts:32-56`、`host/behaviors/config.spec.ts:78-276` | README/README.en 字段表（9 行逐字同名同默认）、内部契约 §3 表格 | 一致 |
| 单播规则（同角色只投一条、不重放） | `host/behaviors/dispatcher.ts:62-72` | `host/behaviors/dispatcher.spec.ts:68-152` | 内部契约:47、limits:21 | 一致 |
| 通知点击的会话打开能力 | `client/index.ts:57-62`（`ctx.get('sessions').open`）、`host/behaviors/system-notifier.ts:217-237` | `client/behaviors/notification-bridge.spec.ts:206-257`、`host/routes/host-playback-notification.spec.ts:479-534` | limits:49-50 记的正是 `ctx.get('sessions').open(sessionId)` 与深链 | 一致（`ctx.sessions.open` 在 `@deepseek-ai/dsh-client-runtime` 的 `ISessions` 契约内确有声明） |
| 通知标题与正文的单一真源 | `shared/reminder-types.ts:80-87` 唯一供给；`host/behaviors/system-notifier.ts:12,185` 与 `client/behaviors/notification-bridge.ts:10-16,138` 均从共享模块导入，无本地副本 | `host/behaviors/system-notifier.spec.ts:444`（三类事件正文逐项等于共享常量）与 `:219-220,317-318,339,360-361,383-384`；`client/behaviors/notification-bridge.spec.ts:124-125,170-171`；`host/routes/host-playback-notification.spec.ts:474` | `shared/reminder-types.ts:79` 注释与 `docs/projects/internal-contracts/session-notification.md:12` 的「共享真源」声明 | 一致（F1 已整改，提交 `e466ddb`） |

**F1 复核（整改后）**：整改前 `host/behaviors/system-notifier.ts` 自带 `APP_NAME` 与本地 `NOTIFICATION_BODIES`，与 `shared/reminder-types.ts:80-87` 构成同一事实两份，且只有客户端路径受共享常量约束——文档声明的单一真源与实现不符。提交 `e466ddb` 后：本地副本删除，`:12` 只留一条共享导入，`defaultText`（`:185`）与三处平台命令参数（`:332`、`:353`）统一取共享常量；`system-notifier.spec.ts:444` 新增锁步用例，把三类事件的命令桥正文逐项对到共享常量，原字面量断言一并改为常量断言。本项现判「一致」，无残留整改点。

不构成矛盾、已登记的一处重复（不计入阻断）：

- 重复间隔取值域同时出现在 `shared/fields.ts:88`（`REPEAT_INTERVAL_MINUTES`）与 `host/behaviors/config.ts:22-25`（`z.union` 字面量）：design.md §Data Models 明文要求 schema 写成 `z.union([...])`，且 `host/behaviors/config.spec.ts:213-224` 断言两者同源（值域+默认值+拒绝越界），属被用例锁步的形态重复。

## 4 设计端到端对齐

**组件与契约落点**（design.md §Components and Interfaces 全 12 项，逐项点名）：

| 设计组件 | 代码落点 | 判定 |
| --- | --- | --- |
| ConfigModel | `shared/config.ts`、`shared/fields.ts`、`shared/types/config.ts`、`shared/types/domain.ts`、`shared/config-runtime.ts` | 落点齐；`types/config.ts` 只留两个接口、`REPEAT_INTERVAL_MINUTES` 在 `fields.ts`，与 design 收窄要求一致 |
| QuietHours | `shared/quiet-hours.ts:8-95`（`QuietRange`/`ParsedQuietHours`/1024/`parse`/`serialize`/`isValid`/`isQuietAt`） | 签名与 design 代码块逐项对应 |
| HostSignalSource | `host/behaviors/signal-source.ts:19-22`（`subscribe`/`snapshot`/`dispose`）、`:126` 工厂 | 契约一致；`available` 语义由 `jobsAvailable` 与能力标记承担 |
| ReminderEngine | `host/behaviors/reminder-engine.ts:26-45`（`TimerPort`/`Options`/`ingest`/`handleConfigChange`/`tick`/`dispose`） | 契约一致 |
| ReminderDispatcher | `host/behaviors/dispatcher.ts:98-165` | 契约一致，`occurrenceId` 幂等 + 有界记录（`DISPATCHED_OCCURRENCE_LIMIT`） |
| PlaybackHub | `host/behaviors/dispatcher.ts:20-82`（`register`/`send`/`hasSink`/`dispose`） | 契约一致（`PlaybackSink` 在共享 `ReminderSink` 上加可选 `close`，属窄化扩展并已在注释声明） |
| 事件流路由 | `host/routes/events.ts:69-105`（GET/HEAD、role 白名单、403/405/400、按角色注销）、`host/behaviors/event-stream.ts:32-71`（`openEventStream`、15s ping、`x-accel-buffering`） | 与 design 表格四个错误码、`ctx.effect` 释放一致 |
| SystemNotifier | `host/behaviors/system-notifier.ts:121-150`（客户端优先→原生回退→失败静默）、`:217` `NavigationPort`、`:153` `NativeNotifierPort`、`:250` 通道选择 | 契约一致；通知标题与正文取自共享常量（见 §3） |
| SettingsCard + QuietHoursEditor | `client/components/settings/settings-card.tsx:115-455`、`client/components/settings/quiet-hours-editor.tsx:75-195` | 9 行字段顺序、`SettingsFieldRow` 复用、`parseQuietHours`/`serializeQuietHours` 回写、行内 `role="status"`、非法行不写入均落点 |
| PlaybackBridge | `client/behaviors/playback-bridge.ts:80-121` | 契约一致（端点缺省由共享常量构造、occurrence 去重、播放异常吞掉） |
| NotificationBridge | `client/behaviors/notification-bridge.ts:116-179` | 契约一致（权限只读不请求；点击走注入能力，同步/异步失败均忽略） |
| Client entry | `client/index.ts:35`（`inject` 收窄为 slots/locale/configForms）、`:160-169`（两桥同 effect 内启动/释放） | 一致；design 提到的 `engine.ts` / `status-frame.ts` 及其 spec 已不存在 |

**集成点**：`host/index.ts:59-86` 一个 `ctx.effect` 内装配集线器 → 通知通道 → 分派器 → 引擎 → 信号源 → 两条路由，`:50-53` 订阅 `loader/volatile-update` 驱动 `handleConfigChange`，`:88-97` 按相反顺序释放；与 design §Modified Files 的描述逐条对应。

**运行时前置**：

- 新增依赖：无（`package.json` `dependencies` 仍只有 `@deepseek-ai/schemastery`）。
- 计时器：`host/index.ts:31-41` `SYSTEM_TIMERS`（宿主时钟 + `unref`），符合「不特意拖住宿主退出」。
- 平台能力：`createNativeNotifier` 在装配期探测一次（Electron → terminal-notifier → osascript → notify-send → powershell/pwsh），失败者标不可用不再重试，符合 design「记录一次能力探测结果」。
- 客户端通知权限：仅在「系统提醒从未开启改为开启」并在权限为 `default` 时申请（`settings-card.tsx:181-187`），符合 design「启动时不强制弹权限」。
- 可选服务缺失：`webServer` 缺失只跳过路由（`host/index.ts:83-86`），会话/任务服务缺失由信号源降级为不可用。

**验证关注点**：design §Testing Strategy 列出的 12 个测试文件全部存在且全绿，含集成面 `host/routes/host-playback-notification.spec.ts`（多页面单响 :385、断线接续 :410、无页面原生回退 :453、点击与不存在会话 :479/:495、降级 :537/:560/:586）与 `host/routes/host-entry.spec.ts`（装配 :183、配置变更重算 :227、重入/卸载 :250-342、缺服务 :345-383）。

**未在本环节执行的部分**（不掩盖，转给任务 7.2）：

- design §E2E/UI 的真实 GUI 项（两个真实浏览器页面同时在线、真实系统通知弹出与点击、权限拒绝后的实测）在本环境无法执行：本会话没有 DSH 运行时/GUI 可供加载插件。本环节只到「组合根 + 替身宿主」的集成层，`pnpm check:all` 不含运行时冒烟。
- `pnpm check:all` 不含真实宿主冒烟，故本报告的结论只覆盖任务 7.1 要求的四项（全量套件、需求覆盖、跨任务一致性、设计对齐）；运行时冒烟按 §5 的 7.2 核对项单独执行。

## 5 结论

**GO**。未满足需求 ID：**无**（45 条需求 ID 全部有实现位与测试位，见 §2；全量套件 `RC=0`，15 项门禁全绿）。

依据：本次 `pnpm check:all` 在整改提交 `e466ddb` 之后执行，证据产生之后代码无改动，满足「新鲜」判据；原阻断项 F1（通知文案两份真源）已随该提交整改，§3 的该项现判「一致」，跨任务一致性无残留矛盾。

**F1 整改记录（已合入 `e466ddb`）**：

1. `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts` 删除本地 `APP_NAME` / `NOTIFICATION_BODIES` 副本，改为 `:12` 从 `../../shared/reminder-types.ts` 导入 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES`；`defaultText`（`:185`）与平台命令参数（`:332`、`:353`）统一取共享常量，取值不变。
2. `packages/dsh-session-notification/tests/host/behaviors/system-notifier.spec.ts` 新增锁步用例 `:444`（三类事件的命令桥正文逐项等于共享常量），原字面量断言（`:219-220,317-318,339,360-361,383-384`）改为常量断言，任一侧漂移即红。
3. 回归：本次 `pnpm check:all` 重跑 `RC=0`（15/15），包测试 24 文件 / 452 用例全绿。

**7.2 待核对项（运行时冒烟）**：本环境没有可加载本插件的 DSH 运行时，以下五项**未执行**，属任务 7.2（`FEATURE_GO` 断言）的核对范围，不计入本任务 7.1 的结论：

1. 在真实宿主加载本包，确认插件无报错加载、设置页「声音提醒」卡出现 9 个字段。
2. 触发一次主会话完成事件，确认恰好响一声并弹出一条系统通知；点击通知确认回到对应会话。
3. 关闭全部页面后再触发一次，确认走宿主原生通知通道（Electron 或平台命令桥）仍能提醒。
4. 两个页面同时在线触发一次完成事件，确认只响一声、只弹一条通知。
5. 通知权限被拒绝时确认声音仍按原规则播放、控制台无未捕获错误。

五项全过后方可宣称 `FEATURE_GO`；本任务只对静态门禁、覆盖矩阵、跨任务一致性与设计对齐负责。

RC=0
