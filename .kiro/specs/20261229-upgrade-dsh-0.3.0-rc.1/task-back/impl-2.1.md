# 任务 2.1 实现回执：统一 9 个包的引擎、依赖与注入清单

- 任务：2.1 统一 9 个包的引擎、依赖与注入清单
- 边界：CompatBaseline
- 需求：requirements.md 1.1、1.2、1.3、3.1、3.5
- 设计：design.md「Compatibility / CompatBaseline」「Client / ClientRuntimeSurface」（新增 devDependencies 清单）、「File Structure Plan / Modified Files」
- 状态：完成（清单层；锁文件解析留任务 2.2，源码/类型迁移留任务 4.x）
- 性质：非行为类清单配置任务，不涉及 Feature Flag Protocol

## 变更范围

只改 10 个文件：`.nvmrc` + 9 个 `packages/*/package.json`。未改 `pnpm-workspace.yaml`、`pnpm-lock.yaml`、源码、测试、README；未跑任何会改写锁文件的 `pnpm install`；未创建 git 提交；未改 `tasks.md`。

统一改写（9 包）：

1. `engines.node` → `^24.22.3 || >=26.13.1`；`.nvmrc` → `24.22.3`。
2. 8 个插件包顶层 `engines.dsh` → `>=0.3.0-rc.1 <0.4.0`；`dsh-plugin-shared` 保持不声明 `engines.dsh`；全仓无废弃 `dsh.engines` 嵌套声明（改前改后均无）。
3. `devDependencies` 中所有 `@deepseek-ai/dsh-*` 平台包 → `0.3.0-rc.1`（精确）；`@deepseek-ai/cordis` → `~4.2.0`；`react`/`react-dom` → `^19.3.1`；`@types/react`/`@types/react-dom` → `~19.3`；`@deepseek-ai/schemastery` → `~3.20.0`。
4. `peerDependencies` 中所有 `@deepseek-ai/dsh-*` → `>=0.3.0-rc.1 <0.4.0`；`@deepseek-ai/cordis` → `~4.2.0`；`react`/`react-dom` → `^19.3.1`。
5. `dependencies` 中 `@deepseek-ai/schemastery` → `~3.20.0`；平台包仍未出现在 `dependencies`（R-PKG-DEPS 口径）。`zod`、`@figwright/mcp` 等非宿主依赖保持原值。
6. 删除 `@deepseek-ai/dsh-client-runtime` 的全部依赖/peer 条目（8 个插件包 devDependencies + shared 的 peerDependencies）与 7 个包的 `dsh.client.inject` 条目；删除全部 `@deepseek-ai/dsh-client-ui-settings-plugins` 的 inject 条目（该包原本只出现在 inject，无依赖声明）。
7. 包版本号（`0.1.2` / `0.2.0` / `0.0.0`）、`private`、发布字段、其余键一律未动。

新增 devDependencies（均精确 `0.3.0-rc.1`，仅 devDependencies）：

| 新增包 | 目标包 |
| --- | --- |
| `@deepseek-ai/dsh-client-ui-renderer` | cost-panel、figma-mcp、open-design-mcp、open-in-editor、ui-plus |
| `@deepseek-ai/dsh-api-session-controller` | session-notification、open-in-editor |
| `@deepseek-ai/dsh-client-locale` | ui-plus |
| `@deepseek-ai/dsh-client-ui-settings` | ui-plus |
| `@deepseek-ai/dsh-error` | cost-panel、figma-mcp、git-worktree、open-in-editor |

`@deepseek-ai/dsh-error@0.3.0-rc.1` 经 npm registry 确认存在（见日志 [8]），与预演一致，未做收窄或补齐。

注入清单终态（8 个插件包，顺序保持原相对顺序）：

```
cost-panel          locale, ui-primitives, ui-conversation, ui-settings
figma-mcp           locale, ui-primitives, ui-settings
git-worktree        locale, ui-primitives, ui-conversation, ui-context-menu, ui-settings
open-design-mcp     locale, ui-primitives, ui-settings
open-in-editor      ui-conversation, ui-context-menu, ui-primitives, ui-settings, ui-workspace
prompt-hub          locale, ui-primitives, ui-conversation, ui-settings
session-notification locale, ui-primitives, ui-conversation, ui-settings
ui-plus             locale, ui-settings
```

## RED：改前复现（全文见 impl-2.1.log [1]）

只读审计脚本（临时件 `/tmp/audit-manifest.mjs`，不落仓库）按任务验收项逐条判定：

