# dsh-git-worktree

简体中文 | [English](README.en.md)

任务级 git worktree 隔离插件（host + client）：每个任务一个独立 checkout `<仓库>/.dsh/worktree/<worktree-name>`（分支 `worktree/<worktree-name>`），改动不影响主工作区。在新建会话页（hero）行右侧选项区（官方槽 `conversation.hero.options`）与会话头加装武装面板与徽章，
管理弹窗经根级浮层槽 `shell.overlay` 承载；**只做隔离与记录**——finish / bring-back / remove 永不自动触发，也不暴露为模型工具。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node `^24.22.3 || >=26.13.1`（本仓 `.nvmrc` 为 24.22.3）、pnpm 11.x、dsh CLI `>=0.3.0-rc.1 <0.4.0`（`package.json` 的 `engines.dsh`）。`$DSH_HOME` 默认 `~/.dsh`（自定义后下文 `~/.dsh/**` 路径随之变化）；
`http://127.0.0.1:3080` = dsh web 默认监听地址。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-git-worktree build

# 装进 dsh web profile（需 dsh CLI `>=0.3.0-rc.1 <0.4.0`）
dsh plugin --profile web add ./packages/dsh-git-worktree
```

生效方式：**重新 build 后重启 `dsh web`**，再打开 `http://127.0.0.1:3080`——本包以构建产物 bundle 装进 profile，host 与 client 改动都走这条路；`client-hmr` 只在仓库同时跑 `pnpm run dev:web` 并重打包本包时生效，不是默认路径。**必须先 build 再重启**：`tsdown` 为
`clean:false`，否则加载的是旧产物。

回滚：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-git-worktree
```

全量安装 / 卸载（`install:local` / `uninstall:local`）见仓库根 [README.md](../../README.md)。

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-git-worktree
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-git-worktree
```

## 功能

四组 GUI 入口（hero 武装面板 / 会话徽章 / 分叉入口 / 侧栏管理行）均可由设置卡开关控制（默认全开；改动先进草稿，**点「保存」后生效**，见「配置」节）。

### 任务隔离与生命周期

- 每个任务一个独立 git worktree checkout `<仓库>/.dsh/worktree/<worktree-name>`（分支 `worktree/<worktree-name>`），改动不影响主工作区
- per-repo manifest `.dsh/worktree/manifest.json` 持久化，重启存活；名字上限 100 字符、checkout 路径上限 240 字符
- 新建可**基于某本地分支**（`/worktree mode-on --base <branch>` / 「基于分支」下拉；默认当前分支，不传 `baseCommit`）
- 复用列出 git worktrees（含未托管条目，**主 checkout 已过滤**）；**选择即武装**——首条用户消息由 host 注入「在已存在 checkout 路径内工作」，不创建、不注册 workspace、不新开会话
- 武装**恒带确定名**：留空回填 `worktree/auto-<8 位小写 hex>`（会话级沿用，可见可编辑），无 AI 拟名
- 保留名 `manifest` / `manifest.json` 不可用（与 manifest 文件撞路径）

### 模型工具

模型侧只暴露三个工具：`worktree_create`（在当前 Git 仓库新建独立 git worktree；`name` 同时是分支名与相对路径，支持斜杠分层）、`worktree_list`（列出当前仓库所有受管 worktree，含名字、路径、分支、提交、dirty）、`worktree_status`（查询一个 worktree 的状态；不传 `name` 返回当前会话所在
worktree）。收尾动作（finish / bring-back / remove）仅人类命令与 GUI 可达，模型工具不暴露。

### GUI 工作流

新建会话页（hero）官方「选择工作区」行右侧选项区的武装式面板（主 Switch + 复用/新建）：注册进官方槽 `conversation.hero.options`（条目 id `worktree-arming-panel`、order 100），落位在工作区与预设选项之后、由宿主排行——**横向单行、不换行**，本包不写宿主 DOM。原「空白会话 dock 面板」入口已随
`conversation.input.dock` 注册删除而移除：

1. 行尾控件顺序：竖线 → 「Worktree 模式」`Switch`（**零按钮**）→ 新建/复用分段 → 名称输入（新建）或复用下拉（复用）；窄窗以名称输入/下拉收缩消化
2. 主 Switch OFF → 无任何右侧控件
3. 主 Switch ON + 新建 → input（占位 auto-name）+「基于分支」下拉：
   - **ON 即武装恒带确定名**：留空自动回填 `worktree/auto-<8 位小写 hex>`（会话级沿用，可见可编辑）
   - 输入内容 → 防抖 900ms 内重新武装（一次输入至多 1 条命令行）
   - 「基于分支」下拉（`BranchSelect`）：默认当前分支（不传 `baseCommit`）；显式选分支 → 注入文案带 `baseCommit 传 "<branch>"`，模型创建时透传
   - 发送首条消息 → 会话内注入创建指令（含两句注入文案，分支名与回填/输入一致）
