# 内部契约：dsh-git-worktree

> 定位：任务级 git worktree 隔离插件 `dsh-git-worktree` 的内部实现与契约细节——测试面矩阵、模型工具表、`/host` 端点表与只读服务 `worktreeLookup`、命令注册与武装机制、配置实现内部契约、GUI 注入与内部行为、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 测试面矩阵

测试环境：`vitest.config.ts` 默认 `node`，浏览器半区 spec 用文件头 `@vitest-environment jsdom` 切换；`@deepseek-ai/dsh-client-ui-primitives` / `dsh-scope` / `dsh-timeout` 经 alias 指向 `tests/stubs/` 忠实替身。

- **host（node）**
  - 覆盖：`tests/host/behaviors/*.spec.ts` + `tests/host/behaviors/*.spec.ts`（`for-each-ref` / `management-view` / `repo-root` / `worktree-list`）：名字矩阵、manifest 与 `.gitignore`、全生命周期、
    `MAIN_DIRTY`/`IN_USE`/`NOT_OWNER` 拒绝、并发 create 与锁超时、bare repo、命令解析矩阵、注入文案双变体、工具注册、workspace hooks、7 端点全分支；`tests/host/commands/`、`tests/host/routes/`、`tests/host/tools/`、`tests/shared/` 覆盖命令、路由、
    工具与协议面
- **client（jsdom）**
  - 覆盖：`tests/client/*.spec.ts(x)` + `tests/client/components/*` + `tests/client/components/settings/*` + `tests/client/{badge,behaviors,i18n,menu,panels}/`（`worktree-session-lookup` /
    `worktree-store`）：badge
    声明链、panel、store 单测、fetch 数据层、`SearchableSelect` / `ReuseSelect` / `BranchSelect` / `WorktreeManagerModal`、locales zh/en key 集一致、client-index apply
- **smoke（真实 git）**
  - 覆盖：`tests/host/behaviors/smoke.spec.ts`：全链路 + `.gitignore` 幂等 + 端点 e2e（`/manage` 分类交叉、`/admin/remove` 真实删除、主 checkout 禁删负例、`/admin/prune` 幂等）

另：`tests/locale-meta.spec.ts`、`tests/select-css.spec.ts` 覆盖 locale 元数据与样式选择器。

## 2 模型工具表

| 工具                                                       | 说明                                                                                                                    |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `worktree_create {name, baseCommit?, includeUncommitted?}` | 在当前 Git 仓库新建独立 git worktree；`name` 同时是分支名与相对路径（支持斜杠分层），落在 `<仓库>/.dsh/worktree/<name>` |
| `worktree_list`                                            | 列出当前仓库所有受管 worktree（名字、路径、分支、提交、dirty）                                                          |
| `worktree_status {name?}`                                  | 查询一个 worktree 的状态；不传 `name` 返回当前会话所在 worktree                                                         |

收尾动作（finish / bring-back / remove）仅人类命令与 GUI 可达，模型工具不暴露。上表三个工具是模型可见的全部工具；`worktreeLookup` 是面向其他插件宿主半区的 cordis 服务，**不是**模型工具。

## 3 `/host` 端点表与只读服务

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；命令面专指宿主 `ctx.commands.register` / 客户端 `ctx.commandUi.register`。本包只用 `ctx.commands.register`，无 `commandUi.register`。

host 半区 `inject = ['tools', 'commands', 'subprocess', 'webServer']`，经 `ctx.webServer.register(route)` 注册 **7 个端点**（全为 `POST`，全部走请求信任围栏）：

- **`/api/dsh-git-worktree/worktrees`**
  - 读写：只读
  - 请求 → 成功响应：`{ sessionId?, cwd }` → `200 { result: { repoRoot, dir, worktrees } }`（**主 checkout 已过滤**）
- **`/api/dsh-git-worktree/branches`**
  - 读写：只读
  - 请求 → 成功响应：`{ sessionId?, cwd }` → `200 { result: { repoRoot, branches } }`，条目含 `name / tip / current / checkedOut`
