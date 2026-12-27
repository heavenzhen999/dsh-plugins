RC=0（第 1 轮评审整改后复跑）；本包迁移与全部批内验证通过：typecheck RC=0、test 84 文件 / 1869 用例与基线一致、`check-repo` 全库零违规（本包命中 0，此前跨包残留的 1 处旧路径注释已同批修复）、8 包 1961 条相对说明符未解析 2（均为既有例外，本包 813 条 / 未解析 1 为冻结 `tests/stubs` 存量）、`src/index.ts` 转出集合不变、旧 Node 面路径活引用 0（冻结/历史例外 192 处单列）、目录枚举与深度 ≤6 达标、包级 `.gitignore` 删除后根覆盖 4/4、`check-standards` RC=0、`fmt:check` RC=0（758 文件）；未创建提交

# 批次 8 批内验证证据 · dsh-cost-panel（任务 5.2）

- 采集时间：2026-12-18 02:52–03:35 +0800（Asia/Shanghai），其中 03:23–03:35 为第 1 轮评审整改后复跑
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`a70d997d`（`feat(20261216-directory-structure-migration): 迁移 dsh-prompt-hub 批次`），迁移起点与本批验证均为同一 HEAD，本批改动全部在工作区/暂存区，未提交
- 任务边界：仅迁移 `packages/dsh-cost-panel` 的 Node 面（整面迁入 + 4 个 src 二级目录、3 个 tests 二级目录拍平）、同步本包活路径引用与三份标准文档本包条目、删除本包级 `.gitignore`；未改 `tasks.md`、未创建提交、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动、未改规则面与冻结面结构
- 基线对照：`task-back/verify-baseline.md` §2 `dsh-cost-panel` typecheck RC 0、测试 84 文件 / 1869 用例；§3 导出集合值 `name`、`inject`、`apply`、`Config` + 类型 `ConfigValues`；§6 本包 src 二级目录 18 文件（`behaviors/balance/` 10、`behaviors/usage/` 4、`routes/shared/` 3、`tools/shared/` 1）、tests 二级目录 9 文件（`behaviors/balance/` 5、`behaviors/usage/` 3、`routes/shared/` 1）

## 1. PathMap 生成与校验

PathMap 由迁移前 `git ls-files packages/dsh-cost-panel` 的 181 个已跟踪文件枚举生成：`src/**`、`tests/**` 共 137 个，其中 94 个 moved、43 个恒等；包根元文件 10、`locale/` 2 恒等。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 94/94 存在 |
| newPath 互不重复 | 94 个 newPath 去重后仍 94（0 重复；迁移后复跑同） |
| 拍平目标冲突 | **无**：27 个拍平目标位置迁移前均不存在同名文件，未覆盖任何文件（`src/behaviors/balance/`、`src/behaviors/usage/`、`src/routes/shared/`、`src/tools/shared/` 与 `tests/behaviors/{balance,usage}/`、`tests/routes/shared/` 内文件名与面根既有文件无交集） |
| newPath 拍平后文件名 | 94/94 与 oldPath basename 相同（拍平不改名） |
| 恒等面未被映射改写位置 | 87/87 identity 不在映射中；迁移后 86 个位置未变（`.gitignore` 按需求 5.1 删除） |
| newPath 迁移后存在 | 94/94 存在；moved 旧路径 94/94 已移除；坏项 0 |
| 恒等面分布 | `src/client` 31、`src/shared` 5、`src/index.ts`+`src/version.ts` 2、`tests/client` 28、`tests/shared` 2、`tests/stubs` 4、根级 spec 5、包根元文件 10（含删除的 `.gitignore`） |
| 拍平文件数 | 27：src 18（10+4+3+1，与基线 §6 一致）、tests 9（5+3+1） |

moved 映射（94 项，均 `git mv` 保留改名历史）：

