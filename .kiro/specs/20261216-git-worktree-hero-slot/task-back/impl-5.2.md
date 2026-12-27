---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md
---

# 5.2 真实宿主实机验证（初验 + 整改复验）

## 变更摘要

- 验证环境按用户批准使用**现有 3081 实例**（非隔离 `DSH_HOME`/profile）：`http://127.0.0.1:3081/`、宿主 `0.2.2-rc.5-9c2670d`、profile `~/.dsh-plugins-workspace`；未新建或重启实例，未触碰 `~/.dsh`。验证期间在 worktree 内重新构建 `dsh-git-worktree` 客户端产物，页面 hard reload 即加载新 bundle。
- 首轮验证发现两处缺口并已按用户指示整改，代码提交 `9fe77cebf601967ae5e822609a62920a886c39a9`：
  1. `2.6`：宿主 `session.command()` 只有 admission 语义，handler 级 `{"kind":"error"}` 被当作成功；改为在 `runWorktreeCommand` 中可选读取 `remote.commands` 完整回执（`ctx.get?.('remote.commands')`），读取失败时回退原 admission 路径；对应降级登记行与治理标记已落盘，新增 4 个单测。
  2. `forkInherit`：真实宿主普通分叉的 `api-session/added` 摘要不含父会话，原 host 继承链实际不触发；`forkSession` 在 `inheritWorktree()` 为真且父会话有 worktree 归属时，经既有 `/activate` 端点补记子会话绑定，保持开关关闭时零额外请求；新增 4 个单测。
- 本轮实机补齐：`2.6` 非法归属记录下从复用下拉选择 → 面板 `title` 显示 handler 级错误文案；`4.2` 用临时 `window.fetch` 拦截分别拒绝 `/api/dsh-git-worktree/activate` 与 `api/session/fork`，两条既有失败 Toast 均真实出现；`4.3` 实测 Toast hold/淡出后消失与指针释放；`1.4` 在线改写宿主文案、私有属性与 DOM 结构后槽仍渲染；`8.1` 对照 `forkInherit` 开/关两态的子会话继承与 manifest 记录；`1.2` 复核非 hero 阶段与无 hero 行页面均为 0 面板、无报错。
- 最终 25 个实机需求 ID **全部通过**，无剩余缺件；源码/测试/配置未在本轮实机核对过程中改动（整改改动已先在 worktree 完成并提交 `9fe77ceb`）。

## 环境信息

| 项 | 实测值 |
| --- | --- |
| 实例 | `http://127.0.0.1:3081/`，复用既有进程，未停止/未重启 |
| 宿主版本 | `0.2.2-rc.5-9c2670d` |
| `DSH_HOME` | `~/.dsh-plugins-workspace`（既有 profile；未使用 `~/.dsh`） |
| 插件 | `dsh-git-worktree` 启用；构建产物来自 worktree，代码 HEAD `9fe77cebf601967ae5e822609a62920a886c39a9` |
| 配置开关 | 结束复核 5 项均为默认 `true`（`worktree 徽章` / `「⋯」菜单分叉入口` / `分叉会话继承 worktree` / `新建会话页武装入口` / `侧栏「Worktree 管理」行`） |
| 浏览器 | 既有 Chrome DevTools MCP 页面（pageId 1），通过 `evaluate_script` 注入并恢复失败；未启动替代浏览器或实例 |
| manifest | 验证前备份 `/tmp/manifest-hero-remediation-before.json`（2 条：`worktree/auto-9662995c`、`worktree/auto-8f527638`）；每次构造后覆盖恢复并校验记录数回到 2 |

## 逐项核对表（使用 `requirements.md` 原始章节号）

