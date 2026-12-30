---
TASK: 5.3
BOUNDARY: DocsSync
REQUIREMENTS: 4.5, 6.1, 6.2, 6.3
STATUS: READY_FOR_REVIEW
---

# 任务 5.3 回执：同步 README、limits 与内部契约文档

## 1 Task Brief（验收标准 / 完成定义 / 约束 / 验证）

- **验收标准**：根 README + 9 包 README（中英）的 Node 要求为 `24.22.3` / `^24.22.3 || >=26.13.1`、dsh CLI 区间为 `>=0.3.0-rc.1 <0.4.0`，不再出现旧区间与旧 Node 要求；`docs/limits/*.md` 中与本次升级相关的事实（宿主区间、已删客户端包、连接测试探测、配置快照类型、共享槽名表、cost-panel 样式来源、ui-plus 客户端运行时）与当前实现一致且新旧不并存；`docs/projects/internal-contracts/**` 中 slot-contract / 旧槽位 / `probeServer` / 旧客户端运行时 / 旧基线区间的**现行描述**同步；`THIRD-PARTY-NOTICES.md:55` 的旧座位描述收口。
- **完成定义**：仅文档改动（README 20 份、`docs/limits` 6 份、`docs/projects/internal-contracts` 4 份、根 `THIRD-PARTY-NOTICES.md`），源码 / 测试 / `package.json` / 锁文件 / 规则面六件 / 历史版本记录与 CHANGELOG 零改动。
- **设计约束**：事实以当前工作区代码为准（不照旧设计文字）；就地改写现行描述，历史性段落保留；中英文 README 成对同步；`docs/limits/**` 与 README 只描述当前形态（受 `R-DOCS-TEXT-CURRENT-DOCS` 约束）。
- **验证**：`node scripts/check/r-docs/index.mjs` RC=0；对 README / limits / internal-contracts / THIRD-PARTY 全量 grep 无旧基线区间、旧 Node 要求、已删包与旧槽座位的现行描述。

## 2 变更前状态（RED 证据，文档类任务无测试红）

变更前扫描（同一组 grep，见 `impl-5.3.log` 的「扫描 1/2」段）：

- 20 个 README 全部含旧事实：`24.22.2`（根与 git-worktree）、`>=24.9.0`（9 包中 7 包 + 根）、`dsh CLI >=0.2.2-rc.2 <0.3.0`（7 包安装节与前置）、`rc.2 单一路线`（git-worktree「升级注意」段）；ui-plus / prompt-hub 无任何 Node 前置。
- 文档面把下列内容写成**现行**事实：`engines.dsh >=0.2.2-rc.2 <0.3.0` 与 `probeServer` 缺省动态 import（`docs/limits/open-design-mcp.md`、internal-contracts/open-design-mcp）、`dsh-tools >=0.1.0-rc.7 <0.3.0`（`docs/limits/figma-mcp.md`）、`settings.plugin.item` 类型座位（`docs/limits/open-in-editor.md`、internal-contracts/session-notification、THIRD-PARTY-NOTICES:55）、`SETTINGS_PLUGIN_ITEM_SLOT` + `settings-slot.ts` 转出 + 各包 `slot-contract.ts` 镜像（`docs/limits/plugin-shared.md`、internal-contracts/plugin-shared）、`PluginCard.module.css` 镜像与「十三条钉值」（cost-panel、plugin-shared）、`dsh-client-runtime` 注入边与「源码不 type-import」残余（`docs/limits/ui-plus.md`）、纯度门白名单含 `dsh-client-runtime/client`（plugin-shared README 中英）。

## 3 变更内容（按文件面）

### 3.1 README（20 份，中英成对）

