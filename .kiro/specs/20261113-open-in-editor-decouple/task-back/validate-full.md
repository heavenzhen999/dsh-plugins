# 特性级校验（全量）· 20261113-open-in-editor-decouple

RC=0（包内全量测试：28 文件 / 504 用例）｜RC=0（仓库全量门禁 `check:all` 9 段）｜RC=0（`pnpm smoke` 8 插件真 boot）——失败清单：（无）。

> 修订记录：初版落盘于第二轮收尾（`pnpm smoke` 因本机无 `dsh` CLI 记为环境缺件）。本次为**第三轮**就地改写（2026-11-21）：代码在 16.1 回退后与本轮起点等价，但按「新鲜证据」口径仍重跑一次 test / `check:all` / `smoke`；覆盖矩阵增至 38 条（新增需求 1.8 / 1.9）；未满足项与证据自洽核对按第三轮实测重写。16 组（macOS 启动改 `open -a`）已整体回退，其实证保留在 `installed-rows-verify.md`。

## 结论

**NO-GO**（按裁决带一处已知缺口收口，不再整改）

- 三条全量证据的退出码均为 `0`：包内 28 文件 / 504 用例全绿；`check:all` 9 段全 `ok`；`pnpm smoke` 8 个 bundle 真 boot、零未激活条目、根路径 303。
- 需求覆盖 38/38 条均有实现位与测试位；**未满足需求 ID：2.1**——`vscode` / `vscodeinsiders` 两行的启动目标在名册里指向不存在的 `Contents/MacOS/Electron`（VS Code 官方打包的主程序名为 `Code`），点开返回 `command-not-found`。本机实测见 `installed-rows-verify.md`。
- 该缺口已按 2026-11-21 的裁决登记进 `docs/limits/open-in-editor.md` 的「已知功能缺口」，修复（macOS 启动改 `open -a` + 跨平台定位器）转交新 spec `20261121-open-in-app-cross-platform`；本 spec 的 16 组已整体回退，不承接实现。
- 因存在上述未满足需求，判 `NO-GO`——这是「带已知缺口收口」的诚实表述，不写成「全部通过」。

## 测试与门禁证据

| 项 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 包内全量测试 | `pnpm -C packages/dsh-open-in-editor exec vitest run --maxWorkers=1` | 0 | 28 文件 / 504 用例通过，0 失败；原始输出 `task-back/validate-full.log` 的 TEST 段 |
| 仓库全量门禁 | `pnpm check:all` | 0 | 9 段全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；同日志 GATE 段 |
| 启动冒烟 | `PATH=<dsh 包装> pnpm smoke` | 0 | `dsh 0.2.2-rc.2`，临时 DSH_HOME 与仓内 profile 隔离；8 个 bundle 挂载、零未激活条目、根路径 303；同日志 SMOKE 段 |


## 覆盖矩阵（38 条，以 `requirements.md` 的 ID 全集为准）