4. 主 Switch ON + 复用 → `ReuseSelect`（进入即刷新列表；**主 checkout 已过滤，不可选 main 空间**）：
   - 列出 git worktrees（含未托管，value = path）；**选中即武装**，首条用户消息由 host 注入「在已存在 checkout 路径内工作」——不创建、不注册 workspace、不新开会话，会话原地
   - **回选空**（空项可选，占位「选择已有 worktree（留空 = 新建）」）= 新建 auto 武装（同规则 3 的确定名）
5. OFF → `/worktree mode-off` + 清空暂存、分支与 base

失败提示不再有行内提示行，改为悬停根节点/开关可见的 `title` 文案。`/worktree` 命令本身保留（人类命令面不变，增 `mode-on [--base <branch>]` 可选位）。

### 武装语义

创建与复用**均不注册 workspace、不切换会话**。两条路径同为「武装式」：选定目标后（新建 = input 名或 auto 掷名；复用 = 已存在 checkout 绝对路径），首条用户消息由 host 按 armed payload 的 `kind` 注入对应指令（`create` → 调用 `worktree_create` 在返回 checkout 内工作，含
`baseCommit` 时透传；`reuse` → 直接在已存在 checkout 内工作、不新建）；会话原地、消息不丢。复用武装成功后徽章显示该条目名。

### 工作区菜单 Worktree 管理

- 侧栏 git 仓库 workspace 行 ⋮ 溢出菜单出现「Worktree 管理」行（经宿主上下文菜单服务 `ctx.contextMenus` 注册的 `workspace` 贡献：id `dsh-git-worktree.workspace-manage`、order 500；零 workspace 注册 / 零 `startSession`）；该行受设置卡开关
  `showWorkspaceMenuRow` 控制，关闭后贡献注销、管理弹窗不再有界面入口（`/worktree` 命令与 `/host` 端点不受影响）
- 点击 → 经注册进根级浮层槽 `shell.overlay` 的条目（id `worktree-manager-modal`、order 100；只在弹窗打开期间渲染并接管指针事件，关闭即不渲染节点）打开 `WorktreeManagerModal`：header 两行（标题 + 名称过滤 + 刷新/关闭；仓库根路径 + 复制路径按钮），表格区**固定 480px（约 10 行）
  高度**（行少时也占同样高度、弹窗不变矮；空 / 加载 / 错误 / 提示态在同一框内居中）+ 超出时内部滚动、表头 sticky
- **表格三列**：工作区 / 状态 / 操作——同一 checkout 路径只占一行；删除按 checkout 路径生效（拆除 worktree 并清掉该路径下全部绑定记录，命令面 `/worktree remove` 仍可精确解绑单条记录）
- **工作区列**：worktree 名称，其后 `[主工作区]` tag（仅主 checkout 行）与 `Session: n` tag（该 checkout 绑定的会话数；`n = 0` 时不显示）
- **状态列**：一律为 DSH 头部 chip 款描边 tag，顺序 = 状态 tag → `[Dsh]` → `[Manifest]` → 橙 `[有改动]`。状态 tag 只标**异常态**（`[残留]` / `[失效]` / `[孤儿]` / `[锁定]`；常态行与主工作区行不出）；`[Dsh]` 仅 `.dsh/worktree/xxx` 目录存在时出；`[Manifest]`
  为**纯存在性** tag（仅有 manifest 记录时出；manifest.json 的 `state` 字段与 brought-back 机制仍保留，只是不再上屏）；橙 `[有改动]` 仅 dirty 时出。每枚 tag 带 `title` 悬浮说明，表格下方有两列 9 条图例（按列填充：左列 5 条状态、右列 4 条指示/Session）逐条说明
- 行分类：主 checkout 行**含但禁删**（`[主工作区]` 只作标记）；受管在线 / 外部在线 / 仅 manifest 记录三类**常态行不产状态 tag**，只有残留 / 失效 / 孤儿 / 锁定出状态 tag；非 git / 子目录 / bare 工作区 → 提示卡（hint 成功态，非报错）
- 行操作：「打开」下拉（消费 open-in-editor 提供的菜单组件，与两个编辑器菜单同形，含末尾「复制工作区绝对路径」行；路径不存在时禁用）+ `stale` 行「清理（整仓）」；删除类动作（删除 / 删除外部 / 删除孤儿 / 清除记录 / 清除残留）为红色 icon-only 按钮（`aria-label` = `title`），点击进风险确认（勾选前不可确认；
  `sessionCount > 0` 时追加「该 worktree 下的 N 个会话将被归档」）
- **创建面板「复用」下拉按 checkout path 去重**：同一 worktree 只出现一条选项（多个会话绑定同一 checkout 时不再重复列出）
- 「打开」下拉依赖 open-in-editor 的 `openInEditorMenu` 服务，缺席时该下拉不渲染；界面接入全部走宿主正式槽位：hero 面板 = `conversation.hero.options`、管理弹窗 = `shell.overlay`、徽章与分叉 = 会话头槽与 `ctx.contextMenus` 贡献；旧注入目录已随迁移删除，
  无回落路径——各槽的失效后果见[已知限制](../../docs/limits/git-worktree.md)

### 会话头部徽章与复制

会话头（`conversation.session.header.actions`）的 worktree 徽章显示当前会话所属的 worktree。

