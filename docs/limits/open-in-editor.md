# dsh-open-in-editor 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装与配置（见 [包 README](../../packages/dsh-open-in-editor/README.md)）。编辑器名册、启动实现与图标取用已全部自持——图标由 host 在运行期从本机已装应用现读，随列表响应以 PNG/SVG data URI 内联，随包只带名册 35 项线稿与一张通用兜底图形；运行期不再读取官方
`open-in-app` 的客户端部件或路由；仍然依赖的非公开契约记为宿主槽位名、设置命名空间、宿主上下文菜单服务、宿主存储领域服务与目标值形状——任一项改名或结构变更的默认后果是**静默失效**（不报错、不崩，菜单条目、设置卡或默认项不出现）。

## 依赖的非公开契约

- **槽位名（宿主按包配置槽 + 上下文菜单图标槽）**
  - 字面量：配置卡落宿主按包配置槽 `plugins.bundle.config`——**keyed** 槽，槽 key 逐字等于包名 `@heavenzhen999/dsh-open-in-editor`；取数仍走配置命名空间（profile 条目 id），两者不同名，映射只在 shared `registerBundleConfigPage` 里出现一次。上下文菜单图标槽见「上下文菜单图标槽（`contextMenu.icon`）」条目
  - 失效后果：宿主槽改名 → 配置卡不注册 → 配置页**静默消失**（图标槽失效见下条）
- **宿主按包配置页的挂载位**
  - 字面量：`plugins.bundle.config` 由宿主渲染在包详情页 Settings 页签、Components 之前：整包配置成一页、一张卡，卡序与归属由宿主决定
  - 失效后果：宿主未声明该槽（旧宿主，或详情页不渲染配置区）→ 配置卡**不出现**（静默失效）
- **设置命名空间 = profile 条目 id**
  - 字面量：client 取 `src/client/i18n/index.ts` 的 `NS`（= `heavenzhen999-dsh-open-in-editor`，与 `cordis.patch.yml` 的 `id:` 同值）
  - 失效后果：两值分离 → `configForms.get(NS)` 返回 `undefined`：已保存取值读不到（配置页按字段默认值成页并给出范围说明），`scope === undefined` 使**菜单注册整段不执行** → 会话菜单贡献与工作区菜单贡献均静默缺席；配置卡在早退之前注册，不随之消失
- **与官方 `open-in-app` 共存（不写入其启用状态）**
  - 字面量：本包 `cordis.patch.yml` 只含自身插件插入行（`heavenzhen999-dsh-open-in-editor`），不含官方 `ui-open-in-app` 的停用条目；本包运行时不读取、不写入官方插件启用状态，也不探测其启用状态
  - 共存表现：两者同时启用时，官方与本包的会话打开入口同时出现在会话头「更多」菜单与会话行/标题菜单中，均可见、可展开、可执行，互不覆盖（不要求固定相对顺序），官方的文件树、文档预览、交付物打开按钮与快捷键保持可用；只想显示本包入口时，由用户在宿主插件列表中手动停用官方 `open-in-app` 插件。历史 profile 已物化的官方停用行（`ui-open-in-app` 的 `disabled: true`）不会被本包自动清理，需重新应用本包补丁或在插件列表手动重新启用官方插件
- **对端插件缺席**
  - 字面量：client cordis service `openInEditorMenu` / `worktreeSessionLookup`
  - 失效后果：对端缺席时按降级路径处理：跨插件复用组件不渲染、worktree 通道按未命中继续回落会话 cwd，**不报错、不写 console.error**（静默失效）
