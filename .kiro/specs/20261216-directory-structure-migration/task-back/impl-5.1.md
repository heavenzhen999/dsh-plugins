---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/verify-batch-7-dsh-prompt-hub.md
---

## 变更摘要

- PathMap 70 项（12 moved / 58 identity）：`src/{behaviors,routes}/**` 整面迁入 `src/host/{面}/`，其中 `src/routes/shared/`（2 文件）拍平到 `src/host/routes/`；`tests/{behaviors,routes}/**`（4 文件）迁入 `tests/host/{面}/`；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**`、`tests/` 根级 spec 与包根元文件恒等
- 前置/后置校验全部通过：oldPath 12/12 存在、newPath 12 个互不重复且迁移后均存在、拍平目标位置无同名文件（未覆盖）、moved 旧路径 12/12 已移除、恒等面 58/58 未被映射改写（`.gitignore` 按需求 5.1 删除，位置未迁移）；迁移后复跑后置校验仍 0 坏项
- 12 个 `git mv` 保留改名历史（`git diff --cached HEAD -M --summary` 12 条 rename，相似度 83%–99%），无删除后重建；旧面目录清空后 `rmdir`，`src/` 一级与 `tests/` 一级已无旧面目录
- 按 PathMap 重写相对说明符 34 处（moved 侧 29 + `src/index.ts` 5，含 1 条 `import()` 动态说明符）、Node 面 `@module` 9 处（8 src + 1 test；面根 `index.ts` 省略尾段）、注释内路径 4 处、测试内路径常量/深度 7 处；`src/index.ts` 转出集合 `name,inject,apply,Config` 与基线逐项相同；`client`/`shared`/根入口/版本标签保持
- 随拍平改写 2 处布局断言（`tests/host/routes/prompts.spec.ts`，属需求 3.3 的路径断言同步）：①「清单导入集合 = 动作文件集合」由 `shared/` 子目录过滤改为 `FACE_HELPERS` 按名过滤；②「`routes/shared/` 不建 index.ts」改为「`host/routes/` 面内平铺不建 barrel」（断言助手落面根 + 面内子目录数 0）
- 同步活文档：`packages/dsh-plugin-shared/README.md:52,65,69,70,108` 本包 5 条路径改 `src/host/behaviors/store.ts`；`packages/dsh-prompt-hub/README.md:32` 两条结构路径改 `src/host/routes/`、`src/host/behaviors/`；`docs/limits/prompt-hub.md` 无 Node 面路径（未改，版本号与限制描述文本不变）；三份标准文档中本包引用仅恒等 client 面与带日期反查/负例记录，未改
- 删除包级 `.gitignore`；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 旧 Node 面路径残留扫描（全库 tracked，两形态：旧面目录与包内相对形态）活引用 0；冻结/历史例外 27 处（`.kiro/**` 21、`docs/plans/**` 4、`docs/todo/**` 1、`docs/standards` 带日期负例记录 1）按需求 4.8 未改
- 批内验证（含上游规则修复后复跑）：typecheck RC=0；test RC=0（23 文件 / 565 用例，与基线一致）；`check-repo` 本包命中 **0**（余 100 处全属未迁包 cost-panel，`R-2-CM-PKG-7` 全库 0）；`check-standards` RC=0；`fmt:check` RC=0（首跑仅 2 个本批已改文件不合规，收口后 758 文件全绿）；8 包 2055 条相对说明符未解析 2（均为既有例外，本包 162/0）；`git diff --cached HEAD -M --summary` 12 rename + 1 delete；目录面内仅文件、面文件仓库相对深度 6；PathMap 后置校验 0 坏项
- 首轮报的 `R-2-CM-PKG-7` 误报已由上游规则修复：`c01e075e`（装配工厂不按路由动作定义计数：`path` 引用所在/外层函数形参的对象字面量不计）+ `c0d1d5fb`（设计同步），两条均在本批 HEAD 祖先内；本批未改 `scripts/**` 与条款，复跑后条款与判据口径一致，无需改代码、未增删导入或导出
- 未创建提交、未改 `tasks.md`、未 reset、未重做 PathMap、未触碰 `.kiro/steering/roadmap.md` 既有 ` M`；未改冻结面 `src/client/**`、`src/shared/**` 结构/逻辑、`tests/stubs/**`、共享库源码、`docs/plans/**`、`docs/todo/**`、版本与 lockstep 文件

## 证据明细

- 完整证据：`task-back/verify-batch-7-dsh-prompt-hub.md`
  - §1 PathMap 生成与校验（moved 12 / identity 58、拍平 2 文件、冲突 0、逐项映射表）
  - §2 改动面与引用同步（17 文件 73/69；12 rename + `.gitignore` 删除；34 说明符 + 9 标签 + 4 注释 + 7 测试路径常量；11/12 moved 文件归一化后逐行相同，余 2 为 `oxfmt` 换行与布局断言同步）
  - §3 批内验证命令与 RC（typecheck/test 23-565、check-repo 100 处/本包 0/`R-2-CM-PKG-7` 0、check-standards、fmt:check、8 包引用与 `new URL` 扫描、PathMap 后置校验、目录/深度、`check-ignore`、生成目录未混入）
  - §4 活文档同步与 `路径:行号` 核对（实读目标行：shared README 5 条指向 `src/host/behaviors/store.ts` 的 `:9-13` 导出/使用点；README:32 两个面目录存在；规则集承载 `:89`/`:140` 为恒等 client 面带日期反查记录的存量漂移，已实测并记入 CONCERNS，未改）
  - §5 规则修复复核（首轮误报成因、`c01e075e`/`c0d1d5fb` 处置、复跑零命中、cost-panel 不受影响）
  - §6 边界与提交状态（规则面、冻结面、版本/锁文件零改动）
- 命令原始输出（未入库）：`/tmp/pathmap-ph.json`、`/tmp/rewrite-ph.log`、`/tmp/tc-ph3.log`、`/tmp/test-ph3.log`、`/tmp/repo-ph2.log`（100 处，本包 0）、`/tmp/std-ph3.log`、`/tmp/fmt-ph3.log`（758 文件）、`/tmp/scan-imports.mjs`（2055/2）、`/tmp/postcheck-ph.py`（PathMap 后置）

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 5.1
- TASK_BRIEF: Node 面整面迁入 `src/host/`、拍平 `routes/shared/`、tests 镜像迁入 `tests/host/`，仅改路径/标签/注释与活文档引用；行为、导出集合、用例数（23/565）不变，`check-repo` 本包命中 0
- FILES_CHANGED: 12 个 `git mv`（`src/{behaviors,routes}/**`→`src/host/**`，含拍平 2 个；`tests/{behaviors,routes}/**`→`tests/host/**`）、`packages/dsh-prompt-hub/src/index.ts`、`packages/dsh-prompt-hub/tests/faces-layout.spec.ts`（1 行注释路径）、删除 `packages/dsh-prompt-hub/.gitignore`、`packages/dsh-prompt-hub/README.md`、`packages/dsh-plugin-shared/README.md`、`task-back/verify-batch-7-dsh-prompt-hub.md`、`task-back/impl-5.1.md`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan（Directory Structure、Modified Files）、System Flows F1/F2、Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）、Testing Strategy、Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后 23 文件 / 565 用例与 `src/index.ts` 导出集合 `name,inject,apply,Config` 逐项不变
- TESTS_RUN: `pnpm -C packages/dsh-prompt-hub typecheck` RC=0；`pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` RC=0（23 文件 / 565 用例）；`node scripts/check-repo.mjs` RC=1（100 处全属未迁包 cost-panel，**本包 0**、`R-2-CM-PKG-7` 0）；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0（758 文件）；8 包 2055 条相对说明符未解析 2（既有例外，本包 162/0）；导出集合 4/4 不变；PathMap 后置校验 0 坏项
- CONCERNS: ① `packages/dsh-plugin-shared/README.md` 的通配条目（`:60,61,63` 的 `packages/*/src/routes/shared/route-face.ts` 等）仍覆盖未迁包 cost-panel，按分批量级未改，留待批次 8 或收口统一处理。② `tests/host/routes/prompts.spec.ts` 两处布局断言是拍平后机械搬迁无法绕开的同步（`shared/` 目录消失），改后仍取同一条 `R-1-CM-NAME-5` 与「清单 = 动作文件集合」语义，供评审确认。③ `docs/standards/1-common-规则集承载.md:89` 引用的 `dsh-prompt-hub/src/client/behaviors/panel-state.ts:108` 为迁移前存量漂移（该行现为空行，同类 `[...coll]` 在 `:79`/`:111`）；`:140` 的 `contracts/css-modules.d.ts:12:3` 亦为漂移（该文件 11 行、`export default classes` 在 `:8`）。两处均为恒等 client 面、内容是带日期反查记录的历史读数，改写会篡改当时读数且无法判定对应哪一处，按「不猜」未改。④ `docs/standards/2-common-跨包共享与复制.md:28` 保留旧路径属 2026-12-01 带日期负例复验记录（需求 4.8 例外），其中夹具文件本不存在。
- EVIDENCE: `task-back/verify-batch-7-dsh-prompt-hub.md`（PathMap 逐项、改写清单、RC、实读核对与规则修复复核）
