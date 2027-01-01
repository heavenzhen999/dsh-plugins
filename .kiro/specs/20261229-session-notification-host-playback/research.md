# 差距分析：宿主机判定 + 客户端播放

- 需求：`.kiro/specs/20261229-session-notification-host-playback/requirements.md`（8 个需求域）
- 代码基线：本 worktree `packages/dsh-session-notification`
- 语言：zh
- 方法：读需求与现有实现结构、配置 schema / 字段表 / 设置卡 / 测试布局；对照宿主侧已有集成点做映射；未知项标 `Research Needed`，留给 design 阶段。

## 1. 现状调查

### 1.1 现有包结构

| 面 | 现有文件 | 职责 |
| --- | --- | --- |
| 入口 | `src/index.ts` | 转发 host 入口 |
| host | `src/host/index.ts`、`src/host/behaviors/config.ts`、`src/host/routes/voice.ts` | 仅注册语音字节转发路由，并导出 `Config` schema；不持有会话状态 |
| shared | `src/shared/config.ts`、`fields.ts`、`sound.ts`、`protocol.ts`、`types/*` | `CONFIG_DEFAULTS`、字段单表、事件/语种常量、协议路径与类型 |
| client | `src/client/index.ts` | 注册 locale / 配置页；订阅 `uiSession.sessionStatus` 与 `ctx.sessions.list`，起客户端引擎 |
| client 判定 | `src/client/behaviors/status-frame.ts`、`engine.ts` | 把会话状态快照差分；按 `parentId` 聚根；整树空闲 + 250/1200ms 稳定窗口；挂起请求按 `kind+key` 去重（容量 10） |
| client 播放/配置 | `sounds.ts`、`voice-cache.ts`、`custom-audio.ts`、`components/settings/settings-card.tsx`、`i18n/index.ts` | Web Audio 播放、内置语音缓存、上传 mp3、设置卡、字典 |

### 1.2 既有约定与约束

- **污染边界**：`src/client/**` 不得以任何形式引用 `src/host/behaviors/config.ts`（含 `import type`），否则 `@deepseek-ai/schemastery` 被拖入浏览器 bundle；值面默认值与类型在 `src/shared/config.ts`，host schema 只从它派生。
- **配置形态**：host `Config` 是 `z.object`，字段全部 `.volatile()`（只允许叶子）；当前 `CONFIG_DEFAULTS` 为 `{ volume: 80, completed/question/approval: { enabled: true } }`。设置值由 dsh 原生 settings 持久化并在标签页间同步；client 通过 `configForms.get(NS)` 读取、`scope.mutate/set` 写入。
- **配置字段单表**：`src/shared/fields.ts` 的 `CONFIG_FIELD_TABLE` 是渲染顺序与默认值单源；目前支持 `slider` / `boolean` 两种字段形态，设置卡用共享 `SettingsFieldRow` / 自定义事件行渲染。
- **设置页**：当前是一个自定义 `SettingsCard`，包含音量滑块与三个事件行（试听 / 上传）；注册走 `registerBundleConfigPage`（包详情页整包槽），不走聚合 Tab。
- **客户端触发**：`startEngine` 是纯客户端引擎，输入只有 `uiSession.sessionStatus` + `sessions.list` 两路快照；没有 host→client 指令通道，没有跨标签页选主；`played` 是内存 Set（容量 10），刷新即清空。
- **host 现状**：`inject = ['webServer']`，只注册 `GET|HEAD /dsh-session-notification/voice`；没有订阅任何宿主事件、没有 jobs/后台任务访问、没有系统通知能力。
- **测试布局**：`tests/client/behaviors/*`（status-frame / engine / sounds / e2e-playback / e2e-resolution）、`tests/client/components/settings/settings.spec.tsx`、`tests/client/i18n/*`、`tests/host/behaviors/config.spec.ts`、`tests/host/routes/*`、`tests/index.spec.ts` 等；测试用 jsdom + 手写 stub，无真实宿主。
- **文档**：`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md` 是既有事实/限制载体。

### 1.3 需求—资产映射与差距标签