- **会话工作区路径与会话菜单观察源**
  - 字面量：宿主 `ctx.sessions`（`list.getSnapshot().byId[sessionId].cwd` 与 `list.subscribe`）与可选服务 `worktreeSessionLookup.pathOf`；组合根把 `lookupWorktreePath` 与 `sessionCwd` 注入 `setWorkspacePathDeps`，并把同一会话列表源（形状有效时）作为会话菜单贡献 `observe` 的 `sessionsSource`（locale 源同时作为 `localeSource`）
  - 失效后果：`sessions` 服务缺失或列表形状不全（缺 `getSnapshot` / `subscribe`）→ 不传 `sessionsSource`（observe 仅含 locale 源），且组合根仍注入 `sessionCwd`，但其回调恒返回 `undefined`（注入存在时 `readSessionCwd` 不回读模块内注册表）；会话菜单路径只有 `worktreeSessionLookup` 命中可用、否则解析为 `null`，贡献返回空数组、菜单不出现，不报错、不注入空菜单。列表形状有效时，会话 cwd 晚到由 `sessionsSource` 触发重新解析，无需重启或刷新整个页面
- **宿主上下文菜单服务（`ctx.contextMenus`，可选服务）**
  - 字面量：`ctx.get('contextMenus')` 读取、不进插件 `inject`；apply 时服务尚未就绪则以 `ctx.inject(['contextMenus'], …)` 子 fiber 等待其出现后再挂菜单贡献与图标槽；`ContextMenusLike` 窄契约只有 `register(contribution)`（返回注销函数）与 `notify(text, success?)`；目标值形状：`workspace` `{ workspaceId, path, displayTitle }`、`session` `{ sessionId, displayTitle }`、`sessionHeader` `{ sessionId }`；动作可带递归 `children` 子动作
  - 失效后果：服务缺席或残缺（非对象或缺少 `register`/`notify`）→ 不注册会话菜单贡献、工作区菜单贡献与图标槽（**fail-open**，不报错、不注入任何 DOM 菜单项）；设置卡、`openInEditorMenu` 服务出口与两条 host 路由照常可用
- **工作区菜单贡献的注册契约**
  - 字面量：`id: 'dsh-open-in-editor.workspace'`、`target: 'workspace'`、`order: 400`（位于宿主 `workspace.edit` 100 / `workspace.delete` 300 之后（该菜单项图标键仍为 `workspace.rename`））；`resolve(target, signal)` 异步返回父动作 `id: 'openWith'`（`children` 为可见编辑器子项 `id: 'editor:<editorId>'`，按 `editorPreferences` 生效顺序）与顶层复制动作 `id: 'copy-path'`；插件首行与复制行各靠 `separatorBefore` 带一条分隔线；打开失败经 `contextMenus.notify` 提示，复制失败经动作 `failureLabel` 交宿主提示；`observe` 接 locale 可观察源与设置快照源
  - 失效后果：目标值字段改名（如 `path` 缺失）→ 动作拿到空路径、失败经宿主提示，不崩；宿主改贡献/动作契约（如不再支持 `children` / `separatorBefore`）→ 贡献不被接受、条目缺失或子菜单退化为普通条目列表；贡献注销后条目不再出现，已打开菜单中的旧动作不再执行
- **上下文菜单图标槽（`contextMenu.icon`）**
  - 字面量：共享常量 `CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon'`；按 key 注册 `dsh-open-in-editor.editor.<id>`（普通）、`dsh-open-in-editor.editor.default.<id>`（默认态对勾叠加）、`dsh-open-in-editor.copy-path` 与 `dsh-open-in-editor.open-with`（「在应用中打开」父动作通用兜底线稿）；组件文件不含槽注册调用，经 `slots.inject` 单循环注册
  - 失效后果：槽未声明或改名 → `slots.inject` 永不回调，图标不显示（条目仍保留可用、不报错）；图标 key 与动作不对应 → 对应行换用兜底/缺失图标，不隐藏条目
- **宿主存储领域服务（`storageDomain`，可选服务）**
  - 字面量：`ctx.get('storageDomain')` 惰性读取、不进插件 `inject`；领域 `open_in_editor`（版本 1）、单表 `state`、单键 `current`、记录 `{ lastEditorId: string }`
  - 失效后果：服务缺席、打开失败或读写失败 → 默认项读作无记录（所有条目 `default: false`）、写入返回失败，菜单与打开保持可用，不报错、不写 `console.error`（静默降级）；下一次调用仍可重试打开

