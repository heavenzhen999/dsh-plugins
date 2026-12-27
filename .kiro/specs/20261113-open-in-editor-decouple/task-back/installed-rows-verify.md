# installed 行补验：`finder` / `vscode` 图标字节与真机启动

TASK 15.verify ｜ 实测时间 2026-11-21 14:24（+08:00）｜ 零代码改动（只做取证）

## 1. 范围与判定链

对象：已装可见行 `finder`、`vscode`（`ghostty` 已由 14.5 完整抽验，不再重做）。两项各走两条判据：

| 判据 | 取值方式 | 成立条件 |
|---|---|---|
| 图标是应用自身图标 | 仓库真代码 `makeIconStore(runtime).load(id)`（`icons.ts:220`）取 PNG 字节 | ① 拿到 128×128 RGBA PNG（客户端兜底是 SVG 线稿、`icon-paths.ts` 无 PNG 编码，故 PNG 即非线稿）；② 与 `sips -s format png -Z 128 <bundle>/Contents/Resources/*.icns` 的独立产物 `cmp` 逐字节相同 |
| 打开的是该应用而非通用替代品 | 仓库真代码 `makeEditorRuntime(ctx).launch(id, cwd)`（`editors.ts:252`），`launch` 注入点只做记录后原样转发真实 `launchDetached`（`exec.ts:47`） | 信封 `ok:true` 且实际 spawn 的 argv 指定该应用（`finder` 走 `open -a Finder <cwd>` 的包装形态，`editors.ts:146`；`vscode` 直启 bundle 内可执行）；进程事实与之相符 |

宿主编排壳不可得，`ctx` 用最小桩：`get: () => undefined`（使 `launchEnvironmentOf` 回落 `process.env`）、`subprocess.resolveExecutable` 用 `which` 等价实现（只把命令名解析为绝对路径）。判定与启动目标本身走全部真实代码（`appSourceOf` / `resolveTarget` / `spawnCommandOf` 未被替换）。本机非 SSH（`SSH_CONNECTION`/`SSH_TTY` 皆空），SSH 围栏未触发。

## 2. 图标字节事实

| 项 | `finder` | `vscode` |
|---|---|---|
| 探测 `resolved`（`detect()` 真代码） | `/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder` | `/Applications/Visual Studio Code.app/Contents/MacOS/Electron` |
| 反查 bundle | `/System/Library/CoreServices/Finder.app` | `/Applications/Visual Studio Code.app` |
| `CFBundleIconFile`（`plutil`） | `Finder` | `Code.icns` |
| 实际 `.icns` | `.../Resources/Finder.icns`（46496 B） | `.../Resources/Code.icns`（372736 B） |
| `IconStore.load` PNG 字节长度 | **12418 B** | **7910 B** |
| PNG 魔数 | `89504e470d0a1a0a` | `89504e470d0a1a0a` |
| IHDR | 128×128，bitDepth 8，colorType 6（RGBA），interlace 0 | 同左 |
| `sips -g` 交叉验证 | `pixelWidth: 128` / `pixelHeight: 128` / `hasAlpha: yes` | 同左 |
| sha256（store 字节） | `68fa22ef202f37e96bc1280b7f7f2513d01d98a6fcf8aaa2092d36b31ae09af4` | `f53cf5dab668141e911ccf9ec652332d3b15767b5842fd54b176485d72933a60` |
| 独立转换产物（`sips -s format png -Z 128`，12418 B / 7910 B）sha256 | 同上 `68fa22ef…ae09af4` | 同上 `f53cf5da…2933a60` |
| `cmp` 比对 | **RC=0（逐字节相同）** | **RC=0（逐字节相同）** |

图标结论：两项均**是应用自身图标**。判定链成立：client 兜底为 `viewBox="0 0 16 16"` 的 SVG 线稿（`src/client/components/menu/icon-paths.ts` 头注与表体），`src/client` 全目录 grep `png|PNG` 无命中（客户端不做 PNG 编码），故拿到的 128px PNG 只能来自 host 侧提取；又与各自 bundle 内 `.icns` 的同参数转换产物字节一致，即该应用自己的图标文件。

## 3. 启动事实

| 项 | `finder` | `vscode` |
|---|---|---|
| 实测时刻 | 2026-11-21T06:24:16.629Z（14:24:16 +08:00） | 2026-11-21T06:24:19.268Z（14:24:19 +08:00） |
| 工作目录 | `/tmp/verify-15-installed/workspace`（临时目录） | 同左 |
| 实际 spawn `command` | `/usr/bin/open`（包装命令） | `/Applications/Visual Studio Code.app/Contents/MacOS/Electron`（名册直启目标） |
| 实际 argv | `["-a","Finder","/tmp/verify-15-installed/workspace"]` | `["/tmp/verify-15-installed/workspace"]` |
| 耗时 | 55 ms | 0 ms |
| 返回值 | `{ result: { ok: true, editorId: "finder", resolved: "/usr/bin/open", cwd: … } }`（路由层映射 HTTP 200） | 抛 `EditorLaunchError`：`code=command-not-found`，`detail.tried=["/Applications/Visual Studio Code.app/Contents/MacOS/Electron"]`（路由层映射 HTTP 400，`routes/open-editor.ts:57`） |
| 进程事实（`pgrep`） | 启动前 `[564]` / 2.5 s 后 `[564]`，无新增 pid | 启动前 `[8566]` / 2.5 s 后 `[8566]`，**无新增 pid** |
| 该 pid 的 `lsappinfo` 名 | `LSDisplayName=访达`（Finder，launchd 常驻） | `LSDisplayName=Code`（用户已在运行的 VS Code 主进程，非本票新起） |
| 回收 | 无新进程可回收；新开窗口**已打开，未自动关闭** | 无新进程可回收（未 `kill` 用户实例） |
| 可重复性 | 单次（`open` RC=0） | 重跑 2 次同错：`round 1/2` 均 `command-not-found`（3 ms / 1 ms） |

