# Brief: 20261229-upgrade-dsh-0.3.0-rc.1

## Problem

仓库 9 个包当前按 DSH 0.2.2-rc.5 系声明与验证。宿主已发布 0.3.0-rc.1，其中包含 React 19 客户端运行时、Node 最低版本抬到 24.22.3、Node 旧版不再支持、旧客户端包（`dsh-client-runtime`、`dsh-client-ui-settings-plugins`）被移除、MCP 探测不再公开导出 `probeServer`、配置快照类型更名。继续停留在旧基线，插件在新宿主上会出现类型与运行期接口不匹配、构建配置漂移，且无法用新宿主做验收。

## Current State

- 9 个包（含 `dsh-plugin-shared`）的 `engines.dsh` 与 `@deepseek-ai/dsh-*` peer 为 `>=0.2.2-rc.2 <0.3.0`；devDependencies 里的宿主包混着 `0.1.1-rc.2`、`0.1.7-rc.2`、`0.2.2-rc.5` 多个版本。
- `.nvmrc` 为 `24.22.2`，各包 `engines.node` 为 `>=24.9.0`；宿主 0.3.0-rc.1 要求 `^24.22.3 || >=26.13.1`。
- React 相关 peer/dev 仍为 18 系，`@types/react` 为 `~18.3`；全仓 47 个文件、153 处使用已被 React 19 类型移除的全局 `JSX.Element`。
- 9 个包的 `package.json` 仍引用已不存在的 `@deepseek-ai/dsh-client-runtime`；8 个包的 `dsh.client.inject` 仍列出它，5 个包还列出已删除的 `@deepseek-ai/dsh-client-ui-settings-plugins`。
- `dsh-open-design-mcp` 的连接测试依赖 `@deepseek-ai/dsh-mcp-client` 主入口的 `probeServer`，0.3.0-rc.1 已不再公开导出；其探测用 `Config` 还缺新必填字段（`toolLoading`、`catalogDescriptionMaxLength` 等）。
- `dsh-open-in-editor` 引用已删除的 `SettingsScopeSnapshot` 类型，并有一处对 `ctx.configForms` 的不兼容强制转换与一处测试隐式 `any`。
- `dsh-plugin-shared/tsdown-base.ts` 的平台种子表仍按旧宿主核验，含已删除的 runtime 豁免。
- 既有 `scripts/base/install/shared.mjs` 的 `REPO_ROOT` 少往上算一级，直接运行 `pnpm smoke` 报「未找到 packages/ 目录」。
- 预演中，React 19 下 `dsh-cost-panel` 有 2 个客户端测试失败（`route-panel` R10 多一次 `/route` 重读、`settings` W8「已更新」2 秒后未清）。
- 根 README、9 个包 README（中英）与 `docs/limits/*.md` 仍写旧 Node / dsh 区间与旧接口口径。
- 既有 `settings.plugin.item` 槽类型座位、共享常量与部分旧槽契约镜像已成为死代码（配置卡实际注册在 `plugins.bundle.config`）。

## Desired Outcome

- 9 个包统一声明 `engines.dsh: ">=0.3.0-rc.1 <0.4.0"` 与 `engines.node: "^24.22.3 || >=26.13.1"`；devDependencies 中的宿主包统一钉到 `0.3.0-rc.1`，`@deepseek-ai/cordis` 用 `~4.2.0`，`@deepseek-ai/schemastery` 用 `~3.20.0`；React peer/dev 为 `^19.3.1`，类型为 `~19.3`；锁文件与 workspace overrides 同步。
- `package.json`、源码、测试与构建配置中不再引用 `@deepseek-ai/dsh-client-runtime` 与 `@deepseek-ai/dsh-client-ui-settings-plugins`；旧客户端类型替换为当前包（`@deepseek-ai/cordis` 的 `Context` + 各服务现行包的 `import type {}` 合并，session 类型来自 `@deepseek-ai/dsh-api-session-controller/client`）。
- React 19 下全仓 typecheck 通过；`dsh-open-design-mcp` 探测改走现行公开服务面（`ctx.get('mcpClientHost')` 的校验与探测），`dsh-open-in-editor` 使用 `ConfigFormSnapshot`；死槽位类型与常量清理完成。
- 构建配置对齐 0.3.0-rc.1；`pnpm smoke` 的路径定位修复；全部单元测试通过；`pnpm check:all` 全绿；用真实 0.3.0-rc.1 CLI 的启动冒烟通过（8 个插件都激活、零未激活条目）；真机 GUI 逐面检查通过，浏览器控制台无 React 19 报错，open-design-mcp「测试连接」可用。
- 根 README、9 个包 README（中英）与 `docs/limits/*.md` 同步新基线。

## Approach

- 采用已确认的「硬切」口径：只支持 `>=0.3.0-rc.1`，不同时兼容 0.2.2-rc.5；同批清理旧客户端类型依赖、已删包引用、死槽类型座位，并修复阻塞验收的 smoke 路径问题。
- 依赖与清单先行，再改类型/API 断点，最后处理构建测试与文档；不混入规则面、功能新增与发版动作。
- 可行性已由临时副本预演验证：按上述改动后 9 包 typecheck/build 通过，真实 0.3.0-rc.1 CLI 启动冒烟通过，仅余 2 个 cost-panel 测试待修，作为实现期的已知缺口。

