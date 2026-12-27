# 迁移前基线（任务 1）

- 采集日期时间：2026-12-17 20:33–20:37 +0800（Asia/Shanghai）
- 采集环境：worktree `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`4d5ee47b2405fd156d4594bd23147dcfebb02f8f`（2026-12-17 20:23:11 +0800，`docs(20261216-directory-structure-migration): 任务定稿`）
- 证据结论：`pnpm install --frozen-lockfile` RC=0；8 包 typecheck 全部 RC=0；8 包 test 全部 RC=0（合计 261 文件 / 5229 用例）；`node scripts/check-repo.mjs` RC=1（存量 283 处红点，分类见下）；本任务未改动任何已跟踪文件。

## 1. 命令与退出码

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0 | 依赖安装成功（worktree `node_modules` 已就绪） |
| `pnpm -C packages/dsh-ui-plus typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-git-worktree typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | 通过 |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | 通过 |
| `pnpm -C packages/<pkg> test --maxWorkers=1`（8 包逐包串行） | 0 | 8 包全部通过，计数见下节 |
| `node scripts/check-repo.mjs` | 1 | 存量 283 处红点（见第 4 节） |
| `git rev-parse HEAD` | 0 | `4d5ee47b2405fd156d4594bd23147dcfebb02f8f` |
| `git status --porcelain` | 0 | 开工前仅预存 ` M .kiro/steering/roadmap.md`（非本任务产生）；本任务新增仅 `task-back/` 下未跟踪证据文档与日志 |
| `git ls-files` | 0 | 用于第 5–6 节布局统计 |

原始命令输出落盘于 `task-back/impl-1.log`（未跟踪、不提交）。

## 2. 8 包 typecheck / test 基线

命令为 `pnpm -C packages/<pkg> typecheck` 与 `pnpm -C packages/<pkg> test --maxWorkers=1`（全包运行，逐包串行；`-- <name>` 过滤不生效）。测试读取 vitest 末尾汇总行 `Test Files` / `Tests`。

| 包 | typecheck RC | 测试文件数（通过） | 用例数（通过） | test RC |
| --- | --- | ---: | ---: | --- |
| `dsh-cost-panel` | 0 | 84 / 84 | 1869 / 1869 | 0 |
| `dsh-figma-mcp` | 0 | 21 / 21 | 488 / 488 | 0 |
| `dsh-git-worktree` | 0 | 42 / 42 | 894 / 894 | 0 |
| `dsh-open-design-mcp` | 0 | 25 / 25 | 295 / 295 | 0 |
| `dsh-open-in-editor` | 0 | 33 / 33 | 635 / 635 | 0 |
| `dsh-prompt-hub` | 0 | 23 / 23 | 565 / 565 | 0 |
| `dsh-session-notification` | 0 | 19 / 19 | 275 / 275 | 0 |
| `dsh-ui-plus` | 0 | 14 / 14 | 208 / 208 | 0 |
| **合计** | **8/8 RC=0** | **261 / 261** | **5229 / 5229** | **8/8 RC=0** |

各包运行时刻（+0800）：ui-plus 20:34:51/20:34:53、cost-panel 20:35:07/20:35:10、figma-mcp 20:35:28/20:35:30、git-worktree 20:35:34/20:35:36、open-design-mcp 20:36:29/20:36:31、open-in-editor 20:36:37/20:36:39、prompt-hub 20:36:50/20:36:52、session-notification 20:36:58/20:37:00（依次为 typecheck 开始 / test 开始）。

## 3. 8 包 `src/index.ts` 转出说明符与导出名集合（迁移前对照）

