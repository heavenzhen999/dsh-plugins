RC_TEST=0 ｜ RC_STANDARDS=0 ｜ RC_LINT=0 ｜ RC_FMT=0 ｜ RC_CHECK_REPO=1 ｜ 失败清单：`pnpm test` 无；`check:standards` / `lint` / `fmt:check` 无；`check:repo` 存量红 284 处（R-1-CM-NAME-6 128、R-1-CM-TEST-1 113、R-1-HS-CFG-1 16、R-1-CM-NAME-5 11、R-2-CM-PKG-1 8、R-2-CM-PKG-2 7；属存量旧布局与包级 .gitignore，按需求 7.2 归迁移边界）+ 既有外部项 `.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json` 1 处

# 任务 4.1 全量套件与覆盖矩阵（特性级校验证据）

- 日期：2026-12-17
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 代码状态：HEAD `99b46008`（切片 B），切片 A `8fef027c`；两切片后无源码/规则代码改动，证据产生于当前代码状态
- 命令原始输出全文：`task-back/impl-4.1.log`（含各命令节首标记与 RC）
- 规格：`requirements.md` 全部 7 条需求 / 40 条验收标准；`design.md` `Testing Strategy`、`Requirements Traceability`、`Components and Interfaces`、`Error Handling`、`Migration Strategy`

## 1. 验证命令与 RC

