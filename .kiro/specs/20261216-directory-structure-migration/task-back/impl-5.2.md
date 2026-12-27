---
STATUS: READY_FOR_REVIEW
TASK: 5.2
RC: 0
EVIDENCE: task-back/verify-batch-8-dsh-cost-panel.md
---

## 变更摘要

- PathMap 181 项（94 moved / 87 identity）：`src/{behaviors,routes,tools}/**` 整面迁入 `src/host/{面}/`、`tests/{behaviors,routes,tools}/**` 迁入 `tests/host/{面}/`；拍平 27 个文件（`src/behaviors/{balance,usage}/` 才 14、`src/routes/shared/` 3、`src/tools/shared/` 1、`tests/behaviors/{balance,usage}/` 8、`tests/routes/shared/` 1）；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**`、5 个根级 spec 与包根元文件恒等
- 前置/后置校验全部通过：oldPath 94/94 存在、newPath 94 个互不重复、拍平目标同名冲突 0（未覆盖任何文件）、newPath 迁移后 94/94 存在且 oldPath 94/94 已移除、恒等面 87/87 未被映射改写位置（`.gitignore` 按需求 5.1 删除）
- 94 个 `git mv` 保留改名历史（`git diff --cached HEAD -M` 94 rename / 相似度 77%–99%），无删除后重建；旧面目录清空后 `rmdir`，`src/` 顶层仅 `client/ host/ shared/ + index.ts version.ts`、`tests/` 顶层仅 `client/ host/ shared/ stubs/ + 5 根级 spec`
- 按 PathMap 重写 513 处：389 条相对说明符 + 6 条 `new URL(..., import.meta.url)` + 4 处注释内仓/包相对路径 + 31 处裸面路径注释 + 83 条 `@module`（src 43/43、tests 40 条；余 11 个测试文件迁移前本无标签，未新增）；其中 client 面 3 处裸面注释误加 `host/` 前缀已在第 1 轮评审整改中还原，净保留 510 处；`src/index.ts` 转出改 `./host/...` 且导出集合 `name,inject,apply,Config,ConfigValues` 与基线逐项相同；`client`/`shared`/根入口/版本标签保持
- 归一化比对（路径 token / `@module` / 空白逗号）证明 94 个 moved 文件与 9 个被改恒等文件**仅路径文本差异**（0 处非路径差异）；`src/client/**`、`src/shared/**` 只动注释内路径（`shared/config.ts` 的 5 条 `../shared/*` 说明符一度被归一化，已还原为原形态、说明符零改动），`tests/stubs/**` 零改动
- 格式化收口：首跑 `fmt:check` 9 个文件红（本批 8 个 + 共享库 README），仅对这些文件 `oxfmt`；拍平后 import 变短使 `state.ts` 净减 5 行、`instance-item.ts` 净减 6 行，`docs/limits/cost-panel.md` 中该文件 11 处行号按 difflib 对齐平移 -5 并逐行实读确认与 HEAD 原行逐字相同
- 同步活文档：`docs/limits/cost-panel.md` 16 行（仅路径 + 上述行号；版本标签集合与限制描述文本逐项不变）、`packages/dsh-plugin-shared/README.md` 11 行（本包路径 + 通配条目 `packages/*/src/routes/shared/route-face.ts`→`…/src/host/routes/route-face.ts`、`packages/*/src/routes/**`→`…/src/host/routes/**`）、`docs/standards/2-common-能力降级.md` 登记表 6 行、`docs/standards/1-common-规则集承载.md` 2 行、包 `README.md` 2 行；`cordis.patch.yml` 与 `2-client-配置页形态.md` 无本包 Node 面路径（未改）
- 第 1 轮评审整改（REM-1–REM-4）：client 面 3 处注释误加 `host/` 前缀还原为 `behaviors/status-tier.ts`（`src/client/behaviors/status-tier.ts` 实读存在，两文件恢复与 HEAD 一致并退出改动面）；`tests/host/routes/instances.spec.ts:2` 的悬空 `host/routes/instances.ts|instance.ts` 改为真实落点 `instance-collection.ts|instance-item.ts`；对改动面 95 条路径 token 做存在性核验（含 `src/client/**`、`src/shared/**` 与测试注释）悬空 0；计数改为不含证据 109 文件 / 570 / 552、含证据 3 个文档 112 文件 / 754 / 552
- 跨包残留 1 处同批修复：`dsh-git-worktree/src/host/behaviors/fork-inherit.ts:24` 注释引用本包旧路径，`check-repo` 首跑 1 处（`R-1-CM-DOC-6`）→ 改为 `src/host/behaviors/usage-index.ts:358-365` 后复跑全库 0
- 删除包级 `.gitignore`；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 批内验证：typecheck RC=0；test RC=0（84 文件 / 1869 用例，与基线一致）；`check-repo` RC=0（全库零违规、本包 0）；`check-standards` RC=0；`fmt:check` RC=0（758 文件）；8 包 1961 条相对说明符未解析 2（既有例外，本包 813/1 为冻结 stubs 存量）；旧 Node 面路径活引用 0（冻结/历史例外 192 处单列，其中活跃面 8 处全为带日期负例复验）
- 未创建提交、未改 `tasks.md`、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有 ` M`；未改规则面 `scripts/**` 与冻结点位（`src/client/**` 零改动——整改中把 2 个文件的注释还原为 HEAD 形态；`src/shared/**` 仅注释内路径、说明符零改动；`tests/stubs/**`、共享库源码、`docs/plans/**`、`docs/todo/**`、版本与 lockstep 文件、`package.json`/锁文件零改动）

## 证据明细

- 完整证据：`task-back/verify-batch-8-dsh-cost-panel.md`
  - §1 PathMap 生成与校验（moved 94 / identity 87、拍平 27、冲突 0、逐组映射表、面级文件数与基线逐面相同）
  - §2 改动面与引用同步（代码与活文档 109 文件 570/552、全量暂存 112 文件 754/552（含 impl/verify/review 3 份）；94 rename + 1 delete；513 处改写分类（净保留 510）；9 个恒等文件仅说明符/注释；格式化净减行的等价性）
  - §3 批内验证命令与 RC（typecheck/test 84-1869、check-repo 0、check-standards、fmt:check 758、8 包引用 1961/2、`new URL` 17、导出集合、残留扫描 0/192、目录与深度、PathMap 后置、`-M --summary`、`check-ignore`、生成目录与 TODO）
  - §4 活文档同步与 `路径:行号` 核对（limits 16 行与版本标签不变、state.ts 行号平移实读、存量漂移清单、共享库 README 通配条目、两份标准文档条目、跨包引用、62 条路径存在性）
  - §5 第 1 轮评审整改（REM-1–REM-4 逐项问题/处理/复核）
  - §6 边界与提交状态（规则面/冻结面零改动、暂存清单、原始输出路径）
- 命令原始输出（未入库）：`/tmp/cp-pathmap.json`、`/tmp/rewrite-cp.log`、`/tmp/tc-cp2.log`、`/tmp/test-cp2.log`、`/tmp/repo-cp.log`+`/tmp/repo-cp2.log`、`/tmp/std-cp.log`、`/tmp/fmt-cp2.log`、`/tmp/cp-scan-imports.mjs`、`/tmp/cp-residue2.mjs`、`/tmp/cp-verify-struct.mjs`、`/tmp/cp-normalize-check.py`、`/tmp/cp-line-drift.mjs`、`/tmp/cp-doc-diff.mjs`、`/tmp/cp-doc-paths.mjs`。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 5.2
- TASK_BRIEF: Node 面整面迁入 `src/host/`、拍平 4 个 src 与 3 个 tests 二级目录、tests 镜像迁入 `tests/host/`，仅改路径/标签/注释与活文档引用；行为、导出集合、用例数（84/1869）不变，`check-repo` 本包命中 0
- FILES_CHANGED: 94 个 `git mv`（`src/{behaviors,routes,tools}/**`→`src/host/**`，含拍平 18；`tests/{behaviors,routes,tools}/**`→`tests/host/**`，含拍平 9）、`packages/dsh-cost-panel/src/index.ts`、`src/shared/{config,protocol,types}.ts`、`tests/recovery-three-face.spec.tsx`、`tests/three-face-consistency.spec.tsx`、`tests/client/components/settings/{add-instance-chain,delete-chain}.spec.tsx`、`packages/dsh-cost-panel/README.md`、删除 `packages/dsh-cost-panel/.gitignore`、`docs/limits/cost-panel.md`、`packages/dsh-plugin-shared/README.md`、`docs/standards/2-common-能力降级.md`、`docs/standards/1-common-规则集承载.md`、`packages/dsh-git-worktree/src/host/behaviors/fork-inherit.ts`、`task-back/verify-batch-8-dsh-cost-panel.md`、`task-back/impl-5.2.md`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3 ｜ DESIGN_CHECKED: File Structure Plan（Directory Structure、Modified Files、拍平映射表）、System Flows F1/F2、Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）、Testing Strategy、Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后 84 文件 / 1869 用例、导出集合 `name,inject,apply,Config,ConfigValues` 逐项不变，且 94+9 文件归一化后 0 处非路径差异
- TESTS_RUN: 513 处改写逐项目标核验（整改前坏项 5、整改后 0）+ 改动面 95 条路径 token 复扫悬空 0；整改后复跑 `pnpm -C packages/dsh-cost-panel typecheck` RC=0；`test --maxWorkers=1` RC=0（84 文件 / 1869 用例）；`node scripts/check-repo.mjs` RC=0；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0（758 文件）；最终态（证据与回执定稿后）五项再跑一遍 RC 均 0（84 文件 / 1869 用例不变）；8 包 1961 条相对说明符未解析 2（既有例外，本包 813/1）；PathMap 后置 0 坏项；94 rename（77%–99%）+ 1 delete；`check-ignore` 4/4
- CONCERNS: ① `docs/standards/2-common-能力降级.md:64-69` 的代码列 `src/index.ts:194/212/226/241/271/349` 迁移前即未指向对应 `ctx.get`（实读现值 `:112/122/131/139/153/206`），按「保留行号后缀、不猜」未改，建议另立刻度校正票。② `docs/limits/cost-panel.md` 内多条既有行号在 HEAD 即越界或漂移（`:270-273,321`、`balance-scheduler.ts:752/773`、`instance-ops.ts:61-65` 等），非本批引入，记入证据未改；本批仅平移了被格式化影响符号的 state.ts 行号。③ 活跃面残留 8 处旧路径全为带日期负例复验记录（2026-11-29/12-01，按需求 4.8 保留），另有冻结面 184 处；④ `docs/plans/**`、`docs/todo/**`、`.kiro/**` 的历史记录未动（需求 4.8）。
- EVIDENCE: `task-back/verify-batch-8-dsh-cost-panel.md`（PathMap 逐组、改写分类、RC、活文档与行号实读、边界与暂存状态）
