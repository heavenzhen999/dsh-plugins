# 设计文档

> Feature: `20261216-directory-structure-rules`
> 语言：zh
> 设计依据：`.kiro/specs/20261216-directory-structure-rules/requirements.md`（7 条需求、40 条验收标准）与 `research.md`（轻量扩展差距分析）

## Overview

**Purpose**：把已拍板的全仓目录结构模型落入现行条款与仓库门禁，建立从 `docs/standards/README.md` 按目录可查的唯一规则入口，让新增或迁移文件按目录名即可判断落点。

**Users**：维护 `docs/standards`、门禁与索引的规范维护者，以及按规则新增插件包、测试、脚本或文档的插件作者与实现者。

**Impact**：规则与判据先于包迁移落地，因此 `packages/**` 尚停在旧布局期间 `check:repo` 会按新规则报红；整仓 `pnpm check:all` 9/9 由下游迁移 spec 收口。本 spec 不改变任何运行期行为。

### Goals

- 在现有主题内完成 `src/host/` 布局、包根允许集、`tests/` 镜像与替身表、`docs/` / `scripts/` / `.kiro/` 一级白名单的条款与判据。
- 既有条款、示例、索引、门禁归属与维护档同步到新口径，不新立并行《目录结构规范》。
- 每条机械判据以可复核的注入式负例验证并回填条款，判据消息可以定位到条款编号与路径。

### Non-Goals

- 不迁移 `packages/**`、不删除包级 `.gitignore`、不改 `@module` 与 `docs/limits/**` 的源码路径引用；均由 `20261216-directory-structure-migration` 承接。
- 不新增功能、不改运行期行为、不做版本发布、不改设计稿或屏级界面结构、不改 `docs/plans/**` 与既有已收口 spec。
- 不新增 `check:all` 步骤、新门禁段、并行标准主题文件或持久化单测框架。

## Boundary Commitments

### This Spec Owns

- `docs/standards/**` 中受影响的条款正文、示例、判定方式、负例复验与路径口径；新增条款只追加在既有主题族尾：`R-2-CM-PKG-9`、`R-2-CM-PKG-10`、`R-1-CM-RT-16`、`R-1-CM-DOC-10`。
- `scripts/lib/src-scan.mjs` 的布局投影，`scripts/check-repo.mjs` 的段内判定，`scripts/oxlint-plugin-dsh/index.mjs` 的 Node 面路由判定路径，`scripts/lib/cfg-ast.mjs` 的配置解析路径标签。
- `docs/standards/README.md` 的索引区间、族摘要与「按目录查」入口；`docs/门禁规范.md` 的承载行；`docs/规范维护.md` 的非条款载体与人工巡检口径。
- 规则面负例验证：在仓库外临时夹具中注入、回放、恢复与记录，不修改本仓 `packages/**`。

### Out of Boundary

- `packages/**` 的目录迁移、测试迁移、源码/测试/注释路径更新与包级 `.gitignore` 删除；`docs/limits/**` 路径改写。
- 带日期的历史证据条目（`已复核——…`、`立据核查` 中的旧路径快照）保持事实原样，不改写为未发生过的路径；现行规范性条款、当前示例与判定面同步到新口径。
- `2-common-能力降级.md` 的服务读取点登记表与 `1-common-规则集承载.md` 的静默账属于现行源码路径引用；它们随代码迁移在迁移 spec 刷新，不作为目录规则重写。
- 功能、缺陷、版本、UI、`AGENTS.md` 正文、`docs/plans/**` 与历史 spec 的产物；本 spec 不触碰它们。

### Allowed Dependencies

- 仅使用既有 `scripts/lib/repo.mjs`、`scripts/lib/src-scan.mjs`、`scripts/lib/cfg-ast.mjs` 与 `scripts/check-repo.mjs` 内的 Node 内置能力及本地助手；不新增 npm 依赖、外部服务或新目录。
- 依赖 `scripts/lib/gates.mjs` 既有 9 步门禁清单与 `scripts/check-standards.mjs` 既有元断言；不修改其步骤集合。
- 判定面统一经 `listTrackableFiles()` / `trackableFiles()` 的 git 可入库路径面取数，不新增第二套目录遍历源。

### Revalidation Triggers

- 修改仓库根、`docs/` 根、`.kiro/` 根一级白名单，或增删 `src/` 一级目录、Node 面、client 类别、`tests/` 根允许项。
- 增删包、改包名/包目录名，或改包根必备/可选/禁止条目、`files` / `exports` / locale 结构。
- 修改 `docs/standards/README.md` §1 编号区间、主题前缀、`docs/门禁规范.md` 承载行或 `docs/规范维护.md` 的人工巡检口径。
- 新增或调整 `scripts/check-repo.mjs` 段、新增 oxlint 本地规则的路径判定面，或迁移 `packages/**` 后重跑规则读数。

## Architecture

### Existing Architecture Analysis

- 规则层：条款在 `docs/standards/**`，索引在 `docs/standards/README.md`，门禁承载在 `docs/门禁规范.md`，机制与人工巡检在 `docs/规范维护.md`。
- 判定层：`scripts/check-repo.mjs` 为 25 个只读段，共用 `scripts/lib/repo.mjs` 的文件与导入解析、`scripts/lib/src-scan.mjs` 的布局枚举；`scripts/oxlint-plugin-dsh/index.mjs` 承载本地语义规则；`scripts/check-standards.mjs` 校验索引、区间、判定方式首句、承载归属与规则消息条款编号。
- 当前布局前提：`src/` 一级目录被当作五个交付面加 `shared/`，包根只判必备文件片段，docs/scripts/.kiro 白名单没有独立判据；`src-scan` 与 `check-repo` 多段共享这个前提，必须同批切换。

### Architecture Pattern & Boundary Map

选定模式：**在既有规则段管道内扩展**，以 `src-scan` 作为唯一布局投影；不新增段、脚本入口或并行规则文档。

```mermaid
graph TB
  Standards[Standards clauses] --> Index[Index and gate registry]
  Index --> CheckStandards[check-standards]
  Standards --> CheckRepo[check-repo segments]
  CheckRepo --> LayoutModel[src-scan layout model]
  CheckRepo --> RepoHelpers[repo trackable helpers]
  Oxlint[oxlint local rules] --> NodeRoutes[Node routes path]
  CheckRepo --> NodeRoutes
  Maintenance[Maintenance policy] --> Index
```

**Architecture Integration**

