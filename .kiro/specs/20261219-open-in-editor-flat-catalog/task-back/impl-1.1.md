---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要

- 实现起点：worktree 分支 `worktree/auto-1dd2a771`，HEAD `207a6802632c896021de9c680ceaa5756b1ee0f8`（`Merge branch 'feat/standards-v3.2-migration' into staging-20261218`）；工作区仅 spec 目录未跟踪，无源码改动。
- `pnpm install --frozen-lockfile` 退出码 0，锁文件依赖已就装（5.2s）。
- 基线全部通过：包测试 34 文件 / 592 用例全绿；typecheck、build、`node scripts/check-repo.mjs` 均退出码 0；既有失败 0。
- 既有存储领域模式（只读勘察）：`dsh-cost-panel` 以 `zod@4.6.6` 运行时依赖、`@deepseek-ai/dsh-storage-domain@^0.2.2-rc.2`（dev）与 `>=0.2.2-rc.2 <0.3.0`（peer）声明，并用 `defineDomain`/`domainTable` + zod 记录 schema 接 `ctx.get('storageDomain')`。
- 本任务未安装新依赖、未改任何源码或 `package.json`。

## 证据明细

- 基线提交：`207a6802632c896021de9c680ceaa5756b1ee0f8`（`git log -1 --oneline`）。
- 安装：`pnpm install --frozen-lockfile` → RC 0（日志 1–309 行）。
- 测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC 0，`Test Files 34 passed (34)`、`Tests 592 passed (592)`，失败 0（日志 310–358 行）。参数形态被接受，未用 `exec vitest run` 回退。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC 0（日志 359–360 行）。
- 构建：`pnpm -C packages/dsh-open-in-editor build` → RC 0，宿主与客户端产物均构建完成（日志 361–396 行）。
- 仓库门禁：`node scripts/check-repo.mjs` → RC 0，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`（日志 397–398 行）。
- 原始日志：`.kiro/specs/20261219-open-in-editor-flat-catalog/task-back/impl-1.1.log`（398 行）。

### 存储领域接入模式（供 1.2 / 2.3 复用）

- 声明位置（`packages/dsh-cost-panel/package.json`）：`zod` 在 `dependencies` 为 `"4.6.6"`（L59–62）；`@deepseek-ai/dsh-storage` 在 `devDependencies` 为 `"0.2.2-rc.5"`（L73）；`@deepseek-ai/dsh-storage-domain` 在 `devDependencies` 为 `"^0.2.2-rc.2"`（L74）、在 `peerDependencies` 为 `">=0.2.2-rc.2 <0.3.0"`（L91–96）；`engines.dsh` 为 `">=0.2.2-rc.2 <0.3.0"`（L97–99）。
- 锁文件（`pnpm-lock.yaml`）：`packages/dsh-cost-panel` importer 声明 `zod` `4.6.6`（L41–43）、`@deepseek-ai/dsh-storage` `0.2.2-rc.5`（L72–74）、`@deepseek-ai/dsh-storage-domain` specifier `^0.2.2-rc.2` / version `0.2.2-rc.5`（L75–77）；可用包实体 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5`（L918、L2834）、`zod@4.6.6`（L2633、L4163）。
- 领域与校验实现（`packages/dsh-cost-panel/src/host/behaviors/storage-domain.ts`）：L8 导入 `defineDomain, domainTable, type Domain`；L9–10 以 `import { z as zod } from 'zod'` 别名导入；L27–64 zod 记录 schema；L67 `zod.infer` 导出记录类型；L76–78 `parse` 校验入口；L81–87 `defineDomain({ name, version, tables: { [STATE_TABLE]: domainTable<typeof STATE_KEY, State>(schema) } })`；L90–92 宿主设施最小面 `open(spec)`；L103–108 惰性 `storageDomain()` 依赖；L221–273 `openDomain` 惰性打开与失败降级；L237–244 `facility.open(...)` 缓存句柄。
- 组合根注入（`packages/dsh-cost-panel/src/index.ts`）：L187–195 `ctx.get('storageDomain')` 现取、异常降级 `undefined`；L227 注入 `storageDomain` 依赖；L267 服务存在时触发 `ensureReady()`。
- 测试替身（`packages/dsh-cost-panel/tests/stubs/storage-domain.ts` L8；`tests/stubs/storage-domain.spec.ts` L8–10）：仅以 type-only 导入领域类型，配合内存夹具 `createStorageDomainFixture`；`zod` 在测试中以值导入（`storage-domain.spec.ts` L8）。
- 当前 `packages/dsh-open-in-editor/package.json` 尚无 `zod` 与 `@deepseek-ai/dsh-storage-domain` 声明（依赖区 L58–94）；锁文件 `packages/dsh-open-in-editor` importer（L361 起）同样未含二者，待任务 1.2 补齐。
- 测试命令形态：`packages/dsh-open-in-editor/package.json` L56 `"test": "vitest run"`（`-- --maxWorkers=1` 可下达）；`typecheck` L55；`build` L52。

## CONCERNS

无。
