# 内部契约：dsh-session-notification

> 定位：会话事件声音提醒插件 `dsh-session-notification` 的内部实现与契约细节——宿主判定与提醒机制、`/host` 两条端点、配置与历史迁移、客户端装配与播放链、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 判定与提醒机制

判定是**宿主唯一真相源**：`src/host/behaviors/*` 消费宿主信号，产出提醒决定，再经事件流帧下发给客户端。客户端不再做状态差分或计时。

- **共享线协议真源** `src/shared/reminder-types.ts`：`HostSignal`（首帧快照 / 会话运行态 / 回合结束 / 挂起请求 / 后台任务 `jobIds`）、`ReminderDecision`、`ReminderFrame`（`play` / `notify`；`notify` 变体带可选归一 `reason` 与可选 `sessionTitle`）、`SINK_ROLES = ['play', 'notify']`、`TURN_END_KINDS = ['completed', 'error', 'aborted', 'blocked', 'unknown']`、`SETTLE_MS = 250`、`TREE_SETTLE_MS = 1200`、`POST_WAIT_SETTLE_MS = 1200`、`BACKGROUND_WAIT_TIMEOUT_MS = 30_000`、`createOccurrenceId()`、`reminderEventsEndpoint(role)`、`NOTIFICATION_TITLE` / `NOTIFICATION_BODIES` / `NOTIFICATION_OUTCOME_BODIES`、`notificationBodyOf(kind, reason?)` 与 `notificationBody(kind, sessionTitle?, reason?)`。
- **事件与语种真源** `src/shared/sound.ts`：`eventKinds = ['completed', 'question', 'approval']`（schema、字段单表、语音路由 `kind` 白名单、事件表都从它投影）；`langs = ['zh', 'en']`（内置语音目录名、i18n 字典与语音路由 `lang` 白名单同源）。
- **事件表**：

| 事件        | 默认开关 | 触发场景                                 |
| ----------- | -------- | ---------------------------------------- |
| `completed` | 开       | 整棵会话树停稳（成功 / 出错 / 被阻塞 / 其他发完成提醒，中止静默） |
| `question`  | 开       | agent 提问，等待你回答                   |
| `approval`  | 开       | agent 请求授权                           |

