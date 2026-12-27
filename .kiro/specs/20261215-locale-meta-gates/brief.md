# Brief: 20261215-locale-meta-gates

> 定位：规则面 spec。只改条款正文、门禁判据与条款的负例复验，不改 `packages/**`。
> 上游：仓库现行 `docs/standards` 条款体系与 `scripts/check-repo.mjs`。
> 下游：功能面 spec `20261215-plugin-display-meta`（承接需求 12 的八包展示元数据落地）；旧 spec `20261214-config-page-design-alignment` 的需求 12 阻塞项解除后由新功能 spec 完成。

## Problem

宿主插件详情页从包导出的 `locale/*.json` 读取 `meta.title` 与 `meta.description`，并要求在 `files` 中保留 locale 文件；本仓两条框架层门禁与此冲突，导致需求 12（插件展示名）无法落地：

- `R-1-CM-RT-2`：`exports` 键集按包形态钉死，未包含资源导出键 `./locale/*.json`。
- `R-1-CM-RT-10`：`files` 允许集不含 `locale`。

两条都是框架层不变量档，不能豁免，须经作者批准修订；规则面按 `AGENTS.md` 单独立项、单独提交。

## Current State

- 八包 `package.json` 的 `exports` 只有 `.` / `./client` / `./src/*` / `./package.json`；`files` 只有 `lib`、`cordis.patch.yml`、`README.md`（figma 另有 `SKILL.md`，声音提醒另有 `assets`）。
- `scripts/check-repo.mjs` 的 `checkPackageJson()` 硬编码了 `expectedKeys` 与 `allowed`（`files` 白名单）；`package-json` 段没有 locale 相关的条件判据。
- 需求 12 的任务 3.5 带 `_Blocked:`，实现半成品在仓库共享的 `git stash@{0}`，未进入任何分支提交；当前任何包都没有 `locale/` 目录。

## Desired Outcome

- `R-1-CM-RT-2` 允许资源导出键 `./locale/*.json`（指向 `./locale/*.json`），产物键的 `types` / `default` 要求只继续约束 `.` / `./client`；包内存在 `locale/` 目录时，`exports` 必须声明 `./locale/*.json`。
- `R-1-CM-RT-10` 的 `files` 允许集加入 `locale`，作为 locale 文件的目录项。
- 条款正文与 `scripts/check-repo.mjs` 判据同批更新，并完成注入式负例复验（`注入 → 失败 → 恢复 → 通过`）；`pnpm check:all` 保持 9/9。
- 只有规则面的改动，一次提交只装规则修改。

## Approach

一份规则面 spec 同时改两条条款及对应判据：在 `docs/standards/1-common-工程基线.md` 修订 `R-1-CM-RT-2`（含原口径括注与判定方式）与 `R-1-CM-RT-10`，在 `scripts/check-repo.mjs` 把 `./locale/*.json` 作为资源导出键处理、`files` 白名单加入 `locale`，并按两个判据的负例要求实测复核。不改任何包文件与功能测试。

## Scope

- **In**：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-2` / `R-1-CM-RT-10` 条款正文与负例复验；`scripts/check-repo.mjs` 对应判据；必要时同步 `docs/门禁规范.md` 的族状态说明。
- **Out**：八包 `locale/*.json` 内容与 `package.json` 改动；`files` 完整性强制条款；所有包的展示名 / 描述强制条款；宿主侧实现；功能测试与 3081 实测；`docs/limits/**` 与版本发布；设计稿。

## Boundary Candidates

- `R-1-CM-RT-2` 条款与 `package-json` 段的 exports 键集判据
- `R-1-CM-RT-10` 条款与 `files` 白名单判据
- 两条条款的负例复验与门禁说明同步

## Out of Boundary

- 不要求所有插件包都必须有 `locale` 元数据；只在包内出现 `locale/` 目录时要求导出键。
- 不在门禁里校验 `meta.title` / `meta.description` 的内容或非空性。
- 不在 `R-1-CM-RT-10` 里增加 `files` 完整性检查（是否包含 locale 由功能 spec 的打包/验证断言覆盖）。
- 不顺手改其他条款、历史 spec 或代码结构。

## Upstream / Downstream

- **Upstream**：`docs/standards/1-common-工程基线.md` 现行条款、`scripts/check-repo.mjs` 判据体系与 `docs/规范维护.md` 的规则修订流程。
- **Downstream**：功能面 spec `20261215-plugin-display-meta` 依赖本 spec 的条款与判据合并后才能通过门禁；旧 spec `20261214-config-page-design-alignment` 的需求 12 由该功能 spec 完成。

## Existing Spec Touchpoints

- **Extends**：无；不改任何已收口 spec 的产物。
- **Adjacent**：`20261212-loopback-shared-guard` / `20261209-rt14-upstream-version`（规则面 spec 的既有先例）；`20261214-config-page-design-alignment`（需求 12 延后记录保留，不在本 spec 改写）。

## Constraints

- 规则面改动单独立项，一次提交只装规则修改（`docs/standards/**`、`scripts/**` 等），不与八包元数据的功能改动混提交。
- 框架层条款修订须经作者批准；`approvals.*.approved` 由人给。
- 验收命令（输出 ≤40 行 + 退出码）：`node scripts/check-repo.mjs`、`node scripts/check-standards.mjs`、`pnpm check:all`；负例复验逐条做注入并抄下失败消息段。
- 规格产物只由 `/kiro-spec-*` 生成；`/kiro-spec-init` 与 `/kiro-spec-requirements` 之间不提交。
- 不推远端（非部署不推）。
