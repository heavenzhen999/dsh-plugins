RC=0；失败清单：无

# 特性级校验（V1）：全量套件与覆盖矩阵

- 规格：`20270101-session-notification-reason-kinds`（会话提醒按结束原因分类）
- 校验树：worktree `auto-aaf85682`，基线 `4604fab9`，被校 HEAD `15cd45b`（实现 8f40b54→15cd45b 全部已提交，校验期间工作区除未跟踪的 `task-back/*.log` 外无改动）
- 范围：28 个需求 ID（1.1–1.7、2.1–2.7、3.1–3.3、4.1–4.7、5.1–5.4）

## 1. 全量验证证据（唯一一次 `pnpm check:all`）

- 命令：`pnpm check:all > .kiro/specs/20270101-session-notification-reason-kinds/task-back/validate-full.log 2>&1`
- 结果：`RC=0`，失败清单「无」；本任务只运行这一次全量门禁，此后未再改动任何源码 / 测试 / 文档 / 配置。
- 15 项全过：`validate-full.log` L838–L852（`lint`、`fmt:check`、`check:repo`、`check:pkg`、`check:code`、`check:docs`、`check:test`、`check:host`、`check:client`、`check:config`、`check:gov`、`check:rule-cases`、`typecheck`、`test`、`build`），汇总在 L854 `check:all 通过（15 项）`。
- 本包读数：`validate-full.log` L646–L647 —— `dsh-session-notification` Test Files 24 passed (24)、Tests 519 passed (519)，零失败、零跳过。
- 复跑方法：`pnpm check:all > .../task-back/validate-full.log 2>&1; echo RC=$?; tail -n 30 .../validate-full.log`。

## 2. 运行时冒烟（真实插件产物）

- 命令：`PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH" pnpm smoke > .../task-back/smoke-4.1.log 2>&1`，`RC=0`。
- 关键读数（`smoke-4.1.log` 全文 9 行）：
  - L2：`dsh 0.4.0-rc.2`，使用临时 `DSH_HOME` 与仓内 profile 隔离（不触碰本机 profile）。
  - L3：产物齐全，8 个 bundle 包 × `lib/index.js`，双半区包另含 `lib/client.js`。
  - L4–L6：临时 profile 就绪、8 个包已链入、8 个条目均在 roster 中。
  - L7：服务已启动 `http://127.0.0.1:53264/?token=***`，零未激活条目。
  - L8：HTTP 可达，根路径 303。
  - L9：`验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`。
- 说明：冒烟是真实插件装配级启动证据，与 L1 的全量门禁互补；本特性的运行时面（host + client 双半区产物）确已能 boot。

## 3. 需求覆盖矩阵（28 个需求 ID）

路径省略共同前缀 `packages/dsh-session-notification/`；行号为被校 HEAD `15cd45b`。

