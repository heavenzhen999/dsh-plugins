RC=0 ｜ 失败清单：无（0 项）

# 任务 6.4 · 交付边界与解耦核对（CompatBaseline）

核对对象：需求 7.1 / 7.2 / 7.3 / 7.4；design.md「Compatibility / CompatBaseline」与「Verification / VerificationHarness」。
核对性质：只读核对（`git diff` / `git log` / `grep` / `git status`）。未修改任何代码、规格、锁文件；未创建 git 提交。

## 0. 核对基点与范围

| 项 | 值 |
|----|----|
| 基点 commit（本次改动起点） | `c5346f38800192a900becf78095c3b2bc2a99e1f` |
| 基点确定方式 | `git merge-base master HEAD`（分支 base 即 master 侧）；`git rev-parse --abbrev-ref HEAD` = `worktree/auto-f8d58b12` |
| 当前 HEAD | `b9a7c25c427b0d1adaf300065f77c0f4604ab864` |
| 区间提交数 | `git rev-list --count c5346f38..HEAD` = 22 |
| 变更文件数 | 173（`git diff --name-status` 计数） |
| diff 总计 |  173 files changed, 3955 insertions(+), 1202 deletions(-) |

改动集中在 9 个 `package.json`、`.nvmrc`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`packages/**/src`、`packages/**/tests`、包 README、`docs/limits` 与 `docs/projects/internal-contracts`、2 个 scripts 文件，以及本 spec 目录。

## 1. 版本号 / changeset / 发布推送（需求 7.1）

### 1.1 九个 `package.json` 的 `version` 与基点一致

| 文件 | 基点 `version` | HEAD `version` | 结论 |
|------|----------------|----------------|------|
| `packages/dsh-cost-panel/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-figma-mcp/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-git-worktree/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-open-design-mcp/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-open-in-editor/package.json` | `0.2.0` | `0.2.0` | 一致 |
| `packages/dsh-plugin-shared/package.json` | `0.0.0` | `0.0.0` | 一致 |
| `packages/dsh-prompt-hub/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-session-notification/package.json` | `0.1.2` | `0.1.2` | 一致 |
| `packages/dsh-ui-plus/package.json` | `0.1.2` | `0.1.2` | 一致 |

证据命令：

```bash
git show c5346f38:<pkg>/package.json | grep -m1 '"version"'   # 与 HEAD 逐包比对
git ls-files '*package.json' | grep -v node_modules              # 全仓仅根 manifest + 9 个包 manifest
```

补充：9 个 `package.json` 的 `publishConfig` / `private` / `files` / `name` / `repository` / `license` / `dist-tag` 无任何增删行；根 `package.json` 本次零改动。实际改动仅为依赖声明、`engines`、`dsh.client.inject` 与 peer 区间。

### 1.2 无 changeset

```bash
ls -la .changeset                                          # 仅 README.md / config.json
git ls-tree -r --name-only c5346f38 .changeset           # 基点已存在同两文件
git diff --name-status c5346f38..HEAD -- '.changeset/**' # 无输出
```

结论：`.changeset/**` 无新增、无修改、无删除。

### 1.3 无发布 / 推送相关改动

```bash
git diff --name-only c5346f38..HEAD | grep -Ei 'release|publish|deploy|\.npmrc|CHANGELOG|tag|push|ci|workflow'
# 无命中
git diff --quiet c5346f38..HEAD -- .github && echo UNCHANGED   # UNCHANGED
# 新增行扫描 npm publish / gh release / git push / --tag / dist-tag / registry.npmjs → 无命中
```

`.github/workflows/ci.yml` 与 `release.yml` 均未被修改；新增行中无 npm 发布、无 tag、无推送动作。

**结论（7.1）：通过，无违规。**

## 2. 规则面六件与既有 spec 产物（需求 7.2 / 7.3）