```
检查包数: 9（dsh-cost-panel … dsh-ui-plus）
通过项: 0；不符合项: 200
  FAIL .nvmrc: 期望 24.22.3，实际 "24.22.2"
  FAIL dsh-cost-panel engines.node: 期望 ^24.22.3 || >=26.13.1，实际 ">=24.9.0"
  FAIL dsh-cost-panel engines.dsh: 期望 >=0.3.0-rc.1 <0.4.0，实际 ">=0.2.2-rc.2 <0.3.0"
  FAIL dsh-cost-panel devDependencies 残留已删包 @deepseek-ai/dsh-client-runtime
  FAIL dsh-cost-panel dsh.client.inject 残留已删包 @deepseek-ai/dsh-client-runtime / -ui-settings-plugins
  …
MANIFEST-AUDIT: FAIL   RC=1
```

## GREEN：改后验证（全文见 impl-2.1.log [3]–[10]）

1. 同一审计脚本：`通过项: 192；不符合项: 0`，`MANIFEST-AUDIT: PASS`，`RC=0`。
2. 改动白名单审计（对照 `HEAD` 逐键/逐取值比对 9 份 manifest）：删除键仅为两个已删包、新增键仅为上表 5 个包、改动取值全部命中任务规定映射、`version` 与 `dsh.engines` 无变化、非清单字段零变化 → `DIFF-AUDIT: PASS`。
3. 版本号对照：`diff versions-before.json versions-after.json` 无差异（9 包版本号未变）。
4. 门禁（清单相关项，全部退出码 0）：`check:pkg`（25 项，含 R-PKG-ENGINES-DSH / R-PKG-ENGINES-NODE / R-PKG-DEPS / R-PKG-INJECT-CLIENT）、`check:repo`（6 项）、`check:client`（8 项）、`check:config`（1 项）、`check:host`（6 项）。
5. 格式：`npx --no-install oxfmt --check .nvmrc packages/*/package.json` → All matched files use the correct format，RC=0。
6. inject 一致性：8 个插件包 `dsh.client.inject` 全部为 `0.3.0-rc.1` 实际存在的客户端平台包（npm 逐个 view 命中，两个已删包 view 为 MISSING）；`inject` ⊇ 客户端值导入，无 `value-not-inject` 项（R-PKG-INJECT-CLIENT 同时通过）。保留的 type-only 服务包条目属运行时加载契约，未擅自收敛。
7. 残留扫描：`grep -rn "dsh-client-runtime\|dsh-client-ui-settings-plugins" --include=package.json . --exclude-dir=node_modules` → 无匹配（RC=1）。
8. `git diff --stat`：10 files changed, 183 insertions(+), 191 deletions(-)；`git status --short` 仅这 10 个文件（另有本 spec task-back 产物）。

## 未做 / 留给后续任务

- 未执行 `pnpm install`：锁文件仍为旧基线，`pnpm install --frozen-lockfile` 在任务 2.2 生成新锁前会因清单与锁不一致而失败，属预期。
- 未跑 typecheck/test/build：源码仍在导入 `@deepseek-ai/dsh-client-runtime/client` 等旧入口，任务 3.x / 4.x 承接；本任务只对清单做静态验证。
- `pnpm-workspace.yaml` 的 schemastery override（`~3.20.0`）与 age 豁免属任务 2.2，未触碰。

## 关注点（CONCERNS）

1. `@deepseek-ai/dsh-client-ui-renderer` 按 design 只补到 cost-panel / figma-mcp / open-design-mcp / open-in-editor / ui-plus。但 `git-worktree`、`prompt-hub`、`session-notification` 的客户端源码也直接访问 `ctx.slots`（如 `git-worktree/src/client/index.ts:317`、`prompt-hub/src/client/components/panels/register.ts:139`）。若 4.x 迁移后 `ctx.slots` 的服务增强只能来自 `ui-renderer/client`，这三个包可能需要在对应任务里补该 devDependency；本任务按任务卡与 design 的显式清单执行，未越界添加。
2. per-package devDependencies 里 `@types/node` 仍为 `^22.20.0`：任务与 design 未列入本次统一项，保持原值（Node 引擎已升到 24 系，若评审认为类型面应同步，属另立改动）。
3. `inject` 中保留的 `locale` / `ui-settings` / `ui-conversation` / `ui-context-menu` / `ui-workspace` 条目目前多为 type-only 依赖（服务增强在迁移后仍为 type-only）。这些条目是运行时客户端平台加载契约，仅删除两个已删包，未按「值导入」反向收敛，避免提前改变运行时加载面。
4. 审计脚本均在 `/tmp` 运行、未污染仓库；仓库内无新增临时文件（`/tmp/inject-audit*.mjs`、`/tmp/audit-manifest.mjs`、`/tmp/apply-manifest.mjs`、`/tmp/diff-audit.mjs`）。

## 证据路径

- 回执：`.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-2.1.md`
- 命令输出全文：`.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-2.1.log`
