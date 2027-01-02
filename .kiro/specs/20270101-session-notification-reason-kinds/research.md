# 调研与设计决策

## 概要

- **功能**：`20270101-session-notification-reason-kinds`（B-10 通知原因分类）
- **调研范围**：扩展既有系统（宿主判定 + 事件流帧 + 客户端通知桥 + 原生通知适配）
- **需求基线**：`requirements.md`（5 条需求，28 条验收标准）
- **关键发现**：
  - 宿主 `signal-source.ts` 已订阅 `turn/end`，但只归一为 `completed / error / aborted / unknown`，`blocked` 被并入 `unknown`；`reminder-engine.ts` 仅在 `aborted` 时清理挂起请求，完成提醒完全不读回合结束原因。
  - 宿主→客户端已有两条事件流帧（`play` / `notify`）与单播集线器；客户端通知桥只按事件种类取固定文案，不读会话状态，也不含原因字段。既有只读面 `sessionStatus.completionUnread / completionFailed` 只区分「未读完成」与「出错」，且只供宿主 GUI 使用，不覆盖中止与阻塞。
  - 仓库既有规范明确失败事件（`failed`）与独立失败音效已在 v0.7.0 移除；本轮不恢复新事件种类或音效，最小改动是在既有完成类提醒上携带原因并区分行为。
  - 参考契约：DSH `@deepseek-ai/dsh-session` 的 `TurnEndReasonMap` 含七型内建原因（`completed` / `aborted` / `blocked` / `error` / `max-tokens` / `interrupted` / `forked`）且可被插件扩展；`interrupted` 与 `forked` 只出现在存储日志 / fork seed，不会实时发出。

## 调研日志

### 现有宿主判定链（`packages/dsh-session-notification/src`）

- **背景**：确认 `reason.kind` 在宿主内的流向与缺失环节。
- **参考来源**：
  - `packages/dsh-session-notification/src/host/behaviors/signal-source.ts`
  - `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`
  - `packages/dsh-session-notification/src/shared/reminder-types.ts`
  - `packages/dsh-session-notification/src/host/behaviors/dispatcher.ts`
  - `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`
- **发现**：
  - `turnEndReasonOf` 把 `completed→completed`、`error→error`、`aborted→aborted`，其余（含 `blocked`）归 `unknown`；`HostSignal.turnEnd.reason` 只有四值联合。
  - `ingestTurnEnd` 只看 `reason === 'aborted'` 清挂起；其余原因直接返回。完成候选只由 `agent/status` 的运行态边驱动，`emitCompleted` 固定发 `kind: 'completed'`，不携带任何原因。
  - `ReminderDecision` 只有 `occurrenceId / kind / sessionId / sound / system`；`ReminderFrame` 的 `notify` 帧为 `{ type, occurrenceId, sessionId, kind }`，`play` 帧为 `{ type, occurrenceId, kind, volume }`。
  - `NotificationBridge` 与 `NOTIFICATION_BODIES` 只按 `EventKind` 取三句固定文案；`NativeNotifierPort.notify` 入参只含 `sessionId` / `kind`，宿主原生通知同样只有 `kind`。
- **影响**：需要在信号源、共享类型、引擎、分派器、原生通知端口与客户端通知桥之间贯通一个原因字段；`play` 帧与声音播放链无需改动（无新音效）。

### DSH 回合结束原因契约

- **背景**：核对 `turn/end` 的 `reason.kind` 取值面与语义，确定四类归类边界。
- **参考来源**：
  - `node_modules/.pnpm/@deepseek-ai+dsh-session@*/node_modules/@deepseek-ai/dsh-session/src/types.ts`（`TurnEndReasonMap`）
  - `docs/todo/20261230-0.4.0-限制升级调查.md` §2.2、§4 P2、§5
