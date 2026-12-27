# 设计文档

## 概览

**Purpose**：让 `dsh-open-in-editor` 把本机已安装的 Qoder 作为内置编辑器接入两个打开菜单，并给工作区行菜单补齐「复制工作区绝对路径」。

**Users**：在 Qoder 中工作、同时使用 DSH Web GUI 的开发者。

**Impact**：把「只能靠自定义命令手工配置」的编辑器入口，变成与官方 app 行同构的内置行；同时让两个菜单的复制能力对齐。

### Goals

- Qoder 已装时占据 VSCode 位置、隐藏 VSCode 行；未装时完全保持现状。
- 两个菜单都出现 Qoder 行与「复制工作区绝对路径」行，行为一致。
- 打开失败、SSH、剪贴板失败都有明确反馈，且不污染记忆。
- 经 `openInEditorMenu` 服务复用的 git-worktree 弹窗自动继承。

### Non-Goals

- 不修改官方 `open-in-app` 的名册、字典与图标。
- 不做编辑器管理界面；不提供「是否隐藏 VSCode」开关。
- 不打包 Qoder 品牌图标。
- 不识别 Qoder 之外的第三方编辑器。

## 边界承诺

### This Spec Owns

- 内置编辑器表与探测判据（本期仅 `qoder`，判据 = PATH 上可解析的 `qoder`）。
- 两个新 HTTP 路由：`GET /api/dsh-open-in-editor/editors`、`POST /api/dsh-open-in-editor/open-editor`。
- client 侧合并规则（Qoder 插位、VSCode 隐藏）与探测缓存语义。
- 工作区行菜单的 `copy-path` 行。
- Qoder 行的 i18n 键与错误码复用映射。

### Out of Boundary

- 官方名册内容与顺序、官方图标路由、官方 locale 字典。
- 自定义命令的配置面与语义（`customCommands` / `cmd:` 行）。
- 工作区行菜单的注入机制与宿主菜单判别式（`dom.ts` 不改）。
- 会话头菜单的复制行（已存在，保持现状）。
- 图标品牌资源、设置卡新增配置项。

### Allowed Dependencies

- `@deepseek-ai/dsh-host-webserver`（`WebRoute`、`ctx.webServer.register`）。
- `@deepseek-ai/dsh-subprocess`（`resolveExecutable`、`scrubbedParentEnv`）。
- `@deepseek-ai/dsh-launch-environment`（`launchedThroughSsh`）。
- `@heavenzhen999/dsh-plugin-shared`（`isLoopbackRequest` / `readJsonBody` / `writeJson`）。
- 平台 `ui-primitives`（`Menu`、`writeClipboard`）与既有 `apps-api.ts` / `app-labels.ts`。
- 依赖方向：`shared` → `behaviors` → `routes` → `index`；client 内 `menu/builtin-editors` → 两个使用点，禁止反向。

### Revalidation Triggers

- 官方名册增删 app id（影响 34 项镜像与合并下标）。
- 官方 `/open-in-app/*` 路由形态或鉴权行为变化。
- 9 错误码集合变化（`STATUS_BY_CODE` 满键约束）。
- `workspaceMenuItems` 的条目语法变化（`app:` / `cmd:` 前缀）。
- `openInEditorMenu` 服务面 props 变化（git-worktree 消费方）。

## 架构

### Existing Architecture Analysis

本插件 host 半只有一条 `POST /run` 路由，错误码经 `STATUS_BY_CODE` 映射到 9 个稳定码；启动层 `exec.ts` 已具备 detached + 擦洗 env + 观察窗；`command.ts` 已有 SSH 判定。client 半 `apps-api.ts` 已确立「模块级缓存 + 失败不缓存」的探测模式，两个菜单共用 `app-labels.ts` 与 `run-api.ts`。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Header[会话头菜单] --> Merge[合并层 BuiltinEditorsClient]
    Row[工作区行菜单] --> Merge
    Merge --> EditorsRoute[探测路由]
    Merge --> OpenRoute[打开路由]
    EditorsRoute --> Runtime[EditorRuntime]
    OpenRoute --> Runtime
    Runtime --> Resolve[可执行文件解析]
    Runtime --> Launcher[启动层与观察窗]
    Launcher --> Qoder[Qoder 进程]
    Merge --> Apps[官方 open-in-app 三路由]
