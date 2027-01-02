---
STATUS: FEATURE_GO
TASK: 10.2
RC: 0
SMOKE_RC: 0
EVIDENCE: task-back/manual-verify-10.4.md
CANONICAL_SMOKE: task-back/smoke-10.2-canonical.log（RC=0）
---

# 特性完成断言：20261229-session-notification-host-playback（任务 10.2，10.4 人工核对后更新）

## 断言

被校验的断言：**`FEATURE_GO`** —— 本 feature（`20261229-session-notification-host-playback`，`@heavenzhen999/dsh-session-notification@0.4.0`）可交付。

结论：**`FEATURE_GO`**。五项要件均有新鲜证据支撑（§2）：全量套件与构建、运行时启动冒烟、需求覆盖、跨任务集成、设计对齐；原先缺失的 §4 八条真实浏览器/界面交互面已在隔离真实 DSH 实例中完成核对（`task-back/manual-verify-10.4.md`），期间发现并修复一处运行时缺陷——通知点击调用了运行时不存在的 `ctx.get('sessions').open` 而静默失效，已改为 `ctx.get('uiWorkspace').openSession` 并用红绿测试与真实浏览器复测确认（提交 `77b84b0`）。观测面限制逐条列在 §5，未以自动化测试替代真实观测。

## 1 新鲜证据判定

- 复核基线：10.4 的缺陷修复提交 `77b84b0`（`fix(20261229-session-notification-host-playback): 通知点击改走 uiWorkspace`）；此前最后代码/测试/文档提交为 `a9b1abd`（2027-01-01 15:57:45 +0800）。`77b84b0` 改 5 个文件：客户端 `src/client/index.ts`、`tests/client-inject.spec.ts`、降级登记 `docs/standards/05-测试与能力降级.md`、`docs/limits/session-notification.md`、`docs/projects/internal-contracts/session-notification.md`。
- 修复后新鲜运行：`pnpm -C packages/dsh-session-notification test` 25 文件 / 548 用例全过；typecheck 通过；build 通过；`vitest run tests/client-inject.spec.ts` 旧实现红（1 failed / 12 passed）、新实现绿（13/13）。最终树上 `pnpm check:all` → `RC=0`、`15/15`，全文 `task-back/check-all-10.4.log`（首行 `RC=0 失败清单=无`，末行 `RC=0`）。
- 10.2 的启动冒烟 `task-back/smoke-10.2-canonical.log` 产生于 `d24addd`，证明 8 插件 bundle 真 boot；10.4 的人工核对在同一安装的 DSH CLI `0.4.0-rc.2` 上另起隔离 `DSH_HOME` + `verify` profile 实际驱动业务（见 `task-back/manual-verify-10.4.md`），未重跑 10.2 的全量 `pnpm smoke` 脚本。
- 10.1/10.3 的历史报告（`validate-full.md`、`evidence-10.3.md`）保持原样作为当时基线记录；它们写于人工核对之前，其中「MANUAL_VERIFY_REQUIRED」口径由本次 10.4 回写取代。本文件为完成断言的当前口径。

## 2 逐要件核对