- **发现**：
  - `completed`：正常结束；`error`：携带结构化 `LlmFailure`；`aborted`：携带取消防因（user / parent / hook / disposed / legacy）；`blocked`：回合在被拒绝或未进入模型步骤前即终止；`max-tokens`：至少一步触达输出上限；`interrupted` / `forked`：只由崩溃恢复或 fork seed 写入日志，实时循环不发出；`TurnEndReasonMap` 可被插件合并扩展。
  - 需求只要求区分成功、出错、中止、阻塞；其余原因（含 `max-tokens`、`interrupted`、`forked`、插件扩展、缺失/非法值）统一归「其他」，沿用既有完成提醒行为。
  - `blocked` 回合会丢弃已声明的输入工作（`consumed-work.ts` 的 `accountsForClaim` 将它计入已消费），对用户是「输入未执行」的可见终态，适合作为要通知的完成类原因。
  - `turn/end` 事件载荷为 `(session, { type: 'turn/end', data: { turn, reason } })`；`reason.kind` 是字符串判别字段，其余字段（`reason` / `error`）本轮不下发、不外泄。
- **影响**：信号源归一联合扩为 `completed | error | aborted | blocked | unknown`；只把归一值交给引擎与客户端，不传递错误详情或取消防因，避免会话/凭据内容进入通知。

### 事件顺序与候选状态

- **背景**：判断「最近一次回合结束原因」应由谁持有、何时取用。
- **参考来源**：
  - `packages/dsh-session-notification/tests/host/behaviors/reminder-engine.spec.ts`
  - `packages/dsh-session-notification/tests/host/behaviors/signal-source.spec.ts`
  - `packages/dsh-session-notification/src/host/behaviors/reminder-engine.ts`
- **发现**：
  - 引擎的运行态由 `agent/status`（`activity` 信号）驱动：主会话由忙转闲且本段空闲跑过根自身才进入 `settling`，稳定窗口到期（或后台/子 Agent 等待结束后）才 `emitCompleted`。
  - `turn/end`（`turnEnd` 信号）与 `agent/status` 是两条独立的宿主事件，引擎当前不假设二者先后；稳定窗口给了二者收敛时间，但设计必须在窗口结束取「最近一次」原因，并在根重新开始运行（新一段）时重置旧原因，避免上一段中止/出错污染下一段成功。
  - 现有 `RootState` 持有根级运行态、稳定窗口与等待条件；`SessionRecord` 持有会话归属与运行态。挂起请求记录只按主会话建立，`ingestTurnEnd` 当前用 `pendings.get(sessionId)` 直接按信号会话清理（未校验根或子会话）。
- **影响**：原因归主会话自身最近一次 `turn/end`，保存在根候选状态（或会话级记录中按根取用）；子 Agent 的 `turn/end` 不改变主会话根的原因。终态清理挂起需按根归属决定：主会话或子会话中止/出错/阻塞时清理其所属主会话的挂起？现有行为是按信号 `sessionId` 清理；需要设计明确边界。

### 下发面（B-Q3）与客户端呈现

- **背景**：brief 要求设计阶段确定通知原因的下发面，并明确兼容性影响。
- **参考来源**：
  - `packages/dsh-session-notification/src/shared/reminder-types.ts`（`ReminderFrame`、`REMINDER_FRAME_VERSION`）
  - `packages/dsh-session-notification/src/shared/protocol.ts`
  - `packages/dsh-session-notification/src/client/behaviors/notification-bridge.ts`
  - `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`
  - `docs/todo/20261230-0.4.0-限制升级调查.md`（`completionUnread` / `completionFailed` 说明）
- **发现**：
  - 既有宿主→客户端帧已经承担播放与通知两类指令，`notify` 帧是客户端通知桥与原生通知回退共用的同一条通道，且 `REMINDER_FRAME_VERSION = 1` 的约定是「帧以 `type` 判别，新增字段向后兼容」。
  - `sessionStatus.completionUnread / completionFailed` 是宿主 GUI 的客户端派生只读面：只区分未读完成与出错，不覆盖中止/阻塞，且按「未读完成末轮」派生；读取它会让本包客户端重新引入会话树状态判断，违背既有「宿主唯一判定、客户端只消费帧」的边界（见既有 spec `20261229-session-notification-host-playback`）。
  - 客户端通知桥当前按 `kind` 取 `NOTIFICATION_BODIES`；新客户端收到无 `reason` 字段的旧宿主帧时 `parseNotifyFrame` 目前只校验 `occurrenceId/sessionId/kind`，可直接兼容旧宿主。
