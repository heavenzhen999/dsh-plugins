---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要

- ① `src/behaviors/core/icons.ts` 整体就地重写为三平台 `IconStore`：`load(editorId): Promise<IconPayload | null>`，`IconPayload { bytes: Buffer; contentType: 'image/png' | 'image/svg+xml' }` 与 design.md:566-575 逐字一致。
- ② darwin：取图来源改为 4.1 新增的 `EditorRuntime.iconSourceOf()`（`app-bundle` 分支），**沿用既有转换**（`plutil` 取 `CFBundleIconFile` → 缺失扫 `Contents/Resources/*.icns` → `sips -Z 128` → PNG）；不再读已退役的 `EditorSpec.macExecutable`。
- ③ win32：`executable` → PowerShell `Add-Type System.Drawing` + `[System.Drawing.Icon]::ExtractAssociatedIcon('<exe>').ToBitmap().Save('<tmp>/icon.png', Png)`；路径按 PowerShell 单引号规则双写转义。
- ④ linux：`desktop` → XDG 数据目录 `applications/<desktopId>` → `parseDesktopEntry` 的 `Icon=`；绝对路径直读，否则按 `icons/hicolor/<size>/apps/<name>.<ext>`（124～512 各档 + `scalable`，档位近 128 优先、同档位位图优先于矢量）查找；**PNG / SVG 原样返回，不转格式**。
- ⑤ 媒体类型只按真实字节判定（PNG 魔数 / SVG 声明 + `<svg` 根元素与闭合）；命令「成功」但产物不是 PNG（win32）或既非 PNG 也非 SVG（linux）一律「不可得」——守住 design.md:578 后置条件。
- ⑥ 注入面扩展（票面允许）：`IconFs` 增 `exists(path): boolean`（linux 候选存在判定，缺省 `existsSync`），`IconInternals` 增 `env`（XDG / `HOME` 来源，缺省 `process.env`）；真取图只出现在缺省适配器 `defaultRun`（`execFile`）/ `defaultFs`（`node:fs`），与 4.1 同形。
- ⑦ 就地重写 `tests/behaviors/icons.spec.ts`：12 → 25 例，覆盖三平台分支、PNG/SVG 两种媒体类型、五类不可得、三条缓存断言 + 真实 Finder 一条。
- ⑧ 未改：名册、定位器、路由、`tasks.md` / `design.md` / `spec.json`；无 TBD/TODO/FIXME、无桩与占位；无 git 提交。

## 证据明细

原始输出落 `task-back/impl-4.2.log`（基线 typecheck / 基线包级 test / RED / GREEN / AFTER typecheck / AFTER 包级 test / FINAL 三段）。Task Brief：`task-back/brief-4.2.md`。

### 基线（改动前实测，与本票票面对照）

- 包级 `test`：**RC=1，`Test Files 13 failed | 19 passed (32)`、`Tests 39 failed | 577 passed (616)`**。失败条数与票面一致（39）；**passed / total 与票面（591 / 630）差 14**，以实测为准登记。
- `typecheck`：**RC=2，13 条**（与票面一致）。

### RED → GREEN（单文件快验 `tests/behaviors/icons.spec.ts`）

- RED（改动前实现 × 新断言）：**RC=1，`Tests 14 failed | 11 passed (25)`**。14 条失败即本票要转绿的实质断言：三平台取图（`payload` 为 `undefined`，旧实现只回 `Buffer` 且依赖 `runtime.detect`）、PNG / SVG 媒体类型、缓存计数。11 条通过者全是「回 `null`」类：旧实现因 `runtime.detect` 不存在而抛错后被 `catch` 吞成 `null`，属**巧合通过**，故本票另加 `sourceCount()` 与 `calls` 计数断言（如「未装时不碰文件系统」「平台不支持不做定位」）把这些路径钉成可证伪。
- GREEN（同一命令，改动后）：**RC=0，`Test Files 1 passed (1)`、`Tests 25 passed (25)`**；格式化后复跑仍 **RC=0，25 passed**。

### 逐条验收标准核实

