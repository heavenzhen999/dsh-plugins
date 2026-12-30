---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

# 4.3 切换客户端入口并移除旧引擎

## 变更摘要

| 文件 | 动作 | 说明 |
| --- | --- | --- |
| `src/client/index.ts` | 改写（244 → 170 行） | `inject` 收窄为 `['slots', 'locale', 'configForms']`；删掉引擎接线、状态订阅、`configOf` 投影与 uiSession/sessions 结构面；在 `ctx.effect` 内建 `PlaybackBridge`（role=play）与 `NotificationBridge`（role=notify）并返回 disposer；locale 注册、locale 同步、按包配置卡注册、旧静音值一次性迁移全部保留 |
| `src/client/behaviors/engine.ts` | 删除 | 页面内判定引擎退场（判定在宿主 `host/behaviors/reminder-engine.ts`） |
| `src/client/behaviors/status-frame.ts` | 删除 | 状态差分退场（成帧在宿主 `host/behaviors/signal-source.ts`） |
| `tests/client-inject.spec.ts` | 重写（780 → 596 行，17 → 13 例） | 去掉 engine 替身与全部引擎装配用例；新增两桥启动/卸载/降级/通知点击用例 |
| `tests/client/behaviors/engine.spec.ts` | 删除（41 例） | 被测实现已退场 |
| `tests/client/behaviors/status-frame.spec.ts` | 删除（20 例） | 被测实现已退场 |
| `tests/client/behaviors/e2e-playback.spec.ts` | 删除（15 例） | 主体是「真实 client apply × 真实引擎」的端到端发声 |
| `tests/client/behaviors/e2e-resolution.spec.ts` | 删除（5 例） | 主体同上；播放解析优先级在 `sounds.spec.ts` S5/S11 已有直接用例 |
| `tests/client/behaviors/alpha2-compat.spec.ts` | 删除（6 例） | 主体是旧世代宿主「无 sessionStatus 不激活判定」，客户端已无判定 |
| `tests/stubs/session-notification-assembly.ts` | 删除（215 行） | 仅被上述两个 e2e 文件使用 |
| `tests/client/components/settings/settings.spec.tsx` | 修改（-26 行） | 移除 engine 替身与「行为入口回落值」用例（见「决策」1） |
| `docs/todo/20261229-…调研.md` | 修改（1 行） | 两处指向被删文件的链接改为指向宿主判定引擎（见「决策」4） |

未改 `tasks.md`、未提交、未碰 `host/**`、`shared/**`、`sounds.ts` / `voice-cache.ts` / `custom-audio.ts` / `settings-card.tsx` 内部。

## TDD：先红后绿

入口是行为变更（客户端不再自判），按标准 RED → GREEN 执行，无 flag 承载点（桥的运行时唯一入口就在 `client/index.ts`）。

RED（`task-back/impl-4.3-red.log`，实现前只跑入口 spec）：

```
$ pnpm -C packages/dsh-session-notification exec vitest run tests/client-inject.spec.ts --maxWorkers=1
 × G1 正向: inject 只声明入口实际消费的 slots / locale / configForms
 × G11 启动: 入口建立 role=play 与 role=notify 两条互不共用的连接
 × G12 卸载: 入口清理函数关闭两条连接，之后投递帧不再发声
 …
 Test Files  1 failed (1)
      Tests  11 failed | 2 passed (13)
```

失败原因即「行为整体缺失」：旧入口不建任何事件流连接、`inject` 多出 `sessions` / `uiSession`，故连 `mountPlugin` 的 fiber 都不激活（G1b/G3b/G9/G10 一并红）。

GREEN（`task-back/impl-4.3-green.log`，同一命令）：

```
 ✓ tests/client-inject.spec.ts (13 tests)
      Tests  13 passed (13)
```

实现后未改写任何断言；唯一调整是假连接 `emit` 在 `close()` 后不再派发（真实 EventSource 关闭后同样不派发），使 G12 的「卸载后不发声」可观测而不是恒真。

## 最终验证

