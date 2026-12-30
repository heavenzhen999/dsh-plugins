# 内部契约：dsh-open-in-editor

> 定位：在编辑器中打开插件 `dsh-open-in-editor` 的内部实现与契约细节——`/host` 路由与错误面、编辑器名册与三平台定位/启动、图标提取与内联、最近打开项持久化领域、配置内部契约、菜单/槽位/默认态与跨插件服务面、配置页注册与字段面、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 `/host` 路由与错误面

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；本包不注册斜杠命令与模型工具（是否暴露为模型工具：**否**）。

本包 host 半区经 `ctx.webServer.register(route)` 注册两条路由，路径常量只在 `src/shared/protocol.ts` 的 `OPEN_IN_EDITOR_API` 写一份。组合根 `src/host/index.ts` 在 `ctx.effect` 内注册一次、卸载时释放：路由随插件生命周期常驻，不按菜单开关摘挂，也不监听
`loader/volatile-update` 重判——设置卡探测已安装软件不依赖菜单开关，三个开关全关时 `GET /editors` 仍需可用。

| 方法 / 路径                                | 作用                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `GET /api/dsh-open-in-editor/editors`      | 只读返回本机已解析到的编辑器（未装项不出现，空表合法），条目含 `default` 与内联 `icon` |
| `POST /api/dsh-open-in-editor/open-editor` | 校验并启动指定编辑器打开指定目录；启动成功后记录最近成功打开的 editor id               |

- **安全栅栏**：两条路由只接受**本部署自己的权威**——`Host` 为回环主机名（`localhost` / 127/8 / `[::1]`）或本端 socket 的监听地址（`--host 192.168.31.181` 这类内网 bind 即命中），再叠加浏览器同源标记（`sec-fetch-site` 非 `cross-site`、`Origin` 与 `Host` 同源；
  `X-Forwarded-For` 不可信）；其余来源返回 403 `loopback-denied`——因为打开路由会在本机 spawn 外部进程并访问文件系统。
- **错误信封**：失败一律返回 `{ error: { code, detail? } }`（8 个稳定码），失败响应带 `cache-control: no-store`。`editors` 只读端点只接受 `GET`（`GET_GUARD`），405 为裸状态码 + `allow: GET` 头、不带信封；`open-editor` 只走信任围栏（`ROUTE_GUARD`）。
  远端（SSH）会话拒绝本地启动（`launch-failed`，`detail.reason = 'ssh-session'`）。独立图标路由 `GET /api/dsh-open-in-editor/icon/<id>` 已退役，路由清单只保留 `editors` → `openEditor` 两条。
- **是否暴露为模型工具**：**否**。

| 错误码              | HTTP | 触发                                                                                        |
| ------------------- | ---- | ------------------------------------------------------------------------------------------- |
| `loopback-denied`   | 403  | `Host` 非本部署权威                                                                         |
| `body-invalid`      | 400  | 请求体非 JSON 对象（空 body / 超限 / 非对象）                                               |
| `missing-fields`    | 400  | `editorId` / `cwd` 缺失或不是非空字符串                                                     |
| `dir-missing`       | 400  | `cwd` 目录不存在（`detail.cwd`）                                                            |
| `entry-not-found`   | 400  | `editorId` 未命中名册（`detail.name`）                                                      |
| `command-not-found` | 400  | 可执行文件解析全败（`detail.tried`）                                                        |
| `spawn-failed`      | 500  | spawn / 解析抛出异常（`detail.reason`）                                                     |
| `launch-failed`     | 502  | 观察窗内非零退出（`detail.exitCode` / `stderr`）或 SSH 远程会话（`reason = 'ssh-session'`） |

路由行为：