- 根 `README.md` / `README.en.md`：Node → `24.22.3`，包级 engines → `^24.22.3 || >=26.13.1`，删除「与 dsh 0.2.2-rc.2 起的宿主一致」；新增 `dsh CLI：>=0.3.0-rc.1 <0.4.0`（各包顶层 `engines.dsh` 的统一区间）。
- 9 包 × 中英：`>=24.9.0` → `^24.22.3 || >=26.13.1`；`24.22.2` → `24.22.3`；`dsh CLI >=0.2.2-rc.2 <0.3.0` → `>=0.3.0-rc.1 <0.4.0`（含安装代码块注释）。
- `dsh-git-worktree` 中英「升级注意」段：`rc.2 单一路线` → `正式槽位单一路线`，宿主要求同步为新区间（迁移内容保留，不再把 rc.2 当下界）。
- `dsh-ui-plus` / `dsh-prompt-hub` 中英：补一行前置（Node / pnpm / dsh CLI 三件），使 9 包口径一致。
- `dsh-plugin-shared` 中英「client 纯度门」白名单改为实际平台模块表（`tsdown-base.ts` 的 `PLATFORM_MODULES` 11 项：react、react/jsx-runtime、react-dom、react-dom/client、cordis、zod、@tanstack/react-virtual、client-store、ui-slots、ui-primitives、ui-dockkit），删除 `dsh-client-runtime/client`。

### 3.2 `docs/limits/**`（6 份）

- `open-design-mcp.md`：版本区间条目改写为 `>=0.3.0-rc.1 <0.4.0` 并说明下界即唯一宿主基线（`mcpClientHost.probe`、`McpClientConfig.toolLoading` / `catalogDescriptionMaxLength` 由该基线提供）；新增「连接测试：宿主 `mcpClientHost` 的 `probe` 面」条目（`ctx.get('mcpClientHost').probe(config, options)`、显式列全 12 项 `Config`、服务缺席 → `connect` 阶段结构化失败、无未处理异常、日志不含 `env`）。
- `figma-mcp.md`：`dsh-tools` peer 区间 → `>=0.3.0-rc.1 <0.4.0`。
- `open-in-editor.md`：删除「官方 keyed 槽 `settings.plugin.item` 只作类型座位保留」一句，槽条目只留按包配置槽与图标槽。
- `plugin-shared.md`：删除「本仓自持的槽名常量」条目（自有槽常量、`settings-slot.ts` 转出、`slot-contract.ts` 座位镜像均已不存在）；「十三条钉值」→「十二条钉值」；`ConfigFormController` 条目去掉 rc.2 版本括注，只留「`set` / `mutate` 是原型方法、经 `this` 取下游实例状态」。
- `cost-panel.md`：`ui-settings-plugins/PluginCard.module.css` 镜像条目改写为「设置卡样式自持」（`.card` 竖排容器、`.instanceCard` / `.empty` 的 `0.5px` 描边与 `--dcp-line`、`--dsw-radius-md` 圆角、`--dcp-*` 间距；来源模块不在基线内故无上游可跟随），守卫描述改为 `tokens.spec.ts` + `shell-css-consistency.spec.ts` 实际覆盖面（不再声称逐字比对卡壳几何）。
- `ui-plus.md`：client 依赖边条目收口为现行形态（`dsh.client.inject` 列 locale / ui-settings，两包也在 `devDependencies` 钉 `0.3.0-rc.1`；源码只做 `import type {}` 模块声明合并，不在运行期取值），删除 `dsh-client-runtime` 与「源码不 type-import」残余。

### 3.3 `docs/projects/internal-contracts/**`（4 份）

- `open-design-mcp.md`：`runProbe` 默认路径改为 `ctx.get('mcpClientHost')` + `host.probe(config, options)`（服务缺席即抛、`deps.probeServer` 仍是单测注入点），`Config` 补 `toolLoading: 'eager'` / `catalogDescriptionMaxLength: 160`。
- `plugin-shared.md`：槽名表条目改为 12 条上游官方槽名、本仓无自有槽常量与座位镜像。
- `session-notification.md`：删除 keyed 槽座位段与 `slot-contract.ts` 引用（样式垫片只剩 `css-modules.d.ts`），源码布局行与目录表同步。
- `open-in-editor.md`：`src/client/contracts/` 只留 `css-modules.d.ts`。

### 3.4 `THIRD-PARTY-NOTICES.md`

