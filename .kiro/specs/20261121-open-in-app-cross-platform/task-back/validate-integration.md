---
STATUS: DONE
SCOPE: cross-task-integration + boundary-audit
---

> 取证方式：只读。代码与测试按 `file:line` 引用；提交面按 `git log --oneline -22` / `git show --stat` 核对。
> 未跑任何测试（控制器已给 634/634、typecheck RC=0、check:all 九项绿）。

## 接缝核对表

| # | 上游 → 下游 | 契约 | 匹配 | 证据 |
|---|---|---|---|---|
| S1 | EditorCatalog → EditorLocator | `Locator`（8 kind）/`EditorSpec`（`args` 含 `{path}` + 三平台链）/`IconSource`/`LaunchSpec`；链路按 `kind` 分派且穷尽 | ✅ | `editor-catalog.ts:32-95`；`locator.ts:172-177`（`chainOf`）、`269-374`（8 分支无 `default`，TS 穷尽） |
| S2 | WindowsRegistry → EditorLocator | 「App Paths 视图」根序语义 | ❌ | 视图**合并覆盖**：`windows-registry.ts:238-242`（先 HKLM 后 HKCU，`set` 覆盖同键），测试固化为覆盖 `windows-registry.spec.ts:242`；消费方单点查表 `locator.ts:322-331`；而 `design.md:381` 与需求 1.1 的口径是「HKCU **先于** HKLM」＝有序回退。陈旧 HKCU 项会遮蔽有效 HKLM 项，直接落到链上下一条定位器 |
| S3 | DesktopEntries → EditorLocator | 「一次 pass 的 desktop 索引」+ 不另建缓存 | ⚠️ | 索引按 id 记忆化、locator 只消费不另建缓存 ✅（`desktop-entries.ts:271-288`；`locator.ts:257-262,352-372`）；但 `design.md:444` 不变量「同一次 pass 内 desktop 目录只枚举一次」未满足——索引实为「按 id 逐个 `exists` 探测」（`desktop-entries.ts:236-258`），而 `tasks.md:181` 登记的豁免理由「注入面无目录列举能力」已被 3.1 的 `readDir` 推翻（`locator.ts:110`；`editors.ts:100`），理由失效后未复评 |
| S4 | EditorLocator → EditorRuntime | `LocateResult`/`ResolvedEditor{id,name,resolved,launch,icon}` | ✅ | `locator.ts:72-89` → `editors.ts:226-262`（`detect` 一轮 pass 复用、`launch`/`iconSourceOf` 各自新 pass，符合 `tasks.md:182` 契约） |
| S5 | EditorRuntime → IconStore | `iconSourceOf` → `IconSource \| null`；源类型与平台分支不匹配即 `null` | ✅ | `editors.ts:258-262`；`icons.ts:339-364`（`Pick<EditorRuntime,'iconSourceOf'>`，darwin 只认 `app-bundle`、win32 只认 `executable`、linux 只认 `desktop`） |
| S6 | IconStore → IconRoute | `{bytes, contentType}` → `content-type`/`content-length`/缓存头；`null`→404 | ✅ | `icons.ts:68-77`；`routes/icons.ts:114-129`（`ICON_CACHE`/`NO_STORE`） |
| S7 | 三路由 → 组合根 | `RouteDeps{dirExists,editorRuntime,iconStore}`；store 由组合根装配一次（寿命=fiber） | ✅ | `route-deps.ts:15-26`；`routes/index.ts:32-40`；`index.ts:82-99`（路由重挂不重建 store） |
| S8 | 定位层 ↔ 运行时的职责切分 | `{path}` 展开只在启动期 | ✅ | `locator.ts:239-244`（原样带占位）vs `editors.ts:121-123,242`（`expandTemplate`，含 `$&`/`$$` 防御） |
| S9 | VisibleEditors → 三处菜单 + 服务面 | 单一结算点 `resolveVisibleEditors` | ✅ | `visible-editors.ts:52-103`；`rows.tsx:186`；`open-in-app-menu.tsx:370`；服务面经同一组件（`service.ts:15-20`）。三处均不自带过滤（`grep groupOf/EDITOR_ORDER` 在 client 仅命中 `visible-editors`/`app-labels`/`icon-paths`） |
| S10 | EditorsApi 缓存语义 → 两处调用点 | 「非空才缓存」，空表不缓存 → 下次重探 | ⚠️ | 实现 ✅（`editors-api.ts:62-70`）；调用点均只在挂载/装配期调一次（`workspace-menu/mount.ts:244`、`open-in-app-menu.tsx:342`），需求 4.2 的「下次打开菜单重新探测」端到端不可观察——`tasks.md:196,200` 已登记给 8.1 |
| S11 | 错误面 | 9 码不增不减；`tried` 从定位 → 运行时 → 路由同义 | ✅ | `open-editor.ts:47-57`（满键 Record）、`editors.ts:234-256`、`locator.ts:82-84`；`protocol.ts:88-107` 码集合未变 |
| S12 | 图标请求：IconRoute ↔ EditorRuntime/IconStore | 「判已装 → 取字节」各一次 | ❌ | `routes/icons.ts:70-77,108` 先跑**全量** `detect()`（34 项一轮 pass）+ `115` 再 `iconStore.load` → `icons.ts:350` → `iconSourceOf` 第二轮 pass。每次 `GET /icon/<id>` 都付一次 34 项全量探测（不被图标缓存吸收），判「已装」因此有**两处**判据；实测测试面看不到：`tests/routes/icons.spec.ts:95` 把 store 与 runtime 双双 mock。macOS 上该 pass 每轮含一次**同步** `xcode-select -p`（`editors.ts:135-143` `execFileSync`，`xcode` 行 darwin 链只有这一条：`editor-catalog.ts:273-276`）；win32 每轮 3 次 `reg.exe`（2 App Paths 根 + Uninstall）。菜单 K 行 = K 次全量探测 |