| 票面 / design 判据 | 证据（用例名） |
|---|---|
| macOS 走应用包图标提取、沿用既有转换 | `声明存在时读 cfBundleIconFile、补 .icns 后缀并转 128px PNG`（命令序恰为 `plutil` → `sips`，参数逐字断言 `-s format png -Z 128 <…>/AppIcon.icns --out …/icon.png`）、`声明值已带 .icns 时不再重复补后缀`、`声明缺失时扫资源目录，取排序后第一个 .icns 并忽略非图标文件`（`alpha.icns` 胜出）、`Finder.app 经真实 plutil + sips 得到 128×128 PNG 字节`（`runIf(darwin)`，读 PNG IHDR 宽高 = 128） |
| Windows 从可执行文件提取 | `经 PowerShell ExtractAssociatedIcon 取可执行关联图标转 PNG`：命令恰一条 `powershell`，脚本含 `System.Drawing.Icon` / `ExtractAssociatedIcon` / 目标 `.exe` 绝对路径 / `[System.Drawing.Imaging.ImageFormat]::Png`，载荷为 PNG，临时目录恰删一次 |
| Linux 从桌面启动项的图标字段按主题目录查找 | `Icon 为图标名时在主题目录取 PNG`、`主题目录在 XDG 数据目录的 icons/ 下按主题与尺寸查找`（`XDG_DATA_HOME/…/hicolor/64x64/apps/code.png`）、`Icon 为绝对路径时直接读该文件，不查主题目录`（同名前缀的 `THEME_PNG` 放 SVG 干扰，仍取绝对路径的 PNG） |
| 返回值携带媒体类型（PNG / SVG） | 三处 `payload.contentType` 断言：darwin / win32 = `image/png`；linux 矢量图 = `image/svg+xml` 且 `bytes` 与源文件**逐字相等**（`payload.bytes.equals(SVG)`，不转格式）；`命令成功但产物不是 PNG 时回 null`（win32 吐 `not an icon` → 不可得）证明类型靠字节而非命令成功 |
| 取不到一律「不可得」而非异常 | 全部用 `resolves.toBeNull()`：未装（来源 `null`，且零命令零 remove）、非 app-bundle 来源（darwin）、非可执行来源（win32）、非 desktop 来源（linux）、无 `.icns`、`sips` 非零退出、PowerShell 非零退出、启动项不存在、启动项无 `Icon=`、图标名在主题目录找不到、定位抛错（`sourceThrows`）、平台不支持（`aix`，且 `sourceCount() === 0` 证明连定位都不做） |
| 同一 id 每进程至多提取一次 | `同一 id 两次取用只提取一次，回同一份载荷`（`first === second`，`sourceCount() === 1`，`plutil` / `sips` 各 1 次）、`并发请求共享同一次提取`、`失败也缓存：再次取用不再重试提取`（`sourceCount() === 1`、`sips` 1 次） |
| 临时目录现建现删、产物只在内存 | `removals` 断言：darwin 转换失败 1 次、win32 成功 1 次、win32 失败 1 次；linux 分支零 `mkdtemp`（只读文件，无中间产物） |
| 三平台分支 + 两种媒体类型（可观察完成） | 25 例分布：darwin 4 + win32 4 + linux 8 + 不可得 5 + 缓存 3 + 真实系统 1；媒体类型两种均被断言 |

### 失败清单逐条归属（本票后）

- 包级 `test` 实测 **RC=1，`Test Files 12 failed | 20 passed (32)`、`Tests 30 failed | 599 passed (629)`**。相对基线：**新增 FAIL 集合为空**（`comm -13` 比对失败用例名），**转绿 9 条**（旧 `icons.spec.ts` 全部失败用例，被 25 条新用例取代）；failed 39 → 30 的差额 9 与 total 616 → 629 的差额 13（旧 12 例 → 新 25 例）自洽。
- 仍红 30 条均属基线既有、非本票边界：`protocol.spec`(1) / `routes/editors.spec`(2) / `routes/index.spec`(2) / `open-editor.spec`(1) / `locales.spec`(2) / `app-labels.spec`(5) / `editors-api.spec`(1) / `icon.spec.tsx`(1) / `open-in-app-menu.spec.tsx`(4) / `service-face.spec.tsx`(6) / `visible-editors.spec`(2) / `workspace-menu.spec.tsx`(3)——承接票为 5.x（线字段 / 装配）与 6.1（`tasks.md:114-116` 名册基数 35→34 的连带口径），非 4.2。
- `tests/routes/icons.spec.ts` 未新增失败：该文件的图标存储替身直接回 `Buffer`，行为未变；「媒体类型随存储返回值」是 5.1（`tasks.md:96`）。
- `typecheck` 实测 **RC=2，13 → 9 条**：
  - **本票清零 5 条**：`src/behaviors/core/icons.ts(159,163)`（`macExecutable` 已退役）、`tests/behaviors/icons.spec.ts(46,95,224)`（旧夹具形状 / 旧契约）——票面点名的 `icons.spec.ts:95,224` 在内。
  - **新增 1 条（归 5.1）**：`src/routes/icons.ts(122,72)` `Property 'length' does not exist on type 'IconPayload'`——契约由 `Buffer` 变为 `IconPayload` 的必然连带面，`tasks.md:96` 明示「图标路由的媒体类型随存储返回值」由 5.1 就地改，本票不越界改路由。
  - **既有 8 条**：`src/routes/editors.ts(51)`（5.1）、`src/client/components/menu/app-labels.ts(15)` / `src/client/components/menu/visible-editors.ts(20)` / `tests/client/components/menu/open-in-app-menu.spec.tsx(27)` / `tests/client/components/menu/visible-editors.spec.ts(10)` / `tests/client/components/menu/workspace-menu.spec.tsx(30)`（`TERMINAL_ROW_ID`，6.1）、`tests/routes/index.spec.ts(118,121)`（`candidates`，5.2 按 `tasks.md:185` 重写）。
- 格式门禁：`pnpm fmt:check` → **RC=0**（`All matched files use the correct format`）；格式修正只作用于本票文件 `icons.ts`。

### 代码路径清单

- `packages/dsh-open-in-editor/src/behaviors/core/icons.ts`（整体重写：契约 `IconPayload` / `IconStore`、`IconFs.exists`、`IconInternals.env`、三平台提取、字节判类型、每 id 一次缓存）
- `packages/dsh-open-in-editor/tests/behaviors/icons.spec.ts`（整体重写：25 例）
- 依赖复用（未改）：`src/behaviors/core/desktop-entries.ts` 的 `xdgDataDirectories` / `findDesktopEntry` / `parseDesktopEntry`；`src/behaviors/core/editors.ts` 的 `EditorRuntime.iconSourceOf`；`src/shared/editor-catalog.ts` 的 `IconSource`。