- **影响**：下发面选「扩展现有 `notify` 帧，新增可选 `reason` 字段」，不新增独立只读面、不改 SSE 端点/角色/事件名；`play` 帧保持原样。原生通知与客户端通知共用同一归一原因与固定文案表。旧客户端忽略新增字段仍可用；新客户端缺字段按既有完成文案降级；旧客户端收到新宿主的 `notify` 帧也不会丢失既有行为。`aborted` 在宿主判定层即不产生提醒，故不会下发通知帧。

### 既有测试与文档影响面

- **背景**：为设计定位需要同步的测试与文档，避免遗漏。
- **参考来源**：
  - `packages/dsh-session-notification/tests/host/behaviors/{signal-source,reminder-engine,dispatcher,system-notifier}.spec.ts`
  - `packages/dsh-session-notification/tests/client/behaviors/notification-bridge.spec.ts`
  - `packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`
  - `packages/dsh-session-notification/tests/shared/reminder-types.spec.ts`
  - `docs/projects/internal-contracts/session-notification.md`
  - `docs/limits/session-notification.md`
- **发现**：
  - 单测按模块分文件（`tests/host/behaviors`、`tests/client/behaviors`、`tests/host/routes`、`tests/shared`），装配级回归在 `host-playback-notification.spec.ts`，组合根测试使用 fake timer 与真实 SSE 路由。
  - `docs/projects/internal-contracts/session-notification.md` 与 `docs/limits/session-notification.md` 当前仍写「完成提醒不区分原因」「只按三句固定文案」「挂起仅在回合中止时清理」，行为落地后需要同步事实与限制（只写确有变化的事实，不重写无关段）。
  - 没有可复用的错误音效或失败事件；`eventKinds` 仍为 `completed/question/approval`。
- **影响**：测试需覆盖信号源归类（含 blocked 与未知）、引擎按原因发/不发/清挂起、分派器与原生通知的文案选择、客户端帧解析与降级、装配集成；文档仅同步行为与限制段。

## 需求—资产映射与差距

| 需求 / 验收标准 | 现有资产 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 1.1–1.4 四类原因归类 | `signal-source.ts` `turnEndReasonOf`（四值联合） | **Missing** | 缺 `blocked`；需把归一联合扩为五值 |
| 1.5 未知/缺失兜底 | `signal-source.ts` default → `unknown` | **Constraint** | 保留未知兜底，不抛错；新增值不得破坏旧用例 |
| 1.6 最近一次原因决定停稳 | `reminder-engine.ts` 候选状态 | **Missing** | 引擎未保存任何回合原因；需按根记录并在新一段重置 |
| 1.7 仅主会话自身原因 | `rootOf` / `origin === main` | **Constraint** | 沿用「子 Agent 静默」边界；子 Agent 原因不覆盖根 |
| 2.1–2.3 成功/出错/阻塞发出提醒 | `emitCompleted` 固定 `kind: completed`；`ReminderDecision` / `ReminderFrame` | **Missing** | 决定与通知帧需携带归一原因；完成类提醒仍走统一门禁 |
| 2.4 中止静默 | `ingestTurnEnd` 只清挂起；停稳仍发完成提醒 | **Missing** | 需在候选停稳时抑制完成类提醒且不补发 |
| 2.5 其他原因保持既有 | `emitCompleted` 现状 | **Constraint** | `unknown` 走既有完成提醒，避免行为倒退 |
| 2.6 门禁/等待/不重复 | `emitDecision`、`armSettle`、`reconcileWaiting`、`repeatIntervalMinutes` | **Constraint** | 原因只影响是否发/原因字段，不绕过开关、静音、等待与重复策略 |
| 2.7 无新配置/事件 | `eventKinds`、`CONFIG_FIELD_TABLE` | **Constraint** | 不新增 config key / event kind；沿用 `completed.enabled` |
| 3.1 中止/出错/阻塞清挂起 | `ingestTurnEnd` 只处理 `aborted` | **Missing** | 扩展到三类终态；需明确按会话还是按根清理（见设计决策） |
| 3.2–3.3 成功/其他不清挂起 | 既有行为 | **Constraint** | 保持由回答/拒绝/取消/替换收敛 |
| 4.1–4.4 客户端/原生文案按原因 | `NOTIFICATION_BODIES`、`NotificationBridge`、`NativeNotifierPort` | **Missing** | 共享固定文案表按「事件 + 原因」取文案；原生通道入参补原因 |
| 4.5–4.6 缺字段/旧版本降级 | `parseNotifyFrame`、`REMINDER_FRAME_VERSION` | **Constraint** | 新字段可选；缺失/未知按既有文案；旧客户端忽略新字段 |
| 4.7 点击/权限/静默不变 | `notification-bridge.ts`、`system-notifier.ts` | **Constraint** | 不改既有能力探测、点击与失败吞错 |
| 5.1–5.2 异常与未知不中断 | 信号源/引擎/通知层的 try/catch | **Constraint** | 未知原因归 `unknown`；各路异常隔离不变 |
| 5.3 不改宿主状态标记 | 插件未读/写宿主 `sessionStatus` | **Constraint** | 明确不依赖只读面；不写宿主状态 |
| 5.4 无 TTS/联网/新依赖 | 既有实现 | **Constraint** | 零新依赖、零新素材、零外部服务 |

