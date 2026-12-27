---
STATUS: APPROVED
TASK: 6.4
RC: 0
EVIDENCE: task-back/impl-6.4.log
---

## 变更摘要

- 评审对象：验证/检索任务；本任务仅新增 `.kiro/specs/20261216-ui-context-menus/task-back/impl-6.4.md` 与 `.log`（日志按约定未跟踪），工作区无源码/测试/文档/版本改动；未改 `tasks.md`、未提交。
- 证据新鲜度：日志首段 HEAD `2f3a4863` 与当前 HEAD 一致，`git status` 与日志首尾状态一致（仅预先存在的 roadmap.md 修改与既有 untracked spec），证据产生后无代码改动。
- 三包验证与全仓构建（日志 S1–S4）：shared 23 文件/325 用例、open-in-editor 34/591、git-worktree 44/901 全部通过，三包 `tsc --noEmit` RC=0；`pnpm build` RC=0；日志首行 `RC=0 失败清单=无`、末行 `0`。
- 残留检索独立复核：当前产品面（`packages`、`docs/limits`、根与三包 README、`scripts`、`docs/standards`）旧共享导出/伪槽/旧 marker/旧适配器/旧注入目录零命中，唯一命中为允许的负向断言 `client-index.spec.ts:1721`；`packages/**/lib/**` 构建产物亦零命中；三包源码仅剩无关的 `searchable-select.tsx` `[data-active-row]` 查询与范围外 `hero-arming-injection`。
- 历史豁免核验：全仓 `rg -l` 命中文件仅位于 `.kiro/**`、`docs/plans/**`、`docs/todo/**` 与上述负向断言，当前产品面文档（README、limits、standards）未被混入豁免名单。
- 产物可加载独立抽验：两消费包 `lib/index.js`/`lib/client.js`/`lib/types/**` 存在且非空，`node --check` 通过；open-in-editor `lib/index.js` 动态 import 成功（导出 `Config,apply,inject,name`）；client bundle 经 `window.__ModuleLoader__.load` 桩加载均产出 `apply/inject` 导出；shared 入口解析到 `src/index.ts`/`src/client/index.ts` 且导出新常量、无旧导出。
- git-worktree `lib/index.js` 动态 import 受阻判定：缺 `@deepseek-ai/dsh-scope`（`@deepseek-ai/dsh-tools` 的 peer）为开发环境既有缺件——同仓 `dsh-figma-mcp`、`dsh-cost-panel` 的 `lib/index.js` 同样失败，且本特性对三包依赖版本条目零改动（仅 version 与 `dsh.client.inject` 新增）；属环境限制而非任务缺口，实现者已如实落盘并补 `node --check` 与 `import.meta.resolve`。
- 宿主与范围核对：baseline..HEAD 改动仅限三包、根 README、三份 limits、降级登记表与 spec 目录；无宿主源码、`node_modules`、`scripts/**`、根 `package.json`/`pnpm-lock.yaml` 改动；无旧 DOM 回退路径。
- 独立门禁抽验：`node scripts/check-repo.mjs` RC=0（25 段 / 9 包）。
- 结论：满足任务 6.4 全部可观察完成与需求 6.3、6.5、8.3、8.5，批准。

## 证据明细

- 实现者证据：`task-back/impl-6.4.log` 987 行，S1–S7 段落齐全；S1/S2/S3 exit=0（Test Files/Tests 与回执一致）、S4 `pnpm build` exit=0（三包 `lib/index.js`、`lib/client.js` 构建完成，产物 mtime 14:16）、S5.1–S5.5 零命中、S5.6 唯一负向断言、S5.9 16 个删除文件 + 2 目录确认不存在、S6/S7 脚本输出 PASS。
- 评审独立检索命令：`rg -n 'menu-cell|borrowCellClasses|classToken|OfficialCellClasses|SIDEBAR_WORKSPACES_ROW_MENU_SLOT|data-dsh-open-in-editor|data-dsh-git-worktree-menu-row|data-dsh-git-worktree-fork-menu|data-dsh-git-worktree-ws|workspace-menu-adapter|legacy-menu|fork-entry-menu([^a-z-]|$)|workspace-menu/(dom|mount|workspace-menu-row|rows\.module)|role="presentation"|ForkEntrySessionProbe|showToast' packages docs/limits README.md scripts docs/standards` → 仅 `packages/dsh-git-worktree/tests/client/client-index.spec.ts:1721`（`not.toContain('data-dsh-git-worktree-ws')`）。
- 评审独立旧文件核对：从 baseline `git show` 提取旧注入 DOM 属性（`data-dsh-open-in-editor-row/-ws`、`data-dsh-git-worktree-fork-menu-row`、`data-dsh-git-worktree-menu-row/-ws`、`role="presentation"`、`menu-cell` 等），在当前产品面全部零命中；旧目录 `src/client/workspace-menu`、`tests/client/workspace-menu` 不存在，`legacy/` 仅剩范围外的 `hero-arming-injection.*`。
- 评审独立产物核对：`ls -la` 两消费包 `lib/index.js`（69.87kB / 96.59kB）、`lib/client.js`（119.75kB / 173.55kB）与 `lib/types/client/index.d.ts` 非空；`node --check` 两包四个产物通过；`import('./lib/index.js')` open-in-editor 成功、git-worktree 报 `ERR_MODULE_NOT_FOUND @deepseek-ai/dsh-scope`，`dsh-figma-mcp`/`dsh-cost-panel` 同错；client bundle 经桩 loader 执行得 `PLUGIN_PACKAGE_NAME,apply,inject`（git-worktree 含 `name`）。
- 评审独立范围核对：`git diff --name-only df09e04d..HEAD` 剔除 task-back 后仅三包文件、`README.md`、三份 `docs/limits/*.md`、`docs/standards/2-common-能力降级.md`、`tasks.md`；`git diff --name-only` 当前仅有预先存在的 `M .kiro/steering/roadmap.md`。
- 占位标记与密钥：本任务仅新增两份 task-back 产物，无源码改动；`impl-6.4.md` 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、无密钥字面量。
- 评审 model：deepseek-v4.1-flash；reasoning_effort：未随派发提供。
