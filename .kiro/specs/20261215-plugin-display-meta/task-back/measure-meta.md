# 宿主实测记录 — task 3.2（20261215-plugin-display-meta）

- Date: 2026-12-16（初始实测 2026-12-15；2026-12-16 复核通过）
- Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3
- Worktree: `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-93024531`
- 目标实例：`http://127.0.0.1:3081`（`DSH_HOME=~/.dsh-plugins-workspace`，profile `web`）；未触碰 63823 实例。
- 总判定：**PASS** —— 需求 3.1 / 3.2 / 3.3 经当前 worktree 产物在 3081 的用户人工逐页复核，中英文标题与描述与 `design.md` Data Models 一致；需求 4.1–4.3 已记录宿主依据与 3081 回落观察（属宿主行为，未改本仓元数据触发）。

## 1. 构建与类型检查

命令（worktree 根执行）：

```bash
pnpm -r build > /tmp/impl-3-2-build.log 2>&1
echo BUILD_RC=$?          # 0
pnpm -C packages/dsh-plugin-shared typecheck > /tmp/impl-3-2-shared-typecheck.log 2>&1
echo TYPECHECK_RC=$?      # 0
```

| 项目 | 命令 | RC | 日志 |
|---|---|---|---|
| 八包构建 | `pnpm -r build` | 0 | `/tmp/impl-3-2-build.log` |
| 共享库类型检查 | `pnpm -C packages/dsh-plugin-shared typecheck` | 0 | `/tmp/impl-3-2-shared-typecheck.log` |

## 2. 安装 / 让 3081 指向当前 worktree / 重启尝试

### 2.1 `install-local` 流程

```bash
DSH_HOME="$HOME/.dsh-plugins-workspace" node scripts/install-local.mjs --profile web \
  > /tmp/impl-3-2-install-local.log 2>&1
echo INSTALL_RC=$?        # 1
```

实际输出（`/tmp/impl-3-2-install-local.log`）：

```text
[dsh-plugins] DSH_HOME 已选定：~/.dsh-plugins-workspace

[dsh-plugins] 未找到 dsh CLI（ENOENT）。
本仓插件要求 dsh >=0.1.5-rc.1，请先装好 dsh CLI 再重跑。
```

退出码 **1**；脚本在探测 CLI 阶段中止，未执行 `pnpm install`、构建或 `dsh plugin add`。

### 2.2 profile 写入沙箱探测

```bash
touch "$HOME/.dsh-plugins-workspace/profiles/web/.write-probe"
# touch: ~/.dsh-plugins-workspace/profiles/web/.write-probe: Operation not permitted
# RC=1
```

当前会话文件沙箱为 `workspace-write`，无法写入 profile 目录；approval 已禁用，不能升级权限。

### 2.3 2026-12-16 复核：profile 已指向当前 worktree

- `~/.dsh-plugins-workspace/profiles/web/package.json` 的 8 个 `@heavenzhen999/*` 依赖已全部为 `link:.../worktree/auto-93024531/packages/<pkg>`（`grep -o 'auto-[a-z0-9]*' ... | sort -u` 仅 `auto-93024531`；旧 `auto-da2e0d15` 为 0）。
- 3081 实例运行中（`http://127.0.0.1:3081/` 无登录态请求返回 HTTP 401），当前 worktree 产物已进入 web profile 并被加载；未触碰 63823。

## 3. 3081 浏览器实测（Chrome DevTools MCP）

### 3.1 连通与登录

- `http://127.0.0.1:3081/` 无登录态请求返回 HTTP **401**。
- Chrome DevTools MCP `list_pages` 可用（1 个 `about:blank`），`mcp__chrome-devtools-mcp__new_page` 打开 `http://127.0.0.1:3081/` 成功，但未带 cookie 时页面文本为 `dsh web authentication required; reopen the URL printed by dsh web.`。
- 使用既有 cookie jar `/tmp/dsh3081.jar`（`curl -b` 返回 HTTP **200**）在页面设置同一 auth cookie 后刷新，已登录 3081（页面标题 `DSH 本地构建`，宿主 `0.2.2-rc.5-9c2670d`），可进入插件列表页与八个插件详情页。

### 3.2 旧产物 DOM 读数（2026-12-15，重指向前的回落观察）

> 说明：本节是 2026-12-15 重指向前的旧产物观察，仅用于需求 4.1 的回落依据；当前产物的展示核对见 3.3。宿主详情页的元数据标题节点是 `h3.iS88WW_detailTitle`；DOM 中的 `<h1>` 是包 README 的 Markdown 标题（短包名）。