| 包 | 转出说明符 / 导出语句（文件行号） | 导出名集合 |
| --- | --- | --- |
| `dsh-cost-panel` | L42 `export { Config } from './behaviors/config.ts'`；L44 `export type { Config as ConfigValues } from './shared/types.ts'` | 值：`name`、`inject`、`apply`、`Config`；类型：`ConfigValues` |
| `dsh-figma-mcp` | L22 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config` |
| `dsh-git-worktree` | L31 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config`；类型：`WorktreeMessageSource` |
| `dsh-open-design-mcp` | L19 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config` |
| `dsh-open-in-editor` | L25 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config` |
| `dsh-prompt-hub` | L15 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config` |
| `dsh-session-notification` | L12 `export { Config } from './behaviors/config.ts'` | 值：`name`、`inject`、`apply`、`Config`；类型：`HostConfig`（本地 `export type { HostConfig }`） |
| `dsh-ui-plus` | L13 `export { Config } from './behaviors/config.ts'` | 值：`name`、`apply`、`Config`（无 `inject`） |

要点：8 包 `Config` 均从 `./behaviors/config.ts` 再导出（迁移后对应改为 `./host/behaviors/config.ts`）；`dsh-cost-panel` 另有一条 `./shared/types.ts` 转出（`shared/` 面保持恒等，不在 Node 面搬迁范围）；`dsh-session-notification` 的 `HostConfig` 为本地类型再导出、无 from 说明符。

## 4. `node scripts/check-repo.mjs` 迁移前存量红点分类计数

- 结果：RC=1，合计 **283 处**（输出末行 `check:repo失败（283 处）`）。
- 按规则分类：

| 规则 | 计数 | 分类含义 |
| --- | ---: | --- |
| `R-1-CM-NAME-6` | 128 | `src/` 下出现旧 Node 面一级目录（`behaviors`/`tools`/`commands`/`routes`，只允许 `node`/`client`/`shared`） |
| `R-1-CM-TEST-1` | 113 | `tests/` 下出现旧 Node 面一级目录（`behaviors`/`tools`/`commands`/`routes`，只允许 `node`/`client`/`shared`/`stubs`） |
| `R-1-HS-CFG-1` | 16 | 8 包 × 2 条：配置 schema 落点不在 `src/host/behaviors/config.ts`；`src/index.ts` 的 `Config` 值转出未来自 `./host/behaviors/config.ts` |
| `R-1-CM-NAME-5` | 11 | barrel 落在面目录之下（各包 `src/{routes,tools,commands}/index.ts`） |
| `R-2-CM-PKG-1` | 8 | 8 包均缺少 `src/host/behaviors` 目录 |
| `R-2-CM-PKG-2` | 7 | 包级 `.gitignore` 不合法（7 份，只保留仓库根 `.gitignore`） |
| **合计** | **283** | 全部来自迁移前的旧布局与包级 `.gitignore`，无其他类别 |

## 5. `git ls-files` 的 `src/` / `tests/` 布局（迁移前）

路径与文件数均来自 `git ls-files packages/<pkg>/src` / `tests` 实测；括号内为文件数。

| 包 | `src/` 顶层 | `src/` Node 面 | `tests/` 顶层 | `tests/` Node 面 |
| --- | --- | --- | --- | --- |
| `dsh-cost-panel` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(28)、`tools/`(4)、`routes/`(11)、`shared/`(5)、`client/`(31) | behaviors 28、tools 4、commands 0、routes 11 | `behaviors/`(34)、`tools/`(2)、`routes/`(15)、`client/`(28)、`shared/`(2)、`stubs/`(4)、根级 spec 5（`host-primitives-surface.spec.tsx`、`locale-meta.spec.ts`、`recovery-three-face.spec.tsx`、`three-face-consistency.spec.tsx`、`version.spec.ts`） | behaviors 34、tools 2、commands 0、routes 15 |
| `dsh-figma-mcp` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(7)、`tools/`(8)、`routes/`(4)、`shared/`(2)、`client/`(8) | behaviors 7、tools 8、commands 0、routes 4 | `behaviors/`(6)、`tools/`(4)、`routes/`(1)、`client/`(6)、`shared/`(1)、`stubs/`(3)、根级 spec 3（`bundle-entry-id.spec.ts`、`locale-meta.spec.ts`、`version.spec.ts`） | behaviors 6、tools 4、commands 0、routes 1 |
| `dsh-git-worktree` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(12)、`commands/`(2)、`tools/`(6)、`routes/`(9)、`shared/`(3)、`client/`(28) | behaviors 12、tools 6、commands 2、routes 9 | `behaviors/`(13)、`commands/`(2)、`tools/`(5)、`routes/`(1)、`client/`(18)、`shared/`(1)、`stubs/`(3)、根级 spec 3（`locale-meta.spec.ts`、`select-css.spec.ts`、`version.spec.ts`） | behaviors 13、tools 5、commands 2、routes 1 |
| `dsh-open-design-mcp` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(6)、`routes/`(5)、`shared/`(4)、`client/`(11) | behaviors 6、tools 0、commands 0、routes 5 | `behaviors/`(7)、`routes/`(1)、`client/`(14)、`shared/`(2)、`stubs/`(2)、根级 spec 2（`locale-meta.spec.ts`、`version.spec.ts`） | behaviors 7、tools 0、commands 0、routes 1 |
| `dsh-open-in-editor` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(8)、`routes/`(6)、`shared/`(4)、`client/`(22) | behaviors 8、tools 0、commands 0、routes 6 | `behaviors/`(9)、`routes/`(4)、`client/`(17)、`shared/`(2)、`stubs/`(1)、根级 spec 2（`locale-meta.spec.ts`、`version.spec.ts`） | behaviors 9、tools 0、commands 0、routes 4 |
| `dsh-prompt-hub` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(3)、`routes/`(5)、`shared/`(4)、`client/`(22) | behaviors 3、tools 0、commands 0、routes 5 | `behaviors/`(3)、`routes/`(1)、`client/`(15)、`shared/`(1)、`stubs/`(1)、根级 spec 3（`faces-layout.spec.ts`、`locale-meta.spec.ts`、`version.spec.ts`） | behaviors 3、tools 0、commands 0、routes 1 |
| `dsh-session-notification` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(1)、`routes/`(2)、`shared/`(3)、`client/`(11) | behaviors 1、tools 0、commands 0、routes 2 | `behaviors/`(2)、`routes/`(2)、`client/`(12)、`stubs/`(4)、根级 spec 3（`locale-meta.spec.ts`、`package-assets.spec.ts`、`version.spec.ts`） | behaviors 2、tools 0、commands 0、routes 2 |
| `dsh-ui-plus` | `index.ts`(1)、`version.ts`(1)、`behaviors/`(1)、`shared/`(1)、`client/`(12) | behaviors 1、tools 0、commands 0、routes 0 | `behaviors/`(1)、`client/`(9)、`stubs/`(3)、根级 spec 3（`locale-meta.spec.ts`、`smoke.spec.ts`、`version.spec.ts`） | behaviors 1、tools 0、commands 0、routes 0 |

## 6. 二级目录清单与 `commands/`、`tools/`、`routes/` 实际存在情况

### 6.1 `src/` Node 面二级目录（共 13 个目录、40 个文件）

| # | 二级目录 | 文件数 | 所属包 |
| ---: | --- | ---: | --- |
| 1 | `src/behaviors/balance/` | 10 | `dsh-cost-panel` |
| 2 | `src/behaviors/usage/` | 4 | `dsh-cost-panel` |
| 3 | `src/routes/shared/` | 3 | `dsh-cost-panel` |
| 4 | `src/tools/shared/` | 1 | `dsh-cost-panel` |
| 5 | `src/routes/shared/` | 1 | `dsh-figma-mcp` |
| 6 | `src/tools/shared/` | 2 | `dsh-figma-mcp` |
| 7 | `src/behaviors/core/` | 4 | `dsh-git-worktree` |
| 8 | `src/routes/shared/` | 1 | `dsh-git-worktree` |
| 9 | `src/tools/shared/` | 2 | `dsh-git-worktree` |
| 10 | `src/routes/shared/` | 1 | `dsh-open-design-mcp` |
| 11 | `src/behaviors/core/` | 7 | `dsh-open-in-editor` |
| 12 | `src/routes/shared/` | 2 | `dsh-open-in-editor` |
| 13 | `src/routes/shared/` | 2 | `dsh-prompt-hub` |

合计 13 个目录 / 40 个文件：cost-panel 18、figma-mcp 3、git-worktree 7、open-design-mcp 1、open-in-editor 9、prompt-hub 2；session-notification 与 ui-plus 无 Node 面二级目录。

### 6.2 `tests/` Node 面二级目录（共 5 个目录、14 个文件，供拍平对照）

| 包 | 二级目录 | 文件数 |
| --- | --- | ---: |
| `dsh-cost-panel` | `tests/behaviors/balance/` | 5 |
| `dsh-cost-panel` | `tests/behaviors/usage/` | 3 |
| `dsh-cost-panel` | `tests/routes/shared/` | 1 |
| `dsh-figma-mcp` | `tests/tools/shared/` | 1 |
| `dsh-git-worktree` | `tests/behaviors/core/` | 4 |

### 6.3 Node 面一级目录实际存在情况

| 包 | `src/behaviors/` | `src/tools/` | `src/commands/` | `src/routes/` | `tests/behaviors/` | `tests/tools/` | `tests/commands/` | `tests/routes/` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `dsh-cost-panel` | 有(28) | 有(4) | 无 | 有(11) | 有(34) | 有(2) | 无 | 有(15) |
| `dsh-figma-mcp` | 有(7) | 有(8) | 无 | 有(4) | 有(6) | 有(4) | 无 | 有(1) |
| `dsh-git-worktree` | 有(12) | 有(6) | 有(2) | 有(9) | 有(13) | 有(5) | 有(2) | 有(1) |
| `dsh-open-design-mcp` | 有(6) | 无 | 无 | 有(5) | 有(7) | 无 | 无 | 有(1) |
| `dsh-open-in-editor` | 有(8) | 无 | 无 | 有(6) | 有(9) | 无 | 无 | 有(4) |
| `dsh-prompt-hub` | 有(3) | 无 | 无 | 有(5) | 有(3) | 无 | 无 | 有(1) |
| `dsh-session-notification` | 有(1) | 无 | 无 | 有(2) | 有(2) | 无 | 无 | 有(2) |
| `dsh-ui-plus` | 有(1) | 无 | 无 | 无 | 有(1) | 无 | 无 | 无 |

结论：`commands/` 仅 `dsh-git-worktree` 实际存在（src 与 tests 均为 2 文件）；`tools/` 仅 `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree` 存在；`routes/` 除 `dsh-ui-plus` 外的 7 包均存在；`behaviors/` 8 包均存在。`src/` 根均有 `index.ts`、`version.ts`；`client/`、`shared/` 8 包均存在（`tests/shared/` 中 session-notification 与 ui-plus 无）。

## 7. 根 `.gitignore` 覆盖 7 份包级 `.gitignore` 核对

- 存在包级 `.gitignore` 的 7 包（`git ls-files`/磁盘实测）：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`；`dsh-open-design-mcp` 无包级 `.gitignore`。
- 7 份文件内容去重条目：`node_modules/`（7 份均有）、`lib/`（7 份均有）、`*.tsbuildinfo`（7 份均有）、`.DS_Store`（6 份有，`dsh-git-worktree` 无）。
- 根 `.gitignore` 条目对应：

