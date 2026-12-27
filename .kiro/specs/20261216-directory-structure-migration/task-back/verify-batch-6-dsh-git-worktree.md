RC=0；本包迁移与全部批内验证通过：typecheck RC=0、test 42 文件 / 894 用例与基线一致、`check-repo` 本包命中 0（其余 117 处为未迁包 cost-panel/prompt-hub 存量）、8 包 1961 条相对说明符未解析 1（批次 2 已登记的构建期资产目录例外）、`src/index.ts` 转出集合不变、旧 Node 面路径活引用 0（冻结例外 40 处未改）、目录与深度达标、包级 `.gitignore` 删除后根覆盖 4/4；未创建提交

# 批次 6 批内验证证据 · dsh-git-worktree（任务 4.2）

- 采集时间：2026-12-18 02:08–02:19 +0800（Asia/Shanghai）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`2b4bd26d081d3860ee55769d88b9b5b06a2ca165`（`feat(20261216-directory-structure-migration): 迁移 dsh-figma-mcp 批次`）；本批改动已 `git add` 暂存，未提交
- 任务边界：仅迁移 `packages/dsh-git-worktree` 的 Node 面（整面迁入 + `src/behaviors/core/`、`src/tools/shared/`、`src/routes/shared/`、`tests/behaviors/core/` 拍平）、同步本包活路径引用、删除本包级 `.gitignore`；未改 `tasks.md`、未创建提交、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动、未改规则面 `scripts/**`
- 基线对照：`task-back/verify-baseline.md` §2 `dsh-git-worktree` typecheck RC 0、测试 42 文件 / 894 用例；§3 `src/index.ts` L31 `export { Config } from './behaviors/config.ts'`，导出名集合 值 `name`、`inject`、`apply`、`Config` + 类型 `WorktreeMessageSource`；§6 本包二级目录 7 个（src 4 core + 2 tools/shared + 1 routes/shared）、tests 二级目录 1 个（4 文件）。迁移前核对 `git diff --stat 4d5ee47b HEAD -- packages/dsh-git-worktree` 为空（本包自基线以来未变），基线与本批起点同一代码状态

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-git-worktree` 的 118 个已跟踪文件中 `src/**`、`tests/**` 共 108 个（迁移后 107，差值为删除的 `.gitignore`），按实际面生成：`src/{behaviors,commands,tools,routes}/**` → `src/host/{面}/**`，`tests/{behaviors,commands,tools,routes}/**` → `tests/host/{面}/**`，`core/` 与 `shared/` 段剥除（拍平），其余恒等。本包 `commands` 面按实际存在迁入（src 2 文件、tests 2 文件）。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 50/50 存在（`git ls-files` 枚举后逐项 `Path.exists`） |
| newPath 互不重复 | 50 个 newPath 去重后仍 50 个（无重复；收尾复核仍为 0 重复） |
| 拍平目标冲突 | 无：`src/behaviors/core/worktree-list.ts` → `src/host/behaviors/worktree-list.ts` 等 11 个拍平目标位置迁移前均不存在，未覆盖任何文件 |
| newPath 迁移后存在 | 50/50 存在；moved 旧路径 50/50 已移除（坏项 0） |
| 恒等面未被映射改写 | 68/68 identity 不在 PathMap 中且迁移后位置未变（坏项 0；其中 `.gitignore` 按需求 5.1 删除，位置未迁移） |
| 恒等面分布 | `src/client` 28、`src/shared` 3、`src/index.ts`+`src/version.ts` 2、`tests/client` 18、`tests/shared` 1、`tests/stubs` 3、`tests/` 根级 spec 3（`locale-meta`、`select-css`、`version`）、包根元文件 10（README、`cordis.patch.yml`、`locale/{en,zh}.json`、`package.json`、`tsconfig{,.build}.json`、`tsdown.config.ts`、`vitest.config.ts`、`.gitignore`） |
| 拍平文件数 | `src/behaviors/core/` 4、`src/tools/shared/` 2、`src/routes/shared/` 1、`tests/behaviors/core/` 4，共 11 个（与基线 §6 的 git-worktree 计数一致） |

moved 映射（50 项，均 `git mv` 保留改名历史）：

| oldPath（相对包） | newPath（相对包） |
| --- | --- |
| `src/behaviors/{config,fork-inherit,git,lookup-service,manager,util,workspace,worktree-instruction}.ts` | `src/host/behaviors/{同名}`（8 项） |
| `src/behaviors/core/{for-each-ref,management-view,repo-root,worktree-list}.ts` | `src/host/behaviors/{同名}`（4 项，拍平） |
| `src/commands/{index,worktree}.ts` | `src/host/commands/{同名}`（2 项） |
| `src/routes/{activate,branches,index,lookup,manage,prune,remove,worktrees}.ts` | `src/host/routes/{同名}`（8 项） |
| `src/routes/shared/route-face.ts` | `src/host/routes/route-face.ts`（1 项，拍平） |
| `src/tools/{index,worktree-create,worktree-list,worktree-status}.ts` | `src/host/tools/{同名}`（4 项） |
| `src/tools/shared/{resolve-cwd,tool-context}.ts` | `src/host/tools/{同名}`（2 项，拍平） |
| `tests/behaviors/{config,fork-inherit,git,index,lookup-service,manager-guards,manager,smoke,workspace}.spec.ts` | `tests/host/behaviors/{同名}`（9 项） |
| `tests/behaviors/core/{for-each-ref,management-view,repo-root,worktree-list}.spec.ts` | `tests/host/behaviors/{同名}`（4 项，拍平） |
| `tests/commands/{index,worktree}.spec.ts` | `tests/host/commands/{同名}`（2 项） |
| `tests/routes/index.spec.ts` | `tests/host/routes/index.spec.ts`（1 项） |
| `tests/tools/{index,output-schema,worktree-create,worktree-list,worktree-status}.spec.ts` | `tests/host/tools/{同名}`（5 项） |

恒等 68 项（位置未改）：`src/client/**` 28、`src/shared/**` 3、`src/index.ts`、`src/version.ts`、`tests/client/**` 18、`tests/shared/**` 1、`tests/stubs/**` 3、`tests/{locale-meta,select-css,version}.spec.ts`、包根元文件 10（含删除的 `.gitignore`）。

## 2. 改动面与引用同步

`git diff --cached HEAD -M --shortstat`：57 个文件、165 insertions / 164 deletions（50 rename + 1 delete + 6 内容修改，含共享库 README 的 3 行）。`git diff --cached HEAD -M --summary`：50 条 `rename`（相似度 92%–99%）+ 1 条 `delete mode 100644 packages/dsh-git-worktree/.gitignore`，无「删除后新建同路径」。

相对说明符与标签重写（脚本按「旧 importer 目录解析旧目标 → 查 PathMap → 从新 importer 目录重算相对路径」执行，`old→new` 逐条落盘 `/tmp/rewrite-gitworktree.log`）：改动 38 个文件（37 个 moved + `src/index.ts`），共 150 行 = 相对说明符 112 处 + `@module` 36 处 + 注释内仓根路径 2 处。

| 位置 | 改动 |
| --- | --- |
| `src/index.ts` | 10 条 Node 面说明符改 `./host/...`（9 条 import + `export { Config } from './host/behaviors/config.ts'`）；`:87` 注释仓根路径改 `packages/dsh-git-worktree/src/host/behaviors/lookup-service.ts:94-96`（原行号后缀 `114-116` 越界：该文件 101 行，实读 `:94` 起为该 catch 归一的三行块，按需求 4.1「路径指向真实位置」校准） |
| `src/host/behaviors/*`（12） | 面根 8 文件的 `../shared/*` → `../../shared/*`；`core/` 拍平 4 文件的 `../shared/*` → `../../shared/*`、`./worktree-list.ts` 保持；`manager.ts` 的 `./core/*` → `./*`（拍平）；`@module` 改 `dsh-git-worktree/host/behaviors/<模块>` |
| `src/host/commands/*`（2） | `../behaviors/*` → `../behaviors/*`（同深度）、`./worktree.ts` 不变；面根 `index.ts` 标签 `dsh-git-worktree/host/commands`（省略尾段） |
| `src/host/routes/*`（9） | 面内 `./shared/route-face.ts` → `./route-face.ts`（拍平）；`../shared/protocol.ts` → `../../shared/protocol.ts`；`../behaviors/*` → `../behaviors/*`；`route-face.ts` 的 `../../behaviors/manager.ts` 与 `../../shared/protocol.ts` 保持不变（拍平后同深度）；面根 `index.ts` 标签 `dsh-git-worktree/host/routes` |
| `src/host/tools/*`（6） | 面内 `./shared/resolve-cwd.ts`/`./shared/tool-context.ts` → `./resolve-cwd.ts`/`./tool-context.ts`（拍平）；`../behaviors/*` 保持；面根 `index.ts` 标签 `dsh-git-worktree/host/tools` |
| `tests/locale-meta.spec.ts`（恒等） | 内含 `./locale/*.json` glob 串与 `new URL(relativePath, import.meta.url)` 运行时拼接，非模块说明符且位置未变，未改 |
| `src/shared/config.ts:9` | 仅注释仓根路径改 `packages/dsh-git-worktree/src/host/behaviors/manager.ts`（恒等面仅注释文本，需求 4.1 允许） |
| `tests/host/**`（21） | `../../src/<面>/x` → `../../../src/host/<面>/x`；恒等目标按新深度重算（`../../src/index.ts` → `../../../src/index.ts`、`../../src/shared/*` → `../../../src/shared/*`）；`@module` 改 `dsh-git-worktree/tests/host/<面>/<模块>`（7 个原本有标签的文件；其余 14 个原本无 `@module` 的不新增） |

`@module` 复核：`src/host/**` 29 条（面根 `index.ts` 3 条省略尾段）全部等于按新路径派生的期望值；`src/client/**` 23 条、`src/shared/**` 3 条、`src/index.ts`、`src/version.ts` 与 `tests/client/**` 1 条保持迁移前形态（`tests/stubs/**` 无 `@module` 标签，需求 4.9）。

逐文件内容核对：对 50 个 moved 文件做「相对说明符解析后归一 + `@module` 归一」比对，49 个文件归一化后与 HEAD 版本逐行相同；余 1 个（`src/host/routes/remove.ts`）差异为 `../../shared/protocol.ts` 变长触发的 `oxfmt` 导入换行（原单行 import 拆为多行），无内容改动。

## 3. 批内验证命令与 RC

| 命令 / 检查 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-git-worktree typecheck` | 0 | 通过（`/tmp/tc-gw.log`） |
| `pnpm -C packages/dsh-git-worktree test --maxWorkers=1` | 0 | `Test Files 42 passed (42)`、`Tests 894 passed (894)`，与基线 42/894 一致（`/tmp/test-gw.log`） |
| `node scripts/check-repo.mjs` | 1 | 合计 117 处（`R-1-CM-TEST-1` 55、`R-1-CM-NAME-6` 51、`R-1-HS-CFG-1` 4、`R-1-CM-NAME-5` 3、`R-2-CM-PKG-1` 2、`R-2-CM-PKG-2` 2），`grep 'dsh-git-worktree'` **0**；余量全部属未迁包 `dsh-cost-panel`、`dsh-prompt-hub`（`/tmp/repo-gw2.log`） |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`（`/tmp/std-gw2.log`） |
| `pnpm fmt:check` | 0 | 758 文件全部合规（`/tmp/fmt-gw3.log`）；首跑 2 处红：本批 `src/host/routes/remove.ts`（导入因路径变长需换行）与 `packages/dsh-plugin-shared/README.md`（同表列宽），仅对这 2 个本批已改文件跑 `oxfmt --write` 收口，未动他文件 |
| 8 包相对说明符只读解析扫描 | — | 493 文件、1961 条相对说明符（`from`/`import`/`import()`/`vi.mock`/`require`/`new URL`），未解析 **1** 条 = `dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（构建期资产目录，批次 2 已登记例外）；本包 85 文件 / 281 条 / 未解析 **0**（`/tmp/scan-gw3.log`）。另 2 条正则命中落在注释文本（`dsh-cost-panel` 的 stub 注释与 version spec 注释），非模块说明符，未计入 |
| `new URL(..., import.meta.url)` | — | 本包静态首参 2 条：`tests/version.spec.ts -> ../package.json`、`tests/select-css.spec.ts -> ../src/client/components/panels/worktree-panel.module.css`，均命中；`tests/locale-meta.spec.ts` 的 `new URL(relativePath, ...)` 为运行时拼接（catalog 目录同目录命中） |
| `src/index.ts` 转出集合比对 | — | 导出名集合 `name,inject,apply,Config` + 类型 `WorktreeMessageSource` 与基线逐项相同；`Config` 说明符由 `./behaviors/config.ts` 改为 `./host/behaviors/config.ts`，语义不变 |
| 旧 Node 面路径残留扫描（全库 tracked；排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`） | — | 形态 ① 旧面目录 `dsh-git-worktree/(src|tests)/(behaviors|tools|commands|routes)/`、② 面内二级目录 `.../(behaviors|tools|commands|routes)/(core|shared)/`：活面 **0** 命中；冻结/历史例外单列 40 处（`.kiro/**` 32、`docs/plans/**` 5、`docs/todo/**` 3），按需求 4.8 未改 |
| 目录枚举与深度 | — | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ commands/ routes/ tools/`（根文件 0、无 `index.ts`）；`src/host/behaviors/` 12 文件、`commands/` 2、`routes/` 9、`tools/` 6，面内子目录 0；`tests/` 顶层 `client/ locale-meta.spec.ts host/ select-css.spec.ts shared/ stubs/ version.spec.ts`；`tests/host/behaviors/` 13、`commands/` 2、`routes/` 1、`tools/` 5，面内子目录 0；旧面目录已 `rmdir` 清除；Node 面文件最大深度 6（≤6） |
| `git diff --cached HEAD -M --summary` | 0 | 50 条 `rename`（92%–99%）+ 1 条 `.gitignore` 删除，无删除后重建（需求 1.4） |
| `git check-ignore -v --no-index` | 0 | `packages/dsh-git-worktree/node_modules/x` → `.gitignore:3`；`lib/x` → `:5`；`x.tsbuildinfo` → `:9`；`.DS_Store` → `:29`（4/4 仍被根 `.gitignore` 忽略；需求 5.2） |
| 生成目录混入检查 | — | `git ls-files packages/dsh-git-worktree/lib packages/dsh-git-worktree/node_modules` 为空；包内已跟踪 117 个文件（迁移前 118，差值为删除的 `.gitignore`）；新增行 `TODO\|FIXME\|TBD` 0 处 |

## 4. 活文档同步与路径/行号核对

| 文档 | 改动与实读核对 |
| --- | --- |
| `packages/dsh-plugin-shared/README.md:62,64,65` | 本包 3 条路径改 `packages/dsh-git-worktree/src/host/routes/route-face.ts`（2 处）、`src/host/behaviors/manager.ts`（1 处）；同表 `packages/*/src/routes/shared/route-face.ts` 等通配条目（`:60,61,63`）仍覆盖未迁包，未改；`git diff -w` 仅这 3 行（列宽由 `oxfmt` 对齐） |
| `docs/limits/git-worktree.md:16` | `src/behaviors/manager.ts` → `src/host/behaviors/manager.ts`（该行列 `.gitignore` 规则与已追踪探测的模块常量出处）；文件其余 46 行、版本号与限制描述文本未改（`git diff` 仅 1 行） |
| `docs/standards/2-common-能力降级.md:73` | `git-worktree-sessions`：代码位置改 `src/index.ts:80,94,159,167` + `src/host/behaviors/lookup-service.ts:60,82` + `src/host/tools/resolve-cwd.ts:13`（实读各行为 `ctx.get('sessions')` 读取点，共 7 处与条目声明数一致；原 `:146,160,210,220/:78,100` 属存量漂移，其中 210/220 超出 205 行的 `src/index.ts`）；用例路径改 `tests/host/behaviors/lookup-service.spec.ts`（存在） |
| `docs/standards/2-common-能力降级.md:74` | `git-worktree-agents`：代码位置改 `src/index.ts:97,179`（实读均为 `ctx.get('agents')`）；用例路径改 `tests/host/behaviors/index.spec.ts` |
| `docs/standards/2-common-能力降级.md:75,76` | `git-worktree-workspace-registry`：`src/host/behaviors/workspace.ts:62`（实读 `ctx.get('workspaceRegistry')`，原 `:92` 为存量漂移）、用例 `tests/host/behaviors/workspace.spec.ts`；`git-worktree-subprocess`：`src/host/behaviors/git.ts:44`（实读 `ctx.get('subprocess')`）、用例 `tests/host/behaviors/git.spec.ts` |
| `docs/standards/2-common-能力降级.md:77,78` | 恒等 `client/` 面两行：`git-worktree-ui-workspace` 行号 `:266,554` → `:196,430`、`git-worktree-open-in-editor-menu` 行号 `:460` → `:345`（实读均为对应 `ctx.get?.('uiWorkspace')` / `ctx.get?.('openInEditorMenu')`；`:554` 原越界，`client/index.ts` 现 490 行）；用例路径为恒等 `tests/client/**`，未改 |
| `docs/standards/1-common-规则集承载.md:75` | `packages/dsh-git-worktree/src/behaviors/manager.ts:91` → `src/host/behaviors/manager.ts:59`；实读 `:59` = `if (/[\u0000-\u0020~^:?*[\]]/u.test(name)) return false`（`isValidRefName` 内，原 `:91` 为存量漂移） |
| `docs/standards/2-client-配置页形态.md` | 本包引用仅设计稿文件名（`09-git-worktree.html`）与一条 grep 命令，无 Node 面源码路径，未改 |
| `packages/dsh-git-worktree/cordis.patch.yml`、根 `README.md` | `cordis.patch.yml` 仅包名/profile 行、无源码路径；根 README 仅提及插件名；均未改 |
| `packages/dsh-git-worktree/README.md` | 无 `src/{behaviors,tools,commands,routes}/` 旧 Node 面路径，未改；文中 5 行 7 处 `src/host/*`、`tests/host/*` 为更早布局（该目录在本批起点即不存在，`git ls-files` 无 `src/host`），属迁移前存量文档漂移，按不猜映射原则未动，记入 CONCERNS |

## 5. 边界与提交状态

- 未创建提交；50 条改名、`.gitignore` 删除与 6 个文件的内容改动已 `git add` 暂存（包内 2 + 文档 4），供父控制器裁决。
- `git status --porcelain` 本批条目：`D` 1（`packages/dsh-git-worktree/.gitignore`）、`RM`/`R` 50（改名带内容改动）、`M` 6（`packages/dsh-git-worktree/src/index.ts`、`src/shared/config.ts`（1 行注释路径）、`packages/dsh-plugin-shared/README.md`、`docs/limits/git-worktree.md`、`docs/standards/1-common-规则集承载.md`、`docs/standards/2-common-能力降级.md`），另有非本批、预存的 ` M .kiro/steering/roadmap.md` 与待落盘的 `impl-4.2.md`、本证据文档。
- 未改规则面：`scripts/**`、`AGENTS.md`、`docs/standards` 条款语义与他包条目、`docs/门禁规范.md`、`docs/规范维护.md` 均未动；`package.json`、`tsconfig*.json`、`vitest.config.ts`、`tsdown.config.ts`、锁文件未动（6.3/7.4）。
- 未改冻结面：`src/client/**`、`src/shared/**` 结构/逻辑（`src/shared/config.ts:9` 仅 1 行注释路径文本，属需求 4.1 允许的同步）、`tests/stubs/**`、共享库源码、`docs/plans/**`、`docs/todo/**`、既有 spec 产物、版本与 lockstep 文件均未动。
- 未暴露规则判据缺口：`R-2-CM-PKG-7` 已由上游修复（`7a5b7306`/`8602ada3`、`8a9b80eb`/`155db2b5`），本包面根零动作助手（`tools/index.ts`、`routes/index.ts`、`commands/index.ts` 为动作面清单）未触发清单缺失；本批未改判据、未改代码形态规避。
- 原始命令输出：`/tmp/pathmap-gitworktree.log` 与 `.json`（PathMap）、`/tmp/rewrite-gitworktree.log`（150 处旧→新）、`/tmp/tc-gw.log`、`/tmp/test-gw.log`、`/tmp/repo-gw2.log`、`/tmp/std-gw2.log`、`/tmp/fmt-gw.log`+`/tmp/fmt-gw3.log`、`/tmp/scan-gw3.log`、`/tmp/compare-moved.py` 输出；均未入库。

退出码：0
