STATUS: DONE
TASK: 4.3
RC: 1
EVIDENCE: task-back/impl-4.3.md

## 变更摘要

- `packages/dsh-cost-panel/tests/behaviors/config-write.spec.ts`（重写，+231/−81，9 例 → 17 例）：写面夹具由「配置编辑桩（`configEditor.edit` + `entry`）」换成领域存储桩（`ConfigWriteDeps['store']` 的两个方法；成功才记账，失败一个字节都不写）。
  - 实例写：交出完整数组（一次调用、值等于传入数组）、删空写 `[]`（不是 `undefined`）、深拷贝交接（事后改调用方数组不污染已落盘内容）、等存储真落盘后才 resolve（用落盘闸门证明挂起期间未 resolve）、后端失败 / `not-ready` / `invalid-record` 一律原样上抛且零落盘、存储设施缺席抛错（端点回 `write-failed`）、提交回调仅成功后触发一次且失败零次、回调自身抛错不改写「已落盘」结论、只给 `store` 即可写成功（依赖面已无配置编辑通路）。
  - 路由写：两次交错写各按 FIFO 取自己那一次（前者失败不污染后者成功）、落盘顺序 = 发起顺序、单次失败经 `settled()` 原样抛出、`write` 同步受理且失败延迟上报、`settled` 多于 `write` 时直接 resolve、路由深拷贝、提交回调每次成功一次且失败那次不触发。
- `packages/dsh-cost-panel/tests/behaviors/config.spec.ts`（+141 行，45 例 → 55 例，既有断言零删减）：新增 `config projection · 领域快照`——快照字段存在即取快照（含 `[]` 不回落旧行）、字段缺失走旧 `providers` 行迁移且不读插件配置旧实例键、快照数组按五键白名单投影（凭据键不进、来源通道归一）、`route` 深拷贝（`entries` / 条目 / `limitModeByInstance` 三层容器独立、孤儿限制模式键保留）、`route` 缺失给独立默认副本（两次投影不共容器、可自由 `push`）、无快照回落（`configProviders` 走旧迁移、`route` 仍同一引用透传）、`providers` / `refreshMs` 仍从插件配置现读。
- 写面夹具迁移（4 文件，仅换注入，断言语义一字未改）：`tests/client/components/settings/delete-chain.spec.tsx`、`tests/client/components/settings/add-instance-chain.spec.tsx`、`tests/three-face-consistency.spec.tsx`、`tests/recovery-three-face.spec.tsx`——`configEditor.edit` 替身换为 `{ writeConfigProviders, writeRoute }` 存储桩（delete-chain 保留「抛错即一个字节不写」语义）。
- `tests/behaviors/instances-integration.spec.ts`、`tests/behaviors/channel-members-e2e.spec.ts`：仅把已删除的 `ConfigEditorLike` 类型导入改为文件内等价结构类型（两处 +8/−1），夹具仍以 `configEditor` 注入；**这 2 文件 8 例仍红**，根因在 `src/index.ts` 仍用旧依赖对象构造写面（见下）。
- 未改 `src/**`、未改 `tasks.md`、未建提交、未碰主工作区；旧行迁移矩阵文件（`config-providers-migration*.spec.ts`）零改动、包级仍全绿。

## 证据明细

> **RC 说明**：`RC: 1` 取包级 `test` 的退出码（本任务可观察完成口径＝写面与投影定向测试全绿，实测 RC 0；包级红点全部落在 2 个 apply 级文件、根因在 `src/index.ts` 写面接线，归属 5.1 / 夹具迁移 5.3）。

- RED（改测试前，落盘 `task-back/impl-4.3.log` 首段）：定向 6 文件 5 failed / 24 failed(77)；包级 `test` 6 failed(88) / 27 failed(1973)；`typecheck` 8 文件 39 处错误（`src/index.ts` 3 + 测试 36）。
- GREEN（本任务覆盖的写面与投影）：
  - `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/config-write.spec.ts` → RC 0，17/17。
  - `… tests/behaviors/config.spec.ts` → RC 0，55/55。
  - `… delete-chain add-instance-chain three-face-consistency recovery-three-face config.spec` → RC 0，5 文件 84/84。
- 最终包级 `pnpm -C packages/dsh-cost-panel run test --maxWorkers=1` → **RC 1**：`2 failed | 86 passed (88)`、`8 failed | 1983 passed (1991)`。8 例全部落在 `instances-integration.spec.ts`（5）与 `channel-members-e2e.spec.ts`（3），断言均为 `POST /instances` 返回 500。根因：`src/index.ts:180-190` 仍以 `{ configEditor, entry }` 构造两个写面 → `config-write.ts:57` 的 `deps.store` 为 `undefined` → 写面抛 `TypeError` → 路由按既有映射回 `500 write-failed`。归属：写面接线在 **5.1（CompositionRoot）**；这两份 apply 级夹具的迁移在 tasks.md 5.3（`_Depends: 5.2`）——本任务的领域存储桩无法替代组合根注入（`apply` 内部构造 deps），故不改 `src/**`、不预写不可验证的跨任务夹具。
- `pnpm -C packages/dsh-cost-panel run typecheck` → RC 2，错误恰 3 处且全在 `src/index.ts`（32/181/184，均为旧 `configEditor` 写面依赖），与 5.1 承接面一致；`run build` → RC 2，同 3 处。
- `node scripts/check-repo.mjs` → RC 0（25 段 / 9 包）；`pnpm fmt:check` → RC 0（770 文件）；`pnpm lint` → RC 0。
- 契约对照：写面测试的依赖与断言行里不再有 `configEditor` / `entry`（deps 键集断言为 `['store']`）；文件内仅余一条降级登记标记注释 `// degrade: cost-panel-config-editor`——`docs/standards/2-common-能力降级.md` 的登记行仍把该键的用例位置指向本文件（真正的 configEditor 降级点已迁到清旧键路径，`storage-migration.spec.ts` 自带同名标记），登记行与标记的收口归 6.1，本任务不动规则面。投影断言按 design `#### ConfigProjection` 的「缺失 vs 已持久化为空」口径分组，回落路径 `route` 同一引用、领域路径深拷贝分别钉住。