- **信号源** `src/host/behaviors/signal-source.ts`：唯一直接订阅宿主事件并读取会话/任务服务的 host 模块（标题读取由 `SessionTitleLookup` 独占）。订阅 `session/event`（`turn/end`、`approval/asked`、`approval/decided`、`tool/call` + `tool/result`（提问工具白名单 `ask_user_question`）、`job/registered` / `job/settled`）与 `agent/status`（`{ status, agent }`）；首帧快照读 `ctx.get('sessions').list()` 与 `ctx.get('agents').list()` 建立基线（已有运行 / 挂起不触发提醒）。每类信号带 `available` 标记，服务或事件缺失时置不可用、绝不抛错；`dispose()` 释放全部自建订阅。`turn/end` 的原因由 `turnEndReasonOf(reason)` 归一：`completed` / `error` / `aborted` / `blocked` 原样，其余取值（限额、恢复、插件扩展）、缺失或非对象归 `unknown`；只读 `reason.kind` 字符串，不向后续传递取消防因、错误详情或其他载荷。后台任务按 `data.jobId` 归并：`job/registered` 加入、`job/settled` 移除，`data.owner` 归属会话（缺失时回退事件会话），每次变化发布该会话当前完整活跃 `jobIds` 集合；缺 `jobId` 的结构异常事件忽略、不伪造任务；`jobs` 不可用时发布 `available=false` 并清空集合。
- **会话来源归一**：`session.header.parentSession` 有值、或 `header.origin === 'subagent'`、或 `delegationDepth > 0` → `subagent`；会话头缺失 → `unknown`；其余 `main`。只有 `origin === 'main'` 的会话建立候选与挂起记录，子 Agent 与未知来源静默。
- **完成提醒**（`reminder-engine.ts`）：主会话根按「子树内任一会话 `running` 即整树忙」聚合；由忙转闲且本段空闲跑过根自身才开初始稳定窗口（无后代或「等待子 Agent」关闭 → `SETTLE_MS = 250`；有后代且开启 → `TREE_SETTLE_MS = 1200`），到期重新确认空闲：无等待条件即发出，有则进入等待，同一段空闲最多一声。「等待后台任务」开启且该根仍有未超时后台任务时进入等待，`BACKGROUND_WAIT_TIMEOUT_MS = 30_000` 从进入后台等待起算；「等待子 Agent」开启且后代仍在运行时等待；信息不可用按无对应任务处理，不额外等待。等待中最后一个等待条件清空（后代结束、无未超时后台任务、配置关闭等待条件）或后台超时后，不立即发出，改为进入固定 `POST_WAIT_SETTLE_MS = 1200` 的后稳定期（与初始窗口互不替代）：期内主会话根重新运行即取消本轮候选，后代开始运行或新后台任务不取消也不重置计时器；到期按当前配置与当前活跃 `jobIds` 重判，子 Agent 运行或有未超时后台任务则回等待（必要时重新布防 30 秒计时），都不成立才发出一次。后台超时时把该根当时全部活跃 `jobId` 记入 `timedOutJobIds`：这些任务之后即使仍活跃或反复上报 `jobs` 也不再触发等待、不重复提醒；超时后新注册/新进入活跃集合的 `jobId` 不在集合中，仍作为等待条件。超时发生时若仍有子 Agent 运行则保持等待，等其结束后再走 1200 毫秒后稳定期；`emitCompleted` 重置候选时清空集合，下一次主会话运行开启新候选。等待中或后稳定期内主会话根重新运行即取消候选，待再次空闲重新判定；同一段空闲不重复提醒。原因参与完成判定：每条会话记录保存最近一次 `turn/end` 归一原因（`lastTurnKind`），新原因覆盖旧原因；主会话根重新进入运行态时清除该段原因，停稳判定读取根自身记录后清除，未读到按 `unknown`；子 Agent 的原因不参与主会话结果。判定拿到原因后：`aborted` 直接静默（无声音、无系统通知、不补发）；`completed` / `error` / `blocked` / `unknown` 走既有门禁后发出 `kind: 'completed'` 的提醒并携带原因。
- **挂起提醒**：只为 `origin === 'main'` 的会话建立记录，同一请求标识（`kind` + `key`）只发一次初始提醒，新 key 替换旧 key 并重置计时；「未处理重复提醒」按 `repeatIntervalMinutes`（`0` 关闭 / `5` / `10` / `15` / `30` 分钟）从最近一次提醒时间起排期，请求被回答、拒绝、取消，或回合以中止 / 出错 / 被阻塞结束时即撤计时（成功与其他原因不清除仍有效的挂起）。完成事件不进入重复分支。
- **统一出口门禁**：任何输出先过事件开关（`config[kind].enabled !== false`）、静音时段命中判定与系统提醒开关，被拦下即该次不发出且不补发；静音期间的重复到期同样不发。`ReminderDecision` 的 `sound` / `system` 已含门禁结果，`occurrenceId` 每次生成且全局唯一。
- **按原因生成固定正文**：`notificationBodyOf(kind, reason?)`（`src/shared/reminder-types.ts`）负责不含标题的固定正文，完成事件按原因取 `NOTIFICATION_OUTCOME_BODIES`——成功 `会话已完成`、出错 `会话出错`、被阻塞 `会话被阻塞`，缺省 / `unknown` / 非法值回退 `会话已完成`；提问 / 授权正文不变。`notificationBody(kind, sessionTitle?, reason?)` 在标题可用时按事件与会话标题取模板，完成类再按原因区分成功 `会话「标题」已完成`、出错 `会话「标题」出错`、被阻塞 `会话「标题」被阻塞`；标题缺失、读取失败或为空串时回落到 `notificationBodyOf(kind, reason?)`。正文不含会话正文、路径或凭据。客户端通知桥与宿主原生通知都调用同一共享解析，不各存一份文案。
- **原生通知端口**：`createNativeNotifier` 的 `notify({ sessionId, kind, reason?, sessionTitle? })` 接收可选原因与会话标题，标题位固定 `NOTIFICATION_TITLE`，正文由 `defaultText(kind, sessionTitle?, reason?)` 经同一共享解析得到；分派器把决定里的原因带进 `notify` 帧与原生端口，`sessionTitle` 由系统通知通道按会话解析后附带，`play` 帧不带这两项。
- **不读写宿主未读 / 失败投影**：完成判定只读回合结束原因与会话运行态，不读取也不修改宿主 `sessionStatus` 的 `completionUnread` / `completionFailed`。
- **判重**：引擎拒绝对同一请求重复首响；分派器（`dispatcher.ts`）按 `occurrenceId` 去重，记录上限 `DISPATCHED_OCCURRENCE_LIMIT = 256` 条，按插入序淘汰。
- **计时**：初始稳定窗口、后稳定窗口、重复提醒与后台超时全部走注入的 `TimerPort`（`now` / `setTimer` / `clearTimer`），生产实现是组合根内的 `SYSTEM_TIMERS`（宿主时钟 + `unref`，不拖住宿主退出）；`dispose()` 清空全部计时器。
- **系统通知标题与回落**：标题只在通知投递时生成，不进入 `ReminderDecision`，不参与声音判定与播放（当前查看的会话完成时照常响铃）。`SystemNotifier.notify` 按 `frame.sessionId` 调用注入的 `resolveSessionTitle` 一次（生产由 `SessionTitleLookup` 提供：`ctx.get('sessions').get(sessionId)` 取活会话，再用 `ctx.get('sessionTitle').get(session)` 取最新快照的 `title`；不缓存、不订阅、不写回）；任一服务缺失、会话不活跃、快照缺失、`title` 非字符串或读取抛错一律按无标题处理，绝不抛错。`normalizeNotificationTitle` 把控制字符（C0/C1 与双向嵌入/覆盖控制符 U+202A–U+202E、U+2066–U+2069）替换为空格，连续空白折叠为单个空格并去首尾空白；结果为空返回 `undefined`；超过 `MAX_NOTIFICATION_TITLE_CHARS = 120` 个 Unicode 码点时截为前 119 个码点加 `…`。通知标题位固定为 `NOTIFICATION_TITLE = 'DeepSeek Harness'`，正文由共享 `notificationBody(kind, sessionTitle?, reason?)` 生成：有标题时，提问 / 授权为 `会话「<title>」正在等待你的回答` / `会话「<title>」正在等待你的授权`，完成类按原因区分成功 `会话「<title>」已完成`、出错 `会话「<title>」出错`、被阻塞 `会话「<title>」被阻塞`；`sessionTitle` 为 `undefined` 或空串时回落 `notificationBodyOf(kind, reason?)` 的固定文案（成功 / 缺省 / 非法原因 `会话已完成`、出错 `会话出错`、被阻塞 `会话被阻塞`；中止仍由引擎静默）。发给客户端 sink 的 `notify` 帧附可选 `sessionTitle` 并保留可选 `reason`，回退宿主原生时把同一标题与原因传入 `NativeNotifierPort.notify`；客户端通知桥用同一 `notificationBody` 生成正文并固定标题位，旧帧 / 无标题帧回落固定文案，标题缺失不跳过通知。通知内容只含规范化会话标题与提醒类型文案，不携带消息正文、凭据或会话日志。
- **静音时段数学** `src/shared/quiet-hours.ts`：`parseQuietHours`（每行 `HH:MM-HH:MM`，非法行忽略）、`serializeQuietHours`、`isValidQuietRange`（起止相等非法）、`isQuietAt`（按注入时间、支持跨 00:00、起含止不含）、`MAX_QUIET_HOURS_TEXT_LENGTH = 1024`。