```

**Architecture Integration**：
- 选定模式：host 提供探测与启动两条能力路由，client 以纯函数合并呈现；呈现规则不进入 host。
- 边界划分：host 只回答「装没装、怎么启动」；client 只回答「放哪一行、显示什么」。
- 保留既有模式：路由一动作一文件（`R-2-CM-PKG-7`）、`deps` 注入、fail-open、错误码满键映射。
- 新组件理由：`EditorRuntime` 把表/探测/启动收在一处，避免路由各自碰进程；`BuiltinEditorsClient` 让两菜单共用同一合并与缓存。
- Steering 符合度：六面布局（`behaviors/` / `routes/` / `shared/` / `client/`）不新增目录层级。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node 22.19+ / cordis | host 插件生命周期、路由注册 | 既有 |
| HTTP | `@deepseek-ai/dsh-host-webserver` 的 `WebRoute` | 两条新路由 | 既有模式 |
| 进程 | `@deepseek-ai/dsh-subprocess` + `exec.ts` | Qoder 启动与观察窗 | 复用 |
| 前端 | React 18 + 平台 `Menu` / `ui-primitives` | 两菜单渲染、复制 | 既有 |
| 持久化 | `localStorage` 记忆键 | 上次打开编辑器 | 复用 |

## 文件结构计划

### Directory Structure

```
packages/dsh-open-in-editor/
├── src/
│   ├── behaviors/core/editors.ts          # 新：内置编辑器表 + detect + launch（唯一碰进程的 host 面）
│   ├── routes/editors.ts                  # 新：一条 GET，动作文件
│   ├── routes/open-editor.ts              # 新：一条 POST，动作文件
│   ├── routes/index.ts                    # 改：组合三条路由
│   ├── shared/protocol.ts                 # 改：路由常量、线类型、编辑器 id 类型
│   ├── index.ts                           # 改：装配 EditorRuntime 并注入路由 deps
│   ├── client/menu/builtin-editors.ts     # 新：探测缓存 + mergeBuiltinEditors + openBuiltinEditor
│   ├── client/menu/app-labels.ts          # 改：名册加 qoder
│   ├── client/menu/open-in-app-menu.tsx   # 改：合并、qoder 分流、图标兜底、记忆回落
│   ├── client/workspace-menu/rows.tsx     # 改：qoder 行分流、copy-path 行
│   ├── client/workspace-menu/mount.ts     # 改：装配传编辑器状态与复制动作
│   └── client/i18n/index.ts               # 改：app.qoder；复制行复用既有键
├── tests/                                 # 见 Testing Strategy
├── README.md                              # 改：能力说明与版本
└── docs/limits/open-in-editor.md          # 改：版本与限制登记
```

### Modified Files

- `src/shared/protocol.ts` — 新增 `OPEN_IN_EDITOR_API.editors` / `.openEditor`、`BuiltinEditorStatus`、`OpenEditorsPayload`、`OpenEditorRequest`、`OpenEditorResult`；`OpenErrorCode` 不新增。
- `src/index.ts` — 建 `EditorRuntime`（依赖 `ctx.subprocess.resolveExecutable` 与 `launchedThroughSsh`），把 `routes/index.ts` 的 deps 扩为 `{ dirExists, runtime, editorRuntime }`。
- `src/client/components/menu/open-in-app-menu.tsx` — 挂载时并行探测内置编辑器；`visible` 由合并结果驱动；点击分流。
- `src/client/components/workspace-menu/rows.tsx` — `app:qoder` 分流到 `openBuiltinEditor`；新增 `copy-path` 行渲染与动作。
- `src/client/components/workspace-menu/mount.ts` — 把 `loadBuiltinEditors` 结果与 `writeClipboard` 能力传入行组件。
- `src/client/components/menu/app-labels.ts` 与 `src/client/i18n/index.ts` — 名册与文案同步（键名 `app.qoder`）。
- `package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`tests/client/components/settings/settings-card.spec.tsx:477,479`、`README.md:3`、`README.md:136`、`docs/limits/open-in-editor.md:3` — 版本 `v0.9.1` → `v0.10.0`（实测点位，取代旧布局的 `plugin-meta.ts` / `tests/client/version.spec.ts`）。