**复杂度信号**：简单扩展 / 小型跨层改动。改动集中在一个包的类型、信号源、引擎、分派/通知、客户端通知桥与测试/文档。

## 实施方式选项

### 方案 A：扩展现有组件（推荐）

- **做法**：在 `shared/reminder-types.ts` 扩展归一原因类型与通知帧可选字段；`signal-source.ts` 补 `blocked`；`reminder-engine.ts` 记录主会话最近一次原因并在停稳时决定「发/不发/原因」；`dispatcher.ts` 把原因带入决定与通知帧；`system-notifier.ts` 与 `client/behaviors/notification-bridge.ts` 按原因取固定文案；同步测试与两份事实文档。
- **兼容性**：`notify` 帧新增可选字段，旧客户端忽略、新客户端缺字段降级；`play` 帧不变；`eventKinds`、配置 schema 与设置卡不变。
- **取舍**：✅ 不新增组件/接口层，改动面与需求一一对应；✅ 沿用既有门禁、单播、去重与测试装配；❌ `reminder-engine.ts` 与 `reminder-types.ts` 略微增重，需用类型与单测钉住边界。

### 方案 B：新建独立「原因服务/查询面」

- **做法**：新增宿主只读面或投影下发原因，客户端另行读取。
- **取舍**：✅ 对多消费者可复用；❌ 超出 B-10 所需，引入新契约与生命周期；❌ 只读面（如 `sessionStatus`）不覆盖中止/阻塞且会把判定拉回客户端，违背既有边界；❌ 旧客户端无法立即受益。

### 方案 C：混合（帧携带原因 + 新增只读面兜底）

- **做法**：在 A 基础上再暴露宿主只读面。
- **取舍**：✅ 理论冗余高；❌ 两份真源、兼容面膨胀、无需求支撑，属过度设计。

**工作量**：S（1–3 天）——沿用既有模式、无新依赖、单包内跨层小改。
**风险**：低——唯一需设计钉住的是事件顺序/多段重置与挂起清理归属；其余均为类型驱动的确定性改动。

## 面向设计阶段的建议

