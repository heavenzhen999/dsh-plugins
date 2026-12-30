---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要（裁决）

4.3 在 `_Boundary: Client entry_` 内完成切换：`src/client/index.ts` 收窄 `inject` 为 `['slots','locale','configForms']`，在单个 `ctx.effect` 内启动 `role=play` 的 `PlaybackBridge` 与 `role=notify` 的 `NotificationBridge` 并返回 disposer，删除 `startEngine` / `uiSession` 订阅 / `configOf` 投影；`client/behaviors/{engine,status-frame}.ts` 与 5 个旧 spec + 1 个装配 stub 删除；`client-inject.spec.ts` 重写到 13 例（G11–G14 覆盖两桥启动、卸载、EventSource 缺失降级、通知点击）。647e 报告与真实 diff 一致，无越界改动（未碰 `host/**`、`shared/**`、`settings-card.tsx`、`tasks.md`）。

## 机械检查（本轮实测，晚于最后一次源码改动 23:32）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=0；23 files / 390 tests 全绿（`/tmp/r43-test.log`） |
| 类型检查 | `pnpm -C … typecheck` | RC=0 |
| 客户端纯度门禁 | `node scripts/check/r-client/index.mjs` | RC=0（8 项） |
| 静态检查 | `pnpm exec oxlint --deny-warnings <3 文件>` | RC=0，0 warning / 0 error，140 规则 |
| 占位标记 | grep `TBD/TODO/FIXME/HACK/XXX` 三文件 | 0 命中 |
| 密钥 | grep `api_key/secret/token/password/Bearer` | 0 命中 |
| 边界 | `git status` / `git diff --stat` | 11 文件，`src/client/**` + `tests/client/**` + `tests/stubs/**`，WITHIN |
| RED 证据 | `impl-4.3-red.log` | VERIFIED：实现前 11/13 红（G1/G1b/G2/G3b/G11–G14/G6/G9/G10），GREEN 13/13 |

旁证：`grep -rn "startEngine\|statusFrameOf\|behaviors/engine\|status-frame" src tests` 在包内 0 命中（唯一残留是 `settings.spec.tsx:163` 的死夹具，见 F1）；`uiWorkspace` 在已装 `@deepseek-ai/dsh-client-runtime@0.1.1-rc.2` 中 0 命中，`ISessions.open(id)` 存在且注释为 "Select a session as current … unknown ids fail loud"（`lib/types/client/contract/sessions.d.ts:35`）。

## CONCERNS 独立裁定

**① 删 `settings.spec` 的「行为入口回落值 == CONFIG_DEFAULTS」用例而非补 9 键：可接受。**
该用例经 `startEngine` 替身调 `getConfig()`，被测对象是客户端配置投影；本任务删引擎后该投影无任何消费方，`R-CLIENT-INDEX-FILE` 的 `ALLOWED_EXPORTS = {inject, apply}`（`scripts/check/r-client/r-client-index-file.mjs:27`）也确实不留可测出口——补 9 键等于给死代码造守护。契约本身未失守：宿主 `tests/host/behaviors/config.spec.ts:78-93`（C1 九字段齐全 + schema default 与 defaultConfig 同源）、`:135-142`（五项新键逐键回落）、`:257-261`（旧四键配置九项一致）已逐键守卫；卡侧默认值仍直接取 `CONFIG_DEFAULTS`（`settings-card.tsx:81-84`），`settings.spec.tsx` 32 例全绿。被删的旧需求 4.5 属已退场的客户端引擎 spec，本 spec 无对应条款。

**② 通知点击用 `ctx.get('sessions').open`、不声明 `uiWorkspace`：满足 5.6，降级登记有缺口（F3）。**
事实面成立：`uiWorkspace` 在已装 client runtime 中不存在（全包 grep 0），可用的会话打开能力只有 `ISessions.open`；design 的 inject 条款是条件式（"若通知桥使用 `uiWorkspace`，按其实际注入名加入"），该条件在本环境不可满足，选 `sessions` + 惰性读不构成对强制选项的静默替换。5.6 的「会话已不存在则忽略且不报错」由两处兜住：桥对同步抛错与 Promise 拒绝都吞（`notification-bridge.ts:124-131,106-113`），G14 同时覆盖「open 抛错静默」与「能力整体缺失静默」。代价是未声明依赖：服务改名时静默失效——这正是 F3 要登记的降级面，属文档任务缺口，不是本任务实现缺陷（`dsh-cost-panel/src/client/index.ts:41` 有同形态先例）。

