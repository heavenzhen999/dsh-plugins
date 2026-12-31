# dsh-git-worktree 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装与配置（见 [包 README](../../packages/dsh-git-worktree/README.md)）。本包注册的官方槽条目（hero 选项区、根级浮层、会话头与菜单图标）、消费的 `contextMenus` 与 `openInEditorMenu` 服务、以及必需的 `uiWorkspace` 都不是公开 API，
> 任一项改名或结构变更的默认后果是**静默失效**（不报错、不崩，对应入口消失或行为反转）。工作区管理行与会话头分叉两行经 `ctx.contextMenus` 注册贡献提供、失败经宿主提示；根级浮层条目只持管理弹窗（Modal），不再渲染自造 Toast。

## 依赖的非公开契约

- **宿主上下文菜单服务（`ctx.contextMenus`，可选服务）**
  - 字面量：`ctx.get('contextMenus')` 读取、不进插件 `inject`；`ContextMenusLike` 窄契约只有 `register(contribution)`（返回注销函数）与 `notify(text, success?)`；`workspace` 目标值形状 `{ workspaceId, path, displayTitle }`、
    `sessionHeader` 目标值形状 `{ sessionId }`
  - 失效后果：服务缺席或残缺（缺 `register`/`notify`）→ 不注册工作区菜单贡献、会话头分叉贡献与图标槽（**fail-open**，不报错、不注入任何 DOM 菜单项）；设置卡、徽章、hero 武装入口、`/worktree` 命令与 host 路由照常可用
- **管理弹窗的根级浮层槽（`SHELL_OVERLAY_SLOT` = `shell.overlay`）**
  - 字面量：`ctx.slots.inject('shell.overlay')` + `ctx.slots.register({ name: 'shell.overlay', id: 'worktree-manager-modal', order: 100, locale: NS })`，组件 `ManagerModalHolder`；条目无开关门控，弹窗打开期间才渲染
    `WorktreeManagerModal` 与接管指针事件、关闭态不渲染任何节点；不渲染 Toast、不手动派发 `Escape`
  - 失效后果：宿主不声明该槽或改名 → `inject` 永不回调 → 管理弹窗**不渲染**（点击入口无可见弹窗），无报错；分叉动作的成功/失败提示经 `contextMenus.notify` 由宿主呈现，浮层条目不提供提示通道
- **open-in-editor 提供的 `openInEditorMenu` cordis 服务（非公开 API）**
  - 字面量：`ctx.get('openInEditorMenu')` 返回 `{ OpenInAppMenu }`
  - 失效后果：对端插件缺席 → 管理弹窗行内「打开」下拉静默消失（fail-open，不报错）
- **设置卡注册位置与宿主依赖**
  - 字面量：设置卡经 shared 注册器挂到宿主按包配置槽 `plugins.bundle.config`：槽 key 逐字等于包名 `@heavenzhen999/dsh-git-worktree`，取数用配置命名空间 NS（profile 条目 id），两者不同名；整包配置成一页一张卡，由宿主渲染在包详情页 Settings 页签、Components 之前，卡序与落位由宿主决定，包内不传卡片标识 / 排序字段
  - 失效后果：宿主不声明该槽、或槽 key 与包名不一致 → 本卡**不出现**，无报错可查
- **设置命名空间与 profile 条目 id 必须同值**
  - 字面量：`src/client/i18n/index.ts` 的 `NS` = `heavenzhen999-dsh-git-worktree`，`configForms.get(NS)` 的入参必须逐字等于 `cordis.patch.yml` 的 `id:`
  - 失效后果：两值分离 → `configForms.get` 返回 `undefined` → 配置页按字段默认值成页并给一句范围说明（注册项仍落位，不再整卡消失）；四开关的行为侧按 fail-open 全开。既有后果（非本次引入）：v0.12.0 之前落在自定命名空间 `dsh-git-worktree` 下的配置已不再被读取，回落 schema 默认值
- **`.gitignore` 规则与已追踪探测只认默认目录名**
  - 字面量：`.gitignore` 规则 `/.dsh` 与「`.dsh/` 已被追踪」探测是 `src/host/behaviors/manager.ts` 的模块常量
  - 失效后果：自定义 `dirName` 后 checkout **不再被自动 gitignore**，改动混进 `git status`；已追踪告警也随之失灵