| 规则面文件 | 检查 | 结论 |
|------------|------|------|
| `docs/standards/**` | `git diff --stat c5346f38..HEAD -- docs/standards/**` 无输出 | 未修改 |
| `.repo-lint.yaml` | `git diff --stat c5346f38..HEAD -- .repo-lint.yaml` 无输出 | 未修改 |
| `docs/项目结构.md` | `git diff --stat c5346f38..HEAD -- docs/项目结构.md` 无输出 | 未修改 |
| `docs/门禁规范.md` | `git diff --stat c5346f38..HEAD -- docs/门禁规范.md` 无输出 | 未修改 |
| `docs/规范维护.md` | `git diff --stat c5346f38..HEAD -- docs/规范维护.md` 无输出 | 未修改 |
| `AGENTS.md` | `git diff --stat c5346f38..HEAD -- AGENTS.md` 无输出 | 未修改 |

```bash
git diff --stat c5346f38..HEAD -- docs/standards .repo-lint.yaml docs/项目结构.md docs/门禁规范.md docs/规范维护.md AGENTS.md
# 无输出
```

既有 spec 产物：

```bash
git diff --name-only c5346f38..HEAD -- '.kiro/**' | grep -v '.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/'   # 无输出
git status --porcelain --untracked-files=all .kiro                        # 0 条
ls -d .kiro/specs/*2026122*                                               # 20261228-… 与 20261229-…（后者为本 spec）
```

结论：`.kiro` 下全部变更落在本 spec 目录；`20261228-open-in-editor-session-menu` 等旧 spec 保持原样；`.kiro` 工作区无未跟踪残留文件、无未提交改动；`docs/` 下仅改动 `docs/limits/**`（7 篇）与 `docs/projects/internal-contracts/**`（4 篇）这类包级说明，不属规则面。

**结论（7.2 / 7.3）：通过，无违规。**

## 3. 旧宿主 0.2.2 兼容分支、双版本矩阵与依赖/锁（需求 7.4）

### 3.1 `0.2.2` / `0.2.2-rc.5` 命中分布

| 范围 | 命中数 | 性质 | 判定 |
|------|--------|------|------|
| 全仓（排除 node_modules / .git / pnpm-lock.yaml） | 261 | 全部位于 `.kiro/specs/**` 历史文档与本 spec 的 brief / requirements / design / tasks / task-back 记录 | 历史注记与规格文本，非代码 |
| 源码 / 测试 / 脚本 / 依赖声明（排除 `.kiro/`、`docs/`） | 0 | — | 无兼容分支 |
| `docs/` | 1 | `docs/todo/20261214-配置页对照设计稿缺陷.md:12` 环境注记（本次未改动） | 历史文档注记 |

```bash
grep -rIn --exclude-dir=node_modules --exclude-dir=.git --exclude=pnpm-lock.yaml '0\.2\.2' . | grep -v '/\.kiro/' | grep -v '/docs/'   # 无输出
grep -rIn --exclude-dir=node_modules --exclude-dir=.git '0\.2\.2-rc\.5' . | grep -v '/\.kiro/' | grep -v '/docs/'                     # 无输出
```

### 3.2 依赖声明与旧客户端包

- 9 个 `package.json` 中 `0.2.2*` 命中 0 处；基点声明 `"@deepseek-ai/dsh-storage": "0.2.2-rc.5"`、`">=0.2.2-rc.2 <0.3.0"`、`dsh >=0.2.2-rc.2 <0.3.0` 均已替换为 `0.3.0-rc.1` 与 `>=0.3.0-rc.1 <0.4.0`。
- 旧客户端包 `@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-settings-plugins` 在任何 `package.json` 中命中 0 处。
- `engines.dsh` 为单基线 `>=0.3.0-rc.1 <0.4.0`（8 个插件包；共享包不声明），`engines.node` 为 `^24.22.3 || >=26.13.1`，`.nvmrc` 为 `24.22.3`——单基线，无区间双轨。

### 3.3 锁文件

```bash
grep -c '0\.2\.2' pnpm-lock.yaml                       # 0
grep -c 'deepseek-ai/dsh-.*0\.2\.' pnpm-lock.yaml     # 0
grep -n '0\.2\.' pnpm-lock.yaml                        # 13 处，全为第三方包（fast-wrap-ansi@0.2.4、tinyglobby@0.2.17、is-arrayish@0.2.1）
grep -n "'@deepseek-ai/dsh-storage@" pnpm-lock.yaml      # '@deepseek-ai/dsh-storage@0.3.0-rc.1'
grep -n "@deepseek-ai/dsh-client-ui-slots@" pnpm-lock.yaml  # '@deepseek-ai/dsh-client-ui-slots@0.3.0-rc.1'
```