**③ 删 5 个旧 spec 与 stub：在 4.3 退场范围内，无丢失未承接的行为。**
`tasks.md:143` 明文「退场测试文件的删除归 4.3」。逐条对位：`engine.spec`（整树空闲 / 首帧基线 / 去重 / 子 Agent 静默）→ `tests/host/behaviors/reminder-engine.spec.ts:161-232,364-386,470-615` 有同名规则；`status-frame.spec`（成帧）→ `signal-source.spec.ts`；`e2e-resolution` P1–P4（上传 > 语音 > 静默）→ `sounds.spec.ts` S5（:291）/ S11（:429）/ 上传 decode 失败（:399）；`e2e-playback` S5、`e2e-resolution` P5 的「宿主无 webServer 不抛」→ 归 6.1 票面「缺少可选宿主服务时静默降级」；跨半区「宿主帧 → 浏览器实播」与多页面单响 → 6.2（Depends 4.3, 6.1）；旧键/音量/三开关回归 → 6.3。删掉的用例数也对得上：482−390=92 = 87 + settings 1 + inject 4。

**④ 客户端无配置读取缝对 5.1：不留隐藏前置条件。**
5.1 的 `Boundary: SettingsCard`，卡经 `registerBundleConfigPage` 从槽框架取 scope，默认值直接 `import { CONFIG_DEFAULTS }`，不需要入口提供配置缝；被删的 `configOf` 只服务引擎判定。唯一真实时序依赖是「系统提醒开启时申请通知权限」（design NotificationBridge「权限请求时机…可由设置卡通过 `Notification.requestPermission` 触发」），它落在 5.1/6.2，不在入口（F5）。

## FINDINGS

- **F1（Suggestion）死夹具**：`tests/client/components/settings/settings.spec.tsx:162-163` 仍注入已无消费方的 `sessions` / `uiSession` 假服务。无害，建议随 5.1 清掉。
- **F2（Suggestion）G12 的卸载后断言弱于标题**：`client-inject.spec.ts:33` 的假连接 `emit` 在 `close()` 后直接返回，故「投递帧不再发声」实际证明的是假连接语义（与真实 `EventSource` 一致），未证明桥摘监听器。建议在 Z12 补一句注释或直接调 `handle` 级反例。
- **F3（Important，特性级，不阻断本任务）文档事实失同步**：`docs/projects/internal-contracts/session-notification.md:22,27,122,135,149,161,165` 与 `docs/limits/session-notification.md:12,13,15,16,22,23,44,45,51` 仍把 `status-frame.ts` / `engine.ts`、`uiSession.sessionStatus` 判定、「不产生系统通知」写成现状，且 `tests/stubs/session-notification-assembly.ts` 已删仍在清单里。design.md「Modified Files」列了这两份文档，但 `tasks.md` 没有任何任务承接（7.1 只做一致性核对、不改文档）。4.3 票面只要求「实现及其测试引用」，故不驳回；需控制器补派或并入 7.1，并在其中登记 ② 的「`sessions.open` 缺失 → 点击不跳转」失效面。
- **F4（Suggestion）提交说明义务**：design「Testing Strategy」末段要求「若直接删除文件需在提交说明中标注替代测试位置」；4.3 尚未提交，commit message 需写明（impl 报告「决策 3」的对位映射可直接引用）。
- **F5（FYI）5.4 在 Web 端的可达性**：桥只读 `Notification.permission`、从不请求；若 5.1 不补 `requestPermission`，用户未手动授权前系统提醒恒静默。属 5.1/6.2 面，登记供控制器裁定。

## 证据明细

- 真实 diff：`git status --porcelain` = 11 文件（2 删源、1 改入口、6 删/改测试、1 删 stub、1 改 settings spec）。
- 本轮复跑：`/tmp/r43-test.log`（RC=0、390 passed、Start 23:37:43，晚于 `src/client/index.ts` 的 23:32:14）、`/tmp/r43-tc.log`、`/tmp/r43-client.log`、`/tmp/r43-lint.log`。
- 实现方证据：`task-back/impl-4.3{-red,-green,typecheck,build,client,lint,fmt,test,docs,host,gov,code,pkg,repo}.log`（三条既有红 `r-code` / `r-pkg` / `r-repo` 与本任务 diff 无交集，已抽查确认：`shared/types/config.ts` 别名、`dsh-plugin-shared/README.md` 使用方清单、根 `.research` 未跟踪目录）。