## Scope

- **In**：9 个包的 `package.json`（engines / devDependencies / peerDependencies / `dsh.client.inject`）、`pnpm-workspace.yaml` 的 overrides 与 `minimumReleaseAgeExclude`、锁文件；React 19 类型修复；旧客户端类型依赖替换与旧包引用清理；`dsh-open-design-mcp` 探测接口与配置字段适配；`dsh-open-in-editor` 配置快照类型与测试类型修复；死槽位类型/常量清理；`dsh-plugin-shared/tsdown-base.ts` 平台种子表与注释；`scripts/base/install/shared.mjs` 的 `REPO_ROOT` 修复；`dsh-cost-panel` 2 个失败测试修复；根与 9 包 README（中英）、`docs/limits/*.md` 收口；`pnpm check:all`、真实 0.3.0-rc.1 CLI 启动冒烟与真机 GUI 验证。
- **Out**：版本号变更、changeset 与任何 npm 发布动作（另立步骤）；规则面改动（`docs/standards/**`、`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`），其中「版本号与发布动作另立步骤」写入 `AGENTS.md` 属单独的规则面提交/规格；同时兼容 0.2.2-rc.5；新功能或业务语义变更；界面重设计、视觉回归或新设计稿；改写旧 spec 产物；宿主仓代码修改。

## Boundary Candidates

- 依赖与兼容基线（manifest、workspace 配置、锁文件）。
- 客户端运行时与类型（React 19 类型、客户端类型入口、死槽位清理）。
- 宿主 API 断点（open-design-mcp 探测、open-in-editor 配置读取、已删包引用）。
- 测试与构建验证（smoke 路径修复、2 个失败测试、构建平台表）。
- 文档收口（README 中英、limits）。

## Out of Boundary

- 不做版本号递增、changeset、发布或推送部署动作；「版本号与发布动作另立步骤」的约定另写进 `AGENTS.md`，不夹带在本 spec 的实现提交里。
- 不修改规则面条款与门禁判据；旧规则条目里残留的 `dsh-client-runtime` 字样保持不动。
- 不保留 0.2.2-rc.5 兼容分支或双测试矩阵。
- 不新增功能、不改动既有业务语义与配置键，不做界面改版或像素级视觉对比。
- 不改写既有 spec 的 requirements / design / tasks 产物。

## Upstream / Downstream

- **Upstream**：DSH 0.3.0-rc.1 宿主包（React 19.3.1、Node `^24.22.3 || >=26.13.1`、cordis 4.2.0、schemastery 3.20.0、`@deepseek-ai/dsh-mcp-client` 的公开 `McpClientHost` 探测面、`ui-settings` 的 `ConfigFormSnapshot`）；前序临时副本预演结论。
- **Downstream**：后续面向 0.3.0 线的插件版本；独立的发版步骤；`AGENTS.md` 中「版本号与发布动作另立步骤」的独立规则面提交。

## Existing Spec Touchpoints

- **Extends**：无（既有 spec 未覆盖宿主版本升级）。
- **Adjacent**：`20261216-package-manifest-gates` 与 `20261216-plugin-publish-metadata` 已确定 `engines.dsh` 顶层唯一口径与包清单形态；其历史文本记录的旧区间值随本次升级统一改写，但只改各包 `package.json` 的取值，不改这两份旧 spec 产物，也不改规则判据（`R-PKG-ENGINES-DSH` 只要求全仓取值一致）；`20261116-open-design-mcp`、`20261113-prompt-hub`、`20261216-ui-context-menus` 等为本任务触及文件的历史归属，保持其既有行为不变量；配置页相关 spec（`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 等）的配置语义、槽位与文案不变。

## Constraints

- spec 目录名为 `<YYYYMMDD>-<feature-name>`，`brief.md` 标题与目录名逐字相同。
- 用户已裁定：硬切 0.3.0-rc.1 单基线；同批清理旧客户端类型依赖、死槽位与失效 inject；本 spec 不含版本号与发版。
- 项目启用 UI 设计门：`requirements` 阶段须按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 false；本任务预期不改屏级界面结构，以 requirements 阶段判定为准。
- 规则面与功能面分离：`AGENTS.md` 属规则载体，写入「版本号与发布动作另立步骤」须单独成规则面提交/规格，并保持 `pnpm check:all` 通过。
- 宿主校验带 `includePrerelease`：旧的 `>=0.2.2-rc.2 <0.3.0` 会放行 0.3.0-rc.1，不能以“装得上”作为兼容通过的依据，必须以 typecheck、测试、冒烟与真机 GUI 为验收。
- 实施前 worktree 首次开工先跑 `pnpm install --frozen-lockfile`；单包测试 `-- <name>` 过滤不生效，恒跑全包；验收命令输出 ≤40 行且带退出码；提交前 `pnpm check:all`；PR 一律 merge commit；非部署不推远端。
- 文档与清单改动同步更新中英文 README；`docs/limits/*.md` 只改与本次升级直接相关的事实条目，不留新旧口径并存；不在 `.kiro/specs/**` 写本机绝对路径。
