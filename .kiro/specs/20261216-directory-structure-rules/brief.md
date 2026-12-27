# Brief: 20261216-directory-structure-rules

> 定位：规则面 spec。只改条款、判据、负例复验、索引与门禁/维护文档；不改 `packages/**`。
> 上游：2026-12-16 全仓目录结构盘点、已拍板的目标目录模型与现行 `docs/standards/**`、`scripts/**`。
> 下游：`20261216-directory-structure-migration`（依赖本 spec 的条款与判据）。

## Problem

维护者查不全目录结构要求，改一处也容易漏掉其它落点：

- 目录要求分散在 `NAME` / `RT` / `TYPE` / `TEST` / `DOC` / `CFG` / `ROUTE` / `PKG` / `SHARE` 等主题与维护层文档，没有「按目录查」的单一入口；此前已删除独立的《目录结构规范》文件。
- 包根实际有 `locale/`、`assets/`、`SKILL.md`、包内 `scripts/`、包级 `.gitignore`，但现行条款只对它们中的一部分有局部提及，没有包根允许集。
- Node 侧面四个面之下已出现二级目录（`behaviors/{balance,usage,core}`、各面 `shared/`），没有二级目录口径；`tests/stubs/` 混放宿主替身、fake、测试辅助与替身自检 spec，条款命名与实现不一致；`TEST-1` 正文要求镜像二级目录但判据只查一级。
- `docs/` 根、`docs/plans` 冻结、`docs/projects`，`scripts/` 根与包内脚本，`.kiro/` 根与 spec 目录日期命名，没有与当前实物对齐的完整条款/判据。

用户已拍板全仓重做目录结构规范，并把 Node 侧面父目录定为 `node`。本 spec 负责把新口径写进条款与判据；代码迁移另立 spec。

## Current State

- 仓库根：`RT-11` 白名单与现状一致（五个目录 + 十个根文件）；忽略目录不进判定。
- 包根：9 个包（8 插件 + 共享库）。插件包必备文件齐全；实测额外有 `locale/zh.json`、`locale/en.json`（8 插件全有，共享库无）、`assets/`（仅 session-notification）、`SKILL.md`（仅 figma-mcp）、包内 `scripts/`（仅 figma-mcp：`verify-skill-bundle.mjs` + `.d.mts`）、包级 `.gitignore`（7 包有，2 包无）。共享库只有 4 项必备文件。`RT-2`/`RT-10` 只覆盖 locale 导出与 `files` 允许项，不覆盖包根白名单、locale 必备、assets/SKILL/包内 scripts 落点与 `.gitignore` 统一。
- `src/`：插件包一级允许五个交付面与 `shared/`（`R-1-CM-NAME-6`），共享库例外为 `host/` + `client/`。`client/` 有十二项二级语义目录表且二级目录内平铺；Node 四个面之下现有 `behaviors/{balance,usage,core}`、各面 `shared/` 等二级目录，无二级规则，靠深度 ≤6 兜底。`index.ts`/`version.ts` 留 `src/` 根；`client/i18n/index.ts` 是当前唯一二级 barrel。
- `tests/`：已按面与 stubs 镜像；`TEST-1` 条款写镜像「面与二级目录」，`check-repo` 只查一级目录。`tests/stubs/` 内有宿主替身（`ui-primitives.ts` 等）、`fake-indexeddb.ts`、`model-catalog.ts`、`session-notification-assembly.ts`、`segmented-control.spec.tsx`；条款写 `dsh-<被替身包名>.ts`，实现与 `scripts/lib/vitest.base.ts` 的表使用包名尾段/短名。非 spec 辅助文件还散在各功能测试目录。
- `docs/`：根只有两篇维护层文档与五个目录；`docs/plans/` 冻结只在维护层手写，`check-repo` 无对应判据；`docs/projects/` 无文件形态规则。
- `scripts/`：根脚本、`scripts/lib/` 的 2 个被包配置导入的 `.ts` 工厂、`scripts/oxlint-plugin-dsh/`；`RT-13` 正文只写 `.mjs`；包内 `scripts/` 有实际先例但无落点规则。
- `.kiro/`：`settings/`、`specs/`、`steering/` 三类；spec 目录均为日期前缀，但 `check-repo` 的 `spec` 段只判 `feature_name` 等于目录名，不判日期前缀；steering 只有 roadmap。
- 2026-12-16 实测 `node scripts/check-repo.mjs` 通过（25 段 / 9 包）；绿灯只表示已判面通过，不覆盖上述缺位。

## Desired Outcome

- 已拍板的目标模型写进现行条款与判据：
  - `src/`：`host/`（仅四个面目录）、`client/`、`shared/` 与根 `index.ts`/`version.ts`；Node 面内与 client 类别内都平铺、不设二级目录；路径深度保持 6；`shared/` 文件平铺、无 `index.ts`；共享库保持 `src/host/` + `src/client/` 例外。
  - 包根允许集：公共必备文件与 `src/`、`tests/`；插件包另必备 `cordis.patch.yml`、`tsconfig.build.json`、`tsdown.config.ts`、`locale/zh.json`、`locale/en.json`（并同步 `files` 与 `./locale/*.json` 导出）；`assets/`、`SKILL.md`、包内 `scripts/`（kebab-case `.mjs`，可带同名 `.d.mts`）为可选项；包级 `.gitignore` 不允许；`lib/`、`node_modules/` 生成且忽略；`files` 只列允许项。
  - `tests/` 镜像面/类别并平铺；`tests/stubs/` 定义为「测试替身与测试辅助」（含宿主替身、fake、装配助手与替身自检 spec），宿主替身名以 `scripts/lib/vitest.base.ts` 的表为唯一真源；禁止跨包 import 他包 `stubs/`。
  - `docs/` 根一级条目白名单（两篇维护文档 + `standards/`、`limits/`、`todo/`、`projects/`、`plans/`），`docs/plans` 冻结继续人工巡检；`scripts/` 根一级仅入口 `.mjs` + `lib/` + `oxlint-plugin-dsh/` 且 RT-13 正文与实现一致；`.kiro/` 根一级仅三类目录，spec 目录日期前缀与 `feature_name` 都进判据。