本包菜单全部经宿主 `ctx.contextMenus` 渲染，不注入自绘菜单 DOM；它按本包探测与启动两条数据面路由取数据（图标随 `GET /api/dsh-open-in-editor/editors` 的条目以 data URI 内联返回，没有独立图标路由）、按会话解析工作空间路径（显式 `path` → worktree 归属 → 会话 cwd），对端服务缺席即降级或整块不渲染。

上表的会话菜单贡献、工作区菜单贡献与图标槽契约是插件侧的接入面；两个菜单目标的条目渲染、排序、焦点、关闭与失败提示均由宿主上下文菜单服务承担：动作失败经 `contextMenus.notify` 或动作 `failureLabel` 呈现，插件侧不抛未捕获异常、不注入 DOM 节点。

## 已知功能缺口（不修的理由）

- 编辑器启动走 `execFile` 参数数组，**不支持管道 / 重定向 / `&&` 等 shell 语义**；需要时请自备脚本（这是安全模型的前提，不修）。
- `{path}` 只在名册声明的 argv 模板内展开，可执行文件本身不支持占位符（保持「命令 = 可执行文件」的单一语义）。
- 启动成功判定 = 观察窗内未非零退出；长命编辑器进程无结果上报；SSH 远程会话直接返回 `launch-failed`（不远程拉起 GUI）。
- 失败反馈分两处口径：会话菜单贡献与工作区菜单贡献的打开失败经 `contextMenus.notify` 提示、复制失败经动作 `failureLabel` 交宿主提示；跨插件复用的 `openInEditorMenu` 组件（含 `dsh-git-worktree` 弹窗内使用）的打开/复制失败走组件内错误态（行内文案）或 `onError` 回调，菜单保持打开、不弹窗。各处均**不自造弹窗或 Toast、不
  console.error**：菜单是「锦上添花」的入口，静默降级优于打扰。
- **不打包品牌图标：图形内联随列表返回，随包只带线稿**：host 按定位结果给出的图标来源分平台取图——macOS 下取应用包（`plutil` 读 `Info.plist` 的 `CFBundleIconFile`，缺失则取 `Resources/*.icns` 首个，`sips` 转 128px PNG）；Windows 下取可执行文件（PowerShell
  `[System.Drawing.Icon]::ExtractAssociatedIcon` 转存 PNG）；Linux 下取桌面启动项的 `Icon=`（绝对路径直读该文件，否则按 XDG 图标主题目录 `icons/hicolor/<size>/apps/` 查找（档位 `128x128` → `256x256` → `64x64` → `48x48` → `32x32` →
  `512x512` → `scalable` 顺序取首个命中），PNG / SVG 原样返回、不转格式）。字节以 base64 编码成 `data:<contentType>;base64,...` 内联在 `GET /api/dsh-open-in-editor/editors` 的每个条目 `icon` 字段里交给 client 渲染；独立图标路由 `GET
  /api/dsh-open-in-editor/icon/<id>` 已退役，客户端不为图标再发独立请求。随包携带的只有名册 35 项线稿与一张通用兜底图形。各行的图形因此与官方 `open-in-app` **不保证逐项一致**（未打包品牌资源，也未做逐项比对）。
- **Windows / Linux 的发现与图标未在真实设备上验证**：两端的定位器链与取图链都已落（Windows：注册表 App Paths / 卸载记录 → 固定路径 → 命令名兜底；Linux：桌面启动项 → 固定目录扫描 → 命令名兜底；图标各按上一条的分平台来源取），但只在测试构造的样本下验证过——注册表 dump 文本、`.desktop` 文本、图标字节都是测试里构造的样本，
  未在真实 Windows / Linux 设备上跑过（macOS 有真机用例）。因此这两端「发现得准不准」「图标取得对不对」在真机回归前不得视为已验证：实测反馈按新问题处理，不以单测绿代替。
