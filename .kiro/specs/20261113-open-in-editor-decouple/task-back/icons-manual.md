# 真图标人工抽验（任务 12.7）

- 取图路径：`makeEditorRuntime`（真实探测，`platform: darwin`）→ `makeIconStore(runtime).load(id)`
  （`src/behaviors/core/icons.ts` 的公开取用函数，与 host 端点 `GET /api/dsh-open-in-editor/icon/<id>`
  同一实现：探测 `resolved` 反查 bundle → `CFBundleIconFile` → `sips -Z 128`）→ PNG 字节落
  `/tmp/icons-check/<id>.png`（不入版本库）。
- 取图脚本：`/tmp/icons-check/extract.ts`（一次性脚本，不入版本库）。
- 抽验方式：用 `read_image` 逐个查看 PNG，判断是**应用自身图标**（有品牌特征、有图形内容）而不是
  空白 / 纯色 / 线稿。

| 代表行 | 应用是否装 | 取的 PNG 是否存在与尺寸 | read_image 看到的内容 | 结论 |
|---|---|---|---|---|
| VS Code | 已装（`/Applications/Visual Studio Code.app/Contents/MacOS/Electron`） | `/tmp/icons-check/vscode.png` 存在，7910 B，128×128 RGBA | 白底圆角方块 + 蓝色「折叠翅膀」V 形品牌标 | 真图标 |
| Xcode | `Xcode.app` 在 `/Applications/Xcode.app`，但 `xcode-select -p` = `/Library/Developer/CommandLineTools`，按 12.2 判定 **xcode 行不出现** | 不存在（`detect` 无该行 → `IconStore` 反查不到 bundle，`load` 回 `null`） | —（不可执行） | 缺项：判定口径下该行不出现 |
| Qoder | 未装（`/Applications/Qoder IDE.app` 不存在，PATH 无 `qoder`） | 不存在（同上，`load` 回 `null`） | —（不可执行） | 缺项：应用未装 |
| Finder | 已装（`/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder`） | `/tmp/icons-check/finder.png` 存在，12418 B，128×128 RGBA | 蓝色圆角方块双色笑脸（Finder 经典图标） | 真图标 |
| 终端 | 已装（`/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal`） | `/tmp/icons-check/terminal.png` 存在，6460 B，128×128 RGBA | 黑色圆角方块 + 白色 `>_` | 已失效：该行按新口径不再出现（14.5 起泛化行让位于已装的终端族成员） |

本机可核验 2 行（VS Code / Finder，均为应用自身图标、非线稿兜底）；「终端」行的 12.7 结论已失效——该行按新口径不再出现，本机当前可见的终端行是 Ghostty，结论见文末 14.5 节。缺 2 行：Xcode（应用已装但系统开发者目录指向 CommandLineTools，按 12.2 判定该行不出现，图标提取路径不可达）、Qoder（未装）。未为凑五行改动任何判定口径。

## 14.5 追加：新可见行（Ghostty）的图标与启动抽验

12.7 的判据不变，本节按同一口径补测 14.4 起新出现的那一行（`ghostty`），并核对它的启动形态。