- `:54` 行视觉来源改为「取自官方 `PluginCard.module.css`，该模块不在 0.3.0-rc.1 基线内，数值由本仓自持」。
- `:55` 旧座位条目替换为 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`：12 条官方槽名的字面量登记（只登记槽名，不含座位类型）。

## 4 验证证据

- `node scripts/check/r-docs/index.mjs` → `check:docs通过（扫描 12 项）`，**RC=0**（全文见 `impl-5.3.log`，Node 24.22.3）。
- 扫描 1（README ×20 + `docs/limits` + `docs/projects/internal-contracts` + `THIRD-PARTY-NOTICES.md`，模式 `0.2.2-rc|>=24.9.0|24.22.2|dsh-client-runtime|dsh-client-ui-settings-plugins|settings.plugin.item|SETTINGS_PLUGIN_ITEM|probeServer|0.1.0-rc`）：唯一命中是 `internal-contracts/open-design-mcp.md:77` 的 `deps.probeServer`——实现里保留的单测注入点（`probe.ts:21-27,57`），非旧宿主导出。
- 扫描 2（仅 README，模式 `24.22.2|>=24.9.0|0.2.2-rc`）：无命中（grep RC=1）。
- 扫描 3（新事实抽样）：README 中 `24.22.3` / `0.3.0-rc.1 <0.4.0` 共 38 行。
- `git status --short`：31 个文件全部为 README / docs / THIRD-PARTY，无源码、测试、`package.json`、锁文件、`lib/`、规则面六件改动。

## 5 例外与保留（判断说明）

- **CHANGELOG 与 `docs/todo/**`**：`packages/*/CHANGELOG.md`、`docs/todo/*.md`（如 `20261214-配置页对照设计稿缺陷.md` 记 `0.2.2-rc.5`）保留旧版本字面量——属历史性记录（design 的 DocsSync 文件面不含它们，任务明令不改历史版本记录）。
- **`docs/standards/**`（规则面六件之一）**：其中 `R-CLIENT-SLOT-CONTRACT-FILE` 仍以 `slot-contract.ts` / `settings.plugin.item` 作条款判据；按任务约束不得在本任务触碰，建议另立规则面清理（与 `review-5.2.md` finding 2 一致）。
- **`docs/limits/cost-panel.md`「（rc.2 复核）/（rc.2 收口）」**：保留。它们是「该结论在哪一宿主上实机复核」的出处标注，不是现行版本要求或区间，与本次升级事实不冲突（若后续 6.x 真机复核结论变化，应按任务要求增量修正该两句）。
- **`docs/limits/git-worktree.md:42,45`「rc.2 单一路线」**：第 2 轮整改已改为「正式槽位单一路线」，与同包 README「升级注意」段的路线命名口径一致；该两处是现行能力描述（`retainedBy.mainView` 判据与 `uiWorkspace.openSession` 导航面），不是历史说明。
- **`docs/limits/session-notification.md:14`「两个取值取自 v0.2.0」**：插件自身版本号出处标注，非宿主基线，保留。

## 6 未做（越界项）

`tasks.md` 未修改；未创建 git 提交；未跑 `pnpm install` / `check:pkg`；`lib/` 生成物未动。

## 7 第 2 轮整改（REVIEW-1 REJECTED）

- **问题 1（字段名）**：README 把版本区间所在字段写成不存在的 `dsh.engines.dsh`，实际是 `package.json` 顶层 `engines.dsh`（`engines: { dsh, node }`，与 `R-PKG-ENGINES-DSH` 条款口径一致）。已就地改正 16 处 / 16 文件，中英成对、未加新段落：
  根 `README.md:79` / `README.en.md:84`（新补的 dsh CLI 行）、`packages/{dsh-cost-panel,dsh-figma-mcp,dsh-git-worktree,dsh-open-design-mcp,dsh-session-notification}/README{,.en}.md` 的前置行、`packages/{dsh-prompt-hub,dsh-ui-plus}/README{,.en}.md` 的新补前置行。
- **问题 2（命名口径）**：`docs/limits/git-worktree.md:42,45` 的「（rc.2 单一路线）」改为「（正式槽位单一路线）」，与同包 README「升级注意」段一致；该两处是现行能力描述（`retainedBy.mainView` 判据、`uiWorkspace.openSession` 导航面），不是历史说明，故改写而非保留。
- **复验**：`node scripts/check/r-docs/index.mjs` → `check:docs通过（扫描 12 项）` RC=0；`grep -rn "dsh.engines.dsh" README*.md packages/*/README*.md` 无输出（RC=1）；正向抽样 `engines.dsh` 命中 16 个 README 文件各 1 处。日志见 `impl-5.3.log` 末段「第 2 轮整改」。
- 本轮仍只改文档（README 16 份 + `docs/limits/git-worktree.md`），未 commit、未改 `tasks.md`、未动源码/测试/清单/锁文件/规则面六件。
