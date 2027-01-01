---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.md
---

## 变更摘要

- 边界内：`git diff --stat` 仅 `tests/host/routes/host-playback-notification.spec.ts`（+510/−5），`src/**` 零改动；`-5` 全是 import 与 `makeHost` 签名的替换行，既有 10 条用例断言未动。
- 链路为真：新装配 `createHostSignalSource` → `createReminderEngine` → `createReminderDispatcher`（真实 hub/`createEventsHandler`/`createSystemNotifier` → 真实 `createNativeNotifier` + 真实播放桥/通知桥），与 `src/host/index.ts:44-101` 的 `apply` 同形；仅 HTTP 长连接与平台通知 API 两处替身，与文件既有约定一致。
- 区分力成立：`blocked` 的「会话被阻塞」、`notify.reason`、中止静默、`error/blocked` 收敛挂起，四点都是本特性前不可能成立的行为，故用例不是复制单测桩的空壳。
- 未阻塞项 4 条（Suggestion/FYI），均已在「证据明细」给出可执行改进，不需要本轮整改。

## 证据明细

### 机械检查

| 检查 | 结果 |
| --- | --- |
| 回归安全 | PASS。复用落盘证据：`task-back/impl-3.1.log:38-39` → `Test Files 24 passed`、`Tests 519 passed`；`:46` → `TYPECHECK_RC=0`。聚焦：`task-back/impl-3.1-focused.log` → `Tests 24 passed (24)`。 |
| 证据新鲜度 | PASS。文件 mtime 23:46:15 < focused 23:46:26 < 全量 23:46:38；此后 `git status --porcelain` 仍只有该文件，无代码改动，故未重跑且不成立重跑。 |
| 占位标记 | PASS。`TBD/TODO/FIXME/HACK/XXX` 0 命中；`.only/.skip` 0 命中。 |
| 硬编码密钥 | PASS。密钥类模式 0 命中。 |
| 静态检查 | PASS。本人实跑（`task-back/review-3.1.log`）：`oxlint --deny-warnings` 单文件 `OXLINT_RC=0`；`oxfmt --check` 干净；`pnpm check:test` → `check:test通过（扫描 5 项）`。运行时敏感面复核：`eventKinds`/`NOTIFICATION_BODIES`/`TREE_SETTLE_MS`/`createHostSignalSource` 均为值引用，无 type-only import 当值用。 |
| 边界遵守 | WITHIN。唯一改动文件即 `_Boundary: Integration tests_` 允许的文件；`task-back/**` 为回执产物，未提交。 |
| 边界审计 | CLEAN。未把判定推入客户端，未引入新依赖/配置/事件种类/素材（需求 5.4）。 |
| RED 阶段 | N/A。验证型任务，生产实现由 2.1–2.5 提交；实现者已披露首跑 2/23 红（`impl-3.1.log:48-93`）判读为用例期望错，与 design.md 契约一致（缺原因帧归 `unknown`；有 notify 连接时走客户端通道）。 |

### 逐条覆盖（任务原文 → 用例）

| 任务原文可观察行为 | 用例（describe / it） | 判定 |
| --- | --- | --- |
| 成功/出错/阻塞/其他/缺原因各自产生预期通知，客户端正文 | 原因链路 ›「成功、出错、阻塞、其他与缺原因各自给出对应正文…」（`OUTCOMES` 五组，正文写死字面量） | 覆盖 |
| 原因从宿主事件到帧 | 原因链路 ›「通知帧携带归一原因，播放帧保持旧形状」（`reason = completed/error/blocked/unknown/unknown`） | 覆盖 |
| 原生回退正文与客户端一致、标题固定 | 原因链路 ›「无页面时原生回退通道…」（真实 `createNativeNotifier` + Electron 替身） | 覆盖 |
| 中止停稳无 play/notify 帧、无原生通知、不补发 | 原因链路 ›「中止停稳不产生播放或通知帧…」（并验证下一段只提醒一次、无遗留帧） | 覆盖 |
| 挂起在出错/阻塞/中止停重复 | 挂起重复提醒按终态原因收敛 › 第 1 条（三类循环，帧数恒等） | 覆盖 |
| 成功/其他不清挂起 | 同上 › 第 2 条（`completed`/`unknown` 仍按 5 分钟节拍） | 覆盖（需求 3.2/3.3） |
| 缺原因旧帧 → 新客户端 | 兼容降级 ›「缺原因的旧形状通知帧…」 | 覆盖（需求 4.6） |
| 新帧 → 旧客户端形状降级 | 兼容降级 ›「带原因的新帧在只认旧形状的消费路径上…」（先断言 `kind:'completed'`+`reason:'error'` 并存，再用 `legacyClientBody` 复算旧正文） | 覆盖（需求 5 兼容边界） |
| 非法原因只忽略字段不丢帧 | 兼容降级 ›「原因取值无法识别时…」（`reason:'interrupted'`） | 覆盖（需求 4.5） |
| 不修改宿主未读/失败标记 | 原因链路不触碰宿主状态投影 ›「判定与呈现不读取也不修改…」（注入 `sessions.list` 带 `completionUnread/completionFailed`，前后深比较恒等） | 覆盖「不修改」 |
| 既有等待/静音/完成开关/系统提醒开关 | 同 describe › 门禁三条 + 等待子 Agent（`TREE_SETTLE_MS`）+ 等待后台任务（`job/registered→job/settled`） | 覆盖 |
| 多页面单播与去重 | 同 describe ›「多页面单播与 occurrenceId 去重带原因后不回归」 | 覆盖 |