| 需求域 | 现有可复用资产 | 差距 | 标签 |
| --- | --- | --- | --- |
| R1 宿主统一判定、多页面只响一次、无页面可系统提醒 | `sounds.ts` 播放链、语音端点、首帧基线思路 | 无宿主判定引擎；无 host→client 指令通道/一次性播放认领/选页机制；无页面时没有宿主侧送达路径 | Missing |
| R1（续） | `startEngine` 的整树空闲/去重思路 | 页面关闭后状态与计时器消失；多页面各自运行客户端引擎 | Constraint |
| R2 主会话事件范围、子 Agent 静默 | `status-frame.ts` 的 `origin` 三态与 `parentId` 聚根；`shouldPlay` 只放行 main | 宿主侧如何取得同等的来源/父子/挂起事件事实未知 | Missing / Unknown |
| R3 等待后台任务 / 等待子 Agent / 30 秒超时 | 整树空闲 + 稳定窗口（250/1200ms） | 无 jobs / 后台任务 / 子 Agent 活动查询；无「等待中会话重新 running 则取消」的宿主侧状态机；30 秒超时不存在 | Missing / Unknown |
| R4 未处理重复提醒 | 挂起 `kind+key` 去重、`MAX_PLAY_MEMORY` | 无重复提醒计时器/状态；无「已处理」信号来源与取消规则；无配置项与字段 | Missing |
| R4（续） | — | 多页面/无页面期间重复计时必须由宿主持有；当前全部在 client 内存 | Constraint |
| R5 系统提醒 | — | 无系统通知通道；桌面端原生通知与 Web 浏览器通知的宿主/客户端归属与权限处理未知；无点击回会话能力 | Missing / Unknown |
| R6 静音时段（多组、跨 00:00） | `CONFIG_FIELD_TABLE` 设计模式 | 无时间区间数据结构、无本地时间判定工具、无多组时间列表控件；当前字段形态只有 slider/boolean，且静态设置卡没有列表编辑 | Missing |
| R7 新增 5 项配置、保留原项 | `CONFIG_DEFAULTS`、host schema、`fields.ts`、设置卡、i18n、旧键兼容/迁移逻辑 | 新增字段（boolean / 枚举数值 / 多组时段数组）的 schema 与表单形态未定；旧设置持续读取需保留 | Missing / Constraint |
| R8 降级与静默边界 | 现有「状态快照缺失即静默」「声音失败静默」 | 宿主服务缺失（无 session/event、无 jobs、无通知能力）时的降级路径未定义 | Unknown |

### 1.4 技术需求提炼

- **数据模型**：配置值面扩展（5 个新键）、提醒事件模型（事件种类/会话/请求键/时间/触发原因）、重复提醒状态（会话/请求键/下次时间/是否已处理）、静音时段区间集合、已提醒记录（跨页面/重启语义待定）。
- **服务/接口**：宿主事件订阅（会话、审批、提问、后台任务/活动）、宿主→客户端播放指令通道、客户端播放认领/回执、系统通知发送与点击回调、配置读写与校验、必要的 locale 文案。
- **业务规则**：整树空闲、子 Agent 等待、后台任务等待与 30 秒超时、重新运行取消、重复提醒间隔与处理即停、静音命中优先级与跨午夜、无页面不补发历史、首帧基线。
- **非功能**：多页面下同一事件仅一次；页面关闭仍有系统提醒（系统提醒开关开启时）；宿主状态不可用时 fail-closed 静默；不向浏览器 bundle 引入 schemastery；设置保存后即时生效；旧配置兼容。

## 2. 需求可行性分析

- **R1/R3/R4/R5 是本次主要复杂度来源**：它们要求把判定状态、计时器与去重从页面搬到宿主，并新增页面外通道。前者可沿用现有「状态快照 + 边沿」的业务规则，但宿主侧数据源、计时器生命周期、跨页面认领都需要新建。
- **R2 可沿用既有语义**：`origin` 三态与父子聚根、只提醒主会话的规则已经在 client 有实现；难度主要在宿主侧是否有等价字段。
- **R6/R7 的配置面比算法更难**：静音时段是多组 `{start,end}` 数组，当前共享字段形态没有时间选择器与列表编辑器；需要确认设置系统的数组/嵌套字段能力与校验方式。
- **R8 不能沿用旧假设**：现有「无 `uiSession.sessionStatus` 时整包静默」逻辑以客户端为准；迁到宿主后需重新定义哪些宿主能力缺失时静默、哪些可降级。
- **复杂度信号**：不是纯 CRUD；涉及宿主事件/后台任务集成、跨进程传输、状态机、系统通知与新的设置控件，属中等偏大的集成型改动。

### Research Needed

