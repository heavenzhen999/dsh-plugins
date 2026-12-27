---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/verify-batch-6-dsh-git-worktree.md
---

## 变更摘要

- PathMap 118 项（50 moved / 68 identity）：`src/{behaviors,commands,tools,routes}/**` 整面迁入 `src/host/{面}/`，其中 `src/behaviors/core/`（4 文件）、`src/tools/shared/`（2）、`src/routes/shared/`（1）拍平；`tests/{behaviors,commands,tools,routes}/**`（21 文件）迁入 `tests/host/{面}/`，其中 `tests/behaviors/core/`（4）拍平；`commands` 面按实际存在迁入（src 2 + tests 2）；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**`、`tests/` 根级 spec 与包根元文件恒等
- 前置/后置校验全部通过：oldPath 50/50 存在、newPath 50 个互不重复且迁移后均存在、拍平目标位置无同名文件（未覆盖）、moved 旧路径 50/50 已移除、恒等面 68/68 未被映射改写（`.gitignore` 按需求 5.1 删除，位置未迁移）
- 50 个 `git mv` 保留改名历史（`git diff --cached HEAD -M --summary` 50 条 rename，相似度 92%–99%），无删除后重建；旧面目录清空后 `rmdir`，`src/` 与 `tests/` 一级已无旧面目录
- 按 PathMap 重写相对说明符 112 处（38 文件）、Node 面 `@module` 36 处（29 src + 7 tests；面根 `index.ts` 省略尾段）、注释内仓根路径 2 处；`src/index.ts` 10 条说明符改 `./host/...`（9 import + `Config` 再导出），导出集合 `name,inject,apply,Config` + 类型 `WorktreeMessageSource` 与基线逐项相同；`client`/`shared`/根入口/版本标签保持
- 同步活文档：`packages/dsh-plugin-shared/README.md:62,64,65` 本包 3 条路径改 `src/host/routes/route-face.ts`（2）、`src/host/behaviors/manager.ts`（1）；`docs/limits/git-worktree.md:16` 改 `src/host/behaviors/manager.ts`（版本号与限制描述文本未改，diff 仅 1 行）；`docs/standards/2-common-能力降级.md:73-78` 6 行路径 + 行号按实读校准（sessions 7 处、agents 2 处、workspaceRegistry/git.ts 各 1、client 面 uiWorkspace 2 与 openInEditorMenu 1）；`docs/standards/1-common-规则集承载.md:75` 改 `src/host/behaviors/manager.ts:59`（实读该行为 `isValidRefName` 的字符类正则判定）
- `docs/standards/2-client-配置页形态.md`（无本包 Node 面源码路径）、包 `cordis.patch.yml`（无路径）、根 README（仅插件名）与本包 README（无旧 Node 面路径）未改；包 README 中 5 行 7 处 `src/host/*`、`tests/host/*` 属更早布局的存量文档漂移（本批起点即不存在），按不猜映射未动，记入 CONCERNS
- 删除包级 `.gitignore`；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 旧 Node 面路径残留扫描（全库 tracked，两形态：旧面目录与面内二级目录）活引用 0；冻结/历史例外 40 处（`.kiro/**` 32、`docs/plans/**` 5、`docs/todo/**` 3）按需求 4.8 未改
- 批内验证：typecheck RC=0；test RC=0（42 文件 / 894 用例，与基线一致）；`check-repo` 本包命中 0（其余 117 处为未迁包 cost-panel/prompt-hub 存量）；`check-standards` RC=0；`fmt:check` RC=0（首跑仅本批 2 个已改文件不合规，收口后全绿）；8 包 1961 条相对说明符未解析 1（批次 2 已登记的 voice 资产目录例外，本包 281 条 / 0）；`git diff --cached HEAD -M --summary` 50 rename + 1 delete；目录面内仅文件、最大深度 6
- 未创建提交、未改 `tasks.md`、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有 ` M`；未改规则面 `scripts/**` 与条款语义，未改 `src/client/**`、`src/shared/**` 结构与逻辑（`src/shared/config.ts:9` 仅 1 行注释路径，需求 4.1 允许）

## 证据明细

- 完整证据：`task-back/verify-batch-6-dsh-git-worktree.md`
  - §1 PathMap 生成与校验（moved 50 / identity 68、拍平 11 文件、冲突 0、逐项映射表）
  - §2 改动面与引用同步（57 文件 165/164；50 rename + `.gitignore` 删除；112 说明符 + 36 标签 + 2 注释；49/50 moved 文件归一化后逐行相同，余 1 为 `oxfmt` 导入换行）
  - §3 批内验证命令与 RC（typecheck/test 42-894、check-repo 117/本包 0、check-standards、fmt:check、8 包引用与 `new URL` 扫描、目录/深度、`check-ignore`、生成目录未混入）
  - §4 活文档同步与 `路径:行号` 核对（实读目标行：`index.ts:80/94/159/167` 为 sessions 读取、`:97/179` 为 agents、`workspace.ts:62` 为 workspaceRegistry、`git.ts:44` 为 subprocess、`client/index.ts:196/430` 为 uiWorkspace、`:345` 为 openInEditorMenu、`manager.ts:59` 为 `isValidRefName` 字符类正则）
  - §5 边界与提交状态（规则面、冻结面、版本/锁文件零改动，R-2-CM-PKG-7 无新增触发）
- 命令原始输出（未入库）：`/tmp/pathmap-gitworktree.log` 与 `.json`、`/tmp/rewrite-gitworktree.log`、`/tmp/tc-gw.log`、`/tmp/test-gw.log`（42/894）、`/tmp/repo-gw2.log`（117 处，本包 0）、`/tmp/std-gw2.log`、`/tmp/fmt-gw.log`+`/tmp/fmt-gw3.log`（758 文件）、`/tmp/scan-gw3.log`（8 包 1961/1）、`/tmp/compare-moved.py`

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.2
- TASK_BRIEF: Node 面整面迁入 `src/host/`、拍平 `behaviors/core`/`tools/shared`/`routes/shared`/`tests/behaviors/core`、tests 镜像迁入 `tests/host/`，仅改路径/标签/注释与活文档引用；行为、导出集合、用例数（42/894）不变，`check-repo` 本包命中 0
- FILES_CHANGED: 50 个 `git mv`（`src/{behaviors,commands,tools,routes}/**`→`src/host/**` 含拍平 7 个、`tests/{behaviors,commands,tools,routes}/**`→`tests/host/**` 含拍平 4 个）、`packages/dsh-git-worktree/src/index.ts`、`packages/dsh-git-worktree/src/shared/config.ts`（1 行注释路径）、删除 `packages/dsh-git-worktree/.gitignore`、`packages/dsh-plugin-shared/README.md`、`docs/limits/git-worktree.md`、`docs/standards/1-common-规则集承载.md`、`docs/standards/2-common-能力降级.md`、`task-back/verify-batch-6-dsh-git-worktree.md`、`task-back/impl-4.2.md`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan（Directory Structure、Modified Files）、System Flows F1/F2、Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）、Testing Strategy、Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后 42 文件 / 894 用例与 `src/index.ts` 导出集合 `name,inject,apply,Config` + 类型 `WorktreeMessageSource` 逐项不变
- TESTS_RUN: `pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm -C packages/dsh-git-worktree test --maxWorkers=1` RC=0（42 文件 / 894 用例）；`node scripts/check-repo.mjs` RC=1 但本包 0 命中（117 处为未迁包存量）；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0；8 包 1961 条相对说明符未解析 1（批次 2 既有例外，本包 281/0）；导出集合 5/5 不变；残留两形态扫描活引用 0（冻结例外 40 处）
- CONCERNS: ① 本包 README 的 5 行 7 处 `src/host/*`、`tests/host/*` 引用属 20261101 src-faces 迁移前的更早布局漂移（本批起点即不存在，`git ls-files` 无 `src/host`），映射不确定（`settings.ts` 无对应文件），按不猜映射未改，建议另开独立文档漂移票；② `docs/standards/2-common-能力降级.md` 本包 client 面两行（`:77,78`）行号为恒等面存量漂移（`src/client/index.ts` 现 490 行，原 `:554` 越界），按需求 4.5「真实行号」就地校准为 `:196,430,:345`，与 figma 批次对恒等 `src/index.ts` 行号的处理同口径；③ `src/host/routes/remove.ts` 的导入因路径变长触发 `oxfmt` 换行（仅格式）；④ `src/index.ts:87` 注释内 `路径:行号` 后缀由 `:114-116` 校准为 `:94-96`（原值越界，该文件 101 行）
- EVIDENCE: `task-back/verify-batch-6-dsh-git-worktree.md`（PathMap 逐项、改写清单、RC 与实读行号）
