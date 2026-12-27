---
VERDICT: APPROVED
TASK: 4.2
ROUND: 1
---

## 核查摘要

独立核实（未采信自述）：`git status` 只有 `src/behaviors/core/icons.ts` + `tests/behaviors/icons.spec.ts` 两文件（另有两份未跟踪 `task-back/*.md`）→ 边界 WITHIN（`_Boundary: IconStore_`）；名册 / 定位器 / 路由 / `routes/shared/route-deps.ts` / spec 目录零改动。

机械结果（本机实测，log 在 /tmp）：

| 项 | 结果 |
|---|---|
| 单文件 `icons.spec.ts` | RC=0，`Tests 25 passed (25)`（含 `runIf(darwin)` 的真实 Finder 一条真跑） |
| 包级 `test` | RC=1，`30 failed / 599 passed (629)` |
| `typecheck` | RC=2，9 条 |
| `fmt:check` | RC=0（571 files） |
| 占位标记（TBD/TODO/FIXME/HACK/XXX） | 零命中 |
| 密钥 grep | 零命中（退出码 1 = 无匹配） |
| RED 证据 | 成立：`impl-4.2.log:2332-2333` `14 failed / 11 passed (25)`；落盘解释（旧实现回 `Buffer`、且 `runtime.detect` 不存在被 catch 吞成 null → 11 条属巧合通过）与我读代码一致 |
| 评审者探针（自造 7 例，验完已删） | 7/7 通过 |

票面与 design 逐条实测：

1. **签名逐字**（design.md:566-575）：`IconPayload { readonly bytes: Buffer; readonly contentType: 'image/png' | 'image/svg+xml' }`、`load(editorId: string): Promise<IconPayload | null>` —— `icons.ts:69-78` 与设计文本逐字相同（含两行 doc 注释）。
2. **darwin 沿用既有转换**：`git diff` 显示 `extractFromBundle` / `iconFileOf` / `declaredIconNameOf` 的函数体一字未动，仅返回类型由 `Buffer` 换成 `IconPayload`；`plutil -convert json -o -` → 声明缺失扫 `Contents/Resources/*.icns`（按名排序取首个）→ `sips -s format png -Z 128 --out` → 读回 → `finally` 删临时目录。取图来源改走 4.1 的 `iconSourceOf()`（`app-bundle`），旧的 `bundleOf`（反查 `detect().resolved`）整体删除，无残留。
3. **win32**：单条 `powershell -NoProfile -NonInteractive -Command`，脚本含 `Add-Type -AssemblyName System.Drawing` / `[System.Drawing.Icon]::ExtractAssociatedIcon('<exe>')` / `.Save('<tmp>/icon.png', [System.Drawing.Imaging.ImageFormat]::Png)`；路径按单引号双写转义；无关联图标即非零退出 → null。
4. **linux 原样**：`Icon=` 绝对路径直读；否则 `icons/hicolor/<size>/apps/<name>.<ext>`，档位 `128/256/64/48/32/512/scalable`、同档位 png 先于 svg；**不经 sips/PowerShell**，字节原样返回（`extractFromDesktop` 只 `readFile`，无 `mkdtemp`）。
5. **媒体类型按真实字节**：`contentTypeOf` = PNG 魔数 → `image/png`，否则 SVG 前导（`<?xml` / `<!--` / `<!doctype` / `<svg`）+ 含 `<svg` 且闭合/自闭合 → `image/svg+xml`，两者皆非 → null。**我的探针**：主题目录 `code.png` 装 SVG 字节 → `image/svg+xml`（P1）；`code.svg` 装 PNG 字节 → `image/png`（P2）；ICO 字节 → null（P6）。
6. **不可得一律 null**：未装（`iconSourceOf` → null，零命令零删目录）、无图标、`sips`/PowerShell 非零退出、`mkdtemp` 抛错（我的 P4）、转换「成功」但产物读不出（我的 P5，且临时目录仍被删）、产物非预期格式（P6）、定位本身抛错（`sourceThrows`）、平台不支持（`aix`，`sourceCount()===0` 证明连定位都不做）——全部 `resolves.toBeNull()`，无一条拒绝。
7. **每 id 至多一次**：`Map<string, Promise<IconPayload|null>>`，成功与 null 都进缓存；`extract` 全程 try/catch，缓存里不会有永久 rejected 的 promise。我的探针验了「未装」这条失败路径两次调用只定位一次（`sourceCount()===1`），平台不支持路径两次调用定位 0 次。
8. **临时目录现建现删**：darwin / win32 分支 `mkdtemp` → `finally` `rm(recursive, force)`；清理失败不改判据（catch 后忽略）。我的探针在「读产物抛错」路径上仍见 `removed === 1`。linux 分支零临时目录，产物只在内存。
9. **注入面**：`IconFs.exists`（linux 候选存在判定，缺省 `existsSync`）与 `IconInternals.env`（XDG / `HOME`，缺省 `process.env`）——**必要且与既有同形**：`EditorInternals.env`（editors.ts:102）、`ExecInternals.env`（exec.ts:26）、`EditorInternals.exists`（editors.ts:83-84）、`EditorLocatorInternals.exists`（locator.ts:102）四处先例；不扩这两项则 linux 分支无法在无宿主目录的前提下注入验证。真命令只在 `defaultRun`（`execFile`）/ `defaultFs`（`node:fs`）两个缺省适配器内，实现本体只经注入的 `run`/`fs`。
10. **计数归因**：`39 failed → 30 failed`、`577 passed → 599 passed`、`total 616 → 629`，差额恰为「旧 `icons.spec.ts` 12 例全红转绿（−9 failed）」+「新 25 例中的 13 例净增（+13 total，全部通过）」，三项同时自洽 → **无用例丢失、无新增 FAIL**。仍红 30 条逐条属 `protocol`/`routes`/`locales`/`app-labels`/`editors-api`/`icon`/菜单三面（5.x 与 6.1 承接），无一条涉及 `icons.ts` 行为。
11. **typecheck 归因**：本票清零 5 条属实——旧 `icons.ts` 的 `bundleOf` 两处读已退役 `EditorSpec.macExecutable`（diff 中被删除的 `spec.macExecutable` ×2）+ 旧 `icons.spec.ts` 三处（46/95/224，票面点名的 95/224 在内）；新增 1 条 `src/routes/icons.ts(122,72) Property 'length' does not exist on type 'IconPayload'` 属 `load` 契约变更的必然连带面，`tasks.md:96`「图标路由的媒体类型随存储返回值」明示由 5.1 就地改，`design.md:56` 的 Revalidation Trigger 亦预告「图标契约变化 → 图标路由需复核」→ 归 5.1 成立，非越界不修。

