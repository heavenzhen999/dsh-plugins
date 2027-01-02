---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要
- 重写 `packages/dsh-cost-panel/src/host/behaviors/install.ts`：导出 `ActiveSessionTrackerContext`、`ActiveSessionTracker`、`installActiveSessionTracker`；仅订阅一次 `session/event`，只接受非空字符串 `session.id` 并覆盖为最新，不读取事件载荷、不累积用量、不创建按会话/轮次 Map。
- 无事件或订阅失败时 `activeSessionId()` 返回 `undefined`；空/缺失/非字符串 id 忽略并保留上一次有效 id；原 `installUsageIndex`、`UsageIndexContext`、`snapshotEvents`、`liveSessions` 引用均已移除。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/install.spec.ts`（7 条）：订阅仅一次且仅 `session/event`、无事件 `undefined`、有效 id 更新为最新、非法 id 忽略并保留上次有效值、不触碰事件载荷与 `session` 其它字段、同步返回 disposer / Promise 均可、订阅抛错不抛给装配、接口类型契约。
- 未改 `tasks.md`、`host/index.ts`、`usage-index.ts`、旧 `usage.spec.ts` 或其它任务文件，未 git commit。
- CONCERNS：包级 typecheck 为既知中间态旧文件报错（`host/index.ts` 仍引用旧 `installUsageIndex`/`UsageHostContext`，由 4.4 接线；旧 `usage-index.ts`/旧测试由 5.2 等后续任务承接），本任务新模块与测试 0 类型错误。

## 证据明细
- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/install.spec.ts --maxWorkers=1` ｜ RC=1 ｜ 1 failed file，7 failed（7）；失败原因为旧 `install.ts` 未导出 `installActiveSessionTracker`（`TypeError: installActiveSessionTracker is not a function`）。
- GREEN：同一聚焦命令（实现后）｜ RC=0 ｜ 1 passed file，7 passed（7）。
- 包级 typecheck：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit` ｜ RC=2 ｜ 16 errors，全部位于未改的既知中间态旧文件：`src/host/behaviors/usage-index.ts` 8、`src/host/index.ts` 4、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2；`install.ts` 与 `install.spec.ts` 0 errors。
- 格式与 lint：`pnpm exec oxfmt --check`（修改的两文件）｜ RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（修改的两文件）｜ RC=0。
- 旧引用检查：`grep -n "snapshotEvents\|UsageIndexContext\|installUsageIndex\|liveSessions\|new Map" packages/dsh-cost-panel/src/host/behaviors/install.ts` ｜ 0 匹配（RC=1）。
- 原始输出日志：`task-back/impl-4.1.log`（相对 spec 目录；含 RED、GREEN、TYPECHECK、FORMAT/LINT）。