- `GET /editors`：每请求现探（探测不缓存），探测异常归一为空表 200（fail-open）；成功载荷 `{ editors }`（无 `result` 外层包装，空表合法），条目 `{ id, name, resolved, default, icon }`，其中 `name` 恒等于 `id`，`resolved` 为已解析启动目标（macOS 为命中的应用包路径，
  其余平台为可执行文件绝对路径），`default` 仅在服务端最近成功打开记录命中本条且该条出现在本次列表时为 `true`、其余为 `false`，`icon` 为 PNG/SVG base64 data URI 或 `null`。响应带 `cache-control: no-store`。
- `POST /open-editor`：请求体经有界对象解析，非对象 / 非 JSON / 空 body / 超限 → `body-invalid`；`editorId` / `cwd` 均须非空字符串（多余键静默忽略）；`cwd` 须存在目录；交给 `editorRuntime.launch(editorId, cwd)` 后成功先 best-effort
  写入最近打开项（忽略布尔结果与写入异常，不影响响应），再回 `{ result: { ok: true, editorId, resolved, cwd } }`，失败按错误码表映射；非契约异常兜底为 `spawn-failed`。
- **最近成功打开项持久化领域**：`src/host/behaviors/last-opened-store.ts` 声明 `storageDomain` 领域 `open_in_editor`（版本 1，单表 `state`，单键 `current`，记录 `{ lastEditorId: string }`，zod `string().min(1)`）；
  `makeLastOpenedStore` 在首次读/写时惰性读取 `ctx.get('storageDomain')` 并 `open` 句柄后缓存，`read()` 返回 editor id 或 `null`、`write(editorId)` 返回是否写入成功、`close()` 幂等；服务缺席或打开/读/写失败分别降级为 `null`/`false`，不 reject、不写
  `console.error`，打开失败不缓存永久失败；组合根只创建一次并在 `ctx.effect` 注册关闭 disposer。

## 2 编辑器名册、三平台定位与启动

- **名册唯一真源**：`src/shared/editor-catalog.ts` 是 host 与 client 共用的唯一名册；`EDITOR_ORDER` 冻结 35 项——前 34 项与官方 `dsh-open-in-app` 的 34 项在条目与顺序上完全一致（含泛化 `terminal`，且 `cursor` 排在 `vscode` 之前），仅末位追加本包的 `qoder`；
  `PATH_TOKEN = '{path}'`、每项 `args` argv 模板与每平台定位链（`darwin` / `win32` / `linux`）都在此声明。host 的定位/启动与 client 的菜单渲染共用同一份名册，不存在第二份名单。
- **无分组、无组内去重**：名册项不携带分组元数据，没有 `EditorGroup` / `groupOf` / `TERMINAL_FAMILY` 或客户端可见行模块；两处菜单与经本包菜单服务复用的菜单都直接按名册顺序渲染最终列表，同一编辑器族或终端族同时安装多个应用时各显示一行。`qoder` 无单独设置开关，是否出现只由已装判定决定。
- **定位链（链内首命中即赢）**：
  - macOS 优先应用包——凡声明应用的项只看应用根下该 bundle 是否存在（系统级 `/Applications` 先于用户级 `~/Applications`），`finder` 的根在 `/System/Library/CoreServices`，`xcode` 读 `xcode-select -p`（超时 3000ms）并要求该目录以 `.app` 结尾（为
    `/Library/Developer/CommandLineTools` 时 Xcode 不出行）；`terminal` 只声明 `darwin` 的 `fixed` 定位器（固定 bundle 路径 `/System/Applications/Utilities/Terminal.app`，不依赖文件系统即命中），其他平台无声明项、不出现该行；
  - Windows 依次试注册表 App Paths、卸载记录的安装目录、固定路径，最后命令名兜底；
  - Linux 依次试桌面启动项（`*.desktop` 的 `Exec`）、固定目录扫描，最后命令名兜底。
  - 链上单环失败只丢该环，整链落空即该行不出行（视为未装）。判定与启动同源：命中应用包时由系统解析该包启动（macOS 为 `open -a <bundle>`），命中可执行文件或桌面启动项时直接执行其自身路径，不再二次按命令名解析。
