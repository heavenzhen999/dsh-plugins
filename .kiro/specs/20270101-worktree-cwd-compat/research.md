# 调研与差距分析：20270101-worktree-cwd-compat

## 概要

- **功能**：`20270101-worktree-cwd-compat`（非规则 03：worktree 与 cwd 兼容）。
- **调研范围**：棕地改造 + 跨包集成（`dsh-git-worktree`、`dsh-open-in-editor` 与 DSH 0.4.0 宿主能力对接）。
- **关键发现**：
  - 两个插件在 6 类读面上仍只读创建时目录：宿主工具/命令/归属服务/路由装配、客户端 hero 面板/徽章/分叉、open-in-editor 会话菜单；权威目录来源已存在于 DSH 0.4.0（宿主 `ctx.workingDirectory.get(session)`，客户端 `workingDirectory` 投影，经会话列表摘要的 `projectionValues` 或打开会话的投影可读）。
  - 官方 worktree UI 在 `conversation.hero.options` 注册 id 为 `worktree-ui.option` 的条目；客户端槽服务可读该槽条目清单与声明，宿主侧有 `ctx.get('worktrees')` 可选服务。当前本包 hero 面板注册没有避让判定，也没有恢复开关。
  - `worktree_create` 描述含「会话持续在返回的 checkout 内工作」，与实际「只创建、不切换」不符；limits 缺少官方共存结论与 workspace v3 归属事实。
  - `forkNewSession` 已优先按 `sessionIds` 回查 workspace，但未命中时仍按 `items[].path === sourceCwd` 回退；DSH 0.4.0 的 `WorkspaceView` 明确允许「多个 Workspace 同一 `path`」，且 `sourceCwd` 本身来自旧字段，回落会猜错归属。
  - **设计前置阻断（BLOCKER）**：命名避让（B-Q1、B-Q2）的目标名称与迁移范围尚未经用户裁决。按 brief 约束，它必须作为本规格的范围决策处理，目标名称不明确时须在设计前报 blocker；本次不产出 `design.md`。

## 调研日志

### 会话目录的权威来源与读取面

- **背景**：B-05 要求两个插件改用当前工作目录，并覆盖冷会话兜底与分叉 `sourceCwd`。
- **参考来源**：DSH 0.4.0 `@deepseek-ai/dsh-working-directory`（README.zh.md 与 `src/index.ts`）、`@deepseek-ai/dsh-working-directory/types`、`@deepseek-ai/dsh-api-session-controller` 客户端会话列表/投影快照。
- **发现**：
  - 宿主服务 `workingDirectory.get(session)` 读取已提交的当前目录（无盘 I/O）；投影 `workingDirectory` 以 `init: header.cwd ?? null`、`apply: workspace-root/change` 更新，且默认进入会话列表摘要的 `projectionValues`（`workingDirectoryHost` 标记 `summary: false` 不进摘要）。
  - 客户端 `SessionListEntry` / `TitledSessionSummary` 携带 `cwd`（创建时目录）与 `projectionValues`（摘要投影值）；官方 worktree UI 自己用 `useSessions(state => state.byId[id]?.projectionValues?.sessionWorktree)` 读取工作树摘要。非 React 插件可从 `sessions.list.getSnapshot().byId[id].projectionValues.workingDirectory` 读取；已打开会话还可用会话投影快照的 `projectionValues`。
  - 冷会话（未打开或摘要投影缺失）只能回落到列表摘要 `cwd` 或既有进程内缓存，符合「缓存 / 创建时目录兜底」。
- **影响**：
  - `dsh-git-worktree` 宿主所有取 cwd 的位置需统一改为「`workingDirectory.get(session)` → 会话缓存 / `header.cwd`」；客户端统一为「`projectionValues.workingDirectory` → 摘要 `cwd`（创建时目录） / 可用缓存」，并继续订阅会话列表变化以触发重新解析。
  - `dsh-open-in-editor` 的 `sessionCwd` 注入回调需改为上述客户端优先级；其 `observe` 已以会话列表源为观察源，摘要投影更新能触发菜单重解析（`projectionValues` 引用变化会重建列表条目）。

