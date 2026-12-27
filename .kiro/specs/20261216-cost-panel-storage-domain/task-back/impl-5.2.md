STATUS: DONE
TASK: 5.2
RC: 0 (定向 apply.spec.ts) / 1 (全包：仅 5.3 承接的 3 个文件)
EVIDENCE: task-back/impl-5.2.md

## 变更摘要

- 改动两个测试文件（测试面；未改 `src/**`，未动 `instances-integration` / `channel-members-e2e` / `discovery-convergence` 及其它既有测试文件，未建提交）。
  - `packages/dsh-cost-panel/tests/behaviors/apply.spec.ts`：异步装配迁移（19 处 `await apply(...)`、`disposeAll()` 逐个 `await` effect disposer）；ctx stub 扩容（`domain/changed` 订阅 + `fireDomainChange`、`ctx.logger.warn` 收集、可选 loader 原始配置条目、请求体支持、`fiber.assertActive()` 失活替身）；领域夹具集成用例（服务可用 / 升级与重启 / 失败与重试 / 空态三态 / 缺席与延迟 / 事件 / 生命周期 / 装配等待期卸载）。
  - `packages/dsh-cost-panel/tests/stubs/storage-domain.ts`（测试设施，授权面）：新增 `externalPut(domain, table, key, value)`——以「域的其他持有者」身份改写已打开域的记录、落介质并投递 `domain/changed`，不经本包 store、不记操作历史，用于区分「结论是否真的按领域重算」。
- 第 2 轮评审整改：
  1. 事件用例改为区分性覆盖：先用旧配置 `e1` 装配并断言 `/route` 的 `verdict.entriesEmpty === false`、`skipped = [e1]`；经 `externalPut` 把记录改成 `{ configProviders: [makeInstance()] }`（同时投一条异域事件）后断言 `entriesEmpty === true`、`recommended` 为 `undefined`、`skipped === []`，且 `appliedWrites` 不变。突变验证：删掉 `src/index.ts` 领域事件处理器里的 `routeStore.recompute()` → 该用例红（`expected false to be true`）；恢复后绿。
  2. 清理失败用例改为可判定：域内预置 `inst-domain`（与旧配置的 `inst-a` 不同值），清理失败且旧键仍在时读面返回领域实例 `['inst-domain']`；保留「成功写后 `edits` 由 1 增到 2 且两个旧键被删」。
  3. 新增装配等待期卸载回归用例（对照 5.1 修复 `f619f949`）：`holdWrites()` 挂住导入写 → 推进微任务使 `apply` 停在 `await store.ensureReady()` → `disposeAll()`（stub 的 `fiber.assertActive()` / `effect()` 按 cordis 口径抛 `INACTIVE_EFFECT`）→ 释放写；断言 `apply` 正常返回（不上抛）、0 条路由、`openedNames()` 为空；同一介质重新装配得到 7 条路由、`POST /instances` 200、卸载后句柄再次为 0。突变验证：把 `src/index.ts` 换回 `79e990b9`（修复前）→ 该用例红（`Error: INACTIVE_EFFECT`）；恢复 `f619f949` 后绿。
- 既有 21 个用例与全部断言零删减（输出形状、候选/损坏、路由归一、凭据投影、脱敏、事件合并、dispose 解绑）。

## 证据明细

- 定向 `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/apply.spec.ts`：RC=0，`Tests 34 passed (34)`（迁移前基线 14 failed / 7 passed）。
- 全包 `pnpm -C packages/dsh-cost-panel test`：RC=1，`Test Files 3 failed | 85 passed (88)`、`Tests 15 failed | 1989 passed (2004)`；失败仅 `instances-integration.spec.ts`(10) / `channel-members-e2e.spec.ts`(3) / `discovery-convergence.spec.ts`(2)，均 5.3 承接；`apply.spec.ts` 0 失败。
- `pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm -C packages/dsh-cost-panel build` RC=0；`pnpm fmt:check` RC=0（770 files）。
- `node scripts/check-repo.mjs` RC=1，唯一红点 `packages/dsh-cost-panel/src/index.ts:191 R-2-CM-DEGRADE-2`（`cost-panel-storage-domain` 未登记），6.1 承接。
- 两处突变对照（事件重算、修复前生命周期）与各命令输出（≤40 行、带退出码）见 `task-back/impl-5.2.log`。

## 备注：第 1 轮上报的 5.1 缺口已闭环

- 装配等待期卸载导致的域句柄残留已由 5.1 修复（`f619f949`：`ensureReady` 后 `fiberActive()` 检查 + 装配段 `try/catch` 先 `await store.close()`），本任务已补回归用例固化该行为；无新增 CONCERNS。

## 修复记录（5.3 转交 lint）

- 红点：`pnpm lint` RC=1，唯一告警 `tests/behaviors/apply.spec.ts:1425` `no-unsafe-optional-chaining`（`(persistOf(harness.fixture)?.route as RouteConfig).limitModeByInstance[...]` 在可选链结果上继续解引用）。
- 修法（只改该处，断言语义不变）：先取 `const persistedRoute = persistOf(harness.fixture)?.route as RouteConfig | undefined`，再断言 `persistedRoute?.limitModeByInstance['inst-a'] === 'unavailable'`。
- 复验：`pnpm lint` RC=0；定向 `apply.spec.ts` RC=0（34 passed）；`typecheck` RC=0；`node scripts/check-repo.mjs` RC=1 仍仅 `cost-panel-storage-domain` 未登记（6.1）；改动文件 `oxfmt --check` RC=0。
