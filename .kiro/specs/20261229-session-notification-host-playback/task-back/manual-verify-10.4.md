RC=0 失败清单=无

STATUS: VERIFIED
TASK: 10.4
RC: 0
EVIDENCE: task-back/manual-verify-10.4.md

# 运行时人工核对：通知、声音、标题与等待时序（任务 10.4）

## 1 环境与方法

- 用已安装的桌面 DSH CLI `0.4.0-rc.2` 启动隔离 `DSH_HOME` 的 `verify` web profile（`dsh --profile verify --port 0 --no-open`，实际端口由 CLI 分配；token 不落本报告）。profile 的 `dsh.profile.bundles` 挂载本工作树的 `@heavenzhen999/dsh-session-notification`，运行时加载 `packages/dsh-session-notification/lib/index.js` 与 `lib/client.js`；修复后重建过这两个产物。对照 `verify-notitle` profile 在同一 `DSH_HOME` 下禁用 `session-title` 与 `session-title-llm`，用于构造“没有可用标题”的宿主。
- 主模型与 auxiliary 路由指向本机 mock OpenAI-compatible 端点（`mock-flash`），由它驱动真实 DSH 会话、真实 `ask_user_question`、真实 `bash` 后台任务与真实 `subagent`；会话标题由真实 `dsh-session-title` / `session-title-first-prompt-llm` 生成。控件的选择与输入全部走真实浏览器页面。
- 浏览器为专用 headed Google Chrome 159（独立 `--user-data-dir`、CDP 调试端口）；`Notification.permission` 经浏览器权限接口设为 `granted` / `denied`。页面在文档创建前注入的观测脚本只包装两处：记录 `new Notification(title, options)` 的入参与真实通知对象；记录真实 `AudioBufferSourceNode.prototype.start` 的调用。声音播放链本身是真实 Web Audio，不经替身。页面 `window.onerror` / `unhandledrejection` / `console.error` 被记录到 `errors` / `consoleErrors`。
- 核对时间：2027-01-01 16:28–17:45 CST。下表时间均为同一时区的 UTC 时间戳（页面观测与宿主会话日志、mock 请求日志对时）。

## 2 本轮发现并修复的缺陷：点击通知不跳转

**现象（修复前）**：真实浏览器 `Notification` 构造成功，通知正文正确，实例的 `onclick` 也是函数；在已打开页面 A（`人工核对会话`）的通知上调用点击后，当前视图仍停在 B（`延迟标题会话`）。`viewsBeforeClick` = `延迟标题会话 — DeepSeek Harness`，`viewsAfterClick` = 同名，`errors` 与 `consoleErrors` 均为空。该失败观测只留在当时会话输出中，未单独落盘 JSON；修复后的成功结果已落盘 `manual-click.json`。

**根因**：`src/client/index.ts` 的 `sessionOpenerOf` 每次点击取 `ctx.get('sessions')` 并调用 `open?.(sessionId)`，但 `0.4.0-rc.2` 运行时的 `ClientSessions`（`@deepseek-ai/dsh-api-session-controller`）没有 `open` 方法；可选链把这次调用静默吞成空操作。该版本的视图导航入口是 `ctx.uiWorkspace.openSession(sessionId)`（`@deepseek-ai/dsh-client-ui-workspace`，`UiWorkspaceService.openSession`），与 `design.md` 通知点击段的口径一致。

**修复**：
- `packages/dsh-session-notification/src/client/index.ts`：`sessionOpenerOf` 改取 `ctx.get('uiWorkspace')` 并调用 `openSession?.(sessionId)`；`inject` 仍不新增（缺失能力保持静默降级）。
- `packages/dsh-session-notification/tests/client-inject.spec.ts`：G14 改为只提供 `uiWorkspace.openSession` 的替身并断言点击调用它（旧实现下该用例红：1 failed / 12 passed；恢复后 13 passed / 13），并补 `// degrade: session-notification-ui-workspace` 标记。
- `docs/standards/05-测试与能力降级.md`：登记 `session-notification-ui-workspace` 降级点（`src/client/index.ts:64` ↔ `tests/client-inject.spec.ts`）。
- `docs/limits/session-notification.md`、`docs/projects/internal-contracts/session-notification.md`：把点击入口的旧 `ctx.get('sessions').open` 口径就地改为 `ctx.get('uiWorkspace').openSession`。

