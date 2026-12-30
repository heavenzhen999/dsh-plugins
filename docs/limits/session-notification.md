# dsh-session-notification 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装与配置（见 [包 README](../../packages/dsh-session-notification/README.md)）。宿主事件名、`ctx.sessions` / `ctx.agents` 服务形状与官方槽位都不是公开 API，任一项改名或结构变更的默认后果是**静默失效**（不报错、不崩，声音不响或设置卡不出现）。

## 判定与播放契约

判定只驻宿主（`src/host/behaviors/reminder-engine.ts`），客户端只消费事件流帧：一次提醒先过事件开关、静音时段与系统提醒开关，再拆成播放帧与通知帧两路独立投递。

播放帧只投给一条 `role=play` 客户端连接，客户端据此播该事件的语音 mp3（已上传 mp3 覆盖内置语音）；通知帧只投给一条 `role=notify` 连接，无该连接时回退宿主原生通知。设置页保留音量、完成 / 提问 / 授权三行开关与「试听」「上传」两个小动作，另加等待后台任务、等待子 Agent、未处理重复提醒、系统提醒与静音时段五项策略；音量走共享滑块（0–100、读数带 `%`、带「恢复默认」），拖动只改草稿、点「保存」前不写入。没有音色选择，也没有合成音备选——**语音不可用即无声**（不报错、不提示、不降级为其它声音）。

## 已登记的限制

- **判定依赖非公开宿主事件与服务**：判定输入是 `session/event`（回合结束、授权询问 / 决定、提问工具调用与结果、后台任务登记 / 结算）与 `agent/status`（会话运行态）两条事件，首帧基线另读 `ctx.sessions.list` 与 `ctx.agents.list`。任一面缺失时该能力置不可用并保持静默：两条事件都订阅不到 → 没有任何信号，整包不响；`sessions` / `agents` 服务读不到 → 首帧基线按空目录登记（不伪造历史），来源不明的会话一律静默。
- **宿主状态不含结束原因**：回合结束事件只用来失效挂起请求（`aborted`）与刷新基线，不区分一轮 turn 是成功、出错还是中止——`completed` 表示「整棵会话树停稳了」，不表示「成功了」。
- **稳定窗口比换轮间隙短时会提前响**：整树由忙转闲即启动稳定窗口（无后代的根 `SETTLE_MS = 250`，有后代且「等待子 Agent」开启的根 `TREE_SETTLE_MS = 1200`，毫秒），到期重新确认空闲才响一声；任务中途的空闲一旦超过窗口就被当作整树停稳（如子代理两次换轮之间停得够久），完成音会提前响，任务随后重新变忙也不收回。两个取值取自 v0.2.0、未在真实 GUI 上按轮次间隙实测。
- **后台等待上限 30 秒**：「等待后台任务」开启且完成判定时仍有后台任务运行，最多等到 `BACKGROUND_WAIT_TIMEOUT_MS = 30_000` 毫秒即按超时发出一次完成提醒，不无限等待；超时后本轮不再等待任务结束。
- **未处理重复提醒按固定间隔重发**：间隔取 `0`（关闭）/ `5` / `10` / `15` / `30` 分钟，从最近一次提醒时间起算；提问 / 授权被回答、拒绝、取消或被新请求替换后停止。重复提醒同样受对应事件开关、系统提醒开关与静音时段约束，静音期间的到期不发也不补发。
- **运行态只在宿主内存**：会话树、完成候选、挂起请求与已发提醒标识都不落盘；宿主重启按首帧基线重建，不补发历史。分派器对同一 occurrence 去重，记录上限 `DISPATCHED_OCCURRENCE_LIMIT = 256` 条（按插入序淘汰），超出窗口的旧标识不影响新事件。
- **静音时段按宿主本地时间判定**：时段为空 / 非法行忽略；跨午夜时段合法；命中时该次输出丢弃，不安排补发。
- **宿主没有 webServer 时两条路由都不注册**：语音与事件流端点一起缺席——客户端连不上、声音不可用（**静默不发声**），判定与系统通知通道照常工作。分离的两条通道因此不同寿：Web 宿主裁剪 `dsh-host-webserver` 时听不到声音，也不影响宿主原生通知。
- **同一角色多连接只投一条**：`role=play` / `role=notify` 各自只取登记顺序里的第一条可写连接，写失败即移除并转向同角色下一条；不排队、不重放、不广播。因此同一浏览器的两条连接各收一路，两个页面同时在线时只有先登记的那个页面的同角色连接收到帧。
- **事件流连接为长连接**：15 秒一次 `ping` 心跳，无重放与游标——客户端在断开期间错过的帧不会补发。

## 依赖的非公开契约

- **宿主提醒信号**
  - 字面量：`session/event`（载荷 `(session, { type, data })`，用到的 `type` 为 `turn/end`、`approval/asked`、`approval/decided`、`tool/call`、`tool/result`、`job/registered`、`job/settled`；提问工具白名单只有 `ask_user_question`）与 `agent/status`（载荷 `{ status: 'running' | 'idle', agent }`）；会话来源从 `session.id` + `session.header.parentSession` / `origin` / `delegationDepth` 归一为 `main` / `subagent` / `unknown`
  - 失效后果：事件改名或载荷结构变化 → 对应提醒**永不发声**且无报错（读取按结构视图逐字段收窄）；`main` 行缺 `parentId` 时该行自成根，与真实父树并存时可能多响（结构性推断，无用例覆盖）
- **会话与智能体服务**
  - 字面量：`ctx.get('sessions')` / `ctx.get('agents')` 的 `list()`；未注入 `inject`，读取期惰性取、取不到走降级面
  - 失效后果：缺服务 → 首帧基线读作空目录（不伪造历史）、来源不明的会话静默；服务改名 → 首帧基线恒空，已在等待的挂起交互与已停下的会话都不登记，挂起提醒依赖后续事件才会响