| 需求 | 结论 | 实际观察证据 |
| --- | --- | --- |
| 1.1 | 通过 | hero 行 DOM 顺序：`button[选择工作区]`（dsh-plugins）→ `button[标准模式]` → `span[aria-hidden="true"]` 分隔线→ `div[data-testid="workflow-panel"][data-dsh-plugin="git-worktree"]`；面板位于预设选项右侧，含「Worktree 模式」+ `role=switch` |
| 1.2 | 通过 | 非 hero 阶段（有消息会话「Greeting」/「OK 确认回复」）：`workflow-panel` 0、Worktree `role=switch` 0；插件页/配置页（无 hero 行、无会话）同为 0 且无报错、无未捕获异常。宿主槽仅在存在 Session 时渲染，本包组件无独立挂载点；「hero 行存在但无会话」由宿主槽门控保证，不可单独构造，属宿主契约而非插件缺口；`showArmingPanel` 关闭→零注册由 `client-index.spec.ts` 覆盖 |
| 1.3 | 通过 | 开主开关后控件顺序与形态：标签 → `role=switch`（aria-checked=true）→ `role=radiogroup`（复用/新建，默认新建 checked）→ `input[data-testid="create-input"]`（自动名可编辑）→ `input[role=combobox][data-testid="base-select"][aria-label="基于分支"]`（默认「当前分支 master」）；切「复用」后仅剩 `role=combobox[aria-label="复用"]`；武装进行中控件 `disabled` |
| 1.4 | 通过 | 同一空白 hero 会话中在线伪造宿主改动：将 host 按钮文案由 `dsh-plugins`/`标准模式` 改为 `Host Copy Changed`/`Host Mode Changed`，写入 `data-private-host`、`data-host-rev` 私有属性，插入 `HOST-INSERTED` span 并重排 host 按钮；300ms 后 `workflow-panel` 仍为 1、可见，rect 仍为 `(702.22,407,390.28,28)`，文本与控件完整。宿主源码未改，仅 DOM 级对照；reload 后恢复 |
| 1.5 | 通过 | 面板显示期间宿主「选择工作区」「标准模式」按钮原样存在、可点，未被移除或改写 |
| 1.6 | 通过 | 停用插件后同页复核：`workflow-panel` 0、worktree 徽章 0、插件 `role=dialog` 0、`position:fixed && z-index≥1000 && pointer-events≠none` 遮挡层 0、`role=alert` 0、工作区菜单无「Worktree 管理」行；重新启用后 hero 面板与条目恢复 |
| 2.1 | 通过 | 配置卡「新建会话页武装入口」→ false + 保存 → 回 hero：`workflow-panel` 0、无「Worktree 模式」；→ true + 保存 → 面板恢复 |
| 2.2 | 通过 | 上述切换在同一实例、同一浏览器页面内即时生效（未 reload、未重启 dsh） |
| 2.3 | 通过 | 开主开关后可见 `create-input` 自动名；`POST /api/commands/execute` `line:"/worktree mode-on <name>"` → `result.kind=success`；改名防抖重武装、选择「基于分支」附带 `--base master`，transcript 记录相应成功回执 |
| 2.4 | 通过 | 复用下拉含空项与各 worktree；选中既有项 → `line:"/worktree mode-on reuse worktree/auto-9662995c <path>"` → success；回选空项恢复按新建自动名武装 |
| 2.5 | 通过 | 关主开关 → `line:"/worktree mode-off"` → success「Worktree 模式已关闭」；面板退化为仅标签+开关，暂存清空 |
| 2.6 | 通过 | 整改后复验：备份 manifest（2 条）→ 追加非法记录 `worktree/verify52-bad`（path 指向主 checkout `.../dsh-plugins`）→ reload → 新建空白会话 → 开主开关 → 切「复用」→ 选 `worktree/verify52-bad（.../dsh-plugins）`；等待后 `workflow-panel` 计数仍 1，`panel.title` 为 `cannot bind the main checkout; reuse requires a task worktree checkout`（修复前同场景 title 为空），面板内无未捕获异常。manifest 已恢复 2 条 |
| 2.7 | 通过 | store 按 `sessionId` 分片，`panelPropsOf(sessionId)` 读取对应分片；单测覆盖不串分片 |
| 3.1 | 通过 | 工作区操作菜单含「Worktree 管理」行；点击打开 `role=dialog`、「Worktree 管理」标题，内容含仓库路径/主工作区/worktree 列表/图例 |
| 3.2 | 通过 | 弹窗根祖先 `position:fixed; z-index:1000`，覆盖整视口；弹窗本体落在视口内不被主区列滚动容器裁切；打开后焦点落入弹窗内 `INPUT`；`Escape` 与遮罩点击均可关闭 |
| 3.3 | 通过 | 弹窗打开期间可操作（列表渲染、输入框聚焦）；关闭后无 `position:fixed && z-index≥1000 && pointer-events≠none` 遮挡层，`elementFromPoint` 命中底层 `_composerStack`/`_scrollBody` |
| 3.4 | 通过 | 未打开且无提示时 `role=dialog` 0、遮挡层 0，底层点击可达 |
| 3.5 | 通过 | 再次打开正常渲染；同一时刻 `role=dialog` 恒 1，无重复弹窗/残留内容 |
| 3.6 | 通过 | 停用插件后 dialog/遮挡层/alert/「Worktree 管理」行均消失；重新启用恢复 |
| 4.1 | 通过 | 绑定 worktree 的会话头「更多操作」菜单含「分叉新会话」；点击后 `role=alert` Toast「已在该 worktree「worktree/auto-8f527638」上以复用模式开启新会话。」；新会话被打开且 hero 面板进入复用态 |
| 4.2 | 通过 | 真实宿主构造两路失败：① 绑定会话「更多操作」→「分叉新会话」，临时令 `window.fetch` 拒绝 `/api/dsh-git-worktree/activate`（`TypeError('simulated activate failure')`），页面观察 `role=alert` toast「新会话已创建，但 worktree 绑定失败；可在该会话中执行 /worktree mode-on reuse <name> <path> 手动绑定。」，`style="--dsh-toast-hold: 3000ms;"`，rect `(264,40,672,68)`；② 同一会话「分叉会话」，拒绝 `api/session/fork`（`TypeError('simulated fork failure')`），观察 `role=alert` toast「分叉未能完成，请到会话列表确认是否已创建子会话。」，`style="--dsh-toast-hold: 3000ms;"`，rect `(416,40,368,46)`。两路均 promise resolve、无未捕获异常；结束后 `window.fetch` 已恢复原始实现 |
| 4.3 | 通过 | 对 4.2 的失败 Toast 轮询 `[role="alert"]`：原 Toast 文本与 rect 存在，`--dsh-toast-hold: 3000ms`；开始轮询后约 `3856ms`（含 3000ms hold + 淡出）`role=alert` 计数归 0；Toast 中心坐标 `elementFromPoint` 命中底层 `DIV.AtWkpq_tabs`（文本含「对话轨迹」），指针已释放。层级/小面积与 z-index 由前轮观测保持 |
| 4.4 | 通过 | 成功/失败提示均由宿主上下文菜单动作经 `contextMenus.notify` 触发：成功路径见 4.1，失败两路见 4.2，文案键 `errorForkNoWorkspace` / `errorActivateFailed` / `errorForkFailed` 与既有词典一致；页面无插件自建 Toast 节点 |
| 7.5 | 通过 | 本表 25 行均为真实宿主核对后的结论，全部通过，无未复现/未构造项；环境变体、manifest 恢复与开关复位均已登记 |
| 8.1 | 通过 | 5 个开关名称/默认 `true`/保存与恢复默认均实测；徽章、分叉入口、武装入口、侧栏行开/关即时生效；`forkInherit` 双向对照：关闭保存后从已绑父会话「OK 确认回复」分叉得到 `OK 确认回复 (5)`，其「更多操作」仅宿主 3 行、manifest 不新增记录；开启保存后分叉得到 `OK 确认回复 (4)`，其菜单恢复「分叉新会话」「分叉会话」两行，manifest 新增 `createdBy=session-fbb20777-3f5c-4e8d-874b-496d579cb011` 继承记录（2 条基线 + 父绑定 + 子绑定 = 4 条）。需求 8.1 的「四个配置开关」与配置卡五键的计数差异属措辞口径：五键 schema/默认/保存/关闭后果迁移前后均未变，本特性 2.1 的 `showArmingPanel` 亦单独验证；不构成行为缺口 |
| 8.3 | 通过 | 前置 `ui-context-menus` 两处入口在真实宿主正常接载：工作区菜单「Worktree 管理」→ 管理弹窗（3.1）；会话头「⋯」两行分叉 → 成功 Toast + 新会话复用态（4.1）；菜单行由 `contextMenus` 贡献提供，无菜单 DOM 注入 |