### 关于实现者 CONCERN「未知原因 vs 旧帧路径是否可区分」

可区分。宿主路径下 `turnEndReasonOf` 缺原因一律归 `unknown`，因此经真实信号源产出的帧**总带** `reason:'unknown'`（用例注释与断言一致，符合 design.md「Data Models / 通知正文映射」）；「完全没有 reason 字段」的旧宿主帧由 `hub.send(legacyFrame)` 直接构成，走真实通知桥验证回退。两者分别落在「原因链路」与「兼容降级」两个 describe，测试接缝选在帧层是唯一可行处（旧宿主无法在宿主侧复现）。

### 发现（均非阻塞）

1. **Suggestion**｜需求 5.3「不依赖」缺一条反向用例。`tests/host/routes/host-playback-notification.spec.ts:956-972` 只取 `completionUnread:true, completionFailed:true` 且原因 `error`——若实现改从 `completionFailed` 取正文，该用例仍绿。建议按同一形态补一组 `completionFailed:false`/`completionUnread:false` + `reason:'error'`，断言正文仍为「会话出错」。（现存缓解：多数用例的 `makeHost()` 让 `sessions` 缺席，正文照样按原因产出，因此整套并非无覆盖。）
2. **Suggestion**｜`:817` 的 `expect(FakeNotification.created).toEqual([])` 在该用例内恒真（只开了 `connectRaw` 原始连接，没有实例化通知桥）。中止「无完成类输出」由 play/notify 帧为空与原生实例为空两条强断言保证，故不构成覆盖缺口；建议改为在有页面（`openPage`）的前提下断言，或删掉以免误读。
3. **Suggestion**｜新增 `composeSignalRuntime`（`:668-723`）与既有 `composeRuntime`（`:338-364`）是两套并行装配，前者多了真实信号源。建议让 `composeRuntime` 委托前者以消重，并把 `:768` 的 play 形状断言升级为 `expect(play.frames('play')).toHaveLength(5)` 后再遍历，消除「play 帧为空时循环空转」的写法风险。
4. **FYI**｜需求 1.6（多次回合结束取最近一次）与 1.7（子 Agent 原因不作主会话归类）在装配层未覆盖，仅在引擎单测（`tests/host/behaviors/reminder-engine.spec.ts:1111`、`:1139`）覆盖；任务原文的可观察完成清单未要求装配层复现这两条，故不判缺陷。
5. **FYI**｜组合根未走 `apply`（路由由 `createEventsHandler` 直接构造）。`makeEventsRoute`（`src/host/routes/events.ts:103-105`）就是对同一函数的包装，帧形状断言（`event: <type>` + `data:` 单行 JSON，`src/host/behaviors/event-stream.ts:56-60`）已由 `:761` 与挂起用例的帧计数实证非空，故等价；`apply` 装配路径仍由既有首 describe 覆盖。

### 本人执行命令

- `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <file>` → `OXLINT_RC=0`
- `pnpm exec oxfmt --check <file>` → `All matched files use the correct format.`
- `pnpm check:test` → `check:test通过（扫描 5 项）`
- 全文落盘：`task-back/review-3.1.log`（未跟踪，按约定不提交）。