- **host 端点无 token / 无鉴权**
  - 字面量：只有请求信任判据（`Host` ∈ {回环主机名, 本端 socket 监听地址} + `sec-fetch-site` + `Origin`），接收方地址不参与
  - 失效后果：经反向代理或 Host 非本部署权威一律 403（**报错 / 拒绝**）；bind 到内网地址时该地址本身可用，无额外远程通道
- **会话 cwd 来源（`worktreeLookup` 用）**
  - 字面量：`ctx.get('sessions')` 的 `SessionStore.get(id).header.cwd`（宿主写入的绝对路径；该字段**可选**）
  - 失效后果：宿主改名 / 改形状 / 该服务缺失 → `worktreeLookup` **静默失效**：恒返回 `{ isWorktree: false, path: null, manifest: null }`，调用方看到「不在 worktree 内」，无任何报错
- **会话头分叉贡献（`sessionHeader` 目标）**
  - 字面量：`id: 'dsh-git-worktree.fork-entry'`、`target: 'sessionHeader'`、`order: 600`；`resolve` 以 `target.sessionId` 异步查询 `/api/dsh-git-worktree/lookup`（透传 `AbortSignal`），未归属/失败/取消返回 `[]`；归属命中返回两动作：
    `id: 'fork-new'`（`menuForkNew`、图标 key `dsh-git-worktree.fork`）在前、`id: 'fork-current'`（`menuForkCurrent`、同图标）在后；`failureLabel` 为 `errorForkFailed`；反馈经 `contextMenus.notify(message)`（失败）与
    `notify(message, true)`（成功提示）
  - 失效后果：目标值形状、贡献/动作契约或宿主通知语义变更 → 两行入口缺失、顺序/文案/图标异常或无归属时误出；动作失败经宿主提示，插件侧不抛未捕获异常、不崩，宿主菜单其余条目照常
- **官方 `uiWorkspace.openWorkspace(workspaceId, beforeOpen?)` 的 `beforeOpen` 回调语义**
  - 字面量：「分叉新会话」用它取得新建/复用后的会话 id；回调**同步**、且在导航被后续请求取代时**不调用**
  - 失效后果：官方改为异步回调或改变取代时的调用约定 → 「分叉新会话」的 worktree 绑定步骤**静默不执行**（新会话照常打开，但不带 worktree 归属与模式）
- **「当前会话」的宿主判据（正式槽位单一路线）**
  - 字面量：`sessions.list` 快照 `byId` 行的 `retainedBy.mainView > 0`（首个命中；官方 ui-layout / ui-agent-preset 同款判据）
  - 失效后果：宿主改名或快照形状再变（`byId` / `retainedBy.mainView` 缺失）→ 徽章、面板与武装入口一律视为「当前没有可用会话上下文」：**静默失效**，无报错
- **「打开（选中）会话」的导航面（正式槽位单一路线）**
  - 字面量：官方 `uiWorkspace.openSession(id)`；`uiWorkspace` 是客户端必需服务（写在 `inject` 里直接取用），官方导航能力缺席时无回落路线
  - 失效后果：宿主改名或移除 `openSession`、不再注入 `uiWorkspace` → 客户端半区缺必需服务、不装载（不降级跳过）；「分叉会话」创建的子会话不会被切换过去（**不报错**，界面停在原处）
- **新增写端点 `activate`（v0.11.0）的存在与其非公开触发面**
  - 字面量：路径 `/api/dsh-git-worktree/activate`（请求 `{ sessionId, cwd, name, path }`）；**只由本包 client 触发**，经会话头分叉贡献的「分叉新会话」动作（`fork-entry-actions`）调用，仅在会话归属查询命中时走到
  - 失效后果：上下文菜单服务缺席或会话头贡献未注册/解析不命中 → 两行入口不出现，该端点**不再被任何界面入口触发**（host 路由本身仍在，可被同 loopback 的调用方直接 POST）；它不进模型工具面（模型侧只有 `worktree_create` / `worktree_list` / `worktree_status`），故模型亦无从调用
- **hero 右侧选项区槽（`CONVERSATION_HERO_OPTIONS_SLOT` = `conversation.hero.options`，武装入口的挂载点）**
  - 字面量：`ctx.slots.inject('conversation.hero.options')` + `ctx.slots.register({ name: 'conversation.hero.options', id: 'worktree-arming-panel', order: 100, locale: NS })`，组件 `HeroArmingSlot`；
    条目按宿主传入的会话 `sessionId` 现算 props，落位与顺序由宿主决定（工作区与预设选项之后）；本包不写宿主 DOM
  - 失效后果：官方槽改名 / 删槽 → `inject` 永不回调 → 武装入口**静默失效**（新建会话页无武装入口，不报错）；无旧注入回退路径
