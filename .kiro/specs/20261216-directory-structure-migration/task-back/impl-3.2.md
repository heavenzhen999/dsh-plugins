---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/verify-batch-4-dsh-open-in-editor.md
---

## 变更摘要

- PathMap 77 项（27 moved / 50 identity）：`src/behaviors/**`、`src/routes/**` 整面迁入 `src/host/{behaviors,routes}/`，其中 `src/behaviors/core/`（7 文件）与 `src/routes/shared/`（2 文件）拍平；`tests/behaviors/**`（9）、`tests/routes/**`（4）迁入 `tests/host/`；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**` 与根级 spec 恒等
- 前置/后置校验全部通过：oldPath 77/77 存在、newPath 27 个互不重复且迁移后均存在、拍平目标位置无同名文件（未覆盖）、moved 旧路径 27/27 已移除、恒等面 50/50 未被映射改写
- 27 个 `git mv` 保留改名历史（`git diff HEAD -M --summary` 27 条 rename，相似度 62%–99%），无删除后重建；旧面目录清空后 `rmdir`，`src/` 与 `tests/` 一级已无旧面目录
- 按 PathMap 重写相对说明符（59 处）、Node 面 `@module` 标签（18 处，面根 `index.ts` 省略尾段）、测试头注与注释路径文本；`src/index.ts` 4 条说明符改 `./host/...`，导出名集合 `Config,apply,inject,name` 与基线逐项相同
- 同步活文档：`packages/dsh-plugin-shared/README.md:60,62,112,113` 本包 5 处路径改 `src/host/routes/...`；`docs/standards/2-common-能力降级.md:80` 行号校准 `client/index.ts:197→102`（恒等 `client/` 面，属存量漂移实读校准）；本包 README、`cordis.patch.yml`、`docs/limits/open-in-editor.md`、`1-common-规则集承载.md`、`2-client-配置页形态.md` 无旧 Node 面活引用，未改
- 删除包级 `.gitignore`；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 验证（规则修复后 HEAD `155db2b5` 复核）：typecheck RC=0；test RC=0（33 文件 / 635 用例，与基线一致）；`check-repo` 本包命中 0（其余 210 处为未迁包存量）；`check-standards` RC=0；`fmt:check` RC=0；8 包 580 文件 2017 条相对说明符未解析 18 条全部可解释、本包未解析 0；`src/index.ts` 转出集合 8/8 不变
- 原 `R-2-CM-PKG-7` 阻塞（面清单把 0 动作的面根助手 `route-deps.ts` 反报缺失）由上游规则修复 `8a9b80eb`（`absentOnDisk` 改用可入库面路径存在性）与 `155db2b5`（同步规则 spec design）解除；本包源码/`routes/index.ts` 自首次采集以来未改动，未加清单条目、改名或调导入形态换绿
- 未创建提交、未改 `tasks.md`、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有 ` M` 改动；`src/client/**` 与 `src/shared/**` 内容未改（仅 `config.ts` 注释路径）

## 证据明细

- 完整证据：`task-back/verify-batch-4-dsh-open-in-editor.md`
  - §1 PathMap 生成与校验（moved 27 / identity 50、拍平 9 文件、冲突 0、收尾复核坏项 0）
  - §2 改动面与引用同步（33 文件 107/90，含预存 roadmap；27 rename、`.gitignore` 删除、逐文件改动依据）
  - §3 批内验证命令与 RC（含 18 条未解析说明符的逐条解释、`new URL` 扫描、目录与深度、`check-ignore`）
  - §4 活文档同步与 `路径:行号` 核对（实读目标行）
  - §5 原阻塞诊断与上游修复复核（`13b5b460` 首采 1 处命中 → `155db2b5` 复核 0 处；总处数 211 → 210）
  - §6 边界与提交状态
- 命令原始输出：`/tmp/tc-3.2b.log`（typecheck）、`/tmp/test-3.2b.log`（33/635）、`/tmp/repo-3.2b.log`（check-repo 210 处，本包 0）、`/tmp/std-3.2b.log`（check-standards）、`/tmp/fmt-3.2b.log`（fmt 758 文件）、`/tmp/scan-3.2b.log`（8 包引用与导出集合）；均未入库

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: Node 面整面迁入 `src/host/`、拍平 `behaviors/core` 与 `routes/shared`、tests 镜像迁入，仅改路径/标签/注释与活文档引用；行为、导出集合、用例数（33/635）不变，`check-repo` 本包命中 0
- FILES_CHANGED: 27 个 `git mv`（`src/{behaviors,routes}/**`→`src/host/{behaviors,routes}/**` 含拍平 9 个、`tests/{behaviors,routes}/**`→`tests/host/**`）、`packages/dsh-open-in-editor/src/index.ts`、`packages/dsh-open-in-editor/src/shared/config.ts`、删除 `packages/dsh-open-in-editor/.gitignore`、`packages/dsh-plugin-shared/README.md`、`docs/standards/2-common-能力降级.md`（:80 行号 197→102 存量漂移校准）、`.kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-4-dsh-open-in-editor.md`、`.kiro/specs/20261216-directory-structure-migration/task-back/impl-3.2.md`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan（Directory Structure、Modified Files）、System Flows F1/F2、Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）、Testing Strategy、Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后 33 文件 / 635 用例与 `src/index.ts` 导出集合 `Config,apply,inject,name` 逐项不变
- TESTS_RUN: `pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` RC=0（33 文件/635 用例）；`node scripts/check-repo.mjs` RC=1 但本包 0 命中（210 处为未迁包存量）；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0；8 包相对说明符 2017 条未解析 18 条（16 条 `./locale/*.json` 通配、1 条他包既有跨目录写法、1 条构建期资产目录），本包未解析 0；导出集合 8/8 不变
- EVIDENCE: `.kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-4-dsh-open-in-editor.md`（PathMap 校验、改动面、验证命令与 RC、行号核对、上游修复复核、边界与提交状态）