| 分组 | oldPath（相对包） | newPath（相对包） | 数量 |
| --- | --- | --- | --- |
| 整面 | `src/behaviors/*.ts` | `src/host/behaviors/*.ts` | 14 |
| 整面 | `src/routes/*.ts` | `src/host/routes/*.ts` | 8 |
| 整面 | `src/tools/*.ts` | `src/host/tools/*.ts` | 3 |
| 拍平 | `src/behaviors/balance/*.ts` | `src/host/behaviors/*.ts` | 10 |
| 拍平 | `src/behaviors/usage/*.ts` | `src/host/behaviors/*.ts` | 4 |
| 拍平 | `src/routes/shared/*.ts` | `src/host/routes/*.ts` | 3 |
| 拍平 | `src/tools/shared/*.ts` | `src/host/tools/*.ts` | 1 |
| 整面 | `tests/behaviors/*.spec.ts` | `tests/host/behaviors/*.spec.ts` | 26 |
| 整面 | `tests/routes/*.spec.ts(x)` | `tests/host/routes/*.spec.ts(x)` | 14 |
| 整面 | `tests/tools/*.spec.ts` | `tests/host/tools/*.spec.ts` | 2 |
| 拍平 | `tests/behaviors/balance/*.spec.ts` | `tests/host/behaviors/*.spec.ts` | 5 |
| 拍平 | `tests/behaviors/usage/*.spec.ts` | `tests/host/behaviors/*.spec.ts` | 3 |
| 拍平 | `tests/routes/shared/*.spec.ts` | `tests/host/routes/*.spec.ts` | 1 |

面级文件数（迁移后）：`src/host/behaviors` 28、`src/host/routes` 11、`src/host/tools` 4、`tests/host/behaviors` 34、`tests/host/routes` 15、`tests/host/tools` 2，与基线 §6/§5 逐面相同。

## 2. 改动面与引用同步

`git diff --cached HEAD -M --summary`：**94 条 rename**（相似度 77%–99%）+ 1 条 `delete packages/dsh-cost-panel/.gitignore`，无「删除后重建同路径」（需求 1.4）。`--shortstat`（不含当批 `task-back/**` 证据文档，整改后实测）：109 文件、570 insertions / 552 deletions（14 个内容修改文件：本包 9 + 仓库级活文档 4 + 跨包注释 1，另 94 改名 + 1 删除）；含当批 `task-back/**` 的 impl/verify/review 3 份文档的全量暂存为 112 文件 / 754 insertions / 552 deletions

重写脚本按「旧 importer 解析旧目标 → 查 PathMap → 从新 importer 重算相对路径」执行，逐条落盘 `/tmp/rewrite-cp.log`：**513 处**改写 = 389 条相对说明符 + 6 条 `new URL(..., import.meta.url)` + 4 处注释内仓/包相对路径 + 31 处裸面路径注释 + 83 条 `@module`；其中 3 处裸面注释（client 面 2 个文件）误加了 `host/` 前缀，已在整改中还原，净保留 **510 处**（见 §5）。