徽章**最右新增复制按钮**：点击复制 worktree 名称**原样**；成功时按钮图标短暂变为对勾（约 1.5s）并有「已复制」的辅助技术播报；失败时图标不变、仅有「复制失败」播报，不弹任何浮层。

### 会话头部下拉的分叉入口

会话头部「⋯ 更多操作」下拉在**当前会话属于某个 worktree** 时出现两行（由本包经宿主上下文菜单服务注册的 `sessionHeader` 贡献提供：id `dsh-git-worktree.fork-entry`、order 600；贡献按目标 `sessionId` 异步查询 worktree 归属，未归属/失败/取消返回空）：

- **分叉新会话**：在该会话 cwd 所在工作区开一个**全新空白会话**（已有空白会话则复用），并自动把该 worktree 的归属与 reuse 模式绑定到这个新会话；**不**继承旧会话的历史与提示词。
- **分叉会话**：等价于官方「分叉会话」——复制当前会话历史为新会话；新会话的 worktree tag 由宿主侧自动补记。
- 两行各带一个分支图标（宿主 `IconBranchOutlineRegular`，经 `contextMenu.icon` 槽的 `dsh-git-worktree.fork` key 渲染）。

当前会话不属于任何 worktree 时，**两行都不出现**，宿主菜单其余条目保持原状。两行动作的成功提示与失败提示均经宿主菜单通知（`contextMenus.notify`）呈现，本包不自绘 Toast。

### 安全模型

- **收尾动作人类专属**：finish / bring-back / remove 只能走 `/worktree` 命令或管理弹窗，模型永不主动提示或执行
- **注入文案约束**：注入文本只含两句（创建 worktree + 在 checkout 内工作），不出现提醒 / 收尾 / bring-back / remove / 清理 / 任务完成措辞
- **名字校验**：只接受合法 git ref 子集；保留名与段尾 `.` 被拒绝（失配即 `INVALID_NAME`，不落盘）
- **并发安全**：并发创建由文件锁保护
- **操作检查点**：`bring-back` 要求主区干净（`MAIN_DIRTY`）；`remove` 拒绝当前会话所在 worktree（`IN_USE`）；非本会话创建需 `--force`（`NOT_OWNER`）
- **端点围栏**：所有 host 端点只允许本机 loopback 调用。

### 命令

本包注册 `/worktree` 斜杠命令，用法：

```text
/worktree mode-on [<worktree-name>] [--base <branch>]   武装会话（新建；无名 → host 掷 auto 名）
/worktree mode-on reuse <worktree-name> <path>          武装会话（复用已存在 checkout，path 可含空格）
/worktree mode-off                                      关闭 worktree 模式
/worktree create <worktree-name> [<base>] [--carry]     创建任务 worktree
/worktree list                                          列出所有 worktree
/worktree status [<worktree-name>]                      查询 worktree 状态
/worktree finish <worktree-name> <message>              在 worktree 分支上提交
/worktree bring-back <worktree-name> [<message>]        合并回主工作区（主区需干净）
/worktree remove <worktree-name> [--force|-f]           删除 checkout + 分支
/worktree prune                                         清理陈旧记录
```

别名：`ls` → `list`，`info` → `status`，`bringback` / `move-to-local` → `bring-back`，`delete` → `remove`，`-f` → `--force`，`-c` / `--carry` → `includeUncommitted`。

## 配置

配置页在插件包的包详情页（按包配置卡）：卡内承载五个开关——`showSessionBadge`（worktree 徽章及复制按钮）、`showForkEntries`（「⋯」菜单分叉入口）、`forkInherit`（分叉会话继承 worktree）、`showArmingPanel`（新建会话页武装入口）、`showWorkspaceMenuRow`（侧栏「Worktree 管理」行），
默认全开。改动先进草稿，由宿主配置页底部唯一的「保存」键统一写盘；每项右侧常驻「恢复默认」文字按钮，取值等于默认值时禁用；不渲染「已覆盖」类徽章。卡头 / 版本行 / 保存行由宿主承担。

`dirName` 属 profile patch 的 composition 配置，不进设置卡：

| 字段      | 类型     | 默认值 | 说明                                                                                                              |
| --------- | -------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| `dirName` | `string` | `.dsh` | worktree 命名空间目录名（相对仓库根）；`trim()` 后为空回退默认。改动会同时移动 checkout 与 `manifest.json` 的位置 |

```yaml
# dsh-git-worktree — profile patch 层（~/.dsh/profiles/web/cordis.patch.yml）
- id: heavenzhen999-dsh-git-worktree
  config:
    dirName: .dsh
```

自定义 `dirName` 前必读 [已知限制](../../docs/limits/git-worktree.md) 的 gitignore 条目。

## 其他

> **升级注意**：hero 武装入口与管理弹窗改由宿主正式槽位承载（`conversation.hero.options` / `shell.overlay`），「当前会话」与「打开会话」只走正式槽位单一路线。宿主要求 `>=0.3.0-rc.1 <0.4.0`；配置键、命令面与文案未变，重新 build 后重启 `dsh web` 即生效。
