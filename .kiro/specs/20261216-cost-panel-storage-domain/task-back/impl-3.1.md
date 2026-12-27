STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md

## 变更摘要

- 新增唯一源码文件 `packages/dsh-cost-panel/src/behaviors/storage-migration.ts`（189 行，新建）；其余源码零改动——`storage-domain.ts` 的 2.x 契约无需衔接修正，`index.ts`（5.1）、`config-write.ts`（4.1）、`shared/config.ts`（4.2）、`tests/**`（3.2）全部未动。
- 导出面与 design `#### LegacyStorageMigration` 的 Service Interface 逐项一致：`RawEntryConfig`（= `Record<string, unknown>`，仓内无同名真类型，按 design 的 `rawEntryConfig(): Record<string, unknown> | undefined` 落为别名）、`ConfigEditorLike`（形状与仓内既有同名接口逐字相同）、`LegacyStorageMigrationDeps`、`LegacyStorageMigration`、`createLegacyStorageMigration`。
- `planImport(existing)`：纯规划。领域已有任一字段（含 `[]` / 已存路由）→ `undefined`；领域为空（记录缺失或 `{}`）时按「旧键存在性 × 有效值」构造：`configProviders` 键存在且解析配置值非 `undefined` → `readConfigValues(cfg).configProviders`（即 `migrateLegacyProviders` 的白名单投影 + 通道别名归一，未另写字段白名单）；`route` 键存在且解析配置值非 `undefined` → 原样取解析配置（已是 schema 默认形状）；两者皆无 → `undefined`。旧值形状非法不在本层吞掉，留给 store 的 zod `parse`（2.5）。
- 旧键存在性：原始配置可得时**只信原始配置**的键（`'configProviders' in raw` / `'route' in raw`）；原始配置不可得（无 loader 条目 / 非 loader 装配）时回落到解析配置的 `configProviders !== undefined` / `route !== undefined`，且该情形下不发起清键（`scheduleCleanup` 直接返回、`retryCleanup` 返回 `false` 且不调用编辑）。
- `scheduleCleanup()`：仅当原始配置确有旧键、未清理完成、未在途调度时，经可注入 `defer`（默认 `setTimeout(task, 0)` + `clearTimeout` 取消函数）推到激活后执行；重复调用只保留一个待执行任务；`defer` 同步执行时不会残留过期的取消句柄。
- `retryCleanup()`：`configEditor.edit(entry, current => …)` 删除原始 `configProviders` 与 `route` 两个键并保留其它键；change 回调内再查键存在，不存在则返回原对象（避免空写）；成功记完成（其后 `retryCleanup` 直接 `true`、不再写配置）；缺 `configEditor` / 缺 entry / 编辑拒绝均 `warn` 且不置完成标记，保持可重试；并发调用返回同一在途 Promise（合并为一次编辑）。
- `dispose()`：取消尚未触发的 `defer` 定时器、清掉待调度标记；之后的 `scheduleCleanup` 空转、`retryCleanup` 返回 `false`（不再写配置）。
- 告警文案只走既有 `warn` 出口，不带任何配置值（不落凭据/明文）。

## 证据明细

- TDD（RED→GREEN→重构后复绿；临时自验用例 `tests/behaviors/storage-migration.tmp.spec.ts` 19 例，跑完即删，副本留存 `task-back/impl-3.1-temp-spec.txt`；正式覆盖归任务 3.2）：
  - RED：实现前 19/19 失败，全部 `Error: not implemented`（骨架只给类型与签名），`RC=1`，见 `impl-3.1.log` 的 `== TDD RED ==`。
  - GREEN：实现后 19/19 通过，`RC=0`；按 `check-repo` 的 `R-1-HS-CFG-3` 判定把读值调用改为「先绑局部名、同函数体当次取字段」后再复跑仍 19/19（`== TDD GREEN ==`）。
  - 用例覆盖：`planImport` 矩阵——领域已有实例字段/路由字段各返回 `undefined`、原始实例键非空数组（含投影白名单与 `deepseek → deepseek-official` 归一、旧凭据键被剥离、键集合恰为五个值面键）、原始实例键空数组、原始配置无旧键、仅路由键（套用 `window: 'both'` 默认形状）、原始配置不可得时按解析配置规划且不发起清键、领域记录为 `{}` 按空领域处理；清理——无旧键既不调度也不编辑、延迟到 `defer` 任务执行才编辑且只删两键保留其它键、连续两次 `scheduleCleanup` 只排一个任务、成功后重试不再写、编辑失败告警且下一次重试成功、缺配置编辑服务/缺 entry 告警且补上后重试成功、并发重试 `toBe` 同一 Promise 且只编辑一次、默认延迟器到点才清理、`dispose` 取消未触发任务、change 回调收到已无旧键的原始配置时返回同一对象。
- 终态门禁（全文在 `impl-3.1.log`，五项全部 `RC=0`）：`pnpm -C packages/dsh-cost-panel typecheck`；`pnpm -C packages/dsh-cost-panel test`（87 文件 / 1948 例全过）；`pnpm -C packages/dsh-cost-panel build`；`node scripts/check-repo.mjs`（25 段 / 9 包）；`pnpm fmt:check`。
- 过程记录：`check-repo` 首跑 `RC=1`，命中 `storage-migration.ts:106 R-1-HS-CFG-3`（读值结果直接赋成对象字段 = 整份快照绑定）；改为局部名后同调用当次取字段，复跑 `RC=0`（条款要求「当次现取 / 每次调用重新快照」，纯规划函数内的同体消费符合）。
- 工作树改动：仅新增 `packages/dsh-cost-panel/src/behaviors/storage-migration.ts`；`task-back/` 产物不进 git；未改 `tasks.md`、未建提交、未碰主工作区。

### CONCERNS

- `ConfigEditorLike` 在 `storage-migration.ts` 内重新声明：同名接口当前住在 `config-write.ts`，而该文件属 4.1 边界不可动；4.1 移除两写面的 `configEditor` 依赖后，`config-write.ts` 那一份应一并删除，只留本文件的单源，避免两处形状漂移。本文件内的声明与仓内现有形状逐字相同，导入方按需从本文件取类型。
- 清键的「领域已就绪」门槛由调用方（5.1 组合根：`store` 就绪 / 导入成功后才 `scheduleCleanup`、成功写后才 `retryCleanup`）保证，本服务不依赖 store（design：出向不直接依赖 store）。因此若调用方提前调度，清理会早于就绪发起；本任务按 design 的调用点契约实现，未加就绪入参。
- 原始配置不可得时 `retryCleanup()` 返回 `false` 且**不告警**：这是 design「回落解析配置且不发起清键」的既有回落路径，不属「清理失败」，故不占用告警出口；若评审要求该路径也留痕，需补一句 `warn` 与对应用例（3.2）。
- 临时自验用例已删除，故 `pnpm test` 的 1948 例不含本任务新行为的断言；RED/GREEN 证据只在本日志与 `impl-3.1-temp-spec.txt`，任务 3.2 需按 tasks.md 的矩阵重写覆盖（含 `// degrade: cost-panel-config-editor` 标记）。
