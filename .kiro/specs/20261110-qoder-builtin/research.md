# 调研与设计决策

## 概要

- **功能**：`20261110-qoder-builtin`
- **调研范围**：扩展（既有插件新增内置编辑器 Qoder + 两个菜单对齐）
- **关键发现**：
  - 官方名册不可写入：`OPEN_IN_APP_CATALOG` 是编译期常量，host 无任何第三方注入 API。
  - 官方 `POST /open-in-app/open` 不接受未注册 app，Qoder 启动必须走本包通道。
  - 本包已有可复用的探测与启动积木：`ctx.subprocess.resolveExecutable`、`exec.ts` 的 detached 启动与观察窗、`command.ts` 的 SSH 判定与 9 错误码；两菜单共用 `apps-api.ts` / `app-labels.ts`，合并层应放在 `client/menu`。

## 调研日志

### 官方 open-in-app 的扩展面

- **背景**：需求 1 要求把 Qoder「内嵌到 VSCode 识别的数组中」。
- **参考来源**：DSH checkout `packages/host/open-in-app/src/catalog.ts`、`index.ts`；`packages/client/ui-open-in-app/src/client/index.ts`；该包 README 的 Known Limitations。
- **发现**：catalog 为编译期常量（34 项、9 种 locator）；三条路由只认 catalog；host 未暴露任何服务或注册 API；README 明示「扩展须同改表与前端字典」。
- **影响**：排除「写入官方名册」，改为本包 host 探测 + client 合并；Qoder 图标无法从官方路由获得。

### 本包探测与启动的既有能力

- **背景**：Qoder 启动需要可执行解析、观察窗与 SSH 语义。
- **参考来源**：`src/behaviors/core/command.ts`、`src/behaviors/core/exec.ts`、`src/index.ts`（`inject = ['webServer','subprocess','commands']`）。
- **发现**：`resolveExecutable` 经 `ctx.subprocess` 注入（`command.ts` 已有 fail-open 包装）；`exec.ts` 已有 detached + `scrubbedParentEnv` + 1200ms 观察窗；`command.ts` 有 `launchedThroughSsh` 判定与 9 码 → HTTP 映射。
- **影响**：open-editor 路由复用同一启动层与错误码，不新增错误码。

### HTTP 路由形态

- **背景**：需要新增一条 GET 探测路由，与既有 POST /run 并存。
- **参考来源**：`packages/dsh-git-worktree/src/routes/lookup.ts`；`@heavenzhen999/dsh-plugin-shared` 的 `host/http.ts`、`host/loopback.ts`。
- **发现**：`WebRoute` 形状为 `{ kind: 'exact', path, handler }`；shared 提供 `readJsonBody` / `writeJson` / `isLoopbackRequest`；GET 先例用 405 + `allow` 头。
- **影响**：editors 路由照此形态；open-editor 照 run 路由的「loopback → body → 字段 → dirExists」校验序列。

### 两个菜单的结构与共用面

- **背景**：Qoder 行与复制行要同时出现在两个菜单。
- **参考来源**：`src/client/components/menu/open-in-app-menu.tsx`、`src/client/components/workspace-menu/rows.tsx`、`src/client/components/workspace-menu/mount.ts`。
- **发现**：会话头菜单自带复制行；工作区行菜单条目来自 `workspaceMenuItems`（`app:` / `cmd:` 前缀），复制行不存在；两处共用 `apps-api.ts` 与 `app-labels.ts`。
- **影响**：合并纯函数放 `client/menu/builtin-editors.ts`，两处共用；工作区行复制行是新增行类型，需要 `mount.ts` 把复制动作与翻译座传进行组件。

### 测试布局

- **参考来源**：`tests/routes/run.spec.ts`、`tests/client/components/menu/*.spec.tsx`、`tests/behaviors/command-core.spec.ts`。
- **发现**：路由一文件一 spec；client 组件用 jsdom 切换；纯逻辑走 node 环境。
- **影响**：新增四个 spec（见 design 的 Testing Strategy），并在既有菜单 spec 内补用例。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 排查与启动各一条独立路由 | host 探测路由 + host 启动路由 + client 合并纯函数 | app 行语义完整、错误码统一、两菜单共用 | 新增两条路由 | 已选定 |
| 只加探测，启动复用 /run | 把 Qoder 物化为内置命令条目 | 少一条路由 | app 行内核是命令，语义混层；条目不可删的边界要额外解释 | 否决 |
| client 静态声明 | 不探测，写死 Qoder 行 | 改动最小 | 未装 Qoder 也会显示，违反需求 1.3 | 否决 |