| 位置 | 改动 |
| --- | --- |
| `src/index.ts` | 16 条 Node 面说明符改 `./host/...`（含 `export { Config } from './host/behaviors/config.ts'`）；导出集合 `name,inject,apply,Config` + 类型 `ConfigValues` 与基线逐项相同；`./shared/types.ts` 转出保持（shared 恒等）；注释内 3 处裸面路径改 `host/behaviors/...` |
| `src/host/behaviors/*`（28） | 面变深一层：`../shared/*`→`../../shared/*`、`../index.ts` 不变；拍平的 `balance/`、`usage/` 文件改同目录相对（`./registry.ts` 等）；`@module` 全部改 `dsh-cost-panel/host/behaviors/<模块>`（28/28） |
| `src/host/routes/*`（11） | 面根 `index.ts` 的 `./shared/*` → `./*`、`@module dsh-cost-panel/host/routes`；拍平文件 `../../behaviors/*` → `../behaviors/*`、`../../shared/*` → `../../shared/*`（同深度）；`@module` 11/11 正确 |
| `src/host/tools/*`（4） | `./shared/tool-context.ts` → `./tool-context.ts`；`@module` 4/4 正确（面根 `index.ts` 省略尾段） |
| `tests/host/**`（51） | `../../src/**` → `../../../src/**` 或 `../../../src/host/**`；`new URL('…/src/**')` 4 条按新深度重算（`cost-route-pick.spec.ts`、`apply.spec.ts`、`route-store.spec.ts`、`route-model.spec.ts`）；路径常量与注释同步；`@module` 40/51 改写（余 11 个测试文件迁移前本无标签，未新增，需求 4.9 只要求既有标签带 `host/<面>` 段） |
| 恒等面 9 文件 | 仅说明符/注释路径文本：`src/index.ts`（转出说明符 1.3）、`src/shared/{config,protocol,types}.ts`（**仅注释**；`config.ts` 的 5 条 `../shared/*` 说明符一度被归一化为 `./*`，已在整改中还原为 HEAD 形态，shared 面说明符零改动）、`tests/{recovery-three-face,three-face-consistency}.spec.tsx` 与 `tests/client/components/settings/{add-instance-chain,delete-chain}.spec.tsx`（指向已迁源码的说明符）、包 `README.md`；无逻辑/结构改动（见下条归一化比对，§5 REM-3 复核） |
| `tests/tools/cost-route-pick.spec.ts` 等 8 个测试 | `oxfmt` 因拍平后说明符变短而将多行 import 合并为单行（`state.ts` 净减 5 行、`instance-item.ts` 净减 6 行），属格式化收口，内容等价（归一化比对 0 差异） |

内容等价核对：对 94 个 moved 文件与工作区改动的 9 个恒等文件做「路径 token / `@module` / 空白与逗号」归一化后逐字比对，**0 处非路径差异**；整改前被误改的 `src/client/components/panels/instance-strip-card.{tsx,module.css}` 已还原为与 HEAD 逐字相同（退出改动面）。

## 3. 批内验证命令与 RC