| 要件 | 一线证据 | 判定 |
| --- | --- | --- |
| 全量套件与构建 | 最终树 `task-back/check-all-10.4.log`：`lint`…`build` 15 项逐项 `ok`、`check:all 通过（15 项）`、末行 `RC=0`；本包 25 文件 / 548 用例、9 包总数见日志；`typecheck`、`build` ok。10.1 报告 `task-back/validate-full.md` 的 54 行矩阵与设计对齐结论仍为基线。 | 满足 |
| 运行时冒烟与业务交互 | 10.2 canonical smoke：`task-back/smoke-10.2-canonical.log` 9 行，`dsh 0.4.0-rc.2` 真 boot 到 `http://127.0.0.1:63006/`、零未激活、根路径 303、`RC=0`。10.4：真实安装 CLI 启动隔离实例并加载本工作树插件，实际触发设置页、完成/提问/授权提醒、双页单播、无页面原生回退、权限拒绝、标题/无标题、等待后台任务与子 Agent（`task-back/manual-verify-10.4.md` §3–§4）。 | 满足 |
| 需求覆盖 54/54 | `requirements.md` 54 条验收标准 ID（8 组 5/6/10/6/11/6/6/4，唯一 54）；`task-back/validate-full.md` 矩阵 54 行 ID 集合相等、54 行均「满足」、未满足需求 ID 无；`tasks.md` 10.1 `_Requirements` 54 个 ID 与之一致；`task-back/review-10.1.md` 核对实现/测试/符号/用例名真实。需求 5.6 的运行时失效在 10.4 被真实浏览器发现并修复。 | 满足 |
| 跨任务集成 | 1.1–10.3 逐任务评审 `task-back/review-*.md` 全部 `STATUS: APPROVED`（含 10.1/10.2/10.3）；8.1–9.5 全部 `APPROVED`；集成测试 `tests/host/routes/host-playback-notification.spec.ts` 21 个用例通过；`validate-full.md` 七项契约（后稳定期 1200ms、`timedOutJobIds`、可选 `notify.sessionTitle`、固定标题+共享文案+回落、声音不受标题影响、jobs `jobIds`、降级登记）实现/测试/文档一致；10.4 追加真实运行时核对与点击修复，10.4 复核见 `task-back/review-10.4.md`。 | 满足 |
| 设计对齐 | `validate-full.md` 组件与契约层全部有代码落点、依赖方向与数据流核对通过；`design.md:625` 规定的客户端点击入口 `uiWorkspace` 在 10.4 修复后已在真实运行时验证（修复前实现与之不符）；§E2E/UI 四条观测面由 10.4 实测补足。 | 满足 |

## 3 运行时冒烟（10.2 基线，证据保持）

- 命令（当时 HEAD `d24addd`，worktree 根）：`PATH="<桌面 DSH 应用包>/Contents/Resources/runtime/cli/bin:$PATH" pnpm smoke`。实际 CLI `dsh 0.4.0-rc.2`（满足 `>=0.4.0-rc.1 <0.5.0`）。
- 完整输出落盘 `task-back/smoke-10.2-canonical.log`（9 行，`RC=0`）：8 个 bundle 包产物齐全、临时 profile 就绪、8 包链入、8 条目均在 roster、服务启动 `http://127.0.0.1:63006/?token=***`、零未激活条目、根路径 303、末行 `验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`。
- 本包（双半区 `lib/index.js` 与 `lib/client.js`）在 8 个 bundle 内。该冒烟只证明加载与启动，不驱动业务；业务交互由 10.4 人工核对覆盖。

## 4 运行时人工核对结果（10.4，条目来自原「未覆盖的人工交互面」）

详见 `task-back/manual-verify-10.4.md`；全部在隔离 `DSH_HOME` 的真实 `dsh 0.4.0-rc.2` web profile + headed Chrome 159 + 真实 Web Audio 上执行，mock 仅充当模型/工具触发器。时间均为 2027-01-01 UTC。

| # | 原未执行交互面 | 实测结果 | 判定 |
| --- | --- | --- | --- |
| 1 | 设置页 9 字段可交互、保存即时生效、跨 00:00 静音保存、起止相同被拒 | 页面操作音量 80→65、重复间隔 10→5 分钟保存并写入补丁，重载回读一致；添加时段设 `12:00`–`12:00` 出现行内 `开始与结束时间不能相同`；跨午夜 `23:00-08:00` 保存与重载回读一致。不重启 DSH：关「完成」保存 → 0 声 0 通知；开「完成」保存 → 1 声 1 通知。 | 通过 |
| 2 | 两个真实页面同时在线只响一次、只弹一条 | 两页同时在线、同一 token/同源；触发一次完成：page1 `audioStarts=1`、`notifications=1`，page2 均为 0；两页无错误。 | 通过 |
| 3 | 关闭全部页面后系统提醒仍出现 | 延后回复 2500 ms，发送后 350 ms 关闭唯一页面 target；回复到达后宿主执行 `osascript -e 'display notification "会话「人工核对会话」已完成" with title "DeepSeek Harness"'`，`08:37:14.604`–`08:37:14.788`，退出码 0、stderr 空。通知中心横幅未截屏（§5）。 | 通过（命令已执行） |
| 4 | 完成恰好一声并与系统通知同时出现 | 通知构造 `08:36:08.477`、音频起播 `08:36:08.487`（差 10 ms，缓冲 1.04 s）；回答后完成通知 `08:36:27.984`、起播 `08:36:27.989`（差 5 ms）；均恰好 1 次。 | 通过（真实 Web Audio 起播；可听性未测，§5） |
| 5 | 点击通知回对应会话；不存在时忽略点击 | 修复前：真实通知的 `onclick` 存在但调用后视图仍停在「延迟标题会话」。修复后（`77b84b0`）：切到 B 后调用 A 通知的 `onclick`，页面标题由 `延迟标题会话 — DeepSeek Harness` 切回 `人工核对会话 — DeepSeek Harness`，无错误。不存在会话分支由 G14 单测覆盖，未做删除后实测（§5）。 | 通过（修复后） |
| 6 | 权限拒绝后声音仍播放、无未捕获错误 | 页面 `Notification.permission` 实测 `denied`，发送消息后 `audioStarts=1`、`notifications=0`、`errors=[]`、`consoleErrors=[]`。 | 通过 |
| 7 | 通知显示会话标题；无可用标题显示固定文案 | 有标题：`会话「人工核对会话」已完成`；新会话标题生成延后 7 s 时先显示 DSH 标题服务的确定性回退标题 `会话「请回复无标题回落核对」已完成`，随后 LLM 标题生效后为 `会话「延迟标题会话」已完成`；禁用两个标题插件的 `verify-notitle` 实例中，完成通知为固定文案 `会话已完成` 且仍响一声。 | 通过 |
| 8 | 当前正在查看的会话完成仍响铃并通知 | 在当前可见的「人工核对会话」中完成时 `audioStarts=1` 且通知正文带标题；提问待处理时通知 `会话「人工核对会话」正在等待你的回答` + 1 次声音，回答提交后完成通知 + 1 次声音。 | 通过 |

