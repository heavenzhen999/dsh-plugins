# Brief: 20261216-directory-structure-migration

> 定位：迁移面 spec。依赖 `20261216-directory-structure-rules` 的条款与判据；本 spec 不改条款、判据或索引。
> 上游：`20261216-directory-structure-rules`、已拍板的目标目录模型与 2026-12-16 目录结构盘点。
> 下游：无；之后的插件代码按新布局新增，不再回溯本 spec。

## Problem

规则将把 Node 侧面四个面（`behaviors`、`commands`、`routes`、`tools`）收进 `src/host/`，同时要求在 `node` 面内和 `tests/` 镜像目录内拍平二级目录、删除包级 `.gitignore`。存量插件包仍使用旧布局：Node 面直接在 `src/` 根、面内还有 `balance/`、`usage/`、`core/`、`shared/` 等二级目录，测试也按旧层级放置；不迁移则新判据无法收口，包级路径引用也会失真。

## Current State

- 8 个插件包都存在 `src/host` 的前身目录：`src/behaviors/` 必在（`config.ts` 等），`src/tools/`、`src/commands/`、`src/routes/` 按包存在；共享库 `dsh-plugin-shared` 已经是 `src/host/` + `src/client/`，不在搬迁范围。
- Node 面内的二级目录：`dsh-cost-panel/src/behaviors/{balance,usage}`、`dsh-git-worktree/src/behaviors/core`、`dsh-open-in-editor/src/behaviors/core`，以及多个包的 `src/tools/shared/`、`src/routes/shared/`；这些在迁入 `src/host/` 后会超出路径深度 6，按已拍板决定拍平。
- `tests/` 按现行布局镜像面；存在对应 `tests/behaviors/{balance,usage,core}`、`tests/tools/shared` 等二级目录。`tests/stubs/` 的位置与内容形态由规则 spec 定义，本次不迁移（文件仍可在 `tests/stubs/`）。
- 7 个包有包级 `.gitignore`（`dsh-open-design-mcp` 与 `dsh-plugin-shared` 无）；新规则禁止包级 `.gitignore`，需删除这 7 份，根 `.gitignore` 兜底。
- README、`docs/limits/**`、源码注释/测试字符串中有指向 `src/<面>/...` 等旧路径的引用；`docs/plans/**` 属冻结历史，不回改。
- `src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**` 保持当前位置与职责，不迁入 `host/`。

## Desired Outcome

- 8 个插件包的 Node 侧面都处于 `src/host/{behaviors,tools,commands,routes}/`（按包实际存在）；Node 面内无子目录，原二级目录文件拍平到面根；路径深度仍为 6。
- `tests/` 镜像为 `tests/host/<面>/` 与 `tests/client/<类别>/` 等并拍平，测试文件与源文件的归属一致；非 spec 辅助文件与 `tests/stubs/` 按规则 spec 定义处理，不混入搬迁。
- 所有受影响的相对 import、`@module` 标签、测试内路径断言、README/`docs/limits` 等路径引用都指向新路径；无 `src/behaviors` 等旧面路径残留（冻结的 `docs/plans/**` 与历史 spec 除外）。
- 7 份包级 `.gitignore` 删除，仅保留根 `.gitignore`。
- 规则 spec 已收口、迁移完成后 `pnpm check:all` 9/9、各包 typecheck/test 通过；不改运行期行为、功能、版本号或规则文本。

## Approach

依赖 `20261216-directory-structure-rules` 收口后，按包分批做机械搬迁：`git mv` 将各 Node 面迁入 `src/host/`，将二级目录中的文件按语义拍平到面根（必要时按语义改文件名解决重名），同步 import、`@module`、测试镜像与断言、路径引用；删除包级 `.gitignore`。共享库与 `client`/`shared` 不搬；规则判据驱动验收，发现规则缺口返回规则 spec，不在迁移里补规则。

## Scope

- **In**：8 插件包 `src/` 中四个 Node 面的 `src/host/` 迁移与拍平；对应 `tests/host/` 迁移与拍平；import 路径、`@module`、测试与注释中的路径引用；包 README、`docs/limits/**` 等非冻结文档的路径引用；7 份包级 `.gitignore` 删除；迁移后的 typecheck/test/`pnpm check:all` 证据。
- **Out**：条款、判据、索引、门禁/维护文档等规则面文件；运行期行为、功能、配置语义、版本发布与 lockstep；`src/client/**`、`src/shared/**`、`src/index.ts`、`src/version.ts` 的移动；共享库现有 `src/host/` + `src/client/` 结构；`tests/stubs/` 的形态调整；冻结的 `docs/plans/**` 与历史 spec 文本；UI 屏级设计。

## Boundary Candidates

- 迁移批次：按包并行（各包文件互斥）还是按「Node 源码 → tests → 文档路径引用 → 门禁复验」串行；哪些包必须同批处理（例如同包源码与测试、共享镜像文件）。
- 拍平命名：二级目录文件迁到面根时的重名冲突如何命名、是否需要同步 `@module`、导入与测试路径。
- 路径引用边界：`docs/limits/**`、包 README、根 README、源码注释与测试字符串中旧路径的机器扫描口径；冻结面如何排除。
- `.gitignore` 删除与根 `.gitignore` 覆盖的核对清单；`lib/`/`node_modules/` 产物不纳入修改。

## Out of Boundary

- 不修改任何条款、判据、`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`。
- 不做功能新增、缺陷修复、运行期行为或文案改动；不升版本、不改版本 lockstep 文件、不生成发布产物。
- 不迁移 `tests/stubs/` 或重新定义测试替身；不改 `docs/plans/**` 与既有已收口 spec 规格产物。
- 不顺手整理无关的 `client/`、`shared/` 或共享库结构。

## Upstream / Downstream

- **Upstream**：`20261216-directory-structure-rules` 的条款与判据；目标目录模型（`host/` 父目录、深度 6、拍平、包根白名单、stubs 定义）。
- **Downstream**：无；迁移后仓内目录进入新稳态，后续功能 spec 按新路径落文件。

## Existing Spec Touchpoints

- **Extends**：`20261026-spec-standard-structure` 与 `20261101-spec-src-faces` 完成的旧目录收敛由本 spec 按 `src/host/` 新口径继续迁移；旧 spec 的冻结文本不回改。
- **Adjacent**：`20261216-directory-structure-rules`（必须先收口）；`20261101-spec-gate-faces`（判据先行、迁移后置的同类两段式）；影响到的包级功能 spec 仅作为行为/测试语义参照，不在本 spec 修改其规格产物。

## Constraints

- 规则 spec 必须先收口；规则 spec 与迁移 spec 的提交分开，迁移提交不夹带规则文件。
- 搬移一律 `git mv` 保留历史；不改变运行期逻辑；重名改名必须有语义依据并在任务里列出。
- `tests/stubs/` 保持现状；`node_modules`/`lib` 等忽略产物不得纳入迁移提交；`docs/plans/**` 冻结。
- 迁移完成后才要求 `pnpm check:all` 9/9；迁移前因规则已更新而报红属预期，按规范维护 §6.4 处理中间态，不用弱化规则换绿。
- 验收命令输出 ≤40 行、带退出码；单包测试 `pnpm -C packages/<pkg> test` 的过滤不生效，预算按全包计；不推远端（非部署不推）。
- 规格产物只由 `/kiro-spec-*` 生成；UI 设计门 `approvals.ui_design.required=false`（只迁目录与路径，不改屏级界面），并在 `reason` 写明。