- **武装入口的唯一性依赖（`conversation.input.dock` 注册已删除）**
  - 字面量：hero 选项区槽条目是**唯一**武装入口；原空白会话 dock 面板入口已随本版本移除
  - 失效后果：上一条槽契约失效时，新建会话页**没有任何武装入口回退**（静默失效）；`/worktree` 命令与 `/host` 端点不受影响

## 已知功能缺口（不修的理由）

- **关闭「侧栏工作区菜单行」开关后管理弹窗无界面入口**：`showWorkspaceMenuRow` 关闭后，管理弹窗失去唯一界面入口（`/worktree` 命令与 `/host` 写端点仍可用）。该开关与设置卡其余三个开关一样**先进草稿、点「保存」后才生效**，时序变化不改变上述后果。不修的理由：该弹窗的定位是 GUI 便利面，开关语义即为「隐藏该入口」；为其另建入口会与开关意图冲突。
- **无自动收尾提示**：任务完成后不提示、不自动合并。不修的理由：收尾属人类决策，自动触发会违背"只做隔离与记录"的定位。
- **`bring-back` 要求主区干净**：主区有未提交改动时**直接拒绝**（`MAIN_DIRTY`），不提供 `--force`。不修的理由：强行合并会覆盖用户未提交的改动。
- **复用下拉过滤主 checkout**：无法把主 checkout 作为复用目标。不修的理由：复用主 checkout 等于不隔离，与插件定位冲突。
- **常态行不产状态 tag**：管理弹窗状态列只标异常态（残留 / 失效 / 孤儿 / 锁定；主工作区走工作区列的 `[主工作区]` tag）。受管在线 / 外部在线 / 仅 manifest 记录三类常态不出状态 tag，须靠 `[Dsh]` 与 `[Manifest]` 两枚指示 tag 组合推断（`[Manifest]` 只表明 manifest.json 有对应记录，不再上屏
  `state`）；行级删除动作的 kind 也改为由 `inGitLs` / `dirExists` / `inManifest` 四维谓词推导，不再与状态枚举一一对应。不修的理由：常态值本就是全部常态组合的重复表述，tag 化后指示 tag 组合已能完整还原语义，保留只会多出一处需同步的真相源。
- **GUI 不再提供"仅解绑某条绑定"**：管理器弹窗按 checkout 路径去重展示，删除 = 拆 worktree + 清光该 path 全部绑定记录；需要精确解绑时走命令面 `/worktree remove`（命令面语义未变）。不修的理由：弹窗按路径聚合后单条解绑的 UI 复杂度与用户价值不成正比，命令面已覆盖精确场景。
- **行内打开菜单依赖 open-in-editor（缺席即不渲染）**：管理弹窗「打开」下拉消费 `openInEditorMenu` cordis 服务提供的 `OpenInAppMenu` 组件；该服务缺席时行内不渲染打开按钮（fail-open）。
- **`lookupBySession` 取最晚 working 记录的选序**：同一会话创建多条 worktree 记录时，`lookupBySession` 取 `state === 'working'` 且 `createdAt` 最晚的一条；非 working 记录不参与判定。
- **非 worktree 会话不提供分叉入口**：有意为之——没有 worktree 归属的会话，会话头贡献 `resolve` 返回 `[]`，两个分叉入口都不出现；避免菜单在不同会话下形状不一致。
- **subagent 派生会话不自动补记 worktree 归属**：subagent 会话不在会话侧栏展示，补记只增长 manifest 而无任何可见收益。

## 共存与冲突结论

- 消费 `openInEditorMenu` 服务时，open-in-editor 缺席 → 行内打开下拉静默消失（fail-open）；两者可独立安装，无构建期依赖。
- **旧记忆键 `dsh.git-worktree.openInApp.lastApp` 已废弃**：记忆键统一为 `dsh.open-in-editor.openInApp.lastApp`；旧键不再读写，不做迁移。
- 写端点（`admin/remove`、`admin/prune`、`activate`）属人类 GUI 面，与模型工具（`worktree_create` / `worktree_list` / `worktree_status`）分离，收尾动作模型永不主动触发。
- hero 选项区槽条目与该行其它插件的条目**共存时零行序假设**：落位与顺序由宿主决定，本包只注册自己的条目、不改写他方节点，卸载即回收，不残留观察器、监听器或占位节点。
