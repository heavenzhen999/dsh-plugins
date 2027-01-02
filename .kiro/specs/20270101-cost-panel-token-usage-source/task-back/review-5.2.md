## Review Verdict
- VERDICT: APPROVED
- TASK: 5.2
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，94 files / 2330 tests；`typecheck` RC=0；`build` RC=0）
  - TBD/TODO grep: CLEAN（改动文件与包内 src/tests 均无命中）
  - Secrets grep: CLEAN（改动仅删除旧索引/旧测试与新增一条 rollup 用例）
  - Static checks: PASS（包级 `tsc --noEmit` RC=0；旧引用扫描无悬空导入）
  - Boundary: WITHIN（仅删除 `src/host/behaviors/usage-index.ts`、`tests/host/behaviors/usage-index.spec.ts`、`tests/host/behaviors/usage.spec.ts`；修改 `rollup.spec.ts`、`apply.spec.ts`、`event-source.spec.ts`；未改 tasks.md/文档/提交；`lib/` 被 `.gitignore` 忽略且无跟踪变动）
  - Boundary audit: CLEAN（无生产行为改动，生产侧仅按设计删除被取代旧模块；无新增跨边界依赖；测试均为纯替身，apply 测试将 DSH_HOME/AMR_HOME 指向临时目录且零网络）
  - RED phase: N/A（测试面任务，无生产行为新增；新增 rollup 抛错用例对应的 fail-open 行为已在 4.2 实现）
- FINDINGS:
  1. FYI：旧引用扫描 `installUsageIndex|createUsageIndex|UsageIndexContext|snapshotEvents|usage-index` 在 `packages/dsh-cost-panel/src` 与 `tests` 均为 0 命中（`usage\.spec\.ts` 仅误匹配到 `session-usage.spec.ts` 文件名注释），无悬空引用/导入/注释/夹具；`lib/` 未被跟踪。
  2. FYI：`rollup.spec.ts` 对 Testing Strategy 第 5 项具备真实判别力：可读后代混合来源求和、不可读后代（`sources:['none']` 与 reader 抛错）不计入数值并加 `unreadable-descendant`/`complete:false`、reasoning 三态（none 不阻塞/reported 求和与 0/unreported 阻塞）、coverage 合并、枚举 fail-open 与 `unresolvedParentId` 仅进 `subagents.coverage`、delta 只作用目标。新增的 reader 抛错用例独立覆盖了异常后代路径。
  3. FYI：`tests/host/tools/session-usage.spec.ts` 虽未在本次 diff 中改动，但内容已完整覆盖第 7 项（参数两可选枚举与非法拦截、输出 schema 全对象 `additionalProperties:false`、白名单投影、reasoning/routes/subagents/ratio/unresolvedParentId 条件省略、显式 0 保留、不可读形状、render 单行 JSON、无金额字段），且每个用例经 `validateJsonSchemaValue` 校验；新输出 schema 在 4.3 已落地，本次无需重复改写。
  4. FYI：`apply.spec.ts` 同时具备真实装配与真实 `ToolRuntime.register` 链：`M2` 用真实 `ToolRuntime.register` + `validateJsonSchemaValue` 校验 `session_usage` 注册定义与执行输出（并自证 render 非函数会被真实 register 拒绝），`T7` 断言注册顺序 `['session_usage','cost_route_pick']` 不变；`T06` 覆盖组合根 `createUsageReader`/`installActiveSessionTracker`/`sessionProjections`/`traceSession`/`filterSessions`/`readSession` 接线、活跃会话优先、缓存投影与事件流兜底、traceSession fail-open/`unresolvedParentId` 透传、不可读降级；事件流输出直接过真实 schema 校验。移除旧负向正则断言后，旧引用清零由包内扫描独立证明，不构成覆盖缺口。
  5. FYI：验证证据 `task-back/impl-5.2.log` 生成于最后改动之后（mtime 00:46:25 > 改动文件 00:45:40），独立复跑结果与其一致（RC=0，94/2330）。
- REMEDIATION: 无
- SUMMARY: 旧逐槽索引及两个旧测试文件已删除且包内无悬空引用，归集/工具/装配测试对第 5、7、8 项均有真实判别力断言并全部通过，边界合规，批准。