- **事件流端点**
  - 字面量：`GET\|HEAD /dsh-session-notification/events?role=play\|notify`（`role` 必填且白名单校验），响应 `text/event-stream`，事件名 `play` / `notify` / `ping`；帧形状见 `src/shared/reminder-types.ts` 的 `ReminderFrame`
  - 失效后果：`role` 缺失或非法 → 400 且不登记连接；非 `GET`/`HEAD` → 405 + `Allow`；非 loopback 或跨站标记 → 403；集线器由组合根注入，路由自身不自建——注入缺失属装配错误（类型面拦下），不会静默半失效
- **系统通知能力**
  - 字面量：宿主原生通道按「Electron `Notification` 构造面 → 平台命令桥」二选一，平台命令为 macOS `terminal-notifier` / `osascript`、Linux `notify-send`、Windows `powershell` / `pwsh`；能力在装配期探测一次
  - 失效后果：无 `role=notify` 连接又无任何原生通道 → 仅静默跳过系统提醒，声音照常（不报错、不阻断）
- **设置卡注册位置与宿主依赖**
  - 字面量：宿主按包配置槽 `plugins.bundle.config`（槽 key 逐字取包名 `@heavenzhen999/dsh-session-notification`，与 settings 命名空间不同名；映射只出现在 shared 的 `registerBundleConfigPage` 内）+ `scope.bind({ namespace })` 的 key 必须等于
    settings 命名空间 `heavenzhen999-dsh-session-notification`
  - 失效后果：宿主无该槽或槽被裁剪 → 卡不出现（不报错）；namespace 写错 → 卡**静默不渲染**，无报错
- **settings 命名空间**
  - 字面量：`heavenzhen999-dsh-session-notification`
  - 失效后果：改名即等于新建命名空间：旧值全部丢失，用户**数值回退**到默认值
- **语音路由注册接口与资产路径**
  - 字面量：`ctx.webServer.register({ kind: 'exact', path, handler })`；路由 `GET\|HEAD /dsh-session-notification/voice?kind=<completed\|question\|approval>&lang=<zh\|en>&v=<版本段>`，资产物理路径 `<pkg>/assets/voice/<lang>/<kind>.mp3`（相对 `lib/index.js` 同级解析）
  - 失效后果：`webServer` 缺失或 `register` 不可用 → 静默跳过注册，声音功能照常（语音不可用即无声，无合成音兜底）；路径错位 / 文件缺失 → 该事件**静默不发声**
- **通知点击的会话打开能力**
  - 字面量：客户端点击走 `ctx.get('sessions').open(sessionId)`；宿主原生点击走组合根注入的导航端口，桌面按 `dsh://open?session=<id>` 深链交给平台默认浏览器 / 协议处理器
  - 失效后果：`sessions.open` 缺失、会话已不存在或导航抛错 → 点击**不跳转**且不报错；`dsh://` 协议未注册、或协议处理器忽略 `session` 参数 → 点击只拉起应用窗口或无效果（导航返回 false，静默）
- **宿主 bundle patch 行**
  - 字面量：`cordis.patch.yml` 的 `ui-session-notification` 行
  - 失效后果：行被移除 / 改名 → 插件不加载，**无任何声音与设置卡**

## 已知功能缺口（不修的理由）

- **平台命令桥没有点击回调**：macOS `osascript` / `terminal-notifier`、Linux `notify-send`、Windows toast 只做「尽力投递」，平台不给点击回调，因此这条通道上的「点击回到会话」不成立；有点击的只有客户端 `role=notify` 通道与 Electron `Notification` 通道。不修的理由：平台命令桥的定位就是无 GUI 依赖的兜底投递，补齐点击需要引入平台专有桥接。
- **宿主原生点击只保证「尽力跳转」**：导航端口只拼深链交系统打开命令，不校验宿主是否把该参数路由到目标会话；会话已不存在时忽略点击。不修的理由：宿主没有公开的「按会话标识打开」接口，任何探测式实现都脆弱。
- **无原生通知能力的环境没有系统提醒**：纯 headless 服务（无 Electron、无平台通知命令、无 GUI 通知服务）按静默跳过，声音仍按原规则；不报错、不降级为其它渠道。不修的理由：没有可用的投递面，猜测式预检只会把「环境不合格」拖进运行期。
- **同一段的完成提醒只发一次**：整树空闲一次只响一声，等待超时同样只发一次；等待期间任一会话重新运行即取消本次候选，下一次空闲重新开始。
- **刷新页面后客户端连接重建**：客户端按角色重连并重新登记，断开期间错过的帧不补发；播放去重标识不落客户端，重复连接不保证跨刷新去重。
- **自定义音频存 IndexedDB**：清理浏览器数据 / 隐私模式下会丢失。不修的理由：音频是浏览器侧资产，做服务端备份会引入上传通道与体积配额。
- **语音资产随包发布而非 `lib/` 产物**：`dsh plugin add` 之外的裸拷贝 / 裁剪安装（只搬 `lib/`）会缺 `assets/`，语音不可用（**静默不发声**）。不修的理由：把二进制 mp3 内联进 JS 产物会放大体积并破坏产物可审计性，属定位之外。

## 共存与冲突结论

- 本插件发声自包含（包内语音 mp3 + 可选的自上传 mp3），不依赖任何其他发声插件。
- 若同一 profile 已安装 `@dingyi222666/dsh-session-notification`：两者技术上可并存（host 命名空间 / 设置卡 id / locale NS 均不同，互不读写），但功能重叠——为避免双设置卡混淆与同一事件双响，**建议安装本插件前卸载旧版；不强制**。验收以「仅本插件发声」为准。
