---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/verify-batch-5-dsh-figma-mcp.md
---

## 变更摘要

- PathMap 55 项（30 moved / 25 identity）：`src/{behaviors,tools,routes}/**` 整面迁入 `src/host/{behaviors,tools,routes}/`，其中 `src/tools/shared/`（2 文件）、`src/routes/shared/`（1 文件）与 `tests/tools/shared/`（1 文件）拍平；`tests/{behaviors,tools,routes}/**`（11 文件）迁入 `tests/host/`；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**` 与根级 spec 恒等
- 前置/后置校验全部通过：oldPath 30/30 存在、newPath 30 个互不重复且迁移后均存在、拍平目标位置无同名文件（未覆盖）、moved 旧路径 30/30 已移除、恒等面 25/25 未被映射改写
- 30 个 `git mv` 保留改名历史（`git diff HEAD -M --summary` 30 条 rename，相似度 80%–99%），无删除后重建；旧面目录清空后 `rmdir`，`src/` 与 `tests/` 一级已无旧面目录
- 按 PathMap 重写相对说明符 67 处、Node 面 `@module` 25 处（面根 `index.ts` 省略尾段）、测试头注与注释路径 6 处；`src/index.ts` 8 条说明符改 `./host/...`，导出名集合 `Config,apply,inject,name` 与基线逐项相同；`client`/`shared`/根入口/版本标签与 `new URL('../SKILL.md')` 保持
- 同步活文档：本包 `README.md:138,183` 与 `packages/dsh-plugin-shared/README.md:71,114` 本包 4 处路径改 `src/host/routes/...`/`tests/host/...`；`docs/standards/2-common-能力降级.md:71,72` 用例路径改 `tests/host/...` 且代码行号按实读校准 `src/index.ts:124→103`、`:131→109`；`docs/standards/1-common-规则集承载.md:89` 改为 `src/host/behaviors/bridge-client.ts:184`（实读唯一 `[...` 命中行）；`2-client-配置页形态.md`、`docs/limits/figma-mcp.md`、`cordis.patch.yml`、`SKILL.md` 无本包旧 Node 面活引用，未改
- 删除包级 `.gitignore`；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 第 1 轮评审整改（FINDINGS 1）：`src/**` 注释内 8 行旧形态路径改为仓根全路径——`src/shared/protocol.ts:15`、`src/host/tools/figma-{delete,edit,files,read,status}.ts:2`（`tools/shared/tool-runtime.ts` → `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts`）、`src/host/routes/index.ts:2`（`shared/route-face.ts` → `packages/dsh-figma-mcp/src/host/routes/route-face.ts`）、`src/host/tools/index.ts:2`（`shared/**` → 两份共用助手的仓根全路径，子目录已随拍平消失）；整改首版裸文件名被 `R-1-CM-DOC-6` 反报 2 处（174→176），改仓根全路径后回落 174、本包 0 命中；仅动注释行，导入/逻辑/无关行未改
- 残留扫描口径扩为四形态（旧面目录、`<面>/shared/`、`shared/<拍平文件>`、`shared/**`）并重跑：包内四形态 0 命中、全库活面 0 命中；冻结/历史例外 76 处（`.kiro/**` 67、`docs/plans/**` 6、`docs/todo/**` 3）按需求 4.8 未改
- 整改后验证：typecheck RC=0；test RC=0（21 文件 / 488 用例，与基线一致）；`check-repo` 本包命中 0（其余 174 处为未迁包存量）；`check-standards` RC=0；`fmt:check` RC=0（首跑仅本批 4 个已改文件超宽，收口后全绿）；8 包 601 文件 1925 条相对说明符未解析 0（本包 132 条 / 0）
- 未创建提交、未改 `tasks.md`、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有 ` M`；未改规则面 `scripts/**` 与条款语义，未改 `src/client/**`、`src/shared/**` 结构与逻辑（`tests/client/components/settings/integration-save.spec.tsx` 仅 1 条被搬迁目标的 import）

## 证据明细

- 完整证据：`task-back/verify-batch-5-dsh-figma-mcp.md`
  - §1 PathMap 生成与校验（moved 30 / identity 25、拍平 4 文件、冲突 0、逐项映射表）
  - §2 改动面与引用同步（38 文件 138/109，含预存 roadmap；30 rename + `.gitignore` 删除；67 说明符 + 25 标签 + 6 注释的逐类改写；30 个 moved 文件归一化比对）
  - §3 批内验证命令与 RC（typecheck/test 21-488、check-repo 174/本包 0、check-standards、fmt:check、8 包引用与 `new URL` 扫描、目录/深度、`check-ignore`、生成目录未混入）
  - §4 活文档同步与 `路径:行号` 核对（实读目标行：`index.ts:103` 为 attachments seam、`:109` 为 sessions seam、`bridge-client.ts:184` 为 `[...pendingCalls.values()]`）
  - §5 边界与提交状态（规则面、冻结面、版本/锁文件零改动，R-2-CM-PKG-7 无新增触发）
- 命令原始输出（未入库）：整改后复核 `/tmp/tc-figma4.log`（typecheck）、`/tmp/test-figma4.log`（21/488）、`/tmp/repo-figma4.log` 与 `/tmp/repo-figma5.log`（174 处，本包 0）、`/tmp/std-figma4.log`、`/tmp/fmt-figma4.log`（758 文件）；扫描与改写 `/tmp/scan-figma2.log`（8 包 1925/0）、`/tmp/url-figma2.log`、`/tmp/rewrite-figma.log`（92 处旧→新）、`/tmp/pathmap-figma.log`

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.1
- TASK_BRIEF: Node 面整面迁入 `src/host/`、拍平 `tools/shared`/`routes/shared`/`tests/tools/shared`、tests 镜像迁入 `tests/host/`，仅改路径/标签/注释与活文档引用；行为、导出集合、用例数（21/488）不变，`check-repo` 本包命中 0
- FILES_CHANGED: 30 个 `git mv`（`src/{behaviors,tools,routes}/**`→`src/host/**` 含拍平 3 个、`tests/{behaviors,tools,routes}/**`→`tests/host/**` 含拍平 1 个）、`packages/dsh-figma-mcp/src/index.ts`、`packages/dsh-figma-mcp/src/shared/protocol.ts`（1 行注释路径）、`packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`、`packages/dsh-figma-mcp/README.md`、删除 `packages/dsh-figma-mcp/.gitignore`、`packages/dsh-plugin-shared/README.md`、`docs/standards/1-common-规则集承载.md`、`docs/standards/2-common-能力降级.md`、`.kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-5-dsh-figma-mcp.md`、`.kiro/specs/20261216-directory-structure-migration/task-back/impl-4.1.md`
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan（Directory Structure、Modified Files）、System Flows F1/F2、Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）、Testing Strategy、Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后 21 文件 / 488 用例与 `src/index.ts` 导出集合 `Config,apply,inject,name` 逐项不变
- TESTS_RUN: 整改后复核——`pnpm -C packages/dsh-figma-mcp typecheck` RC=0；`pnpm -C packages/dsh-figma-mcp test --maxWorkers=1` RC=0（21 文件 / 488 用例）；`node scripts/check-repo.mjs` RC=1 但本包 0 命中（174 处为未迁包存量）；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0；8 包 1925 条相对说明符未解析 0（本包 132/0）；导出集合 8/8 不变；残留四形态扫描 0（冻结例外 76 处）
- CONCERNS: ① `docs/standards/2-client-配置页形态.md` 本包 client 面引用（`:258`、`:286`）行号相对当前实现属功能迭代后的存量漂移（评审 FYI 2 判该点不阻塞本批）：`src/client/**` 未移动、漂移早于本 spec，需求 7.3 只允许 client 侧路径文本同步，就地校准会把无关功能修正混入机械迁移，故未改并建议另开独立修正票；② 3 个测试文件的导入换行由本批路径变长触发 `oxfmt` 重排（仅格式）；③ 三处 `路径:行号` 的行号校准（`index.ts:103/109`、`bridge-client.ts:184`）均按实读目标行执行并留证；④ `src/**` 注释新引用一律写仓根全路径，裸文件名会被 `R-1-CM-DOC-6` 反报
- EVIDENCE: `task-back/verify-batch-5-dsh-figma-mcp.md`（含 PathMap 逐项、改写清单、RC 与实读行号）