| 检查 | 命令 | 结果 | 日志 |
| --- | --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `RC=0`；`Test Files 23 passed (23)`、`Tests 390 passed (390)`（改动前 `28 files / 482 tests`，唯一红为 settings.spec 旧契约用例） | `task-back/impl-4.3.log` |
| 入口 spec | `… exec vitest run tests/client-inject.spec.ts --maxWorkers=1` | `RC=0`，`13 passed` | `task-back/impl-4.3-green.log` |
| 类型检查 | `pnpm -C … typecheck` | `RC=0` | `task-back/impl-4.3-typecheck.log` |
| 构建 | `pnpm -C … build` | `RC=0`（`lib/client.js` 内 `startEngine` / `statusFrameOf` 命中 0 次） | `task-back/impl-4.3-build.log` |
| 客户端纯度门禁 | `node scripts/check/r-client/index.mjs` | `RC=0`（扫描 8 项） | `task-back/impl-4.3-client.log` |
| 静态检查 | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <3 文件>` | `RC=0`，0 warning 0 error | `task-back/impl-4.3-lint.log` |
| 格式 | `pnpm exec oxfmt --check <3 文件>` | `RC=0` | `task-back/impl-4.3-fmt.log` |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | `RC=0`（扫描 5 项） | `task-back/impl-4.3-test.log` |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | `RC=0`（12 项；修复前因调研稿死链为红） | `task-back/impl-4.3-docs.log` |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `RC=0`（6 项） | `task-back/impl-4.3-host.log` |
| 治理门禁 | `node scripts/check/r-gov/index.mjs` | `RC=0`（150 条规则） | `task-back/impl-4.3-gov.log` |
| config 门禁 | `node scripts/check/r-config/index.mjs` | `RC=0` | — |
| **既有红（非本任务）** | `node scripts/check/r-code/index.mjs` | `RC=1`：`shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（1.2 引入的 `RepeatIntervalMinutes` 别名，4.1/4.2 已同报） | `task-back/impl-4.3-code.log` |
| **既有红（非本任务）** | `node scripts/check/r-pkg/index.mjs` | `RC=1`（4 处）：`dsh-plugin-shared/README.md` 的 `createRouteErrorWriter` / `guardRoute` 使用方清单未登记 `dsh-session-notification`（3.x 路由接入） | `task-back/impl-4.3-pkg.log` |
| **既有红（非本任务）** | `node scripts/check/r-repo/index.mjs` | `RC=1`：根目录 `.research`（既有未跟踪调研目录） | `task-back/impl-4.3-repo.log` |

包级、类型、构建、客户端纯度门禁全绿；三条既有红与本任务 diff 无交集。

## 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 1.4 首帧只登记、不补发 | `client/index.ts` 桥接线只对到达的帧生效，没有快照、没有重放；判定在宿主 | G6（建连后零 fetch，首个 play 帧才发声）；宿主侧 `tests/host/behaviors/reminder-engine.spec.ts:364` 首帧基线 |
| 2.2 子 Agent 自身变化静默 | 客户端不再有任何会话状态订阅（`inject` 与 `apply` 均无 `uiSession` / `sessions.list`） | G1（inject 精确三服务）、G1b（只提供三服务时 fiber 正常激活）；宿主侧 `reminder-engine.spec.ts:377` |
| 5.4 桌面/Web 通知形态 | `NotificationBridge` 缺省用全局 `Notification` 展示，权限只读 | G14（notify 帧 → 浏览器通知实例）；`notification-bridge.spec.ts`（4.2） |
| 8.3 声音失败静默 | 播放桥吞掉播放异常；入口不因建连失败中断其他注册 | G13（全局无 `EventSource` → 入口不抛、配置卡照旧注册）、G12（卸载后帧不再触发播放链）；`playback-bridge.spec.ts`（4.1） |

## 设计对应

- `design.md` **PlaybackBridge**（`:548-571`）：`createPlaybackBridge()` 走缺省端点（共享 `SINK_ROLES[0]`）与缺省播放（`playKindSound`），入口只负责 `start` / `dispose`。
- **NotificationBridge**（`:573-596`）：`createNotificationBridge({ openSession })` 走缺省端点（`SINK_ROLES[1]`）与全局 `Notification`；`openSession` 是唯一注入缝。
- **Client entry**（`:598-602`）：`inject` 收窄为三项；两桥在同一 `ctx.effect` 内启动并一并释放；locale 与配置页注册保留；`startEngine` / `uiSession` 订阅删除。
- **File Structure Plan**（`:127-133`、`:149-150`）：`engine.ts` / `status-frame.ts` 及其 spec 退场。
- **System Flows**（`:185-204`）：播放与通知各自一条角色连接，互不共用；客户端只做播放与展示。
- **Error Handling**（`:635-642`）：播放异常吞掉、建连失败静默、通知点击失败忽略、`dispose` 关连接清去重。
- **Testing Strategy**（`:650-676`）：入口用例覆盖两桥启动/卸载/降级；旧引擎用例按任务边界删除，有效规则由宿主引擎用例承接。

## 决策与偏离（需评审确认）

1. **`settings.spec.tsx` 的「行为入口回落值与 CONFIG_DEFAULTS 逐键相同」用例删除，而非补全 9 键。**
   该用例经 `startEngine` 替身读 `getConfig()`，被测对象是「客户端配置投影」；本任务删掉引擎后该投影没有任何消费方，且 `R-CLIENT-INDEX-FILE` 只允许 `client/index.ts` 导出 `inject` / `apply`（值导出），迁移后无法保留可测出口。契约本身未失守：宿主 `tests/host/behaviors/config.spec.ts:78-93`（九键齐全）、`:135-142`（schema default 与 `CONFIG_DEFAULTS` 同源）、`:257-261`（五项新键逐键相等）已逐键守卫；设置卡侧的默认值来源仍直接是 `CONFIG_DEFAULTS`（`settings-card.tsx` `configValuesOf` / `CONFIG_FIELDS[].defaultValue`），相关复位用例全绿。**这是本任务唯一的「等价最小修复」落点，请评审裁定接受或改派到 5.1。**
