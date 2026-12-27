STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.md

## 变更摘要

- 改动 3 个既有回归测试文件的夹具 + 1 处过期注释（测试面；未改 `src/**`、未改客户端与协议形状断言、未删减既有断言、未建提交）。
  - `packages/dsh-cost-panel/tests/behaviors/instances-integration.spec.ts`：`boot()` 改 `async` + `await apply(...)`；注入 `storageDomain` 内存领域夹具（保留 `configEditor` 仅作「常规写不得调用」的计数桩）；`writes` 观察点改到领域持久化（每次成功写后取 `fixture.persisted('cost_panel').tables.state.current.configProviders`，首次装配的导入写以基线剔除）；`failNextWrite` 改 `fixture.failWrites(1)`；原 `entries`（loader 条目）断言改为 `edits.count === 0`；`dispose()` 异步等待 effect 卸载；删除重复的 `ConfigEditorLike` 类型。
  - `packages/dsh-cost-panel/tests/behaviors/channel-members-e2e.spec.ts`：异步装配 + 注入领域夹具，删除旧 `ConfigEditorLike` 写面桩（该文件无清键场景），`dispose()` 异步。
  - `packages/dsh-cost-panel/tests/behaviors/discovery-convergence.spec.ts`：异步装配 + 注入领域夹具，`dispose()` 异步。
  - `packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx`：就地改写一行过期注释（原文称宿主侧替身是 `configEditor.edit`，实际夹具早已注入领域写面），代码与断言零改动。
- `configEditor` 残留引用分类（`rg -n "configEditor" packages/dsh-cost-panel/tests`）：清键/迁移降级与「常规写不调用」观察桩可保留，无任何测试再以配置编辑驱动实例/路由常规写。
  - `tests/behaviors/storage-migration.spec.ts`：清键与降级单测本体 → 保留。
  - `tests/behaviors/apply.spec.ts`：清键计数与「常规写不调用」断言 → 保留。
  - `tests/behaviors/instances-integration.spec.ts`：`edits` 计数桩（只断言 0）→ 保留。
  - `tests/client/components/settings/add-instance-chain.spec.tsx`：仅注释，已改写为领域写面。
- 全量扫描结论：调用真实 `apply()` 的测试只有 4 个文件，均已异步化；`tests/routes/**`、`tests/behaviors/scheduler-*.spec.ts`、`tests/three-face-consistency.spec.tsx`、`tests/recovery-three-face.spec.tsx` 及 client 链路测试注入的是生产既有接缝（`getConfig` 投影 / `writeConfigProviders` 领域写面），不含旧 `configEditor` 写面，断言与绿状态不变，无需迁移。

## 证据明细

- 失败基线（迁移前，HEAD=134bbb95）：三文件 RC=1，`Test Files 3 failed (3)` / `Tests 15 failed (15)`；全部因旧同步 `apply()`（`route not registered`）与旧写入观察点。
- 定向（`pnpm -C packages/dsh-cost-panel exec vitest run <file> --maxWorkers=1`）：迁移后三文件各自 RC=0（10 / 3 / 2 例全通过）。
- 全包 `pnpm -C packages/dsh-cost-panel test`：RC=0，`Test Files 88 passed (88)` / `Tests 2004 passed (2004)`。
- `pnpm -C packages/dsh-cost-panel typecheck` RC=0；`build` RC=0；`pnpm fmt:check` RC=0（770 files）。
- `node scripts/check-repo.mjs` RC=1，唯一红点 `packages/dsh-cost-panel/src/index.ts:191 R-2-CM-DEGRADE-2`（`cost-panel-storage-domain` 未登记），6.1 承接（本任务按派发口径不改 docs/登记）。
- 各命令输出（≤40 行、带退出码）见 `task-back/impl-5.3.log`。

## CONCERNS（越界发现，未改动）

- `pnpm lint` RC=1，唯一报错 `packages/dsh-cost-panel/tests/behaviors/apply.spec.ts:1425:13 Unsafe usage of optional chaining`（`(persistOf(harness.fixture)?.route as RouteConfig)`）。该文件属 5.2 交付面（HEAD=134bbb95 引入，本任务零改动），修法为一行判空/非空断言。因超出 5.3 文件边界未改，建议 5.2 整改或 6.2 收口处理；不修则 `pnpm check:all` 会因此红。