- **取不到图像即回落线稿，失败结果也缓存**：来源缺失（未装 / 名册外 / 该平台无图标来源）、来源类型与取图链不匹配（如应用包路径给到 Windows 链、桌面启动项给到 macOS 链）、来源里没有可用的图形（包内无 `.icns`、启动项无 `Icon=`、主题目录无该图标）、取图子进程超时或非零退出、临时目录不可写，都令该条目的 `icon` 字段为 `null`（不返回 5xx），
  菜单为该行显示随包线稿（无专属线稿时用通用兜底图形）——不出现空框、不弹窗、不写 console.error。提取结果按 id 缓存（成功与失败都缓存），故同一进程内不再重试：应用重装或换了图标需重启 dsh web 才重新提取。
- **探测结果缓存不自愈**：已装探测按页面生命周期记忆化（模块级缓存，**非空结果才写缓存**，空表与失败都不写；各处菜单复用同一份）。缓存一旦写入，本页面内不再重新探测——会话中途安装或卸载某个编辑器不会自动生效，需刷新页面后重新探测。空表与失败不写缓存：会话菜单贡献与工作区菜单贡献在每次菜单解析（每次打开对应菜单）时调用探测，空表或失败后下次打开会重新探测，结果为空时仍保留「复制目录」动作（前提是 `showCopyDirectory` 开启）；跨插件复用的 `openInEditorMenu` 组件在组件挂载时探测一次，关开菜单不重探，需换一次挂载（刷新页面或该组件重新挂载）才重探。
- **默认项服务端持久化与存储缺席降级**：默认编辑器 = 最近一次成功打开的编辑器，服务端经宿主 `storageDomain` 领域 `open_in_editor`（版本 1，单表 `state`，单键 `current`）保存 `{ lastEditorId }`；只有启动成功才写入，失败或被拒不改记录。最近打开记录命中本次列表中的某项时仅该项 `default: true`，其余为
  `false`；无记录、记录为空或记录不在本次列表中时全部为 `false`，**不回落把第一条标为默认**。宿主未提供 `storageDomain`、领域打开失败或读写失败时静默降级：列表仍返回、打开仍可用、所有条目 `default: false`、不写 `console.error`；`openEditor` 写入失败不影响成功响应。打开成功后前端用 `openEditor`
  返回的更新列表立即刷新默认标记，无需刷新页面。旧浏览器本地记忆键 `dsh.open-in-editor.openInApp.lastApp` 的读写代码已移除，**不迁移**其中的旧记录：升级后首次读取无记录 → 全部 `default: false`，下一次成功打开才建立服务端记录。
- **Qoder 与泛化终端名册项**：名册共 35 项——前 34 项与官方 `dsh-open-in-app` 的 34 项在条目与顺序上完全一致（含泛化 `terminal`，且 `cursor` 排在 `vscode` 之前），仅末位追加 `qoder`；不做分组与组内去重，同一编辑器族或终端族同时安装多个应用时各显示一行（例如 macOS 上 `terminal` 与
  `ghostty` 同时出现）。Qoder 行是否出现只由已装判定决定（macOS 看 `Qoder IDE.app` 是否存在，Windows 走 App Paths / 固定路径 / 命令名，Linux 走 `qoder.desktop` / 命令名），无单独设置开关。macOS 上 `terminal` 按官方口径视为始终已装（固定 bundle 定位
  `/System/Applications/Utilities/Terminal.app`），其他平台仅当对应应用可被定位时才列出。

## 共存与冲突结论