- **`/api/dsh-git-worktree/manage`**
  - 读写：只读管理视图
  - 请求 → 成功响应：`{ sessionId?, cwd }` → git 根 `200 { result: { kind: 'list', state, repoRoot, dir, namespaceDirExists, manifestFileExists, rows } }`（rows 含主 checkout 行；`status` 为 5 值枚举 +
    `null`——仅残留/失效/孤儿/锁定产状态值，受管在线/外部在线/仅记录等常态为 `null`）；非 git / 子目录 / bare / `*.git` → `200 { result: { kind: 'hint', reason: 'subdir' \| 'bare' \| 'git-dir' \| 'not-git', … } }`（成功态，非错误）
- **`/api/dsh-git-worktree/lookup`**
  - 读写：只读
  - 请求 → 成功响应：`{ sessionId }` → `200 { result: { isWorktree, path } }`（其他插件经 `worktreeLookup.lookupBySession` 消费；恒 200 空态）
- **`/api/dsh-git-worktree/admin/remove`**
  - 读写：写
  - 请求 → 成功响应：`{ cwd, kind: 'managed' \| 'external' \| 'orphan' \| 'ghost', name?, path?, force? }`（`main` 不在 kind 白名单 → 400） → `200 { result: { removed } }`
- **`/api/dsh-git-worktree/admin/prune`**
  - 读写：写
  - 请求 → 成功响应：`{ cwd }` → 真 `git worktree prune` + manifest 幽灵清理 → `200 { result: { pruned } }`，幂等（无失效项 = 空列表）
- **`/api/dsh-git-worktree/activate`**
  - 读写：写
  - 请求 → 成功响应：`{ sessionId, cwd, name, path }` → `200 { result: { sessionId, name, path, appended } }`（把既有 checkout 绑定到目标会话（写一条 manifest 记录；幂等，复调 `appended: false`）并武装 reuse 模式；信任围栏 + 目标会话存在性校验：会话不存在
    → `400 missing-fields`，cwd 不存在 → `400 dir-missing`）

- 业务拒绝映射为 HTTP 状态 + `detail.code`：`409 IN_USE` / `409 NEEDS_FORCE`、`403 NOT_OWNER`、`400 INVALID_NAME` / `INVALID_INPUT`；错误信封 `{ error: { code, detail? } }`，wire 码 6 个（`403 loopback-denied`、
  `400 body-invalid`、`400 missing-fields`、`400 dir-missing`、`400 not-a-git-repo`、`500 git-failed`），wire 只传码，client 按码本地化。
- 安全：第一道闸门 `isLoopbackRequest`（socket + `Host` + `sec-fetch-site` + `Origin` 四重）；只读端点只调 `manager.list` / `listBranches` / `listManagement`（后两者不触锁）；写端点在 manager 方法内走 `withWorktreeLock`（锁内重验防 TOCTOU），
  `routes.ts` 绝不碰锁。
- **写端点属人类 GUI 面，不暴露为模型工具**；模型工具只有 `worktree_create` / `worktree_list` / `worktree_status`。
- **只读 cordis 服务 `worktreeLookup`（v0.9.0 起）**：其他插件的宿主半区可经 `ctx.get('worktreeLookup')` 调用 `lookup(sessionId)`（cwd 精确命中）或 `lookupBySession(sessionId)`（manifest `createdBy` 匹配），获得该会话是否落在本插件管理的 worktree
  内、以及对应的 manifest 记录（`{ isWorktree, path, manifest }`）。该服务**只读**：不触写锁、不写盘、不新增 HTTP 路由；任何无法判定的情形（会话不存在 / 无工作目录 / 不在 git 仓库 / 未命中记录）一律返回 `{ isWorktree: false, path: null, manifest: null }`，**不抛错**。
  判定口径为「会话工作目录的规范化绝对路径与 manifest 记录逐字相等」。

## 4 命令注册与武装机制

- 命令由宿主 `ctx.commands.register({ name, description, input, handler })` 注册（host 半区 `inject` 含 `commands`），**无需 `package.json` 声明**；本包无 `commandUi.register`。用法串即命令
  `input.hint`（`src/host/commands/worktree.ts` 的 `USAGE`，`<...>` 为自解释占位符）。
- 武装载荷：`/worktree mode-on` 与复用选择写入 armed payload（`kind: 'create'` 带 `name` / 可选 `baseCommit`；`kind: 'reuse'` 带 `name` / `path`），首条用户消息由 host 按 `kind` 注入对应指令；复用武装成功后 client 调 `store.declare`；模式关闭时清
  store（含暂存、分支与 base）。`worktree_create` 的工具侧 `resolveCwd` / `tool-context` 见 `src/host/tools/`。