| ID | 需求要点 | 实现位（文件:符号 / 行） | 验证位（用例或证据） | 未满足项 |
| --- | --- | --- | --- | --- |
| 1.1 | 正常完成归成功 | `src/host/behaviors/signal-source.ts` `turnEndReasonOf` L69–L72（`completed` 原样） | `tests/host/behaviors/signal-source.spec.ts` L215「turn/end 的完成、出错、中止、阻塞四类原因原样归一为 turnEnd」 | 无 |
| 1.2 | 运行出错归出错 | 同上 L71（`error` 原样） | `signal-source.spec.ts` L215 | 无 |
| 1.3 | 被中止归中止 | 同上 L71（`aborted` 原样） | `signal-source.spec.ts` L215 | 无 |
| 1.4 | 被阻塞归阻塞 | 同上 L71（`blocked` 原样，新增值） | `signal-source.spec.ts` L215 | 无 |
| 1.5 | 缺失/空/未知/非四类归其他且不抛错 | 同上 L70–L72（非对象 / 非字符串 / 扩展值统一 `return 'unknown'`） | `signal-source.spec.ts` L233（限额、中断、分叉、扩展 → unknown）、L251（缺失 / 非对象 / 非字符串不抛错） | 无 |
| 1.6 | 同一段停稳按主会话最近一次原因归类 | `src/host/behaviors/reminder-engine.ts` `ingestTurnEnd` L277–L283（`record.lastTurnKind` 每次覆盖）；`takeTurnKind` L331–L337 | `tests/host/behaviors/reminder-engine.spec.ts` L1111「同一段空闲前收到多次结束原因时按最近一次归类」 | 无 |
| 1.7 | 只按主会话自身原因，不用子 Agent 结果 | `reminder-engine.ts` `rootOf` L312–L326 + 按会话记录原因 L277–L279；子会话记录不参与根判定 L340–L347 | `reminder-engine.spec.ts` L1139「子 Agent 的结束原因不作为主会话根的归类」、L1150「子 Agent 的终态原因不清理主会话的挂起请求」 | 无 |
| 2.1 | 成功停稳发完成提醒 | `reminder-engine.ts` `emitCompleted` L339–L347 → `emitDecision` L154–L170 | `reminder-engine.spec.ts` L1046「成功原因在停稳时发出一次带成功原因的完成提醒」；`tests/host/routes/host-playback-notification.spec.ts` L734 | 无 |
| 2.2 | 出错停稳发提醒且内容可辨 | 同上 L346（携带 `reason: 'error'`）；`src/shared/reminder-types.ts` `notificationBodyOf` L105–L108 → 「会话出错」L93 | `reminder-engine.spec.ts` L1057；`tests/client/behaviors/notification-bridge.spec.ts` L335「出错原因显示会话出错」；`host-playback-notification.spec.ts` L734 | 无 |
| 2.3 | 阻塞停稳发提醒且内容可辨 | `reminder-engine.ts` L346；`reminder-types.ts` L94「会话被阻塞」 | `reminder-engine.spec.ts` L1074；`notification-bridge.spec.ts` L345；`host-playback-notification.spec.ts` L734 | 无 |
| 2.4 | 中止不发完成提醒（含声音/系统通知）且不补发 | `reminder-engine.ts` `emitCompleted` L345 `if (reason === 'aborted') return`（先 `state.phase='done'`、`armed=false`） | `reminder-engine.spec.ts` L1096「中止原因在停稳时不发完成提醒也不补发」；`host-playback-notification.spec.ts` L800（无 play/notify 帧、不触发原生、事后不补发） | 无 |
| 2.5 | 其他/缺失保持既有完成提醒 | `reminder-engine.ts` `takeTurnKind` L334 `?? 'unknown'`；`reminder-types.ts` L108 回退完成文案 | `reminder-engine.spec.ts` L1085「其他原因在停稳时保持既有完成提醒并携带其他原因」；`tests/shared/reminder-types.spec.ts` L211、L215 | 无 |
| 2.6 | 复用既有门禁（完成开关/等待/静音/系统开关），不新增重复 | `reminder-engine.ts` `emitDecision` L153–L170（事件开关 → 静音 → `systemNotification`）；等待路径同函数族 L349–L364 | `reminder-engine.spec.ts` L1219（等待子 Agent 携带原因）、L1233（后台超时携带原因）、L1248（完成开关关闭）、L1258（静音时段）、L1270（系统提醒关闭） | 无 |
| 2.7 | 不新增配置项与事件种类，三类由既有「完成」开关控制 | `src/host/behaviors/config.ts`、`src/shared/sound.ts` 未在本次变更集合内（`git diff --name-only 4604fab9..HEAD` 无此二文件） | `reminder-types.spec.ts` L232「固定标题、既有正文、帧版本、事件种类与端点角色常量不因原因扩展而变」；`reminder-engine.spec.ts` L1281「提问与授权决定不携带原因」 | 无 |
| 3.1 | 中止/出错/阻塞立即失效挂起并停重复 | `reminder-engine.ts` `retiresPending` L269–L271 + `ingestTurnEnd` L277–L283 → `retirePending` | `reminder-engine.spec.ts` L1160（中止）、L1173（出错）、L1186（阻塞）、L695；`host-playback-notification.spec.ts` L853 | 无 |
| 3.2 | 成功/其他不清除仍有效挂起 | `reminder-engine.ts` L280 `if (!retiresPending(...)) return` 提前返回，只写原因不动挂起 | `reminder-engine.spec.ts` L1199（成功）、L1209（其他）；`host-playback-notification.spec.ts` L870「成功与其他原因不清除…重复照常继续」 | 无 |
| 3.3 | 原因缺失/未知不清挂起也不恢复已停重复 | 同上 L334（未知按 `unknown`）+ L270–L271（`unknown` 不在终态集） | `reminder-engine.spec.ts` L1209；`host-playback-notification.spec.ts` L853（对照：只有三种终态才停） | 无 |
| 4.1 | 客户端与原生通道都按归类取文案 | `src/client/behaviors/notification-bridge.ts` `show` L148 `notificationBodyOf(frame.kind, frame.reason)`；`src/host/behaviors/system-notifier.ts` `defaultText` L190–L191；`src/host/behaviors/dispatcher.ts` L148–L155 把原因带进 `notify` 帧 | `notification-bridge.spec.ts` L324/L335/L345；`tests/host/behaviors/system-notifier.spec.ts` L576；`host-playback-notification.spec.ts` L734、L778 | 无 |
| 4.2 | 中止不投递客户端与原生完成通知 | `reminder-engine.ts` L345 在 `emitDecision` 之前返回 → 无决定即无帧（`dispatcher.ts` 只消费决定） | `host-playback-notification.spec.ts` L800；`reminder-engine.spec.ts` L1096 | 无 |
| 4.3 | 固定标题不变，正文只按原因固定文案（不含会话内容/路径/凭据） | `reminder-types.ts` `NOTIFICATION_TITLE` L88、`NOTIFICATION_OUTCOME_BODIES` L91–L95、`NOTIFICATION_BODIES` L98–L102 | `reminder-types.spec.ts` L197（三句固定正文）、L223（提问/授权不随原因变）、L232；`system-notifier.spec.ts` L517 | 无 |
| 4.4 | 原生兜底标题与正文与客户端一致 | `system-notifier.ts` `defaultText` L190–L191（同一 `NOTIFICATION_TITLE` + `notificationBodyOf`）；`createNativeNotifier.notify` L176–L178 接收 `reason?`；分派器 L139–L140 透传 | `system-notifier.spec.ts` L158（原因透传原生端口）、L174（无原因）、L576；`host-playback-notification.spec.ts` L778「原生回退…与客户端一致的正文与固定标题」 | 无 |
| 4.5 | 缺原因/非法原因按完成文案降级，不丢帧不抛错 | `notification-bridge.ts` `isTurnEndKind` L76–L78 + `parseNotifyFrame` L96–L97（非法只忽略该字段，必需字段校验不变） | `notification-bridge.spec.ts` L366「非法原因忽略该字段但不丢帧」、L379；`host-playback-notification.spec.ts` L932 | 无 |
| 4.6 | 旧宿主无原因字段仍按既有完成文案，向后兼容 | `notification-bridge.ts` L96–L97（字段缺省 → 帧无 `reason`）→ L148 取默认完成文案 | `notification-bridge.spec.ts` L355「旧宿主帧缺少原因字段时仍按完成文案展示」；`host-playback-notification.spec.ts` L888、L909（旧消费路径仍显示完成文案） | 无 |
| 4.7 | 点击跳转、权限检查、失败静默语义不变 | `notification-bridge.ts` `show` / `resolveNotificationConstructor`（权限只读、构造失败 `catch { return }` L151–L153）；`system-notifier.ts` 原生能力探测与点击导航未改 | `host-playback-notification.spec.ts` L490（点击导航）、L506（会话不存在）、L524（导航抛错/拒绝）、L548（无原生能力）；`system-notifier.spec.ts` L122、L135 | 无 |
| 5.1 | 原因不可读/扩展类型按其他继续，不中断其他信号与会话 | `signal-source.ts` L69–L72 + L172 单信号出口；读取失败不抛错 | `signal-source.spec.ts` L233、L251、L279「未知结束原因不影响后续信号与其他会话」 | 无 |
| 5.2 | 任一路径抛错静默吞掉，不影响另一路与其他提醒 | `dispatcher.ts` L135–L156 两路各自 `try/catch`；`system-notifier.ts` 回退路径同样捕获；`notification-bridge.ts` L151–L153 构造失败静默 | `tests/host/behaviors/dispatcher.spec.ts` L289（播放抛错通知照常）、L307（通知抛错播放照常）；`host-playback-notification.spec.ts` L571 | 无 |
| 5.3 | 不修改也不依赖宿主完成未读/失败标记 | `reminder-engine.ts` 只读 `sessions`/`pendings`/`jobs` 与运行态，无 `completionUnread`/`completionFailed` 读写；`notification-bridge.ts` 只读 `Notification.permission` | `host-playback-notification.spec.ts` L956「判定与呈现不读取也不修改宿主完成未读与失败标记」 | 无 |
| 5.4 | 不接 TTS、不联网、不加依赖/素材、不改权限/去重/断线语义 | 变更集合不含 `package.json`、`pnpm-lock.yaml`、`src/shared/sound.ts`、`src/shared/protocol.ts`（`REMINDER_FRAME_VERSION` L13 仍为 `1`、`SINK_ROLES` L51、端点 L83–L85 未变） | `reminder-types.spec.ts` L232；冒烟 8 bundle 真 boot、零未激活（`smoke-4.1.log` L3、L7）；`docs/limits/session-notification.md` L17 声明不接 TTS | 无 |