| 条目 | 根 `.gitignore` 行号 | 覆盖结论 |
| --- | ---: | --- |
| `node_modules/` | 3 | 已覆盖 |
| `lib/` | 5 | 已覆盖（L8 `!scripts/lib/` 仅放行 `scripts/lib/`，不影响各包 `lib/`） |
| `*.tsbuildinfo` | 9 | 已覆盖 |
| `.DS_Store` | 29 | 已覆盖 |

- 覆盖核对结果：**4/4 个唯一条目全部被根 `.gitignore` 覆盖**；L8 `!scripts/lib/` 为仅针对 `scripts/lib/` 的例外，不削弱包级 `lib/` 忽略。
- 代表性忽略查询（无包级 `.gitignore` 的 `packages/dsh-plugin-shared/` 路径，命中根规则为证）：`git check-ignore -v` 对 `packages/dsh-plugin-shared/node_modules/` 命中 `.gitignore:3:node_modules/`，`packages/dsh-plugin-shared/lib/` 命中 `.gitignore:5:lib/`，`packages/dsh-plugin-shared/foo.tsbuildinfo` 命中 `.gitignore:9:*.tsbuildinfo`，`packages/dsh-plugin-shared/.DS_Store` 命中 `.gitignore:29:.DS_Store`。`packages/dsh-cost-panel/` 同四类路径当前命中其包级 `.gitignore`（L1–L4），删除包级 `.gitignore` 后由根规则兜底；实际删除后复核留待各迁移批次执行。

## 8. 工作区与不变面核对

- 开工前 `git status --porcelain`：仅 ` M .kiro/steering/roadmap.md`（预存修改，非本任务产生；本任务未触碰）。
- 本任务只新增未跟踪证据：`task-back/verify-baseline.md`、`task-back/impl-1.md`、`task-back/impl-1.log`（原始日志，不提交）；未修改任何已跟踪文件、未删除包级 `.gitignore`、未创建提交、未运行全量 `pnpm check:all`。