- **下发面（B-Q3）建议**：扩展现有 `notify` 帧的可选 `reason` 字段，不新增独立只读面；客户端与原生通知共用同一归一原因与固定文案表。
- **需要带入设计的决策点**：
  1. `turn/end` 与 `agent/status` 的先后与多段重置：原因按主会话根记录，在根重新开始运行（新一段）时清空，稳定窗口（或后台/子 Agent 等待结束）到期时取最近一次原因；缺失/未知走 `unknown` 兜底。
  2. 挂起清理归属：`ingestTurnEnd` 当前按信号 `sessionId` 直接清；设计需明确子会话终态是否清根挂起（保守：只清该 `sessionId` 自己的挂起，主会话的挂起由主会话自身终态清理；或按根清理，需在不破坏既有测试前提下定）。推荐保持既有语义「按信号会话自身的挂起记录清理」，仅把触发原因扩为中止/出错/阻塞，避免跨会话误清。
  3. 文案真源：在 `shared/reminder-types.ts` 提供按原因取固定正文的映射（成功沿用 `"会话已完成"`，出错/阻塞各自一句固定中文文案，标题不变，不拼接会话内容）；设计定稿具体字面量。
  4. 兼容：`notify` 帧 `reason` 为可选字段；新客户端解析时只接受归一联合值，缺字段/非法值按既有 `kind` 文案降级；原生通知端口 `notify` 入参补 `reason?`，宿主内部必传归一值，测试替身可缺省。
  5. 错误/阻塞文案与声音：不新增音效素材，成功/出错/阻塞均沿用既有完成提示音与 `completed` 事件开关；中止不发提示音也不发系统通知。

---

## 设计阶段调研（light discovery）

- **咨询的指引**：`kiro-spec-design` 步骤 2 的扩展类功能走 `.kiro/settings/rules/design-discovery-light.md`；同时应用 `design-principles.md`、`design-synthesis.md`、`design-review-gate.md`。改前已读 `docs/projects/internal-contracts/session-notification.md` 与 `docs/limits/session-notification.md` 确认事实文档面。
- **扩展点复核**：
  - `src/shared/reminder-types.ts` 是 host/client 共同引用的零校验库协议层，新增 `TURN_END_KINDS` / `TurnEndKind` 与 `notificationBodyOf` 不引入循环依赖。
  - `src/host/behaviors/signal-source.ts` 的 `turnEndReasonOf` 是唯一把宿主 `reason.kind` 字符串翻译成联合值的点。
  - `src/host/behaviors/reminder-engine.ts` 的 `emitCompleted` 是所有完成路径（稳定窗口、等待子 Agent、等待后台任务到期、30 秒超时）唯一出口，`emitDecision` 是统一门禁出口。
  - `src/host/behaviors/dispatcher.ts` 的 `dispatch` 同时构造 `play` 与 `notify` 帧并调用 `SystemNotifier.notify`，是唯一跨通道转接点。
  - `src/host/behaviors/system-notifier.ts` 的 `defaultText` 与 `NativeNotifierPort.notify` 是原生回退文案的唯一入口；`src/client/behaviors/notification-bridge.ts` 的 `parseNotifyFrame` / `show` 是客户端文案唯一入口。
- **依赖与兼容复核**：不新增第三方依赖；`ReminderFrame` 已有「新增字段向后兼容」注释与版本常量 `REMINDER_FRAME_VERSION = 1`；`NotificationBridge` 现有解析只校验 `occurrenceId` / `sessionId` / `kind`，额外字段不影响旧宿主帧。
- **测试与文档影响**：见上文「既有测试与文档影响面」；包 `README.md` / `README.en.md` 开篇与特性段、内部契约事件表/信号源/完成/挂起/协议段、limits 的「宿主状态不含结束原因」与契约段需同步。

## 设计综合（design synthesis）

- **泛化**：把「四类原因各自一套行为」收敛为一个统一值域 `TurnEndKind` + 一个共享通知正文解析函数 `notificationBodyOf(kind, reason?)`；宿主、原生通知、客户端都消费同一映射，不在三处各写一套 switch。完成类提醒仍只有 `completed` 一个事件种类与 `completed.enabled` 一个开关，避免把原因做成新事件。
- **自建与采纳**：不新建服务或查询面；采纳既有 `notify` 帧与既有手动文案映射（`NOTIFICATION_BODIES`）的形态扩展。拒绝读取 `sessionStatus.completionUnread / completionFailed`：该只读面只覆盖「未读完成」与「出错」，无法表达中止/阻塞，且会把判定拉回客户端、违背既有宿主唯一判定边界。
- **简化**：不做新组件、不做新配置、不做新音效、不做新路由或持久化；`play` 帧与声音链完全不动。原因仅以可选字段贯穿既有数据结构，缺失时由共享解析回退到既有完成行为。

## 设计决策

### 决策：B-Q3 下发面选择既有 `notify` 帧的可选 `reason`