## 设计决策

### 决策：探测判据为 PATH 上的 `qoder`

- **背景**：需求 1.1 需要「本机存在可执行的 qoder 命令」的判定。
- **考虑过的备选**：app bundle 探测；两者任一。
- **选定的做法**：`ctx.subprocess.resolveExecutable('qoder')`，成功即「可用」，失败即「未装」。
- **理由**：与本包既有的命令解析同一通道；本机 `/usr/local/bin/qoder` 实测存在；不引入新的探测依赖。
- **取舍**：只装 GUI app 而未安装 CLI 的机器判为未装（Qoder 安装自带 CLI，此风险低）。
- **后续事项**：测试用注入的 resolve 替身覆盖成功/失败两条。

### 决策：启动走独立路由而非复用 /run

- **背景**：官方 `/open-in-app/open` 只认 catalog id。
- **选定的做法**：新增 `POST /api/dsh-open-in-editor/open-editor`，内部复用 `EditorRuntime.launch`（`exec.ts`）。
- **理由**：Qoder 行与官方 app 行在错误码、观察窗、SSH 语义上完全一致；不与自定义命令的配置面耦合。
- **取舍**：多一条路由与一组类型的维护成本。

### 决策：合并层是 client 侧纯函数

- **背景**：两个菜单都要合并结果，且「vscode 位置」是呈现规则。
- **选定的做法**：`mergeBuiltinEditors(apps, editors)` 纯函数；probe 结果模块级缓存（成功才缓存，失败可重试），模式照 `apps-api.ts`。
- **理由**：呈现规则属于 client；两菜单共用同一函数与同一缓存，行为不会分叉。

### 决策：不新增错误码

- **背景**：open-editor 需要表达「编辑器未知」「SSH 拒绝」等失败。
- **选定的做法**：复用现有 9 码——未知编辑器 → `entry-not-found`；SSH → `launch-failed`（detail.reason = `ssh-session`）；解析失败 → `command-not-found`；其余沿用 run 的映射。
- **理由**：client 的错误映射与 i18n 九键无需扩面，避免第二个版本的错误语义。

### 决策：vscode 行的隐藏只在可见层

- **背景**：需求 1.2 要求 Qoder 替代 vscode。
- **选定的做法**：合并函数输出「可见 id 列表」，vscode 只在 Qoder 可用时被移除；`workspaceMenuItems` 的 `app:vscode` 若配置了，渲染时同样被跳过。
- **理由**：不修改官方名册与配置，只影响呈现。

### 决策：工作区行复制行是新增行类型

- **选定的做法**：`rows.tsx` 增加 `copy-path` 行（`role=menuitem`），点击 `writeClipboard(workspace.path)`，成功 `onClose()`、失败行内 `rowError`。
- **理由**：与会话头复制行同语义、不同落点；复用既有 `copyPath.failed` 文案键。

## 风险与缓解

- **官方名册漂移**（新增/改名的 app id 导致键表不一致）— 既有 `app-labels.spec.ts` 钉住 34 项，新增 qoder 后测试同时钉住 35 项。
- **Qoder 图标 404** — 行组件走既有 `FallbackIcon` / 通用 SVG，不阻塞渲染。
- **探测缓存陈旧**（运行中安装 Qoder 不出现）— 成功结果只缓存一页；失败不缓存，重开菜单可重试；完整生效需刷新页面，登记为已知限制。
- **工作区行 Qoder 行默认不出现** — 该菜单条目由 `workspaceMenuItems` 配置驱动，`app:qoder` 与 `app:vscode` 同规则；design 已按此精确语义覆盖需求 2.2。
- **SSH 场景误启动** — 路由内用 `launchedThroughSsh` 拒绝，避免远程会话在宿主本地拉起 GUI。

## 参考资料

- `packages/dsh-open-in-editor/src/behaviors/core/command.ts` — 9 错误码、SSH 判定、resolve 包装。
- `packages/dsh-open-in-editor/src/behaviors/core/exec.ts` — detached 启动与观察窗。
- `packages/dsh-open-in-editor/src/client/components/menu/apps-api.ts` — 探测缓存与 fail-open 模式。
- `packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.tsx` — 注入行形状与 `app:` / `cmd:` 分流。
