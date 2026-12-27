---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- `scripts/lib/src-scan.mjs`：按设计 `LayoutModel` 更新布局投影——删除旧 `FACE_DIRS` / `DELIVERY_FACE_DIRS`，新增 `PLUGIN_TOP_DIRS = ['node','client','shared']`；`allowedTopDirs()` 返回插件三目录 / 共享库两目录；新增 `srcPositionOf(srcRel, isShared)`（根文件、越界一级目录与共享库 `shared/` 返 `undefined`，Node 面与 client 类别按新路径投影）；`isAllowedBarrel()` 放行集合改为包入口、`src/client/index.ts`、`src/host/<面>/index.ts`、`src/client/<类别>/index.ts`（共享库仅前两项）；`resolveImporterTarget()` 移除 `srcTop`、改返回 `srcRel`。
- `scripts/check-repo.mjs`：`checkHalves` 切到新 `allowedTopDirs`，新增 `checkSrcLayout(pkg)`（`host/` 根禁文件/索引、仅四面子目录、Node 面内 / client 合法类别内 / `shared/` 内平铺，共享库只留顶层例外）；`halfOf` / `faceOf` / `checkFaceIsolation` 改消费 `srcPositionOf` 与 `srcRel`（`TYPE-6` 改为 `src/host/**` 对 `src/client/**`）；`checkFaceBarrelCrossRefs` 改扫 `src/host/<面>/index.ts`，目标按 `host/<面>` / `client` 面键判；`checkActionFaceFiles` / `checkClientOnlyForm` / `checkRoutes` 扫描面与消息路径改 `src/host/...`；`CONFIG_SCHEMA_TARGET` / `CONFIG_SCHEMA_MODULE` 改 `src/host/behaviors/config.ts` / `./host/behaviors/config.ts`；新增 `checkNodeFacePresence()` 在 `packages` 段对插件包报缺 `src/host/behaviors`（`R-2-CM-PKG-1`）；`barrelShape` 与相关注释同步新路径；`expectedModule` 注释同步 `node` 路径段（算法不变）。
- `scripts/oxlint-plugin-dsh/index.mjs`：路由族判定面 `ROUTE_FACE_SRC` 以及生命周期族对路由区的排除 `ROUTES_SRC` 改 `packages/*/src/host/routes/**`，相关说明注释同步；规则名与条款编号不变。
- `scripts/lib/cfg-ast.mjs`：`defaultTokensOf()` 虚拟解析文件名改 `host/behaviors/config.ts`，`volatileShapeHits` 注释改 `src/host/behaviors/config.ts`。
- 边界遵守：未改 `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其他 spec 产物；未新增 helper 文件或持久化测试文件；未创建提交。tests 段镜像/替身语义按边界留给 2.2（仅更新了其中一处旧路径注释示例），`specFaces` 仍按旧面键运行，无 `srcTop` 读取与运行时崩溃。
- 任务 Brief 自审：验收标准（新布局正例零新增违规；旧顶层目录 / `host/` 根文件 / 面内子目录 / barrel 越层 / Node↔client 互引 / 旧路由路径 / 旧配置路径探针报预期条款；新增 Node 行为面存在性检查；`src/host/routes/**` 被扫到、旧 `src/routes/**` 不再当前；oxlint 与 cfg-ast 不再引用旧路径）均由探针与源码检索确认；设计要求的新布局常量、`srcPositionOf` / `isAllowedBarrel` / `resolveImporterTarget` 契约、`allowedTopDirs`、`checkNodeFacePresence`、消息带条款编号与仓库相对路径均落地；无 TODO/TBD/FIXME 残留。

## 证据明细

完整原始输出（所有命令输出、RC、探针原文）落盘于 `task-back/impl-2.1.log`（`.gitignore` 的 `*.log` 忽略，未入库）。以下为关键读数：

### 临时 git 夹具探针（系统临时目录，用后删除）

- RED（`HEAD` 旧脚本 + 修正后的新布局夹具，`CHECK_REPO` 指向 `git archive HEAD scripts` 解出的旧脚本）：
  - `positive`（8 段）RC=1：新布局合法文件被误报 `R-1-CM-NAME-6`（`src/host` 不在旧顶层白名单）×3、`R-1-CM-NAME-5`（`host/routes/index.ts` barrel）×1、`R-1-HS-CFG-1`（落点与导出形态）×2；`neg-new-route-hit` RC=0（新 `src/host/routes/**` 未被旧 `routes` 段扫到）；`neg-missing-behaviors` RC=0（缺 `behaviors` 无判据）；`neg-old-route` RC=1 且旧 `src/routes/old.ts` 报 `R-1-HS-ROUTE-2`；`neg-old-config` 仍按旧路径判。
- GREEN（同一夹具与探针，改动后脚本）：
  - `positive`（`packages halves barrel faces imports config routes docs`，插件 + 共享库新布局）RC=0，零违规。
  - `neg-old-top-tools`：`packages/dsh-demo/src/tools/x.ts` → `R-1-CM-NAME-6: src 下的目录只允许 node / client / shared，出现 tools`。
  - `neg-node-root-file`：`src/host/x.ts` → `R-1-CM-NAME-6: src/host 根只允许四个面目录，出现文件 x.ts`。
  - `neg-node-root-index`：`src/host/index.ts` → `R-1-CM-NAME-6` + `R-1-CM-NAME-5: barrel 落在 Node 容器根 host/index.ts`。
  - `neg-face-subdir`：`src/host/behaviors/balance/x.ts` → `R-1-CM-NAME-6`（面内须平铺）。
  - `neg-client-subdir`：`src/client/components/settings/sub/x.ts` → `R-1-CM-NAME-6`（类别内须平铺）。
  - `neg-shared-subdir`：`src/shared/sub/x.ts` → `R-1-CM-NAME-6`（shared 须平铺）。
  - `neg-shared-index`：`src/shared/index.ts` → `R-1-CM-NAME-5`。
  - `neg-face-cross`：`src/host/routes/index.ts` 导入 `../behaviors/config.ts` → `R-1-CM-NAME-5: 面 barrel 不收同包其它面的导入：说明符 ../behaviors/config.ts 指向 host/behaviors 面`。
  - `neg-node-client-import` / `neg-client-node-import`：`R-1-CM-TYPE-6`（Node 侧面不得 import 浏览器侧面 / 反向）。
  - `neg-old-config`：旧 `src/behaviors/config.ts`（含 `z.object(`）→ `R-1-CM-NAME-6` + `R-1-HS-CFG-1: 配置 schema 未落在 src/host/behaviors/config.ts（落点）`。
  - `neg-old-config-export`：`src/index.ts` 从 `./behaviors/config.ts` 转出 `Config` → `R-1-HS-CFG-1: Config 的值转出必须来自 ./host/behaviors/config.ts（导出形态）`。
  - `neg-old-route`：旧 `src/routes/old.ts` 的路径字面量在 `routes` 段零命中（仅 `halves` 报 `R-1-CM-NAME-6`），确认旧路径不再作为当前判定面。
  - `neg-new-route-hit`：`src/host/routes/x.ts` 注入绝对路径字面量 → `R-1-HS-ROUTE-2: 路由路径字面量落在 src/host/routes/ 内`（`packages/dsh-demo/src/host/routes/x.ts:12`），确认新路径被扫到。
  - `neg-missing-behaviors`：删除 `src/host/behaviors` → `packages/dsh-demo/src/host/behaviors: R-2-CM-PKG-1: 缺少 Node 行为面目录（插件包 src/host/ 下须有 behaviors/）`。
  - `neg-shared-lib-shared`：`packages/dsh-plugin-shared/src/shared/x.ts` → `R-1-CM-NAME-6: src 下的目录只允许 node / client，出现 shared`；`probe-shared-lib-node-subdir`（共享库 `src/host/sub/x.ts`）RC=0，确认共享库不适用四面子目录/平铺判据。
  - `neg-old-module-tag`：`src/host/behaviors/config.ts` 仍写 `@module dsh-demo/behaviors/config` → `R-1-CM-DOC-3`，应为 `dsh-demo/host/behaviors/config`；新写法在 `positive` 的 `docs` 段零违规。
- LayoutModel / cfg-ast 直接断言（`/tmp` 临时脚本，33 项）：`allowedTopDirs`、`srcPositionOf`、`isAllowedBarrel`、`resolveImporterTarget` 全部 PASS，`MODEL_PROBE_OK`；`parseFile('host/behaviors/config.ts', 破语法)` 返回 `file = host/behaviors/config.ts`。源码检索 `srcTop` / `DELIVERY_FACE_DIRS` 为 0 处；旧顶层目录路径示例在四个改动脚本中已清除。
- oxlint 路由目标探针（临时夹具 + 项目 `.oxlintrc.json`，插件经 `scripts` 符号链接）：新路径 `packages/dsh-demo/src/host/routes/probe.ts` 报 `dsh(route-factory) R-1-HS-ROUTE-1`（RC=1）；旧路径 `packages/dsh-demo/src/routes/old-probe.ts` RC=0；两文件同跑仅新路径命中（RC=1）。

### 仓库内验证命令

- `node --check`：4 个改动脚本逐个 RC=0（`scripts/lib/src-scan.mjs`、`scripts/check-repo.mjs`、`scripts/oxlint-plugin-dsh/index.mjs`、`scripts/lib/cfg-ast.mjs`）。
- `oxlint --config .oxlintrc.json --format=unix <4 个改动脚本>`：RC=0。
- `oxfmt --check <4 个改动脚本>`：RC=0（4 files，All matched files use the correct format）。
- `pnpm check:standards`：RC=0（`19 个族登记、145 条条款、31 条规则登记 / 31 条启用`）。
- `node scripts/check-repo.mjs`（全仓，存量旧布局迁移边界）：RC=1，164 处 = 163 处新判据命中的存量旧布局（`R-1-CM-NAME-6` 128、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8，均由迁移 spec 承接，未弱化判据）+ 既有外部项 `.kiro/specs/20261216-directory-structure-migration/spec.json` 缺 `spec.json`；完整清单在 log。
- `node scripts/check-repo.mjs spec`：RC=1，仅上述既有外部项 1 处。
- `git diff --check`：通过；`git status --porcelain` 仅新增改动 4 个脚本（另含任务前既有 ` M .kiro/steering/roadmap.md` 与两份未跟踪 spec 目录）；无临时夹具或日志留在仓库工作树。
- 关联规格：需求 1.1、1.2、1.3、1.5、1.6、5.2、6.1；设计 `LayoutModel`、`RepositoryChecks`、`File Structure Plan` 的 `Modified Files` / `不变文件与边界理由` / `实施切片与提交原子性`、`Testing Strategy`、`Error Handling`。
