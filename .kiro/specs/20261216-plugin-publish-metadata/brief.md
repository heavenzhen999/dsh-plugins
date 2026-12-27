# Brief: 20261216-plugin-publish-metadata

> 定位：功能面 spec。只改 8 个插件包的清单、LICENSE、图标、截图清单、locale / package 描述与 `docs/todo/**`，不改规则面 `docs/standards/**`、`scripts/**` 或 README 本体。
> 上游：规则面 spec `20261216-package-manifest-gates`（放行公开导出/文件/顶层 `engines.dsh` 并新增 package.json 结构扫描）。
> 下游：后续真正执行 npm 发布与 awesome-dsh-plugin / dshmarket 收录；被延后的单图详情页与 README 合并由 `docs/todo` 承接。

## Problem

8 个插件包准备开源，但当前包清单与展示资源仍按私有本地插件维护：全部 `private: true` 是用户明确要求在真正发布前保留的防误发设置；与此同时，公开准备所需的 MIT 许可证、发布元数据、图标与市场截图清单均缺失，部分 `description` 还带有 `Private, local-only` 或仅中文，`dsh.engines.dsh` 与失效的 `./src/*` 导出也需按新口径收口。

## Current State

- 8 个插件包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）均为 `private: true`，版本 lockstep `0.16.0`。
- 许可证字段混用 Apache-2.0（6 包）与 MIT（2 包），仓根及包目录都没有 `LICENSE` 文件；`dsh-plugin-shared` 无公开许可声明。
- 无 `homepage`、`keywords`、`publishConfig`、`repository.directory`、顶层 `engines.dsh`、`dsh.manifestVersion`、顶层 `icon` / 图标文件、`screenshots.json`；`exports` 都含 `./src/*` 但 `files` 不含 `src`。
- `description`：`dsh-cost-panel` / `dsh-open-in-editor` / `dsh-session-notification` / `dsh-ui-plus` 含 `Private, local-only`；`dsh-figma-mcp` / `dsh-open-design-mcp` 仅中文；locale 的 `meta.title` / `meta.description` 为现有中英双语文案，部分描述与最新功能有漂移。
- 根 README 与各包 README 仍按私有本地安装写；README 本体已在别处另行编写，待合并后收口。

## Desired Outcome

- 8 个插件包的 `package.json` 按已定方案调整（在规则面放行后全部通过新扫描）：`private` 保留 `true`；`license` 统一 `MIT`；`repository` 使用规范 GitHub URL 并带 `directory: "packages/<dir>"`；补 `homepage`、`keywords`、`publishConfig`（`access: "public"`）；`engines.dsh` 移到顶层并删除 `dsh.engines.dsh`；补 `dsh.manifestVersion: 1`、顶层 `icon`；删除 `./src/*` 导出；`files` 加入 `LICENSE` 与 `icon.svg`（按规则面允许的清单）；`description` 与 locale 元数据改为准确、非私有口径的英文能力说明并保持中英对齐。
- 仓库根与 8 个包目录各补 MIT `LICENSE`（版权行 `Copyright (c) 2026 Chen Zhen`）。
- 8 个包各有原创/可再分发图标文件（SVG ≤256 KiB，或允许的其他格式）并在 `package.json` 顶层 `icon` 声明；各有 `screenshots.json`（1–8 张，路径在包内或 GitHub 托管 https）。
- 两条 `docs/todo` 登记：① 标准档 ② 与完整档 ③ 的差异——`meta.detail` + `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单图详情页留待后续；② README 本体待外部编写的 README 合并后收口。
- 不执行 npm publish / Release / 收录 PR；不修改 README 本体；分支保持 `master`；版本保持 `0.16.0`。

## Approach

规则面先把 `R-1-CM-RT-2/8/10/11` 与新增 package.json 结构扫描落地；本 spec 再逐包修改清单与文案、补根与包内 LICENSE、绘制/生成 8 个图标与 screenshots.json、写两条 docs/todo，最后跑 `pnpm check:all` 与打包/宿主观感相关验证（本轮不实际发布）。

## Scope

- **In**：8 个插件包 `package.json`（不含 `dsh-plugin-shared` 的发布化）；根与包内 MIT `LICENSE`；8 个图标与 `screenshots.json`；`package.json.description` 与 `locale/*.json` meta 文案修正；`docs/todo` 两条事项。
- **Out**：`meta.detail` / `docs/DETAIL*.md` 单图详情页（登记 todo）；README 本体改写与合并（登记 todo）；npm 发布、GitHub Release、awesome-dsh-plugin / dshmarket 收录动作；版本号 bump；修改 `dsh-plugin-shared` 为可发布包；修改规则面文件或宿主 / 上游代码。

## Boundary Candidates

- 清单与元数据面：8 包 `package.json` + locale 描述，受规则面扫描约束。
- 许可证与展示资产面：根/包 LICENSE、8 图标、screenshots.json。
- 待办登记面：docs/todo 两条（单图详情页、README 合并）。

## Out of Boundary

- 规则条款与门禁脚本（由 `20261216-package-manifest-gates` 单独交付）。
- 实际发布、市场条目 PR、真实发布版 npm 安装验证。
- 与原 README 的合并、翻译或重写。
- 任何运行期代码、界面结构、测试逻辑改动。

## Upstream / Downstream

- **Upstream**：`20261216-package-manifest-gates` 的规则与扫描落地；本会话 2026-12-16 的决策记录与 `docs/plans/20261216-open-source-package-audit/调查报告.md`。
- **Downstream**：发布日把 `private: true` 放开、执行 npm publish 与 awesome-dsh-plugin 收录；后续处理 docs/todo 中的单图详情页与 README 合并。

## Existing Spec Touchpoints

- **Extends**：无（不复用旧 spec 产物）。
- **Adjacent**：`20261215-plugin-display-meta`（八包 locale 元数据）、`20261215-locale-meta-gates`（locale 导出/文件门禁先例）；本 spec 在其基础上补公开清单字段与资产，不改写旧 spec。

## Constraints

- 规格产物只由 `/kiro-spec-*` 生成；规则面先于功能面。
- 保留 `private: true` 直到真正发布；不发布源码（无 `./src/*` 导出，`files` 不含 `src` / `tests`）。
- 图标与截图只用原创或明确许可允许再分发的素材；图标满足宿主 256 KiB 上限；市场收录条目 `icon` 若后续提交需栅格图，包内图标不限定格式。
- `docs/plans/**` 已冻结，只作为历史记录引用；`docs/todo` 按既有登记样式新增。
- `pnpm check:all` 最终 9/9 绿；验收输出 ≤40 行 + 退出码；PR 一律 merge commit；非部署不推远端。