1. **宿主事件与状态来源**：`session/event` 的事件负载、审批/提问事件、如何取得会话 `origin` / `parentId` / `running` / `pendingInteraction` / 结束原因；宿主侧是否已有可订阅的会话状态表或 activity 服务。
2. **后台任务与子 Agent**：宿主如何枚举当前会话的 jobs / 后台任务 / 子 Agent 活动，如何得知「全部结束」与取消信号；与现有 `sessions.list.parentId` 的对应关系。
3. **宿主→客户端通道**：现有宿主插件可用的客户端连接/推送能力（例如 SSE / webServer 路由 / 客户端连接服务），如何做一次性播放认领与多页去重；现有 `dsh-im-union`、`dsh-notify-say` 等第三方插件的宿主侧做法可作参考。
4. **系统通知**：桌面端宿主侧是否提供原生系统通知 API（或只能由客户端 `Notification` 发出）；Web 端浏览器通知的权限与点击回会话（`uiWorkspace.openSession` / 路由）；无页面时由谁弹出通知。
5. **配置与设置形态**：宿主 settings schema 是否支持数组/对象字段与自动表单；`configForms` 的 scope 能否承载时间列表；共享 `CONFIG_FIELD_TABLE` 是否需新增字段形态，以及 `R-CONFIG-*` 条款对多行列表的约束。
6. **宿主版本兼容**：当前库对低版本宿主（0.1.x/0.2.x）的注入与服务缺失行为；`inject` 新增服务后是否会在旧宿主加载失败或静默降级。
7. **测试与打包**：host 端新增测试如何模拟事件与通知；client bundle 与 host bundle 的入口/导出与 tsdown 配置是否要新增文件；`dsh-session-notification` 现有 `files` 白名单是否需调整。

## 3. 实施方式选项

### 方案 A：扩展现有客户端组件（不推荐）

- 在 `engine.ts` / `client/index.ts` 中加分叉、延时字段与浏览器 `Notification`，配置项扩展到现有设置卡。
- 复用现有资产最多、改动集中在 client；但无法满足 R1「页面关闭仍提醒」「多页只响一次」与 R3「后台任务等待」——客户端拿不到 jobs 与宿主事件；继续在页面内加计时器也无法避免浏览器节流。
- 取舍：新增文件少，但需求 1/3/5 无法真正达成，且会让 `engine.ts` 继续膨胀。仅在用户愿意放弃页面关闭提醒时才有意义。
- 工作量：S–M；风险：高（需求不满足）。

### 方案 B：新建宿主判定引擎 + 客户端播放链（推荐）

- 在 `src/host/` 新增提醒判定模块（订阅宿主会话/审批/提问/后台任务事件，维护候选提醒、等待策略、重复提醒、静音时段、去重与系统提醒），通过新增宿主路由/连接向客户端下发一次性播放指令；客户端保留 `sounds.ts` / 语音缓存 / 自定义音频播放链，只负责执行播放与设置卡呈现。
- 配置面在 `src/shared/config.ts` / `fields.ts` 扩展 5 个字段，host schema 与 client 设置卡同步；静音时段做多组时间行控件。
- 取舍：满足全部需求且边界清晰，可把「判定」与「播放」分别单测；新增宿主代码与传输通道，需设计重连/无页面/权限失败等边界。与用户已选「方案 C」相符（宿主判定 + 客户端播放）。
- 工作量：M–L；风险：中（取决于宿主 API 与服务可用性）。

### 方案 C：宿主判定 + 保留客户端引擎作降级兜底

- 以方案 B 为主路径；当宿主侧服务（会话事件/后台任务）缺失时，退回现有 client 引擎按 `sessionStatus` 判定并播放。
- 优点：旧宿主仍能用；缺点：两套判定源同时存在，需解决「宿主已判定、client 又判定」的重复提醒与配置一致性，测试面翻倍；且旧宿主本身不具备本 feature 核心能力，降级价值有限。
- 工作量：L；风险：高（双源一致性）。

## 4. 工作量与风险

- **建议方案**：方案 B（宿主判定引擎 + 客户端播放链 + 配置/设置扩展）。
- **工作量**：M–L（约 5–10 天量级）；依据：新增宿主模块、跨进程通道、5 个配置项与新表单控件、系统通知通道、大量单测与 fixture。
- **风险**：中。最大未知是宿主事件/后台任务/系统通知 API 的具体可用性（见 Research Needed 1–6），其次是静音时段数组表单与现有设置 schema 的匹配度。
- **建议设计阶段优先确认**：
  1. 宿主侧数据源（事件/状态/后台任务）与客户端下发通道；
  2. 系统提醒的宿主/客户端归属与无页面场景；
  3. 静音时段数据结构与表单控件；
  4. 单页/多页的播放认领与失败回退；
  5. 旧配置兼容与宿主服务缺失时的降级口径。

---

## 5. 设计阶段 discovery 与综合（2026-12-29）

### 5.1 咨询依据

