---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 新增 `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`（379 行）：`createSystemNotifier` 先投 `role=notify` 客户端帧，无连接或写入失败时回退宿主原生端口一次；`createNativeNotifier(options, overrides)` 两参分离生产注入面与可覆盖项——`options.navigation`（原生通道可用时组合根必传）与 `options.electronNotification`（可选，缺省按宿主解析），`overrides` 为 `platform` / `commandExists` / `run` / `text`；平台适配为 Electron 通知优先，其次 darwin `terminal-notifier`→`osascript`、linux `notify-send`、win32 `powershell`/`pwsh`，能力在装配期探测一次、投递失败即记不可用不再重试；文案取共享 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES`（`shared/reminder-types.ts`，不持有本地副本），点击经 `NavigationPort.openSession` 打开会话。
- 新增 `tests/host/behaviors/system-notifier.spec.ts`（28 例，含共享文案锁步用例）：客户端路径、播放连接不串投、写入失败回退、写入抛错回退、无连接原生、原生不可用/投递失败/抛错静默、释放幂等、Electron 点击成功、会话不存在、导航抛错、导航 Promise 拒绝、构造失败、三平台命令与参数、无能力平台、命令缺失、失败不重试、只注入导航端口的生产形态、命令桥文案按事件种类取共享常量。
- 未改 `host/index.ts`（6.1 装配）、`dispatcher.ts`、`shared/**`、`tasks.md`；无提交。

## 证据明细

目录：TDD 18–37 ｜ 最终验证 38–51 ｜ 需求映射 52–65 ｜ 设计对应 66–74 ｜ 未覆盖与风险 75–81 ｜ 7.1 校验整改 82–。

### TDD：标准 RED → GREEN

本任务无既有 flag 承载点（`host/index.ts` 归 6.1 装配、dispatcher 外壳归 3.3），按标准 RED → GREEN 执行，未使用 Feature Flag Protocol。

RED（`task-back/impl-3.2-red.log`，实现前跑全包套件）：

```
$ pnpm -C packages/dsh-session-notification test
FAIL tests/host/behaviors/system-notifier.spec.ts
Error: Cannot find module '../../../src/host/behaviors/system-notifier.ts'
Test Files  2 failed | 24 passed (26)
     Tests  1 failed | 421 passed (422)
```

失败原因是「被测行为整体缺失」（模块不存在，新用例一条都没跑）；另一失败为既有旧红 `settings.spec.tsx`（4.3/5.1 承接）。实现后未再改写测试断言（仅把两处标题/断言写准）。

第二轮 RED（`task-back/impl-3.2-red2.log`）：补「客户端集线器写入抛错时回退原生且不抛错」用例，先跑得到 `Tests 1 failed | 21 passed (22)`（`× 客户端集线器写入抛错时回退宿主原生通道且不抛错`，异常直接冒出），再加 `try/catch` 后 `task-back/impl-3.2-green2.log` 为 22 passed。

第三轮 RED（评审整改：注入面契约拆分，`task-back/impl-3.2-red3.log`）：测试先改成 `createNativeNotifier(options, overrides)` 形态并新增「只注入导航端口时按平台命令桥投递成功」，用 `-t '平台无通知能力时报告不可用且不执行命令'` 单跑得到 `AssertionError: expected true to be false`——旧单参实现的第二参被忽略，按真实宿主平台报告可用（断言先于任何投递，未执行真实通知命令）；改成两参后 22 passed。

### 最终验证（`task-back/impl-3.2.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | `RC=0`；`Test Files 24 passed (24)`、`Tests 452 passed (452)`（既有旧红 `settings.spec.tsx` 已由 5.1 / 5.2 收口） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | `RC=0` |
| host 门禁 | `node scripts/check/r-host/index.mjs` | `RC=0`（`check:host通过（扫描 6 项）`） |
| 静态检查 | `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-session-notification` | `RC=0` |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | `RC=0`（`check:test通过（扫描 5 项）`） |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | `RC=0`（`check:docs通过（扫描 12 项）`） |
| 格式 | `pnpm fmt:check`（全仓 1085 文件） | `RC=0` |

新增用例单跑（`task-back/impl-3.2-shared-text-green.log`）：`tests/host/behaviors/system-notifier.spec.ts` 28 passed（含后续装配任务补充的导航用例）。

### 需求 → 实现位 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 1.2 无页面仍能发出系统提醒 | `system-notifier.ts:132` 客户端未投递即进原生分支（`:134` 起为原生通道），路径不读取任何客户端存活状态 | 「没有任何客户端连接时直接由宿主原生通道承担」 |
| 5.1 系统提醒不判断页面开关/聚焦 | `system-notifier.ts:128` 只看 `hub.send` 与原生 `isAvailable`（`:134`） | 「存在通知连接时把通知帧投给客户端，宿主原生通道不参与」 |
| 5.4 桌面 Electron / Web 浏览器通知 | `system-notifier.ts:250` Electron 优先；客户端路径由 `role=notify` 连接（浏览器 `Notification`）承担 | 「Electron 通知可用时优先使用它，点击回调经导航接口打开会话」「只有播放连接时不把通知帧投给播放连接，改由宿主原生通道承担」 |
| 5.5 权限未授予/发送失败不抛错、不阻断 | `system-notifier.ts:127` 客户端写入 try/catch；原生分支 `:133` try/catch；`deliverElectron` / `deliverCommand` 各自捕获 | 「客户端集线器写入抛错时回退宿主原生通道且不抛错」「宿主原生通道投递失败时静默返回」「宿主原生通道抛错时被吞掉，不向调用方抛出」「Electron 通知构造失败时返回未投递且不抛错」 |
| 5.6 点击跳转，会话不存在忽略 | `system-notifier.ts:283` 点击回调 → `system-notifier.ts:314` `openSessionQuietly`（同步抛错、返回 false、Promise 拒绝都忽略）；`navigation` 是 `createNativeNotifier` 的生产注入面（`system-notifier.ts:75`），组合根在原生通道可用时必传 | 「点击回调经导航接口打开会话」「点击时会话已不存在时忽略导航结果且不抛错」「导航接口抛错时点击静默忽略」「导航接口返回拒绝的 Promise 时点击静默忽略」「只注入导航端口时按平台命令桥投递成功」 |
| 5.7 无页面重复/系统提醒仍执行 | 原生路径不依赖客户端，`createSystemNotifier` 每次调用独立判定 | 同 1.2 用例 + 「通知连接写入失败时回退宿主原生通道且只投递一次」 |
| 8.4 无通知能力静默跳过、声音照旧 | `system-notifier.ts:134` 能力不可用直接 return，不碰 `hub` 的播放角色 | 「宿主原生通道不可用时静默跳过且不抛错」「平台无通知能力时报告不可用且不执行命令」「平台命令缺失时报告不可用且不执行命令」 |

其余平台适配用例：macOS `terminal-notifier` 优先与 `osascript` 回退、Linux `notify-send`、Windows PowerShell toast 脚本、投递失败后不再重复尝试、「只注入导航端口时按平台命令桥投递成功」（不注入 Electron 构造面、命令桥可用）。

### 与设计的对应

- `design.md` §SystemNotifier 契约照做：`NavigationPort` / `NativeNotifierPort` / `SystemNotifier` 形状一致；客户端失败后只回退原生一次（`system-notifier.ts:121`）。
- 组合根注入面与可覆盖项分离（评审整改）：`createNativeNotifier(options, overrides)`。`NativeNotifierOptions.navigation` 为生产注入面（原生通道可用时组合根必传，缺失则类型不通过），`electronNotification` 为可选生产注入面（缺省按宿主解析、`null` 显式禁用）；`NativeNotifierOverrides` 的 `platform` / `commandExists` / `run` / `text` 只覆盖平台探测、命令执行与文案。这样「无页面原生通知点击回会话」不再依赖测试专用参数。
- 设计接口之外只加一处最小扩展：`NativeNotifierPort.dispose?()`（可选），供 `SystemNotifier.dispose()` 释放原生通道；不改设计既定字段。
- File Structure Plan 未列独立 native adapter 文件，故原生适配与 `SystemNotifier` 同放 `system-notifier.ts`，未新增文件。
- 通知文案单一真源：`system-notifier.ts:12` 从 `shared/reminder-types.ts` 导入 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES`，本地不持有 `APP_NAME` / 正文副本；`notify-send -a` 与 PowerShell 应用名同样用共享标题（7.1 校验整改项）。
- 平台命令只用共享固定文案，`sessionId` 不进入命令参数；Electron/平台能力在构造期探测一次，失败后不再重试命令。

### 未覆盖与风险（非阻断）

- **平台命令桥没有点击回调**：CLI 通知（`osascript` / `notify-send` / PowerShell）无法回传点击事件，因此点击导航只在 Electron 路径接通；命令桥为设计所述「尽力投递」。无 Electron 时的深链打开由 `createSessionNavigation`（`system-notifier.ts:217`，`dsh://open?session=…`）承担；命令桥通知本身仍无点击回调，属设计已知限制。
- **默认命令执行是同步 `execFileSync`（超时 2s）**：与契约「投递成功返回 true」一致且可测，但极端情况下会短暂占用宿主事件循环；提醒为低频事件，暂可接受。如需异步化，可把 `run` 换成注入的异步实现并放宽契约。
- **Electron 通知由宿主解析**（`createRequire` 兜底，失败即走平台桥）；组合根可用 `electronNotification` 显式注入，测试即用注入替身，不触碰真实系统命令。
- **评审建议（本轮未改，非阻塞）**：① Electron 投递失败即整条原生通道记不可用、不再尝试平台桥，沿用「装配期记录一次探测结果、不反复尝试命令」的口径（design.md:522），如需按通道分别降级可在 6.1 装配期细化；② `NativeNotifierPort.dispose?()` 为契约外可选扩展，若设计不接受可改由组合根 `ctx.effect` 承担清理；③ 导航返回值用 `instanceof Promise` 判异步，自定义/跨 realm thenable 的拒绝不会被捕获，本仓导航端口为同 realm Promise，暂按低风险记录。

### 7.1 校验整改：通知文案共享真源

`task-back/validate-full.md` 的阻断项 F1：`shared/reminder-types.ts` 已导出 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES`，而 `system-notifier.ts` 仍本地重复一份同值文案（`APP_NAME` + 本地 `NOTIFICATION_BODIES`），与「共享真源」声明矛盾。

整改（行为与接口不变）：

- 删除本地 `APP_NAME` / `NOTIFICATION_BODIES`；`system-notifier.ts:12` 改为从 `../../shared/reminder-types.ts` 值导入 `NOTIFICATION_TITLE` / `NOTIFICATION_BODIES`。
- `defaultText`（`:185`）返回共享标题与共享正文；`notify-send` 的 `-a` 应用名（`:332`）与 PowerShell `CreateToastNotifier(...)`（`:353`）同样改用 `NOTIFICATION_TITLE`，不再新增第二份取值。
- 测试改为引用共享常量：Electron 通知 `{ title: NOTIFICATION_TITLE, body: NOTIFICATION_BODIES.completed }`、`terminal-notifier` / `osascript` / `notify-send` / PowerShell 参数断言全部对齐共享取值，并新增锁步用例「命令桥文案按事件种类取共享常量」（`system-notifier.spec.ts:444`，逐 kind 断言 `NOTIFICATION_BODIES[kind]`）。

TDD 说明：本轮是去重重构、行为不变，不产生行为红。按重构期口径先加锁步断言再改实现：断言在旧实现上因取值相同而通过（特征化守卫），替换为共享导入后仍全绿；一旦共享常量与宿主取值分叉，锁步用例即红。相关日志 `task-back/impl-3.2-shared-text-pre.log`（整改前）与 `task-back/impl-3.2-shared-text-green.log`（整改后 28 passed）。

门禁（`task-back/impl-3.2.log`）：包测试 `RC=0`（24 文件 / 452 passed）、typecheck `RC=0`、`check:host` `RC=0`、`pnpm fmt:check` `RC=0`、oxlint / `check:test` / `check:docs` `RC=0`。