- **背景**：brief 将通知 `reason` 的下发面列为待设计确认（`B-Q3`），候选为「现有宿主客户端帧」或「只读面」。
- **考虑过的备选**：
  1. 扩展现有 `notify` 事件流帧，新增可选 `reason` 字段；`play` 帧不变。
  2. 读取宿主 `sessionStatus.completionUnread / completionFailed` 只读投影，在客户端派生原因。
  3. 新增独立宿主只读面/端点专门下发原因。
- **选定的做法**：方案 1。`ReminderDecision.reason?` 由引擎写入并生成 `notify` 帧的可选 `reason`；原生通知端口同步接收 `reason`；客户端 `parseNotifyFrame` 按白名单读取，缺字段/非法值忽略并回退。
- **理由**：既有 pipeline 已是宿主判定 → 单播帧 → 客户端只消费帧；方案 1 改动最少且同一条帧同时服务 Web 客户端通知与原生回退文案。方案 2 不覆盖中止/阻塞、只按未读派生且会让客户端重新做状态判断；方案 3 引入无需求支撑的新契约与生命周期。
- **取舍**：旧客户端忽略新字段，混合版本窗口显示旧完成文案但不丢通知；`notify` 帧略微增宽仍满足「新增字段向后兼容」约定，版本常量不升。服务端不需要额外查询面或缓存。
- **后续事项**：实现后用单测钉住缺字段/非法值降级与旧帧形状；`docs/limits` 记录混合版本窗口的文案限制。

### 决策：原因归类与完成判定语义

- **背景**：需求只要求区分成功、出错、中止、阻塞；DSH 实有七型内建且可扩展。
- **考虑过的备选**：
  1. 扩展为五值联合（四类 + `unknown`），`max-tokens` / `interrupted` / `forked` / 扩展 / 缺失归 `unknown` 并保持既有完成提醒。
  2. 把 `max-tokens` 归出错、把 `interrupted`/`forked` 另按静默处理。
  3. 只做四值并在遇到其他原因时丢弃。
- **选定的做法**：方案 1。`TURN_END_KINDS = ['completed','error','aborted','blocked','unknown']`；`completed` / `error` / `blocked` / `unknown` 仍发出 `kind:'completed'` 的提醒并携带 `reason`（`unknown` 正文回退完成），`aborted` 不发且不补发；`error` / `blocked` 与成功共用既有完成提示音与门禁，不新增音效或事件种类。
- **理由**：`interrupted` 与 `forked` 只在存储日志 / fork seed 出现，实时流不会遇到；`max-tokens` 是正常的限额结束，归出错会误报；`unknown` 兜底避免插件扩展或字段缺失时静默丢提醒，保持向后兼容。`blocked` 会丢弃已声明输入且用户可见，值得作为完成类提醒告知。
- **取舍**：`max-tokens` 用户仍看到「会话已完成」而非单独的截断提示，属本轮「只区分四类」边界；若未来需要更细提示另开 spec。
- **后续事项**：单测覆盖七型及缺失/扩展值；文档写明其他原因归 `unknown`。

### 决策：原因保存、重置与挂起收敛归属

- **背景**：`turn/end` 与 `agent/status` 是独立事件；候选停稳可能经等待阶段后才发生；多段运行不能串用旧原因。
- **选定的做法**：
  - 原因写在 `SessionRecord.lastTurnKind`（会话级），完成判定只读主会话根（`rootId`）自己的记录；子 Agent 记录存在但不会被根读取。
  - 根重新进入 `running`（新一段）时清除其 `lastTurnKind`；`emitCompleted` 读取后清除；根稳定窗口结束时未读到 → `unknown`。
  - 挂起收敛在 `ingestTurnEnd` 内按 `signal.sessionId` 执行，只对 `aborted` / `error` / `blocked` 调 `retirePending`；不改成按根跨会话清理，保持既有「该会话」语义，避免误清主会话仍在等待的提问/授权。