## 冲突假设 / 共享状态不一致

1. **注册表根序（S2）**：2.1 的「用户级覆盖系统级」与 1.3/需求 1.1 的「HKCU 先于 HKLM」是两种不同语义。覆盖=单值，丢系统级回退；单测只固化覆盖（`windows-registry.spec.ts:242`），3.2 矩阵未覆盖「HKCU 陈旧 + HKLM 有效」这一格。
2. **desktop 一次枚举（S3）**：`design.md:444` 不变量 vs 实现逐 id `exists`；豁免理由（无目录列举能力）因 3.1 新增 `readDir` 而失效，登记未复评——属「后续任务改了前序任务的豁免前提」这一类跨任务盲区。
3. **两套缓存语义未串用**（`design.md:664` 要求分离）：探测缓存只写非空（`editors-api.ts:69-70`）；图标缓存成功与失败都缓存 promise（`icons.ts:344-372`）。二者互不借用 ✅，但副作用「重装/换图标需重启 dsh web」仅在 `docs/limits/open-in-editor.md:36` 说明，未在 spec 的 Data Models 侧呼应（非冲突，属口径单边）。
4. **同名注入项的缺省不同源**：`run` 两套实现——`editors.ts:151-163`（10s / 8 MiB）与 `icons.ts:113-128`（5s / 1 MiB）；`exists` 两套——`editors.ts:126-132`（抛错归一为不存在）与 `icons.ts:135`（`existsSync` 直调，靠外层 `try` 兜）。设计允许各自注入（`design.md:298`），但同概念双缺省易在调参时漂移。
5. **`EDITOR_SPECS` 类型偏差**：`editor-catalog.ts:632` 为 `Readonly<Record<string, EditorSpec>>`，`design.md:350` 写 `Record<EditorId, EditorSpec>`（`tasks.md:172` 已登记为 20261113 沿袭）。
6. **design 文档内部不一致**：`design.md:413` 写「提供 `resolveEditor(id)`」，同名接口 `:437` 与实现均为 `resolve(editorId)`（`locator.ts:86-89`）；`:412` 注入面清单仍缺 `readDir` / `env` / `developerDirectory`（`tasks.md:183` 已登记 8.1）。
7. **同一组件两份矩阵测试**：`tests/behaviors/editor-locator.spec.ts`（3.1，`dd3438b0`，593 行）与 `tests/behaviors/locator.spec.ts`（3.2，`0c42e6f9`，720 行）管同一组不变量（应用根顺序、`open -a`、App Paths、TryExec 校验、scan 版本排序、单次 pass 计数、`tried`），各自维护独立 harness（`editor-locator.spec.ts:82-105` / `locator.spec.ts:100-124`）；`design.md:700` 的测试策略只列 `locator.spec.ts`。名册或语义一变要改两处，两处不同步不会红。

## 边界违规

**实质项（建议 8.1 裁定或改）**