未满足项：无（28/28 覆盖）。

## 4. 跨任务一致性核对（实现 / 测试 / 文档三处）

| 契约 | 实现位 | 测试位 | 文档位 | 判定 |
| --- | --- | --- | --- | --- |
| (a) `TURN_END_KINDS` 五值与 `TurnEndKind` | `src/shared/reminder-types.ts` L14–L16（`['completed','error','aborted','blocked','unknown']`） | `tests/shared/reminder-types.spec.ts` L153（取值域恰为五值）、L158（信号可取任一值） | `docs/projects/internal-contracts/session-notification.md` L12（逐字列出五值）、L18（完成行四类+中止）、`docs/limits/session-notification.md` L14 | 三处一致 |
| (b) 三句固定正文、固定标题与 `notificationBodyOf` 回退 | `reminder-types.ts` L88（`NOTIFICATION_TITLE='DeepSeek Harness'`）、L91–L95（`会话已完成`/`会话出错`/`会话被阻塞`）、L105–L108（非完成按事件取；`error`/`blocked` 细分；其余回退完成） | `reminder-types.spec.ts` L197、L205、L211（缺省回退）、L215（其他/中止/非法回退）、L223（提问/授权不随原因变） | 内部契约 L27（同一映射与回退口径）；`README.md` L61、`README.en.md` L63（同一事实，英文侧为等义描述「its own wording for an error and for a blocked turn」）；limits L14 | 三处一致（英文为等义表述，非矛盾） |
| (c) `HostSignal.turnEnd.reason` / `ReminderDecision.reason?` / `notify` 帧 `reason?` / 原生端口 `{sessionId, kind, reason?}` | `reminder-types.ts` L33（turnEnd 必带 `reason`）、L47（决定可选）、L58（`notify` 帧可选；`play` 帧 L57 无该字段）；`dispatcher.ts` L148–L155；`system-notifier.ts` L34、L139–L140 | `reminder-types.spec.ts` L164、L187；`dispatcher.spec.ts` L244（通知帧带原因、播放帧不带）、L271（无原因决定保持旧形状）；`system-notifier.spec.ts` L158、L174 | 内部契约 L12（帧与类型）、L24（决定携带原因）、L28（原生端口 `notify({sessionId, kind, reason?})`） | 三处一致 |
| (d) 信号源只读 `reason.kind`；`blocked` 原样、其余缺失/扩展归 `unknown` | `signal-source.ts` `turnEndReasonOf` L68–L73（`isRecord(reason) ? textOf(reason.kind)`，四值原样、其余 `unknown`），不向下传取消防因/错误详情 | `signal-source.spec.ts` L215、L233、L251、L279 | 内部契约 L22（逐句写明只读 `reason.kind` 与归一口径）；limits L14 | 三处一致 |
| (e) 引擎：最近原因、根重入清除、读取后清除、中止静默不补发、中止/出错/阻塞清挂起、成功/其他不清、不改宿主未读/失败标记 | `reminder-engine.ts` L277–L283（覆盖写入）、L331–L337（读取即清除、未读到 `unknown`）、L460–L466（根重入清除）、L339–L347（中止静默）、L269–L271（终态三因才清挂起） | `reminder-engine.spec.ts` L1111、L1123（根重入不继承）、L1096、L1160/L1173/L1186（清）、L1199/L1209（不清）、L1281；`host-playback-notification.spec.ts` L956 | 内部契约 L24（原因参与完成判定全文）、L25（挂起收敛）；limits L14（同口径）、L15（不读宿主投影） | 三处一致 |
| (f) 通知桥白名单与非法/缺失回退 | `notification-bridge.ts` `isTurnEndKind` L76–L78 + `parseNotifyFrame` L89–L98（必需字段校验不变，`reason` 非法只忽略） | `notification-bridge.spec.ts` L355（旧帧缺字段）、L366（非法不丢帧）、L379（中止/未知回退）；`host-playback-notification.spec.ts` L888、L909、L932 | 内部契约 L91；`design.md`「Data Contracts & Integration」L450–L461（NotifyFrame 校验同口径） | 三处一致 |
| (g) 不接 TTS、无新依赖/素材/配置、帧版本与端点角色不变 | `protocol.ts` L13 `REMINDER_FRAME_VERSION = 1`（未改）；`reminder-types.ts` L51 `SINK_ROLES`、L83–L85 端点；`config.ts`、`sound.ts` 不在变更集合 | `reminder-types.spec.ts` L232（标题/正文/帧版本/事件种类/端点角色常量不因扩展而变） | limits L17（不接 TTS、共用同一份完成语音）；冒烟 8 bundle、零未激活（`smoke-4.1.log` L3、L7） | 三处一致 |