### 现有读取点盘点（B-05、B-08）

| 位置 | 现状读取 | 用途 | 差距 |
| --- | --- | --- | --- |
| `packages/dsh-git-worktree/src/host/tools/resolve-cwd.ts`（+ `tool-context.ts`、`behaviors/util.ts` `sessionCwdOf`） | `exec.agent.session.header.cwd / session.cwd` → `sessions.get(id).header.cwd` | 三个模型工具的 cwd | 未用宿主当前目录服务 |
| `packages/dsh-git-worktree/src/host/commands/worktree.ts` | `agent.session.header.cwd ?? agent.session.cwd` | `/worktree` 全部子命令 | 同上 |
| `packages/dsh-git-worktree/src/host/behaviors/lookup-service.ts` | `sessions.get(id).header.cwd` | `worktreeLookup.lookup` / `lookupBySession` | 移动后恒未命中 |
| `packages/dsh-git-worktree/src/host/index.ts` | `sessions.get(id).header.cwd` | fork-inherit 父会话 cwd、`lookupSession` 路由装配、`sessionCwd` 回调 | 同上 |
| `packages/dsh-git-worktree/src/client/index.ts` `cwdOf` | `sessions.list.byId[id].cwd` | hero 面板 worktree/分支列表、徽章、`currentCwd` | 未读 `workingDirectory` 投影 |
| `packages/dsh-git-worktree/src/client/components/menu/fork-entry-actions.ts` | `sessions.list.byId[id].cwd` | `forkNewSession` / `forkSession` 的 `sourceCwd`、名称校正、activate cwd | 同上 |
| `packages/dsh-git-worktree/src/client/components/menu/fork-entry-actions.ts` | `workspaces.list.items` 先 `sessionIds` 后 `path === sourceCwd` | workspace 归属 | 路径回退会在同目录多 workspace 时猜错 |
| `packages/dsh-open-in-editor/src/client/index.ts` `sessionCwd` | `sessionList.getSnapshot().byId[id].cwd` | `resolveWorkspacePath` 的会话目录回落 | 未读 `workingDirectory` 投影 |
| `packages/dsh-open-in-editor/src/client/behaviors/session-path.ts` | `sessionCwd` 注入优先，否则进程内 `registry` | 会话菜单路径解析 | 回调来源需换源；解析顺序本身可保留 |
| `docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md` | 登记 `header.cwd` / `sessions.list...cwd` | 非公开契约事实 | 需同步新来源、兜底与共存结论 |
| `docs/limits/git-worktree.md` | 未登记 workspace v3 归属规则 | limits 事实 | 需补归属规则与不猜路径的回退后果 |

- **既有测试耦合面**：`packages/dsh-git-worktree/tests/host/{tools,commands,routes,behaviors}` 与 `tests/client/components/menu/fork-entry-actions.spec.ts`、`tests/client/...`；`packages/dsh-open-in-editor/tests/client/{behaviors/session-path,components/menu/session-menu-contribution}*`、`client-index.spec.ts`。这些测试当前以 `header.cwd` / `byId[].cwd` 装夹具，改源后需补「投影/服务优先、旧字段兜底」双路夹具。
- **约定**：包内测试用 vitest，host 路由/工具面通过结构窄契约注入替身；客户端沿用 `sessions.list` 快照 + 订阅模式；`ctx.get(...)` 惰性读取可选服务，缺失 fail-open。

### 官方 worktree 入口检测与双入口避让（B-06、B-Q6）