- **理由**：会话级保存不依赖事件到达顺序（窗口内先后均可），且不需要新增计时器或状态机；根级读取自然满足「子 Agent 不决定主会话结果」；清旧值防止上一段中止抑制下一段成功提醒。
- **取舍**：若宿主把 `turn/end` 延后到稳定窗口之后才发，本次以既有完成提醒兜底；下一段运行清旧值避免污染。子会话终态只清理自己的挂起（本包只为主会话建挂起记录，故实际只影响主会话自身）。
- **后续事项**：单测覆盖多次 `turn/end` 覆盖、根重入清空、子 Agent 不影响根、四类原因下挂起保留/清理。

### 决策：固定通知文案真源与兼容降级

- **背景**：客户端与原生通道都要按原因显示不同正文，且不能拼会话内容；旧宿主/旧客户端需兼容。
- **选定的做法**：在 `shared/reminder-types.ts` 定义 `NOTIFICATION_OUTCOME_BODIES = { completed: '会话已完成', error: '会话出错', blocked: '会话被阻塞' }` 与 `notificationBodyOf(kind, reason?)`；`NOTIFICATION_BODIES.completed` 复用同一 `completed` 字面量；`question` / `approval` 正文不变；标题仍为 `NOTIFICATION_TITLE = 'DeepSeek Harness'`。客户端帧解析对 `reason` 采用白名单，非法或缺失忽略字段而不丢整帧；`notificationBodyOf` 对缺省/未知/`aborted` 回退完成文案。
- **理由**：三处（客户端通知、宿主原生通知、单测）共享一次映射，避免字面量漂移；`reason` 非法时不丢弃通知更符合「降级不丢提醒」。
- **取舍**：`aborted` 若因宿主缺陷意外进入通知帧会按完成文案显示；正常路径宿主在判定层已静默，不会生成帧。
- **后续事项**：单测逐项断言正文与回退；包中英文 README 与 limits 同步文案事实。

## 风险与缓解

- **事件顺序风险**：`turn/end` 晚于停稳窗口 → 本次按 `unknown` 保持既有完成提醒，不清旧值；根重入运行清空。缓解：单测固定覆盖窗口前/窗口内到达；文档写明假设。
- **旧客户端混合版本**：旧客户端忽略 `reason`，出错/阻塞仍显示完成文案。缓解：同包发版、刷新页面加载新客户端；limits 明确记录窗口期现象「不丢通知但不区分文案」。
- **未知/扩展原因不精确**：`max-tokens` 等保持完成提醒。缓解：在 requirements / design / limits 明确「仅区分四类，其余归 unknown 保持既有行为」，不静默丢提醒。
- **跨会话挂起清理**：保持按 `signal.sessionId` 而非按根，子 Agent 终态不误清主会话挂起。缓解：单测覆盖主会话与子会话场景。
- **原生通知命令面**：文案只来自共享固定常量，不进入命令拼接的会话数据；沿用既有白名单与转义。缓解：单测断言三类正文与标题，命令参数仍为固定模板。

## 参考资料

- `.kiro/specs/20270101-session-notification-reason-kinds/brief.md` — 本 spec 输入与边界。
- `.kiro/specs/20270101-session-notification-reason-kinds/requirements.md` — 5 条需求 / 28 条验收标准。
- `docs/todo/20261230-0.4.0-限制升级调查.md` — B-10 现状与方向、`turn/end` 七型与 `completionUnread/completionFailed` 事实。
- `tmp/entropy-reduction/规格地图.md`、`tmp/entropy-reduction/内容项清单.md` — 分组、B-Q3 与跨源关系。
- `node_modules/.pnpm/@deepseek-ai+dsh-session@0.4.0-rc.2_*/node_modules/@deepseek-ai/dsh-session/src/types.ts` — `TurnEndReasonMap` 与 `AgentCancelCause` / `TurnEndCancelCause` 定义。
- `node_modules/.pnpm/@deepseek-ai+dsh-agent@0.4.0-rc.2_*/node_modules/@deepseek-ai/dsh-agent/src/consumed-work.ts` — `blocked` 回合计入已消费输入的证据。
- `packages/dsh-session-notification/src/**` — 现有宿主判定、分派、系统通知与客户端通知桥实现。
- `docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md` — 既有内部契约与已登记限制。
