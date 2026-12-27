---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/verify-batch-1-dsh-ui-plus.md
---

## 变更摘要

- 以 `git mv` 迁移本包 Node 面：`src/behaviors/config.ts` → `src/host/behaviors/config.ts`、`tests/behaviors/config.spec.ts` → `tests/host/behaviors/config.spec.ts`（保留改名历史，无二级目录）
- PathMap 32 项（2 moved / 30 identity）校验通过：oldPath 迁移前存在、newPath 互不重复且迁移后存在、恒等面未被映射改写
- `src/index.ts` 转出说明符 `./behaviors/config.ts` 改为 `./host/behaviors/config.ts`，导出名集合 `Config,apply,name` 不变
- 重算相对 import（`../../shared/config.ts` / `../../../src/...`），同步 Node 面 `@module dsh-ui-plus/host/behaviors/config` 与 `src/shared/config.ts`、README 的路径注释
- 删除包级 `.gitignore`；`git check-ignore` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 命中根 `.gitignore`
- 校正 `docs/standards/1-common-规则集承载.md:76` 本包行号 `contracts.ts:111`→`:86`（实读 `:86` 为三段形态注释、`:65-66` 为 `EFFORT_PREFIX` 全角空格说明）；共享库 README、`docs/limits`、其余标准文档无本包旧 Node 面路径未改
- 残留扫描区分例外：全库原始命中仅冻结/历史 `.kiro/specs/**`（含忽略 `task-back/*.log`）、当批证据与忽略构建产物 `lib/index.js`；活引用扫描（排除冻结面）0 命中，未改冻结/历史文件
- 批内验证：typecheck RC=0；test RC=0（14 文件/208 用例，与基线一致）；check-repo ui-plus 命中 0；check-standards RC=0；8 包相对 import 扫描 1702 条未解析 0
- 未创建提交、未改 `tasks.md`、未触碰预存 roadmap 改动；本批证据落盘 `task-back/verify-batch-1-dsh-ui-plus.md`

## 证据明细

| 项 | 命令 / 命令结果 | 证据位置 |
| --- | --- | --- |
| PathMap 校验 | 32 项，2 moved / 30 identity；old 前存在、new 去重 32 且后存在、旧路径已移除、恒等面未映射 | `task-back/verify-batch-1-dsh-ui-plus.md` §1 |
| 改动面 | `git diff HEAD -M --name-status`：标准文档本包行号 1 处修改、`.gitignore` 1 删除、包内 3 修改、2 重命名（R080/R097） | 同上 §2 |
| typecheck | `pnpm -C packages/dsh-ui-plus typecheck` RC=0 | 同上 §3 |
| 测试 | `pnpm -C packages/dsh-ui-plus test --maxWorkers=1` RC=0；Test Files 14 passed / Tests 208 passed（基线 14/208） | 同上 §3 |
| 规则面检查 | `node scripts/check-repo.mjs` RC=1（余 277 处为其它未迁包）；`packages/dsh-ui-plus/` 命中 0、`ui-plus` 命中 0；`node scripts/check-standards.mjs` RC=0 | 同上 §3 |
| 相对 import / 导出集 | 8 包 1702 条相对说明符未解析 0；仅 ui-plus 转出来源路径变化，导出名集合逐包不变 | 同上 §3 |
| 结构 / 残留 | `src/host/behaviors/`、`tests/host/behaviors/` 仅文件、深度 6；全库原始扫描命中仅冻结/历史 `.kiro/specs/**`、当批证据与忽略 `lib/index.js`；活引用扫描 `git grep`（排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`）RC=1 无命中 | 同上 §3 |
| 标准文档行号校正 | `docs/standards/1-common-规则集承载.md:76` 的 `contracts.ts:111`→`:86`；实读 `:86` 为 `formatModelLine` 三段已落地显示文本 JSDoc，`:65-66` 为全角空格分隔注释与 `EFFORT_PREFIX = '\u3000'`；`contracts.spec.ts` 路径存在 | 同上 §4 |
| 活文档核对 | 本包 README `:96` 已同步；共享库 README/其余标准文档/limits 无本包旧 Node 面路径；所有本包路径引用存在 | 同上 §4 |
| 忽略规则 | 删除包级 `.gitignore` 后 `git check-ignore -v` 4/4 命中根 `.gitignore` L3/L5/L9/L29 | 同上 §5 |
| 提交状态 | 未创建提交；本批改动保留于暂存区/工作区；roadmap 预存改动未触碰；冻结/历史文件未触碰 | 同上 §6 |

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.1
- TASK_BRIEF: 将 dsh-ui-plus Node 面整面迁入 `src/host/behaviors/` 与 `tests/host/behaviors/`，保持恒等面位置、转出集合、逻辑与用例数不变，同步路径引用、校正本包标准文档行号并删除包级 `.gitignore`
- FILES_CHANGED: docs/standards/1-common-规则集承载.md, packages/dsh-ui-plus/.gitignore(删), packages/dsh-ui-plus/README.md, packages/dsh-ui-plus/src/index.ts, packages/dsh-ui-plus/src/behaviors/config.ts→src/host/behaviors/config.ts, packages/dsh-ui-plus/src/shared/config.ts, packages/dsh-ui-plus/tests/behaviors/config.spec.ts→tests/host/behaviors/config.spec.ts, .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-1-dsh-ui-plus.md, .kiro/specs/20261216-directory-structure-migration/task-back/impl-2.1.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan, System Flows F1/F2, Components and Interfaces (Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明), Testing Strategy, Error Handling
- RED_PHASE_OUTPUT: N/A — 纯目录/路径/注释迁移任务，不改运行期行为且无新增行为测试；既有 14 文件/208 用例作为回归守护（签名与用例数不变）
- TESTS_RUN: `pnpm -C packages/dsh-ui-plus typecheck` RC=0；`pnpm -C packages/dsh-ui-plus test --maxWorkers=1` RC=0（14 文件/208 用例全通过，与基线一致）；`node scripts/check-repo.mjs` RC=1（余 277 处均非本包，ui-plus 命中 0）；`node scripts/check-standards.mjs` RC=0；8 包相对 import 扫描 1702 条未解析 0；`src/index.ts` 导出集不变；`git check-ignore` 4/4 命中根 `.gitignore`；活引用旧 Node 面扫描 0 命中
- EVIDENCE: .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-1-dsh-ui-plus.md（完整批内证据与 PathMap/行号/残留扫描明细）、.kiro/specs/20261216-directory-structure-migration/task-back/impl-2.1.md（本回执）
