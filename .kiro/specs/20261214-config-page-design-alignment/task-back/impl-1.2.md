# impl-1.2 回执 · 构建八包并装载到 web profile（3081 实例）

- 任务：1.2（非行为类：构建与装载）
- 状态：READY_FOR_REVIEW
- 特性：20261214-config-page-design-alignment
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只做构建与装载；未改源码、未改 `tasks.md`、未建提交（`git status --short` 为空）。

## 执行环境核实

- 3081 进程进场时未运行（`lsof -nP -iTCP:3081 -sTCP:LISTEN` 无输出）。
- 历史启动方式核实（`~/.zsh_history` 44256-44258）：`cd ~/Workspaces/deepseek-harness-dev && DSH_HOME=~/.dsh-plugins-workspace pnpm dsh web --no-open --port 3081`。
- 启动后核实 3081 进程环境：`ps eww -p 67293` → `DSH_HOME=~/.dsh-plugins-workspace`；监听 `127.0.0.1:3081`。
- 55011 实例未触碰，仍在监听（PID 67984，`DeepSeek`）。

## 构建命令与 RC

| 命令 | RC | 摘要 |
| --- | --- | --- |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm --filter @heavenzhen999/dsh-figma-mcp build` | 0 | `verify-skill-bundle` 通过 |
| `pnpm --filter @heavenzhen999/dsh-open-design-mcp build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-session-notification build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-ui-plus build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-open-in-editor build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-prompt-hub build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-git-worktree build` | 0 | client CJS 构建完成 |
| `pnpm --filter @heavenzhen999/dsh-cost-panel build` | 0 | client CJS 构建完成 |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

各包构建日志：`/tmp/build-<pkg>.log`（均 RC=0）。

## 装载命令与 RC

使用 `DSH_HOME=~/.dsh-plugins-workspace` 与 dsh CLI（`~/.nvm/versions/host/v22.20.0/bin/dsh`，0.2.2-rc.5，与 dev 仓一致），在工作目录逐包执行：

| 命令 | RC | 摘要 |
| --- | --- | --- |
| `dsh plugin --profile web add ./packages/dsh-figma-mcp` | 0 | Done in 19ms |
| `dsh plugin --profile web add ./packages/dsh-open-design-mcp` | 0 | Done in 13ms |
| `dsh plugin --profile web add ./packages/dsh-session-notification` | 0 | Done in 12ms |
| `dsh plugin --profile web add ./packages/dsh-ui-plus` | 0 | Done in 12ms |
| `dsh plugin --profile web add ./packages/dsh-open-in-editor` | 0 | Done in 13ms |
| `dsh plugin --profile web add ./packages/dsh-prompt-hub` | 0 | Done in 12ms |
| `dsh plugin --profile web add ./packages/dsh-git-worktree` | 0 | Done in 13ms |
| `dsh plugin --profile web add ./packages/dsh-cost-panel` | 0 | Done in 12ms |

说明：进场时 web profile 已有这八个包的 link/bundles 条目（时间戳 Dec 14 11:51，指向当前 worktree）；本次 `add` 幂等重跑，八条均 RC=0。

## 安装后的 profile 条目核对（`~/.dsh-plugins-workspace/profiles/web`）

- `package.json` → `dsh.profile.bundles` 含全部八个 `@heavenzhen999/dsh-*`：`bundles_has_8=true`。
- `package.json` → `dependencies` 含全部八个 link 条目：`deps_has_8=true`。
- `node_modules/@heavenzhen999/*` 八条符号链接解析：
  - `dsh-figma-mcp` → `../../../../../Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15/packages/dsh-figma-mcp`
  - `dsh-open-design-mcp` → `.../packages/dsh-open-design-mcp`
  - `dsh-session-notification` → `.../packages/dsh-session-notification`
  - `dsh-ui-plus` → `.../packages/dsh-ui-plus`
  - `dsh-open-in-editor` → `.../packages/dsh-open-in-editor`
  - `dsh-prompt-hub` → `.../packages/dsh-prompt-hub`
  - `dsh-git-worktree` → `.../packages/dsh-git-worktree`
  - `dsh-cost-panel` → `.../packages/dsh-cost-panel`

## 3081 启动与冒烟

- 启动命令：`cd ~/Workspaces/deepseek-harness-dev && DSH_HOME=~/.dsh-plugins-workspace nohup pnpm dsh web --no-open --port 3081 >> ~/.dsh-plugins-workspace/logs/web-3081.log 2>&1 &`
- 监听：`127.0.0.1:3081`（node PID 67293）。
- HTTP：`curl http://127.0.0.1:3081/` → 401（需 token）；带本次启动日志中的 token 访问 → HTTP 200。
- 新启动日志段（4 行）：仅命令行、`dsh web: http://127.0.0.1:3081/?token=...`、`[llm-deepseek-account] model listing ... loaded 2 model(s)`；无 error/warning。
- 浏览器冒烟（Chrome DevTools，页面 `http://127.0.0.1:3081/` 插件页「已安装」）：出现 `已安装插件` 分组，八个包均在列表且启用开关为 checked：
  - `@heavenzhen999/dsh-cost-panel`
  - `@heavenzhen999/dsh-figma-mcp`
  - `@heavenzhen999/dsh-git-worktree`
  - `@heavenzhen999/dsh-open-design-mcp`
  - `@heavenzhen999/dsh-open-in-editor`
  - `@heavenzhen999/dsh-prompt-hub`
  - `@heavenzhen999/dsh-session-notification`
  - `@heavenzhen999/dsh-ui-plus`
- 浏览器控制台 error/warn：`no console messages found`。

## 结论

八包构建全部通过、已装载进 `~/.dsh-plugins-workspace/profiles/web` 并在 3081 实例的插件页可见，新启动日志无装载报错。