结论：上述 7 组契约在实现、测试、文档三处无矛盾；未发现「实现改了而文档仍写旧口径」或反之的残留。

## 5. 设计端到端对齐

### 5.1 design.md 组件 ↔ 代码落点

| 设计组件 | 声明位置（design.md） | 代码落点 | 判定 |
| --- | --- | --- | --- |
| SharedReminderTypes | L212–L269 | `src/shared/reminder-types.ts`：`TURN_END_KINDS`/`TurnEndKind` L14–L16、`HostSignal.turnEnd.reason` L33、`ReminderDecision.reason?` L47、`ReminderFrame.notify.reason?` L58、`NOTIFICATION_TITLE` L88、`NOTIFICATION_OUTCOME_BODIES` L91–L95、`notificationBodyOf` L105–L108 | 有落点 |
| HostSignalSource | L272–L298 | `src/host/behaviors/signal-source.ts`：`turnEndReasonOf` L68–L73、`turnEnd` 发布 L172 | 有落点 |
| ReminderEngine | L299–L336 | `src/host/behaviors/reminder-engine.ts`：`retiresPending` L269–L271、`ingestTurnEnd` L277–L283、`takeTurnKind` L331–L337、`emitCompleted` L339–L347、根重入清除 L460–L466、`lastTurnKind` 字段 L57 | 有落点 |
| ReminderDispatcher | L337–L360 | `src/host/behaviors/dispatcher.ts`：`play` 帧 L135–L143（无原因）、`notify` 帧 L146–L155（带可选原因）、两路隔离 try/catch | 有落点 |
| SystemNotifier | L361–L395 | `src/host/behaviors/system-notifier.ts`：原生端口签名 L34、透传 L139–L140、`notify` L176–L178、`defaultText` L190–L191、平台命令桥 L337/L358 | 有落点 |
| NotificationBridge | L398–L433 | `src/client/behaviors/notification-bridge.ts`：`NotifyFrame.reason?` L61、`isTurnEndKind` L76–L78、`parseNotifyFrame` L89–L98、`show` L148 | 有落点 |

