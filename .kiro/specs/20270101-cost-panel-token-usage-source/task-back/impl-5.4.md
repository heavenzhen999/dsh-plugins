---
STATUS: READY_FOR_REVIEW
TASK: 5.4
RC: 0
EVIDENCE: task-back/impl-5.4.log
---

## 变更摘要
- 对 8 个本规格改动文件执行 oxfmt（仅格式，行为不变）：`event-source.ts` / `turn-usage.ts` / `usage-fold.ts` / `usage-projection.ts` 及对应 4 个 spec。
- `packages/dsh-git-worktree/src/host/behaviors/fork-inherit.ts:24`：已删除路径 `usage-index.ts` 的注释范式引用改为现存 `packages/dsh-cost-panel/src/host/behaviors/install.ts` 的 `ActiveSessionTrackerContext` 结构视图（仅注释）。
- `docs/standards/05-测试与能力降级.md` 降级登记表：`cost-panel-sessions` 的 spec 改为 `apply.spec.ts`（行号 354→363）；新增 `cost-panel-session-projections` 行（`src/host/index.ts:467`）。
- `apply.spec.ts` 新增 2 条纯替身降级用例：`// degrade: cost-panel-sessions`（sessions 缺失 → 不可读读数、不抛错）与 `// degrade: cost-panel-session-projections`（sessionProjections 缺失 → 回退事件折叠 `sources:['events']`、不抛错、不伪造）。
- 核对 README（中英）/ limits / 内部契约 §2.1 与实现一致，无需文档修正；未改 tasks.md、未改行为逻辑、未 commit。

## 证据明细
- 命令 RC（完整输出：`task-back/impl-5.4.log`）：
  - `pnpm -C packages/dsh-cost-panel typecheck` RC=0
  - `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` RC=0（94 files / 2332 tests passed）
  - `pnpm -C packages/dsh-cost-panel build` RC=0
  - `pnpm check:repo`（`node scripts/check-repo.mjs` 在本仓不存在，等价入口）RC=0（扫描 6 项）
  - `pnpm lint` RC=0；`pnpm fmt:check` RC=0（1120 files）；`pnpm check:test` RC=0（扫描 5 项）
  - `pnpm check:all` RC=0（15 项全 ok：lint/fmt/check:repo/pkg/code/docs/test/host/client/config/gov/rule-cases/typecheck/test/build）
- 残留扫描（明细已追加至 `impl-5.4.log` 的 `residual-scan` 节）：
  - `git grep -nE 'installUsageIndex|createUsageIndex|UsageIndexContext|snapshotEvents' -- packages/dsh-cost-panel`：0 命中（RC=1 为无匹配）。
  - `usage-index` 于 `packages/dsh-cost-panel`（除 CHANGELOG）：0 命中；全仓仅剩 4 处历史/规则负例文本引用（`docs/standards/05-测试与能力降级.md:42` 属条款正文，按边界不改；`docs/todo/` 3 处为历史调研笔记）。
  - `reasoningFromSeq`：仅出现在 README 中英 / limits / 内部契约的旧→新对照表，以及 `session-usage.spec.ts` 白名单负例断言（验证旧键被剥离），源码/测试无旧口径输出。
  - 旧 `routes{provider,model,reports,buckets}` 形状：源码/测试无 `reports`/`buckets` 路由桶残留；`routes` 仅 `{provider, model}`。
  - 旧不可读零值形状：`zeroReading` / `seqTo: 0` 在 src/tests 0 命中；不可读读数为 `seqFrom:0` / `seqTo:-1` / `sources:['none']` / `gaps:['unreadable-session']`。
- 文档一致性抽查：四桶键、`coverage` 七字段、来源枚举 4 项、缺口码 6 项、`reasoningTokens`/`routes` 全完整轮上报或归因才出现、`reasoningRatio` 条件、delta LRU 256 与省略规则、`session-with-subagents` 合并规则均与 `usage-reader.ts` / `turn-usage.ts` / `rollup.ts` / `session-usage.ts` schema 一致。
- 门禁修复清单：lint（fork-inherit 注释路径）、fmt:check（8 文件 oxfmt）、check:test（登记表 2 处 + 2 条降级用例）。
- 测试隔离：新增用例均用 `createCtx()` 纯替身 + 内存事件，无真实 `~/.dsh` 访问、无网络、无落盘。
- 日志：`task-back/impl-5.4.log`（含全部门禁、残留扫描原始输出）。