结论：锁文件不解析任何 `0.2.2` 系宿主包，宿主包统一解析到 `0.3.0-rc.1`。

### 3.4 兼容分支与双版本测试矩阵

```bash
grep -rlI -E 'hostVersion|clientVersion|dshVersion|DSH_VERSION|satisfies\(|compareVersions' packages scripts
# 仅 scripts/install/install-local.mjs、scripts/install/uninstall-local.mjs（本地安装 helper），无宿主版本分支
grep -rlI 'semver' packages scripts                      # 仅 scripts/check/r-pkg/r-pkg-engines-node.mjs（engines 校验）
grep -rlI -E "startsWith\('0\." packages scripts        # 无命中
grep -rnI -iE 'compat|legacy|backward' packages --include='*.ts' --include='*.tsx' --exclude-dir=lib
# 均为数据形状 / 测试替身 / 表单字段名 / tsdown 选项 / README 说明：
#   git-worktree src/client/index.ts:117 注释「workspaces lite 面」、
#   plugin-shared tsdown-base.ts:193 `legacyCjs: false`、
#   cost-panel tests/stubs/storage-domain.ts，无一处按宿主版本分支
```

测试面为单一基线：无按宿主版本参数化的用例或工程。`.github/workflows/ci.yml` 的 matrix 来自 `scripts/check-all/ci.mjs --matrix`（门禁分片），Node 版本统一取 `.nvmrc`，工作流本次零改动。`packages/*/lib/**` 为 gitignore 的构建产物（`git ls-files 'packages/*/lib/*'` = 0），不属交付面。

**结论（7.4）：通过，无违规。**

## 4. 变更文件面清单（分类汇总）

| 类别 | 文件数 |
|------|--------|
| manifest / 工具链 | 12 |
| 构建与校验脚本 | 2 |
| 包源码（src） | 51 |
| 包测试（tests） | 28 |
| 仓内文档（docs/） | 11 |
| 仓根文档 | 3 |
| 包 README | 18 |
| 本 spec 产物 | 47 |
| 包内其它（`tsdown-base.ts`） | 1 |
| 未分类 | 0 |
| 合计 | 173 |

其中删除（D）共 5 个文件：

```
packages/dsh-cost-panel/src/client/contracts/slot-contract.ts
packages/dsh-git-worktree/src/client/contracts/slot-contract.ts
packages/dsh-open-in-editor/src/client/contracts/slot-contract.ts
packages/dsh-plugin-shared/src/client/contracts/settings-slot.ts
packages/dsh-session-notification/src/client/contracts/slot-contract.ts
```

### 4.1 manifest / 工具链（12）

```
M .nvmrc
M packages/dsh-cost-panel/package.json
M packages/dsh-figma-mcp/package.json
M packages/dsh-git-worktree/package.json
M packages/dsh-open-design-mcp/package.json
M packages/dsh-open-in-editor/package.json
M packages/dsh-plugin-shared/package.json
M packages/dsh-prompt-hub/package.json
M packages/dsh-session-notification/package.json
M packages/dsh-ui-plus/package.json
M pnpm-lock.yaml
M pnpm-workspace.yaml
```

### 4.2 脚本（2）

```
M scripts/base/install/shared.mjs
M scripts/check/r-pkg/r-pkg-mirror-register.mjs
```

### 4.3 包源码（51）