### 5.2 File Structure Plan 与实际改动集合

- design.md「Modified Files」L135–L145 列出的 6 个源码、`tests/**` 下相关测试、4 份文档，与实际 `git diff --name-only 4604fab9..HEAD` 中的非 spec 文件逐一对应：`src` 6 个、`tests` 7 个、文档 4 个（`README.md`、`README.en.md`、`docs/projects/internal-contracts/session-notification.md`、`docs/limits/session-notification.md`）。
- 未出现计划外源码/测试/配置改动：无新增包、无新增源文件、无 `package.json` / `pnpm-lock.yaml` / `.repo-lint.yaml` / `scripts/**` / `.kiro/settings/**` 改动。

### 5.3 未变项确认

- `play` 帧：`reminder-types.ts` L57 形状未变（`type/occurrenceId/kind/volume`），`dispatcher.spec.ts` L244 断言播放帧无原因字段。
- 声音路径：`src/shared/sound.ts` 与音频素材未在变更集合内。
- 配置 schema：`src/host/behaviors/config.ts` 未改，九项配置字段与默认值不变。
- 路由 / 事件种类 / 端点角色 / 帧版本：`src/shared/protocol.ts` 未改（`REMINDER_FRAME_VERSION = 1`、`EVENTS_ENDPOINT_PATH`、`SINK_ROLES` 原样）；`reminder-types.spec.ts` L232 兜底断言。