- **背景**：官方 `dsh-client-ui-worktree` 与 `@deepseek-ai/dsh-experimental-worktree` 在 0.4.0 提供官方 hero 入口；本包 hero 面板经 `conversation.hero.options` 注册 `worktree-arming-panel`。
- **参考来源**：`@deepseek-ai/dsh-client-ui-worktree`（`client/mount.ts` 注册 `conversation.hero.options` / id `worktree-ui.option`）、`@deepseek-ai/dsh-client-ui-slots`（`SlotCore.entries(key)` / `entriesOfSlot` / `spec(key)`）、`@deepseek-ai/dsh-working-directory`。
- **发现**：
  - 官方 worktree UI 在客户端以 `id: 'worktree-ui.option'` 注册进 `conversation.hero.options`（同一槽位与宿主渲染优先级由宿主决定）。
  - 客户端槽服务提供 `entries('conversation.hero.options')` 条目清单（含每条 `options.id`）与 `spec(...)` 声明探测；可据此检测官方条目是否存在及其后续出现/消失。官方 worktree 包是否在无宿主 worktree 服务时仍注册该条目、以及 `entries` 是否在插件 `ctx.slots` 类型面上公开，需在设计阶段以宿主类型与运行期验证确认。
  - 宿主侧 `ctx.get('worktrees')` 只在宿主可读，客户端不能直接探测。若采用宿主探测，需宿主把状态下发客户端（如经已有 host/client 服务或路由）；若采用客户端探测，则只检测官方 hero 槽条目，无法覆盖「服务在但 UI 未装」的组合。
  - 本包当前 hero 面板挂载逻辑在 `packages/dsh-git-worktree/src/client/index.ts`（`showArmingPanel` 门控 + `ctx.effect` 重挂）；开关字段集中在 `src/shared/worktree-switches.ts`、`src/shared/config.ts`、`src/host/behaviors/config.ts` 与设置卡字段表，新增开关需四处同步并补 locale 键（`src/client/i18n/index.ts` 中英文）与 `docs/limits/git-worktree.md` 四开关→五开关的表述（若设计选择新增设置卡开关）。
- **影响**：
  - B-06 的避让判定应在 hero 面板挂载 effect 内与 `showArmingPanel` 门控叠加：显式恢复开关默认关闭时，任一官方信号存在即不注册；未检测到或信号缺失时保持既有行为。
  - 恢复开关形态（设置卡第六个开关 vs profile composition 配置）与检测归属（宿主下发 vs 客户端槽条目）均属 B-Q6 的设计决策，本阶段只列出选项。

### workspace v3 归属与分叉（B-08）

- **背景**：`forkNewSession` 的 workspace 归属与 `sourceCwd` 来源。
- **参考来源**：`@deepseek-ai/dsh-api-workspace-controller/src/types.ts`（`WorkspaceView`：`workspaceId`、`path`、`sessionIds`，明确多个 Workspace 可共享同一 `path`）；`packages/dsh-git-worktree/src/client/components/menu/fork-entry-actions.ts`。
- **发现**：
  - 现状 `workspaceId = items.find(sessionIds.includes(sourceSessionId)) ?? items.find(path === sourceCwd)`；第一段符合权威归属，第二段在 `sessionIds` 未命中时按路径猜测。
  - `forkSession` 的 `inheritWorktree` 分支与 `forkNewSession` 都用 `sourceCwd` 调 `fetchWorktrees`、`resolveManifestName`、`postActivate`；`activate` 路由用 `cwd` 做 `resolveRepoRoot` 与 `bindExisting`，对 worktree checkout 当前目录同样能解析仓库根。
  - 会话移动后（`workingDirectory` 指向 worktree 或其它目录），`sourceCwd` 应取当前工作目录；`workspaceId` 只能来自 `sessionIds` 成员归属，未命中直接走既有 `errorForkNoWorkspace` 提示并中止。
- **影响**：
  - 移除 `path === sourceCwd` 回退；补同目录多 workspace、`sessionIds` 未命中、会话移动后三条回归夹具。
  - limits 需记录「workspace 归属只按 `sessionIds`，不按路径推断」及越界后果。

### `worktree_create` 描述与 limits 文案