- 选定模式：规则段扩展 + 共享布局投影；沿用现有 `add(clause, path, message, line?)`、`listTrackableFiles()` 可入库面与失败即报的约定。
- 领域/功能边界：`ClauseBaseline` 只写 WHAT 条款与示例；`LayoutModel` 只回答路径属于哪一区与面/类别；`RepositoryChecks` 只消费投影并产出条款编号消息；`IndexAndMaintenanceDocs` 只登记入口、区间与人工巡检口径。
- 保留的既有模式：规则面单独立项；条款与判据同批；空表/解析失败进入「判定无法执行」而非静默通过；同一布局常量只从 `src-scan.mjs` 导出。
- 新组件理由：无新文件、无新段；仅新增 `srcPositionOf()` 作为 `src/host/` 容器下的统一路径投影，避免 `halves`、`faces`、`imports`、`tests` 各自重写容器解析。
- Steering 符合度：仓库 steering 仅有 `roadmap.md`，缺 `product.md` / `tech.md` / `structure.md`；本设计以 `AGENTS.md`、`docs/standards/**`、`docs/规范维护.md` 与 2026-12-16 实测为准，这一上下文限制已在 `research.md` 记录。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 规则与文档 | Markdown，既有 `docs/standards` 主题 | 条款、示例、负例、索引与维护口径 | 不新增主题文件 |
| 静态判定 | Node.js ESM（`.mjs`，现有 `.nvmrc`） | `check-repo` 段与 `src-scan` 布局投影 | 不新增依赖 |
| 语义规则 | 现有 `scripts/oxlint-plugin-dsh/index.mjs` | 路由规则扫描 `src/host/routes/**` | 规则名与消息条款编号不变 |
| 元断言 | `scripts/check-standards.mjs`、`oxlint`、`oxfmt` | 索引/区间/归属与格式校验 | 既有工具，无新步骤 |
| 持久化数据 | 无 | 仅只读 git 可入库路径与包清单 | 不引入数据模型、服务或事件 |

## File Structure Plan

### Directory Structure

```text
docs/
├── 门禁规范.md                         # 承载行与段说明同步
├── 规范维护.md                         # 非条款载体、人工巡检与落点口径
└── standards/
    ├── README.md                       # 区间、族摘要与「按目录查」
    ├── 1-common-命名与目录.md           # NAME-3/4/5/6
    ├── 2-common-插件包骨架.md           # PKG-1/2/3/5/7/8/9/10
    ├── 1-common-工程基线.md             # RT-2/10/13/16
    ├── 1-common-测试形态.md             # TEST-1/3/7/8
    ├── 1-common-注释与文档.md           # DOC-3/6/10
    ├── 1-common-类型与依赖.md           # TYPE-6
    ├── 1-host-配置与设置.md             # CFG-* 路径口径
    ├── 1-host-路由与端面.md             # ROUTE-* 路径口径
    ├── 1-host-生命周期.md               # LIFE-* 判定面路径
    └── 1-client-组件形态.md             # 现行示例路径
scripts/
├── check-repo.mjs                      # 段内判定与消息
├── oxlint-plugin-dsh/index.mjs         # 路由规则判定面路径
└── lib/
    ├── src-scan.mjs                    # 布局模型与路径投影
    └── cfg-ast.mjs                     # 配置 schema 解析路径标签
```

### Modified Files

