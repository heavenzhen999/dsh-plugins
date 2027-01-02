---
STATUS: READY_FOR_REVIEW
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要
- 删除旧 `src/host/behaviors/usage-index.ts`、旧 `tests/host/behaviors/usage-index.spec.ts` 与 `tests/host/behaviors/usage.spec.ts`（新 `usage-reader.spec.ts`/`install.spec.ts` 已取代）。
- `rollup.spec.ts`：补 1 条「后代 reader 抛错按不可读后代处理」用例；其余第 5 项断言已存在于 4.2 测试，未重复。
- `apply.spec.ts`：移除旧索引负向正则断言与标题措辞，保留新接线（`createUsageReader`/`installActiveSessionTracker`/`sessionProjections`/`traceSession`）断言。
- `event-source.spec.ts`：测试标题去掉旧快照 API 字样，不改断言。
- 未改生产行为、未改 `tasks.md`、未改 5.1 测试、未改文档（5.3）、未 commit；`build` 产物 `lib/` 未被 git 跟踪。

## 证据明细

### 第 5 / 7 / 8 项覆盖矩阵
- 第 5 项 `tests/host/behaviors/rollup.spec.ts`：scope 直通与 delta 透传；可读后代并集（projection-cache/projection/events 混合来源、冷后代路径、桶/计数求和、sources 固定顺序去重）；不可读后代（`sources:['none']`、空 sources、reader 抛错）不计 count/桶/计数并加 `unreadable-descendant`、complete=false；reasoning 三态（none 不阻塞、unreported 阻塞、reported 求和/0/ratio 重算）；coverage 计数/sources/gaps/complete 合并；枚举 complete:false 与抛错/畸形 fail-open、`unresolvedParentId` 仅进 `subagents.coverage`；delta 只作用目标、后代读 `{delta:false}` 且不吃游标；顶层 seq/turns/steps/routes 仅来自目标；空后代 complete 判据。
- 第 7 项 `tests/host/tools/session-usage.spec.ts`：单工具注册、名/description 覆盖四桶/完整轮 reasoning/routes/coverage/seq/scope/mode/delta/只读/金额；参数仅 scope/mode 两可选枚举、缺省与只传其一落缺省、非法值 schema 拦截且不触达 read；输出 schema 全 object 节点 `additionalProperties:false`、必填/可选键与枚举；白名单投影（顶层/buckets/coverage/routes/subagents/非法 sources/hold gaps/多余键剥离）；条件省略（reasoning/routes/subagents/ratio/unresolvedParentId，显式 0 保留）；不可读形状不伪造 subagents；render 单行 JSON；schema/description/输出无 price/cost/amount。
- 第 8 项 `tests/host/behaviors/apply.spec.ts`：生产组合根源码断言 `createUsageReader`/`installActiveSessionTracker`/`sessionProjections`/`traceSession`/`registerTools(ctx)`；真实装配执行验证活跃会话优先、live 缺 header 走 `filterSessions`+缓存投影、`readSession` 事件流输出过 `validateJsonSchemaValue`、`traceSession` 抛错/畸形 fail-open、`unresolvedParentId` 透传；`M2` 经真实 `ToolRuntime.register` + `validateJsonSchemaValue` 校验 `session_usage` 输出；注册顺序 `['session_usage','cost_route_pick']`；DSH_HOME/AMR_HOME 指临时目录且零 fetch，不触真实 `~/.dsh`/网络。旧 `snapshotEvents` 引用已清零（由全包 grep 扫描证明）。

### 文件与扫描
- 删除：`packages/dsh-cost-panel/src/host/behaviors/usage-index.ts`、`packages/dsh-cost-panel/tests/host/behaviors/usage-index.spec.ts`、`packages/dsh-cost-panel/tests/host/behaviors/usage.spec.ts`（删除前已 `realpath` 确认在目标 worktree 内）。
- 修改：`packages/dsh-cost-panel/tests/host/behaviors/rollup.spec.ts`、`tests/host/behaviors/apply.spec.ts`、`tests/host/behaviors/event-source.spec.ts`。
- 旧引用扫描：`grep -rnE 'installUsageIndex|createUsageIndex|UsageIndexContext|snapshotEvents|usage-index' packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` → 0 命中（第 4 项指定 grep 无输出，grep RC=1 表示无匹配）。
- 包内无其它旧逐槽索引夹具/导入/注释残留；`SessionEventHandler`/`SessionEventLike`/`SessionLike` 仍在使用，保留。

### 验证命令
- `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1`：RC=0，94 文件 / 2330 用例全过，0 失败（全包）。
- `pnpm -C packages/dsh-cost-panel typecheck`：RC=0，0 失败。
- `pnpm -C packages/dsh-cost-panel build`：RC=0，0 失败。
- 旧引用扫描（第 4 项指定 grep）：0 命中。
- 原始输出落盘：`task-back/impl-5.2.log`。