- **背景**：B-07 描述纠偏与共存结论。
- **发现**：`packages/dsh-git-worktree/src/host/tools/worktree-create.ts` 工具描述含「会话持续在返回的 checkout 内工作」；`README.md` 与 README.en.md 的武装语义已写「不注册 workspace、不切换会话」，但工具描述、部分 limits 条目仍使用旧口径。`grep` 全仓仅工具描述（含构建产物 `lib/index.js`）命中该误导句。
- **影响**：改描述并同步构建产物需在实现期重新 build；limits 需新增共存结论、更新 cwd 来源与 workspace 归属事实。

## 需求-资产映射与差距

| 需求 | 现有资产 | 差距类型 | 说明 |
| --- | --- | --- | --- |
| 需求 1 AC1–AC2、AC6–AC7（宿主 cwd） | `resolveCwd`、`sessionCwdOf`、`/worktree` handler、`lookup-service`、`host/index.ts` 装配 | Missing | 宿主读取链未接 `workingDirectory.get(session)`；需保留无服务/无会话时回退 |
| 需求 1 AC3–AC5（客户端 cwd） | `client/index.ts` `cwdOf`、`fork-entry-actions.ts`、open-in-editor `sessionCwd` 注入 | Missing | 未读 `projectionValues.workingDirectory`；冷会话兜底需显式保留 |
| 需求 1 AC8–AC9 | 分叉两路径、上述测试面 | Constraint | 需统一目录解析器并补移动后夹具；避免复制多份兜底逻辑 |
| 需求 2 AC1–AC7 | `client/index.ts` hero effect、`worktree-switches.ts` / `config.ts`、i18n、settings 字段表、`hero-arming-slot.spec.tsx` / `client-index.spec.ts` | Missing / Unknown | 无官方入口检测与恢复开关；B-Q6 需设计选择检测归属与开关形态；槽 `entries` 类型面待核实 |
| 需求 3 AC1–AC5 | `worktree-create.ts` 描述、`docs/limits/{git-worktree,open-in-editor}.md` | Missing | 文案与 limits 事实需更新；工具 schema 与行为不变 |
| 需求 4 AC1–AC5 | `fork-entry-actions.ts` 归属逻辑、相关测试、limits | Missing | 移除路径回退，补同目录多 workspace/未命中/移动后夹具 |
| 需求 2/4 的文档与回归测试 | `README.md`、`docs/limits/*.md`、现有 vitest 套件 | Constraint | 门禁含 `pnpm check:all`（9 项）；新增 locale 键需中英文成对；规格层只落规格，不改源码 |

**需求完整性复核**：四项已定范围均可映射到现有资产，未发现需求内部矛盾或缺失；不需要因差距回改需求。唯一未决是 brief 明列的命名避让（B-Q1/B-Q2）用户裁决项，属规格范围前置阻断，不是技术上无法实现。

## 实施方案选项

### 方案 A：扩展现有组件（推荐）
- **做法**：在主上下文中扩展既有模块：宿主加一个共享 `resolveSessionCwd(ctx, sessionId/session)`（优先 `ctx.get('workingDirectory')?.get(session)`，回退 sessions 缓存/`header.cwd`）；客户端在 `client/index.ts` 加统一读面（`projectionValues.workingDirectory` → `cwd` → 缓存），供 hero/徽章/分叉复用；open-in-editor 只替换 `sessionCwd` 回调；`forkNewSession` 删除路径回退；hero effect 内叠加官方检测与开关门控；补测试与 limits 文案。
- **取舍**：新增文件最少、沿用现有窄契约与 fail-open 模式；风险是 `client/index.ts`/`host/index.ts` 已 400+ 行，需克制新增分支；`fork-entry-actions.ts` 需注入目录读面以保持可测。

### 方案 B：新建独立适配层
- **做法**：为两个包各建 cwd 解析/官方检测适配模块（如 `host/behaviors/session-cwd.ts`、`client/behaviors/session-cwd.ts`、`client/behaviors/official-worktree.ts`），主入口只做装配；open-in-editor 复用共享包新增解析器。
- **取舍**：关注点分离与单测更干净，但会新增跨包共享面与更多文件，且本仓偏好最小改动；共享包改动会扩大发布面与检查面。

