---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md
---

## 变更摘要

- `turnEndReasonOf` 返回类型收到共享 `TurnEndKind`，新增 `blocked` 原样分支；其余一律 `unknown`（含缺失、非对象、非字符串、空串、扩展值），不抛错。
- 只读 `reason.kind`；不读 `reason.reason` 取消防因、`reason.error` 或其它载荷（单测用带 `code` 的载荷证明不泄漏）。
- 调用点 `onSessionEvent` 的 `turn/end` 未动，仍为 `turnEndReasonOf(data.reason)`；未新增导出、未改协议形状、未把原因处理前移到引擎侧。
- 单测 4 条覆盖：四类原样、限额/中断/分叉/插件扩展归 unknown、缺失与非对象/非字符串/空串归 unknown 且不抛错、未知原因不阻断后续信号与其他会话；既有载荷异常降级用例原样保留。
- 机械自验（本评审执行）：聚焦单测 22/22 RC=0、包 typecheck RC=0；包全量 470/470 复用实现者落盘证据且证据晚于最后一次代码改动。
- 需求 1.1–1.5、5.1 与 design `HostSignalSource` 逐条对上；改动限于边界内两文件 + 回执。

## 证据明细

### 改动面

- `git status --porcelain`：仅 `src/host/behaviors/signal-source.ts`、`tests/host/behaviors/signal-source.spec.ts` 两处修改，另有未跟踪回执 `task-back/impl-2.1.md`；无越界文件。
- `git diff --stat HEAD`：2 文件 / +70 −15。
- 源码 diff 实质：`import type` 增 `TurnEndKind`；`switch` 四分支改为单行四值判断 + 默认 `unknown`；函数注释同步。
- 依赖方向：只引用 `../../shared/reminder-types.ts` 的既有 `TurnEndKind`（design「Allowed Dependencies · SharedReminderTypes」允许）；`TURN_END_KINDS` 已含 `blocked`（任务 1 提交 8f40b54 交付），本条未改共享层。

### 机械检查

- 真实 diff：逐行读源码与测试 diff，未以实现者报告为据。
- 回归安全：实现者全量证据 `task-back/impl-2.1.log`（24 文件 / 470 用例全绿，23:08:08 落盘）晚于源码最后改动 23:07:55 与测试最后改动 23:07:44，证据新鲜，未重跑全量。
- 本评审独立重跑（`task-back/review-2.1.log`）：`vitest run tests/host/behaviors/signal-source.spec.ts --maxWorkers=1` → `Tests 22 passed (22)`，`VITEST_RC=0`；`pnpm -C packages/dsh-session-notification typecheck`（`tsc --noEmit`）→ `TYPECHECK_RC=0`。
- 占位标记：改动两文件 grep `TBD|TODO|FIXME|HACK|XXX` 零命中。
- 密钥：grep `api_key|secret|token|password|bearer` 仅命中测试数据字面量 `'max-tokens'`（宿主原因值），非凭据。
- 运行时敏感静态检查：仅 `import type`，无 type-only import 作值用、无新增依赖、无全局引用；typecheck RC=0。
- 边界遵守：`_Boundary: HostSignalSource_` 与改动文件一致；无引擎/分派器/客户端改动。
- 边界审计：未把下游行为（原因入决定、挂起收敛、帧透传）提前塞进信号源；`turnEnd` 仍只带 `{ type, sessionId, reason }`，未新增隐藏耦合或共享所有权。
- RED 证据：`task-back/impl-2.1-red.log`（23:07:48）`Tests 3 failed | 19 passed (22)`，失败条目恰为本任务新增的三条用例（四类原样 / 缺失降级不抛错 / 未知不阻断后续），断言差异均为 `blocked` 被判为 `unknown`；证明测试确实守护新行为，非搭架子。

### 需求与设计核对

- 1.1 `completed` → `completed`：四类原样用例首项断言。
- 1.2 `error` → `error`：同上第二项。
- 1.3 `aborted` → `aborted`：同上第三项。
- 1.4 `blocked` → `blocked`：同上第四项（RED 期间为 unknown，新增分支后转绿）。
- 1.5 缺失/为空/未知/不属四类 → 其他且不抛错：`data: {}`、`reason: undefined`、`reason: null`、`reason: 'completed'`（字符串而非对象）、`kind: ''`、`kind: 42` 六种形态断言 `unknown` 并 `not.toThrow()`。
- 5.1 不可读或插件扩展未知类型 → 其他、不中断后续信号与其他会话：`plugin-extension-kind` 与 `unmapped-kind` 用例，其后 `s-other` 的 `completed` 与 `s-main` 的 `blocked` 仍按序产出。
- design「HostSignalSource · Responsibilities」：`completed/error/aborted/blocked` 原样、`max-tokens/interrupted/forked/插件扩展/缺失/非字符串/空串` 全为 `unknown`，与 design 第 281 行枚举逐项对应（无遗漏项）。
- design「Implementation Notes」：调用点不变、校验覆盖与 design 第 296 行清单一致；`每个事件最多发布一条 turnEnd` 未被破坏。
- design「Data Models · TurnEndKind」：输出值域落在五值内，无第六值。
- design「Error Handling」：原因异常在信号源归 `unknown`、不抛错、不阻断后续信号（`publish` 的既有逐监听器 try/catch 未改动）。

### 测试质量

- 断言用 `toEqual` 比对完整信号数组，能反向证明未携带额外字段（`{ kind:'blocked', code:'limit' }` 用例若泄漏 `code` 会失败）。
- 既有 19 条用例标题与断言原样保留（会话服务缺失、读取抛错、订阅被拒等载荷异常降级不回归），无删测。
- 破坏实现即红：RED 日志可复现，非事后补写。

### 发现（非阻塞）

1. FYI：`switch` 改为四值 `if` 判断，与 design「仅替换联合与 switch 分支」的字面形态略有出入，语义等价、更短，无隐藏语义，不构成契约偏离。
2. Suggestion：`toEqual` 会忽略值为 `undefined` 的多余属性，若要堵死「泄漏一个 undefined 字段」这类退化，可改用 `toStrictEqual`；当前 `code` 用例已覆盖真实载荷泄漏，不阻塞。
3. FYI：任务原文「限额/恢复类」在 design 第 281 行具体化为 `interrupted` / `forked`，实现与之一致；其余未来新增值由默认分支兜底为 `unknown`。