| 需求 ID | 实现位 | 测试位 | 状态 |
| --- | --- | --- | --- |
| 1.1 | `src/shared/editor-catalog.ts:82` `EDITOR_ORDER` / `:58` `EditorSpec` + `src/client/components/menu/app-labels.ts:32` `APP_LABEL_KEY` | `tests/shared/editor-catalog.spec.ts:79` 名册 id 无重复；`tests/client/components/menu/app-labels.spec.ts:61,66,73` 34 项保序 + qoder 末位 + 顺序 ≡ `EDITOR_ORDER` | 满足 |
| 1.2 | `src/behaviors/core/editors.ts:193` `appSourceOf` / `:214` `resolveTarget`（macOS 只认声明的 bundle） | `tests/routes/editors.spec.ts:226,240`；`tests/behaviors/editors-core.spec.ts:304`「M1 只装命令行、未装应用 → 该行不出现」、`:325`「M4 开发者目录指向命令行工具 → Xcode 不出现，且不按命令名兜底」 | 满足 |
| 1.3 | `src/client/components/menu/editors-api.ts:65` `listInstalledEditors`（只调本包路由）+ `src/client/components/menu/icon.tsx` | `tests/client/components/menu/editors-api.spec.ts:97`「名册 35 项逐项落在本包前缀，且路径里不出现官方前缀」、`:193`「POST 本包打开路由 + JSON body {editorId, cwd}」；`tests/client/components/menu/builtin-editors.spec.ts:141`（以本包探测为输入） | 满足 |
| 1.4 | `src/behaviors/core/icons.ts:184` 单次提取 → `src/routes/icons.ts:122` 200 `image/png` → `src/client/components/menu/editors-api.ts:98` `iconUrl` | `tests/behaviors/icons.spec.ts:111`「声明存在时读 cfBundleIconFile、补 .icns 后缀并转 128px PNG」、`:140`「声明缺失时扫资源目录取首个 .icns」、`:222`「Finder.app 经真实 plutil + sips 得到 128×128 PNG 字节」；`tests/routes/icons.spec.ts`（200 + content-type）；`tests/client/components/menu/icon.spec.tsx:97`「名册每项先渲染 img，地址是本包图标路由」 | 满足（真图标外观需人工抽验） |
| 1.5 | `src/client/components/menu/icon.tsx`（`onError` 回落）+ `src/client/components/menu/icon-paths.ts` | `tests/client/components/menu/icon.spec.tsx:135`「图像加载失败 → 改渲染该 id 的线稿」、`:148`「未知 id 图像 404 → 回兜底图形」、`:162`「任何状态下都有可见节点，绝无空白图标位」；`tests/routes/icons.spec.ts:202`「已装但提取失败（IconStore 回 null）→ 404，不当作 5xx」 | 满足 |
| 1.6 | `src/shared/editor-catalog.ts`（qoder 项）+ `src/client/components/menu/app-labels.ts:35` `appLabelKeyOf` | `tests/client/components/menu/icon.spec.tsx:54`「名册 35 项每项都能取到兜底线稿（无空图形）」、`:63`；`tests/client/i18n/locales.spec.ts:262`（`app.qoder` 成对存在） | 满足 |
| 1.7 | `src/client/i18n/index.ts`（zh/en 双表）+ `src/client/components/menu/app-labels.ts:35` | `tests/client/i18n/locales.spec.ts:274`「L1g 语言切换后 Qoder 行文案即时更新」；`tests/client/components/menu/service-face.spec.tsx:348`「F2b 语言切换（locale 订阅唤醒）→ 触发器与卡片文案当帧重算」 | 满足 |
| 1.8 | `src/client/components/menu/visible-editors.ts` 的 `visibleEditorIds`（已装集合与终端族有交集 → 移除泛化 `terminal` 行；族成员按名册顺序各自成行） | `tests/client/components/menu/visible-editors.spec.ts`（15 用例：8 项 `it.each` 逐个成行、整族命中、泛化行让位、行序）；`tests/client/components/menu/open-in-app-menu.spec.tsx:343`（逐个成行的反转断言）；真机 `task-back/terminal-rows.md`（本机已装 4 → 可见 3） | 满足 |
| 1.9 | 同上（保留分支：已装集合与终端族无交集时保留 `terminal` 行） | `tests/client/components/menu/visible-editors.spec.ts`（保留分支用例）；`tests/client/components/menu/open-in-app-menu.spec.tsx:343-349`；本机装了 Ghostty，正向分支不可复现，按实测记缺项 | 满足（本机实测缺项，单测守护） |
| 2.1 | `src/routes/open-editor.ts:112` 200 `{result}` + `src/behaviors/core/editors.ts:281` `launch` | `tests/routes/open-editor.spec.ts:109`「合法请求 → 200 + {result}，launch 收到 (editorId, cwd)」、`:325`「名册 35 项逐项过校验」 | 满足（真机点击 34 项需人工抽验） |
| 2.2 | `src/client/components/menu/editors-api.ts`（探测/打开只发本包路由）；`src/routes/open-editor.ts:60` `writeCodeError` | `tests/client/components/menu/open-in-app-menu.spec.tsx:482`「点击任一编辑器行 → POST 本包打开路由（editorId + 当前目标路径），不经任何第二通道」、`:679`「主按钮默认编辑器就是 qoder 时同样走本包打开路由」；`tests/client/components/menu/editors-api.spec.ts:97`（路径不含官方前缀）、`:193` | 满足（官方通道缺席下的真实启动需人工抽验） |
| 2.3 | `src/client/components/menu/open-in-app-menu.tsx`（失败不关菜单、不写记忆） | `tests/client/components/menu/open-in-app-menu.spec.tsx:516`「打开失败（502 launch-failed）→ 不关菜单、不写记忆、行内当前语言提示 + onError 一次」、`:540`「未提供 onError → 失败仅体现在组件内错误态（不抛错、不 console.error）」 | 满足 |
| 2.4 | `src/behaviors/core/editors.ts:256` `isSsh()` → `launch-failed` + `reason: 'ssh-session'` | `tests/routes/open-editor.spec.ts:281`「SSH 会话 → 502 launch-failed + detail.reason=ssh-session」 | 满足 |
| 2.5 | `src/client/components/menu/open-in-app-menu.tsx`（inFlight 门）；`src/client/components/workspace-menu/rows.tsx` | `tests/client/components/menu/open-in-app-menu.spec.tsx:555`「启动进行期间重复点击被忽略」；`tests/client/components/menu/workspace-menu.spec.tsx:273`「同一行连点两次（首请求在飞）→ 底层调用只发生一次」、`:282` | 满足 |
| 3.1 | `src/client/components/settings/open-in-editor-settings-card.tsx`（三开关、无勾选项、无命令表） | `tests/client/components/settings/settings-card.spec.tsx:132`「卡内只有三个开关、默认全开，且无勾选项 / 无自定义命令表 / 无保存按钮」 | 满足 |
| 3.2 | `src/shared/config.ts` `CONFIG_DEFAULTS`（三键全 true）+ `src/behaviors/config.ts` schema `.default(true)` | `tests/behaviors/config.spec.ts:47`「三键 schema default 全为 true」、`:51`、`:61`；`tests/client/components/settings/settings-card.spec.tsx:132` | 满足 |
| 3.3 | `src/client/components/workspace-menu/mount.ts:95` 双布尔门 + `src/client/components/workspace-menu/rows.tsx:182` `visibleWorkspaceItems` | `tests/client/components/menu/workspace-menu.spec.tsx:449`「四种布尔组合：仅 (true, true) 注入编辑器行，其余组合零行」、`:295`「点击工作区触发按钮 → viewport 末尾出现注入行」 | 满足 |
| 3.4 | 同上（门为假零注入） | `tests/client/components/menu/workspace-menu.spec.tsx:436`「editorRows() 返回 false → 零编辑器行、无 marker 残留」；`tests/client/components/menu/service-face.spec.tsx:711`「开关关闭：服务面菜单只剩复制行，零编辑器行」 | 满足 |
| 3.5 | `src/client/components/menu/register.ts`（每次现读、不缓存快照） | `tests/client/components/menu/register.spec.ts:113`「每次现读（不缓存快照）——快照变 → 读到新值」；`tests/behaviors/index.spec.ts:202`「volatile-update → 重判门控」、`:226`「值变更后立即生效（无需重建 runtime）」 | 满足 |
| 3.6 | `src/shared/config.ts` + `src/behaviors/config.ts`（经 `ctx.config` 持久化） | `tests/behaviors/config.spec.ts:68`「round-trip：显式 false 被保留（不被默认值覆盖）」；`tests/client/components/settings/settings-card.spec.tsx:152`「三行各自单键写入：拨动即写回」 | 满足（跨会话持久化由平台配置层承载，包内只验 round-trip） |
| 3.7 | `src/shared/config.ts` 三键独立 | `tests/client/components/menu/register.spec.ts:81`「两个布尔各自独立：显式 false 才关」；`tests/client/components/settings/settings-card.spec.tsx:205`「注入编辑器行开关关闭后自身仍可切换」 | 满足 |
| 4.1 | `src/client/components/workspace-menu/rows.tsx:115` `WorkspaceMenuRow`（`data-default` + 「默认」标记）；`src/client/components/menu/open-in-app-menu.tsx`（`selected`/`selection=fill`） | `tests/client/components/menu/workspace-menu.spec.tsx:217`「默认态：isDefault 为真时行带 data-default + 「默认」标记」；`tests/client/components/menu/open-in-app-menu.spec.tsx:611` | 满足 |
| 4.2 | `src/client/components/menu/visible-editors.ts:68` `defaultEditorId`（记忆项在可见列表内则取之） | `tests/client/components/menu/open-in-app-menu.spec.tsx:611`「默认态落在记忆项：菜单选中态 + 主按钮指向同一项」；`tests/client/components/menu/service-face.spec.tsx:444` | 满足 |
| 4.3 | `src/client/components/menu/visible-editors.ts:68`（记忆不可见 → 首个） | `tests/client/components/menu/open-in-app-menu.spec.tsx:626`「记忆不可见 → 默认态落在可见列表首个」；`tests/client/components/menu/service-face.spec.tsx:460` | 满足 |
| 4.4 | 同上（无记忆 → 首个） | `tests/client/components/menu/open-in-app-menu.spec.tsx:603`「无记忆 → 默认项落在可见列表首个（名册顺序，不是探测返回序）」 | 满足 |
| 4.5 | `src/client/components/menu/builtin-editors.ts`（Qoder 位置替代）+ `src/client/components/menu/visible-editors.ts:86` `resolveVisibleEditors` | `tests/client/components/menu/builtin-editors.spec.ts:69,74,79,84`（三种替代落位 + 未装原样返回）；`tests/client/components/menu/service-face.spec.tsx:610`「分歧回归：vscode / cursor 都未装而 qoder 已装 → 两处行序与默认项仍相等」 | 满足 |
| 5.1 | `src/client/components/settings/open-in-editor-settings-card.tsx`（无命令区块） | `tests/client/components/settings/settings-card.spec.tsx:132`；`tests/client/i18n/locales.spec.ts:224`「被下线能力的键不再存在：customCommands.* 全族」 | 满足 |
| 5.2 | `src/client/components/menu/open-in-app-menu.tsx` / `src/client/components/workspace-menu/rows.tsx`（无 `cmd:` 分支） | `tests/client/components/menu/open-in-app-menu.spec.tsx:169`「名册行 → 分隔线 → 复制目录行，无任何自定义命令行」；`tests/client/components/menu/workspace-menu.spec.tsx:245`「Qoder 行走同一路由（不再有 cmd: / 官方 app 分流）」；`tests/client/components/menu/service-face.spec.tsx:428` | 满足 |
| 5.3 | `src/routes/index.ts:32` `makeRoutes`（三条路由、无 `/run`）；`src/index.ts`（无 `registerCommands`）；`src/shared/protocol.ts`（删 run 常量与自定义命令线类型） | `tests/routes/index.spec.ts:156`「组合本面三条动作路由，顺序即注册顺序」；`tests/behaviors/index.spec.ts:246`「apply 不再注册任何斜杠命令」 | 满足 |
| 5.4 | `src/behaviors/config.ts`（schema 只认三键，未知键忽略） | `tests/behaviors/config.spec.ts:74`「旧两键残留时加载不抛错，其余键照常生效」 | 满足 |
| 6.1 | `src/client/i18n/index.ts` `menu.item.copyPath` zh | `tests/client/i18n/locales.spec.ts:219`「复制目录文案：zh 为「复制目录」」 | 满足 |
| 6.2 | 同上 en | `tests/client/i18n/locales.spec.ts:219`（同用例 en 分支） | 满足 |
| 6.3 | `src/client/components/menu/open-in-app-menu.tsx` / `src/client/components/workspace-menu/rows.tsx:68` `COPY_PATH_ITEM`（写剪贴板） | `tests/client/components/menu/open-in-app-menu.spec.tsx:441`「A11b 复制成功 → 写剪贴板（resolvedPath）并关菜单」；`tests/client/components/menu/service-face.spec.tsx:516`「复制行点击（四 props）→ 写入该 path 并关菜单」 | 满足 |
| 7.1 | `src/client/components/menu/service.ts:15` `OPEN_IN_EDITOR_MENU_SERVICE` / `:18` 服务面契约 + `src/client/components/menu/visible-editors.ts:86` 唯一计算点 | `tests/client/components/menu/service-face.spec.tsx:600`「共用计算是唯一真源」、`:622`「工作区行装配 == 共用计算输出」、`:631`「会话头菜单与服务面：行集合、默认态与图标面逐项相同」、`:664`「工作区行图标与另两处同形」 | 满足 |
| 7.2 | `src/client/components/workspace-menu/mount.ts:95` 门 + 服务面共用同一布尔读面 | `tests/client/components/menu/service-face.spec.tsx:711`「开关关闭：服务面菜单只剩复制行」；`:500`「git-worktree 弹窗真实调用（path + onError）→ Qoder 行在、vscode 行不在」 | 满足 |
| 8.1 | `packages/dsh-open-in-editor/README.md:3,54-61,92-98` + 根 `README.md` 包表行 | 门禁 `check:repo` 的 `docs` 段（README/limits 口径）；`check:all` RC=0 | 满足（由门禁守护，无包内单测） |
| 8.2 | `docs/limits/open-in-editor.md:3,34-38,45`（原条目就地改写、无自定义命令整段） | 门禁 `check:repo` 的 `limits` 段（三节）；`check:all` RC=0 | 满足（由门禁守护，无包内单测） |
| 8.3 | `package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`README.md:3`、`README.md:122`、`tests/client/components/settings/settings-card.spec.tsx:298,300`、`docs/limits/open-in-editor.md:3` —— 6 文件 8 值实测全为 `0.11.0` | `tests/version.spec.ts:17,26`；`settings-card.spec.tsx:298,300`（改版本必红）；门禁 `check:repo` limits 段 | 满足 |

## 跨任务一致性核对

1. **路由条数与形态**：`src/routes/index.ts:32-40` 注册 3 条（`editors` GET、`icons` prefix、`open-editor` POST）。包 `README.md:92-98` 写「三条 host 路由」并逐条对应；`docs/limits/open-in-editor.md:45` 亦为「三条 host 路由」且逐条点名。**一致**（`tests/routes/index.spec.ts:156` 守「组合本面三条动作路由，顺序即注册顺序」）。
2. **错误信封**：`src/routes/editors.ts:36` 403 `loopback-denied` 信封、`:43` 405 裸码 + `allow`；`src/routes/open-editor.ts:60-61` `writeCodeError` 一码一信封；`src/routes/icons.ts:86` 403 信封、`:92` 405 裸码 + `allow`、`:101/108/116` 404 裸码。与 `design.md:720-729`（Error Categories 表，本次校正后行号）逐条吻合：403 发信封、404/405 为裸状态码、9 码集合不因图标端点扩码（`src/shared/protocol.ts:83-91` 实测仍为 9 码）。**一致**。
3. **图标口径**：host 提取 `src/behaviors/core/icons.ts:37` `ICON_SIZE_PX = 128` / `:225` 每 id 一个 promise 缓存（成功与失败都缓存）；端点 `src/routes/icons.ts:31` `image/png` + `private, max-age=86400`、失败 `no-store` + 404；client `src/client/components/menu/icon.tsx` 先 `<img src={iconUrl(id)}>` 再 `onError` 回线稿；`docs/limits/open-in-editor.md:34,36` 与 `README.md:6,56` 同口径（128px PNG、随包只带线稿、失败回线稿且结果缓存、不出现空框）。**四处一致**。
4. **已装判定**：`src/shared/editor-catalog.ts:65-72`（`macApp` / `macExecutable` / `macDeveloper` / `replacedByQoder` 字段）↔ `src/behaviors/core/editors.ts:193-228`（macOS 只认声明安装源；`xcode` 走 `xcode-select -p` 且需以 `.app` 结尾；未声明的行退回命令名解析）↔ `README.md:55`（同一表述，并写明「判定与启动同源」）↔ `docs/limits/open-in-editor.md:37,38`（探测缓存不自愈、Qoder 无开关只由已装判定决定）+ `:35`（Windows/Linux 图标缺口登记）。**四处一致**，无缺口未登记项。
5. **图标平台覆盖的登记位置**：`docs/limits/open-in-editor.md:35` 已登记该缺口，`design.md:68` 已列 Revalidation Trigger（Windows / Linux 补实装时同步改写 limits 与 client 兜底口径）。**三处一致**（此项的历史见「已闭环记录」）。

## 已闭环记录

- **design.md Revalidation Triggers 缺条目（初版报告点名的设计缺陷）**：初版报告落盘于 18:10:19，彼时 `design.md:60-68` 的 Revalidation Triggers 缺「Windows / Linux 图标提取不实现」一条，与彼时 `design.md:774`「并列入 Revalidation Triggers」自相矛盾。**控制器于 18:10:52 已补齐**：`design.md:68` 新增「图标提取的平台覆盖变化（日后补 Windows / Linux 实装）→ limits 的『已知功能缺口』与 client 兜底口径需同步改写」；同次修订把 Overrides 表 `design.md:78`（原「35 项图标全部随包」）与 `design.md:81`（原「打包图标」）改为「运行时从已装应用读出、取不到回落随包线稿」的新口径。该项**已闭环**，不再计入未满足项或阻断项。

## 设计端到端对齐核对

`design.md` 声明的组件逐个找落点，**全部命中，无缺落点**（组件节号为本轮校正后的行号）：

| 域 | 组件（design 节） | 代码落点 | 判定 |
| --- | --- | --- | --- |
| shared | EditorCatalog（388） | `src/shared/editor-catalog.ts`（`EDITOR_ORDER` / `EDITOR_SPECS` / `EditorSpec` / `TERMINAL_FAMILY:36` / `TERMINAL_ROW_ID:33` / `QODER_ID:24`） | 命中 |
| host | EditorRuntime（434） | `src/behaviors/core/editors.ts`（`detect` / `launch` / `resolveTarget:214` / `spawnCommandOf:235`） | 命中 |
| host | EditorsRoute（466） | `src/routes/editors.ts` | 命中 |
| host | OpenEditorRoute（482） | `src/routes/open-editor.ts`（`writeCodeError:60`） | 命中 |
| host | IconStore（498） | `src/behaviors/core/icons.ts`（`makeIconStore:225` 缓存 / `:184` 单次提取） | 命中 |
| host | IconRoute（535） | `src/routes/icons.ts`（`makeIconsRoute:79`，prefix 路由 `:126`） | 命中 |
| client | AppRoster（554） | `src/client/components/menu/app-labels.ts`（`APP_LABEL_KEY:32` / `appLabelKeyOf:35`）+ `src/client/components/menu/visible-editors.ts`（`TERMINAL_FAMILY` 消费 `:19`） | 命中 |
| client | EditorIcon（575） | `src/client/components/menu/icon.tsx` + `src/client/components/menu/icon-paths.ts` | 命中 |
| client | EditorsApi（607） | `src/client/components/menu/editors-api.ts`（`listInstalledEditors:65` / `iconUrl:98` / `resetEditorsApiCache:103`） | 命中 |
| client | OpenInAppMenu（628） | `src/client/components/menu/open-in-app-menu.tsx` | 命中 |
| client | WorkspaceMenuRows / WorkspaceMenuMount（643） | `src/client/components/workspace-menu/rows.tsx`（`WorkspaceMenuRow:115` / `visibleWorkspaceItems:182`）+ `src/client/components/workspace-menu/mount.ts`（`installWorkspaceMenuInjection:95`） | 命中 |
| client | SettingsCard（658） | `src/client/components/settings/open-in-editor-settings-card.tsx` | 命中 |

目录结构计划核对：`design.md:185` 要求删除的 `src/commands/`、`src/routes/run.ts`、`src/behaviors/core/command.ts`、`src/client/components/menu/apps-api.ts`、`src/client/components/menu/run-api.ts` **均不存在**；`design.md:215` 要求的三键配置（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows` 默认全 true）与 `src/shared/config.ts` 实证一致。