2. **通知点击的 `openSession` 用 `ctx.get('sessions').open`，不声明 `uiWorkspace`。**
   本仓已安装的 `@deepseek-ai/dsh-client-runtime` 里没有 `uiWorkspace` 服务（全包 grep 无此名），可验证的会话打开能力只有 `ISessions.open(sessionId)`（`contract/sessions.d.ts:35`，注释明确「unknown ids fail loud」）。因此按其实际注入名之外的最稳妥形态处理：**不占 `inject`**（host 裁剪该服务时插件照常激活），在点击时经 `ctx.get('sessions')` 惰性读取，`open` 缺失或抛错都由通知桥吞掉 → 需求 5.6「会话已不存在忽略且不报错」。`dsh-cost-panel/src/client/index.ts:41` 是同类惰性读取先例。
3. **退场测试文件的覆盖去向。** `engine.spec.ts`（41）、`status-frame.spec.ts`（20）、`e2e-playback.spec.ts`（15）、`e2e-resolution.spec.ts`（5）、`alpha2-compat.spec.ts`（6）共 87 例随实现删除后，仍有效的规则分别由宿主侧承接：首帧基线 / 整树空闲 / 去重 → `tests/host/behaviors/reminder-engine.spec.ts`；上传音频 > 内置语音 > 静默与各类失败 → `tests/client/behaviors/sounds.spec.ts`（S5、S11、上传 decode 失败、404/异常静默）。任务 6.3 仍按票面做正式迁移与回归，未在本任务越界补写宿主用例。
4. **`docs/todo/20261229-提醒播报插件上报与播放时机调研.md` 两处死链。** 该调研稿（未跟踪）链接到被删的 `status-frame.ts` / `engine.ts`，删文件后 `r-docs` 由绿转红。已就地改为指向 `host/behaviors/reminder-engine.ts` 并注明旧文件随宿主判定上线退场；只动这一句，其余正文未改。
5. **陈旧构建产物。** `pnpm ... build` 后 `lib/types/client/behaviors/{engine,status-frame}.d.ts` 仍残留（`tsc` 不清理已删源文件的输出），已手工删除；`lib/` 在 `.gitignore` 内，不进提交。

## 未覆盖与风险

- **客户端不再有任何配置消费面**：播放音量随宿主帧下发，通知由宿主决定是否发送。若后续要在客户端读配置（例如 5.1 的「系统提醒」开启时申请通知权限），需要重新引入一个读取缝，不要复活`configOf`那套全量投影。
- **卸载语义是「关连接 + 清去重」，不摘监听器**（4.1 的设计选择）。入口用例据此把假连接建模为「关闭后不再派发」，与真实 `EventSource` 行为一致；若未来换成不自带终止语义的连接实现，需要补摘监听。
- **客户端侧端到端回归面收缩**：删掉的 87 例中有 20 例是「装配 × 真实判定」的集成断言，现由宿主单测 + 桥单测覆盖，但「宿主帧 → 浏览器实播」的跨半区链路要到 6.2 才有端到端用例；在那之前这条缝只有本例 G6 的局部覆盖。
- **`uiWorkspace` 缺位**是宿主能力问题，不是本任务可解项：若运行环境的 client runtime 确实提供该服务且语义不同（例如带面包屑路由），6.x 装配时应改用它并在 `inject` 中按实际名声明。

## 证据

- 入口实现：`packages/dsh-session-notification/src/client/index.ts:35`（`inject`）、`:57-62`（`sessionOpenerOf`，惰性读 `sessions.open`）、`:159-169`（桥所在 `ctx.effect`，返回两桥 disposer）。
- 入口用例：`packages/dsh-session-notification/tests/client-inject.spec.ts` — G1 / G1b / G1c / G2 / G3 / G3b / **G11**（两桥启动、各接自己角色）/ **G12**（卸载关闭两连接、帧不再发声）/ **G13**（无 `EventSource` 降级）/ **G14**（通知点击：能力在时打开、抛错静默、缺失静默）/ G6（locale → 语音 URL lang）/ G9–G10（旧静音迁移）。
- 退场事实：`git diff --stat` = 11 files changed, 226 insertions(+), 2945 deletions(-)；`src/`、`tests/` 内 `behaviors/engine` / `status-frame` / `startEngine` / `StatusRow` / `statusFrameOf` 命中 0 次。
- 全量日志：`task-back/impl-4.3{,-red,-green,-typecheck,-build,-client,-lint,-fmt,-test,-docs,-host,-gov,-code,-pkg,-repo}.log`。
