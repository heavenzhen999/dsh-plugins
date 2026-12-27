# Brief: 20261215-plugin-display-meta

> 定位：功能面 spec。承接需求 12（插件展示名），只改八包的 locale 元数据、`package.json` 清单与验证证据，不改规则面。
> 上游：规则面 spec `20261215-locale-meta-gates`（放行 `./locale/*.json` 导出与 `files` 的 `locale` 目录项）、旧 spec `20261214-config-page-design-alignment` 需求 12、设计稿包名与描述文案。
> 下游：旧 spec 的需求 12 覆盖缺口由本 spec 补齐。

## Problem

八个插件在 DSH 插件详情页仍显示内部包名，而不是设计稿中的中文展示名与描述；需求 12（12.1 展示名、12.2 无展示名回落包名、12.3 描述与空行）在上一轮因门禁阻塞被延后，任务 3.5 未完成。

## Current State

- 八包均无 `locale/` 目录，`package.json` 的 `exports` 与 `files` 也没有 locale 项。
- 仓库共享的 `git stash@{0}` 存有半成品：十六份 `locale/zh.json` / `locale/en.json`、八包 `exports` 的 `./locale/*.json` 键、`impl-3.5` 记录；`files` 的 `locale` 项因门禁撤回。
- 半成品的 `en.json` 标题为 Title Case（与宿主文档的 sentence case 要求不一致）；`dsh-open-design-mcp` 的 `meta.description` 与标题逐字相同（设计稿原文），并非能力说明。
- 需求 12.2 / 12.3 的回落与空行由宿主负责，本仓只能控制元数据声明并在宿主实测。
- 上游规则面 spec 尚未落地，当前直接补 `exports` / `files` 会被 `R-1-CM-RT-2` / `R-1-CM-RT-10` 拦截。

## Desired Outcome

- 八包各提供 `locale/zh.json` 与 `locale/en.json`，`meta.title` 与 `meta.description` 非空；中文标题与稿面逐字一致，英文标题按宿主文档改为 sentence case（保留专有名词：`Figma MCP`、`Open Design MCP`，其余如 `Cost panel`、`Sound notifications`、`UI enhancements`、`Open in editor`、`Prompt library`、`Worktree`）；`dsh-open-design-mcp` 的描述改为一句真实能力说明而非标题重复。
- 八包 `package.json` 的 `exports` 声明 `./locale/*.json`，`files` 加入 `locale`；打包清单包含 locale JSON。
- 补齐 locale 断言：八包双语元数据存在且字段非空、`exports` / `files` 与 locale 文件对齐；宿主 3081 实测八包详情页显示中文展示名与描述；12.2 / 12.3 的宿主回落行为实测并如实标注为宿主行为。
- 旧 spec 的需求 12 缺口在验收报告中记为由本 spec 完成；旧 spec 自身的规格产物不改写。

## Approach

在规则面 spec 合并后另开本功能 spec，恢复并筛选 `stash@{0}` 中的元数据文件，按上述口径修正英文标题与 open-design 描述，补 `files` 项，按包补断言，构建并在宿主 3081 实测八页。规则改动与功能改动分属两次提交。

## Scope

- **In**：八包 `locale/zh.json`、`locale/en.json`；八包 `package.json` 的 `exports` 与 `files`；locale 元数据的包级断言与打包清单检查；宿主 3081 实测与验收证据；旧 spec 需求 12 的承接说明（写在验收/覆盖记录中）。
- **Out**：规则面条款与判据修改；宿主代码修改；图标 `./icon`、详情文档 `docs/DETAIL.*` 与 README；设计稿修改；版本发布、`docs/limits/**` 与 README 版本 lockstep；旧 spec 规格产物的改写。

## Boundary Candidates

- 八包 locale 元数据内容（双语标题、描述与专有名词大小写）
- 八包 `package.json` 清单（`exports` / `files`）
- locale 断言与打包清单验证
- 宿主 3081 实测与 12.2 / 12.3 宿主行为记录

## Out of Boundary

- 不新增强制所有包必须有展示名的规则或门禁。
- 不改设计稿（若描述与新文案不一致，只在验收报告中记录差异，不回写稿面）。
- 不做像素比对、视觉回归或插件图标补齐。
- 不修改旧 spec 的 `requirements.md` / `design.md` / `tasks.md` / `spec.json`。

## Upstream / Downstream

- **Upstream**：规则面 spec `20261215-locale-meta-gates`；宿主 DSH 的插件元数据读取（`locale/en.json` + `meta.title` / `meta.description`）；设计稿中八包的中文展示名与描述；旧 spec `20261214-config-page-design-alignment` 需求 12。
- **Downstream**：旧 spec 需求 12 的覆盖矩阵补齐与 `FEATURE_GO` 复评；后续发布收口时把 locale 文件纳入版本/README/limits 检查。

## Existing Spec Touchpoints

- **Extends**：无（按已选方案 B，不重开 `20261214-config-page-design-alignment` 的规格产物）。
- **Adjacent**：`20261214-config-page-design-alignment`（需求 12 延后、任务 3.5 带 `_Blocked:`，本 spec 承接其未完成内容并补验收说明）；`20261215-locale-meta-gates`（前驱规则 spec）。

## Constraints

- 依赖顺序：必须先合并 `20261215-locale-meta-gates`，否则功能提交无法通过门禁。
- 规则面与功能面分两次提交；本 spec 只提交功能与证据，不改 `docs/standards/**` 与 `scripts/**`。
- 文案口径：中文标题与描述以设计稿为准；英文标题按宿主文档 sentence case；`dsh-open-design-mcp` 描述以包 README 的真实能力为准。
- 验证：`pnpm check:all` 9/9、包级断言、八包打包清单检查、宿主 3081 实测；12.2 / 12.3 标注宿主行为；验收命令输出 ≤40 行 + 退出码。
- 规格产物只由 `/kiro-spec-*` 生成；`/kiro-spec-init` 与 `/kiro-spec-requirements` 之间不提交。
- 不推远端（非部署不推）。