反向差异（不构成缺落点，记录备查）：代码中存在 `design.md:164` 起的 Directory Structure 节未登记的文件——`src/client/components/workspace-menu/dom.ts`、`src/client/contracts/slot-contract.ts`、`src/client/behaviors/session-path.ts`、`src/routes/shared/route-deps.ts`、`src/client/components/menu/service.ts`、`src/client/components/menu/visible-editors.ts`；这些为后续任务（12.x）产出的实现面，属「设计清单之外的增量落点」，不影响既有组件的落点判定。

## 未满足项

- **未满足需求 ID：2.1**（`vscode` / `vscodeinsiders` 行点开必败，`command-not-found`）。已登记 `docs/limits/open-in-editor.md`，转交 `20261121-open-in-app-cross-platform`；其余 37 条均有实现位与测试位。
- **仅人工核验（不计为未满足）**：
  1. 需求 1.4 / 1.5 的真图标外观：本机已装三项（`finder` / `vscode` / `ghostty`）已做**字节级**核验——IconStore 产出的 128px PNG 与应用 bundle 内 `.icns` 经 `sips -Z 128` 转出的产物逐字节相同（`installed-rows-verify.md`、`icons-manual.md` 的 14.5 节）。Xcode 行本机不出现（`xcode-select -p` 指向 CommandLineTools）、Qoder 未装，两行不可抽验。
  2. 需求 2.1 的真机点击启动 34 项逐项：本机只装 3 项，其中 `ghostty`（200 + 进程核验）与 `finder`（`open -a Finder` 200）已实跑，`vscode` 实测失败（即上述缺口）；其余 32 项本机无法验证。
  3. 需求 3.6 的跨会话保持：包内只验配置 round-trip，真实持久化由平台 `ctx.config` 承载，未在自动化中闭环。
- **冒烟缺件已消除**：第二轮记为环境缺件的 `pnpm smoke`，本轮以 DSH 检出 `apps/cli/lib/bin.js` 作 `dsh` 包装后跑通（RC=0）。


## 证据自洽核对（第三轮）

- 三份证据同一次产生：`task-back/validate-full.log` 的 TEST / GATE / SMOKE 三段在**同一次调用**里串行落盘，未各跑一次。
- 提交前另跑过一次 `pnpm check:all`（`/tmp/gate-final.log`），用途是修正提交信息类型（`check:git` 的 type 白名单与首行 ≤72 字符）后的复验，结论与上文一致。
- 证据时效：最后一次代码改动是回退提交 `747b3917`（内容等价于 14.5 收口点 `73bd7f32`），三份日志均晚于它。
- 版本串：6 文件 8 值实测仍为 `0.11.0`（本 spec 未改版本）。
- 任务级评审的局部自跑不属特性级证据重跑：`impl-*.log` / `review-*.log` 是各票定向 `vitest run` 的局部日志。

退出码：0（包内测试 0 / 全量门禁 0 / 冒烟 0；本文件证据产出成功）