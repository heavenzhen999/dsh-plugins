# 需求文档

## 引言

DSH 0.4.0 把会话目录语义拆分为「会话创建时目录」与「当前工作目录」，并新增官方 worktree UI 与 `sessionWorktree` 投影。`dsh-git-worktree` 与 `dsh-open-in-editor` 仍按创建时目录读取会话位置，导致会话移动后打开旧目录、归属查询未命中，以及「分叉新会话」在多个同目录 workspace 之间猜错归属；官方 worktree 入口与本包 hero 武装入口也可能在新建会话页同屏出现。

本规格覆盖四项已定范围：会话当前工作目录的权威读取（B-05）、官方 worktree 入口共存时的默认避让与显式恢复（B-06）、`worktree_create` 描述与 limits 文档同步（B-07）、workspace v3 归属不再按路径猜测并补回归测试与 limits 事实（B-08）。

## 边界上下文

- **范围内**：B-05 会话当前工作目录语义（`git-worktree` 宿主与客户端、`open-in-editor` 客户端，含冷会话兜底与分叉路径）；B-06 官方 worktree 入口或宿主 worktree 服务存在时默认不注册本包 hero 武装面板并提供显式恢复开关；B-07 `worktree_create` 工具描述与 `docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md` 的事实同步；B-08 workspace v3 归属逻辑修正、同目录多 workspace 与会话移动后的回归测试及 limits 事实。
- **范围外**：命名避让（B-Q1、B-Q2）的目标名称与迁移范围尚未经用户裁决，不包含在本次需求定稿中，须在设计开始前由用户裁决；其他非规则规格的内容；P3 项 B-16～B-18；明确不纳入的 B-X1～B-X5（含整体改用官方 `ctx.worktrees`、迁移配置槽、替换 MCP/figma 面等）；规则面条款改写；官方 worktree 包自身的行为与实现。
- **相邻期望**：官方 worktree UI、宿主当前工作目录服务与投影继续作为权威来源，本规格不修改官方包；本包继续「只隔离与记录」，不注册 workspace、不切换会话工作目录；检测或目录来源服务缺失时保持既有 fail-open / 空态行为；`worktree_create` 的参数、输出 schema 与执行行为不变。

## 需求

### 需求 1：会话当前工作目录作为权威目录

**目标：** 作为使用 `dsh-git-worktree` 与 `dsh-open-in-editor` 的用户，我希望会话移动目录后两个插件都改用当前目录，而不是继续沿用会话创建时目录，以便打开正确位置、命中正确归属并正确分叉。

#### 验收标准

1. 当会话的当前工作目录发生变化时，`git-worktree` 的模型工具（`worktree_create`、`worktree_list`、`worktree_status`）与 `/worktree` 命令应当以会话当前工作目录作为操作目录。
2. 当会话的当前工作目录发生变化时，`git-worktree` 的会话归属查询与绑定入口（`worktreeLookup` 的 `lookup` / `lookupBySession`、分叉归属检查、`activate` 绑定与 lookup 路由）应当按当前工作目录定位仓库与 worktree。
3. 当会话的当前工作目录发生变化时，`open-in-editor` 的会话菜单（在应用中打开、复制目录）应当解析并操作当前工作目录。
4. 当会话的当前工作目录发生变化时，`git-worktree` 客户端的 hero 武装面板（worktree 列表与分支列表）、会话头徽章与分叉入口应当使用当前工作目录，而非会话列表摘要中的创建时目录。
5. 当客户端读取会话目录时，系统应当优先使用会话的 `workingDirectory` 投影，并在该投影缺失时按可用缓存或创建时目录兜底。
6. 当宿主读取会话目录时，系统应当优先使用宿主当前工作目录服务，并在该服务或会话缺失时按可用缓存或创建时目录兜底。
7. 如果当前工作目录与兜底目录都不可得，那么两个插件应当保持既有的失败或空态表现：不打开错误目录、不抛未捕获异常。
8. 当源会话在当前工作目录下执行分叉（「分叉新会话」或「分叉会话」）时，分叉动作应当以当前工作目录作为归属查询、worktree 名称校正与绑定的目录。
9. 系统应当为两个插件补充会话移动后的目录解析、lookup 命中与分叉路径的回归测试，覆盖当前目录优先与兜底顺序。