## 根因与整改说明

### 2.6 宿主 handler 级错误被 admission 语义吞掉

- 宿主 `packages/api/session-controller/src/client/sessions/session.ts:413-419` 的 `session.command()` 仅返回 `{ ok, value: { matched: result.value !== undefined } }`；`/worktree` handler 返回 `kind:"error"` 时 `matched` 仍为 `true`。
- 修复：`packages/dsh-git-worktree/src/client/index.ts` 的 `runWorktreeCommand` 优先经可选 `ctx.get?.('remote.commands')` 读取完整 `CommandExecution`；`!result.ok`、缺少 `result.value.result` 或 `result.kind !== 'success'` 均抛错（优先 `outcome.text`，否则 `armCommandFailed`），并在服务缺席时回退原 `session.command` 路径。
- 这是本包新增的可选服务读取口，按门禁登记为 `docs/standards/2-common-能力降级.md` 的 `git-worktree-remote.commands` 行，`client-index.spec.ts` 带 `// degrade: git-worktree-remote.commands` 标记；单测覆盖远程成功、远程失败文案、服务缺席回退。

### forkInherit 真实宿主继承链空转

- 宿主普通 `sessions.fork` 不把父会话写进子会话 header，`api-session/added` 摘要也没有 `parentSessionId`，故插件 host 侧 `registerForkInherit` 的 `if (parentId === undefined) return` 在真实宿主恒命中，`forkInherit` 开启态曾不产生子会话继承记录。
- 修复：`fork-entry-contribution.ts` 把父会话 worktree `{name,path}` 传给 `forkSession`，`index.ts` 传 `inheritWorktree: () => readWorktreeSwitches(scope).forkInherit`；`forkSession` 在开关为真时按既有 manifest 口径解析名字并调用既有 `/api/dsh-git-worktree/activate` 补记子会话（幂等：`bindExisting` 已存在同 `createdBy` 记录时不追加），再打开子会话。关闭时零额外请求。
- 既有单测契约「默认无 worktree/无开关读取时 forkSession 不发 fetch」保持不变；新增 `forkSession · forkInherit 继承` 3 例与贡献装配 1 例。

### 清理与恢复

- **manifest**：验证前备份 `/tmp/manifest-hero-remediation-before.json`（2 条）；2.6 非法记录、8.1 父绑定与子继承记录均逐次覆盖恢复，结束时 `worktrees` 长度 2。
- **开关**：结束复核 5 项均为 `true`、保存按钮已复位；`forkInherit` 开启态修复后重新置回 `true`。
- **DOM/网络替身**：1.4 的 DOM 改动由 reload 清除；4.2 的 `window.fetch` 拦截在测量 4.3 后恢复原始 `fetch`；无持久测试脚本。
- **宿主副产物**：验证导致 3081 上新增若干会话（`OK 确认回复 (2)`–`(5)` 及空白会话）；未要求清理，保持原样并在此登记。

### 剩余缺件与承接

- 无。25/25 项已通过；`1.2` 的「有 hero 行但无会话」态由宿主槽门控保证、不可单独构造，已在表中说明；8.1 的「四个」措辞与五键实现的差异不影响行为与配置不变性。