## 系统流程

```mermaid
sequenceDiagram
    participant Header as 会话头菜单
    participant Row as 工作区行菜单
    participant Client as 合并层
    participant Editors as 探测路由
    participant Open as 打开路由
    participant Runtime as EditorRuntime
    participant Qoder as Qoder 进程
    Header->>Client: 挂载探测
    Row->>Client: 装配探测
    Client->>Editors: GET editors
    Editors->>Runtime: detect
    Runtime-->>Editors: 已装编辑器列表
    Editors-->>Client: editors
    Client-->>Header: 合并后的可见列表
    Client-->>Row: 合并后的可见列表
    Header->>Open: POST open-editor
    Open->>Runtime: launch
    Runtime->>Qoder: spawn detached
    Qoder-->>Runtime: 观察窗结果
    Runtime-->>Open: 成功或错误码
    Open-->>Header: 200 或错误信封
```

流程决策：合并只在 client 发生一次并缓存；打开失败不写记忆、不关菜单；SSH 会话在打开路由内拒绝，不触发 spawn。

## 需求可追溯性

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 已装则列为可用且位置等于 vscode 下标 | BuiltinEditorsClient / EditorRuntime | GET editors | 探测与合并 |
| 1.2 | 已装时两菜单隐藏 vscode 行 | mergeBuiltinEditors / 两个使用点 | — | 合并 |
| 1.3 | 未装则保持现状 | BuiltinEditorsClient（空表）/ merge | GET editors | 探测与合并 |
| 1.4 | vscode 不在时插 cursor 后或首位 | mergeBuiltinEditors | — | 合并 |
| 2.1 | 会话头菜单显示 Qoder 行 | OpenInAppMenu | — | 渲染 |
| 2.2 | 工作区行菜单在配置 `app:qoder` 时渲染该行 | WorkspaceMenuRows / mount | workspaceMenuItems | 注入渲染 |
| 2.3 | 行结构、图标位、键盘可达一致 | WorkspaceMenuRows / OpenInAppMenu | `role=menuitem` / Menu 项 | 渲染 |
| 2.4 | 语言切换即时生效 | i18n 键 + locale 订阅 | — | 渲染 |
| 3.1 | 会话头点击用会话工作区路径 | OpenInAppMenu | POST open-editor | 打开 |
| 3.2 | 工作区行点击用被点工作区路径 | WorkspaceMenuRows | POST open-editor | 打开 |
| 3.3 | 失败保持菜单、提示、不写记忆 | OpenInAppMenu / WorkspaceMenuRows | — | 打开 |
| 3.4 | SSH 会话拒绝本地启动 | OpenEditorRoute | POST open-editor | 打开 |
| 3.5 | 启动期间忽略重复点击 | OpenInAppMenu / WorkspaceMenuRows | — | 打开 |
| 4.1 | 会话头复制行复制会话路径 | OpenInAppMenu（既有） | — | 复制 |
| 4.2 | 工作区行复制行复制被点路径 | WorkspaceMenuRows | writeClipboard | 复制 |
| 4.3 | 复制成功关闭菜单 | 两处 `onClose` | — | 复制 |
| 4.4 | 复制失败行内文案 | WorkspaceMenuRows / OpenInAppMenu | — | 复制 |
| 5.1 | 记忆仍指向上次编辑器 | OpenInAppMenu 的 `currentApp` | localStorage | 渲染 |
| 5.2 | 记忆项被隐藏则回落首个可见 | OpenInAppMenu 的 `currentApp` | — | 渲染 |
| 5.3 | 无记忆时取首个可见 | OpenInAppMenu 的 `currentApp` | — | 渲染 |
| 6.1 | git-worktree 弹窗自动继承 | createOpenInEditorMenuFace | openInEditorMenu 服务 | 渲染 |

## 组件与接口

### host 域

#### EditorRuntime

| 字段 | 细节 |
| --- | --- |
| Intent | 内置编辑器表的唯一来源：探测本机可用编辑器，并启动指定编辑器 |
| Requirements | 1.1, 1.3, 3.4 |
| 契约 | Service |