```
M packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx
M packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx
M packages/dsh-cost-panel/src/client/components/panels/register.ts
M packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx
M packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx
M packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx
M packages/dsh-cost-panel/src/client/components/settings/register.ts
M packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx
M packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx
D packages/dsh-cost-panel/src/client/contracts/slot-contract.ts
M packages/dsh-cost-panel/src/client/index.ts
M packages/dsh-figma-mcp/src/client/i18n/index.ts
M packages/dsh-figma-mcp/src/client/index.ts
M packages/dsh-git-worktree/src/client/components/base/branch-select.tsx
M packages/dsh-git-worktree/src/client/components/base/reuse-select.tsx
M packages/dsh-git-worktree/src/client/components/base/searchable-select.tsx
M packages/dsh-git-worktree/src/client/components/menu/fork-entry-menu-icon.tsx
M packages/dsh-git-worktree/src/client/components/menu/workspace-manage-menu-icon.tsx
M packages/dsh-git-worktree/src/client/components/settings/settings-card.tsx
D packages/dsh-git-worktree/src/client/contracts/slot-contract.ts
M packages/dsh-open-design-mcp/src/client/index.ts
M packages/dsh-open-design-mcp/src/host/behaviors/probe.ts
M packages/dsh-open-in-editor/src/client/components/menu/copy-path-menu-icon.tsx
M packages/dsh-open-in-editor/src/client/components/menu/editor-icon.tsx
M packages/dsh-open-in-editor/src/client/components/menu/editor-menu-icon.tsx
M packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx
M packages/dsh-open-in-editor/src/client/components/menu/register.ts
M packages/dsh-open-in-editor/src/client/components/settings/settings-card.tsx
D packages/dsh-open-in-editor/src/client/contracts/slot-contract.ts
M packages/dsh-open-in-editor/src/client/index.ts
M packages/dsh-plugin-shared/src/client/components/base/select.tsx
M packages/dsh-plugin-shared/src/client/components/base/setting-row.tsx
M packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx
M packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx
M packages/dsh-plugin-shared/src/client/components/settings/settings-reset-button.tsx
D packages/dsh-plugin-shared/src/client/contracts/settings-slot.ts
M packages/dsh-plugin-shared/src/client/contracts/slot-names.ts
M packages/dsh-plugin-shared/src/client/index.ts
M packages/dsh-prompt-hub/src/client/components/panels/delete-confirm-modal.tsx
M packages/dsh-prompt-hub/src/client/components/panels/entry-form.tsx
M packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx
M packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-overlay.tsx
M packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx
M packages/dsh-prompt-hub/src/client/components/panels/register.ts
M packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx
M packages/dsh-session-notification/src/client/components/settings/settings-card.tsx
D packages/dsh-session-notification/src/client/contracts/slot-contract.ts
M packages/dsh-session-notification/src/client/index.ts
M packages/dsh-ui-plus/src/client/behaviors/styles.ts
M packages/dsh-ui-plus/src/client/components/settings/settings-card.tsx
M packages/dsh-ui-plus/src/client/index.ts
```

### 4.4 包测试（28）

```
M packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx
M packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx
M packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
M packages/dsh-cost-panel/tests/stubs/ui-primitives.ts
M packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts
M packages/dsh-git-worktree/tests/stubs/ui-primitives.ts
M packages/dsh-open-design-mcp/tests/host/behaviors/probe.spec.ts
M packages/dsh-open-design-mcp/tests/stubs/draft-harness.tsx
M packages/dsh-open-design-mcp/tests/stubs/ui-primitives.ts
M packages/dsh-open-in-editor/tests/client-index.spec.ts
M packages/dsh-open-in-editor/tests/client/behaviors/session-path.spec.ts
M packages/dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx
M packages/dsh-open-in-editor/tests/client/components/menu/service.spec.ts
M packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx
M packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts
M packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts
M packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx
M packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts
M packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts
M packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts
M packages/dsh-prompt-hub/tests/client/components/settings/settings-card.spec.tsx
M packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts
M packages/dsh-session-notification/tests/client-inject.spec.ts
M packages/dsh-session-notification/tests/index.spec.ts
M packages/dsh-session-notification/tests/stubs/ui-primitives.ts
M packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts
M packages/dsh-ui-plus/tests/smoke.spec.ts
M packages/dsh-ui-plus/tests/stubs/ui-primitives.ts
```

### 4.5 仓内文档 docs/（11）

