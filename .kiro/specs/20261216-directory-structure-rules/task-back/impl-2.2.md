---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `scripts/check-repo.mjs` 的 `tests` 段按设计 `TEST-1` / `TEST-7` / `TEST-8` 切换：
  - 顶层允许集改取 `allowedTopDirs(pkg)`（插件 `node` / `client` / `shared`，共享库 `node` / `client`）加 `stubs`；根 spec 与根辅助文件继续留根豁免（根非 spec helper 不参与 TEST-8）；非法一级目录报 `R-1-CM-TEST-1` 后不再叠报归属。
  - 新增 `checkTestMirrorDirs(pkg, path, local)`：除 `tests/stubs/**` 与 `tests/` 根 spec / 辅助外，测试文件父目录必须在 `src/` 下存在同名镜像目录，否则 `R-1-CM-TEST-1`。
  - `specFaces()` 改消费 `resolveImporterTarget()` 与 `srcPositionOf()`：插件 Node 面键为 `host/<面>`，共享库 Node 统一计 `node` 面，client 为 `client/<类别>` / `client`；`checkTestAttribution()` 保留单面、多面共同祖先与留根数值口径，消息随新路径；`tests/stubs/**` 的替身、fake、装配助手与替身自检 spec 不参与归属，非 spec 辅助文件不参与归属。
  - `R-1-CM-TEST-3` 保留替身表解析零条失败、包 `vitest.config.ts` 声明命中表、`tests/stubs/<file>.ts` 存在与跨包 stubs import 违规；删除 `stubNameDerivedFrom`、`checkStubNames` 及 `PLATFORM_SCOPE`，替身文件名只由替身表 `file` 字段决定。
- 边界遵守：仅改 `scripts/check-repo.mjs` 的 `tests` 段及其 `src-scan` 导入调用点；未新增 helper 文件或持久化测试文件；未改 `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其他 spec 产物；未创建提交；临时夹具建在系统临时目录并在用后删除。

## 证据明细

完整原始输出（命令、RC、探针原文、整仓失败清单）落盘于 `task-back/impl-2.2.log`（`.gitignore` 的 `*.log` 忽略，未入库）。关键读数：

- RED（`git archive HEAD scripts` 旧脚本 + 新布局夹具）：新布局正例被旧 tests 段误报 `R-1-CM-TEST-3: 替身文件名 arbitrary-name.ts 不与被替身包名 @deepseek-ai/dsh-timeout 同源` 与 `R-1-CM-TEST-7: 按 import 重算的应落目录是 tests/client/components/settings/，实际在 tests/stubs/`；`tests/host/behaviors/sub/x.spec.ts`、错面 spec 与共享库根单面 spec 均未触发新判据，仅复现上述两条旧误报。
- GREEN（改动后脚本，临时 git 夹具，用后删除）：
  - 正例（新布局插件 + 共享库）`node scripts/check-repo.mjs tests` RC=0，含 `tests/host/behaviors/x.spec.ts`、同目录 helper、`tests/client/components/settings/x.spec.tsx`、多面共同祖先 `tests/client/multi.spec.tsx`、`tests/shared`、`tests/stubs` 的 fake / 装配助手 / 自检 spec、根多面 spec、根 helper、共享库 `tests/host/x.spec.ts` 与 client 类别测试；替身表任意文件名 `arbitrary-name` 零误报。
  - 负例：
    - `tests/tools/probe.spec.ts`、`tests/behaviors/probe.spec.ts` → `R-1-CM-TEST-1`（允许集 `node / client / shared / stubs`）。
    - `tests/host/behaviors/ghost/helper.ts` → `R-1-CM-TEST-1: 测试文件的父目录在 src 侧不存在镜像目录：src/host/behaviors/ghost`。
    - `tests/host/behaviors/sub/x.spec.ts` → `R-1-CM-TEST-1`（镜像父目录缺失）+ `R-1-CM-TEST-7`（镜像下沉路径不存在）。
    - `tests/host/routes/placed.spec.ts` 导入 `src/host/behaviors/x.ts` → `R-1-CM-TEST-7: 按 import 重算的应落目录是 tests/host/behaviors/，实际在 tests/host/routes/`。
    - `tests/shared/multi.spec.tsx` 跨 Node 面与 client 面 → `R-1-CM-TEST-7: 跨 2 个面（client/settings、host/behaviors）...`。
    - 插件与共享库根单面 spec → `R-1-CM-TEST-8`；共享库根 `node` 面单面命中确认新面键有效。
    - 表加 `ghost-stub` 声明但缺 `tests/stubs/missing-double.ts` → `R-1-CM-TEST-3` 缺替身文件；声明 `not-in-table` → `R-1-CM-TEST-3` 不在表；跨包 import `../../../../dsh-plugin-shared/tests/stubs/ui-primitives` → `R-1-CM-TEST-3`；替身表零条 → `R-1-CM-TEST-3` 判定无法执行。
- 仓库内验证：`node --check scripts/check-repo.mjs` RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix scripts/check-repo.mjs` RC=0；`pnpm exec oxfmt --check scripts/check-repo.mjs` RC=0；`pnpm check:standards` RC=0；`git diff --check` RC=0；tests 段检索无 TODO/TBD/FIXME。
- 整仓 `node scripts/check-repo.mjs` RC=1（277 处）= 163 处任务 2.1 既有迁移边界 + 113 处旧 `tests/<旧面>` 顶层目录的 `R-1-CM-TEST-1`（下游迁移 spec 承接）+ 既有 `.kiro/specs/20261216-directory-structure-migration/spec.json` 缺 `spec.json`；未改 `packages/**`，未弱化判据。
- 关联规格：需求 3.1、3.2、3.3、3.4、3.5、3.6、6.1；设计 `LayoutModel`、`RepositoryChecks` 的 `TEST-1` / `TEST-3` / `TEST-7` / `TEST-8`、`Error Handling`、`Testing Strategy`、`实施切片与提交原子性`。