- 已加载 `kiro-heaven-custom`、`kiro-spec-design`、`session-hygiene`、`dsh-doc`；按 `design-discovery-light.md`（既有系统扩展）执行轻量集成发现，并用 `design-synthesis.md` 做泛化/采纳/简化审视。
- 核对既有实现：`packages/dsh-session-notification/src/**`、`packages/dsh-plugin-shared/src/client/components/settings/*`、`packages/dsh-cost-panel/src/host/behaviors/{config,install,usage-index}.ts`（宿主 `session/event` 订阅与 `ctx.get('sessions')` 读取范式）、`packages/dsh-git-worktree/src/host/index.ts`（`agent/*` 事件订阅）、`packages/dsh-prompt-hub/src/host/index.ts`（路由装配范式）。
- 仓库标准约束：`docs/standards/06-主机运行时.md`（`R-HOST-CONFIG-FILE` / `R-HOST-CURRENT-VALUE` / `R-HOST-APPLY-REENTRANT` / `R-HOST-EFFECT-DISPOSER` / 路由围栏与 IO 助手）、`docs/standards/07-客户端运行时与界面.md`（`R-CLIENT-I18N-INDEX-FILE` / `R-CLIENT-INDEX-FILE` / `R-CLIENT-COPY-T` / `R-CLIENT-DISPOSER-EFFECT`）。

### 5.2 关键发现与决策

1. **宿主侧无需新外部依赖**：仓库已有插件通过 `ctx.on('session/event', (session, event) => …)`、`ctx.on('agent/status' | 'agent/error')`、`ctx.get('sessions')` 与 `ctx.jobs` 读取会话/后台活动；本设计把这些原始信号收进单一 `HostSignalSource` 适配器，引擎只消费归一化信号。具体事件名与服务形状在实现时按运行宿主类型核对，适配器之外不直接触碰宿主事件名。
2. **配置面的可写性**：现有 host `Config` 依赖 schemastery，volatile 只能落叶子；`src/shared/config.ts` 的 `CONFIG_DEFAULTS` 是唯一默认值来源。`quietHours` 采用**序列化字符串**（每行 `HH:MM-HH:MM`，换行分隔）存于 volatile 标量字段，客户端设置卡渲染为多组时间行并在编辑期校验；解析/校验/命中判定放在 `src/shared/quiet-hours.ts`，供 host 与 client 复用。这样不引入数组/嵌套 volatile 风险，也不改变现有设置页框架。
3. **多标签页与无页面**：采用「宿主判定 + SSE 播放通道 + 单播选一个客户端 sink」的形态；宿主维护当前连接页面集合，每个 occurrence 只向一个 sink 发 `play` 帧，页面不承担判定与去重。无页面时声音自然跳过；系统提醒按「已连接页面优先（Electron 渲染层 `Notification` 或浏览器 `Notification`），无页面时走宿主原生通知适配器」处理，通知能力缺失按需求 8.4 静默跳过。
4. **旧客户端引擎退场**：`engine.ts` / `status-frame.ts` 的整树判定逻辑迁入宿主 `reminder-engine.ts`，客户端只保留播放链（`sounds.ts` / `voice-cache.ts` / `custom-audio.ts`）。这样避免「宿主判定 + 客户端旧引擎」双源重复提醒，也减少客户端测试与包的认知负担。
5. **不采纳现成调度/通知库**：重复提醒与等待超时用宿主 `setTimeout` 调度器（可注入时钟，便于单测），不需要引入外部依赖；系统通知用现有平台能力/Node 子进程桥接（失败静默），具体适配器封装接口便于 mock。符合「最小设计、接口可扩展」的简化原则。
6. **「工作段/完成候选」泛化**：把「完成」「等待子 Agent」「等待后台任务」统一成一个 `CompletionCandidate` 状态机（根会话 + 等待条件 + 超时时间），而不是三套独立计时器；把「提问/授权」统一成 `PendingInteraction`（kind + key + 重复调度），减少分支。

### 5.3 仍留待实现期核对的 Research Needed

- 宿主 `ctx.on('session/event')` 事件名与载荷字段的准确形状（`turn/end` 的 reason、`tool/call` 的 ask 工具白名单、`approval/asked/decided` 的 id）；
- 宿主 `ctx.jobs` 的订阅方式与「当前会话后台任务」的关联字段；
- 宿主侧桌面原生通知与点击回会话的可用能力（Electron Notification / 深链）；Web 端页面浏览器通知权限与 `uiWorkspace.openSession` 的注入面；
- schemastery 对 `z.union` 数值枚举与 `.volatile()` 的兼容写法（实现时跑 `pnpm check:host` 校验）。

---

# 差距分析：等待后稳定期 + 系统通知显示会话标题（2027-01-01 增量）

- 需求：同目录 `requirements.md`（2027-01-01 修订稿：需求 2.6、需求 3.7–3.10、需求 5.8–5.11；`spec.json` 当前 `phase = requirements-generated`、`requirements.approved = false`，本分析按修订稿进行）。
- 代码基线：本 worktree `packages/dsh-session-notification`（线上已实现的 host 判定 + client 播放链路，对应 0.4.0）。
- 语言：zh。方法：读 host 判定引擎、信号源、分派器、系统通知通道、共享协议、客户端通知桥与装配、相关测试与限制文档；对照宿主会话标题服务核对可行性；未知项标 `Research Needed`。