## 6. 实际变更与边界核对

- `git diff --stat 4604fab9..HEAD`：35 files changed, 1854 insertions(+), 85 deletions(-)。
- 构成：源码 6 + 测试 7 + 文档 4 = 17 个实现面文件；其余 18 个为规格面（`tasks.md` 与 `task-back/impl-*.md`、`review-*.md`、`preflight.md`）。
- 越界核对：无其他 spec 目录改动、无根配置/规则面（`docs/standards/**`、`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`）改动、无 TTS/语音素材、无第三方依赖或素材登记面改动。文档中未出现本机绝对路径（`check:docs` 已过）。

## 7. 结论（Validation Report）

- DECISION: **GO**
- 机械结果：`check:all` RC=0（15/15，L838–L854）；本包测试 24 文件 / 519 用例全过（L646–L647）；运行时冒烟 RC=0（8 bundle 真 boot、零未激活、HTTP 303）；`TBD/TODO/FIXME` grep 于变更面零命中；`validate-full.log` 与本文件 secrets grep 零命中。
- 集成结果：装配级测试覆盖成功/出错/阻塞/其他/中止/缺原因全链路，客户端与原生正文一致，中止零帧零通知（`host-playback-notification.spec.ts` L734–L956）。
- 覆盖结果：28/28 需求 ID 均有实现位与验证位，未满足项「无」。
- 设计对齐：6 个设计组件全部有代码落点，File Structure Plan 与实际改动集合一致，`play` 帧 / 声音 / 配置 / 路由 / 事件种类 / 帧版本均未变。
- 边界结果：无越界文件、无新依赖与素材、无规则面或宿主状态投影改动。
- 跨任务一致性：7 组契约三处一致，无矛盾。
- 未满足项：无。
- 唯一一次全量门禁与冒烟均在本文件写出前完成，其后未改动实现面，证据新鲜。

exit=0