| 命令 | RC | 失败清单 / 尾部摘要 | 日志行 |
| --- | --- | --- | --- |
| `pnpm test`（本次只跑一次，作本 feature 最终全量套件证据） | 0 | 失败清单空；9 个包全绿：284 test files passed、5559 tests passed；末行退出码 `RC_TEST=0` | 1–785 |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）` | 786–789 |
| `pnpm lint` | 0 | 无告警、无违规输出 | 790–792 |
| `pnpm fmt:check` | 0 | `All matched files use the correct format.`（758 files） | 793–799 |
| `node scripts/check-repo.mjs` | 1 | `check:repo失败（284 处）`；分类见 §2（存量红，需求 7.2 迁移边界；无新规则以外异常） | 800–1086 |
| `pnpm check:all` | 未运行 | 不要求运行；其存量红（含 `check:repo`）按需求 7.2 由 `20261216-directory-structure-migration` 收口 | — |

`pnpm test` 分包读数（test files / tests）：shared 23/330、figma-mcp 21/488、open-design-mcp 25/295、prompt-hub 23/565、cost-panel 84/1869、open-in-editor 33/635、ui-plus 14/208、session-notification 19/275、git-worktree 42/894；合计 284 / 5559，失败 0。末行退出码 `RC_TEST=0`。

## 2. `node scripts/check-repo.mjs` 存量红分类（RC=1，284 处）

| 分类 | 条款 / 项 | 数量 | 归属 |
| --- | --- | --- | --- |
| 切片 A 存量旧布局 | `R-1-CM-NAME-6` | 128 | `packages/**` 未迁 `src/host/`（迁移 spec 承接，需求 7.2） |
| 切片 A 存量旧布局 | `R-1-CM-TEST-1` | 113 | `tests/` 旧目录镜像 |
| 切片 A 存量旧布局 | `R-1-HS-CFG-1` | 16 | 旧 `src/behaviors/config.ts` 落点 |
| 切片 A 存量旧布局 | `R-1-CM-NAME-5` | 11 | 旧 barrel 层级 |
| 切片 B 存量旧布局 | `R-2-CM-PKG-1` | 8 | 旧布局缺 `src/host/behaviors/` 等 |
| 切片 B 存量旧布局 | `R-2-CM-PKG-2` | 7 | 包级 `.gitignore` 存量（7 个包） |
| 外部既有项 | spec 元断言（条款列 `-`） | 1 | `20261216-directory-structure-migration` 缺 `spec.json`（与本 spec 无关） |

切片 B 新增白名单条款 `R-2-CM-PKG-9`、`R-1-CM-RT-2/10/13/16`、`R-1-CM-DOC-10` 在整仓读数为 0 命中；`SEGMENTS` 仍为 25 段、无新增段、无脚本异常/未捕获错误；与 `task-back/impl-3.5.log` 的 before/after（284，分布一致）及任务 1 基线一致。按需求 7.2 与设计 `Testing Strategy`，此 RC=1 与上述 6 类存量红单列为迁移边界，**不**作为本 spec 未满足项，也不据此弱化判据。

## 3. 需求逐条核对（40/40）

条款位用条款编号（文件归属：`NAME`=1-common-命名与目录.md、`PKG`=2-common-插件包骨架.md、`RT`=1-common-工程基线.md、`TEST`=1-common-测试形态.md、`DOC`=1-common-注释与文档.md、`TYPE`=1-common-类型与依赖.md、`CFG`=1-host-配置与设置.md、`ROUTE`=1-host-路由与端面.md、`LIFE`=1-host-生命周期.md、`VIEW`=1-client-组件形态.md）。
证据位缩记：`A`=`task-back/impl-2.4.log`（切片 A 临时夹具 86 探针 / 210 断言 + oxlint 夹具，`failures=0`）；`B`=`task-back/impl-3.5.log`（切片 B 临时夹具 51 探针，`failures=0` + `PKG-10` 实仓三步）；`K`=各条款 `**负例复验**` 2026-12-17 回填记录；`C`=本文件与 `task-back/impl-4.1.log` 本次实跑；`R`=逐任务评审 `task-back/review-*.md`（1、2.1–2.4、3.1–3.5 均 `APPROVED`）。

| 需求 ID | 条款位 | 测试位 / 证据位 | 结论 |
| --- | --- | --- | --- |
| 1.1 | `R-1-CM-NAME-6` | `checkHalves` / `checkSrcLayout`；A、K | 满足 |
| 1.2 | `R-1-CM-NAME-6`、`R-2-CM-PKG-1` | `checkSrcLayout` / `checkNodeFacePresence`；A、K | 满足 |
| 1.3 | `R-1-CM-NAME-6` | `checkSrcLayout`（面内 / client 类别 / shared 平铺）；A、K | 满足 |
| 1.4 | `R-2-CM-PKG-3` | `checkClientTableDirs` / `checkClientRootFiles`（既有判据保留）；K（2026-12-01 条款负例复验） | 满足 |
| 1.5 | `R-1-CM-NAME-6`、`R-1-CM-NAME-5` | `checkSrcLayout` / `isAllowedBarrel`；A、K | 满足 |
| 1.6 | `R-1-CM-NAME-6` | `allowedTopDirs` / `srcPositionOf` / `checkSrcLayout`（共享库例外）；A、K | 满足 |
| 1.7 | `R-1-CM-NAME-3` | `dsh(max-path-depth)`（`pnpm lint`）；A（NAME-3 夹具 6 段正例/7 段负例）、K | 满足 |
| 2.1 | `R-2-CM-PKG-9` | `checkPackageDirs`；B、K | 满足 |
| 2.2 | `R-2-CM-PKG-2` | `checkPackageRoots`；B、K | 满足 |
| 2.3 | `R-2-CM-PKG-2` | `checkPackageRoots`（`locale/zh.json`、`locale/en.json` 缺失）；B、K | 满足 |
| 2.4 | `R-1-CM-RT-2`、`R-1-CM-RT-10` | `checkPackageJson`（`exports` locale 键、`files` 含 `locale`）；B、K | 满足 |
| 2.5 | `R-2-CM-PKG-2`、`R-2-CM-PKG-10`、`R-1-CM-RT-13` | `checkPackageRoots` / `checkScripts`（机械）+ `PKG-10` 人工三步骤（条款正文、`docs/规范维护.md` §4）；B、K | 满足 |
| 2.6 | `R-1-CM-RT-10` | `checkPackageJson`（`files` 允许集与 `assets`/`SKILL.md` 完整性）；B、K | 满足 |
| 2.7 | `R-2-CM-PKG-2` | `checkPackageRoots`（包级 `.gitignore` 禁止）；B、K；C 存量红 7 处属迁移边界 | 满足 |
| 2.8 | `R-2-CM-PKG-2` | `checkPackageRoots`（`lib/`、`node_modules/` 生成忽略、陌生条目非法）；B、K | 满足 |
| 3.1 | `R-1-CM-TEST-1` | `checkTestMirrorDirs` / `checkTests`；A、K | 满足 |
| 3.2 | `R-1-CM-TEST-1`、`R-1-CM-TEST-7` / `-8` | `checkTests` 镜像父目录校验 + 归属面计算；A、K | 满足 |
| 3.3 | `R-1-CM-TEST-3` | `stubTable` / `checkPackageStubs`（stubs 承载替身与辅助、不迁移现有文件）；A、K | 满足 |
| 3.4 | `R-1-CM-TEST-3` | `stubTable` / `checkPackageStubs`（替身表唯一真源、派生命名断言已删除）；A、K | 满足 |
| 3.5 | `R-1-CM-TEST-3` | `checkStubCrossImport`（跨包 stubs import 禁令）；A、K | 满足 |
| 3.6 | `R-1-CM-TEST-1`、`R-1-CM-TEST-3` | `checkTestMirrorDirs` / `checkTests`（同目录 helper 与 stubs 辅助放行）；A、K | 满足 |
| 4.1 | `R-1-CM-RT-11`、`R-1-CM-DOC-10` | `root` 段（仓库根白名单不变）/ `checkDocsRoot`；B、K（RT-11 既有负例 2026-12-01/02） | 满足 |
| 4.2 | `R-1-CM-DOC-10` 交叉引用、`docs/规范维护.md` §1.5 / §4 | 人工：维护记录 / 人工巡检步骤（不设门禁，核对步骤见 `规范维护.md` §4）；C 文件核对 | 满足（人工） |
| 4.3 | `R-1-CM-RT-13` | `checkScripts`（仓库/包内脚本布局与 `.ts` 工厂例外）；B、K | 满足 |
| 4.4 | `R-1-CM-RT-16` | `checkKiroLayout` / `checkSpec`（`.kiro/` 根三目录）；B、K | 满足 |
| 4.5 | `R-1-CM-RT-16` | `checkSpec` 目录名与 `feature_name` 检查 + 既有阶段/审批元断言保持；B、K | 满足 |
| 5.1 | `R-1-CM-NAME/TYPE/PKG/CFG/ROUTE/LIFE/DOC` 与 `R-1-CL-VIEW` 现行路径示例 | 条款文本 + 判定面路径；A（路径口径探针）、B；C 静态扫描（现行条款无旧 Node 面路径，仅 `能力降级` / `规则集承载` 源码引用表按设计边界留迁移） | 满足 |
| 5.2 | `R-1-HS-CFG-1` | `checkConfig` / `CONFIG_SCHEMA_TARGET` / `CONFIG_SCHEMA_MODULE` + `cfg-ast` 标签 `host/behaviors/config.ts`；A、K | 满足 |
| 5.3 | `R-1-CM-DOC-3` | `docs` 段 `expectedModule`（保留 `node` 路径段）；A、K | 满足 |
| 5.4 | `R-1-CM-DOC-10`、`R-2-CM-PKG-2`、`R-1-CM-TEST-1/3`、`R-1-CM-RT-13/16` 与 `README` / `门禁规范` / `规范维护` | `check:standards` RC=0 + 文档互核；C、K | 满足 |
| 5.5 | ClauseBaseline（既有主题内改写） | `docs/standards/` 仍为原有 19 个文件、无并行目录规范文件；`check:standards` RC=0；C | 满足 |
| 6.1 | 各机械条款 | `add(clause, path, message)` 违规均带条款编号与路径；A（86 探针）、B（51 探针）、K | 满足 |
| 6.2 | `R-2-CM-PKG-10`、`规范维护.md` §1.5 / §4 | 人工判定：条款核对步骤与依据；`门禁规范.md` 标明无门禁；C 核对 `check-repo.mjs` 中 `R-2-CM-PKG-10` 计数 0；K | 满足（人工） |
| 6.3 | 各改/增机械条款 `**负例复验**` | 临时夹具注入式探针 A（86 探针 / 210 断言，`failures=0`）、B（51 探针，`failures=0`），恢复后新增违规消失；K | 满足 |
| 6.4 | `README` §1 / §3、`门禁规范.md`、`规范维护.md` | `check:standards` RC=0 + 三文档同步文本核对；C | 满足 |
| 6.5 | `README` §3「按目录查」 | 7 行入口覆盖 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根；C（README L124–136） | 满足 |
| 6.6 | 切片 A / B 原子提交 | `8fef027c`（14 规则面文件）与 `99b46008`（7 规则面文件）各自条款、判据、索引同批；C（`git show --name-only`）、R | 满足 |
| 7.1 | Boundary Commitments | `git diff 99b46008 -- packages docs scripts ...` 无规则外改动；两提交未含 `packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI、既有 spec；C | 满足 |
| 7.2 | Boundary Commitments、Migration Strategy | `check:repo` RC=1 的 284 处存量红按 §2 单列、未弱化判据，移交 `20261216-directory-structure-migration` 收口；C | 满足 |
| 7.3 | Boundary Commitments、`spec.json.ui_design` | 无运行期行为/功能/版本/UI 改动；`spec.json` 记 `required:false` 与理由；C（`pnpm test` 5559 全绿 + diff 范围） | 满足 |

## 4. 未满足项

无。40 条验收标准（需求 1–7）全部满足；未满足需求 ID：无。

## 5. 跨任务一致性结论

**一致，未发现矛盾。** 同一契约在条款、判据、索引三处表述对齐，抽查：
- 包根允许集：`R-2-CM-PKG-2` / `R-2-CM-PKG-9` / `R-2-CM-PKG-10` ↔ `checkPackageRoots` / `checkPackageDirs`（`R-2-CM-PKG-2/9`）+ `checkPackageJson`（`RT-2/10`）↔ `README` §1 `PKG-1–10` 摘要、§3 包根行、`门禁规范` `PKG` 行（`PKG-10` 标人工无门禁）。
- `src/` 布局：`NAME-5` / `NAME-6` / `PKG-1` ↔ `srcPositionOf` / `allowedTopDirs` / `checkHalves` / `checkSrcLayout` / `checkNodeFacePresence` ↔ `README` §1 `NAME`、§3 `src/` 行、`门禁规范` `NAME`/`PKG` 行。
- `tests/`：`TEST-1/3/7/8` ↔ `checkTests` / `checkTestMirrorDirs` / `stubTable` / `checkPackageStubs` / `checkStubCrossImport` ↔ `README` §1 `TEST`、§3 `tests/` 行。
- `docs/`、`scripts/`、`.kiro/`：`DOC-10` / `RT-13` / `RT-16` ↔ `checkDocsRoot` / `checkScripts` / `checkKiroLayout` / `checkSpec` ↔ `README` §1/§3、`门禁规范` 承载行、`规范维护.md` §1.5/§4。

## 6. 设计端到端对齐结论

**对齐，无缺口。** 设计 `Overview` / `Boundary Commitments` / `Architecture` / `File Structure Plan` / `Components and Interfaces` / `Error Handling` 的组件与契约均有落点：
- `ClauseBaseline`：`docs/standards/**` 19 个主题文件内条款增改（新增仅族尾 `PKG-9`、`PKG-10`、`RT-16`、`DOC-10`），判定方式首句均为 `机械判定。`/`人工判定。`，无新主题文件（`check:standards` 149 条通过）。
- `LayoutModel`（`scripts/lib/src-scan.mjs`）：`PLUGIN_TOP_DIRS:24`、`SHARED_LIB_DIRS:27`、`SRC_ROOT_FILES:30`、`CLIENT_TABLE_DIRS:37`、`NODE_FACE_DIRS:53`、`allowedTopDirs:61`、`srcPositionOf:78`、`isAllowedBarrel:148`、`resolveImporterTarget:175` 均存在；旧 `FACE_DIRS` / `DELIVERY_FACE_DIRS` / `srcTop` 已清除。
- `RepositoryChecks`（`scripts/check-repo.mjs`）：`SEGMENTS` 仍 25 段；设计列出的判定函数（`checkPackageDirs:112`、`checkPackageRoots:167`、`checkClientOnlyForm:291`、`checkNodeFacePresence:310`、`checkNodeSideForm:411`、`checkPackageJson:446`、`checkConfig:903`、`checkScripts:2195`、`checkBarrel:2276`、`checkHalves:2300`、`checkSrcLayout:2340`、`checkClientTableDirs:2405`、`checkClientRootFiles:2416`、`checkFaceBarrelCrossRefs:2434`、`checkActionFaceFiles:2500`、`checkFaceIsolation:2848`、`checkDocsRoot:4405`、`checkRoutes:4685`、`stubTable:5038`、`checkPackageStubs:5209`、`checkStubCrossImport:5237`、`checkTestMirrorDirs:5335`、`checkTests:5352`、`checkKiroLayout:5682`、`checkSpec:5747`）均落地；`R-2-CM-PKG-10` 出现 0 次（人工项未伪装成门禁）。`scripts/oxlint-plugin-dsh/index.mjs` 路由判定面为 `/^packages\/[^/]+\/src\/node\/routes\//`；`scripts/lib/cfg-ast.mjs:500` 虚拟解析路径为 `host/behaviors/config.ts`；脚本内无旧 `src/routes` 引用。
- `IndexAndMaintenanceDocs`：`docs/standards/README.md` §1 区间已到 `RT-16` / `DOC-10` / `PKG-10`，§3「按目录查」七行齐全；`docs/门禁规范.md` 承载行与 `PKG-10` 人工声明已同步；`docs/规范维护.md` §1.5 / §4 写明 `docs/projects` 一主题一文件与 `docs/plans` 冻结为维护层人工巡检。
- 边界审计：两切片提交仅动规则面文件；`AGENTS.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI、既有已收口 spec 未触碰；无新增目录、依赖、段或持久化测试文件。

## 7. 外部既有红点单列

- `.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json`（`check:repo` 的 `spec` 段元断言，条款列 `-`，计入 RC=1 但与本 spec 无关；由下游迁移 spec 补件收口）。照实记入 RC，不据此改本 spec 覆盖结论。

## 8. 运行时冒烟项

**不适用**。理由：本 spec 只改规则条款、判定脚本与索引/维护文档，不触及 `packages/**` 或任何运行期代码（两切片提交文件清单与 `git diff` 可证）；`pnpm test` 9 包 284 文件 / 5559 用例全绿，无运行期行为变化，无服务/UI 可启动面；未伪造冒烟结果。

## 9. 非阻塞备注

- `PKG-10` 人工条款的临时夹具注入负例（条款 `**负例复验**` 已记录）未写入 `impl-3.5.log`（该日志含实仓三步与无门禁计数）；评审 `review-3.5.md` 已列为非阻塞建议。需求 6.3 的复验结果可在条款负例复验中核对，不影响本 spec 结论。
- `tasks.md` 的 4.1–4.3 勾选与回填由父控制器在评审/完成后处理，本任务未改 `tasks.md`。
- 既有 `R-2-CM-PKG-2` 包级 `.gitignore` 7 处与旧布局 276 处（合计 283 处条款红）由迁移 spec 承接；本 spec 不弱化判据。

EXIT=0 ｜ 结论=GO ｜ 未满足需求 ID=无（40/40 满足） ｜ RC_TEST=0, RC_STANDARDS=0, RC_LINT=0, RC_FMT=0, RC_CHECK_REPO=1（存量红/外部项，迁移边界）
