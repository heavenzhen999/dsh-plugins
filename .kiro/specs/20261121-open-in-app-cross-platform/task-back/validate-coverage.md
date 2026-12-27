---
STATUS: DONE
SCOPE: requirements-coverage + design-alignment
---

只读校验（未改源码、未跑测试）。代码位为 `packages/dsh-open-in-editor/` 下相对路径；测试名为实测存在用例（行号为用例起始行）。

## 需求覆盖矩阵

| 需求 | 实现位 | 测试位 | 覆盖判定 |
|---|---|---|---|
| 1.1 | `src/shared/editor-catalog.ts:97`（名册）+`:75`（win32 链字段）；`src/behaviors/core/locator.ts:322`（app-paths）`:332`（install-record）`:301`（scan）`:294`（file）；`src/behaviors/core/windows-registry.ts:107` | `tests/behaviors/locator.spec.ts:330`「App Paths 机器根命中（默认值带引号）」`:349` HKCU `:403` 安装记录 `:422` scan 版本降序 `:461` 四来源齐备链首赢；`tests/behaviors/windows-registry.spec.ts:242`；`tests/routes/editors.spec.ts:309` | 多票合并完整（1.3 声明 + 2.1 解析 + 3.1 执行） |
| 1.2 | `src/behaviors/core/locator.ts:384`（链内首命中即赢，`attempt` 命中即 return） | `tests/behaviors/locator.spec.ts:461`；`tests/behaviors/editor-locator.spec.ts:202`；`tests/shared/editor-catalog.spec.ts:560`（链序：注册表→固定路径→命令名） | 多票（1.3 + 2.1 + 3.1） |
| 1.3 | `src/behaviors/core/locator.ts:378`（名册外/未声明 → `ok:false`）`:408`（链全败 → `ok:false`）；`src/routes/editors.ts:66`（未装项天然缺席） | `tests/behaviors/locator.spec.ts:622`「全链落空 → 失败，且 tried 按链序」；`tests/routes/editors.spec.ts:258` | 多票（1.3 + 3.1） |
| 1.4 | `src/behaviors/core/locator.ts:329`（残留路径不存在即未装）；`src/behaviors/core/editors.ts:226`（detect 每请求现探、无进程级缓存）；`src/client/components/menu/editors-api.ts:62`（非空才写缓存） | `tests/behaviors/locator.spec.ts:383`；`tests/routes/index.spec.ts:196`（两次 GET 各探一次）；`tests/client/components/menu/editors-api.spec.ts:157`「卸载某编辑器后刷新 → 该行不再出现」 | 多票（3.1 + 6.2），刷新即重探 → 完整 |
| 2.1 | `src/behaviors/core/desktop-entries.ts:161`（解析）`:236`（XDG 查找）；`src/behaviors/core/locator.ts:352`（desktop 定位器） | `tests/behaviors/desktop-entries.spec.ts:90`–`:168`（取三键/引号/占位符/env 前缀）；`tests/behaviors/locator.spec.ts:497`「启动项命中（TryExec 存在）」 | 多票（1.4 + 2.2 + 3.1） |
| 2.2 | `src/shared/editor-catalog.ts`（linux 链序）；`src/behaviors/core/locator.ts:384` | `tests/behaviors/locator.spec.ts:600`「启动项与命令行并存 → 启动项赢」；`tests/shared/editor-catalog.spec.ts:675`；`tests/behaviors/desktop-entries.spec.ts:224` | 多票（1.4 + 2.2 + 3.1） |
| 2.3 | `src/behaviors/core/locator.ts:289`（cli）`:370`（desktop 的裸命令回落） | `tests/behaviors/locator.spec.ts:562`；`tests/shared/editor-catalog.spec.ts:721` | 多票（1.4 + 3.1） |
| 2.4 | `src/behaviors/core/locator.ts:408` | `tests/behaviors/locator.spec.ts:622`；`tests/behaviors/editor-locator.spec.ts:272` | 多票（1.4 + 3.1） |
| 3.1 | `src/behaviors/core/locator.ts:179`（appCandidates 根×fsNames）；`src/shared/editor-catalog.ts:433`（app 链声明） | `tests/behaviors/locator.spec.ts:217`；`tests/shared/editor-catalog.spec.ts:433` | 多票（1.2 + 3.1 + 3.2） |
| 3.2 | `src/behaviors/core/locator.ts:179`（默认根含 `~/Applications`，home 展开） | `tests/behaviors/locator.spec.ts:250`；`tests/behaviors/editor-locator.spec.ts:167` | 多票（1.2 + 3.1） |
| 3.3 | `src/behaviors/core/locator.ts:179`（系统级根先于用户级） | `tests/behaviors/locator.spec.ts:233`「两根同名并存 → 系统级先于用户级，且不再探用户根」 | 多票（1.2 声明 + 3.1 实现；1.2 教训：目录顺序只能由 3.1 矩阵钉住） |
| 3.4 | `src/behaviors/core/locator.ts:278`（xcode：目录须以 `.app` 结尾 + 存在性） | `tests/behaviors/locator.spec.ts:285` `:296` `:307`；`tests/behaviors/editor-locator.spec.ts:539` `:560`；`tests/routes/editors.spec.ts:273` | 多票（1.2 + 3.1 + 3.2） |
| 4.1 | `src/behaviors/core/locator.ts:387`（每环 catch，失败只丢该环）；`src/behaviors/core/editors.ts:226`（`Promise.all` 不放大）；`src/routes/editors.ts:63`（路由 fail-open） | `tests/behaviors/locator.spec.ts:659` `:680`；`tests/behaviors/editor-locator.spec.ts:304`「一条链抛错仍返回其余项」；`tests/behaviors/editors-core.spec.ts:162`（R4）；`tests/routes/editors.spec.ts:156` | 单票完整（3.1；路由 fail-open 为既有） |
| 4.2 | `src/behaviors/core/editors.ts:226`（空集合法）；`src/client/components/menu/editors-api.ts:69`（空表不写缓存） | `tests/behaviors/editor-locator.spec.ts:322`「空集合法」；`tests/behaviors/editors-core.spec.ts:172`（R5）；`tests/client/components/menu/editors-api.spec.ts:136` `:143` | **部分：前半完整，后半（下次打开菜单重新探测）端到端不可观察** |
| 5.1 | `src/behaviors/core/editors.ts:232`（`launch`，`launchProcess`）；`src/behaviors/core/editors.ts:121`（`expandTemplate`，`{path}`→cwd） | `tests/behaviors/editors-core.spec.ts:215`（L3）；`tests/routes/open-editor.spec.ts:110` `:400` `:414` | 多票（4.1 + 5.1） |
| 5.2 | `src/behaviors/core/locator.ts:239`（`launchOf`：darwin+bundle → `open -a <bundle> …`）；`src/behaviors/core/editors.ts:238` | `tests/behaviors/locator.spec.ts:217`；`tests/behaviors/editors-core.spec.ts:203`（L2）；`tests/routes/open-editor.spec.ts:387` | 多票（1.2 声明 + 3.1 实现 + 4.1 消费） |
| 5.3 | `src/client/components/menu/open-in-app-menu.tsx:330`（行内错误态，菜单不关）；`src/client/components/workspace-menu/rows.tsx`（既有行内文案）；`src/client/components/menu/editors-api.ts`（错误 detail 透出）。该行为为既有实现，本规格未改 | `tests/client/components/menu/open-in-app-menu.spec.tsx:521`「打开失败 → 不关菜单、不写记忆、行内当前语言提示」；`tests/client/components/menu/workspace-menu.spec.tsx:1185` | 多票（4.1 错误面 + 6.3 断言），**无本规格实现票** |
| 5.4 | `src/behaviors/core/editors.ts:236`（SSH 判定先于解析与 spawn） | `tests/behaviors/editors-core.spec.ts:238`（L5）；`tests/routes/open-editor.spec.ts:282` `:424` | 单票完整（4.1） |
| 5.5 | `src/client/components/menu/open-in-app-menu.tsx:332`（`inFlight` ref）；`src/client/components/workspace-menu/rows.tsx`（同门）。既有实现，本规格未改 | `tests/client/components/menu/open-in-app-menu.spec.tsx:560`「启动进行期间重复点击被忽略」；`tests/client/components/menu/workspace-menu.spec.tsx:285` | 横切/无本规格实现票（6.3 仅守断言） |
| 5.6 | `src/behaviors/core/editors.ts:240`（`command-not-found` + `tried`）`:250`（ENOENT → `command-not-found` + tried） | `tests/behaviors/editors-core.spec.ts:250`（L6）`:268`（L8）；`tests/routes/open-editor.spec.ts:242` `:450` | 多票（4.1 + 5.2） |
| 6.1 | `src/behaviors/core/locator.ts:228`（`iconOf`：bundle/executable/desktop）；`src/behaviors/core/icons.ts:339`（`makeIconStore` 三平台分支）；`src/routes/icons.ts:122`（media type 取自存储） | `tests/behaviors/icons.spec.ts:145`（darwin）`:191`（win32）`:233`（linux）；`tests/routes/icons.spec.ts:130`（PNG）`:144`（SVG）；`tests/client/components/menu/icon.spec.tsx:97` | 多票（1.2 数据前提 + 3.1 来源判定 + 4.2 提取 + 5.1 路由），四面齐 |
| 6.2 | `src/behaviors/core/icons.ts:339`（`makeIconStore`：不可得一律 `null`）；`src/routes/icons.ts:116`（404 无信封）；`src/client/components/menu/icon.tsx`（失败回落线稿） | `tests/behaviors/icons.spec.ts:344`–`:373`；`tests/routes/icons.spec.ts:221` `:241`；`tests/client/components/menu/icon.spec.tsx:135` `:148` `:162`（绝无空白图标位）；`tests/client/components/menu/open-in-app-menu.spec.tsx:233` | 多票（4.2 + 5.1 + 6.3） |
| 7.1 | `src/client/components/menu/visible-editors.ts:52`（`visibleEditorIds` 组内去重唯一判据） | `tests/client/components/menu/visible-editors.spec.ts:22`（整组） | 多票（1.1 组标记 + 6.1 判据） |
| 7.2 | `src/shared/editor-catalog.ts:186`（qoder → `group:'editor'`，末位）；`src/client/components/menu/visible-editors.ts:56` | `tests/client/components/menu/visible-editors.spec.ts:24`；`tests/shared/editor-catalog.spec.ts:192`；`tests/client/components/menu/workspace-menu.spec.tsx:1017`；`tests/client/components/menu/open-in-app-menu.spec.tsx:667` | 多票（1.1 + 6.1 + 6.3） |
| 7.3 | `src/shared/editor-catalog.ts:101`（vscode 前置 cursor 之前）；`src/client/components/menu/visible-editors.ts:56` | `tests/shared/editor-catalog.spec.ts:149`；`tests/client/components/menu/visible-editors.spec.ts:30` | 多票（1.1 + 6.1） |
| 7.4 | `src/client/components/menu/visible-editors.ts:59`（组内无已装 → 该组零行） | `tests/client/components/menu/visible-editors.spec.ts:70` `:74` `:78` | 单票完整（6.1） |
| 7.5 | `src/client/components/menu/visible-editors.ts:56`；`src/shared/editor-catalog.ts:142`（`TERMINAL_FAMILY` 8 项 ≡ `group:'terminal'`） | `tests/client/components/menu/visible-editors.spec.ts:47` `:53`；`tests/client/components/menu/open-in-app-menu.spec.tsx:318`；`tests/shared/editor-catalog.spec.ts:234` | 多票（1.5 集合不变量 + 6.1 判据） |
| 7.6 | `src/shared/editor-catalog.ts:142`（泛化 `terminal` id 已删）；`src/client/components/menu/visible-editors.ts:56`（非名册 id 不出行） | `tests/shared/editor-catalog.spec.ts:170`；`tests/client/components/menu/visible-editors.spec.ts:57` `:63` | 多票（1.1 + 6.1） |
| 7.7 | `src/client/components/menu/visible-editors.ts:58`（无组不参与去重） | `tests/client/components/menu/visible-editors.spec.ts:84` `:89`；`tests/client/components/menu/workspace-menu.spec.tsx:1005` `:1047` | 单票完整（6.1） |
| 8.1 | `docs/limits/open-in-editor.md:35`（Windows/Linux 未真机验证登记）；`:34`（图标分平台取用，撤旧缺口） | 门禁 `pnpm check:repo` limits 段（无单测）；旧口径零命中已实测 | 单票完整（7.1） |
| 8.2 | `docs/limits/open-in-editor.md:34`–`:36`（必败口径已无，改按来源分平台取图 + 回落） | 同上 | 单票完整（7.1） |
| 8.3 | `docs/limits/open-in-editor.md:38`（同组只留最靠前一行、名册无位置替代） | 同上 | 单票完整（7.1） |
| 8.4 | `docs/limits/open-in-editor.md:39`（命令行组只列具体终端行、泛化行退役） | 同上 | 单票完整（7.1） |
| 8.5 | `README.md:6` `:54`（名册/命令行组）`:55`（已装判定）`:56`（图标）`:68` | 门禁 `pnpm check:repo`（README 段）；旧口径零命中已实测 | 单票完整（7.2） |
| 8.6 | 6 文件 8 值实测同值 `0.12.0`：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`README.md:3`、`README.md:122`、`docs/limits/open-in-editor.md:3`、`tests/client/components/settings/settings-card.spec.tsx:298,300` | `tests/version.spec.ts:18`（对读 package.json）`:27`（字面值）；`tests/client/components/settings/settings-card.spec.tsx:298,300` | 单票完整（7.2） |