**等待时序真实运行观测（补充，`manual-verify-10.4.md` §4）**：

- 后台任务（`waitForBackground: true`）：任务 `bash-b986b8d87fe04a14`（`sleep 36`）注册 `09:39:09.961`、轮结束 `09:39:09.985`，等待期间（3 s 采样）0 通知 0 声音；通知 `09:39:41.440`，**轮结束到通知 31,455 ms = 250 + 30,000 + 1,200 + 5 ms**。任务 `09:39:45.983` 结算，通知后 7 s 仍为 1 次声 1 条通知。任务结算自动续跑轮（新 jobId `bash-5136cabbc3ca4c6d`，轮结束 `09:39:46.041`）同样等待，音频起播 `09:40:17.509`（+31,468 ms）。
- 子 Agent（`waitForSubagents: true`）：主轮 21 结束 `09:44:18.704`（子 Agent 已启动），子会话运行到 `09:44:22.711`；等待期间 2.5 s 采样 0 通知 0 声音；父自动续跑轮 22 结束 `09:44:22.779`，通知构造 `09:44:23.981`，**距父轮结束 1,202 ms**，距子会话结束 1,270 ms。

## 5 观测面限制（不阻塞 FEATURE_GO，如实记录）

- 可听性只观测到真实 Web Audio 的 `AudioBufferSourceNode.start` 调用、AudioContext `running` 与缓冲时长；未做声学录制或人耳确认。
- 关闭全部页面时 `osascript display notification` 以退出码 0 执行且参数正确，但未截屏 macOS 通知中心横幅；`osascript` 命令桥本身没有点击回跳；Electron 桌面通知及其点击在本次 web profile（无 `Electron.Notification`）中不存在，未实测。
- 浏览器通知点击调用的是真实 `Notification` 对象的 `onclick` 处理函数（未在 OS 横幅上做物理鼠标点击）；会话不存在的点击由单测 G14 覆盖，未做删除会话后的端到端点击；归档不等于不存在，未用归档冒充。
- 「后稳定期内重新运行取消」「1199/1200 ms 边界」「后稳定期内配置变更重判」等分支未做真实时间端到端构造，由既有注入计时器单测与集成测试覆盖。
- 静音时段的真实时钟抑制未实际等待跨入时段验证（已保存跨午夜时段并回读）；该行为由 `quiet-hours` 与引擎单测覆盖。
- 其他字段只验证了保存/重载回读；仅「完成」开关做了不重启的即时行为生效验证。

## 6 结论

**`FEATURE_GO`**：自动化证据（全量 15/15、54/54 需求矩阵、跨任务集成与设计对齐）与真实运行时人工核对（八条交互面 + 后台任务/子 Agent 等待时序）共同支撑可交付；10.4 修复了人工核对发现的点击入口运行时错配并通过红绿回归与真实浏览器复测。§5 的观测面限制不改变实现满足需求的结论。后续若发现与 §5 相关的新问题，按新缺陷流程处理。