| 文件 | 改动职责 | 条款 / 需求来源 |
| --- | --- | --- |
| `docs/standards/1-common-命名与目录.md` | 改写 `NAME-3/4/5/6`：`src/host/` 容器、四面子目录、client/shared 平铺、barrel 层级、深度示例 | 1.1–1.7、5.1、5.4 |
| `docs/standards/2-common-插件包骨架.md` | 改写 `PKG-1/5/7` 的 Node 路径与职责、`PKG-2` 为包根允许集；`PKG-3/8` 保持并核对引用；新增 `PKG-9`（包目录名同源，机械）与 `PKG-10`（可选条目语义，人工） | 1.2、2.1–2.8、3、5、6.2 |
| `docs/standards/1-common-工程基线.md` | 改写 `RT-2`（locale 导出必齐）、`RT-10`（files 允许集与完整性）、`RT-13`（仓库/包内脚本与 `.ts` 工厂）；新增 `RT-16`（`.kiro/` 布局与 spec 命名） | 2.2–2.6、4.3–4.5、5.1、6 |
| `docs/standards/1-common-测试形态.md` | 改写 `TEST-1`（镜像与平铺）、`TEST-3`（替身与测试辅助定义、替身表唯一真源）、`TEST-7/8`（`tests/host/<面>` 镜像路径） | 3.1–3.6、5.1 |
| `docs/standards/1-common-注释与文档.md` | 改写 `DOC-3`（`@module` 含 `node` 路径段）与 `DOC-6` 示例；新增 `DOC-10`（`docs/` 根一级白名单，机械）；以 `规范维护.md` 承接 `docs/projects` / `docs/plans` 人工口径 | 4.1–4.2、5.1、5.3、6.2 |
| `docs/standards/1-common-类型与依赖.md` | 将 `TYPE-6` 的判定面与示例改为 `src/host/<面>` 与 `src/client` 两侧 | 1.3、5.1、5.4 |
| `docs/standards/1-host-配置与设置.md` | `CFG-*` 的 `Config` schema 路径、示例与判定面改 `src/host/behaviors/config.ts` | 5.1、5.2 |
| `docs/standards/1-host-路由与端面.md` | `ROUTE-*` 中 `src/routes/**` 改为 `src/host/routes/**`（含工厂、围栏、错误信封、注册、抛出点判定面） | 5.1、5.4 |
| `docs/standards/1-host-生命周期.md` | `LIFE-*` 的判定面排除路径改 `src/host/routes/**`，保留浏览器半区与包入口口径 | 5.1、5.4 |
| `docs/standards/1-client-组件形态.md` | 现行条款示例中的旧 Node 面路径改为 `src/host/...` | 5.1、5.4 |
| `docs/standards/README.md` | 更新 §1 的 `RT` / `PKG` / `DOC` / `TEST` / `NAME` 区间与摘要；新增 §3「按目录查」表（`src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根） | 5.4、6.4、6.5 |
| `docs/门禁规范.md` | 更新 `NAME` / `PKG` / `RT` / `TEST` / `DOC` 等承载行的段说明与新条款归属；同步 `src/host/routes` 路径 | 6.1、6.4 |
| `docs/规范维护.md` | 更新 §1.5 的文档/`.kiro` 载体说明与 §4 的 `docs/plans` 冻结口径：冻结与 `docs/projects` 一主题一文件为人工巡检，不引入框架层人工条款 | 4.2、5.4、6.2、6.4 |
| `scripts/lib/src-scan.mjs` | 新布局顶点集合、`srcPositionOf()`、`isAllowedBarrel()`、`resolveImporterTarget()` 契约与 `allowedTopDirs()` | 1.1–1.7、3.1 |
| `scripts/check-repo.mjs` | 新增/改造包根、目录名、脚本、docs 根、`.kiro`、测试镜像检查；把 halves/barrel/faces/imports/config/routes/tests/spec 等段切换到新路径投影；移除替身派生命名断言 | 1–6 |
| `scripts/oxlint-plugin-dsh/index.mjs` | 路由族规则路径过滤与说明改为 `src/host/routes/**` | 5.1、5.4 |
| `scripts/lib/cfg-ast.mjs` | 配置 AST 虚拟文件名与注释路径改为 `host/behaviors/config.ts` | 5.1、5.2 |

### 不变文件与边界理由

- `packages/**`、`docs/limits/**`、`docs/plans/**`、设计稿与既有已收口 spec 的产物不改：由下游迁移 spec 或既有冻结规则承接。
- `AGENTS.md` 不改：已含 `<YYYYMMDD>-<feature-name>` 规则，无旧目录路径；若发现新增引用需求，先回到需求再改。
- `2-common-能力降级.md` 与 `1-common-规则集承载.md` 的现行源码路径表随代码迁移刷新；日期化负例/立据证据不改写。
- 不新增标准主题文件、不新增脚本段或门禁步骤、不新增持久化测试文件。

### 实施切片与提交原子性

- **切片 A（路径模型与既有判定面）**：`src-scan` 投影、`check-repo` 的 `halves` / `barrel` / `faces` / `imports` / `config` / `routes` / `tests` / `doc` 源注释路径，`oxlint` 路由路径与 `cfg-ast` 标签；同批改写受影响条款（`NAME`、`TYPE`、`CFG`、`ROUTE`、`LIFE`、`PKG-1/3/5/7/8`、`TEST-1/3/7/8`、`DOC-3/6` 与 `1-client-组件形态` 示例）及对应索引/承载行，并完成切片内负例。
- **切片 B（新增白名单与登记）**：`PKG-2/9/10`、`RT-2/10/13/16`、`DOC-10`、`docs/规范维护` 人工巡检、`packages` / `package-json` / `scripts` / `docs` / `spec` 段检查与 `README` §1/§3、门禁承载行，并完成切片内负例。
- 每个切片作为一个自洽提交：同一规则组的条款、判据、索引/承载行与负例证据必须同批；不得出现条款已改而判据未实现、或判据已判而条款未写的提交。两个切片都只装规则修改，规则仓库的整仓红色留给迁移 spec 收口。
- 切片顺序固定为 A → B；切片 A 完成后不引入新投影兼容层，切片 B 只消费同一 `LayoutModel` 与既有段，不新增 helper 文件。

## System Flows

**F1：`src/` 布局判定。** 可入库源码路径进入 `srcPositionOf(srcRel, isShared)` 或 `allowedTopDirs(pkg)`；返回 `zone` 与可选 `nodeFace` / `clientCategory`。`halves` 判容器与平铺，`barrel` / `faces` / `imports` 消费同一投影，`tests` 以同一投影核对镜像目录，结果一律经 `add(clause, path, message, line)` 输出。路径无法归类时不落入面隔离或归属判定，但由容器层级或顶层白名单条目标记，不静默放行。

**F2：包根与目录白名单判定。** `listTrackableFiles()` 取 git 可入库路径：包根按 `packages/<dir>/` 的一级文件与目录归并，依次判必备、locale、可选、禁止、未知条目；`package-json` 段独立判 `exports` 与 `files` 的必备/允许项；`scripts` / `docs` / `spec` 段按各自一级条目投影判白名单。空目录不产生路径，不进入判定面。

**F3：索引与条款同步。** 条款增改先定文件与数字 ID，再同批写 `docs/standards/README.md` 区间与摘要、`docs/门禁规范.md` 承载行、`docs/规范维护.md` 对应口径；`check-standards` 以条款标题、判定方式首句、承载行和区间反向校验。该流为静态文档一致流，无运行时状态。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 流程 |
| --- | --- | --- | --- |
| 1.1 | `src/` 一级仅 `node` / `client` / `shared` 与两个根文件 | ClauseBaseline, LayoutModel | `NAME-6`; `allowedTopDirs`; F1 |
| 1.2 | `host/` 仅四个面目录，`behaviors` 必备，根禁文件与索引 | ClauseBaseline, RepositoryChecks | `NAME-6` / `PKG-1`; `checkSrcLayout` / `checkNodeFacePresence`; F1 |
| 1.3 | Node 面内与 client 类别内平铺 | ClauseBaseline, RepositoryChecks | `NAME-6`; `checkSrcLayout`; F1 |
| 1.4 | client 十二类别与根 `index.ts` | ClauseBaseline, RepositoryChecks | `PKG-3`; `checkClientTableDirs` / `checkClientRootFiles`; F1 |
| 1.5 | `src/shared` 平铺且无 `index.ts` | ClauseBaseline, RepositoryChecks, LayoutModel | `NAME-6` / `NAME-5`; `checkSrcLayout` / `isAllowedBarrel`; F1 |
| 1.6 | 源码直出共享库只留 `node` / `client` 例外 | ClauseBaseline, LayoutModel, RepositoryChecks | `NAME-6`; `allowedTopDirs` / `srcPositionOf`; F1 |
| 1.7 | 路径深度上限 6 且计入 `host/` | ClauseBaseline | `NAME-3` 示例与既有 `dsh(max-path-depth)`; F1 |
| 2.1 | 包目录名与包名去 scope 同源，`packages/` 只放包 | ClauseBaseline, RepositoryChecks | `PKG-9`; `checkPackageDirs`; F2 |
| 2.2 | 插件包与共享库必备条目及共享库例外 | ClauseBaseline, RepositoryChecks | `PKG-2`; `checkPackageRoots`; F2 |
| 2.3 | 缺 `locale/zh.json` 或 `en.json` 报违规 | ClauseBaseline, RepositoryChecks | `PKG-2`; `checkPackageRoots`; F2 |
| 2.4 | `files` 含 `locale`、`exports` 声明 `./locale/*.json` | ClauseBaseline, RepositoryChecks | `RT-2` / `RT-10`; `checkPackageJson`; F2 |
| 2.5 | 可选 `assets` / `SKILL.md` / 包内 `scripts/` 收口 | ClauseBaseline, RepositoryChecks | `PKG-2` / `PKG-10` / `RT-13`; `checkPackageRoots` / `checkScripts`; F2 |
| 2.6 | `files` 允许集与 `assets` / `SKILL.md` 存在时齐备 | ClauseBaseline, RepositoryChecks | `RT-10`; `checkPackageJson`; F2 |
| 2.7 | 禁止包级 `.gitignore` 并由门禁报出 | ClauseBaseline, RepositoryChecks | `PKG-2`; `checkPackageRoots`; F2 |
| 2.8 | `lib/` / `node_modules/` 生成忽略，其他包根条目禁入 | ClauseBaseline, RepositoryChecks | `PKG-2`; `checkPackageRoots`; F2 |
| 3.1 | `tests/` 镜像 `node` / `client` / `shared` 且平铺 | ClauseBaseline, RepositoryChecks | `TEST-1`; `checkTestMirrorDirs`; F1 |
| 3.2 | 门禁校验一级镜像与面/类别下层级 | ClauseBaseline, RepositoryChecks | `TEST-1`; `checkTestMirrorDirs` / `checkTestAttribution`; F1 |
| 3.3 | `tests/stubs/` 定义为替身与测试辅助，不迁移现有文件 | ClauseBaseline, RepositoryChecks | `TEST-3`; 表驱动检查与无禁止性约束；F1 |
| 3.4 | 宿主替身名以 `vitest.base.ts` 替身表为唯一真源 | ClauseBaseline, RepositoryChecks | `TEST-3`; `stubTable` / `checkPackageStubs`；删除派生名断言；F1 |
| 3.5 | 禁止 import 别包 `tests/stubs/` | ClauseBaseline, RepositoryChecks | `TEST-3`; `checkStubCrossImport`; F1 |
| 3.6 | 非 spec 辅助文件放 spec 同目录或 `tests/stubs/` | ClauseBaseline, RepositoryChecks | `TEST-1` / `TEST-3`; `checkTestMirrorDirs` 允许镜像目录；F1 |
| 4.1 | 仓库根白名单保留，`docs/` 根一级白名单入判据 | ClauseBaseline, RepositoryChecks | `RT-11` 保留 / `DOC-10`; `checkDocsRoot`; F2 |
| 4.2 | `docs/projects` 一主题一文件，`docs/plans` 冻结人工巡检 | ClauseBaseline, IndexAndMaintenanceDocs | `DOC-10` 交叉引用；`规范维护` §1.5 / §4 人工步骤 |
| 4.3 | 仓库脚本一级与包内脚本允许面，`RT-13` 正文对齐 | ClauseBaseline, RepositoryChecks | `RT-13`; `checkScripts`; F2 |
| 4.4 | `.kiro/` 根一级仅三类目录 | ClauseBaseline, RepositoryChecks | `RT-16`; `checkKiroLayout`; F2 |
| 4.5 | spec 目录名日期前缀与 `feature_name` 逐字一致 | ClauseBaseline, RepositoryChecks | `RT-16`; `checkSpec` / 命名检查；F2 |
| 5.1 | 旧 Node 面路径的落点与示例同步 `src/host/...` | ClauseBaseline | `NAME` / `PKG` / `CFG` / `ROUTE` / `LIFE` / `TYPE` 等现行路径清扫 |
| 5.2 | `Config` schema 落 `src/host/behaviors/config.ts` | ClauseBaseline, RepositoryChecks | `CFG-1`; `CONFIG_SCHEMA_TARGET` / `CONFIG_SCHEMA_MODULE`; F1 |
| 5.3 | `@module` 标签含 `node` 路径段，根入口无面路径 | ClauseBaseline, RepositoryChecks | `DOC-3`; `expectedModule` 的路径规则；F1 |
| 5.4 | docs/scripts/.kiro/包根/tests 条款引用同步，旧形态不得再写为合法 | ClauseBaseline, IndexAndMaintenanceDocs | 现行引用清扫；`README` / `门禁规范` / `规范维护` 同步；F3 |
| 5.5 | 条款就地改写、无并行目录规范文件 | ClauseBaseline, Boundary Commitments | 同一主题族内改写；不新增主题文件；F3 |
| 6.1 | 任意新增/改写目录约束由门禁报出条款编号与位置 | RepositoryChecks, ClauseBaseline | `add(clause, path, message)`；各区检查；F1 / F2 |
| 6.2 | 不能可靠机械判定的条目写人工判定与依据 | ClauseBaseline, IndexAndMaintenanceDocs | `PKG-10` 人工步骤；`规范维护` §1.5 / §4 人工巡检 |
| 6.3 | 新增/改写机械判据以注入负例复验并可核对 | ClauseBaseline, RepositoryChecks | 条款 `负例复验`；临时夹具注入流（Testing Strategy） |
| 6.4 | README、门禁规范、规范维护同步变更 | IndexAndMaintenanceDocs | `README` §1 / §3；`门禁规范` §1；`规范维护`；F3 |
| 6.5 | README「按目录查」可从各目录查到条款/判定 | IndexAndMaintenanceDocs | `README` §3 目录索引表；F3 |
| 6.6 | 条款与判据同批落库，无矛盾中间态 | Boundary Commitments, RepositoryChecks | 切片 A / B 原子提交规则；Testing Strategy |
| 7.1 | 不改 `packages/**` 等，迁移交下游 spec | Boundary Commitments | 交付边界清单；迁移 spec 契约 |
| 7.2 | 存量红属预期，不弱化判据，最终 9/9 由迁移收口 | Boundary Commitments | 预期红清单；Testing Strategy |
| 7.3 | 不改运行期行为、功能、版本或 UI | Boundary Commitments | 交付 diff 范围；不触发设计门 |

## Components and Interfaces

| 组件 | 文件 | 领域 / 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| ClauseBaseline | `docs/standards/**` 受影响的主题文件 | 规范条款与示例的唯一文本源 | 1–6 | `README` / `门禁规范`（P0）、`check-repo`（P0） | 条款与判定方式文本 |
| LayoutModel | `scripts/lib/src-scan.mjs` | 只读路径投影与布局枚举 | 1.1–1.7、3.1、5.2 | 无入向文件；仅 Node 内置与类型注释 | 布局接口 |
| RepositoryChecks | `scripts/check-repo.mjs`、`scripts/oxlint-plugin-dsh/index.mjs`、`scripts/lib/cfg-ast.mjs` | 把条款变成门禁条目 | 1–6 | LayoutModel（P0）、`repo.mjs`（P0）、条款编号（P0） | `add(clause,path,message,line)` |
| IndexAndMaintenanceDocs | `docs/standards/README.md`、`docs/门禁规范.md`、`docs/规范维护.md` | 索引、承载与人工巡检口径 | 4.2、5.4、6.2、6.4、6.5 | `check-standards`（P0）、各主题文件（P0） | §1 / §3 索引表、承载行、维护节 |

### ClauseBaseline

**Responsibilities & Constraints**

- 只改既有主题文件；现行条款正文、示例、判定方式与负例复验写新口径，不保留旧目录形态作为合法写法；带日期的历史证据不重写。
- 新增条款只追加在族尾，不增 `DOC-11`：`docs/projects` 一主题一文件与 `docs/plans` 冻结属于维护层人工巡检，写 `docs/规范维护.md`；框架层文件（`1-common-注释与文档.md`）不得出现人工判定条款，避免违反 `规范维护` §2.2。包根可选条目的语义归业务层 `R-2-CM-PKG-10`，允许人工判定。
- 所有新/改条款保持既有节结构（条款 / 判定方式 / 负例复验），判定方式首句只写 `机械判定。` 或 `人工判定。`。

| 条款 | 处理与关键约束 | 判定方式 | 承载段 |
| --- | --- | --- | --- |
| `NAME-3` / `NAME-4` | 换用 `src/host/...` 的合规/违规示例，深度上限仍为 6 | 机械 | `oxlint` |
| `NAME-5` | 放行包入口、`src/client/index.ts`、`src/host/<面>/index.ts`、`src/client/<类别>/index.ts`；`src/host/index.ts`、`src/shared/**` 不放行；面 barrel 互引判据保留 | 机械 | `barrel` / `faces` |
| `NAME-6` | 重写 `src/` 容器：插件仅 `node` / `client` / `shared` 与两个根文件；`host/` 仅四面子目录、`behaviors` 必备且根不放文件/索引；面内、client 类别内与 `shared` 内平铺；共享库只留 `node` / `client` 与根文件例外 | 机械 | `halves` |
| `PKG-1` | 面职责路径改 `src/host/<面>`；`behaviors` 必备；`Config` schema 路径改 `src/host/behaviors/config.ts`；半区隔离仍按 Node / 浏览器 / 共用三档 | 机械 | `packages` / `halves` / `config` |
| `PKG-2` | 扩为包根允许集：公共必备 `package.json`、`README.md`、`tsconfig.json`、`vitest.config.ts`、`src/`、`tests/`；插件另必备 `cordis.patch.yml`、`tsconfig.build.json`、`tsdown.config.ts`、`locale/zh.json`、`locale/en.json`；可选 `assets/`、`SKILL.md`、包内 `scripts/`；禁止包级 `.gitignore`；`lib/`、`node_modules/` 生成忽略；其余包根条目不合法 | 机械 | `packages` |
| `PKG-5` | 纯 client 包省略的是 `src/host/{tools,commands,routes}`，`behaviors`、两个根入口保留 | 机械 | `packages` |
| `PKG-7` | 动作面目录改 `src/host/{tools,commands,routes}`；动作文件按动作定义计数判定：`index.ts` 与面内动作定义数为 0 的共用助手不计入动作文件与清单等集；清单对存在但零定义助手的导入不算缺失，仅可入库面中不存在的路径报清单指向不存在；路由对象字面量的 `path` 引用所在/外层函数形参的装配工厂（如 `{ path: spec.path, handler }`）不计作动作定义（面内子目录另由 `NAME-6` 报出） | 机械 | `faces` |
| `PKG-9`（新增） | 包目录名 = `package.json.name` 去 `@heavenzhen999/` 前缀；`packages/` 下只放包目录；共享库固定 `dsh-plugin-shared` | 机械 | `packages` |
| `PKG-10`（新增） | 可选条目适用语义：`assets/` 只放随包静态资源、`SKILL.md` 只用于随包技能、包内 `scripts/` 只放构建/校验脚本；核对步骤写入条款，无自动门禁 | 人工 | 无（业务层人工条款） |
| `RT-2` | 非共享包的 `exports` 必含 `./locale/*.json` 且目标为 `./locale/*.json`；删除「存在 locale 目录才强制」的条件 | 机械 | `package-json` |
| `RT-10` | `files` 允许集为 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`assets`、`SKILL.md`；非共享包 `locale` 必列；`assets/` 或 `SKILL.md` 存在时对应条目必列；`src`、`tests`、`scripts` 与配置文件禁入 | 机械 | `package-json` |
| `RT-13` | 仓库脚本根只允许 kebab-case `.mjs` 与 `lib/`、`oxlint-plugin-dsh/`；`lib/` 可含被包配置导入的 `.ts` 工厂；包内 `scripts/` 只允许 kebab-case `.mjs` 与同名 `.d.mts`；`files` 不得列出 `scripts` | 机械 | `scripts` |
| `RT-16`（新增） | `.kiro/` 根只允许 `settings/`、`specs/`、`steering/`；spec 目录名为 `<YYYYMMDD>-<kebab-name>`，`feature_name` 与目录名逐字一致；既有阶段/审批自洽判据不变 | 机械 | `spec` |
| `TEST-1` | `tests/` 顶层只允许 `node` / `client` / `shared` / `stubs` 与按现行留根条件的 spec；非 stubs/非根测试文件的父目录必须镜像存在于 `src/`；深层镜像与平铺由该镜像规则兜底 | 机械 | `tests` |
| `TEST-3` | `tests/stubs/` 定义为测试替身与测试辅助（宿主替身、fake、装配助手、替身自检 spec 均可放）；宿主替身名与文件以 `scripts/lib/vitest.base.ts` 替身表为唯一真源；保留跨包 stubs import 禁令 | 机械 | `tests` |
| `TEST-7` / `TEST-8` | 面集合与落点改 `tests/host/<面>`、`tests/client/<类别>`、`tests/client`；插件 Node 面各计一面，共享库按 `node` 计一面；三支归属与留根判据数值口径保留 | 机械 | `tests` |
| `DOC-3` | `@module` 格式：`src/host/<面>/<模块>` 写 `包名/host/<面>/<模块>`；`src/client` / `src/shared` 保留各自段；根入口与 `version.ts` 例外不变 | 机械 | `docs`（源码注释面） |
| `DOC-10`（新增） | `docs/` 根只允许 `规范维护.md`、`门禁规范.md` 与 `standards/`、`limits/`、`todo/`、`projects/`、`plans/`；`docs/projects` 与 `docs/plans` 的人工口径指向 `规范维护` | 机械 | `docs` |
| `TYPE-6` | 浏览器面与 Node 面隔离路径改 `src/host/**` 对 `src/client/**`；`src/shared/**` 与根文件仍不参与 | 机械 | `imports` |
| `CFG-*` / `ROUTE-*` / `LIFE-*` / `1-client-组件形态` 现行示例 | 全部现行规范性路径改 `src/host/...`；不重写带日期证据；`能力降级` / `规则集承载` 的源码引用表交迁移刷新 | 机械 | 对应既有段 |

**Dependencies**：出向：`IndexAndMaintenanceDocs` 登记本组件编号与承载行（P0），`RepositoryChecks` 按本组件条款产生消息（P0）；入向：无。**Contracts**：规范文本；不新增接口。

### LayoutModel

**Responsibilities & Constraints**

- 唯一布局常量与路径投影源；不读文件系统、不依赖包实现内容、不引入外部库。
- 删除旧 `FACE_DIRS` 六面枚举与 `DELIVERY_FACE_DIRS` 语义；保留 `NODE_FACE_DIRS`（四面）、`CLIENT_TABLE_DIRS`（十二类）、`SHARED_LIB_DIRS`、`SRC_ROOT_FILES`。插件一级目录 `PLUGIN_TOP_DIRS = ['node','client','shared']`。
- `srcPositionOf` 只做语法投影；容器合法性由 `RepositoryChecks` 判，避免把「能否归类」与「是否合法」混成一个 return 值。

```typescript
type NodeFace = 'tools' | 'commands' | 'routes' | 'behaviors'
type ClientCategory =
  | 'settings' | 'panels' | 'components' | 'menu' | 'workspace-menu' | 'legacy'
  | 'usage' | 'badge' | 'assistant' | 'behaviors' | 'i18n' | 'contracts'

interface SourcePosition {
  zone: 'node' | 'client' | 'shared'
  nodeFace?: NodeFace
  clientCategory?: ClientCategory
}

interface ImportTarget {
  pkgDir: string
  relPath: string
  srcRel: string
}

function allowedTopDirs(pkg: { isShared: boolean }): readonly string[]
function srcPositionOf(srcRel: string, isShared: boolean): SourcePosition | undefined
function isAllowedBarrel(relPath: string, pkg: { dir: string; isShared: boolean }): boolean
function resolveImporterTarget(importerRel: string, specifier: string): ImportTarget | undefined
```

| 面 / 契约 | 约定 |
| --- | --- |
| `allowedTopDirs` | 插件包返回 `['node','client','shared']`；共享库返回 `['node','client']` |
| `srcPositionOf` | 根文件、越界路径、共享库的 `shared` 返回 `undefined`；插件 `host/<面>/...` 填 `nodeFace`；`client/<类别>/...` 填 `clientCategory`；共享库 `host/...` 的 `nodeFace` 为空 |
| `isAllowedBarrel` | 插件放行 `src/index.ts`、`src/client/index.ts`、`src/host/<面>/index.ts`、`src/client/<类别>/index.ts`；共享库仅 `src/index.ts`、`src/client/index.ts`；其余层级不放行 |
| `resolveImporterTarget` | 返回 `pkgDir`、`relPath`、`srcRel`（`src/` 之后相对路径）；越出本包/非相对/解析不出归属返回 `undefined`；`srcTop` 字段移除，两个既有调用方改读 `srcRel` |
| 既有动作助手 | `actionFiles(faceDirAbs, face)` 增加面参数并按动作定义计数过滤无定义助手（0 定义不入动作文件集）；`countActionDefinitions` 签名不变、routes 形态②按 AST 排除 `path` 引用函数形参的对象字面量；`manifestActionFiles` 签名与算法不变，调用方改传 `src/host/<面>` 路径 |

**Dependencies**：出向：仅 Node `node:path` 类型运算，无 P0 外部依赖；入向：`RepositoryChecks`（P0）与测试归属计算消费本组件。**Contracts**：布局投影接口；不新增事件或状态。

### RepositoryChecks

**Responsibilities & Constraints**

- 不新增 `SEGMENTS` 项、不改 25 段名称、不新增门禁步骤；所有检查仍用 `add(clause, path, message, line?)`，每条违规带适用条款编号与路径。
- 判定面统一取 `listTrackableFiles()` / `trackableFiles()`；对任何需要判定但无法读取的输入（替身表零条、schema 解析失败等）保持「判定无法执行」而非放行。
- `oxlint-plugin-dsh` 仅改路由规则路径过滤与说明；`cfg-ast` 仅改虚拟解析文件名/注释标签；oxlint 规则名、消息条款编号不变。

| 条款 | 段 / 函数 | 判定行为（正例通过；违规落 `add`） |
| --- | --- | --- |
| `NAME-6` | `halves`：`checkHalves` + `checkSrcLayout(pkg)` | 顶层只收 `allowedTopDirs` 与两个根文件；插件 `node` 根文件/索引、非四面子目录、面内子目录、`client/<合法类别>` 内子目录、`shared` 内子目录均报违规；不越过非法一级目录重复叠报归属 |
| `NAME-5` | `barrel` / `faces`：`isAllowedBarrel`、`barrelShape`、`checkFaceBarrelCrossRefs` | barrel 路径按 LayoutModel 新集合放行；Node 面 barrel 只在 `src/host/<面>/index.ts`，Node 面互引按 `host/<面>` 面键判，client 面按 `client` 判；消息显示目标面 key |
| `PKG-1` | `packages` / `halves` / `config`：`checkNodeFacePresence`、`halfOf`、`checkHalfOwnership`、`CONFIG_SCHEMA_TARGET/MODULE` | 插件包 `src/host/behaviors` 必须存在；`src/index.ts` 按 Node 面，`src/client/**` 浏览器面，`src/shared/**` 共用面；`src/host/**` 全部归 Node 面；路径按 `src/host/...` 报出 |
| `PKG-2` | `packages`：`checkPackageRoots(pkg)` | 可入库包根直接条目：必备文件/`src/`/`tests/`、插件专属文件、`locale/zh.json`/`locale/en.json`；可选 `assets/`、`SKILL.md`、`scripts/`；禁止 `.gitignore`；出现其他包根条目或已跟踪的生成目录条目报违规；共享库保留必备/例外差异 |
| `PKG-3` | `faces`：`checkClientTableDirs` / `checkClientRootFiles` | 既有 client 十二类别与根文件判据保持；只同步文档引用，不改判定集合 |
| `PKG-5` | `packages`：`checkClientOnlyForm` | 省略检测改为 `src/host/{tools,commands,routes}` 均不存在；仍断言 `src/index.ts`、`src/client/index.ts` 存在 |
| `PKG-7` | `faces`：`checkActionFaceFiles` | 扫描目录改 `src/host/{tools,commands,routes}`；动作清单、一动作一文件按动作定义计数判定，面根无定义共用助手不计入动作文件集、`path` 引用函数形参的装配工厂不计动作定义，清单对存在助手的相对导入不算缺失、仅可入库面缺失路径报清单指向不存在（面内子目录由 `NAME-6` 报出）；错误路径显示新路径 |
| `PKG-8` | `packages`：`checkNodeSideForm` | 既有纯 Node 包浏览器侧存在性判据保持，仅交叉引用与说明路径同步 |
| `PKG-9` | `packages`：`checkPackageDirs` | 从 `packages/` 可入库面取一级目录；无 `package.json` 或包名去 `@heavenzhen999/` 后与目录名不等时，对包目录报违规 |
| `RT-2` | `package-json`：`checkPackageJson` | 非共享包一律要求 `exports["./locale/*.json"]` 存在且值为 `./locale/*.json`；其他键集、`types/default` 与共享库例外保持 |
| `RT-10` | `package-json`：`checkPackageJson` | 保留 `files` 允许集；非共享包要求列出 `locale`；`assets/` 目录存在要求列出 `assets`，`SKILL.md` 存在要求列出 `SKILL.md`；`scripts`、`src`、`tests` 等照旧报违规 |
| `RT-13` | `scripts`：`checkScripts` | 扫描 `scripts/` 可入库面：一级只允许 kebab-case `.mjs` 文件与 `lib/`、`oxlint-plugin-dsh/`；`lib/` 的 `.ts` 仅放行被包配置导入的工厂，其他文件保持 `.mjs` + kebab；扫描包内 `scripts/`：只允许平铺 kebab-case `.mjs` 与同名 `.d.mts`；既有包 `scripts` 字段仓库级命令禁令保留 |
| `RT-16` | `spec`：`checkKiroLayout` + `checkSpec` | `.kiro/` 可入库一级条目只允许三个目录；spec 目录名必须匹配 `^\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*$`；`feature_name` 不一致归 `RT-16`；既有 `phase` / 批准 / 产物缺失等元断言不带条款编号，保持原消息 |
| `TEST-1` | `tests`：`checkTests` + `checkTestMirrorDirs` | 顶层只允许 `src` 实际顶层目录加 `stubs`；除 `tests/stubs/**` 与根 spec/辅助外，测试文件父目录必须为 `src/` 存在的镜像目录（相对 `tests/` 的父路径在 `src/` 下存在）；错误带路径 |
| `TEST-3` | `tests`：`stubTable` / `checkPackageStubs` / `checkStubCrossImport` | 保留替身表解析零条失败、包 `vitest.config.ts` 声明的替身键必须命中表、对应 `tests/stubs/<file>.ts` 存在、跨包 stubs import 违规；移除 `stubNameDerivedFrom` 与 `checkStubNames` 的派生命名断言，表为名/文件唯一来源 |
| `TEST-7` / `TEST-8` | `tests`：`specFaces`、`checkTestAttribution`、留根判据 | 插件 `src/host/<面>` 计 `host/<面>` 面，共享库 `src/host/*` 计 `node` 面，client 仍按 `client/<类别>` / `client`；三支归属与留根分支逻辑保留，消息改新路径示例 |
| `DOC-10` | `docs`：`checkDocsRoot` | 从 `docs/` 可入库面取一级条目：只允许两篇文档与五个目录；其他文件或目录各报一条，不限制允许目录内部形态 |
| `TYPE-6` | `imports`：`checkFaceIsolation` + `faceOf` 改读 `srcPositionOf` | Node / 浏览器两区互相导入继续报 `R-1-CM-TYPE-6`；`shared`、根文件、越界路径仍不参与 |
| `DOC-3` | `docs`（源码注释面）：`expectedModule` | 模块标签由实际路径派生，天然给出 `包名/host/<面>/<模块>`；仅同步说明注释与删去旧面枚举文字，不改检查算法 |
| `ROUTE-*` | `routes` 与 `oxlint-plugin-dsh` | `checkRoutes` 的扫描面、oxlint 路由三规则路径过滤均改 `src/host/routes/**`；规则名、消息条款编号、判定算法不变 |

**Dependencies**：入向：LayoutModel（P0，路径投影）、`repo.mjs` 的 `listTrackableFiles` / `readJson` / `parseImports`（P0）、ClauseBaseline 条款编号（P0）；出向：`add` 结果给门禁汇总（P0）。**Contracts**：`add` 条目集合；无网络、无写文件、无事件。

### IndexAndMaintenanceDocs

**Responsibilities & Constraints**

- `docs/standards/README.md` §1 与 `docs/门禁规范.md` §1 是编号区间/摘要与承载归属的登记处；新增/改条款必须同批更新。
- `README` §3 只做目录 → 条款/判定入口的指针表，不复述规则；列固定为「目录或落点 / 主要条款 / 判定入口」，至少覆盖 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根。
- `docs/规范维护.md` §1.5 / §4 明确 `docs/projects` 一主题一文件与 `docs/plans` 冻结为维护层人工巡检，写核对步骤与依据；不把它们伪装成门禁，也不在框架层新增人工判定条款。

| 文档 | 改动 |
| --- | --- |
| `docs/standards/README.md` | `NAME` 摘要改 node 容器；`PKG` 区间扩到 `PKG-10`、摘要加包目录/包根/语义人工；`RT` 区间扩到 `RT-16`、摘要加 `.kiro`；`DOC` 区间扩到 `DOC-10`、摘要加 docs 根；`TEST` 摘要改镜像与替身表；新增 §3 按目录查表 |
| `docs/门禁规范.md` | 更新 `NAME` / `PKG` / `RT` / `TEST` / `DOC` 行的段说明与新增条款；`RT-16` 归 `spec`、`PKG-9` 归 `packages`、`DOC-10` 归 `docs`；`PKG-10` 标人工不设门禁；同步 `src/host/routes` 路径 |
| `docs/规范维护.md` | §1.5 对应 `docs/` 与 `.kiro/` 条目指向 `DOC-10` / `RT-16` 与人工巡检；§4 明确 `docs/plans` 冻结与 `docs/projects` 一主题一文件的维护层人工核对步骤；历史登记表不改写 |

**Dependencies**：入向：ClauseBaseline（P0）、`check-standards` 元断言（P0）；出向：无关运行时。**Contracts**：索引/承载/维护文档文本与 `check-standards` 解析格式一致。

## Error Handling

- **机械判定失败即报**：新增/改写的检查不捕获错误后返回空集合；`listTrackableFiles()` 失败、替身表零条、包清单读取失败沿既有通道报错或「判定无法执行」，不得静默绿。
- **违规消息**：每条检查命中必须带精确条款编号、仓库相对路径与可行动描述；段内已有路径显示规则保持；新增检查不混用多个条款编号（`PKG-10` 无门禁，不进入 `add`）。
- **未初始化迁移规格**：`.kiro/specs/20261216-directory-structure-migration` 缺 `spec.json` 仍由既有 `spec` 元断言报出，不属于规则缺陷，也不在本 spec 改动范围。
- **负例注入恢复**：夹具只在系统临时目录使用，结束时删除；不在本仓 `packages/**` 写探针；若注入失败或中断，不把残留写回工作区。
- **人工项**：`PKG-10` 与 `规范维护` 人工巡检发现不合规时记录到对应维护/复核材料，不伪造机械绿灯。

## Testing Strategy

无新增持久化测试文件；`packages/**` 保持不动，既有包测试不用于证明规则面。机械条款以临时 git 夹具做正例/负例注入，命令与条款证据见下。

| 验收面 | 正例（夹具应无新增违规） | 负例注入（应报对应条款） |
| --- | --- | --- |
| `src/` 布局与 barrel | 插件 `src/index.ts`、`src/version.ts`、`src/host/behaviors/config.ts`、`src/client/index.ts`、`src/shared/x.ts`；共享库 `src/host/x.ts`、`src/client/index.ts` | `src/tools/x.ts`、`src/host/x.ts`、`src/host/index.ts`、`src/host/behaviors/balance/x.ts`、`src/shared/sub/x.ts`、`src/shared/index.ts`、面 barrel 互引；期望 `NAME-6` / `NAME-5` |
| 包目录与包根 | 插件包含必备文件、`locale/zh.json`、`locale/en.json`、合法 `files`/`exports`；可选 `assets/` 与 `SKILL.md` 时可合规 | 包目录名与包名不一、缺 `locale/en.json`、缺 `locale` 导出键、`files` 漏 `locale`/已有 `assets`、包级 `.gitignore`、包根陌生文件；期望 `PKG-9` / `PKG-2` / `RT-2` / `RT-10` |
| 脚本与 `.kiro` / docs | `scripts/` 根 `.mjs` + `lib/` + `oxlint-plugin-dsh/`；包内 `scripts/x.mjs` 与同名 `.d.mts`；`docs/` 五目录两文档；`.kiro/` 三目录与日期 spec | `scripts/other/x.mjs`、包内 `scripts/x.d.mts` 单独出现或非 kebab、`docs/stray.md`、`.kiro/stray`、无日期 spec 目录；期望 `RT-13` / `DOC-10` / `RT-16` |
| `tests/` 与替身 | `tests/host/behaviors/x.spec.ts`、`tests/host/x.spec.ts`（共享库）、`tests/client/components/settings/x.spec.tsx`、`tests/stubs/**`、根 `tests/x.spec.ts` 条件通过 | 非镜像父目录、`tests/host/behaviors/sub/x.spec.ts`、stubs 表键缺失或文件不存在、跨包 import stubs；期望 `TEST-1` / `TEST-3`；删除的派生命名不再报 |
| 配置 / 路由路径 | 夹具 `src/host/behaviors/config.ts` 与 `src/host/routes/x.ts` 放合法形态 | 旧 `src/behaviors/config.ts`、旧 `src/routes/x.ts` 与新扫描面行为差异；期望 `CFG-*` / `ROUTE-*` 在有违规时仍报对应条款，且新路径被扫到；路由三规则在同一夹具上以项目配置运行 oxlint，确认 `src/host/routes/**` 命中、旧路径不命中 |

**验证协议（临时夹具）**

1. 在系统临时目录创建最小 git 仓库，复制/生成所需 `scripts/lib/vitest.base.ts` 与包夹具；通过 `REPO_ROOT = resolve(process.cwd())` 在夹具工作目录运行原 `scripts/check-repo.mjs <segments>`，不改本仓 `packages/**`。
2. 每个探针先跑基线、记下目标段既有条目集合；注入一条违规后确认新增条目含预期条款编号与路径；恢复后确认该新增条目消失。每个机械判据至少覆盖一条违规探针与一条合规正例。
3. 夹具安静后用日期和命令输出回填到对应条款的 `**负例复验**`（或人工条款的维护记录）；临时夹具与日志清理，仓库只保留约定改动文件。
4. 本仓库验证命令：`pnpm install --frozen-lockfile`；`pnpm check:standards` 期望 RC=0；`pnpm lint` 期望 RC=0；`pnpm fmt:check` 对改动脚本期望 RC=0；`node scripts/check-repo.mjs` 在规则提交后预期报出存量旧布局条目（记录段与条款清单），不要求此时全绿；`pnpm test` 只用于确认未触及包行为（不作为规则通过证据）。最终 `pnpm check:all` 9/9 由迁移 spec 收口。

## Migration Strategy

1. 本 spec 先按切片 A/B 落规则与判据；存量 `packages/**` 未迁时各段预期报红，不得回退或弱化判据。
2. 下游 `20261216-directory-structure-migration` 读取本设计的条款与段归属，迁移 `src/`、测试、`@module`、路径引用与包级 `.gitignore`，并刷新 `docs/limits/**`、`能力降级` / `规则集承载` 的源码引用表。
3. 迁移完成后按本设计负例面回跑，最终把 `pnpm check:all` 恢复到 9/9；期间任何目录布局、面集合、包根允许集或索引区间变更都触发本设计的 Revalidation Triggers，需先更新规则面再迁移。