```
M docs/limits/cost-panel.md
M docs/limits/figma-mcp.md
M docs/limits/git-worktree.md
M docs/limits/open-design-mcp.md
M docs/limits/open-in-editor.md
M docs/limits/plugin-shared.md
M docs/limits/ui-plus.md
M docs/projects/internal-contracts/open-design-mcp.md
M docs/projects/internal-contracts/open-in-editor.md
M docs/projects/internal-contracts/plugin-shared.md
M docs/projects/internal-contracts/session-notification.md
```

### 4.6 仓根文档（3）

```
M README.en.md
M README.md
M THIRD-PARTY-NOTICES.md
```

### 4.7 包 README（18）

```
M packages/dsh-cost-panel/README.en.md
M packages/dsh-cost-panel/README.md
M packages/dsh-figma-mcp/README.en.md
M packages/dsh-figma-mcp/README.md
M packages/dsh-git-worktree/README.en.md
M packages/dsh-git-worktree/README.md
M packages/dsh-open-design-mcp/README.en.md
M packages/dsh-open-design-mcp/README.md
M packages/dsh-open-in-editor/README.en.md
M packages/dsh-open-in-editor/README.md
M packages/dsh-plugin-shared/README.en.md
M packages/dsh-plugin-shared/README.md
M packages/dsh-prompt-hub/README.en.md
M packages/dsh-prompt-hub/README.md
M packages/dsh-session-notification/README.en.md
M packages/dsh-session-notification/README.md
M packages/dsh-ui-plus/README.en.md
M packages/dsh-ui-plus/README.md
```

### 4.8 本 spec 产物（47）

```
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/brief.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/design.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/requirements.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/research.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/spec.json
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-1.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-1.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-2.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-2.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-3.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-3.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.3.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.4.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.5.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.6.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.7.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-4.8.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-5.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-5.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-5.3.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-1.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-1.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-2.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-2.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-3.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-3.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.3.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.4.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.5.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.6.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.7.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-4.8.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-5.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-5.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-5.3.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-6.1.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-6.2.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/review-6.3.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/tasks-review-graph.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/verify-build.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/verify-gui.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/verify-smoke.md
A .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/tasks.md
```

### 4.9 包内其它（1）

```
M packages/dsh-plugin-shared/tsdown-base.ts
```

## 5. 结论

| 检查项 | 需求 | 结论 |
|--------|------|------|
| 版本号不变 / 无 changeset / 无发布推送改动 / 不改本 spec 以外 spec 产物 | 7.1 | 通过 |
| 规则面六件未修改；本 spec 目录外无 `.kiro/specs/**` 变更 | 7.2 / 7.3 | 通过 |
| 无 `0.2.2-rc.5` 兼容分支、无双版本测试矩阵、依赖与锁无 0.2.2 残留 | 7.4 | 通过 |

四项全部无违规，失败清单为空；本次核对未发现需要修复的遗漏，未改动任何文件（本报告与同名 `.log` 除外），未触碰 `tasks.md`、锁文件与 git 提交。

## 6. 规则面例外（用户批准，2026-12-29）

- **例外范围**：仅 `docs/standards/05-测试与能力降级.md` 的「降级点登记」表新增 3 行——`open-design-mcp-mcp-client-host`（`probe.ts:35`）、`open-in-editor-config-forms`（`client/index.ts:132`）、`open-in-editor-sessions`（`client/index.ts:148`），承载本次升级新引入的三处 `ctx.get` 读取口。
- **批准**：7.1 全量门禁报出 `R-TEST-DEGRADE-COVERAGE` 3 处后，用户于 2026-12-29 裁决选 A，明确批准该例外（需求 7.2 的规则面禁改在此点上豁免）。
- **其余规则面未改**：`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md` 与 `docs/standards/**` 的其他文件均未触碰；本次工作区改动仅 4 个文件（该 05 文件 + `probe.spec.ts` + `client-index.spec.ts` + `config-scope.ts` 注释）。
- **6.4 原结论的时效**：§1–§5 核对完成时（`ba2f27b`）该 05 文件确未被修改，原结论在登记前成立；例外是登记之后新增，不推翻 §1–§5。补登记后 `pnpm check:all` 15/15 通过（`task-back/verify-full.md`，RC=0），故 7.2 的实际交付面 = 规则面未改 + 用户批准的这一处例外。

EXIT_CODE=0