统计：35 条需求（1.x 4 / 2.x 4 / 3.x 4 / 4.x 2 / 5.x 6 / 6.x 2 / 7.x 7 / 8.x 6）全部有实现位与测试位（8.x 的验证面为 `pnpm check:repo` 门禁 + 文件实读）。单票完整覆盖 10 条（4.1、5.4、7.4、7.7、8.1–8.6）；多票合并完整 24 条；部分覆盖 1 条（4.2）。

## 覆盖缺口

**GAP-1 · 需求 4.2 后半句（「下次打开菜单时重新尝试识别」）无票完整覆盖，且端到端不可观察**（唯一实质缺口）
- 实现位：`src/client/components/menu/editors-api.ts:69`（非空才写缓存）本身正确。
- 实测调用点：`src/client/components/menu/open-in-app-menu.tsx:342`（`useEffect` 挂载期一次，注释明写「挂载探测一次」）、`src/client/components/workspace-menu/mount.ts:244`（装配期一次）。同一挂载内**没有**二次探测入口 → 「下次打开菜单」在真实交互里不会触发重新探测。
- 已有登记：`docs/limits/open-in-editor.md:37`（「缓存不自愈 … 同一挂载内没有二次探测入口」）、`tasks.md:196` 与 `:200`（6.2 / 6.3 遗留）。
- 影响：会话中途安装 / 卸载编辑器不生效，需刷新页面（刷新 = 重挂 = 重新探测，故需求 1.4「刷新后不再出现」不受影响）。**已被 limits 登记为已知限制，因此不构成未登记缺口**；但若按需求 4.2 字面判「打开菜单即重试」，则未达成。