### 需求 2：官方 worktree 入口共存时默认避让并支持显式恢复

**目标：** 作为同时安装官方 worktree UI 的用户，我希望默认不再并排看到两个 worktree 入口，并在确有需要时能显式恢复本包入口。

#### 验收标准

1. 当检测到官方 worktree 入口（官方 hero 槽条目 `worktree-ui.option`）或宿主 worktree 服务可用时，`git-worktree` 应当默认不注册本包 hero 武装面板（`conversation.hero.options` 的 `worktree-arming-panel`）。
2. 当未检测到官方 worktree 入口且宿主 worktree 服务不可用时，`git-worktree` 应当在 `showArmingPanel` 开启的情况下按既有行为注册本包 hero 武装面板。
3. 当用户开启显式的恢复开关时，即使检测到官方入口，`git-worktree` 也应当注册本包 hero 武装面板；该开关默认关闭，且可经既有配置面修改。
4. 在官方入口或宿主 worktree 服务消失的情况下，系统应当恢复本包 hero 武装面板的默认注册判定，无需用户重置配置。
5. 避让只作用于 hero 武装面板；会话头徽章、分叉入口、管理弹窗、`/worktree` 命令与模型工具应当保持既有行为。
6. 如果检测所需的服务或槽条目缺失、形状异常，那么系统应当按未检测到官方入口处理并保持本包既有入口行为，不报错。
7. 系统应当为上述官方入口检测、默认避让、显式恢复与检测失败兜底补充回归测试。

### 需求 3：`worktree_create` 描述与 limits 文档同步

**目标：** 作为使用模型工具或查阅限制文档的用户，我希望工具描述和限制文档准确反映「只创建、不切换当前工作目录」与官方共存结论。

#### 验收标准

1. 当模型读取 `worktree_create` 工具描述时，描述应当明确说明它只创建 worktree、不切换会话当前工作目录，且不包含「会话持续在返回的 checkout 内工作」等表示自动切换的表述。
2. 系统应当保持 `worktree_create` 的参数、返回字段与执行行为不变。
3. `docs/limits/git-worktree.md` 应当补充官方 worktree 共存结论：官方入口存在时本包 hero 武装面板默认不注册、显式恢复开关与检测能力边界，以及会话当前目录与 workspace 归属更新后的事实。
4. `docs/limits/open-in-editor.md` 应当同步会话目录读取来源的事实（当前工作目录优先、冷会话兜底），不再只描述创建时目录字段。
5. 当 `worktree_create` 工具描述或本规格触及的 limits 文档中出现与「只创建、不切换」相矛盾的表述时，系统应当在本规格范围内消除该矛盾，使文档与实际行为一致。

### 需求 4：workspace v3 归属不按路径猜测

**目标：** 作为在多个同目录 workspace 中工作的用户，我希望「分叉新会话」按源会话的真实归属选择 workspace，无法确认时明确失败而不是猜测。

#### 验收标准

1. 当源会话的会话标识出现在某个 workspace 的 `sessionIds` 中时，「分叉新会话」应当选择该 workspace 打开新会话。
2. 当多个 workspace 共享同一目录路径时，系统应当只按 `sessionIds` 成员归属选择 workspace，不按路径相等回退挑选。
3. 如果源会话不属于任何 workspace（所有 `sessionIds` 均未命中），那么系统应当中止「分叉新会话」并提示无可用 workspace（既有 `errorForkNoWorkspace`），不打开新会话，也不猜测 workspace。
4. 当源会话移动后（当前工作目录不同于创建时目录）执行「分叉新会话」或「分叉会话」时，分叉动作应当使用当前工作目录完成 worktree 名称校正、归属查询与绑定，并保持新会话落在源会话所属 workspace。
5. 系统应当为同目录多 workspace、`sessionIds` 未命中与会话移动后的分叉场景补充回归测试；`docs/limits/git-worktree.md` 应当记录 workspace v3 归属与不猜 workspace 的规则。