1. **路由层承担「已装」业务判据 + 双重探测**（S12/B1）：`design.md:299` 只声明路由依赖 host 组件、`:124` 规定「client 只做呈现与去重」之外的判据不双重实现；实际「是否已装」在 `routes/icons.ts:70-77`（`detect().some`）与 `editors.ts:258-262`（`iconSourceOf` 未装回 `null`）各判一次。`isInstalled` 系 20261113 沿袭（`git show 96e9c61b:.../routes/icons.ts` 已有 `:69,107`），但本规格把它挂在**每 pass 建新实例**的定位器上，代价被放大（见 S12 的同步 `xcode-select`）。
2. **上游留下未被消费的判据导出**：`desktop-entries.ts:193` 的 `executableOf`（「先 TryExec 后 Exec」）在生产代码零调用，只被自己单测用（`tests/behaviors/desktop-entries.spec.ts:167-172`）；3.1 在 `locator.ts:352-372` 另写一遍同义判定（多了存在性校验）。同一判据两处，且测试守着没被生产用到的那一份——这正是「为集成方便嵌到上游」的反向残留。
3. **设计未声明的新依赖**：`icons.ts:29` 直接 import `desktop-entries.ts`（`findDesktopEntry`/`parseDesktopEntry`/`xdgDataDirectories`）——架构图 `design.md:102-113` 无 `DESK → ICON` 边，Components 表 `:298` 的关键依赖只写「EditorRuntime + 注入 run/fs」；`routes/icons.ts:28` 直接读 `shared/editor-catalog.ts` 的 `EDITOR_ORDER`（`:299` 未列 routes→shared 边）。两处都低危（同层复用 / 名册校验），但属隐藏依赖，4.2 与 2.2 从此有耦合。

**登记性（文档面 / 已授权，不阻塞）**

4. **6.1 轻微超出票面文件清单**：`d9d567e3` 改 `src/client/components/workspace-menu/rows.tsx`（2 处注释），不在 `tasks.md:114` 点名的七处源码清单内；内容纯注释（「终端条件剔除 → 组内去重」口径），无行为改动，属判据改写的连带。
5. **`.desktop` 被解析两次**：定位 pass 走 `DesktopIndex`（`locator.ts:352-372`），取图 pass 重找并重解析（`icons.ts:311-331`）——跨 pass 不可复用（`IconSource.desktop` 只带 `desktopId`，`editor-catalog.ts:51-62`）；设计允许，但未在任何一处登记这一重复 IO。
6. **Revalidation 复核缺口（部分）**：`EditorInternals` 变宽（1.5 三项 + 3.1 两项）后，`design.md:586` 要求的「`src/index.ts` 与 5 处 harness 复核」在 `src/index.ts` 侧成立（`index.ts:82` 不传 internals，全走 `resolveInternals` 缺省），harness 侧因 K7 的双矩阵文件而未真正收敛到一份；`design.md:412` 注入面清单本身未改（已登记 8.1）。

**Revalidation Trigger 正向复核结论**（逐条查过）

- R1 名册形状变化 → `editor-catalog.spec.ts` 随三票更新 ✅；harness 更新 ✅（但见 K7）。
- R2 `resolved` 语义变化 → 线字节不变，`protocol.ts:40-56` 注释已改；client 只做 `typeof string` 形状校验、不渲染该字段（`editors-api.ts:33`）→ 无需改，已核 ✅。
- R3 `IconStore.load` 形状变化 → 图标路由已取 `contentType`（`routes/icons.ts:123-127`）；client 图标组件只用 `src`/`onError`（`icon.tsx:60-70`），触发条件实际不成立，由 `tests/routes/icons.spec.ts` 两种媒体类型兜住 ✅。
- R4 可见行判据变化 → 62 行三处同形断言已重算（`88aa76e9`：`open-in-app-menu.spec.tsx` / `service-face.spec.tsx` / `workspace-menu.spec.tsx`）✅。
- R5 定位器新增字段 → `docs/limits/open-in-editor.md:35` 的「未在真实 Windows / Linux 验证」已落（15efa94e）✅。
- 额外：名册基数 35 → 34 的相邻面——`dsh-git-worktree` 只经 `openInEditorMenu` 服务面取组件（`packages/dsh-git-worktree/src/client/index.ts:456`、`worktree-manager-modal.tsx:64`），不持行集合或名册副本 → 无需改 ✅；根 `README.md:9` 与包 `README.md:54` 已改 34 项口径 ✅；`20261113` 历史 spec 仍是 35 项（历史 spec 不回头改，属既有惯例）✅。

## 结论

**GO-ready，无阻塞违规。** 13 条发现，其中实质 7 条（S2 注册表根序语义、S3 desktop 一次枚举不变量与失效豁免理由、S12 图标请求双重探测、K4 注入面双缺省、K7 两份矩阵测试、V2 未消费的 `executableOf`、V3 未声明依赖），登记性 6 条（K3/K5/K6/S10/V4/V5/V6 中未计入实质者）。

建议 8.1 收口时按此优先级处理：① S2、S3（真语义差异，要么改实现要么改 spec 口径）；② S12（可只走 `iconStore.load`、删 `isInstalled`，或把 detect 结果在 store 内复用）；③ K7 合并双矩阵；④ V2 删或让 locator 复用；⑤ V3/K4/K6 在 design 依赖表与注入面清单补登记。
