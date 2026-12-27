---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/verify-batch-2-dsh-session-notification.md
---

## 变更摘要

- 以 `git mv` 迁移本包 Node 面（无二级目录）：`src/behaviors/config.ts`、`src/routes/{index,voice}.ts` → `src/host/{behaviors,routes}/`；`tests/behaviors/{config,scaffold}.spec.ts`、`tests/routes/{host-entry,voice}.spec.ts` → `tests/host/{behaviors,routes}/`，保留改名历史
- PathMap 42 项（7 moved / 35 identity）校验通过：oldPath 迁移前存在、newPath 互不重复且迁移后存在、恒等面未被映射改写
- `src/index.ts` 转出 `./behaviors/config.ts` → `./host/behaviors/config.ts`、import 改 `./host/routes/index.ts`，导出名集合 `Config,HostConfig,apply,inject,name` 不变
- 按新位置重算相对 import/动态 `import()`/测试 `PKG_ROOT` 深度（含 `tests/client/behaviors/engine.spec.ts` 指向新源的 import）；Node 面源文件 `@module` 加 `host/<面>` 段，测试 `@module` 同步为 `tests/host/routes/*`，`client`/`shared`/根入口/版本标签保持
- `src/host/routes/voice.ts` 的 `new URL('../assets/voice/', import.meta.url)` 保持原串：该常量按 `lib/index.js` 同级解析资产（构建入口/产物位置不变），改 `../../` 会破坏运行期；已重建 `lib/` 并以真实 `apply` 用例验证
- 同步活文档引用：包 README `:56,115` 与共享库 README `:112,113` 的本包路径改 `src/host/routes/voice.ts` / `tests/host/...`；`src/client/behaviors/voice-cache.ts:2` 注释 `routes/voice.ts`→`host/routes/voice.ts`
- 校正 `docs/standards/1-common-规则集承载.md:89,90` 本包行号：`engine.ts:329/:346`→`:246/:263`（实测 `[...roots.keys()]` 遍历行）、`sounds.spec.ts:69`→`:60`（实测 `instance = this`）；`2-common-能力降级.md` 无本包行、`2-client-配置页形态.md:126` 仅恒等面路径未改
- 删除包级 `.gitignore`；`git check-ignore` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 命中根 `.gitignore` L3/L5/L9/L29
- 批内验证：typecheck RC=0；build RC=0；test RC=0（19 文件/275 用例，与基线一致）；check-repo 本包命中 0（余 265 处为其他未迁包）；check-standards RC=0；8 包相对 import 扫描 1925 条未解析 0；导出集合不变；活引用旧路径扫描 0 命中
- 未创建提交、未改 `tasks.md`、未触碰预存 roadmap 改动；残留扫描单列冻结/历史 `.kiro/specs/**` 与本批证据、需求 4.8 裸旧路径例外 `2-common-插件包骨架.md:167`

## 证据明细

