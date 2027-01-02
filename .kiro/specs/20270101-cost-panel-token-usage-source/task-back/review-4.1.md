## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS: Tests PASS（独立实测 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/install.spec.ts --maxWorkers=1` RC=0，7/7；包级 tsc RC=2 的 16 errors 全在既知中间态旧文件 `index.ts`/`usage-index.ts`/旧 spec，两改动文件 0 errors；oxlint --deny-warnings RC=0、oxfmt --check RC=0）｜TBD/TODO grep CLEAN｜Secrets grep CLEAN｜Boundary WITHIN（仅 install.ts、install.spec.ts、impl-4.1.md，加本评审文件；tasks.md 未改）｜Boundary audit CLEAN｜RED VERIFIED（impl-4.1.log：缺导出致 7 failed RC=1，GREEN 7 passed RC=0）
- FINDINGS:
  1. [FYI] `install.ts` 导出签名与 design.md:533–541 逐字一致（`ActiveSessionTrackerContext` / `ActiveSessionTracker` / `installActiveSessionTracker`）；只调用一次 `ctx.on('session/event', handle)`，不套 `ctx.effect`、不返回/调用 disposer，卸载交由 cordis fiber；`handle` 只读 `session?.id`，仅 `typeof id === 'string' && id.length > 0` 时覆盖，空串/缺失/null/非字符串均忽略并保留上一有效值；无事件或订阅抛错时返回 `undefined`；无 payload 读取、无 Map/累积、无 `snapshotEvents`/`UsageIndexContext`/`installUsageIndex`/`liveSessions` 引用。订阅抛错静默吞掉符合 design.md:522「记一次 warn 或静默」。
  2. [FYI] `install.spec.ts` 7 条均用纯内存替身、不 import 真实宿主/cordis：覆盖订阅恰好一次且仅 `session/event`、无事件 `undefined`、有效 id 以最新覆盖、8 类非法 id 忽略且保留上次有效值、Proxy 证明只读 `session.id` 且不触碰 event/其它字段、同步 disposer 与 Promise 返回宿主均可装配、订阅抛错不抛给装配、接口类型契约；移除或破坏实现即失败，RED 证据（7 failed）亦独立复核通过。类型契约与边界审计未发现隐藏依赖或越界实现。
- REMEDIATION: 无
- SUMMARY: 活跃会话追踪器只订阅一次 `session/event` 并按非空字符串 id 更新最近活跃会话，无事件返回 `undefined`、旧装配引用清除、接口与边界完全符合 design 与任务 4.1，7 条单测独立复跑通过，批准。