| 包 | 元数据标题 `h3.iS88WW_detailTitle` | 页面 `<h1>`（README 标题） | 详情描述 `p.iS88WW_detailDesc`（旧 `package.json` 描述） |
|---|---|---|---|
| `dsh-cost-panel` | `@heavenzhen999/dsh-cost-panel` | `dsh-cost-panel` | `Lightweight LLM provider balance & session cost panel for DeepSeek Harness Web GUI. Shows provider balances in the sidebar carousel and per-session cost details inside the official stats dialog. Private, local-only.` |
| `dsh-figma-mcp` | `@heavenzhen999/dsh-figma-mcp` | `dsh-figma-mcp` | `Figma MCP 插件：把本机 Figwright 桥（@figwright/mcp）接进 DSH 会话，提供 5 个读写工具、组件详情页的测试连接与状态面，桥按需懒挂载。` |
| `dsh-git-worktree` | `@heavenzhen999/dsh-git-worktree` | `dsh-git-worktree` | `Task-scoped git worktree support for DeepSeek Harness: isolated worktrees under <repo>/.dsh/worktree/, durable per-repo manifest, human-only bring-back/finish/remove.` |
| `dsh-open-design-mcp` | `@heavenzhen999/dsh-open-design-mcp` | `dsh-open-design-mcp` | `Open Design MCP 插件：把本机 Open Design 的 MCP 服务器接进 DSH 会话，提供粘贴配置解析、端点自动探测、设置卡与连接测试。` |
| `dsh-open-in-editor` | `@heavenzhen999/dsh-open-in-editor` | `dsh-open-in-editor` | `Open the session workspace in built-in editors: overridable session open menu, workspace-row open entries, editor icon endpoint and an open-editor route. Private, local-only.` |
| `dsh-prompt-hub` | `@heavenzhen999/dsh-prompt-hub` | `dsh-prompt-hub` | `Prompt library for DeepSeek Harness: a composer-side prompt button, an in-conversation overlay panel and clip-to-library — host routes + client panels.` |
| `dsh-session-notification` | `@heavenzhen999/dsh-session-notification` | `dsh-session-notification` | `Session event audio notifications for DeepSeek Harness Web GUI: play sounds on completed/failed/question/approval events. Private, local-only.` |
| `dsh-ui-plus` | `@heavenzhen999/dsh-ui-plus` | `dsh-ui-plus` | `Web GUI tweaks for the DSH sidebar expanded state: content-sized logo row and a compact New Session button. Private, local-only, runtime style injection.` |

### 3.3 需求 3.1 / 3.2 / 3.3 复核（2026-12-16 PASS）

当前 worktree 产物已装入 3081。用户对照中文/英文对照表逐页核对后确认当前详情页显示正确，八包标题与描述均与 `design.md` Data Models 表及 §4 文件读数一致。

- **3.1 / 3.2（中文展示名与描述）**：PASS（用户人工复核确认；8 包取值见 §4）。
- **3.3（英文展示名与描述）**：PASS（用户人工复核确认；8 包取值见 §4）。
- **标题节点口径**：元数据标题节点为 `h3.iS88WW_detailTitle`，DOM `<h1>` 是 README 标题；本轮核对按 `h3.iS88WW_detailTitle` 与描述文本核对。
- **控制台**：用户未报告元数据诊断报错；本轮 agent 未连接浏览器 MCP，未重采 DOM。

## 4. 当前 worktree 八包 locale 值（文件读数，非 DOM）

由 `packages/<pkg>/locale/zh.json` 与 `packages/<pkg>/locale/en.json` 直接读取（脚本 `/tmp/impl-3-2-dump.cjs`，结果 `/tmp/impl-3-2-locale-values.json`，RC=0）；与 `design.md` Data Models 表值一致，并已由 2026-12-16 用户人工复核确认 3081 当前详情页显示与该表一致（见 §3.3；本轮 agent 未重采 DOM）。

| 包 | `zh.json` `meta.title` | `zh.json` `meta.description` | `en.json` `meta.title` | `en.json` `meta.description` |
|---|---|---|---|---|
| `dsh-cost-panel` | 成本面板 | 每个实例对应一份订阅，阈值各自一份。同一家 provider 可以有多个实例。 | Cost panel | One subscription per instance, with its own threshold. The same provider can have multiple instances. |
| `dsh-figma-mcp` | Figma MCP | 通过本机 Figwright 桥读写 Figma 画布（不需要 Personal Access Token；需要 Figma 桌面版） | Figma MCP | Read and write the Figma canvas through the local Figwright bridge (no Personal Access Token needed; requires the Figma desktop app). |
| `dsh-git-worktree` | 工作树 | 任务级 worktree 隔离设置 | Worktree | Task-level worktree isolation settings. |
| `dsh-open-design-mcp` | Open Design MCP | 把本机 Open Design 的 MCP 服务器接进 DSH 会话，解析粘贴的配置文本并即时注册。 | Open Design MCP | Connects the local Open Design MCP server to DSH sessions: parses pasted configuration text and registers it immediately. |
| `dsh-open-in-editor` | 在编辑器中打开 | 控制自建打开菜单的注册，以及工作区行菜单是否注入编辑器行。 | Open in editor | Controls registration of the built-in open menu and whether the workspace-row menu includes editor rows. |
| `dsh-prompt-hub` | 提示词库 | 词库按钮的配置。 | Prompt library | Configuration for the prompt library button. |
| `dsh-session-notification` | 声音提醒 | 主会话完成 / 向你提问 / 请求授权时播放提示音。 | Sound notifications | Play a sound when the main session completes, asks you a question, or requests approval. |
| `dsh-ui-plus` | 界面增强 | 侧栏展开态的几何与槽排布修正（logo 行、New Session 按钮、脚部动作槽「一插件一排」） | UI enhancements | Layout and slot geometry fixes for the sidebar expanded state (logo row, New Session button, footer action slots "one plugin per row"). |