**修复后复测（同一隔离实例重启并加载重建后的 `lib/client.js`）**：在 A 会话产生通知后切到 B，再调用该真实通知对象的点击处理函数，页面标题从 `延迟标题会话 — DeepSeek Harness` 切回 `人工核对会话 — DeepSeek Harness`；通知正文仍为 `会话「人工核对会话」已完成`，`errors` / `consoleErrors` 均空。证据文件：`manual-click.json`。

## 3 八条真实浏览器/界面交互面

| # | 核对项 | 实际观测（时间均为 2027-01-01 UTC） | 结果 |
| --- | --- | --- | --- |
| 1 | 设置页 9 字段交互、立即生效、静音时段校验 | 真实插件页显示「声音提醒 v0.4.0」及配置卡。以页面操作把音量 `80 → 65`、未处理重复提醒 `每 10 分钟 → 每 5 分钟`，保存后 `cordis.patch.yml` 写入 `volume: 65`、`repeatIntervalMinutes: 5`；重新加载页面再进设置，回读为 `65` / `5`。在静音时段区域「添加时段」，把第 2 行开始、结束都设为 `12:00`，页面行内出现 `开始与结束时间不能相同`；该行删除后恢复为 1 行。已保存的跨午夜时段 `23:00-08:00` 在保存、重载后均回读为 `23:00` / `08:00`。即时生效：同一 DSH 进程不重启，在设置卡把「完成」开关关掉并保存，再向当前会话发消息，结果为 0 次声音、0 条通知；把开关打开并保存，再发消息，结果为 1 次声音、1 条通知。 | 通过 |
| 2 | 两个真实页面同时在线只响一次、只弹一条 | 同一 Chrome 打开两个同源页面（page1 / page2），两页都持有真实 EventSource 与 `Notification` 权限。在 page1 发送消息触发完成：page1 `audioStarts=1`、`notifications=1`（`08:36:52.428`，正文 `会话「人工核对会话」已完成`，音频起播 `08:36:52.432`）；page2 `audioStarts=0`、`notifications=0`；两页 `errors` / `consoleErrors` 均空。总计 1 声、1 条。 | 通过 |
| 3 | 关闭全部页面后走宿主原生系统提醒 | 用 `replyDelayMs=2500` 让回复延后：发送消息后 350 ms 关闭唯一的页面 target（`08:37:12.122`），无任何页面连接后回复到达。`osascript` 包装日志记录 `display notification "会话「人工核对会话」已完成" with title "DeepSeek Harness"`，起止 `08:37:14.604` → `08:37:14.788`，退出码 `0`，stderr 为空。 | 通过（命令已真实执行；通知中心横幅是否可见未截屏，见 §5） |
| 4 | 主会话完成恰好一声，并与系统通知同时出现 | 在标题为「人工核对会话」的当前页面会话中发送消息：通知在 `08:36:08.477` 构造（正文 `会话「人工核对会话」已完成`），`AudioBufferSourceNode.start` 在 `08:36:08.487` 被调用一次（buffer 时长 1.04 s，AudioContext `running`，48 kHz），两者相差 10 ms。另一次提问后回答的完成提醒：通知 `08:36:27.984`、起播 `08:36:27.989`（相差 5 ms）。`errors` / `consoleErrors` 均空。 | 通过（播放调用与通知成对且各一次；可听性本身见 §5） |
| 5 | 点击真实浏览器通知回到对应会话；不存在时忽略点击且不报错 | 修复后：A 会话（`人工核对会话`）通知已显示时切到 B 会话（`延迟标题会话`），调用 A 通知的 `onclick` 处理函数，视图切回 A（见 §2）。`errors` / `consoleErrors` 均空。对应会话不存在的点击未做删会话后的端到端实测（见 §5），单元测试 G14 覆盖 `openSession` 同步抛错被吞。 | 通过（有 §5 限制） |
| 6 | 通知权限被拒绝时声音仍播放、控制台无未捕获错误 | 通过浏览器权限接口把页面权限设为 `denied`（页面 `Notification.permission` 实测 `denied`）后发送消息：`audioStarts=1`、`notifications=0`、`errors=[]`、`consoleErrors=[]`。时点 `09:32:34.484` 发送。 | 通过 |
| 7 | 系统通知显示对应会话标题；无可用标题显示固定文案 | 有标题：多条通知正文均为 `会话「人工核对会话」已完成`，标题位固定 `DeepSeek Harness`。新会话把标题生成延后 7 s：完成先到，通知正文为 `会话「请回复无标题回落核对」已完成`——这是 DSH 标题服务对首条消息的确定性回退标题，说明通知取到的是服务当前可用标题而非消息正文；7 s 后 LLM 标题被接受，再发一条得到 `会话「延迟标题会话」已完成`。无标题服务实例（`verify-notitle`，禁用两个标题插件）：页面会话显示为「未命名」，完成通知正文为固定文案 `会话已完成`，同时 `audioStarts=1`、`errors=[]`、`consoleErrors=[]`。 | 通过 |
| 8 | 当前正在查看的会话完成仍同时播放提示音并显示通知 | 第 4 项与基础完成核对都在当前可见的「人工核对会话」页面中发送并完成：均得到 1 次音频起播与 1 条标题通知（另有提问待处理与回答后的各 1 次，均 `08:36` 段）。 | 通过 |