- 条款留在既有主题（或按现行分层放入有明确理由的维护层元断言），不新立一份并行的《目录结构规范》；`docs/standards/README.md` 增「按目录查」索引，指向各落点条款。
- 判据（`scripts/check-repo.mjs` 等）、条款正文、负例复验、`docs/门禁规范.md` / `docs/规范维护.md` 映射同批更新；新增/改动的判据都可用注入式负例复验。
- 本 spec 收口时 `packages/**` 保持原样；因存量尚未迁移，`check:repo` 允许按新规则报红，迁移 spec 负责最终 `pnpm check:all` 9/9。

## Approach

单份规则面 spec，就地改写涉及的既有条款，并同步 `docs/standards/README.md`、`docs/门禁规范.md`、`docs/规范维护.md`、必要的 `AGENTS.md` 与 `scripts/**` 判据。先定清每类目录规则归哪条既有条款/元断言，再写判据与负例。具体条款归属与判据落点由 design 阶段裁定；不在本 spec 迁移包文件，避免规则提交混入代码搬移。规则提交只装规则修改。

## Scope

- **In**：`docs/standards/**` 中所有指向旧布局/包根/tests/docs/scripts/.kiro 的条款正文、判定方式与负例复验；`docs/standards/README.md` 索引与「按目录查」入口；`docs/门禁规范.md` 与 `docs/规范维护.md` 的映射/口径同步；`scripts/check-repo.mjs` 及必要的 `scripts/lib/**`、`scripts/oxlint-plugin-dsh/**` 判据；必要的 `AGENTS.md` 文本同步；`packages/**` 以外所有判据所需的负例验证材料（复核后清理）。
- **Out**：`packages/**` 源码与测试迁移；`docs/limits/**` 的路径引用改动（属迁移面，且 limits 不计入规则面）；功能新增、缺陷修复、运行期行为与版本发布；`docs/plans/**`；UI 屏级设计；新增一份并行《目录结构规范》文件；修改历史已收口 spec 的规格产物。

## Boundary Candidates

- 各条目录规则归入哪个既有主题：`src/` 与命名/深度/barrel、包根/面职责、tests 镜像、模块 `@module` 路径、文档落点各自由谁承载；哪一条只能作为维护层元断言。
- 包根允许集的判据粒度：单列允许集，还是与 `RT-2`/`RT-10` 的 `files`/`exports` 联动；locale 必备只针对插件包、共享库如何表达。
- `docs/`、`scripts/`、`.kiro/` 的一级白名单与 `docs/plans` 冻结：哪些上机械判据，哪些保留人工巡检；如何与门禁规范现有段清单对齐。
- 旧判据到新判据的切换：`TEST-1` 二级镜像、stub 命名、`halves`/`imports` 面归属从旧路径到 `src/host` 的判定方式；负例注入测试如何证明规则生效。

## Out of Boundary

- 不搬移、不修改任何 `packages/**` 文件，也不删除包级 `.gitignore`（由迁移 spec 执行）。
- 不新增功能或改变运行期行为；不做版本发布；不改 `docs/plans/**` 冻结历史；不改写既有已收口 spec 的规格产物。
- 不改设计稿或界面形态；不新增 `check:all` 步骤之外的门禁框架。
- 不为保持当次 `check:repo` 全绿而弱化或暂缓判据。

## Upstream / Downstream

- **Upstream**：现行 `docs/standards/**`、`docs/规范维护.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs` 与 `scripts/lib/**`；2026-12-16 目录结构盘点与已拍板的目标目录模型。
- **Downstream**：`20261216-directory-structure-migration` 依赖本 spec 的条款与判据收口后迁移包代码与测试；后续所有新插件包按更新后的目录口径落文件。

## Existing Spec Touchpoints

- **Extends**：`20261216` 之前的 `20261026-spec-standard-structure`（历史目录收敛）与 `20261101-spec-src-faces`（既有的六面布局迁移）做过相关布局整理；本 spec 按新决定改写未来规则，不改旧 spec 的历史产物。
- **Adjacent**：`20261101-spec-gate-faces`（判据与负例拆分的先例）；`20261215-locale-meta-gates`（刚改过 `R-1-CM-RT-2`/`-10` 的 locale 放行，本次要在此基础上收紧必备与包根口径）；`20261215-config-page-rules` 与 `20261211-config-page-basics-rules`（规则面 spec 的范式）；`docs/standards/2-client-*` 中仅涉及路径举例的条款需核对但不改 UI 口径。

## Constraints

- 规则面的改动单独立项；一次提交只装规则修改，不与功能新增、缺陷修复、版本发布混提交。条款改写与对应判据实现同批提交。
- 规则提交后、迁移 spec 完成前 `check:repo` 因存量旧路径报红属预期，按设计记录各段读数并在迁移 spec 收口至 9/9；不得弱化判据造假绿。
- 负例复验必须注入后还原，不留下未跟踪或脏工作区改动；复核结果回填到条款的负例复验/实测依据。
- 规格产物只由 `/kiro-spec-*` 生成；UI 设计门 `approvals.ui_design.required=false`（只改目录规范与判据，不改屏级界面），并在 `reason` 写明。
- 验收命令输出 ≤40 行、带退出码；具体命令在 requirements/design 阶段固定。不推远端（非部署不推）。