## FINDINGS

F1（Suggestion，不阻塞）交付用例缺「扩展名说谎」夹具：我把交付的 25 条逐条对过，PNG 用例的文件名都是 `.png`、SVG 用例都是 `.svg`，**把 `contentTypeOf` 换成按扩展名猜，25 条仍全绿**。即 design.md:578 的后置条件（媒体类型与实际字节一致）在交付测试面不可证伪，仅由我的临时探针（P1/P2，已删）证明当前语义正确。建议补一条 `hicolor/128x128/apps/code.png` 装 SVG 字节 → 断言 `image/svg+xml` 的用例，把该判据钉成护栏。

F2（FYI）票面基线写错，实现者口径正确：票面「基线 passed 591 / total 630」与实测不符。`review-4.1.md` 独立记录为 `39 failed / 577 passed`（=616 total），本次实测基线侧同值；差 14 无法由任何用例增删解释（本票只改 `icons.spec.ts`，12 → 25 = +13，与 616 → 629 吻合）。结论：**不是丢了用例，是票面数字来历不明**，请控制器修票面基线，勿在下游票继续引用 591/630。

F3（FYI）中间态的运行时后果须在 5.1 真正收口：`src/routes/icons.ts:122` 现状为 `String(png.length)`（→ `'undefined'`）+ `res.end(<IconPayload>)`，5.1 之前 `GET /icon/<id>` 的成功路径会在运行时抛错；而 `tests/routes/icons.spec.ts` 因注入的替身仍回 `Buffer` 而保持全绿，**该回归只有编译器可见、没有测试面兜住**。5.1 必须真做「媒体类型随存储返回值 + 按 contentType 写响应头 + 发 bytes」，只消 TS 错不够。

F4（FYI）design 架构图缺一条依赖边：`icons.ts → desktop-entries.ts`（`findDesktopEntry` / `parseDesktopEntry` / `xdgDataDirectories`），`design.md:105-119` 的图只有 `RT→ICON`、`ICON→RI`。判为**合理复用**而非越界：`IconSource` 的 desktop 变体只带 `desktopId`（`editor-catalog.ts:51-54`），IconStore 自行定位 `.desktop` 不可避免，复用现有解析模块避免第二份 XDG 实现；且 desktop-entries 不反向依赖 icons，无环。建议在 design 补该边或注明「经 `IconSource.desktopId` 自行解析」。

F5（Suggestion）不变量措辞与实例粒度：`icons.ts:18-19` 与 design.md:579 写「每进程至多一次」，实现是「每个 `IconStore` 实例一次」。当前全仓只有 `routes/icons.ts:81` 一处构造，进程内单实例成立；建议 5.1 组合根显式注入单例（`design.md:590`「组合根注入（经 route-deps.ts）」）并保留该注入点，或把注释改为按实例计。

F6（FYI）darwin 口径记录：声明了 `CFBundleIconFile` 但对应文件不存在时**不回扫** `Resources/*.icns`（我的 P7：`plutil` → `sips` 直接失败 → null）。与 design.md:558「`CFBundleIconFile`（缺失扫 `Resources/*.icns`）」按「字段缺失」读一致，仅登记口径，不改。

F7（FYI）linux 取图范围的现实缺口：只查 `icons/hicolor/<size>/apps`，未查 `/usr/share/pixmaps`、也不接受 `Icon=` 带扩展名的写法（会拼成 `code.png.png`）。属 design.md:560 的「`hicolor/<size>/apps` 等」未展开处，Win/Linux 本就不做真机验证（design.md:726）→ 交 8.1 在 `docs/limits/open-in-editor.md` 登记。

F8（FYI）`defaultFs.exists` 直接用 `existsSync`，未像 `editors.ts:125-128` 那样把抛错收敛成「不存在」；结果等价（`extract` 的外层 catch 兜住 → null），仅记录两处写法不一致。

## SUMMARY

三平台取用、两种媒体类型、四条不可得路径、成功与失败双缓存、临时目录现建现删均经我自造夹具独立实测成立；签名与 design.md:566-575 逐字一致、darwin 沿用既有转换未重写、linux 不转格式；边界只在 `icons.ts` + `icons.spec.ts`，红点与 typecheck 逐条归属 5.x / 6.1 → APPROVED，带 1 条护栏建议（F1）与 6 条 FYI。