**附加事件覆盖**：通过真实 `ask_user_question` 工具提问（`08:36:19.632` 工具调用）时，通知 `08:36:19.639` 正文 `会话「人工核对会话」正在等待你的回答`，音频起播 `08:36:19.665`（buffer 1.84 s）；在页面选择「继续」并提交后，完成通知 `08:36:27.984`（正文 `会话「人工核对会话」已完成`）与音频起播 `08:36:27.989` 各一次。均由真实工具调用与页面交互触发。

## 4 等待时序的真实运行观测

**4.1 后台任务等待 + 超时后 1200 ms 后稳定期（`waitForBackground: true`）**

- 通过设置页开启「等待后台任务」并保存（补丁读取 `waitForBackground: true`）。mock 驱动真实 `bash` 工具调用 `sleep 36`，`run_in_background: true`。
- 会话日志：`job/registered`（`bash-b986b8d87fe04a14`，owner 为该主会话）在 `2027-01-01T09:39:09.961Z`；`tool/result` 返回 `started background job bash-b986b8d87fe04a14`；`turn/end` 在 `09:39:09.985Z`。
- 浏览器观测：发送后 3 s 的采样为 `notifications=0`、`audioStarts=0`；通知在 `09:39:41.440Z` 构造（正文 `会话「人工核对会话」已完成`），音频起播 `09:39:41.451Z`。
- **`turn/end` → 通知构造 = 31,455 ms**。与 `250 ms（初始稳定窗口）+ 30,000 ms（后台等待上限）+ 1,200 ms（等待解除后的后稳定期）= 31,450 ms` 相符（差 5 ms）。
- 后台任务随后在 `09:39:45.983Z` 结算（`job/settled`）；通知后 7 s 再次读取页面：仍为 1 条通知、1 次音频起播，无重复提醒、无错误。
- 同一次运行里，任务 A 结算触发 DSH 自动续跑（第 16 轮，新 `jobId bash-5136cabbc3ca4c6d` 于 `09:39:46.018Z` 注册、`turn/end` 在 `09:39:46.041Z`）；新任务仍被等待：音频起播在 `09:40:17.509Z`，距该轮 `turn/end` **31,468 ms**（= 250 + 30,000 + 1,200 + 18 ms）。任务 B 在 `09:40:22.034Z` 结算，自动续跑的第 17 轮 `turn/end` 在 `09:40:22.062Z`，随后 `09:40:22.322Z` 又有一次起播（+260 ms）；这两次后段音频观测期间 CDP 授权态为 `default`，故没有新增浏览器通知记录，但音频事件与宿主日志完整。

**4.2 等待子 Agent（`waitForSubagents: true`）**

- 通过设置页把「等待子 Agent」打开（`waitForSubagents: true`；同时确认 `waitForBackground: false`）。mock 让主会话调用真实 `subagent` 工具启动 `delayed-child-58636`，子 Agent 的模型回复延迟 4 s。
- 主会话日志：第 21 轮 `turn/start` `09:44:18.613Z`，`subagent/catalog` `09:44:18.650Z`，`turn/end` `09:44:18.704Z`。子会话（独立 session 文件，`subagent/descriptor` 指向父会话）第 1 轮 `turn/start` `09:44:18.648Z`、`turn/end` `09:44:22.711Z`（mock 子回复响应 `09:44:22.709Z`）。
- 子 Agent 结束后 DSH 自动续跑父会话第 22 轮：`turn/start` `09:44:22.719Z`、`turn/end` `09:44:22.779Z`。
- 浏览器观测：发送后 2.5 s 采样为 `notifications=0`、`audioStarts=0`（子 Agent 仍在运行期间没有提醒）；完成通知在 `09:44:23.981Z` 构造（正文 `会话「人工核对会话」已完成`），音频起播 1 次，`errors` / `consoleErrors` 均空。**距第 22 轮 `turn/end` = 1,202 ms**（距子会话 `turn/end` = 1,270 ms，中间被父会话自动续跑轮占用的 68 ms 不提醒），与后稳定期 1,200 ms 相符。