- 实测时刻：`2026-11-21T14:17+0800`（脚本执行时刻；逐条命令与原始输出见 `task-back/impl-14.5.log`）
- 环境：macOS（`process.platform = 'darwin'`）、worktree `auto-44ad1e42`、HEAD `25ada41a`（14.4 收口提交）
- 入口（仓库真代码，未重写）：
  - 探测与启动：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts` 的 `makeEditorRuntime`
  - 图标提取：`src/behaviors/core/icons.ts` 的 `makeIconStore(runtime).load(id)`（与 host 端点同一实现）
  - 图标路由：`src/routes/icons.ts` 的 `makeIconsRoute` 挂在本机 127.0.0.1 临时 HTTP 服务上（`isTrustedRequest` 的 loopback 围栏真实生效）
  - 启动路由：`src/routes/open-editor.ts` 的 `makeOpenEditorRoute` 挂在同一服务上（POST 走完生产启动链）
  - 只桩宿主壳两件事：`ctx.get`（无 launchEnvironment 快照 → 退回 `process.env`，SSH 判定仍真实）与 `ctx.subprocess.resolveExecutable`（真实 `/usr/bin/which`）
- 脚本：`/tmp/probe-14-5/probe.ts`（一次性，用后已删除，不入版本库）
- 「三处菜单」同一 URL：会话头菜单行（`menu/open-in-app-menu.tsx:440`，18px）、会话头主按钮（`:503`，15px）与工作区菜单行（`workspace-menu/rows.tsx:203`，14px）共用 `EditorIcon` → `iconUrl(id)`（`menu/editors-api.ts:98`，拼 `<icons>/<id>`），本节抽验的 `GET /api/dsh-open-in-editor/icon/ghostty` 即这三处的实际请求地址

### 图标结论（Ghostty 行）

| 项 | 实测值 |
|---|---|
| `IconStore.load('ghostty')` | 20914 字节，PNG 魔数成立，128×128，colorType 6（RGBA） |
| 返回字节 sha256 | `43450ae628a050269587d27158b5afc10ff12a9210af1b2d4e91956390fca403` |
| 字节来源 | `/Applications/Ghostty.app/Contents/Resources/Ghostty.icns`（`CFBundleIconFile` = `Ghostty`），96373 字节，sha256 `84b0de8051ce20702ca9edd0a1a3cfd052c07fd32a6947a7afd071d79410b230` |
| 一致性比对 | 用 `sips -s format png -Z 128` 独立把该 `.icns` 再转一次（与 `icons.ts:199` 同参数），产物 20914 字节、sha256 同上 → 与 `load` 返回字节**逐字节相同** |
| 独立尺寸复核 | `sips -g pixelWidth -g pixelHeight -g hasAlpha` = 128 / 128 / yes |
| 路由响应（真 HTTP） | `GET /api/dsh-open-in-editor/icon/ghostty` → 200、`content-type: image/png`、`content-length: 20914`、响应体与 `load` 字节相同 |
| 目视核对（`read_image`） | 深蓝渐变圆角方块 + 浅蓝幽灵形底衬与 `>_` 提示符字形 = Ghostty 品牌图标 |
| 结论 | **真图标：应用自身图标，不是线稿兜底** |

机械判据（可复跑核对）：

1. 返回值以 PNG 魔数 `89 50 4E 47 0D 0A 1A 0A` 开头、IHDR 边长 128——线稿兜底是客户端 `<svg viewBox="0 0 16 16">`（`icon.tsx`），仓库里没有任何 PNG 编码器（`icon-paths.ts` 全文 0 处 `base64` / `.png` / `data:image`），故「拿到 PNG」本身即排除线稿。
2. 该 PNG 与「同一个 bundle 内 `.icns` 经独立 `sips` 转换」的产物逐字节相同——字节来源可归到该应用自己的图标文件，不是通用几何图形。

### 启动结论（Ghostty 行）

| 项 | 实测值 |
|---|---|
| 解析出的启动命令 | `/Applications/Ghostty.app/Contents/MacOS/ghostty` |
| 解析出的 argv | `["--working-directory=/tmp/probe-14-5/workspace"]` |
| 对照：泛化「终端」行 | `/usr/bin/open` + `["-a","Terminal", <cwd>]`（该行本机已不出现，仅作形态对照） |
| 真跑一次 | `POST /api/dsh-open-in-editor/open-editor` 传 `{"editorId":"ghostty","cwd":"/tmp/probe-14-5/workspace"}` → **200**，`result.resolved` 即上面的 Ghostty 包内可执行 |
| 进程侧核对 | `pgrep -fl` = `80114 /Applications/Ghostty.app/Contents/MacOS/ghostty --working-directory=/tmp/probe-14-5/workspace`：起的是 Ghostty 自身二进制，且带该行工作区路径 |
| 「不是打开通用终端应用」 | Terminal.app 进程启动前后同为 `30433`（`TERMINAL-APP-OPENED=false`）；启动命令里不含 `open -a Terminal` |
| 窗口处置 | 启动前该应用未运行（`ghosttyPids=[]`）；只回收本次新起的 pid：SIGTERM 后复查 `stillAlive=[]`，无遗留进程与窗口，复跑 `pgrep -i ghostty` 无命中 |
| 结论 | **按该行对应终端启动**（Ghostty 包内可执行 + `--working-directory=<工作区>`），不是打开通用终端应用；需求 2.1 在本行成立 |

核对方式说明：本沙箱里 `ps` 不可执行（`/bin/ps: Operation not permitted`），进程 argv 改用 `/usr/bin/pgrep -fl` 取（打印完整命令行），结论不依赖被禁用的命令。
