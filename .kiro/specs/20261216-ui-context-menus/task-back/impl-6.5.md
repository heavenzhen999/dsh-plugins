---
STATUS: DONE
TASK: 6.5
RC: 0
EVIDENCE: task-back/impl-6.5.log
---

# 真实宿主实机确认（需求 8.4）

## 本次确认

- 日期：2026-12-18；宿主：3081 实例（`DSH 本地构建 0.2.2-rc.5-9c2670d`，`http://127.0.0.1:3081/`；与用户当前环境同一实例，profile 位于 `~/.dsh-plugins-workspace`，未改 `~/.dsh`）。
- 安装与构建：3081 profile 的 `@heavenzhen999/dsh-open-in-editor`、`@heavenzhen999/dsh-git-worktree` 均软链到本 worktree `packages/*`；本次修复后执行 `pnpm -C packages/dsh-open-in-editor build`、`pnpm -C packages/dsh-git-worktree build` 均 RC=0，并重启 3081 实例使构建产物生效。
- 核对方式：Chrome DevTools MCP 直接操作真实浏览器；工作区菜单与「⋯」菜单均为宿主上下文菜单真实渲染。为不干扰本机应用，打开编辑器的宿主端点响应由页面内桩替代（仍执行真实贡献动作并捕获请求体）；复制目录以页内剪贴板 capture 观测实际写入文本。核对后已恢复开关、记忆与 manifest 临时绑定。
- 之前 6.5 的隔离宿主启动确认（`verify65`、端口 62027、零降级告警、HTTP 303）保留为启动层证据；本次在用户指定的 3081 真实实例补齐交互核对，结论由 `MANUAL_VERIFY_REQUIRED` 更新为通过。

## 需求 8.4 逐项核对结论