### 方案 C：混合（推荐采用）
- **做法**：把有独立判据的纯逻辑抽为少量本地模块（cwd 解析优先级纯函数 + 官方入口检测纯函数），跨包不共享；主入口只接线；测试以纯函数单测 + 入口级夹具双层覆盖。
- **取舍**：兼顾可测性与改动面；代价是两包各有一份小解析模块（形态可不同，open-in-editor 仅需一处），需防止逻辑漂移（各自以规格需求与测试钉住）。

## 复杂度与风险

- **工作量：M**（3–7 天）。理由：触及两个包、宿主与客户端多条读面，但均为既有链路上的换源与判定叠加，无新服务/依赖。
- **风险：中**。理由：宿主 `workingDirectory` 可能缺席（旧 profile/裁剪）需 fail-open；客户端摘要投影可能缺失需兜底；官方槽条目检测的 API 面与生命周期（条目晚到/卸载）需设计期核实；分叉归属移除路径回退属行为收紧，需确保错误提示与不创建会话的顺序；命名避让未决阻塞范围。

## 面向设计阶段的建议与待裁决项

- **建议方式**：方案 C（少量本地纯函数 + 主入口接线）；cwd 解析优先级在两个包内各自内聚，宿主与客户端分别遵循需求 1 AC5/AC6。
- **待带入设计阶段确认（Research Needed）**：
  1. 客户端 `ctx.slots.entries('conversation.hero.options')` 是否作为公开服务面稳定提供，条目元数据形态（`options.id`）与「条目晚到/卸载后重挂」的观察方式；官方 worktree UI 在宿主服务缺席时是否仍注册该条目。
  2. 若采用宿主 `ctx.get('worktrees')` 探测，宿主→客户端的状态下发通道选型与生命周期；否则客户端探测只能覆盖槽条目信号（B-Q6）。
  3. 恢复开关形态：既有设置卡新增第六个开关（默认关闭）并同步四开关表述为五开关，或 profile composition 配置项（不进设置卡）；两者对「默认避让、显式恢复」的用户可观察性差异（B-Q6）。
  4. 会话列表摘要是否在所有目标宿主版本都含 `workingDirectory`，缺失时客户端兜底是否只需 `cwd` 或还需进程内缓存。
  5. 分叉归属未命中时除 `errorForkNoWorkspace` 外是否需要新增更具体的提示文案（现有键是否够用，涉及 i18n 中英文成对新增）。
- **设计前置阻断（BLOCKER，需用户裁决）**：命名避让（B-Q1 目标名称方案待定；B-Q2 若实施需迁移配置键、用户可见文案、工具标识及 `worktree_create` / `worktree_list` / `worktree_status` 的调用方、文档、测试与 instruction 文本）。brief 要求其作为本规格范围决策处理，且目标名称不明确时在设计前报 blocker。裁决内容至少包括：是否实施命名避让；若实施，目标名称方案（插件包名/配置键/工具标识/用户可见文案的映射）与迁移范围。裁决前不产出 `design.md`，也不得进入 tasks。

## 参考资料

- `.kiro/specs/20270101-worktree-cwd-compat/brief.md`
- `tmp/entropy-reduction/规格地图.md`、`tmp/entropy-reduction/内容项清单.md`
- `docs/todo/20261230-0.4.0-限制升级调查.md`
- `docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md`
- `packages/dsh-git-worktree/src/host/**`、`packages/dsh-git-worktree/src/client/**`、`packages/dsh-open-in-editor/src/client/**`
- DSH 0.4.0 安装包内 `@deepseek-ai/dsh-working-directory`（README.zh.md、`src/index.ts`、types）、`@deepseek-ai/dsh-client-ui-worktree`（`src/client/mount.ts`、`SessionListWorktree.tsx`）、`@deepseek-ai/dsh-client-ui-slots`（`src/client/index.ts`）、`@deepseek-ai/dsh-api-workspace-controller`（`src/types.ts`、`src/client/model.ts`、`src/client/service.ts`）
