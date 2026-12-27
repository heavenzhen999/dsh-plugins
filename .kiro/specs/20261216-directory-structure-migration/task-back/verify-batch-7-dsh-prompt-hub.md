RC=0；本包迁移与全部批内验证通过：typecheck RC=0、test 23 文件 / 565 用例与基线一致、`check-repo` 本包命中 0（余 100 处全属未迁包 `dsh-cost-panel`）、8 包 2055 条相对说明符本包未解析 0（既有例外 2 条）、`src/index.ts` 转出集合不变、旧 Node 面路径活引用 0（冻结/历史例外 27 处）、目录枚举与深度 ≤6 达标、包级 `.gitignore` 删除后根覆盖 4/4、`check-standards` RC=0、`fmt:check` RC=0；初判的 `R-2-CM-PKG-7` 装配工厂误报已由上游规则修复（`c01e075e` 判据 + `c0d1d5fb` 设计同步，均在本批 HEAD 祖先内），复跑后全库该条 0 命中；未创建提交

# 批次 7 批内验证证据 · dsh-prompt-hub（任务 5.1）

- 采集时间：2026-12-18 02:28–02:37（迁移与首轮验证）、02:43–02:53（规则修复后复核）+0800（Asia/Shanghai）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`c0d1d5fb`（`docs(20261216-directory-structure-rules): 补充 PKG-7 装配工厂形态说明`，父提交 `c01e075e fix(20261216-directory-structure-rules): 装配工厂不按路由动作定义计数`）；迁移起点 HEAD 为 `ae65f474`（`feat(20261216-directory-structure-migration): 迁移 dsh-git-worktree 批次`），上游两条规则提交在本批复核期间进入本分支，本批迁移改动未重做、已 `git add` 暂存，未提交
- 任务边界：仅迁移 `packages/dsh-prompt-hub` 的 Node 面（整面迁入 + `src/routes/shared/` 拍平）、同步本包活路径引用、删除本包级 `.gitignore`；未改 `tasks.md`、未创建提交、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动、未改规则面 `scripts/**` 与冻结面
- 基线对照：`task-back/verify-baseline.md` §2 `dsh-prompt-hub` typecheck RC 0、测试 23 文件 / 565 用例；§3 `src/index.ts` L15 `export { Config } from './behaviors/config.ts'`，导出名集合 `name`、`inject`、`apply`、`Config`；§6 本包 src 二级目录 1 个（`src/routes/shared/`，2 文件）、tests 无二级目录；迁移前核对 `git diff ae65f474 HEAD -- packages/dsh-prompt-hub` 为空，基线与本批起点同一代码状态

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-prompt-hub` 的 70 个已跟踪文件中 `src/**`、`tests/**` 共 36 个（迁移后包内 69，差值为删除的 `.gitignore`），按实际面生成：`src/{behaviors,routes}/**` → `src/host/{面}/**`，`tests/{behaviors,routes}/**` → `tests/host/{面}/**`，`routes/shared/` 段剥除（拍平），其余恒等。本包无 `tools`、`commands` 面，`tests` 侧无二级目录。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 12/12 存在（`git ls-files` 枚举后逐项 `Path.exists`） |
| newPath 互不重复 | 12 个 newPath 去重后仍 12 个（无重复；迁移后复跑仍 0 重复） |
| 拍平目标冲突 | 无：`src/routes/shared/{prompt-face,route-face}.ts` → `src/host/routes/{同名}` 位置迁移前均不存在，未覆盖任何文件 |
| newPath 迁移后存在 | 12/12 存在；moved 旧路径 12/12 已移除（坏项 0） |
| 恒等面未被映射改写 | 58/58 identity 不在 PathMap 中且迁移后位置未变（坏项 0；其中 `.gitignore` 按需求 5.1 删除，位置未迁移） |
| 恒等面分布 | `src/client` 22、`src/shared` 4、`src/index.ts`+`src/version.ts` 2、`tests/client` 15、`tests/shared` 1、`tests/stubs` 1、`tests/` 根级 spec 3（`faces-layout`、`locale-meta`、`version`）、包根元文件 10（README、`cordis.patch.yml`、`locale/{en,zh}.json`、`package.json`、`tsconfig{,.build}.json`、`tsdown.config.ts`、`vitest.config.ts`、`.gitignore`） |
| 拍平文件数 | `src/routes/shared/` 2 个（与基线 §6 的 prompt-hub 计数一致） |

moved 映射（12 项，均 `git mv` 保留改名历史）：

| oldPath（相对包） | newPath（相对包） |
| --- | --- |
| `src/behaviors/{config,prompt-service,store}.ts` | `src/host/behaviors/{同名}`（3 项） |
| `src/routes/{index,prompt-item,prompts}.ts` | `src/host/routes/{同名}`（3 项） |
| `src/routes/shared/{prompt-face,route-face}.ts` | `src/host/routes/{同名}`（2 项，拍平） |
| `tests/behaviors/{config,prompt-service,store}.spec.ts` | `tests/host/behaviors/{同名}`（3 项） |
| `tests/routes/prompts.spec.ts` | `tests/host/routes/prompts.spec.ts`（1 项） |

恒等 58 项（位置未改）：`src/client/**` 22、`src/shared/**` 4、`src/index.ts`、`src/version.ts`、`tests/client/**` 15、`tests/shared/**` 1、`tests/stubs/**` 1、`tests/{faces-layout,locale-meta,version}.spec.ts`、包根元文件 10（含删除的 `.gitignore`）。

## 2. 改动面与引用同步

`git diff --cached HEAD -M --shortstat`：17 个文件、73 insertions / 69 deletions（12 rename + 1 delete + 4 内容修改）。`git diff --cached HEAD -M --summary`：12 条 `rename`（相似度 83%–99%）+ 1 条 `delete mode 100644 packages/dsh-prompt-hub/.gitignore`，无「删除后重建同路径」。

相对说明符重写脚本按「旧 importer 目录解析旧目标 → 查 PathMap → 从新 importer 目录重算相对路径」执行，`old→new` 逐条落盘 `/tmp/rewrite-ph.log`：moved 文件 29 处 + `src/index.ts` 5 处 = **34 处**（含 `tests/host/routes/prompts.spec.ts:324` 的 `import()` 动态说明符），另 `@module` 9 处、注释内路径 4 处、测试内路径常量/深度 7 处。

| 位置 | 改动 |
| --- | --- |
| `src/index.ts` | 5 条说明符改 `./host/...`（`./host/behaviors/{prompt-service,store,config}.ts`、`./host/routes/index.ts`、`./host/routes/route-face.ts`）；导出集合 `name,inject,apply,Config` 与基线逐项相同，无新增/删除导出 |
| `src/host/behaviors/*`（3） | `../shared/*` → `../../shared/*`（面变深一层）；`./store.ts` 保持；`@module` 改 `dsh-prompt-hub/host/behaviors/<模块>` |
| `src/host/routes/*`（5） | 面根 `index.ts` 的 `./shared/prompt-face.ts` → `./prompt-face.ts`、`@module dsh-prompt-hub/host/routes`（省略尾段）；`prompt-item.ts`/`prompts.ts` 的 `./shared/{route-face,prompt-face}.ts` → `./{...}.ts`、`../shared/protocol.ts` → `../../shared/protocol.ts`；拍平的 `prompt-face.ts` 的 `../../behaviors/*` → `../behaviors/*`、`../../shared/*` 与 `./route-face.ts` 保持（拍平后同深度） |
| `src/host/routes/prompt-face.ts:13,19` | 注释内仓根路径 `packages/dsh-prompt-hub/src/routes/index.ts` → `…/src/host/routes/index.ts`、`src/routes/shared/route-face.ts` → `src/host/routes/route-face.ts` |
| `tests/host/behaviors/*`（3） | `../../src/**` → `../../../src/**`，moved 目标换 `src/host/**`、恒等目标（`src/index.ts`、`src/shared/*`）按新深度重算；`config.spec.ts`/`prompt-service.spec.ts` 的 `PKG_ROOT` 加一层 `..`，`SCHEMA_FACE`/`SERVICE_SOURCE` 路径段改 `src/host/...` |
| `tests/host/routes/prompts.spec.ts` | 6 条说明符（含 `import()`）改 `../../../src/host/...`；`pkgRoot`/`routesDir` 各加一层 `..`；头部注释 `tests/routes/...` → `tests/host/routes/...`、`@module` 改 `dsh-prompt-hub/tests/host/routes/prompts.spec` |
| `tests/host/routes/prompts.spec.ts:322-352` | 两处**布局断言**随拍平改写（唯一非纯路径改动，见下）：①「清单导入集合 = 动作文件集合」原先靠 `shared/` 子目录过滤助手，拍平后改用 `FACE_HELPERS = ['prompt-face.ts','route-face.ts']` 按名过滤（两侧同源）；②「`routes/shared/` 不建 index.ts」改为「`host/routes/` 面内平铺不建 barrel」——断言 `route-face.ts` 落面根且面内子目录数为 0（同一条 `R-1-CM-NAME-5` 取证，判据对象从子目录改为面内平铺） |
| `tests/faces-layout.spec.ts:111` | 注释 `src/behaviors/config.ts` → `src/host/behaviors/config.ts`（恒等文件仅注释路径文本，需求 4.1 允许） |
| `packages/dsh-plugin-shared/README.md:52,65,69,70,108` | 本包 5 条路径 `packages/dsh-prompt-hub/src/behaviors/store.ts` → `…/src/host/behaviors/store.ts`；同行的 cost-panel 条目与 `packages/*/src/routes/shared/route-face.ts`、`packages/*/src/routes/**` 等通配条目（`:60,61,63`）仍覆盖未迁包，未改 |
| `packages/dsh-prompt-hub/README.md:32` | `src/routes/` → `src/host/routes/`、`src/behaviors/` → `src/host/behaviors/`；其余 47 行未动（`git diff` 仅 1 行） |
| `packages/dsh-plugin-shared/README.md` 表列宽、`tests/host/behaviors/prompt-service.spec.ts` 导入换行 | `pnpm fmt:check` 首跑 2 处红（本批已改文件：同表列宽因路径变长、import 行超宽），仅对这 2 个文件跑 `oxfmt --write` 收口，未动他文件 |

`@module` 复核：`src/host/**` 8 条 = `<包名>/host/<面>/<模块>`（面根 `index.ts` 省略尾段）；`tests/host/**` 1 条 = `<包名>/tests/host/routes/prompts.spec`；`src/client/**` 22 条、`src/shared/**` 4 条、`src/index.ts`、`src/version.ts` 与 `tests/client/**` 标签保持迁移前形态（`tests/stubs/**` 无标签，需求 4.9）。

逐文件内容核对：对 12 个 moved 文件做「相对说明符解析后归一 + `@module` 归一」比对，11 个归一化后与 HEAD 版本逐行相同；余 2 个差异均为路径同步的必然结果——`tests/host/behaviors/prompt-service.spec.ts` 为 `oxfmt` 导入换行（路径变长触发），`tests/host/routes/prompts.spec.ts` 为上述两处布局断言改写；无逻辑改动。

## 3. 批内验证命令与 RC（含规则修复后复跑）

| 命令 / 检查 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | 通过（`/tmp/tc-ph.log`、复跑 `/tmp/tc-ph3.log`） |
| `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | 0 | `Test Files 23 passed (23)`、`Tests 565 passed (565)`，与基线 23/565 一致（`/tmp/test-ph.log`、格式化收口后 `/tmp/test-ph2.log`、规则修复后 `/tmp/test-ph3.log` 同读数） |
| `node scripts/check-repo.mjs` | 1 | 合计 100 处，**`grep 'packages/dsh-prompt-hub/'` = 0**；100 处全部属未迁包 `dsh-cost-panel`（`R-1-CM-TEST-1` 51、`R-1-CM-NAME-6` 43、`R-1-HS-CFG-1` 2、`R-1-CM-NAME-5` 2、`R-2-CM-PKG-1` 1、`R-2-CM-PKG-2` 1），其中 `R-2-CM-PKG-7` 全库 **0**（`/tmp/repo-ph2.log`） |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`（`/tmp/std-ph.log`、`/tmp/std-ph3.log`） |
| `pnpm fmt:check` | 0 | 758 文件全部合规（`/tmp/fmt-ph2.log`、`/tmp/fmt-ph3.log`）；首跑 2 处红（见 §2 末行），收口后全绿 |
| 8 包相对说明符只读解析扫描 | — | 633 文件、2055 条相对说明符（`from`/`import()`/`vi.mock`/`require`/`new URL`），未解析 **2** 条均为既有例外：`dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（构建期资产目录，批次 2 已登记）、`dsh-cost-panel/tests/stubs/ui-primitives.ts -> ./icons/index.tsx`（未迁包存量）；本包 56 文件 / 162 条 / 未解析 **0**（`/tmp/scan-imports.mjs`） |
| `new URL(..., import.meta.url)` | — | 本包 2 条静态首参均在恒等 `tests/` 根：`tests/version.spec.ts -> ../package.json`、`tests/locale-meta.spec.ts -> ../locale/<file>`（运行时拼接），位置未变、未改 |
| `src/index.ts` 转出集合比对 | — | 导出名 `name,inject,apply,Config` 与基线逐项相同；`Config` 说明符由 `./behaviors/config.ts` 改为 `./host/behaviors/config.ts`，语义不变 |
| 旧 Node 面路径残留扫描（全库 tracked；排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`） | — | 形态 ① `dsh-prompt-hub/(src|tests)/(behaviors|routes)/`、② 包内相对形态 `src/(behaviors|routes)/`、`tests/(behaviors|routes)/`、`routes/shared/`：**活引用 0**；单列冻结/历史例外 27 处——`.kiro/**` 21、`docs/plans/**` 4、`docs/todo/**` 1、`docs/standards/2-common-跨包共享与复制.md:28` 的 2026-12-01 带日期负例复验记录 1，按需求 4.8 未改 |
| 目录枚举与深度 | — | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ routes/`（根文件 0、无 `index.ts`）；`src/host/behaviors/` 3 文件、`routes/` 5 文件，面内子目录 0；`tests/` 顶层 `client/ faces-layout.spec.ts locale-meta.spec.ts host/ shared/ stubs/ version.spec.ts`；`tests/host/behaviors/` 3、`routes/` 1，面内子目录 0；旧面目录已清除；Node 面文件仓库相对路径 6 段（≤6） |
| PathMap 后置校验（迁移后复跑） | 0 | newPath 12/12 存在、oldPath 12/12 已移除、newPath 无重复、恒等 58/58 位置未变（`.gitignore` 已删除），坏项 0（`/tmp/postcheck-ph.py`） |
| `git diff --cached HEAD -M --summary` | 0 | 12 条 `rename`（83%–99%）+ 1 条 `.gitignore` 删除，无删除后重建（需求 1.4） |
| `git check-ignore -v --no-index` | 0 | `packages/dsh-prompt-hub/node_modules/x` → `.gitignore:3`；`lib/x` → `:5`；`x.tsbuildinfo` → `:9`；`.DS_Store` → `:29`（4/4 仍被根 `.gitignore` 忽略；需求 5.2） |
| 生成目录混入检查 | — | `git ls-files packages/dsh-prompt-hub/lib packages/dsh-prompt-hub/node_modules` 为空；包内已跟踪 69 个文件（迁移前 70，差值为删除的 `.gitignore`）；改动文件内 `TODO\|FIXME\|TBD` 0 处 |

## 4. 活文档同步与路径/行号核对

| 文档 | 改动与实读核对 |
| --- | --- |
| `packages/dsh-plugin-shared/README.md:52,65,69,70,108` | 本包 5 条路径改 `packages/dsh-prompt-hub/src/host/behaviors/store.ts`；实读该文件存在且导出/使用 `AtomicWriteError`（`:9`）、`DSH_HOME_DIR_NAME`（`:10`）、`DSH_HOME_ENV`（`:11`）、`resolveDshHome`（`:12`）、`writeFileAtomic`（`:13`），与 5 行声明一致；`git diff -w` 仅这 5 行（列宽由 `oxfmt` 对齐） |
| `packages/dsh-prompt-hub/README.md:32` | 结构行两处路径改 `src/host/routes/`、`src/host/behaviors/`；实读 `src/host/routes/index.ts`（面清单）、`src/host/behaviors/store.ts`（词库持久化）存在 |
| `docs/limits/prompt-hub.md` | 全文无 `src/`、`tests/` 路径（仅 `~/.dsh/prompt-hub/prompts.json` 数据路径、`cordis.patch.yml` 与 profile id），无需改、未改（版本号与限制描述文本不变） |
| `docs/standards/2-common-能力降级.md` | 无本包条目（`grep 'prompt-hub'` 0 命中），未改 |
| `docs/standards/1-common-规则集承载.md:89` | 本包位置 `dsh-prompt-hub/src/client/behaviors/panel-state.ts:108`：路径为**恒等 client 面**（未迁移）；实读该行现为空行，同类 `[...coll]` 现位于 `:79`（监听器遍历）与 `:111`（`[...tags, tag]`），属迁移前存量漂移（该文件未被本批触碰）。该行是 2026-12-01 带日期反查记录，原文行号是当时终态重跑的读数，改动会篡改历史读数且无法判定记录指哪一处，故按「不猜」未改，记入 CONCERNS |
| `docs/standards/1-common-规则集承载.md:140` | 本包位置为 `packages/*/src/client/contracts/css-modules.d.ts` 的 `:12:3`：路径为恒等 client 面；实读 `src/client/contracts/css-modules.d.ts` 共 11 行、`export default classes` 在 `:8`（`:12` 越界），同属 2026-11-29 带日期反查记录的存量漂移，未改并记入 CONCERNS |
| `docs/standards/2-client-配置页形态.md` | 无本包引用，未改 |
| `docs/standards/2-common-跨包共享与复制.md:28,61` | `:28` 为 2026-12-01 带日期负例复验记录（`src/behaviors/probe-share.ts` 夹具，该文件本不存在），按需求 4.8 保持不动产；`:61` 为恒等 `src/client/contracts/` 路径，未改 |
| `packages/dsh-prompt-hub/cordis.patch.yml`、根 `README.md` | `cordis.patch.yml` 仅 bundle 插入行与包名、profile 命令，无源码路径；根 README 仅提及插件名；均未改 |

## 5. 规则修复复核（首轮报的 `R-2-CM-PKG-7` 装配工厂误报）

- 首轮现象：拍平后 `src/host/routes/route-face.ts` 被判「动作文件未进清单」——该文件是跨动作共用的守卫工厂 `makeGuardedRoute`，其返回字面量 `{ kind, path: spec.path, handler }`（`:108-111`）撞上判据形态 ②（对象字面量直接层同时有 `path` 与 `handler`）。迁移前该文件在 `src/routes/shared/`，被 `actionFiles()` 的 `segments[0] === 'shared'` 排除项挡在判定面外，故未触发。
- 上游处置：`c01e075e`（`fix(20261216-directory-structure-rules): 装配工厂不按路由动作定义计数`）修正 `countActionDefinitions` 的 routes 形态 ②——`path` 引用所在/外层函数形参的对象字面量（如 `{ path: spec.path, handler }`）不计作动作定义；`c0d1d5fb` 同步上游 spec design 的形态说明。两条均为本批 HEAD 的祖先，本批未改任何规则文件。
- 复跑结果：`node scripts/check-repo.mjs` 全库 100 处、`packages/dsh-prompt-hub/` **0 处**、`R-2-CM-PKG-7` **0 处**；`node scripts/check-standards.mjs` RC=0；本包 `typecheck` 与 `test`（23/565）读数不变。条款与判据的口径现已一致（面根共用助手不视为动作文件），本批无需改代码、未增删导入或导出。
- 附：`dsh-cost-panel/src/routes/shared/route-face.ts` 无 `path`+`handler` 装配层，批次 8 不受该形态影响。

## 6. 边界与提交状态

- 未创建提交；12 条改名、`.gitignore` 删除与内容改动已 `git add` 暂存（包内 15 + 文档 1），供父控制器裁决。
- `git status --porcelain` 本批条目：`D` 1（`packages/dsh-prompt-hub/.gitignore`）、`R` 12、`M` 4（`src/index.ts`、`tests/faces-layout.spec.ts`、`packages/dsh-prompt-hub/README.md`、`packages/dsh-plugin-shared/README.md`），另有非本批、预存的 ` M .kiro/steering/roadmap.md` 与待落盘的 `impl-5.1.md`、本证据文档。
- 未改规则面：`scripts/**`（上游两条规则提交由父控制器带入，非本批改动）、`AGENTS.md`、`docs/standards` 条款语义与他包条目、`docs/门禁规范.md`、`docs/规范维护.md` 均未动；`package.json`、`tsconfig*.json`、`vitest.config.ts`、`tsdown.config.ts`、锁文件未动（6.3/7.4）。
- 未改冻结面：`src/client/**`、`src/shared/**` 结构/逻辑（本包恒等面零内容改动）、`tests/stubs/**`、共享库源码、`docs/plans/**`、`docs/todo/**`、既有 spec 产物、版本与 lockstep 文件均未动。
- 原始命令输出（未入库）：`/tmp/pathmap-ph.json`、`/tmp/rewrite-ph.log`（moved 侧 29 处旧→新）、`/tmp/tc-ph.log`+`/tmp/tc-ph3.log`、`/tmp/test-ph.log`+`/tmp/test-ph2.log`+`/tmp/test-ph3.log`、`/tmp/repo-ph.log`+`/tmp/repo-ph2.log`、`/tmp/std-ph.log`+`/tmp/std-ph3.log`、`/tmp/fmt-ph*.log`、`/tmp/scan-imports.mjs`、`/tmp/postcheck-ph.py`、`/tmp/diag-face.mjs`。

退出码：0