**GAP-2 · 需求 5.3 / 5.5 属横切需求，本规格无实现票**
- 两条的客户端行为（行内提示、菜单不关、不写记忆；`inFlight` 门）都是既有实现：`src/client/components/menu/open-in-app-menu.tsx:330-333`、`src/client/components/workspace-menu/rows.tsx`。本规格只在 6.3 里「保持断言绿」，票面 `_Requirements:_` 有 5.3 / 5.5，但没有任何一票落实现改动。
- 影响低（行为确有测试护栏，见矩阵）；风险在于未来若重构菜单，缺陷归属会落在不在本规格的票上。

**GAP-3 · 票面归属与实现落点分离（不算缺口，但需知悉）**
- 需求 5.2 的修复点（`open -a` 形态）实现落在 `src/behaviors/core/locator.ts:239`（任务 3.1），而 1.2 票面也写了「macOS 应用包命中时启动形态为系统按应用包打开」——1.2 无对应代码落点（其可观察完成只断言链声明）。
- 需求 3.3 的「系统级先于用户级」只能由 3.1/3.2 的矩阵钉住，1.2 侧不可证伪（`tasks.md:198` 已自登记）。

## 设计对齐漂移

**组件落点：10 个组件全部有真实导出且被装配（无缺失）**

| 组件 | 落点 | 装配点 |
|---|---|---|
| EditorCatalog | `src/shared/editor-catalog.ts:97` `:632` `:635` `:640` `:645` | 被 host（`locator.ts`/`editors.ts`）与 client（`visible-editors.ts:58`、`editors-api.ts:32`）双侧读取 |
| EditorLocator | `src/behaviors/core/locator.ts:72` `:82` `:86` `:252` | `src/behaviors/core/editors.ts:213`（每 pass 一实例） |
| WindowsRegistry | `src/behaviors/core/windows-registry.ts:107` `:260` | `src/behaviors/core/locator.ts:255`（惰性） |
| DesktopEntries | `src/behaviors/core/desktop-entries.ts:161` `:215` `:236` `:271` | `src/behaviors/core/locator.ts:257`（惰性） |
| EditorRuntime | `src/behaviors/core/editors.ts:63` `:202` | `src/index.ts:82` |
| IconStore | `src/behaviors/core/icons.ts:74` `:339` | `src/index.ts:84` → `routes/index.ts:37` |
| EditorsRoute | `src/routes/editors.ts:47` | `src/routes/index.ts:35` |
| OpenEditorRoute | `src/routes/open-editor.ts`（`makeOpenEditorRoute`） | `src/routes/index.ts:38` |
| IconRoute | `src/routes/icons.ts`（`makeIconsRoute`） | `src/routes/index.ts:37` |
| VisibleEditors | `src/client/components/menu/visible-editors.ts:52` `:79` `:97` | 三处菜单 + 服务面同源 |