## 2 `/host` 端点

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；命令面专指宿主 `ctx.commands.register` / 客户端 `ctx.commandUi.register`，本包两条都未用，也未向模型暴露任何工具。

host 半区 `src/host/index.ts` 是组合根：`inject = ['webServer']`，从模块根原样再导出 `Config` schema 供 Host 派生设置表单；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`。`apply(ctx, config?)` 在一个 `ctx.effect` 内装配播放集线器、标题查询、系统通知通道（注入 `resolveSessionTitle`）、分派器、判定引擎与信号源，再用注入的集线器注册路由；`webServer` 缺失或 `register` 不是函数时只跳过路由注册、不抛错。卸载按注册逆序释放：路由 → 信号订阅 → 信号源 → 引擎 → 分派器 → 通知通道 → 集线器（关长连接）。

**集线器唯一实例**：`PlaybackHub`（`dispatcher.ts` 的 `createPlaybackHub()`）由组合根创建，分派器、系统通知通道与事件流路由共用。路由的集线器形参必填，缺失注入属装配错误（类型面拦下），不存在「路由自建集线器」的分支。

| 方法 / 路径                                                                                                | 出参                                                                               |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `GET\|HEAD /dsh-session-notification/voice?kind=<completed\|question\|approval>&lang=<zh\|en>&v=<版本段>`  | `audio/mpeg` 字节流（`200`）；非法参数 / 缺失资产 → `404`，非 `GET`/`HEAD` → `405` |
| `GET\|HEAD /dsh-session-notification/events?role=<play\|notify>`                                           | `200 text/event-stream`；事件 `play` / `notify` / `ping`；`role` 非法 → `400`       |

- 路径常量 `VOICE_ENDPOINT_PATH` / `EVENTS_ENDPOINT_PATH` 唯一真源在 `src/shared/protocol.ts`；路由面清单 `makeRoutes(deps)`（`src/host/routes/index.ts`）的 `events` 依赖必填。
- **语音端点**：处理器工厂 `createVoiceHandler(opts)`（`src/host/routes/voice.ts`）判定顺序为方法（非 `GET` / `HEAD` → `405` + `Allow: GET, HEAD`）→ 查询参数（`kind` / `lang` 缺一或不在白名单 → `404`）→ 路径穿越守卫（目标解析后不在 `assetRoot` 内 → `404`）→ 读资产 `assets/voice/<lang>/<kind>.mp3`（默认根 `lib/index.js` 同级 `assets/voice/`）→ 读失败 `404`。响应头：`content-type: audio/mpeg`、`content-length`、`cache-control: private, max-age=31536000, immutable`、`x-content-type-options: nosniff`、`content-disposition: inline`；`HEAD` 只回头；不做 `Range` / `ETag`；`v` 段只服务浏览器缓存键轮换。`VoiceEndpointOptions` 允许注入 `assetRoot` / `readVoice`（测试用）。
- **事件流端点**：处理器工厂 `createEventsHandler({ hub })`（`src/host/routes/events.ts`）判定顺序为信任围栏（非 loopback / 跨站标记 → `403`）→ 方法（非 `GET` / `HEAD` → `405` + `Allow`）→ `role` 白名单（缺失或非法 → `400`）→ 建流并登记。`HEAD` 只回头、不登记连接。连接以 `role` 登记进集线器，`close` / `error` 事件按角色注销；心跳 `EVENT_STREAM_HEARTBEAT_MS = 15_000` 由 `src/host/behaviors/event-stream.ts` 写入 `event: ping`。
- **单播规则**：`play` 帧只投给一条 `role=play` 连接，`notify` 帧只投给一条 `role=notify` 连接；同角色多连接取登记顺序第一条可写的，写失败即移除该连接并尝试下一条；该角色无连接返回 `false`（不缓存、不重放、不跨角色串投）。
- 错误信封与状态码满键表由共享 `createRouteErrorWriter` / `guardRoute` 产出；响应写经共享 IO 助手（长连接写由 `event-stream.ts` 承担）。

## 3 配置内部契约与历史变更

- **schema 与默认值**：`src/host/behaviors/config.ts` 的 `Config` 为九项字段，全部 `.volatile()`，默认值逐项取自 `src/shared/config.ts` 的 `CONFIG_DEFAULTS`：

| 字段                    | schema                                     | 默认值 |
| ----------------------- | ------------------------------------------ | ------ |
| `volume`                | `z.number().min(0).max(100)`               | `80`   |
| `completed` / `question` / `approval` | `z.object({ enabled: z.boolean() })` | `{ enabled: true }` |
| `waitForBackground`     | `z.boolean()`                              | `true` |
| `waitForSubagents`      | `z.boolean()`                              | `true` |
| `repeatIntervalMinutes` | `z.union([0, 5, 10, 15, 30])`              | `10`   |
| `systemNotification`    | `z.boolean()`                              | `true` |
| `quietHours`            | `z.string()`（不设长度约束，上限由解析器承担） | `''` |

- **值面投影**：`src/shared/config-runtime.ts` 的 `readConfigValues(config)` 把 volatile 引用逐项 `.get()` 成 `ConfigValues`，只在组合根的读取函数里直接返回（`R-HOST-CURRENT-VALUE`）；配置未注入（装配测试直调 `apply`）时回落 `CONFIG_DEFAULTS`。`src/client/**` 不得以任何形式引用 `src/host/behaviors/config.ts`（含 `import type`），否则校验库 `@deepseek-ai/schemastery` 被拖进 client bundle；client 只从 `src/shared/config.ts` / `fields.ts` 取值与类型。
- **字段单表**（`src/shared/fields.ts`）：`CONFIG_FIELD_TABLE` 顺序即设置卡渲染顺序——音量（`slider`，`min 0` / `max 100` / `unit %`）、按 `eventKinds` 顺序的三条事件开关（`boolean`，`path: [kind, 'enabled']`）、`waitForBackground`、`waitForSubagents`、`repeatIntervalMinutes`（`select`，五个选项）、`systemNotification`、`quietHours`（`text`）；默认值全部取自 `CONFIG_DEFAULTS`，`configFieldOf(key)` 取表内行（缺行属内部错误，直接抛）。
- **命名空间与身份**：settings 命名空间 = profile 条目 id `heavenzhen999-dsh-session-notification`（`cordis.patch.yml` 插入行 `id:`），也是 client 字典 `NS`（`src/client/i18n/index.ts`）与 `configForms.get(NS)` 的取数入参；bundle patch 行 `name` 为包名 `@heavenzhen999/dsh-session-notification`。按包配置槽 key 逐字取 `package.json` 的 `name`，与设置命名空间不是同一个字符串。
- **配置页注册**：`src/client/index.ts` 在 `configForms` 可用时以
  `registerBundleConfigPage(ctx, { packageName: '@heavenzhen999/dsh-session-notification', namespace: NS, fields: CONFIG_FIELDS, card: SettingsCard })` 注册（共享注册器把卡注入宿主槽 `plugins.bundle.config`，槽 key = `packageName`，详见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）；`configForms` 缺席（宿主裁剪 `ui-settings`）时不注册、不抛错；注册项不带 `order`，卡序由宿主决定。
- **字段规格与设置卡**（`src/client/components/settings/settings-card.tsx`）：`CONFIG_FIELDS` 由字段单表投影，界面按 9 个字段渲染——音量滑块（带「恢复默认」）、三条事件行（开关 + 「试听」「上传」动作区，上传即选中文件即上传）、两个等待开关、重复间隔下拉、系统提醒开关、静音时段行列表（`quiet-hours-editor.tsx`：可增删 `HH:MM` 行，非法行与起止相等的行行内提示且不写入保存值，合法行经 `serializeQuietHours` 回写配置字段）。每个字段带「恢复默认」文字按钮；草稿由共享页按字段投影（`state.field(field)`），卡内不持有第二份草稿，保存唯一入口是宿主配置页底部操作行。`configValuesOf(raw)` 把命名空间扁平值逐字段兜底回 `CONFIG_DEFAULTS`；运行主音量经 `useEffect` 跟随已保存的 `value.volume` 调 `setMasterVolume`。
- **读值与历史键归一**：设置值由 dsh 原生 settings 系统持久化并在标签页间同步；`volume` 只在为数字且落在 `[0, 100]` 时采用，否则回默认 `80`；事件行 `enabled = r?.enabled ?? fallback.enabled`，读到存量旧键 `sound === 'none'` 时归一为 `enabled: false`（仅读取投影、不写回）。`startLegacyMuteMigration(scope)` 在每次加载（`configForms.get(NS)` 可用时）一次性迁移：快照 `ready` 且某事件行仍带旧 `sound: 'none'` 时，经同一 `scope.mutate`（缺席回落 `scope.set`）写入 `{ enabled: false }` 并 `unset` 旧 `sound` 键；幂等判据 = 该行仍带 `sound: 'none'`；写失败静默；快照 `unavailable` 时结束迁移。
- **历史版本变更记录**（原 README 升级注意，按版本保留）：
  - v0.1.0：`settings.yaml` 中可能残留 `mainSessionOnly` 键；自 v0.2.0 起静默保留、不影响功能，插件不读、不写、不清理它；如需清除，手动编辑 `$DSH_HOME/settings.yaml`（默认 `~/.dsh/settings.yaml`）删除该键。
  - v0.2.0 → v0.3.0：设置项键名与取值不变（命名空间当前为 `heavenzhen999-dsh-session-notification`），无需迁移 `settings.yaml`；变化在设置界面——迁入插件配置区的「声音提醒」卡（暂存 + 保存，未保存时卡头有未保存标记）。
  - v0.3.0 → v0.4.0：键名与命名空间不变，`settings.yaml` 无需迁移；遗留 `sound: custom` 读取时自动归一为内置语音；语音资产 `assets/` 随包发布，无需额外操作。
  - v0.5.1 → v0.5.2：适配 dsh `0.1.6-alpha.2` 的每会话一行 `sessionStatus.pendingInteraction`；设置键与命名空间不变，无需迁移。
  - v0.5.2 → v0.6.0（**breaking**）：每行 `sound` 键删除，该行只剩 `enabled` 开关，开启即播该事件的包内语音，上传 mp3 覆盖内置语音；存量 `sound: none` 一次性归一为 `enabled: false` 并清掉该行旧键，其余旧音色值按语音处理；命名空间不变，无需手工迁移。
  - v0.6.0 → v0.7.0（**breaking**）：失败事件（`failed`）及语音资产 `assets/voice/{zh,en}/failed.mp3` 移除，事件只剩完成 / 提问 / 授权三类；存量 `settings.yaml` 的 `failed` 行被忽略而不报错（可手动删除），命名空间与其余键不变，无需迁移。

## 4 客户端装配与国际化

- **组装根** `src/client/index.ts`：`inject = ['slots', 'locale', 'configForms']`（会话打开能力不占 inject，按 `ctx.get('uiWorkspace')` 惰性读取）；`apply(ctx)` 依次：
  1. 字典注册：`ctx.effect` 内 `registerPluginLocale(ctx.locale, NS, dictionaries)`（模块声明合并 `LocaleNamespaceMap[NS] = NotificationsKey`）。
  2. 配置页注册：`configForms` 可用时 `registerBundleConfigPage(...)`（见 §3）。
  3. 旧静音迁移：`configForms.get<ConfigValues>(NS)` 存在时 `startLegacyMuteMigration(scope)`。
  4. locale 接线：`setActiveLocale(ctx.locale.getLocale().active === 'zh' ? 'zh' : 'en')` 并订阅 `ctx.locale.subscribe(sync)`。
  5. 事件流桥：在同一个 `ctx.effect` 内 `createPlaybackBridge()`（`role=play`）与 `createNotificationBridge({ openSession: sessionOpenerOf(ctx) })`（`role=notify`）各自 `start()`，卸载时 `dispose()` 关连接。
- **播放桥** `src/client/behaviors/playback-bridge.ts`：连 `reminderEventsEndpoint('play')` 的 `EventSource`，收到 `play` 帧校验字段后调 `playKindSound(kind, { volume })`（`volume` 为 0–100 配置刻度，播放链归一为 0–1）；按 `occurrenceId` 在本次连接内去重；`EventSource` 缺失或构造失败静默。
- **通知桥** `src/client/behaviors/notification-bridge.ts`：连 `reminderEventsEndpoint('notify')`，收到 `notify` 帧先按 `TURN_END_KINDS` 白名单解析可选 `reason`（缺失或非法只忽略该字段、不丢整帧），再解析可选字符串 `sessionTitle`；以 `NOTIFICATION_TITLE` 为固定标题位、以 `notificationBody(kind, sessionTitle, reason)` 为正文构造浏览器 / Electron 通知，缺原因、旧帧或无标题帧回落对应固定文案；标题缺失不跳过通知，桥不读取或推导标题；只读 `Notification.permission` 不请求，未授权或构造失败静默；点击调注入的 `openSession`，返回 false、Promise 拒绝或会话不存在都忽略；按 `occurrenceId` 在本次连接内去重。
- **会话打开入口**：`sessionOpenerOf(ctx)` 每次点击现取 `ctx.get('uiWorkspace')` 并调 `openSession?.()`，服务缺失即不跳转且不报错。
- **国际化** `src/client/i18n/index.ts`：`NS`、`KEY`（键字面量只写一遍，`NotificationsKey = (typeof KEY)[keyof typeof KEY]`、`zh` / `en` 字典均 `satisfies Record<NotificationsKey, string>`，`dictionaries` 再锁 `Record<Lang, Record<NotificationsKey, string>>`；框架壳文案键取共享 `SHELL_KEY` / `SHELL_TEXT_ZH` / `SHELL_TEXT_EN`（复位按钮用宿主词典「恢复默认」）；`fmt` 从共享包再导出。
- **样式垫片**：`src/client/contracts/css-modules.d.ts` 提供 `*.module.css` / `*.css` 模块声明；样式在 `src/client/components/settings/*.module.css`。

## 5 源码与测试布局

- **入口与共用面**：`packages/dsh-session-notification/src/host/index.ts`（宿主组合根，原样再导出 `Config`）、`src/index.ts`（根代理）、`src/client/index.ts`（browser 组装根）；`src/shared/config.ts`（`CONFIG_DEFAULTS` / `ENTRY_ID`）、`src/shared/config-runtime.ts`（`readConfigValues`）、`src/shared/fields.ts`（字段单表与下拉取值域 `REPEAT_INTERVAL_MINUTES`）、`src/shared/protocol.ts`（两条端点路径与帧版本）、`src/shared/quiet-hours.ts`、`src/shared/reminder-types.ts`、`src/shared/sound.ts`、`src/shared/types/`（`config.ts` 只留 `ConfigValues` / `Config`，`domain.ts` 含 `RepeatIntervalMinutes`）。
- **host 行为与路由**：`src/host/behaviors/config.ts`（`Config` schema）、`signal-source.ts`（`createHostSignalSource`）、`reminder-engine.ts`（`createReminderEngine`、`TimerPort`）、`session-title.ts`（`createSessionTitleLookup`、`normalizeNotificationTitle`、`MAX_NOTIFICATION_TITLE_CHARS`）、`dispatcher.ts`（`createPlaybackHub` / `createReminderDispatcher` / `PlaybackSink`）、`system-notifier.ts`（`createSystemNotifier` / `createNativeNotifier` / `createSessionNavigation` / `NavigationPort`）、`event-stream.ts`（`openEventStream`）；`src/host/routes/index.ts`（`makeRoutes`）、`voice.ts`、`events.ts`。
- **client 行为、设置与契约**：`src/client/behaviors/playback-bridge.ts`、`notification-bridge.ts`、`sounds.ts`（`playKindSound`、`previewKindSound`、`setMasterVolume`、`setActiveLocale`、`unlockAudio`）、`voice-cache.ts`、`custom-audio.ts`；`src/client/components/settings/settings-card.tsx`、`quiet-hours-editor.tsx` 与对应 `*.module.css`；`src/client/i18n/index.ts`；`src/client/contracts/css-modules.d.ts`。

| 目录 / 文件                    | 职责                                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| `src/host/index.ts`            | host 组合根：`inject = ['webServer']`，装配判定链与两条路由，`loader/volatile-update` 驱动引擎重算 |
| `src/index.ts`                 | 根代理：只做 `export * from './host/index.ts'`                                            |
| `src/host/behaviors/`          | `config.ts`、`signal-source.ts`、`reminder-engine.ts`、`session-title.ts`、`dispatcher.ts`、`system-notifier.ts`、`event-stream.ts` |
| `src/host/routes/`             | `index.ts`（路由面清单）、`voice.ts`、`events.ts`                                         |
| `src/shared/`                  | `config.ts`、`config-runtime.ts`、`fields.ts`、`protocol.ts`、`quiet-hours.ts`、`reminder-types.ts`、`sound.ts`、`types/` |
| `src/client/behaviors/`        | `playback-bridge.ts`、`notification-bridge.ts`、`sounds.ts`、`voice-cache.ts`、`custom-audio.ts` |
| `src/client/components/settings/` | `settings-card.tsx`、`quiet-hours-editor.tsx` 与各自 `*.module.css`                   |
| `src/client/i18n/`             | `index.ts`（`NS` / `KEY` / `zh` / `en` / `dictionaries`）                                 |
| `src/client/contracts/`        | `css-modules.d.ts`（`*.module.css` / `*.css` 模块声明）                                     |
| `assets/voice/{zh,en}/`        | 每语种 `completed.mp3` / `question.mp3` / `approval.mp3` 各一份（共 6 个，`tests/package-assets.spec.ts` 守护） |

包根另有 `cordis.patch.yml`（web profile 插入行，`id: heavenzhen999-dsh-session-notification`、`name: '@heavenzhen999/dsh-session-notification'`）、`locale/zh.json` 与 `locale/en.json`（locale 元数据标题「声音提醒」/「Sound notifications」与描述，由 `tests/locale-meta.spec.ts` 守护）、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`。

### 测试布局

- **测试基座**：`packages/dsh-session-notification/vitest.config.ts`；测试命令 `pnpm -C packages/dsh-session-notification test` 恒跑全包（`-- <name>` 过滤不生效）；需要 DOM 的 spec 用文件头 `// @vitest-environment jsdom` 切换；替身在 `tests/stubs/`（`dsh-host-webserver.ts`、`fake-indexeddb.ts`、`ui-primitives.ts`）。
- **宿主判定与通道**：`tests/host/behaviors/reminder-engine.spec.ts`（完成候选、等待策略、后稳定期与按 `jobId` 超时、重复链、静音门禁、配置重算）、`signal-source.spec.ts`（宿主事件到归一化信号的映射、后台任务 `jobIds` 集合、服务缺失降级、首帧快照、订阅清理）、`session-title.spec.ts`（标题读取、规范化/截断与缺失回落）、`dispatcher.spec.ts`（集线器单播与分派双通道）、`system-notifier.spec.ts`（通道选择、回退、点击导航与会话导航端口、标题文案/回落/转义）、`config.spec.ts`（schema 九字段与默认值单一真源）、`scaffold.spec.ts`。
- **宿主路由与装配**：`tests/host/routes/host-entry.spec.ts`（组合根：一次装配的连通性、标题能力注入与卸载、volatile 重算、重入、卸载释放、缺 `webServer` 降级）、`host-playback-notification.spec.ts`（判定到播放/通知通道的端到端连接：标题正文与当前会话声音独立、后稳定期与超时后新任务等待）、`voice.spec.ts`（语音端点的方法 / 参数 / 路径穿越 / 读失败 / 响应头 / `HEAD`，以及真实 `apply(ctx)` 装配）、`events.spec.ts`（事件流按角色登记、单播、断开与错误注销、`400` / `403` / `405` / `HEAD`、心跳、注入集线器）。
- **客户端**：`tests/client/behaviors/playback-bridge.spec.ts`、`notification-bridge.spec.ts`（通知展示、标题正文与无标题回落、点击与去重）、`sounds.spec.ts`（播放链、音量与语言）、`custom-audio.spec.ts`（IndexedDB 单槽读写与校验）、`tests/client/components/settings/settings.spec.tsx`（按包配置槽注册、九字段顺序与默认值、试听 / 上传、静音时段行校验、只读部署）、`tests/client-inject.spec.ts`（inject 契约与两桥装配）、`tests/client/i18n/config-page-keys.spec.ts`、`copy-audit.spec.ts`。
- **共用面与元数据**：`tests/shared/config.spec.ts`、`quiet-hours.spec.ts`、`reminder-types.spec.ts`、`tests/index.spec.ts`（命名空间类型面）、`tests/locale-meta.spec.ts`、`tests/package-assets.spec.ts`（`files` 含 `assets` 与 6 个语音资产存在非空）。
