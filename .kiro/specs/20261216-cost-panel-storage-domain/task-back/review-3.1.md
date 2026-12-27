---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 唯一源码改动是新增 `packages/dsh-cost-panel/src/behaviors/storage-migration.ts`（189 行），`git status` 无任何 tracked 文件被改，落在 design `## File Structure Plan` 第 124 行指定的新增点上，无越界。
- 导入规划与 design 358–399 逐条对齐：领域任一场非 `undefined` → `undefined`（不导入不清领域）；空领域按「原始键存在性 × 有效值」构造，实例走 `readConfigValues` 既有投影（白名单/通道别名归一不另写一份），路由取解析配置（schema 默认形状），两者皆无 → `undefined`。
- 旧键存在性只信 loader 原始配置；原始配置不可得时回落解析配置的键存在性且不发起清键（`scheduleCleanup` 直接返回、`retryCleanup` 返回 `false` 不调编辑）。
- 清理链：仅在原始旧键存在时经可注入 `defer`（默认 `setTimeout(…,0)` + 取消函数）推到激活后；change 回调只删 `configProviders`/`route` 并保留其它键、键已不存在返回原对象；缺 editor / 缺 entry / 编辑失败均 `warn` 且不置完成标记；并发重试合并为同一在途 Promise；`dispose` 取消未触发定时器。告警文案不含任何配置值。
- 独立复核：五项验证命令全 `RC=0`；把被删的 19 例临时用例复制回 `tests/behaviors/` 独立复跑 19/19 通过后删除。
- 无 Critical / Important 发现。3 条非阻塞项（见证据明细 F1–F3）：`ConfigEditorLike` 与本包 `config-write.ts` 形状重复（4.1 收口）、就绪门槛由组合根（5.1）保证、正式断言归 3.2。

## 证据明细

### 1. 机械检查（本评审独立执行，非采信实现者报告）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无输出即通过（`/tmp/r31-tc.log`） |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 87 文件 / 1948 例全过（`/tmp/r31-test.log`） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 通过（`/tmp/r31-build.log`） |
| `node scripts/check-repo.mjs` | 0 | 扫描 25 段 / 9 包（`/tmp/r31-repo.log`） |
| `pnpm fmt:check` | 0 | 769 文件格式正确（`/tmp/r31-fmt.log`） |

- 占位标记（`TBD|TODO|FIXME|HACK|XXX`）：0 处。
- 硬编码密钥（`sk-…|apiKey=|Bearer |password|token=`）：0 处。
- 边界：`git status --porcelain` 只有 `?? storage-migration.ts` 与两个 `task-back/*` 未跟踪文件；`config-write.ts`、`index.ts`、`shared/config.ts`、`storage-domain.ts`、`tests/**` 零改动，`tasks.md` 未动。
- 运行时敏感模式抽查：`ConfigEditorLike` 在本文件重复声明，与 `config-write.ts:10-16` 逐字同形，`index.ts:32/172` 仍导入 `config-write.ts` 那份，`typecheck`/`build` 无冲突（两处结构等价、无同名导入竞争）——见 F1。

### 2. RED 证据

`task-back/impl-3.1.log` 第 4–10 行：实现前 `vitest run tests/behaviors/storage-migration.tmp.spec.ts` → `RC=1`，`Tests 19 failed (19)`，失败原因统一为 `Error: not implemented`（骨架只给类型与签名），非笔误/解析错误；GREEN 段 `19 passed (19)` `RC=0`；重构后复绿 `RC=0`。RED/GREEN 与任务验收标准相关（同一份用例矩阵）。

### 3. 独立行为探针（复核被删用例确实绑定当前实现）

被删用例副本 `task-back/impl-3.1-temp-spec.txt` 的导入路径为 `../../src/behaviors/storage-migration.ts`，可原位复跑：

```
cp …/task-back/impl-3.1-temp-spec.txt packages/dsh-cost-panel/tests/behaviors/review-tmp-3-1.spec.ts
pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/review-tmp-3-1.spec.ts --maxWorkers=1
→ PROBE RC=0；Test Files 1 passed；Tests 19 passed (19)
rm …/review-tmp-3-1.spec.ts  → 工作树已复原（git status 与探针前一致）
```

用例覆盖核对（逐条对上 tasks.md 3.1「可观察完成」）：规划矩阵——领域已有实例字段 / 已有路由字段各返回 `undefined`；原始实例键非空数组（白名单投影 `deepseek → deepseek-official`、旧凭据键 `apiKey` 被剥离）；原始实例键空数组 → `{ configProviders: [] }`；原始配置无旧键 → `undefined`；仅路由键 → 只导入路由且套 `window: 'both'` 默认；原始配置不可得 → 按解析配置规划且 `scheduleCleanup` 不排任务、`retryCleanup()==false` 且零次编辑；领域记录 `{}` 按空领域处理。清理——无旧键既不调度也不编辑；两次 `scheduleCleanup` 只排一个任务且只在 `defer` 任务执行后编辑、结果只剩 `refreshMs`/`providers`（两旧键删除、其它键保留）；成功后重试不再写（`edits` 长度 1）；编辑失败 `warn` 后重试成功；缺 editor / 缺 entry `warn` 后补上即成功；并发两调用 `toBe` 同一 Promise 且只编辑一次；默认 `setTimeout` 到点才清理；`dispose` 后假定时器推进零编辑；change 回调收到无旧键的 `current` 时 `toBe` 原对象。

