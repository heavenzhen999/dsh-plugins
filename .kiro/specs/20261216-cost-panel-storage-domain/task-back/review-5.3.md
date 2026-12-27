---
STATUS: APPROVED
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.md
---

## 变更摘要

1. 评审对象：HEAD=`134bbb95` 之上的工作区未提交改动，共 4 文件（3 个既有回归测试 + 1 处过期注释），`src/**` 与客户端源码零改动。
2. `instances-integration.spec.ts`：`boot()` 异步化 + `await apply()`，注入 `storageDomain` 内存夹具；写观察点由「配置编辑收到的载荷」改为「领域记录落盘值」（装配期导入写按基线剔除）；`failNextWrite` 改 `fixture.failWrites(1)`；`entries`（loader 条目）断言改写为 `edits.count === 0`；`dispose()` 改为等待 effect 卸载。
3. `channel-members-e2e.spec.ts`：删旧 `ConfigEditorLike` 写面桩、改注入领域夹具，异步装配与卸载；断言零改动。
4. `discovery-convergence.spec.ts`：注入领域夹具 + 异步装配/卸载，使既有发现回归走正常（领域就绪）路径，而非服务缺席回落。
5. `add-instance-chain.spec.tsx`：仅一行过期注释改写（原文以 `configEditor.edit` 描述宿主替身，实际夹具早已注入领域写面），代码与断言零改动。
6. 机械门：三定向 15 例 RC=0；全包 88 files / 2004 tests RC=0；typecheck、build、fmt:check RC=0。
7. 红点归属：`check-repo` RC=1 唯一红点 `src/index.ts:191` 降级登记（6.1 承接）；`lint` RC=1 唯一红点 `apply.spec.ts:1425`（HEAD=`134bbb95` 引入，本任务零改动）。
8. 断言未删减：三文件 `expect(` 82/42/9、`it(` 10/3/2，与 HEAD 逐项对齐；唯一改写是「常规写不得调用配置编辑」的重新落点（需求 1.3）。
9. 判别力实测：把领域写面改为不落盘 → `instances-integration` 6 failed / 4 passed；还原后 `git diff -- src` 为空。
10. 结论：任务列项与 `_Boundary: 既有面回归测试_` 均满足，无 5.3 范围内缺陷；两处红点均在 5.3 文件面之外。

## 证据明细

