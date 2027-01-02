---
STATUS: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: task-back/review-2.4.md
---

# 评审 2.4 原生通知接收原因并按原因取正文

## 变更摘要

- `system-notifier.ts`：`NativeNotifierPort.notify` 入参增加可选 `reason: TurnEndKind`；`NativeNotifierOverrides.text` 扩展为 `(kind, reason?) => NotificationText`。
- `createSystemNotifier.notify` 把 `frame.reason` 透传给 `native.notify`（`frame.reason` 缺省即传 `undefined`，设计允许）。
- 缺省文案 `defaultText` 改由共享 `notificationBodyOf(kind, reason)` 解析，标题仍固定 `NOTIFICATION_TITLE`；`NOTIFICATION_BODIES` 的直接引用在本文件移除。
- Electron 优先、平台命令桥、能力探测、点击导航、失败静默与「一次失败即置不可用」逻辑均未改动。
- `system-notifier.spec.ts`：增强 `FakeNative` 记录 reason；新增 6 个用例（透传/无原因、Electron 三原因正文与标题、缺省+unknown+aborted 回退、text 覆盖函数收参、无客户端连接时原生回退正文与标题、正文不含会话内容）。
- 仅两文件改动 + 回执，无越界；`dispatcher.ts`、`shared/**`、文档均未被本任务触碰。

## 证据明细

- 复用落盘全量证据 `task-back/impl-2.4.log`（23:29:58，晚于源码 23:29:38 与测试 23:29:28，新鲜）：`Test Files 24 passed (24)` / `Tests 498 passed (498)`，同次 `TC_RC=0`。未重跑全量。
- 独立聚焦（`task-back/review-2.4.log`）：`vitest run tests/host/behaviors/system-notifier.spec.ts --maxWorkers=1` → 34/34，`FOCUS_RC=0`；`typecheck` → `TC_RC=0`。
- 格式（`task-back/review-2.4-fmt.log`）：`oxfmt --check` 两文件 `FMT_RC=0`。
- RED（`task-back/impl-2.4-red.log`，23:29:31）：4 failed / 30 passed，失败点分别为 `reason` 透传缺失、Electron 按原因正文、`text` 覆盖收参、原生回退正文；与实现缺口一一对应，非无关失败。
- 占位标记：两文件 `TBD|TODO|FIXME|HACK|XXX` 命中 0；密钥/凭据模式命中 0。
- 边界：`git status --porcelain` 仅 `M` 两文件 + `?? task-back/impl-2.4.md`（回执），与 `_Boundary: SystemNotifier_` 一致。
- 设计要求逐条核对：design 361–394（`NativeNotifierPort.notify` 契约、`text` 扩展、`frame.reason` 透传、标题恒定、Electron/命令桥共用 `NotificationText`、失败静默）全部满足；SharedReminderTypes 262 的后置条件（error/blocked 各自文案，其余含缺省/unknown/aborted/非法 → 完成文案）与 `reminder-types.ts:105-109` 实现一致。
- 需求核对：2.2/2.3（原生通道按原因取文案）、4.1（通道间文案按原因一致，共用解析）、4.3（固定标题、正文无会话内容，用例断言 `args.join(' ')` 不含 sessionId）、4.4（原生兜底与共享解析同值）、4.7（导航/权限/失败静默用例未改且全绿）、5.2（失败路径各自静默吞错不变）。
- 静态敏感点：`TurnEndKind` 为 type-only 导入，`notificationBodyOf` 为运行时值导入且同为浏览器半区安全模块，无运行时加载风险；`text` 签名放宽对既有一参实现向后兼容；全仓无本包外 `NativeNotifierPort` 实现者。
- 测试有效性：新增用例在 RED 下失败、实现后通过；断言比对固定常量与共享解析结果，破坏实现即失败。
- 非阻塞观察（不要求整改）：① 既有「客户端写入失败回退原生」用例（spec:122）用无原因帧，未与 reason 组合断言，但该路径与新增用例共用同一行透传代码；② 非完成类（question/approval）携带 reason 时正文不变的组合未在本文件单测，该分支由 `reminder-types.spec.ts` 与既有 question 正文用例覆盖。