**签名漂移（逐条）**

| # | 设计处 | 代码处 | 漂移 |
|---|---|---|---|
| D1 | `design.md:350` `EDITOR_SPECS: Readonly<Record<EditorId, EditorSpec>>` | `src/shared/editor-catalog.ts:632` `Readonly<Record<string, EditorSpec>>` | 键类型从名义值域收窄为 `string`。已登记 `tasks.md:172`（`20261113` 沿袭，`editorSpecOf` 已收敛名册外 id） |
| D2 | `design.md:460`「输出 `Map<displayName 前缀, 记录>`」 | `src/behaviors/core/windows-registry.ts:83`（`Map<小写 displayName, 记录>`），前缀匹配由 `locator.ts:336-338` 的 `startsWith` 做 | 键语义漂移：**解析层不做前缀过滤**。已登记 `tasks.md:180`（2.1 约定） |
| D3 | `design.md:407`「desktop 索引 … 一轮探测内只枚举一次」／`design.md:444` 不变量 | `src/behaviors/core/desktop-entries.ts:271` `createDesktopIndex`：按 id 逐个 `exists` + 记忆化，**无目录列举** | 「只枚举一次」按字面无落点。已登记 `tasks.md:181`（注入面无目录列举能力） |
| D4 | `design.md:412` 注入面清单（`exists`/`resolveExecutable`/`run`/`readFile`/`home`/`platform`） | `src/behaviors/core/locator.ts:97-115` 另有 `readDir`、`env`、`developerDirectory` | 设计清单滞后。已登记 `tasks.md:183` |
| D5 | `design.md:533`「`EditorInternals` 扩 `readFile`/`run`/`home`」 | `src/behaviors/core/editors.ts:77-103` 另有本规格新增的 `readDir`、`env` | 扩面大于设计声明（`platform`/`exists`/`developerDirectory`/`launch`/`launchedThroughSsh`/`resolveExecutable` 为 `20261113` 沿袭） |
| D6 | `design.md:138-203` File Structure Plan | 实际改动面（`96e9c61b..HEAD`） | **计划外新增**：`tests/behaviors/editor-locator.spec.ts`（593 行，三平台矩阵 + tried + 惰性）。**计划外修改 12 个**：`src/client/i18n/index.ts`、`src/client/components/menu/icon-paths.ts`、`src/client/components/workspace-menu/rows.tsx`、`src/version.ts`、`package.json`、根 `README.md`、`tests/client/i18n/locales.spec.ts`、`tests/client/components/menu/app-labels.spec.ts`、`tests/client/components/menu/icon.spec.tsx`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/shared/protocol.spec.ts`、`tests/version.spec.ts`（均由 34 项基数变更 / 版本 lockstep 连带，`tasks.md:113-114` 与 7.2 授权）。**计划内缺失：无**（`locator.ts`/`windows-registry.ts`/`desktop-entries.ts` 三新文件与 `builtin-editors.ts`(+spec) 删除均按计划落地） |
| D7 | 设计契约块未声明，代码却导出 | `src/shared/editor-catalog.ts:26` `PATH_TOKEN`、`:68` `EditorId`（设计 `:340` 引用未声明）、`:635` `editorOrderOf`；`src/behaviors/core/locator.ts:97` `EditorLocatorInternals`；`src/behaviors/core/editors.ts:106` `ResolvedInternals`、`:181` `resolveInternals`；`src/behaviors/core/icons.ts:87` `IconFs`、`:101` `IconInternals`；`src/behaviors/core/desktop-entries.ts:66` `DesktopEntriesInternals`、`:76` `DesktopIndex`、`:193` `executableOf`；工厂 `createEditorLocator`/`createRegistryView`/`createDesktopIndex`/`makeEditorRuntime`/`makeIconStore` | 「未在设计中声明却被实现」的完整清单（工厂函数属装配必需，非行为面；`DesktopIndex`/`executableOf` 是 2.2 的实现产物） |

**设计声明了却无落点**：组件级无缺失。语义级 2 项 —— D2（`installRecords` 键为前缀）与 D3（desktop 一轮只枚举一次）。另 `design.md:586` 的风险项（`explorer` 在 `%SystemRoot%`、中文 `DisplayName` 代码页）属夹具/limits 面，非代码落点。

**契约逐字一致的部分（已逐字比对，无漂移）**：`Locator`（8 kind）、`EditorGroup`、`EditorSpec`、`IconSource`、`LaunchSpec`、`editorSpecOf`/`groupOf`、`ResolvedEditor`、`LocateResult`、`EditorLocator.resolve`、`RegistryInternals`、`InstallRecord`、`parseRegistryDump`、`WindowsRegistryView`（`appPaths`/`installRecords`）、`DesktopEntry`、`parseDesktopEntry`、`xdgDataDirectories`、`findDesktopEntry`、`EditorRuntime`（`detect`/`launch`/`iconSourceOf`）、`IconPayload`、`IconStore.load`、`visibleEditorIds`/`resolveVisibleEditors`/`defaultEditorId`、线字段 `{id,name,resolved}`、图标路由 `content-type` 取自存储。

## 结论

**GO-ready，附 1 个已登记限制。**

- 需求覆盖：35 / 35 有实现位与测试位；10 条单票完整、24 条多票合并完整。
- 实质缺口 1 条：需求 4.2 后半句端到端不可观察（GAP-1），已在 `docs/limits/open-in-editor.md:37` 与 `tasks.md:196,200` 登记为已知限制 —— **非未登记缺口**，故不阻断 GO；若要按需求字面达成，需在菜单打开时补一次探测入口（新票）。
- 横切且无实现票 2 条：5.3、5.5（GAP-2），行为有测试护栏，影响低。
- 设计漂移 7 条（D1–D7），其中 D1–D4 已在 `tasks.md` Implementation Notes 自登记，D5–D7 为本次新登记；无「设计声明但组件缺失」。
- 建议（不阻断）：把 D5（`EditorInternals` 扩面）与 D7（额外导出面）补进 design.md 契约块，或移入 `tasks.md` Implementation Notes，避免下一轮校验重复发现。
