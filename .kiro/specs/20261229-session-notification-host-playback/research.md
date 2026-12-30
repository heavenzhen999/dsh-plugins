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