- **启动与错误映射**：`src/host/behaviors/editors.ts` 装配 `EditorRuntime`（`detect` / `launch` / `iconSourceOf`），`locator.ts` 执行逐平台定位链（`attempt` 含 `fixed` 分支：直接返回 `{ kind: 'bundle', path: locator.bundlePath }`，
  `labelOf` 返回该路径），`exec.ts` 负责分离启动（`launchDetached`）与 ENOENT 判定，`desktop-entries.ts` / `windows-registry.ts` / `platform.ts` 承载 `.desktop`、注册表与平台判定。`launch` 先查名册（未知 id → `entry-not-found`），SSH
  会话先于任何解析返回 `launch-failed`（`reason: 'ssh-session'`），定位全败 → `command-not-found`（`detail.tried`），启动观察结局映射 `launch-failed` / `command-not-found` / `spawn-failed`。外部进程启动方式与安全模型见 README「安全模型」节。`{path}`
  只在名册声明的 argv 模板内展开（`expandTemplate`），可执行文件本身不支持占位符；启动成功判定 = 观察窗内未非零退出，长命编辑器进程无结果上报。`xcode-select` 查询超时 3000ms，带输出子进程缺省超时 10000ms、stdout 上限 8 MiB。

## 3 图标提取与内联

- 列表响应在每个条目 `icon` 字段内联应用自身图标的 data URI（`data:<contentType>;base64,<...>`，`contentType` 限 `image/png` / `image/svg+xml`）；客户端 `EditorIcon` 接收 `icon?: string | null`，非空字符串先渲染 `<img src={icon}>`，缺失、
  空串或加载失败回落随包线稿 `iconOf(id)`；客户端不为图标发起独立请求，`editors-api` 不再拼装图标地址。host 在运行期按命中来源分平台取图：`IconSource` 三形态 `app-bundle` / `executable` / `desktop`，来源类型与平台取图链不匹配即不可得。
- macOS：`src/host/behaviors/icons.ts` 读 `Info.plist` 的 `CFBundleIconFile`（`plutil -convert json`，缺失则取 `Contents/Resources/*.icns` 首个）再由 `sips -s format png -Z 128` 转 128px PNG，读回后校验 PNG 魔数。
- Windows：`PowerShell` 的 `[System.Drawing.Icon]::ExtractAssociatedIcon` 转存 PNG 再读回校验 PNG 魔数。
- Linux：读桌面启动项的 `Icon=`，绝对路径直读该文件、否则按 XDG 图标主题目录 `icons/hicolor/<size>/apps/` 按档位顺序 `128x128` → `256x256` → `64x64` → `48x48` → `32x32` → `512x512` → `scalable` 取首个命中（同档位 `png` 先于 `svg`）；PNG / SVG
  原样返回不转格式（按实际字节判定媒体类型）。
- 子进程单次超时 5000ms、stdout 上限 1 MiB；临时目录前缀 `dsh-open-in-editor-icon-`，提取结束即删；任何定位 / 读盘 / 临时目录 / 子进程异常都归一为 `null`；路由对每个已探测条目并行 `iconStore.load(id)` 并逐项 catch，失败条目 `icon` 为 `null`（不返回 5xx）。
- 缓存：`makeIconStore` 按 id 缓存提取 promise（成功与失败都缓存；同一进程内不再重试：应用重装或换图标需重启 dsh web 才重新提取），缓存寿命随 fiber，路由重挂不重建。
- 取不到图像（来源缺失、来源类型与取图链不匹配、包内无可用图形、提取超时或非零退出）或 `icon` 为 `null`/空串、加载失败时，回落该 id 的随包线稿 `iconOf(id)`（名册外 id 回落通用兜底图形）。失败不隐藏节点：界面上始终是一个可见图标，不出现空框，也不写 `console.error`。随包只带名册 35 项线稿与一张通用兜底图形；各行图形与官方
  `open-in-app` 不保证逐项一致。工作区菜单的动作 `icon` 为 `{ key: editorMenuIconKey(id, entry.default ? 'default' : 'regular'), ...(entry.icon === null ? {} : { src: entry.icon }) }`，`context-menu-register.ts` 把宿主注入的
  `icon?.src` 传给 `EditorMenuIcon`；会话菜单贡献的编辑器子项使用同一图标 key 与 `src` 规则。