**4.3 未在真实运行中单独构造的时序分支**

- 「后稳定期内主会话重新运行取消本轮」「初始稳定窗口 1199/1200 ms 边界」「后稳定期内配置变更不重开计时」「等待期间配置关闭等待/开启等待的重判」未做真实浏览器端到端触发；由 `tests/host/behaviors/reminder-engine.spec.ts` 的注入计时器用例与 `tests/host/routes/host-playback-notification.spec.ts` 的集成用例覆盖，本轮未用真实时间重跑这些边界。

## 5 观测面限制（如实记录）

- **可听性**：只能证明 Web Audio 的真实 `AudioBufferSourceNode.start` 被调用、AudioContext 为 `running`、缓冲区时长与次数正确；没有做声学录制或人耳确认，系统/浏览器音量与输出设备决定最终能否听见。
- **系统通知可见性**：关闭全部页面时宿主走 `osascript display notification`，包装日志证明命令以退出码 0 执行且参数为期望的固定标题 + 带会话标题正文；没有截取 macOS 通知中心横幅画面，也没有在通知中心里用鼠标点击它。`osascript` 命令桥没有点击回跳能力；Electron 桌面通知及其点击路径在本次 `web` profile（宿主 Node，无 `Electron.Notification`）中不存在，未实测。
- **点击方式**：浏览器通知的真实 `Notification` 对象与真实 `onclick` 处理函数已建立并被调用（不是直接调用本包的跳转函数），但没有在操作系统通知横幅上用物理鼠标点击。修复前的失败与修复后的成功都在同一自动化路径上观测到，页面视图标题发生了实际切换。
- **会话不存在的点击**：没有删除真实会话后再点击；页面只暴露「归档」，归档不是不存在。该分支由 G14 的同步抛错吞掉用例覆盖。
- **子 Agent 的自动续跑**：DSH 在子 Agent 结束时自动给父会话注入完成通知并开启新一轮，这是宿主行为；本次观测到通知在父自动轮 `turn/end` 后 1,202 ms 到达，也覆盖了「子 Agent 运行期间不提醒」。未单独模拟父会话保持空闲且无自动续跑的路径。
- **静音时段的运行时抑制**：设置页已实测保存跨午夜时段与起止相同拒绝；本轮真实触发的提醒时刻（17:30–17:44）均不在 23:00–08:00 时段内，未在真实运行中等待时钟越过静音时段来验证抑制，该行为由 `tests/shared/quiet-hours.spec.ts` 与引擎单测覆盖。
- **其他字段的即时生效**：本轮真实运行中验证了「完成」开关保存后立即改变提醒结果（无需重启），并验证了音量、重复间隔、等待开关与静音时段保存后重载回读一致；没有逐个字段用真实运行验证其语义后果（例如更改音量后的实际增益、更改重复间隔后的再次提醒间隔）。

## 6 结论与复跑入口

- 八条真实浏览器/界面交互面全部有本轮新鲜观测；其中第 1 轮发现并修复了「点击通知不跳转」的运行时缺陷（`ctx.get('sessions').open` 改为 `ctx.get('uiWorkspace').openSession`），并补了红绿回归与降级登记。
- 后台任务与子 Agent 两条等待链在真实 DSH 会话中分别观测到 31,455 ms（= 250 + 30,000 + 1,200 + 5 ms）与 1,202 ms（自动续跑轮结束到通知）的完成提醒时序；等待期间无提前提醒，任务结算后无重复提醒。
- 隔离核对环境与原始观测文件保留在本机临时的 `dsh-notif-verify` 目录（不属于仓库内容，不提交）；仓内证据为本报告及 `task-back/impl-10.4.md`、`task-back/feat-go.md`、`task-back/check-all-10.4.log`（全量门禁，见 `tasks.md` 验证证据节）。
- 复跑：`pnpm check:all`（15 项，预期 `RC=0`）；包级回归 `pnpm -C packages/dsh-session-notification test`（25 文件 / 548 用例）。

RC=0
