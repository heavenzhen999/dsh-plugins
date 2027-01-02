---
STATUS: APPROVED
TASK: 8.1
RC: 2
EVIDENCE: task-back/review-8.1.log
---

## 评审结论

任务 8.1（补齐共享提醒协议与通知文案，边界 `ReminderProtocol`）在边界内实现，真实 diff 只改 `src/shared/reminder-types.ts` 与 `tests/shared/reminder-types.spec.ts` 两个文件；任务原文的四项可观察完成项各有实现位与用例承载。包级 typecheck 的 RC=2 经复跑逐条核对，全部 3 条错误都是 `Jobs` 信号旧 `activeCount` 形状的残留使用，归属后续 8.2/8.3（及其测试同步），本任务边界内零类型错。结论 APPROVED。

## 机械检查（`pnpm -C packages/dsh-session-notification` + 仓根命令，2027-01-01 复跑）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 共享协议单测 | `pnpm -C packages/dsh-session-notification exec vitest run tests/shared/reminder-types.spec.ts --maxWorkers=1` | RC=0，1 文件 / 22 用例全过 |
| 包 typecheck | `pnpm -C packages/dsh-session-notification typecheck` | RC=2，3 条错误（见下） |
| 包全量测试 | `pnpm -C packages/dsh-session-notification test` | RC=0，24 文件 / 465 用例全过 |
| 边界 lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <两个改动文件>` | RC=0，0 warning / 0 error |
| 宿主规则门禁 | `node scripts/check/r-host/index.mjs` | RC=0（扫描 6 项通过） |
| 占位标记 | 两个改动文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 |
| 密钥模式 | 两个改动文件 grep 凭据类词 | 0 命中 |

typecheck 的 3 条错误全部是 jobs 信号旧形状，逐条归属后续任务：

1. `src/host/behaviors/signal-source.ts(168,47)`：仍发布 `{ type:'jobs', sessionId, activeCount, available:true }` → 8.2（发布完整 `jobIds` 集合）承接。
2. `src/host/behaviors/reminder-engine.ts(486,58)`：仍读 `signal.activeCount` → 8.3（按 jobId 排除超时）承接。
3. `tests/host/behaviors/reminder-engine.spec.ts(146,44)`：测试内 jobs 工厂仍是 `activeCount` 形状 → 8.3 的引擎测试同步承接。

以上与实现者日志 `task-back/impl-8.1.log` 逐行一致；`dispatcher.ts`、`notification-bridge.ts` 在本次 typecheck 中没有任何错误（`sessionTitle?` 为可选、`notificationBody` 为新增导出，未破坏既有调用方），lead 转述摘要里「notify(...) 缺新必填参数、NotificationBridge 调用处报错」在实测输出中不存在，属摘要口径偏差，不影响实现本身。工作区里 `.kiro/specs/**` 的改动（tasks.md 新增任务 8–10、design/requirements 增量条款）与 `docs/todo/20270101-session-notification-premature-completion.md` 为任务派发前控制器的规格增量，代码改动面不含它们；实现者未改 `tasks.md`、未提交。

## 判断检查

- **验收覆盖**（tasks.md 8.1 四项可观察完成）：
  - 1200 ms 常量：`reminder-types.ts:64` 新增 `POST_WAIT_SETTLE_MS = 1200`，与 `SETTLE_MS` / `TREE_SETTLE_MS` 分开导出；用例 `reminder-types.spec.ts:183-186` 断言取值 1200 且大于 `SETTLE_MS`。
  - 任务标识集合形状：`:28-29` 改为可用 `{ type:'jobs'; sessionId: string; jobIds: readonly string[]; available: true }` 与不可用 `{ type:'jobs'; available: false }` 两态；用例 `:139-153` 断言两态对象精确形状、不可用态不含 `jobIds`/`sessionId`，并用 `@ts-expect-error` 断言旧 `activeCount` 形状不被类型接受。
  - 通知帧可选标题：`:51` 仅给 notify 帧加 `sessionTitle?: string`；用例 `:65-83` 断言带标题时 JSON 序列化保留字段、缺省时对象上不存在该键。
  - 三类事件有/无标题正文与空标题回落：`:93-103` 新增 `NOTIFICATION_TEMPLATES` 与 `notificationBody(kind, sessionTitle?)`，`undefined` 与 `''` 回落 `NOTIFICATION_BODIES[kind]`；用例 `:199-211` 对三类事件逐一断言带标题模板精确文案，并遍历 `eventKinds` 对无参 / `undefined` / `''` 三种回落均断言等于固定文案。
- **需求一致性**：3.7 由独立常量 `POST_WAIT_SETTLE_MS` 承载（引擎接入归 8.3）；3.10 由 jobs 信号的完整 `jobIds` 集合 / `available:false` 两态承载（发布方归 8.2、消费方归 8.3）；5.8 由 notify 帧可选 `sessionTitle` 与模板正文承载；5.9 由 `undefined` / 空串回落固定文案承载；5.11 由 `notificationBody` 只拼事件模板与标题（不引入消息正文/凭据）、`ReminderDecision` 不加标题字段承载。任务明确「本任务不改宿主或客户端接线」，接线归 8.2/8.3/8.4/9.x，不构成缺口。
- **设计一致性**：导出面与 design.md:385-393（`POST_WAIT_SETTLE_MS`、`ReminderFrame` notify 可选项、`NOTIFICATION_TITLE`、`NOTIFICATION_BODIES`、`notificationBody` 签名）逐项一致；design.md:395-398 规定的三条模板文案与 `undefined`/空串回落、`sessionTitle` 只接受规范化结果且本函数不做读取/截断/转义、`ReminderDecision` 不加标题字段，均与实现一致；HostSignal jobs 两态与 design.md:428-434 逐字一致；design.md:815 测试策略点名的四类用例全部存在。
- **边界审计**：`git diff --stat` 的代码面只有 `src/shared/reminder-types.ts`(+20/-3) 与 `tests/shared/reminder-types.spec.ts`(+92/-9)；未触碰 `host/**`、`client/**`、`tasks.md`、配置 schema 或其他包。没有把 8.2/8.3/8.4/9.x 的下游逻辑（任务集合维护、后稳定期状态机、标题读取、接线）推入共享层；共享层对外只多了一个纯函数与常量、改了类型，未引入新依赖或反向引用（既有「不向 host/client 反向引用」「shared 不含 schemastery」两条守卫用例仍通过）。
- **唯一文案源**：全包 grep `会话已完成` / `正在等待你的回答` / `正在等待你的授权` / `NOTIFICATION_BODIES` / `NOTIFICATION_TITLE` 显示，三个固定文案字面量与带标题模板只存在于 `src/shared/reminder-types.ts`；既有 host `system-notifier.ts:12,186,332,353` 与 client `notification-bridge.ts:11-12,138` 都从共享层导入常量，未另存副本。`notificationBody` 是带标题正文的唯一格式化入口。
- **测试质量**：删掉常量、改回 `activeCount` 形状、去掉 `sessionTitle?`、改错任一模板文案、去掉空串回落或让 `ReminderDecision` 接受标题并保留 `sessionTitle?`（会触发 `@ts-expect-error` 未使用 TS2578），都有对应用例变红。类型级断言（`:93-94`、`:150-151`）的失效会在 typecheck 输出里以 TS2578 暴露；本次复跑的 typecheck 只列 3 条后续任务错误、未列本 spec 文件，证明这几条 `@ts-expect-error` 确实命中且被消费。
- **RED 证据**：`task-back/impl-8.1-red.log` 显示实现前共享协议单测 `Tests 3 failed | 19 passed (22)`、`RED_VITEST_RC=1`，失败项为 `POST_WAIT_SETTLE_MS` 未导出（undefined）与 `notificationBody` 不是函数；同次 typecheck 报 `POST_WAIT_SETTLE_MS` / `notificationBody` 无导出、notify 帧无 `sessionTitle`、jobs 无 `jobIds`、`available:false` 不合法与旧 `@ts-expect-error` 未命中（TS2578）共 7 条，均与验收项直接相关，非笔误。
- **错误处理**：纯函数与类型改动无 I/O、无异常路径；`notificationBody` 对 `undefined` / `''` 显式回落，对 `EventKind` 以外的值靠类型约束。空白串未在共享层裁剪，符合 design.md:396「只做模板拼接与空值回落，不做读取、截断或转义」——规范化为 8.4 职责。

## 发现（非阻塞）

1. **Suggestion · `POST_WAIT_SETTLE_MS` 的「独立于初始稳定窗口」用例证明力较弱**（`reminder-types.spec.ts:183-186`）：仅断言等于 1200 且大于 `SETTLE_MS`，与 `TREE_SETTLE_MS` 数值相同，写法上无法区分二者是否被误用；独立性由 8.3 的引擎计时用例实际承载，本层不必强加断言。
2. **FYI · lead 转述的 CONCERNS 比实测多列了 `dispatcher.ts` / `NotificationBridge` 报错**：本次复跑 typecheck 只有 3 条 `activeCount` 错误，实现者自己落盘的 `impl-8.1.md` §CONCERNS 与日志也只列这 3 处；后续汇报以实测为准即可。
3. **FYI · 模板后缀与固定文案共享事件措辞**：`NOTIFICATION_TEMPLATES` 内「已完成 / 正在等待你的回答 / 正在等待你的授权」与 `NOTIFICATION_BODIES` 的固定文案各写一次，两者都在同一模块内，符合 design 指定的双常量结构，不构成第二文案源。

## 一句话总结

8.1 在 ReminderProtocol 边界内按已批准 design 与 task 原文补齐常量、jobs 两态信号、notify 可选标题与唯一正文格式化入口，22 条共享单测与全包 465 条测试全过，typecheck RC=2 的 3 条错误全部由后续 8.2/8.3 承接，验收通过。