| 命令 / 检查 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 通过（`/tmp/tc-cp.log`；格式化收口后 `/tmp/tc-cp2.log`；整改后复跑 `/tmp/tc-cp3.log`，同读数） |
| `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` | 0 | `Test Files 84 passed (84)`、`Tests 1869 passed (1869)`，与基线 84/1869 一致（`/tmp/test-cp.log`；格式化收口后 `/tmp/test-cp2.log`；整改后复跑 `/tmp/test-cp3.log`，同读数） |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包）`，**全库零违规**；首跑 1 处 `R-1-CM-DOC-6`（`packages/dsh-git-worktree/src/host/behaviors/fork-inherit.ts:24` 注释引用本包旧路径），已按需求 4.1/8.2 同批改为 `packages/dsh-cost-panel/src/host/behaviors/usage-index.ts:358-365`，复跑 RC=0（`/tmp/repo-cp.log`、`/tmp/repo-cp2.log`；整改后 `/tmp/repo-cp5.log` 同为零违规） |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`（`/tmp/std-cp.log`；整改后 `/tmp/std-cp2.log` 同读数） |
| `pnpm fmt:check` | 0 | 758 文件全部合规（`/tmp/fmt-cp2.log`）；首跑 9 个文件红（本批已改的 8 个 + 共享库 README），仅对这 9 个文件跑 `oxfmt` 收口（`/tmp/fmt-cp.log`、`/tmp/fmt-write.log`）；整改后 `/tmp/fmt-cp4.log` 仍 758 文件全绿 |
| 8 包相对说明符只读解析扫描 | — | 580 文件、**1961** 条相对说明符（`from`/`import()`/`vi.mock`/`require`/`new URL`），未解析 **2** 均为既有例外：`dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（构建期资产目录）、`dsh-cost-panel/tests/stubs/ui-primitives.ts -> ./icons/index.tsx`（冻结 `tests/stubs` 存量，批次 7 证据已登记）；本包 166 文件 / 813 条 / 未解析 1（即上述 stubs 例外）（`/tmp/cp-scan-imports.mjs`） |
| `new URL(..., import.meta.url)` | — | 本包 17 条：moved 侧 4 条按新深度重算（见 §2）、恒等侧 13 条位置未变未改 |
| `src/index.ts` 转出集合 | — | 导出名 `name,inject,apply,Config,ConfigValues` 与基线逐项相同；说明符集合现为 `./host/behaviors/config.ts`、`./shared/types.ts` |
| 旧 Node 面路径残留扫描（全库 tracked） | — | 形态 `(packages/)?dsh-cost-panel/(src|tests)/(behaviors|routes|tools)/` 与 `packages/*/src/routes/(shared/|**)`：**活引用 0**；单列冻结/历史例外 **192** 处——`.kiro/**` 168、`docs/plans/**` 13、`docs/todo/**` 3，另活跃面 8 处全为带日期负例复验记录（`1-common-类型与依赖.md:58` 2026-11-29；`1-host-配置与设置.md:62`、`2-common-插件包骨架.md:32,131`、`2-common-能力降级.md:23,33,48`、`2-common-跨包共享与复制.md:28` 均 2026-12-01），按需求 4.8 未改（`/tmp/cp-residue2.mjs`）；整改后复跑同 0/192 |
| 目录枚举与深度 | — | `src/` 顶层仅 `client/ host/ shared/` + `index.ts version.ts`；`src/host/` 顶层仅 3 个面目录、根文件 0；`tests/` 顶层 `client/ host/ shared/ stubs/` + 5 个根级 spec；6 个面目录内子目录均为 0（仅文件），旧面目录已清除；Node 面文件仓库相对路径最深 6 段（`packages/dsh-cost-panel/src/host/behaviors/amr-config.ts`） |
| 改写级目标存在性核验 + 改写后文件复扫 | — | 对 513 处改写逐项解析目标（389 条说明符 + 6 条 URL + 4 处 PATH + 31 处 BARE + 83 条 MODULE）：整改前坏项 **5**（client 注释 3 + `instances.spec.ts:2` 一行 2 个 token，逐条见 §5）；整改后在改动面 `.ts/.tsx/.css` 复扫 **95 条**路径 token（仓相对、包相对、裸面形态，含 `src/client/**`、`src/shared/**` 与测试注释）坏项 **0**（`/tmp/cp-rewrite-targets.mjs`、`/tmp/cp-existence.mjs`） |
| PathMap 后置校验（迁移后复跑） | — | newPath 94/94 存在、oldPath 94/94 已移除、无重复、恒等 86/86 位置未变（`.gitignore` 已删除），坏项 0（`/tmp/cp-verify-struct.mjs`） |
| `git diff --cached HEAD -M --summary` | — | 94 rename（77%–99%）+ 1 delete，无删除后重建（需求 1.4） |
| `git check-ignore -v --no-index` | 0 | `node_modules/x` → `.gitignore:3`、`lib/x` → `:5`、`x.tsbuildinfo` → `:9`、`.DS_Store` → `:29`（4/4 仍被根 `.gitignore` 忽略；需求 5.2） |
| 生成目录与 TODO | — | 包内已跟踪 180 文件（迁移前 181，差值为删除的 `.gitignore`）；`lib/`、`node_modules/` 跟踪 0；改动面内 `TODO\|FIXME\|TBD` 0 |

## 4. 活文档同步与路径/行号核对

| 文档 | 改动与实读核对 |
| --- | --- |
| `docs/limits/cost-panel.md` | 16 行、仅路径文本 + 2 处行号（`state.ts:91,109`→`86,104`、`:241-249`→`236-244`）；版本标签集合（`v0.16.0`、`v0.4.0`、`v0.7.0`×5、`v0.10.0`×2、`v0.8.1`×2…）与 HEAD **逐项相同**，限制描述文本未动（`git diff` 片段比对：每条改动仅含 `host/` 前缀插入、`balance|usage|shared` 段删除与表格空白，无非路径差异；`/tmp/cp-doc-diff.mjs`） |
| 行号核对 | 本批仅 `src/host/routes/state.ts` 因拍平后 import 合并而净减 5 行（258→253）；用 difflib 对齐把该文件 11 处引用按 -5 平移，逐一实读确认平移后行与 HEAD 原行**逐字相同**（91→86 `kind: instance.kind,`、109→104 `deps.getInstanceQuota?.(instance.id),`、241–249→236–244 同）；其余 57 处引用所在文件未被格式化，行号不动 |
| 存量漂移（非本批引入，按「不猜」未改） | `:270-273,321`（state.ts 仅 253 行）、`balance-scheduler.ts:665-666,752,773`（该文件 551 行）、`instance-ops.ts:61-65`（`IGNORED_KEYS` 实读在 `:31`）、`harness-providers.ts:335`（`isInstanceDiscovered` 实读在 `:169`）、`src/client/components/settings/number-field-row.tsx`（文件已不存在）等，HEAD 同位置即不符 |
| `packages/dsh-plugin-shared/README.md` | 11 行、仅路径段（`packages/dsh-cost-panel/src/{behaviors,routes}/…` → `…/src/host/…`）+ 表格列宽对齐；通配条目 `packages/*/src/routes/shared/route-face.ts`（2 处）→ `packages/*/src/host/routes/route-face.ts`、`packages/*/src/routes/**` → `packages/*/src/host/routes/**`（该行覆盖包 cost-panel/figma/git-worktree/open-design/open-in-editor/prompt-hub 均已迁移，旧通配路径全库已不存在）；他包显式路径（`dsh-open-in-editor/src/host/routes/route-error.ts` 等）与说明未动 |
| `docs/standards/2-common-能力降级.md` | 仅降级点登记表 6 行（`:64-69`）的用例路径改 `tests/host/…`（含 `balance/`、`usage/` 拍平文件名）；`src/index.ts:194/212/…` 代码列保持（"保留行号后缀"；其实读现值为 `ctx.get` 于 `:112/122/131/139/153/206`，属迁移前既有漂移，记 CONCERNS）；同文件 `:23,33,48` 三条 2026-12-01 负例复验记录未动（4.8） |
| `docs/standards/1-common-规则集承载.md` | 2 行：`:76` 的 `dsh-cost-panel/tests/routes/instances.spec.ts`、`tests/routes/shared/instance-label.spec.ts` → `tests/host/routes/…`；`:89` 的 `tests/behaviors/route-model.spec.ts:148` → `tests/host/behaviors/route-model.spec.ts:148`（该文件未被格式化，`:148` 实读与 HEAD 同）；`:76/:89` 的日期括注与其他包条目未动 |
| `docs/standards/2-client-配置页形态.md` | 无本包 Node 面路径（`:166` 为恒等 `src/client/components/settings/`），未改 |
| `packages/dsh-cost-panel/README.md` | 2 行：`src/host/behaviors/config.ts`、`tests/host/behaviors/config.spec.ts`；其余行未动 |
| `packages/dsh-cost-panel/cordis.patch.yml` | 仅 bundle 插入行与包名/profile 命令，无源码路径，未改（`git diff` 0） |
| 跨包活引用 | `packages/dsh-git-worktree/src/host/behaviors/fork-inherit.ts:24` 注释内的本包旧路径改 `src/host/behaviors/usage-index.ts:358-365`（需求 4.1 覆盖 8 包 `src/**`；该行号段在 HEAD 即超出 357 行文件长度，属既有漂移未改数字） |
| 文档路径存在性 | 5 份活文档中 62 条本包路径全部指向真实文件；仅 8 条缺失，全部落在 `2-common-能力降级.md` 的带日期负例复验记录（4.8 例外） |

## 5. 第 1 轮评审整改（REM-1–REM-4）

| 项 | 问题 | 处理 | 复核 |
| --- | --- | --- | --- |
| REM-1 | `src/client/components/panels/instance-strip-card.module.css:1,69` 与 `instance-strip-card.tsx:30` 的 3 处注释把 client 面裸路径 `behaviors/status-tier.ts` 误加 `host/` 前缀，指向不存在的 `host/behaviors/status-tier.ts` | 还原为 `behaviors/status-tier.ts`（真实落点 `src/client/behaviors/status-tier.ts`，client 面恒等、实读存在）；两个文件因此与 HEAD 逐字相同，退出本批改动面 | 存在性核验 0 悬空；`git diff HEAD` 对两文件为空 |
| REM-2 | `tests/host/routes/instances.spec.ts:2` 头注引 `host/routes/instances.ts` / `host/routes/instance.ts`，两个名字迁移前后均不存在（旧布局遗留悬空路径） | 改为真实落点 `host/routes/instance-collection.ts`（集合面）+ `host/routes/instance-item.ts`（单项面），与同目录其他 spec 的引用口径一致 | 实读两文件存在；`check-repo` RC=0 |
| REM-3 | `src/shared/config.ts` 的 5 条 `../shared/{types,route}.ts` 说明符被相对路径归一化为 `./{types,route}.ts`（语义等价，但属恒等面说明符改动，与「shared 仅注释」措辞冲突） | 还原为 HEAD 原形态，shared 面说明符零改动；§2 恒等面条目按实际改写 | 说明符比对：除 `src/index.ts`（需求 1.3 必需）与 4 个测试文件（指向已迁源码）外无说明符改动 |
| REM-4 | 计数与措辞：原证据写「111 文件 578/560」「728 insertions」，且把 client 注释改动当作合法同步 | 按整改后实测改为代码与活文档 109 文件 / 570 / 552（全量暂存见 §6）；513 处改写的目标逐项核验（坏项 5 → 0）与改动面复扫（95 条 / 悬空 0）并入 §3 与本表 | 复跑 typecheck / test（84 文件 1869 用例）/ `check-repo` / `check-standards` / `fmt:check` 全 RC=0 |

## 6. 边界与提交状态

- 未创建提交；94 条改名、`.gitignore` 删除与内容改动均已 `git add` 暂存（代码与活文档 109 文件 / 570 insertions / 552 deletions = 94 rename + 14 M + 1 D；连同当批 `task-back/**` 的 impl/verify/review 3 份文档，全量暂存 112 文件 / 754 insertions / 552 deletions），供父控制器裁决。
- `git status --porcelain` 本批条目全部已暂存；另有非本批、预存的 ` M .kiro/steering/roadmap.md`（未触碰）。
- 未改规则面：`scripts/**`、`AGENTS.md`、`docs/standards` 条款语义与他包条目、`docs/门禁规范.md`、`docs/规范维护.md`；`package.json`、`tsconfig*.json`、`vitest.config.ts`、`tsdown.config.ts`、锁文件未动（需求 6.3/7.4）。
- 未改冻结面：`src/client/**`（零改动——整改中把 2 个文件的注释还原为 HEAD 形态，`git diff HEAD` 为空）、`src/shared/**`（3 文件仅注释内路径文本，说明符零改动）、`tests/stubs/**`（零改动）、共享库源码、`docs/plans/**`、`docs/todo/**`、既有 spec 产物、版本与 lockstep 文件（需求 4.8/7.3）。
- 原始命令输出（未入库）：`/tmp/cp-pathmap.json`、`/tmp/rewrite-cp.log`、`/tmp/tc-cp2.log`、`/tmp/test-cp2.log`、`/tmp/repo-cp2.log`、`/tmp/std-cp.log`、`/tmp/fmt-cp2.log`、`/tmp/cp-scan-imports.mjs`（1961/2）、`/tmp/cp-residue2.mjs`（0/192）、`/tmp/cp-verify-struct.mjs`、`/tmp/cp-normalize-check.py`、`/tmp/cp-line-drift.mjs`、`/tmp/cp-doc-diff.mjs`；整改后：`/tmp/tc-cp3.log`、`/tmp/test-cp3.log`、`/tmp/repo-cp5.log`、`/tmp/std-cp2.log`、`/tmp/fmt-cp4.log`、`/tmp/cp-rewrite-targets.mjs`（513 处逐项 / 坏项 5）、`/tmp/cp-existence.mjs`（95/0）；最终态（全部文档定稿、暂存后）再跑一遍：`/tmp/tc-cp4.log`、`/tmp/test-cp4.log`（84/1869）、`/tmp/repo-cp7.log`、`/tmp/std-cp3.log`、`/tmp/fmt-cp6.log`，五项 RC 均 0。

退出码：0