## 1. 现状调查（本次相关面）

| 文件 | 现有职责 / 与本次需求的关系 |
| --- | --- |
| `src/host/behaviors/reminder-engine.ts` | 完成候选状态机：`reconcileWaiting`（约 380–395 行）在 `waitingSubagents` / `waitingJobs` 都为假时**立即** `emitCompleted`；`expireBackground`（347–353 行）超时后若不再等子 Agent 也立即发出；`armSettle`（365–377 行）按 `hasDescendant` 选 250 / 1200 ms，且内部先 `resetCandidate` 清掉 `jobsTimedOut` 等全部候选状态。 |
| `src/host/behaviors/signal-source.ts` | 订阅 `session/event`、`agent/status`，首帧读 `ctx.sessions` / `ctx.agents`；只输出 `activity` / `turnEnd` / `pending` / `jobs` 等归一化信号，**不携带会话标题**。 |
| `src/host/behaviors/dispatcher.ts` | 把一条 `ReminderDecision` 拆成 `play` 帧与 `notify` 帧；`notify` 帧形状 `{ type, occurrenceId, sessionId, kind }`，**无标题字段**。 |
| `src/host/behaviors/system-notifier.ts` | 通知文案只由 `NOTIFICATION_TITLE = 'DeepSeek Harness'` 与 `NOTIFICATION_BODIES[kind]` 固定常量生成（`defaultText` 185–187 行）；`NativeNotifierPort.notify({ sessionId, kind })` 入参**无标题**；四条原生通道（Electron、terminal-notifier、osascript、notify-send、PowerShell toast）共用 `NotificationText`；命令参数经 `appleScriptString` / PowerShell 单引号双写做**引号/反斜杠**转义，未处理换行等控制字符。 |
| `src/client/behaviors/notification-bridge.ts` | 客户端通知显示只用固定 `NOTIFICATION_TITLE` + `NOTIFICATION_BODIES[kind]`（`show` 133–147 行）；`parseNotifyFrame`（72–88 行）只认 `type/occurrenceId/sessionId/kind` 四个字段，多余字段丢弃。 |
| `src/client/index.ts` | 装配通知桥时只注入 `openSession`；不读取会话标题。 |
| `src/host/index.ts` | 组合根：`createSystemNotifier({ hub, native: createNativeNotifier({ navigation }) })`，`inject = ['webServer']`；未使用 `sessionTitle` 服务。 |
| `src/shared/reminder-types.ts` | `ReminderDecision` 无标题；`ReminderFrame` 的 `notify` 变体无标题；固定文案常量在 80–87 行；`SETTLE_MS = 250`、`TREE_SETTLE_MS = 1200`、`BACKGROUND_WAIT_TIMEOUT_MS = 30_000`。 |
| 宿主能力（DSH 0.4.0-rc.2，已核对安装包源码） | `@deepseek-ai/dsh-session-title` 提供 `ctx.sessionTitle.get(session)`（返回 `{ title, ... }` 快照或 `undefined`）；会话对象由 `ctx.sessions.get(sessionId)` 取活会话。标题是会话事件 `session/title` 的折叠结果，可能为空（尚未接受标题）或会话非活跃。插件当前未声明该服务，也未读取标题。 |
| 测试 | `tests/host/behaviors/reminder-engine.spec.ts`（1088 行；等待子 Agent 254–293、等待后台任务 295–363、取消与重算 364–397、首帧 398–421、整树完成与多根 422–494、信息缺失 495–520）多数用例以「等待条件清空后立即发声」为前提；`tests/host/behaviors/system-notifier.spec.ts`、`tests/client/behaviors/notification-bridge.spec.ts`、`tests/host/behaviors/dispatcher.spec.ts`、`tests/shared/reminder-types.spec.ts`、`tests/host/routes/host-playback-notification.spec.ts` 断言固定文案与 `notify` 帧形状。 |
| 文档 | 包 README、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md` 描述固定通知文案与「全部子 Agent 结束后发出」；本次行为变化后需同步。 |

### 既有约定与约束

- 判定在宿主内存态、信号经归一化层进入引擎，引擎不直接触碰宿主事件名与服务（沿用 `signal-source.ts` 收口模式）。
- `inject` 目前只有 `webServer`；新增可选宿主能力应按现有惯例用 `ctx.get(...)` 惰性读取并 fail-open（服务缺失不阻断插件加载）。
- 声音通道与系统通知通道互相独立（`dispatcher` 中两路各自 try/catch）；多页面单播按登记顺序第一条可写连接。
- `ReminderFrame` 是宿主→客户端唯一协议面，客户端按字段逐项收窄解析；新增字段必须向后兼容（旧客户端忽略、新客户端缺字段有回落）。
- 原生通知命令桥使用同步 `execFileSync` + 白名单文案模板；把用户内容派生出的会话标题送进命令参数，会扩大注入/转义面。
- 宿主端测试用注入替身（假计时器、假通知端口、假 hub）；`host-playback-notification.spec.ts` 有按真实毫秒等待的集成式用例。

## 2. 需求—资产映射与差距标签

| 需求 | 现有可复用资产 | 差距 | 标签 |
| --- | --- | --- | --- |
| R2.6 当前查看的主会话完成仍播提示音 | 现有 `play` 帧与声音通道、事件开关；`dispatcher` 对声音与系统通知独立投递 | 无功能缺口；需保证新增标题只作用于通知、不改声音判定，并补回归用例 | Constraint |
| R3.7 等待条件解除后再等固定 1200 ms | `candidate` 阶段（`idle/settling/waiting/done`）、`SETTLE_MS`/`TREE_SETTLE_MS`、注入计时器与 `tick` | 无「等待后稳定期」：`reconcileWaiting` 在条件清空瞬间立即 `emitCompleted`；无固定 1200 ms（现有 `armSettle` 按 `hasDescendant` 在 250/1200 间切换） | Missing |
| R3.8 稳定期结束仍空闲才发一次 | `expireSettle` 的到期复查与 `emitCompleted` 去重（`phase='done'`） | 需把「等待条件清空」从即时发出改为进入可取消的稳定期，并在到期再判主会话运行态与等待条件 | Missing |
| R3.9 稳定期内主会话重新运行则取消 | `applyRootActivity` 在 `running` 时 `resetCandidate`（清计时器） | 取消路径已存在；新稳定期必须挂入同一计时器与取消面 | Constraint |
| R3.10 后台超时同样过稳定期且不重入等待 | `expireBackground`、`jobsTimedOut`、`BACKGROUND_WAIT_TIMEOUT_MS` | `armSettle`/`resetCandidate` 会清 `jobsTimedOut`；若复用会再次进入 `waitingJobs` 并在 30 s 后重复超时，形成循环 | Constraint / Missing |
| R5.8 通知显示对应会话标题 | `NotificationText`（title/body）、四条原生通道与客户端 `Notification` 共用标题位；宿主有 `sessionTitle.get(session)` 能力 | 判定决定、分派器、`notify` 帧、客户端解析与显示、原生端口都不携带/不读取标题；也无标题解析模块 | Missing |
| R5.9 标题不可用时回落固定文案 | 现有固定 `NOTIFICATION_TITLE`/`NOTIFICATION_BODIES` 可直接作回落 | 需定义「不可用」边界（服务缺失、会话非活跃、标题尚未产生、空白/纯空白）与回落路径，且不能阻断声音/通知 | Missing |
| R5.10 加标题不改声音与当前会话播放 | 声音帧不含标题；`dispatch` 两路独立 | 无缺口；需用例锁定（标题缺失/存在都不影响 `play` 帧） | Constraint |
| R5.11 通知不含消息正文与凭据 | 现有通知只用固定常量，天然满足 | 标题来自会话自动/用户命名，可能含引号、换行或长文本；原生命令桥当前只转义引号/反斜杠，需核定控制字符与长度处理 | Constraint / Unknown |

## 3. 实施方式选项

### 方案 A：扩展现有组件（逐层加字段）

- 改动：`reminder-engine.ts` 增加「等待后稳定期」分支（或新阶段）；`dispatcher.ts` 组装 `notify` 帧时带上标题；`shared/reminder-types.ts` 的 `notify` 帧与协议测试扩展；`system-notifier.ts` 的端口入参与文案生成接受可选标题；`client/behaviors/notification-bridge.ts` 解析并显示标题（旧帧无标题回落）；`host/index.ts` 注入标题解析函数（经 `ctx.get('sessions')` + `ctx.get('sessionTitle')`）。
- 优点：新增文件最少，完全沿用既有两路通道与测试替身；改动点集中于已有职责。
- 缺点：`reminder-engine` 状态机与 `system-notifier` 的文案/转义逻辑进一步变重；标题解析散在组合根与通知通道之间，职责边界要靠设计约束。
- 工作量 S–M；风险 中（原生命令转义与既有定时测试面）。

### 方案 B：新建组件（独立标题解析 + 通知文案组装）

- 改动：新建宿主 `SessionTitlePort` 适配（读 `sessionTitle` / `sessions`，输出规范化标题或 `undefined`）与 `NotificationComposer`（标题 + 类别 → `{title, body}`，统一做空白折叠/长度上限/回落）；`system-notifier` 只消费组装好的文本；`reminder-engine` 仅做稳定期修改；`notify` 帧带 `title`；客户端通知桥消费 `title` 或回落。
- 优点：标题来源、规范化、回落、通道文案分层清晰，可各自单测；引擎改动面最小。
- 缺点：新增 1–2 个模块与端口类型，对本次体量略重；仍需逐层改协议与显示。
- 工作量 M；风险 低–中（新增面清晰，主要风险仍是原生转义）。

### 方案 C：混合（引擎内改稳定期 + 小标题端口）

- 改动：稳定期作为 `reminder-engine` 既有候选状态机的分支（不新增文件）；标题解析/组装抽成一个小的宿主端口模块（或在 `host/index.ts` 以注入函数 + 纯函数组合实现），经 `system-notifier` 注入的 `resolveTitle` 在**投递当下**取标题；`notify` 帧可选 `title`，客户端缺省回落固定文案；原生端口接收 `{ sessionId, kind, title? }` 并复用现有 `NotificationText`。
- 优点：引擎自身维持单职责（只管判定与计时）；标题的「现取、归一、回落」独立可测；改动文件数适中。
- 缺点：跨 5 个文件（引擎、组合根/标题端口、分派器或通知器、共享协议、客户端桥）联动，需要一组契约测试兜底。
- 工作量 S–M；风险 中。

## 4. 工作量与风险

- **工作量：S–M**（约 1–3 天）。依据：判定状态机只加一个「等待后稳定期」分支与超时标志保护；标题链路需贯穿宿主解析 → 通知文案 → 共享帧 → 客户端显示 → 原生四通道，并同步一批旧断言与文档。
- **风险：中**。主要来自三处：① 一批既有测试以「等待清空即发声」和固定文案为期待，需要按新行为改写而不是补新用例了事；② 标题是用户内容派生物进入原生命令桥，转义/控制字符/长度处理不严会变成注入或展示缺陷；③ 标题服务是可选能力，缺失、会话非活跃、标题尚未生成等回落路径必须覆盖，且不能影响声音与「无页面」原生通道。
- **倾向**：方案 C（引擎内改稳定期 + 独立标题端口/纯函数），兼顾引擎职责与标题可测性；最终取舍留 design 阶段。

## 5. Research Needed（留待 design）

1. **标题读取时机与生命周期**：`ctx.sessionTitle.get(session)` 只对活会话有值；通知发出当下（含原生无页面路径）根会话是否一定仍在 `ctx.sessions`？标题在首轮结束后才由标题服务生成的概率与回落表现；是否需监听 `session/title` 缓存（不建议引入额外状态，但需设计确认）。
2. **标题在通知里的落位**：放通知标题位还是正文（含「会话『<标题>』已完成」式拼接）？浏览器通知、Electron 通知、terminal-notifier、osascript、notify-send、PowerShell toast 的标题/正文长度与截断行为是否一致；中文与超长标题如何处理。
3. **原生命令桥的安全处理**：会话标题可含换行、引号、反斜杠、分号、超长文本；`appleScriptString` / PowerShell 转义是否需补换行/控制字符折叠或先做标题规范化（去控制字符、限长、折叠空白）后再生文案。此项需在 design 给出明确规则与负例。
4. **协议向后兼容**：`notify` 帧新增可选 `title` 时旧客户端（只认四字段）与新客户端（无标题回落）的行为；`ReminderDecision` 是否带标题，或只在分派/通知时现取（建议后者，避免标题在判定与投递之间变化）。
5. **旧断言与文档同步清单**：`reminder-engine.spec.ts` 等待相关用例（254–397、422–520 行）、`system-notifier.spec.ts` 固定文案断言、`notification-bridge.spec.ts`、`dispatcher.spec.ts`、`reminder-types.spec.ts`、`host-playback-notification.spec.ts`；包 README、内部契约与 `docs/limits/session-notification.md`。
6. **证明力要求**：稳定期行为需用注入计时器用例证明「立即不响 / 窗口内唤醒取消 / 窗口满仍空闲响一次 / 超时路径不重入等待」；标题需同时覆盖宿主客户端帧与原生通道、标题缺失回落的路径，避免只断言文案常量。

## 6. 建议

- 进入 `/kiro-spec-design 20261229-session-notification-host-playback`，在设计中明确：稳定期在候选状态机中的位置与 `jobsTimedOut` 保护规则；标题解析端口、通知文案组装与规范化规则；`notify` 帧可选标题的兼容策略；原生通道转义/落位方案；以及上述旧测试与文档的同步清单。
- 需求当前未获批准（`requirements.approved = false`）；如需先修订需求，请先处理再进入 design。

---

# 设计发现与综合（2027-01-01）

- 已咨询技能：`kiro-heaven-custom`、`kiro-spec-design`、`session-hygiene`（按本仓覆盖层先加载定制层）；steering 目录仅含 `roadmap.md`，设计沿用既有宿主判定/客户端播放架构，不新增依赖。
- 轻量发现（扩展类）：重新核对 `reminder-engine.ts`、`signal-source.ts`、`dispatcher.ts`、`system-notifier.ts`、`shared/reminder-types.ts`、`client/behaviors/notification-bridge.ts` 与宿主组合根；核对宿主 DSH `dsh-session-title` 服务。

## 1. 宿主标题能力（一手源码核对）

- 宿主服务 `sessionTitle` 提供 `get(session): SessionTitleSnapshot | undefined`，快照含 `title`；`ctx.get('sessionTitle')` 与 `ctx.get('sessions').get(sessionId)` 是宿主消费方（`dsh-api-session-controller`、`dsh-schedule` 等）的现有读法；未挂载标题服务或标题尚未折叠时返回 `undefined`。
- 结论：不新增宿主依赖注入项，选用可选读取 + 失败回落；标题在通知投递时现取，可拿到用户重命名后的最新值，而不把标题写进 `ReminderDecision`。

## 2. 综合（泛化 / 自建或采纳 / 简化）

1. **泛化**：两个增量都是「把最终判定推迟到真正发生的那一刻」：完成提醒在最后一个等待条件清空后再过一个固定稳定期，标题在通知发出时现取。据此把「判定状态」与「展示数据」分离，判定不缓存标题。
2. **采纳既有能力**：采纳宿主 `sessions` / `sessionTitle` 服务，不从会话日志解析标题；采纳既有 `TimerPort`、`SETTLE_MS` / `TREE_SETTLE_MS` 与共享通知文案结构。仅自建最小的 `SessionTitleLookup` 适配、标题规范化纯函数和 `notificationBody` 拼接函数。
3. **简化**：不新增状态阶段，复用 `settling` 并以 `settleOrigin` 区分初始窗口与后稳定期；不新增标题缓存、不新增配置项、不改 SSE 版本。后台超时保护从「候选级布尔值」改为「按宿主 `jobId` 的候选级集合」——宿主任务事件本身带 `jobId`，直接复用，不新增外部依赖。后稳定期使用独立常量 `POST_WAIT_SETTLE_MS=1200`，避免复用初始窗口的 250/1200 分支。

## 3. 拍板的设计决定

- 等待后稳定期固定 1200 ms；入口保留 `timedOutJobIds`，到期重算等待条件，主会话运行取消，已超时任务不重入等待，超时后新 jobId 仍作为新的等待条件。
- 系统通知标题位保持 `DeepSeek Harness`，会话标题拼进正文（`会话「<title>」…`）；无标题回落原固定文案；标题只进入通知路径，声音与当前查看会话的播放不变。
- `notify` 帧新增可选 `sessionTitle`；标题由 `SessionTitleLookup` 读取并规范化（控制字符/双向控制符折叠、空白收敛、120 码点上限），失败返回 `undefined`，通知通道不抛错。
- 初始稳定窗口、30 秒后台超时口径、旁支会话归属 TODO 均不改。

## 4. 旧测试与文档同步

实现阶段同步 `reminder-engine.spec.ts`（等待清空不再立即发出、按 jobId 超时）、`signal-source.spec.ts`（jobs 信号改为活跃 jobId 集合）、`system-notifier.spec.ts`（固定文案改为有/无标题两路）、`notification-bridge.spec.ts`、`dispatcher.spec.ts`、`reminder-types.spec.ts`、`host-entry.spec.ts`、`host-playback-notification.spec.ts`；文档同步包 README、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md`。旁支 TODO 保持在 `docs/todo/20270101-session-notification-premature-completion.md`。

## 5. 设计评审修订（2027-01-01）

- 首轮 `validate-design` 指出：候选级 `jobsTimedOut` 会连同「超时后新启动的后台任务」一起抑制，与需求 3.3 / 3.8 冲突，也超出 3.10 只针对「该后台任务」的范围。
- 修订：`HostSignal.jobs` 由计数改为按 owner 发布的完整活跃 `jobIds` 集合（取宿主 `job/registered` / `job/settled` 的 `data.jobId`，`data.owner` 归属）；引擎候选保存 `timedOutJobIds`，只排除超时当时活跃的任务 ID。超时后新出现的 jobId 仍是等待条件，直到它结束或也超时。
- 说明：没有采用「调整需求为统一超时」的口径，因为当前已批准需求 3.8 要求新的等待条件成立时不发提醒、3.10 只要求 `该后台任务` 不重入等待。