## 4 配置内部契约

- **schema 与默认值真源**：`src/host/behaviors/config.ts` 的 `Config` 为四键 schema（三个布尔 `showMenuItems` / `showWorkspaceMenu` / `showCopyDirectory` 与数组 `editorPreferences`，逐键加 `.default(CONFIG_DEFAULTS.<键>)` 与 `.volatile()`，偏好条目 `{ id, visible }` 两字段各带默认值）；
  默认值唯一真源是 `src/shared/config.ts` 的 `CONFIG_DEFAULTS`（三个布尔全 `true`、`editorPreferences` 为空数组）与 `ConfigValues`，schema、设置卡与字段表均指向它，无第二份默认值常量。`src/host/behaviors/config.ts`
  只服务进程侧面，禁止被 `src/client/**` 任何形式引用（含 `import type`）。
- **根导出与命名空间**：`src/host/index.ts` 从模块根再导出 `Config`（loader 从模块根导出读 `Config`，官方 `dsh-settings` 由此投影 volatile 字段派生设置表单；命名空间 = profile 条目 id `heavenzhen999-dsh-open-in-editor`，见 `cordis.patch.yml` 插入行 `id:`）；
  `inject = ['webServer', 'subprocess']`；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`。client 侧命名空间常量 `NS = 'heavenzhen999-dsh-open-in-editor'`（`src/client/i18n/index.ts`，与 `cordis.patch.yml` 条目 `id:` 同值）；host 与 client 各持命名空间字面量，手工 lockstep。
- **旧键残留**：已下线的旧键（`customCommands` / `workspaceMenuItems` / `showFileManagerMenu` / `editor` / `customCommand` / `showCopyPath` / `showWorkspaceEditorRows`）已从 schema 删除；schemastery 非 strict
  会**静默忽略**这些残留键（无副作用，不提供迁移代码）。`Config` 拒绝非法类型值（如 `showMenuItems: "yes"` 抛错）。
- **读取面与 volatile 语义**：四键均为 `.volatile()` 字段（写入只派发事件，不重跑 `apply`）。host 路由不按 volatile 重判、进程侧不读配置；client 侧 `src/client/components/menu/register.ts` 提供
  `readShowMenuItems`、`readWorkspaceMenuConfig`、`readShowCopyDirectory`、`readEditorPreferences` 与 `settingsObservableSource`，菜单 `resolve` 与设置卡各自以设置 scope 快照现取现值：`undefined` / 非 `ready` / 字段缺失或非法形状按默认值处理（布尔 `true`、偏好空数组），
  **仅显式 `false` 关闭**；偏好数组只收 `{ id: string, visible: boolean }` 条目，非法条目忽略，重复 id 以首次出现为准。

## 5 菜单、跨插件服务、国际化与路径解析内部契约

- **共用动作构造器**：`src/client/components/menu/editor-actions.ts` 的 `buildEditorMenuActions(deps, options)` 收敛三个目标的动作序列「父项（可选）→ 顶层复制行（可选）」：父项 `id: 'openWith'`、`label` 取 `menu.toggle`
  （「在应用中打开 / Open in」）、图标 `OPEN_WITH_MENU_ICON_KEY`，仅在打开入口开启且存在可见编辑器时产出，`children` 为按生效顺序排列的可见编辑器子项 `id: 'editor:<editorId>'`；复制行 `id: 'copy-path'`、`label` 取 `menu.item.copyPath`，
  只在 `showCopyDirectory` 开启时产出且不进子菜单；分隔线由调用方传入 `{ parent, copy }` 布尔，首行标记只施加一次（父项缺席时由首项复制行承接），不产生重复分隔线。编辑器子项标签由 `labelOf` 决定（会话目标用应用名，工作区目标用「在 {name} 中打开」），
  图标按默认态取 `editorMenuIconKey(id, 'default' | 'regular')` 并带内联 `icon.src`；打开失败经 `contextMenus.notify(openEditorFailureText(cause, t))` 提示，复制失败抛携带 `copyPath.failed` 文案的 `Error` 供动作 `failureLabel` 展示，`inFlight` 按编辑器 id 去重并发点击。
- **偏好解析**：`src/shared/editor-preferences.ts` 的 `resolveEditorPreferences(installedIds, preferences)` 是菜单与设置卡共用的纯函数：偏好中的已安装项按其顺序返回，未写入偏好的已安装项按名册顺序追加且 `visible: true`，
  未安装或名册外 id 忽略，重复 id 取首次出现；不修改输入数组。
- **会话菜单贡献**：`src/client/components/menu/session-menu-contribution.ts` 经宿主 `ctx.contextMenus` 在 `session`（会话行/标题菜单）与 `sessionHeader`（会话头「更多」菜单）两个目标注册同一贡献（`id: 'dsh-open-in-editor.openWith'`、`order: 500`，与官方打开插件同级）。
  `resolve` 先按会话 id 经 `resolveWorkspacePath` 解析路径（显式 `path` → worktree 归属 → 会话 cwd；取不到返回 `[]`），再读设置面 `{ openEntry, copyEntry, preferences }` 与已装探测结果交给 `buildEditorMenuActions`；两个目标的分隔线口径为 `session` `{ parent: false, copy: true }`
  与 `sessionHeader` `{ parent: true, copy: true }`。打开入口关闭时不探测已装编辑器、只产出复制行；这两个开关都关闭时贡献不注册。`observe` 返回 locale 源、会话列表源与设置快照源；注销函数幂等并同时回收两个目标，注销后 `resolve` 返回空；中止以 `AbortError` 拒绝、不产出动作。
- **贡献挂载与设置观察**：会话双目标贡献在 `showMenuItems` 或 `showCopyDirectory` 任一开启时挂载，两者都关闭时注销；工作区贡献在 `showWorkspaceMenu` 或 `showCopyDirectory` 任一开启时挂载。`src/client/index.ts` 只在相关开关值改变时先注销旧注册再按新状态重挂，
  并把设置快照适配为 `settingsSource` 传入贡献，使开关或偏好变化在下次解析即生效；设置卡在早退之前注册，三个开关全关时仍可访问并可重新开启任一开关。
- **与官方 `open-in-app` 共存**：`cordis.patch.yml` 只含自身插件插入行，本包运行时不读取、不修改官方插件的启用状态，也不写入其停用配置；两者同时启用时官方与本包的会话打开入口在会话头「更多」菜单与会话行/标题菜单中同时出现、互不覆盖，官方的文件树、文档预览、交付物打开按钮与快捷键保持可用；只想显示本包入口时由用户在宿主插件列表手动停用官方 `open-in-app` 插件；历史 profile 已物化的官方停用行（`ui-open-in-app` 的 `disabled: true`）不会被本包自动清理，需重新应用本包补丁或在插件列表手动重新启用官方插件（详见包 README 与 limits 文档）。
- **默认态**：默认编辑器由服务端持久化记录决定，列表条目自带 `default` 布尔标记；会话菜单贡献与工作区菜单贡献的编辑器子项按条目 `default` 选择普通/默认图标变体（不回落把第一条标为默认）。打开成功后用 `openEditor`
  返回值替换本地状态（缓存中所有条目的 `default` 同时重写为仅本次 `editorId` 命中）；打开失败不改记录、经宿主提示可重试；跨插件复用组件 `OpenInAppMenu` 的打开失败保持菜单打开并在组件内行内提示、复制目录成功关菜单、失败行内提示并保持打开。已无浏览器本地记忆写入。
- **工作区菜单贡献**：`src/client/components/menu/workspace-menu-contribution.ts` 经宿主 `ctx.contextMenus` 注册 `workspace` 贡献（`order: 400`），把编辑器行折叠进父项、把复制行留在顶层：`resolve` 读 `{ showWorkspaceMenu, showCopyDirectory, editorPreferences }`，
  直接使用目标工作区条目的 `path`（不做会话路径解析），分隔线口径 `{ parent: true, copy: true }`（插件首行一条，父项与复制行同时在场时复制行前再一条）。贡献缺席或宿主不提供上下文菜单服务时 fail-open（不报错、不注入 DOM）；服务晚于本插件就绪时由子 fiber 等待后补挂；
  动作失败经宿主 `contextMenus.notify` 或动作 `failureLabel` 呈现，见 limits 文档。
- **跨插件复用**：client cordis service `openInEditorMenu` 只暴露 `{ OpenInAppMenu }` 组件（服务面形状 `OpenInEditorMenuFace` 冻结，见 `src/client/components/menu/service.ts`）；`ctx.effect` 内 `ctx.provide` 在早退之前注册，宿主裁剪
  `ui-settings` 时服务仍在。包装层 `createOpenInEditorMenuFace(ctx.locale)` 只持 locale 坐席、不再接收设置 scope（跨插件只传四 props 时编辑器名仍由本包字典解析）；跨插件 props 四字段 `path` / `sessionId` / `showCopyPath` / `onError`，`showCopyPath`
  缺省 `true`（消费方如 `dsh-git-worktree` 弹窗的行内打开菜单不传时同样带复制目录行），已无 `editorRows` 隐藏应用行的行为。
- **国际化与错误码映射**：`src/client/i18n/index.ts` 字典（`NS = 'heavenzhen999-dsh-open-in-editor'`，zh / en key 集对称，`KEY` 为键字面量真源，编译期 `satisfies Record<OpenInEditorKey, string>` 锁键集），经 shared
  `registerPluginLocale(ctx.locale, NS, { zh, en })` 注册、组件 `t()` 渲染。host 只返回**稳定错误码**（信封 `{ error: { code, detail? } }`，8 码），文案由 client 按当前语言映射插值（`openErrorMessage`）——wire 上不出现整串文案；字典含 8
  个错误码对应文案键与未知码兜底键。
- **工作区路径解析**：`src/client/behaviors/session-path.ts` 的 `resolveWorkspacePath({ path, sessionId })` 优先级 `path`（行级显式路径，最高优先、不查表）→ 注入的 worktree 命中（`worktreeSessionLookup` 服务 `pathOf(sessionId)`，对端缺席 /
  抛错 / 非 string / 空串视为未命中）→ 会话 cwd（注入 `sessionCwd` 优先，否则模块内注册表）→ `null`；恒 resolve 不 reject、不报错、不 `console.error`（fail-open）。组合根在 `apply` 期把
  `lookupWorktreePath`（`ctx.get('worktreeSessionLookup')` 的 `pathOf`）与 `sessionCwd`（`sessionList?.getSnapshot()?.byId?.[sessionId]?.cwd`，`sessionList` 为结构化判空后的会话列表源）经 `setWorkspacePathDeps` 一次安装（旧 disposer 晚到不清新 deps）；`sessionCwd` 注入存在时以它为会话 cwd 唯一来源（`readSessionCwd` 不回读模块内注册表），未安装 deps 或未提供
  `sessionCwd` 时回落模块内注册表；`setSessionCwd` 保留为模块内兜底（进程内、无持久化、只增不减）。组合根以结构化判空适配 `sessions.list`（需 `getSnapshot` / `subscribe`）：形状不全时 `sessionList` 为 `undefined`，仍注入恒返回 `undefined` 的 `sessionCwd` 回调且不传 `sessionsSource`（observe 仅含 locale 源）；此时会话菜单路径只有 worktree 命中可用、否则为 `null`，菜单仍可注册、贡献返回空数组、不注入空菜单。

## 6 配置页注册与字段面

- 配置页注册走 shared 的 `registerBundleConfigPage`（`src/client/components/settings/register.ts`；跨包槽契约见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）：`packageName = '@heavenzhen999/dsh-open-in-editor'`（槽 key 逐字取包名）、
  `namespace = NS`、`fields = FIELDS`、`card = SettingsCard`；注册项不带 `order`，卡序由宿主决定，配置按本包 profile 条目 id 取数。整包配置成一页、一张卡，卡只渲染自有字段面；卡头、版本行与保存行由宿主承担，包内不自渲染，也不依赖官方 `PluginCard`
  的卡壳几何与共享 `dsh-plugin-shared-*` chrome 类。
- 字段表 `src/client/components/settings/fields.ts`：`BOOLEAN_FIELDS` 为三个布尔（`showMenuItems` / `showWorkspaceMenu` / `showCopyDirectory`，键序即屏序；设置显示名分别为「会话菜单打开入口」/「工作区菜单打开入口」/「复制目录行」，
  英文为 `Session menu open entry` / `Workspace menu open entry` / `Copy directory row`），逐项带 `labelKey` / `hintKey` / `defaultValue`（默认值取 `CONFIG_DEFAULTS`）；注册进槽的 `FIELDS` 是该三行加隐藏草稿标记字段
  `EDITOR_PREFERENCES_DRAFT_FIELD`（`kind: 'number'`、范围 0–1，只表达「表格有草稿」，不承载配置值）。
- 设置卡 `src/client/components/settings/settings-card.tsx` 用 shared `SettingsFieldRow` 渲染三行布尔字段（标签在控件上方、行内是控件、右侧常驻「恢复默认」文字按钮，取值等于默认值时禁用），下方渲染已安装软件表格（`editor-preferences-table.tsx`，样式同目录 `editor-preferences-table.module.css`）：只列探测到的已安装软件，
  逐行「显示」开关与上移/下移（首行不能上移、末行不能下移），块级「恢复默认」清空偏好，含加载 / 空 / 错误 / 只读态；表格变更只更新卡片本地草稿并 stage 标记字段，编辑不改写宿主字段草稿（`actions.edit` / `actions.reset` 不写盘），保存唯一入口是宿主配置页底部操作行。
- 草稿保存桥：`src/client/components/settings/register.ts` 用 `wrapSettingsScope` 包装 `ctx.configForms.get(NS)` 的 scope，`mutate` 中剥掉标记字段 op，经 `EditorPreferencesDraftControl.pending()` 取待写入数组，与其余字段 op 合并为**同一次** `scope.mutate`（同一 revision）；
  无草稿变更时返回 `undefined`、只写其余字段；底层一次调用要么全部接受、要么全部失败，不产生只写入偏好的部分保存。
- 设置卡注册在 `ctx.effect` 内、早退之前（缺 `configForms` 时仍按字段默认值成页且不随菜单开关摘除）；scope 不存在时只早退菜单注入，服务出口与设置卡已完成注册。

## 7 源码与测试布局

- 入口与组合根：`packages/dsh-open-in-editor/src/host/index.ts`（host 半区：`inject`、根导出 `Config`、`lastOpenedStore` 装配与关闭、路由常驻挂载与释放）、`src/index.ts`（根代理）、`src/client/index.ts`（browser 半区最终接线：字典注册、服务出口、会话 cwd 注入、设置读取、设置卡（含 scope 包装与草稿桥）与会话/工作区菜单贡献装配）。
- 共用面：`src/shared/config.ts`（`Config` 值面与 `CONFIG_DEFAULTS`，四键）、`src/shared/editor-catalog.ts`（35 项名册、定位链与 argv 模板）、`src/shared/editor-preferences.ts`（偏好解析纯函数）、`src/shared/protocol.ts`（`OPEN_IN_EDITOR_API`、请求/响应与 `OpenErrorCode`）、
  `src/shared/text.ts`。
- host 行为：`src/host/behaviors/config.ts`（schema）、`src/host/behaviors/editors.ts`（`EditorRuntime`）、`src/host/behaviors/locator.ts`（三平台定位链，含 `fixed`）、`src/host/behaviors/exec.ts`（分离启动与错误判定）、
  `src/host/behaviors/icons.ts`（图标提取与缓存）、`src/host/behaviors/last-opened-store.ts`（`open_in_editor` 领域与惰性读写/降级/关闭）、`src/host/behaviors/desktop-entries.ts`、`src/host/behaviors/windows-registry.ts`、
  `src/host/behaviors/platform.ts`。
- 路由：`src/host/routes/index.ts`（组合面清单，注册顺序 editors → openEditor）、`src/host/routes/editors.ts`、`src/host/routes/open-editor.ts`、`src/host/routes/route-error.ts`（错误码 → HTTP 状态满键表与 `GET_GUARD` /
  `ROUTE_GUARD`）、`src/host/routes/route-deps.ts`。
- client：`src/client/i18n/index.ts`（字典与 `NS`）、`src/client/components/menu/`（`register.ts` 设置读取辅助、`service.ts` 服务面、`open-in-app-menu.tsx` /
  `open-in-app-menu.module.css`、`editors-api.ts`、`editor-icon.tsx`、`editor-menu-icon.tsx` / `editor-menu-icon.module.css`、`copy-path-menu-icon.tsx`、`context-menu-register.ts`、
<<<<<<< HEAD
  `session-menu-contribution.ts`、`workspace-menu-contribution.ts`、`editor-failure.ts`、`app-labels.ts`、`icon-paths.ts`）、`src/client/components/settings/`（`fields.ts`、`register.ts`、`settings-card.tsx`）、
  `src/client/behaviors/session-path.ts`、`src/client/contracts/`（`css-modules.d.ts`）、`src/client/index.ts`。
=======
  `editor-actions.ts`、`session-menu-contribution.ts`、`workspace-menu-contribution.ts`、`editor-failure.ts`、`app-labels.ts`、`icon-paths.ts`）、`src/client/components/settings/`（`fields.ts`、`register.ts`、`settings-card.tsx`、`editor-preferences-draft.ts`、`editor-preferences-table.tsx` /
  `editor-preferences-table.module.css`）、
  `src/client/behaviors/session-path.ts`、`src/client/contracts/`（`slot-contract.ts`、`css-modules.d.ts`）、`src/client/index.ts`。
>>>>>>> 4131df6 (feat(open-in-editor): 菜单入口更名折叠，新增已装软件显隐排序与复制目录独立开关)
- 测试基座：`packages/dsh-open-in-editor/vitest.config.ts`；默认测试环境 `node`，需要 DOM 的 spec 用文件头 `// @vitest-environment jsdom` 切换（本包 `tests/client/**` 的组件测试用 jsdom）；`tests/stubs/ui-primitives.ts` 为替身。测试命令
  `pnpm -C packages/dsh-open-in-editor test` 跑全包（`-- <name>` 过滤不生效）。
- 测试目录：`tests/host/behaviors/`（config / desktop-entries / editor-locator / editors-core / exec / icons / index / last-opened-store / locator / windows-registry）、`tests/host/routes/`（editors /
  host-integration / index / open-editor）、`tests/client/`（`behaviors/session-path.spec.ts`、`i18n/` error-message / locales、`components/menu/` app-labels / context-menu-icons / context-menu-register /
  editor-actions / editors-api / icon / menu-service-integration / open-in-app-menu / register / service / service-face / session-menu-contribution / workspace-menu-contribution、`components/settings/` editor-preferences-draft / editor-preferences-table / open-in-editor-fields / settings-card）、
  `tests/shared/`（editor-catalog / editor-preferences / protocol）、`tests/client-index.spec.ts`、`tests/cordis-patch.spec.ts`、`tests/locale-meta.spec.ts`、`tests/stubs/ui-primitives.ts`。