**Responsibilities & Constraints**
- 持有内置表（本期 `{ qoder: { command: 'qoder', args: [] } }`）。
- 探测：对表中每项调可执行解析；解析成功 → 返回 `{ id, name, resolved }`；失败 → 该项不出现（空表合法）。
- 启动：校验 `editorId` 在表内且已解析 → 用 `exec.ts` 的 `launchDetached` 启动；SSH 会话直接失败。

**Dependencies**
- 入向：`routes/editors.ts`、`routes/open-editor.ts`（P0）。
- 外部：`ctx.subprocess.resolveExecutable`（P0）、`launchedThroughSsh`（P0）、`exec.ts`（P0）。

```ts
interface EditorRuntime {
  detect(): Promise<readonly BuiltinEditorStatus[]>
  launch(editorId: string, cwd: string): Promise<OpenEditorResult>
}
```

- 前置条件：`cwd` 已由路由校验为存在目录。
- 后置条件：成功 = 观察窗内未早退；失败抛 `EditorLaunchError`（携带复用错误码与 detail）。
- 不变量：探测与启动的编辑器集合一致（同一张表）。

**Implementation Notes**
- Integration：由 `src/index.ts` 装配一次，寿命 = fiber；探测不缓存（每请求现探），启动复用 `exec.ts`。
- Validation：单测覆盖已装/未装/SSH/未知 id。
- Risks：`resolveExecutable` 在 SSH 下可能不可用——探测失败按「未装」处理（fail-open）。

#### EditorsRoute

| 字段 | 细节 |
| --- | --- |
| Intent | 只读列出本机已装的内置编辑器 |
| Requirements | 1.1, 1.3 |
| 契约 | API |

**API Contract**
| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| GET | `/api/dsh-open-in-editor/editors` | 无 | `{ editors: BuiltinEditorStatus[] }` | 403 非本机、405 非 GET |

- 前置条件：loopback 请求；探测异常 → 空列表（fail-open，不 500）。
- 后置条件：响应 `cache-control: no-store`（探测结果每页现取）。

#### OpenEditorRoute

| 字段 | 细节 |
| --- | --- |
| Intent | 用内置编辑器打开指定工作区目录 |
| Requirements | 3.1, 3.2, 3.4 |
| 契约 | API |

**API Contract**
| 方法 | 端点 | 请求 | 响应 | 错误 |
| --- | --- | --- | --- | --- |
| POST | `/api/dsh-open-in-editor/open-editor` | `{ editorId, cwd }` | `{ result: OpenEditorResult }` | 403、400、500、502 |

- 校验顺序：loopback → JSON body → 两字段非空 → 目录存在 → 编辑器在表内且已解析 → 启动。
- 错误码复用：`loopback-denied` / `body-invalid` / `missing-fields` / `dir-missing` / `entry-not-found`（未知编辑器，detail.name = editorId）/ `command-not-found`（解析失败，detail.tried）/ `launch-failed`（观察窗早退或 SSH，detail.reason / exitCode / stderr）/ `spawn-failed`。

### client 域

#### BuiltinEditorsClient

| 字段 | 细节 |
| --- | --- |
| Intent | 探测缓存、合并规则与打开调用，两个菜单共用的唯一实现 |
| Requirements | 1.1–1.4, 2.1, 3.1, 5.1–5.3 |
| 契约 | State |

**Responsibilities & Constraints**
- `loadBuiltinEditors(signal)`：模块级缓存（成功才缓存、失败不缓存、并发单飞），语义照 `apps-api.ts`。
- `mergeBuiltinEditors(apps, editors)`：纯函数，返回可见 id 列表。规则：
  1. `qoder` 可用时，在 `apps` 中找到 `vscode` 下标插 `qoder`，并移除 `vscode`。
  2. `vscode` 不在 `apps` 中时，插在 `cursor` 之后。
  3. `cursor` 也不在时，插首位。
  4. `qoder` 不可用时返回 `apps` 原样（同引用即可）。
- `openBuiltinEditor(editorId, path, signal)`：POST 打开路由，非 2xx 抛带状态码与错误码的 Error。