- **注入文案纪律**：注入文本只含两句（创建 worktree + 在 checkout 内工作）；测试以 `BANNED_WORDS` 断言禁止「提醒 / 收尾 / bring-back / remove / 清理 / 任务完成」。
- **名字校验**：git ref 子集规则 + 保留名拒绝（`manifest` / `manifest.json`）+ 段尾 `.` 拒绝（失配即 `INVALID_NAME`，不落盘）。
- **并发安全**：文件锁 `.dsh/worktree/.worktree.lock` 防并发 create TOCTOU（超时 5000ms，过期锁 60000ms 后按孤儿回收）。
- **检查点**：`bring-back` 要求主区干净（`MAIN_DIRTY`）；`remove` 拒绝当前会话所在 worktree（`IN_USE`）；非本会话创建需 `--force`（`NOT_OWNER`）；孤儿/外部删除经 canonical + `isWithin` 防 symlink 穿越。

## 5 配置实现内部契约

- 命名空间 `heavenzhen999-dsh-git-worktree`（dsh 0.1.7 起设置表单命名空间 = profile 条目 id，也是本包配置页注册项的 `locale`）。注册落点为宿主按包配置槽 `plugins.bundle.config`：槽 key 逐字等于包名 `@heavenzhen999/dsh-git-worktree`、与命名空间不同名，映射只在
  shared 的 `registerBundleConfigPage` 内出现一次；整包配置成一页一张卡，卡序与落位由宿主决定，包内不传卡片标识与排序字段。
- 设置卡只渲染自有字段面，卡头 / 版本行 / 保存行由宿主承担；卡内承载五个开关（声明序 = 渲染序）：`showSessionBadge` / `showForkEntries` / `forkInherit` / `showArmingPanel` / `showWorkspaceMenuRow`，默认全开，**改动先进草稿，由宿主配置页底部唯一的「保存」键统一写盘**；
  每项右侧常驻「恢复默认」文字按钮，取值等于默认值时禁用；不渲染「已覆盖」类徽章。
- 开关字段表 `src/shared/worktree-switches.ts` 是键、缺省值与文案键的唯一真源；schema `src/host/behaviors/config.ts` 的五开关逐字段标 `.volatile()`，`dirName` 走 composition 配置、不进设置卡、不标 `.volatile()`。卡体由 shared 的
  `createBooleanOnlySettingsCard` 按本包字段表 `src/client/components/settings/worktree-fields.ts` 与根标记 `data-worktree-settings-card` 生成。
- `dirName` 默认值来源 = `src/shared/config.ts` 的 `DEFAULT_DIR_NAME`（schema `dirName` 默认值）；`src/host/behaviors/manager.ts` 的落盘布局引用同一常量。废弃键：无（自 v0.1.0 起未改名）。`Config` 两片摊平合并：loader 只读模块根 `Config`，嵌套会改掉 yml 的
  `config:` 形状并多出表单分组。

## 6 GUI 注入与内部行为

- **hero 武装入口**：注册进官方槽 `conversation.hero.options`（`CONVERSATION_HERO_OPTIONS_SLOT`；条目 id `worktree-arming-panel`、order 100，组件 `src/client/components/panels/hero-arming-slot.tsx`），落位在工作区与预设选项之后
  由宿主排行；横向单行不换行；
  输入内容防抖 900ms 内重新武装（`src/client/components/panels/worktree-panel.tsx`；一次输入至多 1 条命令行）。原「空白会话 dock 面板」入口已随 `conversation.input.dock` 注册删除而移除，hero 槽条目是唯一武装入口。
- **会话徽章判定**：manifest 命中优先 → cwd 推断 → store 即时态 + cwd 兜底。复制按钮成功时图标短暂变为对勾（约 1.5s）并有「已复制」的辅助技术播报；失败时图标不变、仅有「复制失败」播报，不弹浮层。
- **分叉入口**：经宿主上下文菜单服务 `ctx.contextMenus` 注册 `sessionHeader` 贡献（id `dsh-git-worktree.fork-entry`、order 600；`src/client/components/menu/fork-entry-contribution.ts`），按目标 `sessionId` 异步查询 worktree 归属
  未归属/失败/取消返回空；
  两行各带宿主 `IconBranchOutlineRegular`（经 `contextMenu.icon` 槽的 `dsh-git-worktree.fork` key 渲染）。「分叉新会话」通过官方 `uiWorkspace.openWorkspace(workspaceId, beforeOpen)` 的同步 `beforeOpen` 回调取得新会话 id，并自动绑定 worktree
  归属与 reuse 模式；「分叉会话」由宿主侧自动补记 worktree tag；成功/失败提示经 `contextMenus.notify`。`forkInherit` 开关控制分叉时子会话是否继承父会话 worktree 归属。
