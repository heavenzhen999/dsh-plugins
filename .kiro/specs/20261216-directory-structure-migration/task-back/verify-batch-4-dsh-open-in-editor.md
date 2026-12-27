RC=0；本包迁移与全部批内验证通过：typecheck/test 33 文件 635 用例与基线一致、`check-repo` 本包命中 0（其余 210 处为未迁包存量）、8 包引用与转出集合不变、旧路径活引用 0、目录/改名/忽略达标；原 `R-2-CM-PKG-7` 阻塞已由上游规则修复（`8a9b80eb`、`155db2b5`）解除，本批未改判据也未改代码形态规避；未创建提交

# 批次 4 批内验证证据 · dsh-open-in-editor（任务 3.2）

- 采集时间：2026-12-18 01:17–01:34 +0800（首次采集 01:17–01:28；上游规则修复后 01:32–01:34 全量复核）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`155db2b5ea2cdb678dd1a57f286316f6378c32eb`（`docs(20261216-directory-structure-rules): 补充 PKG-7 清单助手导入说明`，含判据修复 `8a9b80eb`）；本批改动仍在工作区，未提交
- 任务边界：仅迁移 `packages/dsh-open-in-editor` 的 Node 面（整面迁入 + `src/behaviors/core/`、`src/routes/shared/` 拍平）、同步本包活路径引用、删除本包级 `.gitignore`；未改 `tasks.md`、未创建提交、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests`（77 个已跟踪文件），按实际面生成：`src/behaviors/**`、`src/routes/**` → `src/host/{behaviors,routes}/**`（`core/`、`shared/` 段剥除），`tests/behaviors/**`、`tests/routes/**` → `tests/host/{behaviors,routes}/**`（tests 侧无二级目录，仅整面），其余恒等。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 77/77 存在（`git ls-files` 枚举后逐项 `Path.exists`） |
| newPath 互不重复 | 27 个 moved newPath 去重后 27 个（无重复，收尾复核仍为 True） |
| 拍平目标冲突 | 无（27 个目标位置迁移前均不存在，未覆盖任何文件） |
| newPath 迁移后存在 | 27/27 存在；moved 旧路径 27/27 已移除（坏项 0） |
| 恒等面未被映射改写 | 50/50 identity 的 oldPath == newPath 且迁移后位置未变（坏项 0） |
| 恒等面分布 | `src/client` 22、`src/shared` 4、`src/index.ts`+`src/version.ts` 2、`tests/client` 17、`tests/shared` 2、`tests/stubs` 1、`tests/` 根级 spec 2（`locale-meta.spec.ts`、`version.spec.ts`） |
| 拍平文件数 | `src/behaviors/core/` 7 个、`src/routes/shared/` 2 个，共 9 个（与基线 `verify-baseline.md` §6.1 第 11/12 行一致）；tests 侧无二级目录 |

moved 映射（27 项，均 `git mv` 保留改名历史；`src/behaviors/` 与 `tests/behaviors/`、`src/routes/` 与 `tests/routes/` 整面迁入）：

| oldPath（相对包） | newPath（相对包） |
| --- | --- |
| `src/behaviors/config.ts` | `src/host/behaviors/config.ts` |
| `src/behaviors/core/{desktop-entries,editors,exec,icons,locator,platform,windows-registry}.ts` | `src/host/behaviors/{同名}.ts`（7 项） |
| `src/routes/{editors,icons,index,open-editor}.ts` | `src/host/routes/{同名}.ts`（4 项） |
| `src/routes/shared/{route-deps,route-error}.ts` | `src/host/routes/{同名}.ts`（2 项，拍平） |
| `tests/behaviors/{config,desktop-entries,editor-locator,editors-core,exec,icons,index,locator,windows-registry}.spec.ts` | `tests/host/behaviors/{同名}`（9 项） |
| `tests/routes/{editors,icons,index,open-editor}.spec.ts` | `tests/host/routes/{同名}`（4 项） |

恒等 50 项（位置未改）：`src/client/**` 22、`src/shared/**` 4、`src/index.ts`、`src/version.ts`、`tests/client/**` 17、`tests/shared/**` 2、`tests/stubs/**` 1、`tests/locale-meta.spec.ts`、`tests/version.spec.ts`。

## 2. 改动面与引用同步

`git diff HEAD -M --stat`：33 个文件、107 insertions / 90 deletions（其中 `.kiro/steering/roadmap.md` 为预存改动、非本批，本批 32 个文件）；`--summary` 共 27 条 `rename`（相似度 62%–99%）、1 条 `delete mode 100644 packages/dsh-open-in-editor/.gitignore`，无「删除后新建同路径」。

逐类内容改动（仅路径/模块标签/说明符/注释文本与文档行号，无逻辑改动）：

| 文件/组 | 改动 | 依据 |
| --- | --- | --- |
| `src/host/behaviors/*.ts`（8） | `@module` 改 `<包名>/host/behaviors/<模块>`；`config.ts` 的 `../shared/config.ts` → `../../shared/config.ts`；`core/` 内 7 文件原 `../../shared/*` 相对深度不变、`./platform.ts` 等同面引用不变 | 需求 1.4 / 2.1–2.3 / 4.1 / 4.9 |
| `src/host/routes/*.ts`（6，含拍平 2 个） | `@module` 改 `<包名>/host/routes/<模块>`（`index.ts` 为 `<包名>/host/routes`）；`../behaviors/core/X.ts` → `../behaviors/X.ts`；`../shared/*` → `../../shared/*`；`./shared/route-error.ts` → `./route-error.ts`；`index.ts` 的 `./shared/route-deps.ts` → `./route-deps.ts`（import 与 `export type` 各 1 处）；`route-deps.ts` 的 `../../behaviors/core/*` → `../behaviors/*`；`route-deps.ts:9` 注释 `面清单 routes/index.ts` → `面清单 host/routes/index.ts` | 需求 2.1–2.3 / 4.1 / 4.9 |
| `src/index.ts` | 4 条说明符改 `./host/...`（3 import + `export { Config }`）；`name`/`inject`/`apply`/`Config` 导出集合不变 | 需求 1.3 |
| `src/shared/config.ts:23` | 注释 `packages/dsh-open-in-editor/src/behaviors/config.ts` → `.../src/host/behaviors/config.ts`（恒等面仅注释文本） | 需求 4.1 / 7.3 例外 |
| `tests/host/behaviors/*.spec.ts`（9） | `@module` 无（迁移前亦无），仅相对说明符：`../../src/...` → `../../../src/...`，其中 `src/behaviors/core/X` → `src/host/behaviors/X`、`src/behaviors/config.ts` → `src/host/behaviors/config.ts`；`config.spec.ts:2` 头注 `tests/behaviors/...` → `tests/host/behaviors/...` | 需求 3.1–3.4 / 4.9 |
| `tests/host/routes/*.spec.ts`（4） | `@module` 改 `<包名>/tests/host/routes/<模块>`（原为 `<包名>/routes/<模块>`，按规则补 `tests/host` 段）；`../../src/{behaviors/core,routes,X}` → `../../../src/host/{behaviors,routes,X}`、`../../src/shared/*` → `../../../src/shared/*` | 需求 3.1–3.4 / 4.9 |
| `packages/dsh-plugin-shared/README.md` | `:60` `createRouteErrorWriter` 消费点、`:62` `isDirectoryPath` 消费点、`:112` `writeBytes`、`:113` `writeEmpty`：本包 Node 面路径改 `src/host/routes/...`（5 处路径串）；表格列宽由 `oxfmt --write` 收口 | 需求 4.3 |
| `docs/standards/2-common-能力降级.md:80` | 本包降级点 `open-in-editor-worktree-session-lookup`：代码位置行号 `client/index.ts:197` → `:102`（实读 `:102` 为 `ctx.get('worktreeSessionLookup')`，文件共 184 行，原行号属迁移前存量漂移，按 4.5「真实行号」校准；路径为恒等 `client/` 面） | 需求 4.5 |
| `packages/dsh-open-in-editor/.gitignore` | 删除（根 `.gitignore` 覆盖核对见 §3） | 需求 5.1–5.3 |

- 未改（经核对无旧 Node 面活引用）：本包 `README.md`（仅 `src/shared/*`、`src/client/*` 恒等路径）、`cordis.patch.yml`（无源码路径引用，仅包名与 profile 行）、`docs/limits/open-in-editor.md`（仅 `src/client/`、`src/shared/` 引用）、`docs/standards/1-common-规则集承载.md` 与 `docs/standards/2-client-配置页形态.md`（`grep open-in-editor` 0 命中，无本包条目）、`package.json`/`vitest.config.ts`/`tsdown.config.ts`/`tsconfig*.json`（无旧路径）。
- `docs/standards/1-host-路由与端面.md`：`:14` 合规示例已是 `packages/dsh-open-in-editor/src/host/routes/editors.ts`（`makeEditorsRoute` 在目标 `:29`）；`:24` 恒等 `src/shared/protocol.ts`（`OPEN_IN_EDITOR_API` 在 `:9`）；`:38` 的 2026-12-12 带日期负例复验记录保留 `src/routes/open-editor.ts` 原文不动（需求 4.8 冻结例外）。本文件无需改动。
- 迁移未改任何代码形态以规避判据：原 `check-repo` 阻塞由上游规则修复解除（见 §5），本包源码/`routes/index.ts` 自首次采集以来无后续改动。

## 3. 批内验证命令与结果

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | `tsc --noEmit` 通过（规则修复后复核） |
| `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` | 0 | Test Files 33 passed (33) / Tests 635 passed (635)，与基线 33/635 一致 |
| `node scripts/check-repo.mjs` | 1 | 合计 210 处，`grep 'packages/dsh-open-in-editor/'` = **0**；其余全部为 4 个未迁包存量（cost-panel 100、git-worktree 57、figma-mcp 36、prompt-hub 17），无本包命中、无新增类别 |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）` |
| `pnpm fmt:check` | 0 | 758 个文件全部合规；`packages/dsh-plugin-shared/README.md` 的列宽由 `oxfmt --write` 收口（diff 为同表 4 行路径文本 + 纯空白重排） |
| 8 包相对说明符只读解析扫描 | — | 8 包 `src/**`+`tests/**` 共 580 个 TS/TSX、2017 条相对说明符（剥注释后计数），未解析 18 条全部可解释：16 条 `./locale/*.json` 通配串（各包 `locale-meta.spec.ts` 既有写法，非说明符；本包 2 条均属此类）、1 条 `dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 的 `../dsh-plugin-shared/...css`（他包既有跨目录写法）、1 条 `dsh-session-notification/src/host/routes/voice.ts` 的 `../assets/voice/`（构建期资产目录，批次 2 已登记）；本包未解析 0 |
| `src/index.ts` 转出集合比对 | — | 8 包导出名集合与基线逐项相同（本包 `Config,apply,inject,name`）；`EXPORT_SETS_IDENTICAL True` |
| 旧 Node 面路径残留扫描（全库 tracked，排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`、`node_modules/**`、`*.log`） | — | 本包活引用 0 命中；唯一命中为 `docs/standards/1-host-路由与端面.md:38` 的 2026-12-12 带日期负例记录（`src/routes/open-editor.ts`），属需求 4.8 冻结例外，保留原文 |
| 包内旧路径/旧 `@module` 扫描 | 0 | `behaviors/core`、`routes/shared`、`src/behaviors`、`src/routes`、`tests/behaviors/`、`tests/routes/` 在包内 0 命中 |
| 目录枚举与深度 | 0 | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ routes/`（无根文件）；`src/host/behaviors/` 8 文件、`src/host/routes/` 6 文件，均仅文件、无子目录；`tests/` 顶层 `client/ locale-meta.spec.ts host/ shared/ stubs/ version.spec.ts`；`tests/host/behaviors/` 9 文件、`tests/host/routes/` 4 文件，均仅文件；旧面目录已 `rmdir` 清除；Node 面文件最大深度 6（≤6）、面内子目录数 0 |
| `git diff HEAD -M --summary` | 0 | 27 条 `rename`（62%–99%）+ 1 条 `.gitignore` 删除，无删除后重建 |
| `git check-ignore -v`（本包生成路径） | 0 | `node_modules/` → `.gitignore:3`；`lib/` → `.gitignore:5`；`foo.tsbuildinfo` → `.gitignore:9`；`.DS_Store` → `.gitignore:29`（均被根 `.gitignore` 忽略） |
| `new URL(..., import.meta.url)` 宽扫描 | — | 8 包 36 条，35 条命中源树；1 条未命中为 `dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（构建期资产，批次 2 保留）；本包 1 条（`tests/version.spec.ts -> ../package.json`）命中 |

## 4. 活文档同步与路径/行号核对

| 文档 | 核对结果（实读目标行） |
| --- | --- |
| `packages/dsh-plugin-shared/README.md:60,62,112,113` | 目标 `packages/dsh-open-in-editor/src/host/routes/{route-error,route-deps,icons,editors}.ts` 均存在；改后 `grep 'dsh-open-in-editor/src/routes'` 0 命中；`git diff -w` 为同表 4 行内容变更（列宽重排由 `oxfmt` 完成，他包条目文本未变） |
| `docs/standards/2-common-能力降级.md:80` | 代码位置改 `client/index.ts:102`，实读 `:102` 为 `ctx.get('worktreeSessionLookup')`（降级实现），用例 `tests/client/behaviors/session-path.spec.ts` 存在；`:23` 2026-12-01 带日期负例记录保持原样（需求 4.8） |
| `docs/standards/1-host-路由与端面.md:14,24,38` | `:14` 目标 `src/host/routes/editors.ts` 存在，`makeEditorsRoute` 在 `:29`；`:24` 目标 `src/shared/protocol.ts:9` 为 `OPEN_IN_EDITOR_API`；`:38` 带日期记录保留旧路径原文（冻结例外） |
| `docs/standards/1-common-规则集承载.md`、`docs/standards/2-client-配置页形态.md` | `grep 'open-in-editor'` 0 命中，无本包条目，未改 |
| `docs/limits/open-in-editor.md` | 仅 `src/client/i18n/index.ts`、`src/shared/` 等恒等路径引用，无旧 Node 面路径（`grep 'src/(behaviors|routes)'` 0 命中），未改 |
| `packages/dsh-open-in-editor/README.md`、`cordis.patch.yml` | 无旧 Node 面路径（README 仅 `src/shared/*`、`src/client/*`；cordis 仅包名/profile 行），未改 |

## 5. 原阻塞 `R-2-CM-PKG-7` 与上游修复复核

- 首次采集（HEAD `13b5b460`）时本包唯一命中：

  ```text
  packages/dsh-open-in-editor/src/host/routes/index.ts: R-2-CM-PKG-7: 面清单指向不存在的动作文件：packages/dsh-open-in-editor/src/host/routes/route-deps.ts
  ```

  成因：`src/host/routes/index.ts` 只从三个动作文件（`editors`/`icons`/`open-editor`）取值装配，并 `import type` + `export type` 一个面根共用注入面 `route-deps.ts`（迁移前为 `src/routes/shared/route-deps.ts`）。拍平后 `shared/` 段消失，该文件落在面根、动作定义数 0（实测 `route-deps` 0、`route-error` 0、三个动作文件各 1）；旧判据 `absentOnDisk` 只按「是否在动作文件集合」过滤，故将其反报为缺失。规则设计文本 `.kiro/specs/20261216-directory-structure-rules/design.md:240,315` 明写「动作定义数为 0 的共用助手不计入动作文件**与清单等集**」，属判据与文本不一致，按需求 7.5 上报上游、本批未改 `scripts/**`。
- 上游修复：`8a9b80eb`（`fix(20261216-directory-structure-rules): 修正面根助手导入被误报清单缺失`）把 `scripts/check-repo.mjs` 的缺失判据改为「清单条目的可入库面路径是否存在」——`const absentOnDisk = [...listed].filter((path) => !trackable.has(path))`（`:2524`），存在但零动作定义的面根助手不再报缺失；`155db2b5` 同步上游 spec design 说明。
- 复工复核（HEAD `155db2b5`）：`node scripts/check-repo.mjs` 本包命中 **0**，总处数由 211 降为 210（原 1 处本包命中消失，其余未迁包存量逐包不变）；本包源码、`routes/index.ts` 与首次采集时逐字相同，未通过加清单条目、改名或导入形态调整换绿。
- 该缺口在批次 5–8 的同类面根依赖面上不再复发，由同一次判据修复承接。

## 6. 边界与提交状态

- 本批改动限于：本包 27 个 `git mv`（含 9 个拍平文件）+ `src/index.ts` + `src/shared/config.ts` 注释 + 删除本包 `.gitignore`；`packages/dsh-plugin-shared/README.md` 本包 4 行；`docs/standards/2-common-能力降级.md` 本包 1 行；本证据与 `impl-3.2.md`。未改 `scripts/**`、`AGENTS.md`、共享库源码、`tests/stubs/**`、`src/client/**` 与 `src/shared/**` 内容（仅 `config.ts` 注释）、`docs/plans/**`、`.kiro/specs/**` 既有文件、版本号、lockfile、规则条文、`tasks.md`。
- 未创建提交；`.gitignore` 删除与 27 条改名已进暂存区，其余改动在工作区，供父控制器裁决；`.kiro/steering/roadmap.md` 的既有 ` M` 未触碰。
- `git status --porcelain` 中本包条目：`D` 1（`.gitignore`）、`M` 2（`src/index.ts`、`src/shared/config.ts`）、`RM` 27（改名带内容改动）；包外为本批的 `packages/dsh-plugin-shared/README.md`、`docs/standards/2-common-能力降级.md` 与两份 task-back 证据（未跟踪），另有预存 ` M .kiro/steering/roadmap.md`。
- 收尾复跑证据：`typecheck` RC=0（`/tmp/tc-3.2b.log`）、`test` RC=0 33/635（`/tmp/test-3.2b.log`）、`check-repo` RC=1 但本包 0（`/tmp/repo-3.2b.log`、证据改写后复跑 `/tmp/repo3-3.2.log` 仍 210 处/本包 0）、`check-standards` RC=0（`/tmp/std-3.2b.log`、`/tmp/std4-3.2.log`）、`fmt:check` RC=0（`/tmp/fmt-3.2b.log`、`/tmp/fmt5-3.2.log`）、8 包扫描（`/tmp/scan-3.2b.log`）。

退出码：0