| 核对项 | 结论 | 观察证据 |
| --- | --- | --- |
| 工作区行菜单条目、顺序、默认态与图标 | 通过 | 打开 `daily~~` / `dsh-plugins` 工作区行菜单，条目顺序为：宿主「重命名」「删除工作区」→ open-in-editor 编辑器行「在 访达 中打开」「在 VS Code 中打开」「在 GitHub Desktop 中打开」「在 Ghostty 中打开」→「复制目录」→「Worktree 管理」；编辑器行来自 `/api/dsh-open-in-editor/icon/<id>` 图标地址，默认编辑器「在 访达 中打开」带默认态对勾标记，复制行与 Worktree 管理行分别带复制/文件夹图标。 |
| 点击打开编辑器 | 通过 | 点击「在 VS Code 中打开」后捕获到 `POST /api/dsh-open-in-editor/open-editor`，请求体为 `{"editorId":"vscode","cwd":"~/Workspaces/heaven_workspace/daily~~"}`；`localStorage` 记忆键 `dsh.open-in-editor.openInApp.lastApp` 更新为 `vscode`，重新打开菜单后默认态对勾移到「在 VS Code 中打开」；核对后已恢复原记忆值（`null`）。 |
| 点击复制目录 | 通过 | 点击「复制目录」后页内剪贴板 capture 收到目标工作区绝对路径 `~/Workspaces/heaven_workspace/daily~~`；截获剪贴板写入拒绝时宿主菜单呈现可见提示「复制失败」，页面无未捕获异常，控制台无 error。 |
| 点击 Worktree 管理弹窗 | 通过 | 在 `dsh-plugins` 打开「Worktree 管理」显示弹窗，列出 `~/Workspaces/heaven_workspace/dsh-plugins` 主工作区（`master`）与 `worktree/auto-9662995c` 行；在非 git 的 `daily~~` 打开同样弹出管理弹窗并呈现「无法管理该目录：不是 git 仓库」提示，说明动作回调与弹窗接线正常。 |
| 会话头「⋯」菜单分叉入口（归属/无归属） | 通过 | 无 worktree 归属的 `daily~~` 会话「⋯」菜单只有「复制会话为 Markdown」「下载 Session 日志」「反馈」，无分叉两行；通过 `/worktree mode-on reuse worktree/auto-9662995c …` 临时绑定归属的会话「⋯」菜单按顺序出现「分叉新会话」「分叉会话」，均带分叉图标。核对后已移除临时 manifest 绑定（恢复原 1 条记录）。 |
| 点击两条分叉入口与提示 | 通过 | 点击「分叉新会话」后出现宿主提示「已在该 worktree「worktree/auto-9662995c」上以复用模式开启新会话。」并打开新会话（显示「Worktree 模式 · 复用」）；点击「分叉会话」后侧栏新增并打开子会话 `Greeting (1)`，子会话保留父会话历史消息。 |
| 开关关开即时显隐 | 通过 | 设置页开关并保存后无需重启：关闭「注入编辑器行」→ 工作区菜单立即移除全部编辑器行与「复制目录」，重新开启后全部恢复；关闭「侧栏「Worktree 管理」行」→「Worktree 管理」行移除，重开后恢复；关闭「「⋯」菜单分叉入口」→ 归属会话「⋯」菜单的两行分叉移除，重开后恢复。测试后两个插件所有开关恢复为开启。 |
| 会话头自建「打开方式」按钮外观与行为 | 通过 | 会话头保留自建主按钮（`aria-label="用 访达 打开"`）与下拉触发（`aria-label="打开方式"`）；点击下拉仅打开自建菜单，条目为「访达」「VS Code」「GitHub Desktop」「Ghostty」「复制目录」，与迁移前一致。 |
| 停用后菜单无残留与无旧注入节点 | 通过 | 在插件页停用「在编辑器中打开」并刷新：工作区菜单不再有编辑器行与「复制目录」，会话头不再有自建「用 访达 打开 / 打开方式」按钮；停用「Git工作树」并刷新：工作区菜单无「Worktree 管理」，会话头「⋯」菜单无分叉两行。DOM 检索无 `[data-dsh-open-in-editor-ws]`、`[data-dsh-git-worktree-ws]`、`.menu-cell` 等旧注入节点；重新启用两插件并刷新后条目恢复。（以“停用”验证，未实际卸载 3081 插件。） |
| 模拟失败时宿主提示可见且无未捕获错误 | 通过 | 拦截 `navigator.clipboard.writeText` 为拒绝后点击「复制目录」，宿主菜单呈现可见文本「复制失败」；之后 `list_console_messages` 无 error 级消息，页面无未捕获异常。 |

## 缺陷修复与回归（本次附带）

- 实机核对发现：工作区菜单动作 `run` 全部被 `signal.aborted` 守卫拦截而不执行。根因是宿主 `contextMenus.select` 在调用动作 `run` 前会先 `dispose` 本次准备的发生期并 `abort` 其 `signal`；`run` 内再用该准备信号判断取消会把正常点击也拦掉（Worktree 管理弹窗、复制、打开等全部静默无反应）。
- 修复：`dsh-open-in-editor` 的编辑器/复制动作、`dsh-git-worktree` 的工作区管理/分叉动作的 `run` 守卫改为仅检查贡献注销（`disposed`）；`resolve` 阶段仍保留 `signal` 取消语义。
- 测试：三处贡献测试新增/改为「宿主选择前中止准备信号时动作仍执行」；open-in-editor 测试 34 文件/592 例、git-worktree 45 文件/913 例全绿；`pnpm test` 全仓 9 包 5747 例 RC=0；`pnpm check:all` 9/9 项通过。
- 文档：`design.md` 的动作生命周期不变量与 `tasks.md` 5.4 测试口径已同步为“准备信号管 `resolve`，动作只受注销守卫约束”。

## 收尾与说明

- 3081 profile 中本次验证使用了既有/新建的测试会话（`新会话`、`Greeting`、`Greeting (1)`），按真实宿主操作保留在会话列表；测试用 worktree manifest 绑定记录已清理，原记录保持不变。
- 验证用页面内 fetch 桩、剪贴板写入 capture、记忆覆盖均已恢复；未修改 3081 实际安装包源码。
