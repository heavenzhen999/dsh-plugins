---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/verify-smoke.log
CONCLUSION: GO
---

## 宿主运行时冒烟结论（任务 7.3）

### 启动环境

- 隔离临时 `DSH_HOME`：`/tmp/dsh-oe-smoke-home.9WIrYn`（`mktemp -d` 创建；结束后已删除，未触碰真实 `~/.dsh` 与真实凭据）。
- 隔离 profile：`smoke`（`DSH_HOME=... dsh --profile smoke --from-default-profile web --dump-config` 初始化，`dsh.profile.bundles` 追加 `@heavenzhen999/dsh-open-in-editor`，profile `node_modules` 软链指向本 worktree 的 `packages/dsh-open-in-editor`）。
- 宿主入口：`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`，版本 `0.2.2-rc.5`。
- 本包版本：`@heavenzhen999/dsh-open-in-editor@0.18.0`（worktree HEAD 构建）。
- 端口：三次 boot 均 `--port 0 --no-open` 由系统分配：boot1 `63545`、boot2 `64664`、boot3 `64908`（均 127.0.0.1）。
- 隔离 profile 的 `cordis.patch.yml` 预置了旧配置键 `showWorkspaceEditorRows: false`，用于旧配置项交互核对。
- 未使用替代服务器；三次均为真实宿主 `dsh web` 运行时。

### 构建结果

- `pnpm -C packages/dsh-open-in-editor build`：`BUILD_RC=0`（tsc + tsdown 产出 `lib/index.js`、`lib/client.js` 与映射）。
- 日志：`task-back/verify-smoke.log` 第 1–46 行。

### 装载证据

- boot1/boot2/boot3 启动日志均只打印 `dsh web: http://127.0.0.1:<port>/?token=…`，无 `did not activate` / `failed to import` 降级告警。
- 真实 HTTP 请求均命中本包路由并返回 `200`，启动日志无异常输出。
- 真实浏览器（chrome-devtools，隔离宿主页面）加载 UI：资源请求包含 `…/@heavenzhen999/dsh-open-in-editor/client.js…`，页面正常渲染为 DeepSeek Harness；`performance` 资源列表中无 `/api/dsh-open-in-editor/icon/` 请求。
- 运行时 `POST /api/settings/describe`（RPC）返回命名空间 `heavenzhen999-dsh-open-in-editor`，`schema` 仅含两个布尔字段 `showMenuItems`、`showWorkspaceMenu`（默认均 `true`），无 `showWorkspaceEditorRows`。

### 列表请求实测摘要

- `GET /api/dsh-open-in-editor/editors` → `200`，`content-type: application/json; charset=utf-8`，`cache-control: no-store`。
- 数量：5 项（本机实际已装）；顺序：`finder, vscode, github, ghostty, terminal`（与 35 项名册顺序一致；`terminal` 与 `ghostty` 同时出现，未合并）。
- 条目字段均恰为 `id, name, resolved, default, icon`；`default` 均为布尔，初始全部 `false`（无记录时不回退第一条）。
- `icon`：5 项均为内联 data URI（`data:image/png;base64,...`，长度约 8.6k–27.9k 字符）；格式与条目数见日志。

### 图标失败回落

- boot3 将 `HOME` 指向隔离临时目录并放置无 `Info.plist`/`Resources` 的 `~/Applications/Sublime Text.app`；列表请求返回 `200`。
- 该条目 `{id:"sublimetext", name:"sublimetext", resolved:"/tmp/dsh-oe-fake-home.ZGCrXD/Applications/Sublime Text.app", default:false, icon:null}`；其余已装应用仍为正常 data URI 图标，无 5xx、无 `console.error`。图标失败回落为 `icon: null` 已在真实宿主路径验证。

### 旧图标路由与旧配置项核对

- 旧图标路由：未带宿主认证 cookie 请求 `/api/dsh-open-in-editor/icon/vscode`、`/finder` 返回宿主认证层 `401 unauthorized`（非本包处理）；带认证 cookie 请求返回 `404 not found`，与 `/api/nonexistent` 一致；`POST /api/dsh-open-in-editor/editors` 返回 `405`（`allow: GET`）；跨站 Origin/Sec-Fetch-Site 请求返回 `403 {"error":{"code":"loopback-denied"}}`。
- 旧配置项交互：profile 预置 `showWorkspaceEditorRows: false` 下宿主正常启动、列表路由正常返回全部条目；运行时设置 schema/value 只出现 `showMenuItems` 与 `showWorkspaceMenu`（见上），旧键被忽略且不影响加载。
- 客户端资源无旧图标路由请求（`oldIconRouteRequests: []`）。

### 成功打开与重启后默认项保持

- boot1 实际发送 `POST /api/dsh-open-in-editor/open-editor`（`{editorId:"finder", cwd:"<隔离临时目录>/open-target"}`）→ `200`，响应 `{"result":{"ok":true,"editorId":"finder","resolved":"/System/Library/CoreServices/Finder.app","cwd":"…/open-target"}}`；真实宿主拉起了本机 Finder（重定向打开该临时目录，产生一个 Finder 窗口副作用）。
- 紧接着 `GET /editors`：`defaults: ["finder"]`，其余为 `false`。
- 持久化落盘在隔离 `DSH_HOME/storages/open_in_editor.json`：`{"unit":{"name":"open_in_editor","version":1},"global":null,"tables":{"state":{"current":{"lastEditorId":"finder"}}}}`。
- 结束 boot1 宿主进程后以同一隔离 `DSH_HOME` 重启（boot2，新端口 `64664`）；重启后 `GET /editors` 仍返回 5 项且 `defaults: ["finder"]`（准确命中该 `editorId`，其余 `false`），可证明默认项由列表在重启后呈现。

### 失败 / 未验证项清单

- 失败项：无。
- 7.3 冒烟所需项：全部已执行并取得证据，结论 `GO`，无 `MANUAL_VERIFY_REQUIRED` 缺件。
- 未在本次运行时冒烟中逐屏驱动（不属 7.3 冒烟判据，由既有包级测试覆盖，不阻断本结论）：菜单行内线稿/通用兜底图形的视觉渲染、工作区「⋯」菜单与跨插件复用菜单的点击交互、登录/会话菜单完整人工操作。另：隔离环境中未登录账号，未进行模型调用/登录流程，仅加载本地 Web 运行时做数据面与配置面冒烟。

### 证据路径

- 完整命令与输出日志：`task-back/verify-smoke.log`（含环境记录、构建、profile 初始化、dump-config、三次启动、列表/路由/设置/打开/重启响应摘要、清理记录；token 与 cookie 已脱敏）。
- 本报告：`.kiro/specs/20261219-open-in-editor-flat-catalog/task-back/verify-smoke.md`。
- 说明：隔离临时目录 `/tmp/dsh-oe-smoke-home.9WIrYn` 与 `/tmp/dsh-oe-fake-home.ZGCrXD` 已在结束时删除。