| 项 | 命令 / 命令结果 | 证据位置 |
| --- | --- | --- |
| PathMap 校验 | 42 项，7 moved / 35 identity；old 前存在、new 去重 42 且后存在、moved 旧路径 7/7 已移除、恒等面 35/35 未映射改写 | `task-back/verify-batch-2-dsh-session-notification.md` §1 |
| 改动面 | `git diff HEAD -M --name-status`：本包 3 源重命名 + 4 测试重命名 + 3 文件修改 + README + `.gitignore` 删除，共享库 README 1 文件、标准文档 1 文件 | 同上 §2 |
| typecheck / build / test | `pnpm -C packages/dsh-session-notification typecheck` RC=0；`build` RC=0；`test --maxWorkers=1` RC=0；Test Files 19 passed / Tests 275 passed（基线 19/275） | 同上 §3 |
| 规则面检查 | `node scripts/check-repo.mjs` RC=1（余 265 处为其它未迁包）；`packages/dsh-session-notification/` 命中 0、`session-notification` 命中 0；`node scripts/check-standards.mjs` RC=0 | 同上 §3 |
| 相对 import / 导出集 | 8 包 601 文件、1925 条相对说明符未解析 0；8 包导出名集合逐包不变，本包仅来源路径变化 | 同上 §3 |
| 结构 / 残留 | `src/host/{behaviors,routes}/`、`tests/host/{behaviors,routes}/` 仅文件、最大深度 6、无旧面目录；全库固定串扫描仅 `.kiro/specs/**` 历史/日志与当批证据；活引用 `git grep`（排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`）RC=1 无命中；包内旧形态扫描 0 命中 | 同上 §3 |
| 标准文档行号校正 | `docs/standards/1-common-规则集承载.md:89` 的 `engine.ts:329/:346`→`:246/:263`（实读为 `for (const rootId of [...roots.keys()])` 两处）；`:90` 的 `sounds.spec.ts:69`→`:60`（实读 `instance = this`） | 同上 §4 |
| 活文档核对 | 包 README `:56,115` 与共享库 README `:112,113` 已同步且目标存在；`2-common-能力降级.md` 无本包行；`2-client-配置页形态.md:126` 恒等面路径存在；`docs/limits/session-notification.md` 与 `cordis.patch.yml` 无旧 Node 面路径未改 | 同上 §4 |
| 忽略规则 | 删除包级 `.gitignore` 后 `git check-ignore -v` 4/4 命中根 `.gitignore` L3/L5/L9/L29 | 同上 §5 |
| 提交状态 | 未创建提交；本批改动保留于暂存区/工作区；roadmap 预存改动未触碰；冻结/规则面未触碰 | 同上 §6 |

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.2
- TASK_BRIEF: 将 dsh-session-notification Node 面整面迁入 `src/host/{behaviors,routes}/` 与 `tests/host/{behaviors,routes}/`，保持恒等面位置、转出集合、逻辑与用例数不变，同步路径引用、校正本包标准文档行号并删除包级 `.gitignore`
- FILES_CHANGED: docs/standards/1-common-规则集承载.md, packages/dsh-plugin-shared/README.md, packages/dsh-session-notification/.gitignore(删), packages/dsh-session-notification/README.md, packages/dsh-session-notification/src/index.ts, packages/dsh-session-notification/src/client/behaviors/voice-cache.ts, packages/dsh-session-notification/src/behaviors/config.ts→src/host/behaviors/config.ts, packages/dsh-session-notification/src/routes/index.ts→src/host/routes/index.ts, packages/dsh-session-notification/src/routes/voice.ts→src/host/routes/voice.ts, packages/dsh-session-notification/tests/client/behaviors/engine.spec.ts, packages/dsh-session-notification/tests/behaviors/config.spec.ts→tests/host/behaviors/config.spec.ts, packages/dsh-session-notification/tests/behaviors/scaffold.spec.ts→tests/host/behaviors/scaffold.spec.ts, packages/dsh-session-notification/tests/routes/host-entry.spec.ts→tests/host/routes/host-entry.spec.ts, packages/dsh-session-notification/tests/routes/voice.spec.ts→tests/host/routes/voice.spec.ts, .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-2-dsh-session-notification.md, .kiro/specs/20261216-directory-structure-migration/task-back/impl-2.2.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan, System Flows F1/F2, Components and Interfaces (Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明), Testing Strategy, Error Handling
- RED_PHASE_OUTPUT: N/A — 纯目录/路径/注释迁移任务，不改运行期行为且无新增行为测试；既有 19 文件/275 用例作为回归守护（签名与用例数不变）
- TESTS_RUN: `pnpm -C packages/dsh-session-notification typecheck` RC=0；`pnpm -C packages/dsh-session-notification build` RC=0；`pnpm -C packages/dsh-session-notification test --maxWorkers=1` RC=0（19 文件/275 用例全通过，与基线一致）；`node scripts/check-repo.mjs` RC=1（余 265 处均非本包，本包命中 0）；`node scripts/check-standards.mjs` RC=0；8 包相对 import 扫描 1925 条未解析 0；`src/index.ts` 导出集不变；`git check-ignore` 4/4 命中根 `.gitignore`；活引用旧 Node 面扫描 0 命中
- EVIDENCE: .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-2-dsh-session-notification.md（完整批内证据与 PathMap/行号/残留扫描明细）、.kiro/specs/20261216-directory-structure-migration/task-back/impl-2.2.md（本回执）