### 4. requirements / design / boundary 逐条核对

- requirements 2.1：空领域 + 旧值 → 规范化为领域记录（投影/归一后交给 store 的 `put`，等待持久化由 store 负责）。`migrateLegacyProviders` 在 `configProviders !== undefined` 时 `map(projectInstance)`，空数组原样返回，旧行迁移仅在字段缺失时生效（requirements 4.4 的反面同样成立）。
- requirements 2.2 / 3.3：清理只在 `rawEntryConfig()` 仍有旧键时发起，`edit` 抛错只 `warn` 不置完成，`retryCleanup` 可再次触发；导入失败路径本层不写任何键（`planImport` 无写操作）。
- requirements 2.3：删除的是原始 `configProviders` 与 `route` 两键，其它键原样保留（探针断言 `toEqual({ refreshMs, providers })`）；领域已有数据时 `planImport` 返回 `undefined`，绝不用旧值覆盖领域。
- requirements 2.4 / 2.5：`[]` 与「键缺失」严格区分（`presence` 用 `in`，值用 `!== undefined`）；非法形状不在迁移层吞掉也不补齐，留给 store 的 `stateSchema.parse`（design 第 370 行）。
- design 366：旧键存在性判据、原始配置不可得时的回落与「不发起清键」逐字实现（`legacyKeyPresence` + `runCleanup` 的 `raw === undefined` 早退）。
- design 367–370：`planImport` 纯只读、无持久化副作用、不写领域记录；`readConfigValues` 仅在 `if` 内当次调用（`R-1-HS-CFG-3` 口径：局部名 + 同函数体当次取字段，不留整份快照绑定）。
- design 371–372：`scheduleCleanup` 的「原始旧键存在 + 未完成 + 未在途调度」三重门、`defer` 注入点、`edit(entry, change)` 形态、空写规避、改告警不置完成、`dispose` 取消定时器，全部落实。
- design 381–399 Service Interface：`RawEntryConfig` 为 `Record<string, unknown>` 的别名（结构等价，design 签名里的匿名对象类型落成具名别名）、`LegacyStorageMigrationDeps` 六个成员、`LegacyStorageMigration` 四方法、`createLegacyStorageMigration(deps)` 与设计块逐项一致。
- 边界审计：文件只导入 `shared/config.ts`（`readConfigValues`、`Config` 类型）与 `storage-domain.ts` 的类型 `CostPanelDomainState`，未反向依赖 store 实例、未导入 `index.ts`/`config-write.ts`/`routes/**`，未注册 `ctx.on`、未读 Cordis Config 对象、未写领域记录——与 design 375–377 的入向/出向声明一致，无新增隐藏耦合。
- 无「顺便把下游行为推进上游」的迹象：清键的就绪前置、写后重试挂钩全部留给 5.1 组合根与 4.1 写面，本任务没有替它们做决定。

### 5. 非阻塞项

- **F1（Suggestion）** `ConfigEditorLike` 在 `storage-migration.ts:17-22` 与 `config-write.ts:10-16` 重复声明，形状相同但已是两份事实源，后续任一改动会漂移。实现者已在 CONCERNS 登记，由 4.1「移除两写面的 `configEditor` 依赖」时删掉 `config-write.ts` 那一份、把 `index.ts:32/172` 的导入改指本文件。本任务不越界改 4.1 的文件，故不阻断；请 4.1 的实现者把该条写入其验收。
- **F2（FYI）** 「清键只在领域已 `ready` 且导入成功后发起」这一不变量本层不自查，由组合根按 design 第 377 行（出向不直接依赖 store）在 `apply` 内保证。3.1 的接口没有就绪入参，与 design 签名一致；风险在于 5.1 若提前调用 `scheduleCleanup()`，清理会早于导入落定——建议 5.1 的用例把「导入失败时不发起清理」写成断言（tasks.md 3.2 已含「导入成功/就绪后才发起」）。
- **F3（FYI）** 临时自验用例已删除，`pnpm test` 的 1948 例不含本任务行为断言，正式覆盖归 tasks.md 3.2（`_Depends: 1.3, 3.1`）。这与 2.2/2.3 评审时的先例一致（正式断言归 2.4）；在此之前「3.1 已验收」不等于「该行为已有回归护栏」。另 `task-back/impl-3.1-temp-spec.txt` 是未跟踪副本，按 kiro-heaven-custom「只提交 `.md`、不提交 `.log`」的约定不要纳入提交。