补充（只读导出解析核对，非 DOM / 非宿主渲染）：在 `/tmp/impl-3-2-resolve` 对当前 worktree 八包建立 node_modules 符号链接后，用 Node `createRequire` 解析 `@heavenzhen999/<pkg>/locale/{zh,en}.json`，16/16 解析成功且 `meta.title` / `meta.description` 非空（脚本 `/tmp/impl-3-2-resolve.cjs`，日志 `/tmp/impl-3-2-resolve.log`，RC=0）。

## 5. 需求 4.1–4.3 回落行为（宿主行为）

### 5.1 宿主文档与实现依据

- 宿主技能文档 `~/Workspaces/deepseek-harness-dev/packages/preset/agent-preset/skills/dsh-doc/references/host-plugin.md`（`## Display metadata, detail document, and icon`，约 lines 29–34、54）：Plugin Manager 从导出的 locale JSON 读 `meta.title` / `meta.description`；无浏览器控制时检查已安装资源并报告渲染未核验，不得仅凭安装宣称视觉成功。
- 宿主文档 `~/Workspaces/deepseek-harness-dev/docs/cookbook/adding-a-package.md` lines 141–144：字段独立回落（在视图特定名称格式化之前）：标题 `locale meta.title` → 包根插件的 `package.json.name` → 完整 Cordis 插件名；描述 `locale meta.description` → 包根插件的 `package.json.description` → 不显示描述。
- 宿主实现 `~/Workspaces/deepseek-harness-dev/packages/boot/app-boot/src/package-meta.ts`：
  - lines 147–156 `localizedText`：某字段在所有 locale 字典中均无值返回 `fallback`，有翻译时保留逐语言映射，英文缺省用 `fallback ?? finalFallback`。
  - lines 175–196 `readPluginMeta`：`title` 的 fallback 为 `fallbackText(manifest?.name)`，最终 fallback 为模块 specifier；`description` 的 fallback 为 `fallbackText(manifest?.description)`，最终 fallback 为空串；缺失 description 时 `text` 不包含该键（不渲染空行）。包根插件读取其导出的 `./package.json`；当前八包均导出 `./package.json`（已核对 `packages/dsh-figma-mcp/package.json` 的 `exports`）。
- 宿主单测 `~/Workspaces/deepseek-harness-dev/packages/boot/app-boot/tests/package-meta.spec.ts`：lines 120–123 无 locale 资源时回落 `package.json` 字段；lines 125–140 逐字段回落；lines 142–147 非英文描述保留且英文最终回落为空串；lines 160–163 缺失/空白 package 字段不产生文本。

### 5.2 3081 实际回落观察（宿主已装且无 locale 元数据的条目）

重指向前的 3081 上八个 `@heavenzhen999/*` 旧产物均无 `locale/` 目录，实测（见第 3.2 节）：

- **4.1 未声明 `meta.title` → 回落包名**：八个详情页元数据标题 `h3.iS88WW_detailTitle` 全部显示包名 `@heavenzhen999/<pkg>`，未显示设计展示名。**PASS（宿主行为，3081 实测）**。
- **4.2 未声明 `meta.description` → 不显示空描述行**：八个详情页描述均非空，显示的是旧 `package.json.description`（宿主先回落包 `description`）。实测未出现空描述行；但“缺 `meta.description` 且无 `package.json.description` 时完全不渲染描述”的分支，本轮 3081 未单独触发，依据宿主文档实现与单测确认（将输出省略 description 字段）。**PASS（宿主行为；空描述分支为文档/实现依据）**。
- **4.3 归属**：4.1 / 4.2 均由宿主读取与渲染实现承担；本仓八包已声明展示名与描述，未通过改本仓元数据触发回落分支。

## 6. 结论

- 构建 `pnpm -r build` RC=0；`packages/dsh-plugin-shared typecheck` RC=0。
- 2026-12-16 复核：profile `web` 的 8 个 `@heavenzhen999/*` 已指向当前 worktree `auto-93024531`，3081 运行中；早先在沙箱内 `install-local` RC=1（dsh CLI ENOENT）与 profile 不可写仅为初次尝试记录。
- **需求 3.1、3.2、3.3：PASS**（用户 2026-12-16 人工复核确认八包中英文标题与描述与对照表一致）。
- **需求 4.1、4.2、4.3：已记录宿主行为依据与 3081 回落观察**；4.1 有 3081 实测，4.2 的空描述分支为宿主文档/实现/单测依据。
