# Brief: 20261216-package-manifest-gates

> 定位：规则面 spec。只改条款正文、门禁登记与 `scripts/check-repo.mjs` 判据，不改 `packages/**`、`docs/todo/**` 或图标 / 截图资产。
> 上游：用户 2026-12-16 的开源发布盘点与决策（暂不发布、保留 `private: true`、不发布源码、顶层 `engines.dsh`、新增 package.json 结构扫描规则）。
> 下游：功能面 spec `20261216-plugin-publish-metadata`（依赖本 spec 放行公开清单字段并受新扫描规则约束）。

## Problem

本仓 8 个插件包准备公开开源（后续上 npm 与 dshmarket），但当前规范与门禁是按「私有、本地链接安装」写死的：公开发布所需的导出、文件项、顶层引擎声明与发布清单字段被条款直接禁止，且仓库没有针对 package.json 发布结构的结构扫描。

- `R-1-CM-RT-2` 要求非共享包 `exports` 必带 `./src/*`，并拒绝形态外的其他键；「不发布源码」需要移除该导出键。
- `R-1-CM-RT-10` 的 `files` 允许集只有 `lib` / `cordis.patch.yml` / `README.md` / `assets` / `SKILL.md` / `locale`，放不下 `LICENSE`、图标与截图/详情所需条目。
- `R-1-CM-RT-11` 的根目录白名单不含根 `LICENSE`。
- `R-1-CM-RT-8` 仍以 `dsh.engines.dsh` 为统一口径，而现行 DSH 宿主只读顶层 `engines.dsh`（`dsh.engines.dsh` 是 0.1.5 时代的旧字段）。
- 没有扫描规则核对发布字段（`license` / `repository` / `homepage` / `keywords` / `publishConfig` / `icon` / `dsh.manifestVersion` / `engines.dsh` 等）与包内实际文件、`files` / `exports` 的一致性。

## Current State

- `docs/standards/1-common-工程基线.md` 中上述 `R-1-CM-RT-2/8/10/11` 条款与 `scripts/check-repo.mjs` 的 `package-json`、`root` 段已按私有形态落地，`pnpm check:all` 9/9 绿。
- 8 个插件包当前全部 `private: true`，`repository` 为 `git@github.com:` 写法且无 `directory`，无 `homepage`、`keywords`、`publishConfig`、顶层 `engines.dsh`、`LICENSE` 文件、图标与 `screenshots.json`；`exports` 均含 `./src/*` 但 `files` 不含 `src`。
- 仓库根既无 `LICENSE`，也无公开形态的 package.json 结构检查；只有既有各条分项检查。

## Desired Outcome

- `R-1-CM-RT-2` 改为不要求且不允许 `./src/*` 导出（或按最终设计收窄为只允许公开包导出键）；放行公开清单所需导出键，`pnpm check:repo` 的负例复验同步更新。
- `R-1-CM-RT-8` 以顶层 `engines.dsh` 为唯一口径，禁止 `dsh.engines.dsh`；`engines.node` 同步校验。
- `R-1-CM-RT-10` / `R-1-CM-RT-11` 放行 `LICENSE`、图标及截图/详情相关条目，根目录允许 `LICENSE`，仍禁止 `src`、`tests` 进入 `files`。
- 新增一条 package.json 发布结构扫描条款并落到 `scripts/check-repo.mjs`：核对 8 个插件包及共享包的字段集合、类型与取值（含当前阶段必须 `private: true`、MIT、`repository.url` + `directory`、`homepage`、`keywords`、`publishConfig`、顶层 `engines.dsh`、`dsh.manifestVersion`、`icon` 文件存在且类型 / 大小合规、`exports` 与 `files` 对齐），并检查 `screenshots.json` 结构（若纳入判定）。
- `docs/门禁规范.md` 的归属表与条款索引同步；注入式负例复验覆盖新规则；规则提交完成后 `pnpm check:all` 在最终分支全绿。

## Approach

规则面单独立项：在 `docs/standards/1-common-工程基线.md` 改写现有四条框架层条款并新增发布结构扫描条款，在 `scripts/check-repo.mjs` 的 `package-json` / `root` 段实现判据，在 `docs/门禁规范.md` 同步登记。功能面的 8 包清单变更由后续 spec 承接；若规则提交单看因新字段尚未落地而红，按 `docs/规范维护.md` §6.4 在提交说明写明由功能 spec 承接，最终分支必须全绿。

## Scope

- **In**：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-2/8/10/11` 修订与新增 package.json 结构扫描条款；`docs/门禁规范.md` 归属表与索引；`scripts/check-repo.mjs` 判据实现与负例复验；必要的 `docs/standards/README.md` 计数/索引同步。
- **Out**：不改任何 `packages/**` 的 `package.json`、图标、LICENSE、locale 文案、screenshots.json 或 `docs/todo/**`；不执行 npm publish、GitHub Release 或 awesome-dsh-plugin 收录 PR；不改 README 本体；不改默认分支与版本号。

## Boundary Candidates

- 规则与判据面：条款文本 + `scripts/check-repo.mjs` + 门禁登记表（同一规则提交）。
- 包清单与资产面：8 个插件的 package.json、LICENSE、图标、截图清单、描述文案与 docs/todo（功能 spec）。
- `dsh-plugin-shared`：不发布插件、无公开元信息，仅保留共享库约束。

## Out of Boundary

- 图标绘制、截图采集、LICENSE 文件写入与包级 `package.json` 字段值的实际修改。
- 详情页单图 Markdown（`meta.detail` / `docs/DETAIL*.md`）、README 重写与合并。
- 发布动作、版本升级与市场标签 / 条目提交。
- 宿主侧任何代码或 API 改动。

## Upstream / Downstream

- **Upstream**：现行 DSH 官方 `DshPackageManifest` 类型与 `evaluatePluginCompatibility` 的顶层 `engines.dsh` 读取口径；用户 2026-12-16 决策；现有 `docs/standards/**` 与 `scripts/check-repo.mjs`。
- **Downstream**：`20261216-plugin-publish-metadata` 的八包清单落地、测试与最终 `pnpm check:all` 验收；后续真正发布 npm / 市场收录时解除 `private: true` 的规则调整。

## Existing Spec Touchpoints

- **Extends**：无（规则条款修订与新增扫描，不改既有 spec 产物）。
- **Adjacent**：`20261215-locale-meta-gates`（同为 package.json exports/files 门禁放行）、`20261215-plugin-display-meta`（八包 locale 元数据先例）；本 spec 不覆盖它们的已实现行为，只在其基础上扩展。

## Constraints

- 仅规则面文件；不与功能新增混在同一条 spec 或同一次提交。
- 当前阶段 8 个插件包保持 `private: true` 防误发，扫描规则应按此现状校验；真正发布前再另立规则变更放开。
- 不发布源码：`files` 不含 `src` / `tests`，`exports` 不保留 `./src/*`。
- 兼容范围按现行宿主口径写顶层 `engines.dsh`，全仓统一 `>=0.2.2-rc.2 <0.3.0`。
- 规格产物只由 `/kiro-spec-*` 生成；`pnpm check:all` 最终 9/9 绿；验收命令输出 ≤40 行 + 退出码；PR 一律 merge commit；非部署不推远端。
