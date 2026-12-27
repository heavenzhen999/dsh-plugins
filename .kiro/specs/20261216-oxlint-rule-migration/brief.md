# Brief: 20261216-oxlint-rule-migration

> 定位：规则面 spec。只改规则判定、规则配置与条款文档，不改 `packages/**` 业务源码、版本与发布面。
> 上游：仓库现行 `docs/standards` 条款体系、`scripts/check-repo.mjs`、`scripts/check-standards.mjs` 与 `.oxlintrc.json` 的本地规则启用面。
> 下游：无功能面 spec 依赖；本 spec 补齐本次规则迁移的立项、需求、设计与任务材料。

## Problem

维护本仓规则门禁的开发者需要在 `scripts/check-repo.mjs` 的手写扫描、`scripts/oxlint-plugin-dsh` 的单体插件、`.oxlintrc.json`、`docs/standards/` 登记表与各条款判定方式之间来回核对。可迁的独立检查仍与脚本混在一起，本地规则又是单文件旧命名，修改一条规则容易多处漏改或重复判。

## Current State

- `scripts/check-repo.mjs` 仍承载可迁到 oxlint 的独立检查（语法树或源码文本即可判定的那些），与 `oxlint` 插件并存。
- `scripts/oxlint-plugin-dsh` 只有单体入口实现文件，规则名与文件名仍是旧命名，与 `docs/standards/` 条款编号不一致。
- `.oxlintrc.json`、规则登记表、`docs/门禁规范.md` 与各条款的「判定方式」仍按旧规则名或旧检查段引用。
- 工作区已有一版未提交的对应实现，作为本轮待核对与收口的既有改动，不回退、不重复改写已通过项。

## Desired Outcome

- 21 条完整可迁条款迁入 `scripts/oxlint-plugin-dsh` 的本地 oxlint 规则；4 条部分迁移条款只迁可单文件判定的半边，剩余半边留在 `scripts/check-repo.mjs`；未迁段保持原样。
- 每条本地规则一个文件：`scripts/oxlint-plugin-dsh/<条款编号>.mjs`，文件名与导出规则名逐字一致；总规则文件数为 46，规则名、配置启用面、登记表与条款消息一致；`R-1-CM-NAME-7` 合并两个检查面。
- 规则消息句末带全角 `（R-…）` 条款编号括注；`scripts/check-standards.mjs` 按拆分后的规则文件核对消息与登记/启用面；`docs/门禁规范.md`、`docs/standards/1-common-规则集承载.md` 与受影响条款的判定方式同步实际承载面。
- `R-1-CM-RT-13` 为 `scripts/oxlint-plugin-dsh/R-*.mjs` 增设条款编号命名例外，不扩大到其他脚本。
- `pnpm check:all` 9 项通过；迁移规则与部分迁移两半都能用临时负例按原条款编号报出，不产生漏判、重复判或空判弱化。

## Approach

一份规则面 spec 同时覆盖规则实现、文件与命名拆分、配置/登记/归属/判定方式同步、规则消息与门禁元断言适配；已通过既有实现的核对与负例验证为主，不新增业务功能、依赖、包代码改动或历史 spec 修改。

## Scope

- **In**：`scripts/oxlint-plugin-dsh/**`、`scripts/lib/oxlint-plugin-*.mjs`、`scripts/check-repo.mjs` 的已迁检查移除与剩余半边保留、`scripts/check-standards.mjs` 的规则文件核对适配、`.oxlintrc.json` 本地规则启用面、`docs/standards/**` 登记与判定方式同步、`docs/门禁规范.md` 归属表同步、`R-1-CM-RT-13` 命名例外，以及全量门禁与负例验证。
- **Out**：`packages/**` 业务源码与测试、包版本号、依赖、`README.md`、`docs/limits/**`、发布面、设计稿、历史 `docs/plans/**` 与既有已收口 spec 产物；未迁检查段与部分迁移剩余半边的判定口径；新增条款或无关缺陷修复。

## Boundary Candidates

- 完整迁移的 21 条条款判据由本地 oxlint 规则承接，`scripts/check-repo.mjs` 不再重复判定。
- 部分迁移的 4 条条款按“单文件可判定 / 需要存在性或目录信息”分面，规则与脚本各持一半。
- 规则文件、入口注册、配置启用面、本地规则登记表、归属表与条款判定方式共享同一 46 条条款编号集合。
- `R-1-CM-RT-13` 的命名例外只覆盖 `scripts/oxlint-plugin-dsh/R-*.mjs`。

## Out of Boundary

- 不把需要跨文件唯一性、全仓目录枚举或路径存在性的判据强塞进插件。
- 不改条款语义、判定强度或既有未迁检查段；不通过迁移新增条款、放宽规则或修复无关问题。
- 不为规格补齐阶段改写包代码、发布文档或运行期行为。

## Upstream / Downstream

- **Upstream**：`docs/standards/**` 条款体系、`scripts/check-repo.mjs`、`scripts/check-standards.mjs`、`.oxlintrc.json`。
- **Downstream**：无功能面 spec 依赖；本 spec 收口后规则面改动可按一次提交独立落库，后续功能与版本工作不再需要适配旧规则名。

## Existing Spec Touchpoints

- **Extends**：无；不改任何既有已收口 spec 的产物。
- **Adjacent**：仓库已有规则面 spec（如 `20261215-config-page-rules`、`20261212-loopback-shared-guard`）作为规则面单独立项与验证先例；不修改其内容。

## Constraints

- 规则面改动单独立项，一次提交只装规则修改；审批由人给出或 `-y` 代批准。
- 规格产物只由对应 `/kiro-spec-*` 技能生成；不把临时负例探针提交入库。
- 验收命令：`pnpm check:all`（9 项，退出码 0）；`node scripts/check-repo.mjs`、`node scripts/check-standards.mjs`、`pnpm lint` 按既有输出形态；负例验证逐条注入并恢复。
- 不推远端（非部署不推）。