### 机械检查（本次独立实测，均落盘 `/tmp/r53-*.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 定向回归 | `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/{instances-integration,channel-members-e2e,discovery-convergence}.spec.ts` | RC=0，`3 passed (3)` / `Tests 15 passed (15)`（10/3/2） |
| 全包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0，`Test Files 88 passed (88)` / `Tests 2004 passed (2004)` |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 构建 | `pnpm -C packages/dsh-cost-panel build` | RC=0 |
| 格式 | `pnpm fmt:check` | RC=0（770 files） |
| 仓库门禁 | `node scripts/check-repo.mjs` | RC=1，唯一红点 `src/index.ts:191 R-2-CM-DEGRADE-2`（`cost-panel-storage-domain` 未登记）→ 6.1 承接 |
| lint | `pnpm lint` | RC=1，唯一红点 `apply.spec.ts:1425:13 no-unsafe-optional-chaining` → 5.2 文件（`git blame` = `134bbb95`，本任务对该文件零改动） |
| 占位标记 | `grep -cE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 四个改动文件 | 各 0 |
| 硬编码密钥 | `grep -cE 'sk-[A-Za-z0-9]{16,}'` 四个改动文件 | 各 0 |
| 边界 | `git status --porcelain` | 仅 4 个测试文件 `M` + `task-back/impl-5.3.md` 未跟踪；`src/**`、客户端源码无改动 |
| RED 证据 | `impl-5.3.md` 记载迁移前三文件 `15 failed (15)`，与 `review-5.2.md` 记录的「全包 15 failed / 1989 passed，失败文件恰为这三件」互为印证 | VERIFIED |

### 逐项核对（`tasks.md` 5.3 三条列项 + `_Boundary_`）

| 列项 | 核对方式 | 结论 |
| --- | --- | --- |
| 把仍以配置编辑桩/旧写面夹具驱动实例·路由写入的既有测试迁到领域夹具 | `grep -rn configEditor packages/dsh-cost-panel/tests` 仅命中 3 文件：`apply.spec.ts`（清键计数 + 「常规写不调用」断言，5.2 交付面）、`storage-migration.spec.ts`（清键/降级单测本体）、`instances-integration.spec.ts`（只断言 0 的计数桩）；无任何测试再以配置编辑驱动常规写 | 满足 |
| 把仅以旧配置投影注入读取的既有测试迁到领域投影 | 三个调用真实 `apply()` 的测试已注入领域夹具；`tests/routes/**`（`getConfig` + `writeConfigProviders` 生产接缝）、`three-face-consistency` / `recovery-three-face`（`createConfigProvidersWriter` + 本地 store 替身）、`scheduler-*.spec.ts`（`getConfig` 替身）均不含 `configEditor`/旧写面桩、不调用 `apply`，无旧投影可迁 | 满足（不需改） |
| 覆盖既有实例端点、路由归一与悬空剔除、状态投影与候选/损坏、调度器读取、三面一致与恢复面 | 全包 88 files 全绿，上述文件全部在跑：`tests/routes/*`、`state-provider-candidates`、`state-instance-broken`、`route-entry-validation`、`route-integration`、`scheduler-{instances,recovery}`、`three-face-consistency`、`recovery-three-face` | 满足 |
| 不修改客户端与协议形状断言 | 客户端文件仅 1 行注释改写，`expect(` 计数 29 不变，断言正文零改动；三回归文件 REST/候选/损坏/三面断言逐项未变 | 满足 |
| `_Boundary_: 既有面回归测试` | 改动集合 = 4 个测试文件 + 任务回执文档 | WITHIN |

### 断言与判别力

- 断言无删减：三文件 `expect(` 82/42/9、`it(` 10/3/2 与 `git show HEAD:` 版本逐项相等；唯一替换是 `expect(entries).toEqual(['TEST_LOADER_ENTRY'])` → `expect(edits.count).toBe(0)`，它把「写经配置编辑」的旧事实改钉为「常规写不调用配置编辑」（需求 1.3 / design 641），不是放宽。
- 夹具真实性：`edits` 计数桩挂在 `ctx.get('configEditor')` 上，是会被调用的真实接缝；`scheduleCleanup` 在无原始 entry 配置时直接返回（`storage-migration.ts:165-166`），故 `edits.count === 0` 不依赖时序、无 flaky 窗口。
- 判别力突变：把 `src/behaviors/config-write.ts:57` 的 `writeConfigProviders` 改为不落盘 → 定向 `6 failed | 4 passed`；随即还原，`git diff -- src` 为空。说明迁移后的观察点确实落在领域持久化上，而非自我指涉。
- 空数组语义：删空用例仍断言 `writes[0]` 为 `[]`（领域记录 `configProviders: []`），需求 2.4 的空数组不可复活口径在写侧未被夹具弱化。

### 发现（按严重级别）

1. `FYI`：`pnpm lint` RC=1 的唯一红点在 `packages/dsh-cost-panel/tests/behaviors/apply.spec.ts:1425`（`(persistOf(harness.fixture)?.route as RouteConfig)` 不安全可选链）。归属 5.2 交付面（`git blame` = `134bbb95`，本任务对该文件 `git diff` 为空）。5.3 若修则越界，故按派发口径不改；但它是 `pnpm check:all` 变红的直接原因，须在 5.2 补修或 6.2 收口前清掉。
2. `FYI`：`node scripts/check-repo.mjs` RC=1 唯一红点 `src/index.ts:191` 的 `cost-panel-storage-domain` 降级登记缺失，任务 6.1 已明文承接（含登记行与覆盖用例文件），与 5.3 无关。
3. `FYI`：design `## Testing Strategy` 集成测试第 647 行把 `tests/routes/**`、`three-face-consistency.spec.tsx`、`recovery-three-face.spec.tsx`、`scheduler-*.spec.ts` 列为 5.3 的「测试文件面」，实际核查这些文件注入的是迁移后仍在用的生产接缝（`getConfig` 投影、`writeConfigProviders` 写面），不含配置编辑桩、不调用 `apply`，无可迁移项；实现者按「条件不成立即不改」处理是正确的，未删减任何断言。
4. `FYI`：5.3 改动仍在工作区未提交（`git status` 显示 4 个 `M`）。提交动作由控制器收口，不属评审缺陷；提交时需连同 `task-back/impl-5.3.md`、`task-back/review-5.3.md` 一并暂存。
5. `Suggestion`：`add-instance-chain.spec.tsx` 的注释改写属测试面文案，与 `tasks.md` 6.2「清理过期注释」有轻微重叠；文案本身与夹具事实一致（`writeStore` + node:http 形状两处替身），保留即可。