启动结论：

- `finder`：**是打开 Finder 本身**。判据是 argv 为 `open -a Finder <cwd>`——`-a Finder` 显式指名应用；对照「通用替代品」形态（`open <cwd>` 交默认关联、或 `xdg-open <cwd>`）不成立，也与 12.2 笔记「包装行启动走包装命令 + 名册模板」（`tasks.md:369`）一致。Finder 为 launchd 常驻（pid 564 前后不变），macOS 上无法以 pid 归因，故按「窗口已打开、未自动关闭」记。
- `vscode`：**否 —— 未能打开**。失败点在启动目标本身：名册声明 `Contents/MacOS/Electron`，而该 bundle 实际只有 `Contents/MacOS/Code`（`ls -l` 见下），`test -e` 与 `test -x` 均 RC=1，`launchDetached` 收到 spawn ENOENT，`editors.ts:273-276` 归为 `command-not-found`。

## 4. 本次如实记录的缺陷（不改代码，交裁决）

| 位置 | 现状 | 证据 | 影响 |
|---|---|---|---|
| `src/shared/editor-catalog.ts:157-163`（`vscode` 行） | `macExecutable: 'Contents/MacOS/Electron'` | `/Applications/Visual Studio Code.app/Contents/MacOS/` 仅一项：`Code`（`-rwxr-xr-x`，133376 B，Nov 2 00:23）；`test -e .../MacOS/Electron` RC=1 | `detect()` 仍列出 `vscode`（`bundleExecutableOf` 只拼串不验存在），但点开必失败 `command-not-found`；`candidates` 里的 `'code'` 不会兜底——非包装行直接返回 `executable`，不解析候选（`editors.ts:235-238`） |
| 同族其它行 | 未测 | — | 若同类偏移存在，`vscodeinsiders` / 其它 Electron 系行需同法核对（本票范围外） |

修复建议（非本票执行）：把 `vscode` 的 `macExecutable` 改为 `Contents/MacOS/Code`；同时考虑让 `bundleExecutableOf` 校验包内文件存在，使「装了但路径不符」显式落为未装或探测期报错，而不是把失败推迟到点击时。

## 5. 局限与说明

- `ps` 在本机沙箱内不可用（`/usr/bin/ps` 不存在、`/bin/ps` 报 `Operation not permitted`），进程细节改由 `pgrep -f` + `lsappinfo info -only name <pid>` 取证。
- 首轮基线用 `pgrep -fl "Visual Studio Code.app/Contents/MacOS/Electron"` 为空，恰好因为实际可执行名是 `Code`；因此「启动前无 VS Code 进程」这一初判不成立，pid 8566 自脚本 finder 段起即在快照中。本票 spawn 因 ENOENT 失败、不可能新起进程，故 8566 与本票启动动作无因果关系。
- `finder` 的「窗口确实指向该临时目录」未做自动化核验：查询 Finder 窗口需「控制 Finder」自动化授权，会弹系统授权框打扰用户；argv 判据已足以区分「该应用 vs 通用替代品」，窗口层面按「已打开、未关闭」记录。
- host 侧 `detect()` 本次返回 4 项（`finder` / `vscode` / `ghostty` / `terminal`）；客户端可见行仍为 3 项——终端族命中时泛化「terminal」行让位（`src/client/components/menu/visible-editors.ts:58`），与 14.4 实测一致，本票未改动该层。
- 临时脚本与中间产物在 `/tmp/verify-15-installed/`（含 `run.mjs`、`repeat-vscode.mjs`、`summary.json`、`store-*.png`、`manual-*.png`、`*.log`），取证后已删除；仓库内除本文件与回执外无新增文件。

## 6. 复现命令（关键几条）

```bash
# 取图标字节 + 真机启动（真代码；ctx 最小桩；launch 注入点只记录）
mkdir -p /tmp/verify-15-installed/workspace && node /tmp/verify-15-installed/run.mjs > /tmp/verify-15-installed/run.log 2>&1; echo RC=$?

# 独立转换 + 逐字节比对
sips -s format png -Z 128 "/System/Library/CoreServices/Finder.app/Contents/Resources/Finder.icns" --out manual-finder.png; cmp store-finder.png manual-finder.png
sips -s format png -Z 128 "/Applications/Visual Studio Code.app/Contents/Resources/Code.icns" --out manual-vscode.png; cmp store-vscode.png manual-vscode.png

# vscode 启动可重复性（纯真代码，无注入）
node /tmp/verify-15-installed/repeat-vscode.mjs    # 两轮均 command-not-found

# 根因核对
ls -l "/Applications/Visual Studio Code.app/Contents/MacOS/"; test -e "/Applications/Visual Studio Code.app/Contents/MacOS/Electron"; echo RC=$?   # RC=1
```