**Implementation Notes**
- Integration：`OpenInAppMenu` 在挂载 effect 内调用探测并合并；`mount.ts` 装配时调用一次，把结果传给行组件。
- Validation：纯函数以「vscode 在 / vscode 不在 cursor 在 / 两者都不在 / qoder 未装」四组用例钉住。
- Risks：合并必须幂等（重复合并同一输入结果稳定）。

### 使用点（摘要级）

- **OpenInAppMenu**：`visible` 改由 `mergeBuiltinEditors` 输出；`currentApp` 的 `visible.find(remembered) ?? visible[0]` 已天然覆盖需求 5.2；点击 `qoder` 走 `openBuiltinEditor`，其它走官方 `openWithApp`。
- **WorkspaceMenuRows**：`app:qoder` 与 `app:vscode` 同规则；`app:vscode` 在 Qoder 可用时不渲染；新增 `copy-path` 行（图标复用既有复制图标、文案复用 `copyPath.failed`）。
- **mount.ts**：装配期取一次内置编辑器状态并传给行组件；不改变注入时序与判别式。
- **重复点击抑制**：会话头沿用既有 inFlight 门（组件内 ref，请求结束释放）；工作区行把现有的一次性 `fired` 锁改为可重置的 in-flight 门（请求结束释放，满足需求 3.5）。两处不新增共享机制，语义一致——同一时刻只允许一次打开或复制请求。
- **i18n**：新增 `app.qoder`（zh/en 成对）；其余复用既有键。

## 数据模型

```ts
type BuiltinEditorId = 'qoder'
interface BuiltinEditorStatus {
  readonly id: BuiltinEditorId
  readonly name: string
  readonly resolved: string
}
interface OpenEditorsPayload { readonly editors: readonly BuiltinEditorStatus[] }
interface OpenEditorRequest { readonly editorId: string; readonly cwd: string }
interface OpenEditorResult {
  readonly ok: true
  readonly editorId: BuiltinEditorId
  readonly resolved: string
  readonly cwd: string
}
```

- 线协议仍以字面量落地于 `shared/protocol.ts`，host/client 各编译一份（既有纪律）。
- 记忆键沿用 `dsh.open-in-editor.openInApp.lastApp`，值可为 `qoder`；读取时校验是否在可见列表内。

## 错误处理

| 场景 | host 行为 | client 行为 |
| --- | --- | --- |
| 探测失败 | 返回空表 | 当作「未装」，菜单不合并 |
| 未知编辑器 | 400 `entry-not-found` | 行内错误文案，菜单保持打开 |
| 目录不存在 | 400 `dir-missing` | 同上 |
| SSH 会话 | 502 `launch-failed`（reason=ssh-session） | 同上 |
| spawn 失败 | 500 `spawn-failed` | 同上，不写记忆 |
| 观察窗早退 | 502 `launch-failed`（含 exitCode / stderr 摘要） | 同上 |
| 剪贴板失败 | — | 行内 `copyPath.failed`，菜单保持打开 |

## 测试策略

- **单元（node）**
  - `mergeBuiltinEditors` 四组边界：vscode 在、vscode 不在且 cursor 在、两者都不在、qoder 未装。
  - `EditorRuntime.detect`：解析成功（含 resolved 路径）/ 解析失败（空表）。
  - `EditorRuntime.launch`：未知 id、SSH、观察窗早退、正常成功。
- **集成（node）**
  - `routes/editors.spec.ts`：200 空表、200 有编辑器、405、403。
  - `routes/open-editor.spec.ts`：四类 400、403、500、502（SSH 与早退各一）。
- **组件（jsdom）**
  - 会话头菜单：合并后无 vscode 行、有 qoder 行；qoder 点击走 open-editor；失败不写记忆；记忆指向被隐藏项时回落首个。
  - 工作区行菜单：`app:qoder` 行可点；`copy-path` 成功关菜单、失败行内文案。
- **i18n**：`app.qoder` 在 zh/en 对称存在（`locales.spec.ts` 键锁）。
- **E2E（手动，GUI）**：装 Qoder 机器上两菜单出现 Qoder 行且点开成功；卸载/改名的机器上保持现状；工作区行复制行复制的是被点工作区路径。