- **工作区菜单行**：侧栏 git 仓库 workspace 行 ⋮ 溢出菜单经 `src/client/components/menu/workspace-menu-contribution.ts` 注册 `workspace` 贡献提供「Worktree 管理」行（id `dsh-git-worktree.workspace-manage`、order 500；零
  workspace 注册 / 零
  `startSession`）。
- **管理弹窗**：注册进根级浮层槽 `shell.overlay`（id `worktree-manager-modal`、order 100；只在弹窗打开期间渲染并接管指针事件，关闭即不渲染节点）打开 `WorktreeManagerModal`（`src/client/components/panels/manager-modal-holder.tsx`、
  `src/client/components/base/worktree-manager-modal.tsx`）。表格按 canonical path 去重合并同一 checkout 的多条 manifest 记录（删除按 checkout 路径一次性清掉该 path 下全部绑定记录）；状态 tag 为 DSH 头部 chip 款描边 tag（官方 `Pill` 的 `active`
  变体视觉，
  一处定义全 tag 复用）；行级删除动作由四维谓词 `inGitLs` / `dirExists` / `inManifest` 推导，不依赖状态枚举；点击进 `RiskConfirmation`（勾选前 disabled，confirm 恒 `force`）；`stale` 行走「清理（整仓）」。
- **第三方服务依赖**：管理弹窗行内「打开」下拉消费 open-in-editor 的 `openInEditorMenu` 服务提供的 `OpenInAppMenu` 组件，缺席时 fail-open 静默不渲染。

## 7 源码与测试布局

- 入口与装配：`packages/dsh-git-worktree/src/host/index.ts`（host 半区：工具、命令、路由、workspace hooks 与只读服务 `worktreeLookup`）；`packages/dsh-git-worktree/src/client/index.ts`（client 半区，
  `inject = ['slots', 'locale', 'sessions', 'workspaces', 'configForms', 'uiWorkspace']`）；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`。
- host 行为：`src/host/behaviors/manager.ts`（worktree 生命周期与落盘布局）、`src/host/behaviors/git.ts`、`src/host/behaviors/{for-each-ref,management-view,repo-root,worktree-list}.ts`、
  `src/host/behaviors/{fork-inherit,lookup-service,workspace,worktree-instruction,util}.ts`。
- 配置：`src/host/behaviors/config.ts`（schema）、`src/shared/config.ts`（`DEFAULT_DIR_NAME` 与值面）、`src/shared/worktree-switches.ts`（五开关字段表）、`src/shared/protocol.ts`。
- 工具：`src/host/tools/index.ts`、`src/host/tools/worktree-{create,list,status}.ts`、`src/host/tools/`；命令：`src/host/commands/index.ts`、`src/host/commands/worktree.ts`；路由：`src/host/routes/index.ts`、
  `src/host/routes/{worktrees,branches,manage,lookup,remove,prune,activate}.ts`、`src/host/routes/route-face.ts`。
- client：`src/client/components/badge/worktree-badge.tsx`、`src/client/components/panels/`、`src/client/components/`、`src/client/components/menu/`、`src/client/components/settings/`、
  `src/client/behaviors/{session-lookup,worktree-api,worktree-ledger,worktree-store}.ts`、`src/client/i18n/index.ts`。
- 测试目录：`packages/dsh-git-worktree/tests/` 下按域分 `behaviors/`（含 `core/`）、`client/`（`badge` / `behaviors` / `components` / `i18n` / `menu` / `panels` / `settings` / `legacy-*`）、`commands/`、`routes/`、
  `tools/`、`shared/`、`stubs/`，另有 `locale-meta.spec.ts`、`select-css.spec.ts`。
- 构建与测试配置：`packages/dsh-git-worktree/vitest.config.ts`、`tsdown.config.ts`、`cordis.patch.yml`。
