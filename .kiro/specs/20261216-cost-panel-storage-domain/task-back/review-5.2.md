---
STATUS: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md
---

## 变更摘要

1. 复评对象：`tests/behaviors/apply.spec.ts`、`tests/stubs/storage-domain.ts`（相对 `f619f949` 的工作区改动）；5.1 生命周期修复已在本分支提交 `f619f949`。
2. 上一轮驳回点 F1（事件重算不可失败）已修：新增夹具 `externalPut`，用例断言 `/route` 的 `verdict.entriesEmpty` false→true、`recommended` 消失、`skipped=[]`、`appliedWrites` 不变；**突变验证**（删掉 `src/index.ts` 事件 handler 的 `routeStore.recompute()`）该用例转红，恢复后绿。
3. 上一轮驳回点 F2（清理失败「领域为准」不可判定）已修：域内预置 `inst-domain`（≠旧配置 `inst-a`），`failNextEdit` 后读面断言 `['inst-domain']`，成功写后 `edits` 1→2 且两旧键删除。
4. 上一轮非阻塞项 F3 已闭环：`src/index.ts` 装配等待期卸载先 `await store.close()` 再返回，装配段 try/catch 兜底；新增生命周期回归用例（`holdWrites` 卡 `ensureReady` → 窗口内卸载 → 0 路由 + 句柄释放 + 同介质重装 7 路由、写入 200）。
5. 机械门：定向 apply.spec 34 passed RC=0；typecheck RC=0；fmt RC=0；全包 RC=1 仅 5.3 承接 3 文件 15 例；check-repo RC=1 仅 `cost-panel-storage-domain` 未登记（6.1 承接）。
6. 边界：两文件均测试面；`src/**` 工作区无改动；占位标记 0、硬编码密钥 0；无真实 `~/.dsh`、无网络、无真实密钥。

## 证据明细

### 机械检查（本次独立实测）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 定向测试 | `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/apply.spec.ts --maxWorkers=1` | RC=0，`Tests 34 passed (34)`（既有 21 + 领域矩阵 13） |
| 全包测试 | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | RC=1，`Test Files 3 failed / 85 passed (88)`、`Tests 15 failed / 1989 passed (2004)`；失败文件仅 `tests/behaviors/{instances-integration,channel-members-e2e,discovery-convergence}.spec.ts`（5.3 承接），`apply.spec.ts` 0 失败 |
| 突变（F1） | 删除 `src/index.ts` 事件 handler 内 `routeStore.recompute()` 后单跑事件用例 | RC=1，该用例转红；备份还原后 `git diff -- src/index.ts` 为空 |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 格式 | `pnpm fmt:check` | RC=0（770 files） |
| 仓库门禁 | `node scripts/check-repo.mjs` | RC=1，唯一红点 `R-2-CM-DEGRADE-2`（`cost-panel-storage-domain` 未登记，6.1 承接） |
| 占位标记 | `grep -cE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 改动两文件 | 0 / 0 |
| 硬编码密钥 | `grep -cE 'sk-[A-Za-z0-9]{16,}'` | 0 |
| 边界 | `git status --porcelain` | 仅 `M tests/behaviors/apply.spec.ts`、`M tests/stubs/storage-domain.ts`（另两项未跟踪的 task-back 文档）；`src/**` 无工作区改动 |
| RED 证据 | `task-back/impl-5.2.log`（迁移前 14 failed / 7 passed）+ 本次突变 | VERIFIED |

### 验收项覆盖矩阵（含上一轮两处补强）

| 任务 5.2 列项 | 用例 | 结论 |
| --- | --- | --- |
| 服务可用：状态/写端点读写领域、写成功立即可见、常规写不调 `configEditor`、形状与 `write-failed` 不变 | 1389 / 1434 | 覆盖 |
| 升级：首次导入一次 + 清旧键一次；卸载重装读回且不再导入/清理 | 1455 | 覆盖 |
| 导入持久化失败：旧键保留、读回落、写失败、修复后重装成功 | 1487 | 覆盖 |
| 清理失败：领域为准 + 成功写后重试清理 | 1516 | 覆盖（`inst-domain` vs 旧 `inst-a` 可判定；`edits` 1→2 且两旧键删除） |
| 领域已有数据时旧键只清理不覆盖 | 1544 | 覆盖 |
| 空态：旧实例键缺失仍迁移旧行；已持久化 `[]` 不复活 | 1567 / 1587 | 覆盖 |
| 服务缺席：`/state` 200、写 `write-failed`、不覆盖、不调 `configEditor`；延迟提供后恢复 | 1599 | 覆盖 |
| 打开冲突可观测 | 1629 | 覆盖 |
| 域变更事件触发结论纯重算且无额外领域写 | 1661 | 覆盖（经 `externalPut` 的域外写入 + 本域事件驱动缓存的 verdict 由 `entriesEmpty=false` 变 `true`；突变反证有效） |
| 卸载等关闭后重装不报打开冲突 | 1688 | 覆盖 |
| （5.1 转交项）装配等待期卸载不残留域句柄 | 1709 | 覆盖（窗口内 `disposeAll()`，`apply` 正常收尾、0 路由、`openedNames()` 空；同介质重装 7 路由、写入 200） |

题面外核查：既有 21 例断言零删减（diff 删除行仅为 `await apply(...)`、`disposeAll` 异步签名、import 展开与 `createCtx` 签名，无断言行）；新增 `ctx` 桩的 `inactive` 语义与 cordis 一致（`fiber.assertActive()` 与 `effect()` 均在被销毁后抛 `INACTIVE_EFFECT`，`lib/types/fiber.d.ts:88`）；`beforeEach` 仍把 `DSH_HOME`/`AMR_HOME` 指向 `mkdtemp`。

### 边界与越界核查

- `tests/behaviors/apply.spec.ts`：`_Boundary: CompositionRoot 集成测试` 内。
- `tests/stubs/storage-domain.ts`：测试夹具的**增量**扩展（`externalPut` + 内部 `mediumPut`），为覆盖 requirement 3.5 的「域外变更」所必需，按上一轮 REMEDIATION 指定；不占本包写链、不记操作历史，不影响 5.3 既有使用面。
- 未改 `src/**`、未动 5.3 承接的其它测试文件；无跨边界隐藏依赖。

### 残留观察（非阻塞）

- S1（Suggestion）`apply.spec.ts:1714` 用固定 12 次微任务让 `apply` 停在 `ensureReady` 窗口；若装配链变长会提前越过窗口（那时 `effect()` 抛错使用例转红，属可自检但会以「与本次改动无关」的方式失败）。可改为轮询 `fixture` 的 put 在途状态后再 dispose。
- S2（FYI）`src/index.ts` 装配段 catch 只 `close()` 领域，不回收已注册的 effect（当前装配只注册一个 `ctx.effect`，风险很低）。