- **与官方 open-in-app**：本包不修改官方 `open-in-app` 的启用状态，也不写入其停用配置；两者同时启用时，本包与官方入口在会话头「更多」菜单与会话行/标题菜单中同时可见、可展开、可执行，互不覆盖（不要求固定相对顺序），官方的文件树、文档预览、交付物打开按钮与快捷键保持可用；只想显示本包入口时由用户在插件列表手动停用官方插件。本包不调用官方的任何路由——官方插件停用或改版都不影响本包的菜单、图标与打开。历史 profile 已物化的官方停用行（`ui-open-in-app` 的 `disabled: true`）不会被本包自动清理，需重新应用本包补丁或在插件列表手动重新启用官方插件。
- **旧本地记忆不迁移、默认项只在服务端**：浏览器本地键 `dsh.open-in-editor.openInApp.lastApp` 及 git-worktree 旧键 `dsh.git-worktree.openInApp.lastApp` 均不再读写、不做迁移；默认项以服务端领域记录为唯一真源，不保留历史记录与最近打开列表，也不做跨进程默认项推送（按请求读取领域当前值）。
- **三个开关与一份偏好彼此独立**：`showMenuItems`（设置显示名「会话菜单打开入口」：会话头「更多」菜单与会话行/标题菜单的「在应用中打开」子菜单）、`showWorkspaceMenu`（设置显示名「工作区菜单打开入口」：工作区菜单的「在应用中打开」子菜单）与 `showCopyDirectory`（设置显示名「复制目录行」：三个菜单的顶层复制行）各自只控制自己的入口；`editorPreferences`（设置显示名「编辑器显示与顺序」）只决定已安装软件在子菜单与表格中的顺序与显隐。
  会话双目标贡献（`session` 与 `sessionHeader`，同 id `dsh-open-in-editor.openWith`、order 500）在 `showMenuItems` 或 `showCopyDirectory` 任一开启时注册，两者都关闭时注销；工作区菜单贡献在 `showWorkspaceMenu` 或 `showCopyDirectory` 任一开启且 `contextMenus` 可用时注册，两者都关闭时整块注销。变化经 `scope.subscribe`
  只在相关开关或偏好改变时先注销旧注册再按新状态重挂（贡献 `resolve` 每次现取设置快照），无需重启会话。本包两条 host 路由（`GET /api/dsh-open-in-editor/editors` 与 `POST /api/dsh-open-in-editor/open-editor`）随插件生命周期常驻，不按菜单开关摘挂：设置卡探测已安装软件不依赖开关，
  三个开关全关时仍可访问设置卡并重新开启任一开关。
- **偏好只对已安装项生效**：`editorPreferences` 中本机未安装或名册之外的 id、非法形状条目与重复 id 都被忽略（重复 id 取首次出现），表格因此不会为未安装软件留行；数组为空表示全部已安装软件按名册顺序显示。已安装软件探测失败时表格进入错误态，三个开关仍可编辑与保存；「恢复默认」把偏好清回空数组，保存时与布尔字段合并为一次写入，失败不产生部分写入。
- **与 `dsh-git-worktree` 同为上下文菜单贡献**：两包分别以 `dsh-open-in-editor.workspace`（`workspace` 目标、order 400）与 `dsh-git-worktree.workspace-manage`（`workspace` 目标、order 500）向宿主注册贡献，各自动作数组内部保序、互不覆盖、互不读写对方状态；
  菜单条目的视觉与几何由宿主统一渲染，共享包只承载槽名常量与窄契约类型，不再提供官方 cell 类名桥接。
- 配置页按宿主按包配置槽口径：整包配置成一张卡，由宿主渲染在包详情页 Settings 页签、Components 之前。编辑只动草稿，保存的唯一入口是宿主表单底部操作行（单个保存键，失败文案在其左侧）；每项字段右侧常驻「恢复默认」文字按钮（取值等于默认值时禁用），卡不渲染卡头 / 版本行 / 保存行与覆盖徽章。页面 chrome、卡序与说明句由宿主与共享卡面给出，包内只渲染字段面，本文不复述其正文。
