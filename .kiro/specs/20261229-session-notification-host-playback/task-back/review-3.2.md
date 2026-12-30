---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.log
---

## 评审结论

任务 3.2（系统通知调度与平台适配）在 `SystemNotifier` 边界内实现，需求 1.2 / 5.1 / 5.4 / 5.5 / 5.6 / 5.7 / 8.4 各有可观察行为与独立用例承载。初评的唯一阻塞点（生产注入面被文档标为「测试专用」、与 design 强制组合根注入 `NavigationPort` 冲突）已按 REMEDIATION 修掉：`NativeNotifierOptions`（`navigation` 必填、`electronNotification` 可选）与 `NativeNotifierOverrides`（`platform` / `commandExists` / `run` / `text`）分离，`createNativeNotifier(options, overrides)` 两参；新增「只注入导航端口、不注入 Electron、平台命令桥可用」用例（spec:437）证明生产最小构造形态无需测试替身即可拿到导航端口。第三轮 RED（`task-back/impl-3.2-red3.log`：旧单参实现 `expected true to be false`）证明该用例在修复前会红。

实现者 CONCERNS 中「平台命令桥无点击回调」经复核查证**不是阻塞缺口**：design.md:489 把平台桥定为「尽力投递」、design.md:505 的 `NativeNotifierPort.notify` 写的是「支持点击时内部调用 `NavigationPort.openSession`」、design.md:688 把平台能力差异固化为「客户端通知优先、宿主原生兜底、平台不支持则 8.4 静默」。点击导航由客户端 notify 路径（4.2）与 Electron 原生路径共同承载，后者本任务已接通并有四类失败忽略用例。

## 证据明细

### 机械检查（评审者自跑，见 `task-back/review-3.2.log`，整改后复跑）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test -- --maxWorkers=1` | RC=0；`Test Files 24 passed (24)`、`Tests 452 passed (452)`（初评时的旧红 `settings.spec.tsx` 已由 4.3 / 5.1 修复，现全绿） |
| 本 spec 汇总 | 全量日志中 `tests/host/behaviors/system-notifier.spec.ts` | 28 passed（初评 22 例 + 整改新增 1 例 + 后续任务扩充） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0（`navigation` 必填使漏注入在编译期即失败） |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0（扫描 6 项） |
| lint | `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification` | RC=0 |
| 格式 | `npx oxfmt --check`（本任务 2 个文件） | RC=0 |
| 占位标记 / 凭据 | 两个文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` 与凭据模式 | 0 命中 / 0 命中 |
| 边界 | `git status --porcelain` | 仅 `system-notifier.ts`（321 行）与 `system-notifier.spec.ts`（491 行）两个 `??`；tracked 文件零改动 |
| RED | `impl-3.2-red.log`（模块缺失）、`impl-3.2-red2.log`（回退抛错）、`impl-3.2-red3.log`（注入面拆分） | 三份均与验收项相关，修复前均红 |

### 判断检查

- **验收覆盖**：四条可观察完成项逐条命中——客户端路径（spec:82）、写入失败/抛错回退（spec:114、127）、只连播放连接时不串投且回原生（spec:95）、无页面原生路径（spec:140）、原生不可用静默（spec:152）、点击成功与不存在会话忽略（spec:192、222）。
- **需求一致性**：1.2/5.1/5.7 由「不读客户端存活、只按 `hub.send` 结果分派」满足（system-notifier.ts:116-131）；5.5/8.4 由三层 try/catch 与 `isAvailable()` 早退满足（:117、126、238、250）；5.4 由客户端 `role=notify` 优先 + 原生兜底满足（浏览器通知桥属 4.2）；5.6 由 `deliverElectron` 的 click → `openSessionQuietly` 满足（:233-235、256-264），同步抛错、返回 false、Promise 拒绝三类均有用例。
- **设计一致性**：`SystemNotifier` / `NavigationPort` 签名与 design.md:499-513 一致；「同一次 notify 只在一条通道投递、客户端失败只回退一次」的后置条件成立；`NativeNotifierOptions.navigation` 必填对应 design.md:492「组合根必须同时注入」与 design.md:520「ctx.effect 持有原生通知适配器与 NavigationPort」；文案为固定常量、`sessionId` 不进命令参数（design.md:494/521）。
- **边界审计**：改动全部落在 `SystemNotifier` 面；`host/index.ts`（6.1 装配）、`dispatcher.ts`、`shared/**` 均未动；原生适配与 `SystemNotifier` 同文件符合 design.md:123 只列 `system-notifier.ts` 一行；新增 `system-notifier.spec.ts` 与 design.md:659 测试策略点名一致。
- **测试质量**：断言落在帧落点、原生调用参数、命令名与参数、`isAvailable`、导航调用与不抛错；移除回退分支、click 绑定或注入面拆分即红。

### 7.1 复核（文案常量去重，2026-12-30）

- 事实：`shared/reminder-types.ts:80-87` 的 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES` 由 4.2 提交（`d65e66b`）引入，本任务此前另存一份本地常量，构成同一事实两处；现已删除本地副本，全部调用点改用共享常量（system-notifier.ts:12、186、332、353）。
- 用例：`system-notifier.spec.ts:444-461`「命令桥文案按事件种类取共享常量」遍历 `eventKinds` 断言每条命令正文等于 `NOTIFICATION_BODIES[kind]`；另有 Electron 构造参数 `toEqual({title: NOTIFICATION_TITLE, body: NOTIFICATION_BODIES.completed})`（:218-221）与三平台参数断言改取共享常量，任何一处再自造字面量即红。
- 机械：包测试 RC=0（452 passed）、typecheck RC=0、`node scripts/check/r-host/index.mjs` RC=0、oxlint RC=0、oxfmt RC=0；`git status --porcelain` 仅本任务 3 个已跟踪文件被修改（system-notifier.ts、其 spec、impl-3.2.md），无越界。

### 发现（非阻塞）

1. **FYI · 已闭环（7.1 复核）**：通知标题/正文已改为从 `shared/reminder-types.ts` 的 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES` 导入，host 本地重复常量删除；初评的「文案常量未共享」不再成立。
2. **Suggestion · `NativeNotifierPort.dispose?()` 是契约外扩展**：design.md:503-507 只定 `isAvailable` / `notify`，清理责任在组合根（design.md:520）；保留该可选方法需在设计面登记，或由 `ctx.effect` 承担清理。
3. **Suggestion · Electron 投递失败一次即永久弃用原生通道**（:157,170-172）：置 `usable=false` 后不再转向已探测可用的平台桥；design.md:522 只要求「记一次能力探测结果、不反复尝试命令」，未要求放弃另一条通道。
4. **Suggestion · 导航返回值用 `instanceof Promise` 判定**（:260）：跨 realm / 自定义 thenable 的拒绝会漏成未处理拒绝，改用 `typeof result?.then === 'function'` 更稳。
5. **FYI · 命令桥无点击属设计已知限制**：在「无 `role=notify` 客户端且无 Electron」环境，5.6 的点击导航不成立；design.md:489/505/688 已允许，6.1 装配时应在 `docs/limits/session-notification.md` 记录。
6. **FYI · `deliverElectron` / `openSessionQuietly` 仍接受 `NavigationPort | undefined`**（:228、256）：`navigation` 已改为必填，该容忍分支现为死路径，后续可收紧为必填类型。
