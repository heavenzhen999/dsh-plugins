# 设计前勘察：open-in-app 跨平台（discovery）

锚点约定：`E:` = `packages/dsh-open-in-editor/src/behaviors/core/editors.ts`，`I:` = 同目录 `icons.ts`，
`X:` = `src/behaviors/core/exec.ts`，`C:` = `src/shared/editor-catalog.ts`，`P:` = `src/shared/protocol.ts`，
`V:` = `src/client/components/menu/visible-editors.ts`，`B:` = `src/client/components/menu/builtin-editors.ts`；
官方 `OC:` = `~/Workspaces/deepseek-harness/packages/host/open-in-app/src/catalog.ts`，
`OR:` = 同目录 `resolver.ts`，`OI:` = 同目录 `icons.ts`。`R:` = `…/20261113-open-in-editor-decouple/design.md`。

## 1 扩展点：四件事的现位置与调用链

| 能力 | 实现位置 | 调用链（自上而下） |
|---|---|---|
| 定位/已装判定 | `E:214 resolveTarget`（darwin 先看安装源，其余平台走候选序列）；`E:193 appSourceOf`（`macApp` 存在性 / `macDeveloper` → `xcode-select -p`）；`E:181 resolveFirst`；`E:171` 注入的 `developerDirectory`；名册源 `C:65/67/69` | `routes/editors.ts:51` → `E:240 detect` → `resolveTarget` → `appSourceOf` \| `resolveFirst` → `E:158 defaultResolveExecutable`（`ctx.subprocess.resolveExecutable`） |
| 启动形态 | `E:235 spawnCommandOf`（包装行走 `open`）；`E:146 usesOpenWrapper`（判 `args[0]==='-a'`）；`E:97 expandTemplate`；`X:47 launchDetached`（`X:13` 观察窗 1200ms） | `routes/open-editor.ts:98` → `E:252 launchEditor`（名册校验 → SSH → `resolveTarget` → `spawnCommandOf` → `launch` → `OpenEditorResult`） |
| 图标取用 | `I:220 makeIconStore`（`I:225` 每 id 一个 promise，成功/失败都缓存）；`I:157 bundleOf`（**靠 `detect().resolved` 去后缀反推 bundle**）；`I:129` `plutil`；`I:188 extractFromBundle` + `sips`；`I:227` 非 darwin 直接 `null` | `routes/icons.ts:81`（路由内自建 store）→ `:107 isInstalled`（`detect`）→ `:114 load` → `bundleOf` → `extractFromBundle` |
| `resolved` 语义 | `P:52`「可执行文件绝对路径」；darwin 命中 `macApp` 时**恒为** `<bundle>/<macExecutable>`（`E:218-222`），非 darwin 为 PATH 解析值；命中失败为 `null`（未装项不出行） | 消费方三处：`I:157` 反查 bundle；`E:263` 启动命令（包装行除外）；`routes/open-editor` 回显 `OpenEditorResult.resolved`（`E:279`）；client `editors-api.ts:34` 只做 `typeof string` 形状校验 |

结论：`resolved` 同时承担「启动命令」与「图标 bundle 载体」两种语义，跨平台后必须拆开（否则 Windows 上 exe 路径无法承载 Linux desktopId / Windows icon 源）。

## 2 注入面（现状 vs 缺口）

| 注入点 | 现状 | 位置 | 新平台所需 |
|---|---|---|---|
| 平台 | 有 | `E:169`、`I:221`（缺省 `process.platform`） | 够用；但 `EditorSpec` 无分平台声明，靠 `if (platform === 'darwin')` 单分支 |
| PATH 解析 | 有 | `E:68` `resolveExecutable` | 够用（Windows 走 `PATH`+`PATHEXT` 由平台包负责） |
| 文件存在性 | 有 | `E:74` `exists`（只判存在，**不读内容、不展开 `~`**） | 用户级 `~/Applications` 需 home 展开（见 §6-4） |
| 文件读取 | 有但仅图标层 | `I:62 IconFs`（mkdtemp/readFile/readdir/remove） | Linux `.desktop`、Windows 图标产物需同类读面，但 `EditorInternals` 目前拿不到 |
| 子进程捕获输出 | 有但仅图标层 | `I:78` `run(command,args)=>Promise<string>` | Windows 注册表（`reg.exe`）与 PowerShell 图标需要它出现在**定位层**；当前定位层只有 `resolveExecutable` |
| `xcode-select` | 有 | `E:76` `developerDirectory`（`E:111` 缺省实现，超时 3000ms） | 够用 |
| `plutil` / `sips` | 有 | 经 `I:135` / `I:199` 的 `run` | 够用 |
| **Windows 注册表** | **无** | — | 新增：官方 `OR:274 parseRegistryDump`（按 `REG_SZ\|REG_EXPAND_SZ` 列匹配，不依赖本地化标签）、`OR:301 readWindowsRegistryView`（App Paths + Uninstall 三类根）、`OR:335 RegistryViewOnce`（一 pass 只读一次） |
| **Linux `.desktop`** | **无** | — | 新增：官方 `OR:381 parseDesktopEntry`（只取 Exec/TryExec/Icon）、`OR:395 xdgDataDirectories`、`OR:405 findDesktopEntry`、`OR:436 execCommand` |
| Windows 图标 | 无 | — | 官方 `OI:99` 生成 PowerShell 脚本 + `System.Drawing.Icon::ExtractAssociatedIcon`（32px），`OI:112` 以 `-File` 传参避开引号面 |
| Linux 图标 | 无 | — | 官方 `OI:141` 走 `desktopApplicationIcon(Icon=, xdg dirs)`，可能回 **SVG**；而本包路由固定 `content-type: image/png`（`routes/icons.ts:31`）且 `IconStore.load → Buffer\|null`（`I:52`）不携带媒体类型 |

## 3 落点约束

- 路径深度上限 **6 段**（条款 `R-1-CM-NAME-3`）：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts` 已恰好 6 段 → 新增定位层只能落在 `src/behaviors/core/<name>.ts`（6 段），**不得**再建 `core/locator/` 子目录（7 段，`pnpm lint` 的 `max-path-depth` 会红）。
- `src/` 一级只允许五面 + `shared/`（`R-1-CM-NAME-6`，由 `check:repo` 的 **halves** 段判，不是 faces 段）；新增 `src/host/`、`src/platform/` 一律违规。`src/behaviors/platform/*.ts` 合法（6 段）但会新增一级面下的二级目录，须同批镜像 `tests/behaviors/platform/`（`R-1-CM-TEST-1`）。
- **faces 段不会撞**：faces 判的是 `src/index.ts` 门面四导出白名单（`R-1-CM-NAME-5`）。只要不建 `src/behaviors/index.ts`（behaviors 面现无 barrel，`src/index.ts:25` 直连实现文件）、不新增 `src/` 一级目录即零命中。相邻段重复（`R-1-CM-NAME-4`）在 `behaviors/core/*` 下不会触发。
- 文件名建议（kebab-case 名词短语，`R-1-CM-NAME-1/2`）：`locator.ts`（定位与解析总入口）、`windows-registry.ts`、`desktop-entries.ts`；图标侧扩 `icons.ts` 内部分支，不另建目录。动作面一动作一文件（`R-2-CM-PKG-7`）只管 `src/routes/`，本次路由动作无新增。

## 4 官方形状（概览，不抄实现）

| locator kind | 解决的问题 | 关键字段（`OC:52-85`） |
|---|---|---|
| `fixed` | OS 自带项，图标路径可信不探测 | `launch` + `iconPath`（任务口径的「9 种」通常指除它之外的定位器） |
| `app` | macOS 在应用目录根下找 bundle | `fsNames`（`OR:462` 在 `applicationRoots` 双根下逐个 join+判目录） |
| `xcode` | 跟随开发者目录（Beta/改名） | 无字段；`xed` 主启动 + `open -a <bundle>` 兜底（`OR:495-505`） |
| `cli` | PATH 名解析，无 shell 无 `which` | `name`/`args`/`requiresDesktop` |
| `file` | 首个存在的候选绝对路径 | `candidates`/`args` |
| `scan` | JetBrains 版本化安装目录，按版本号**数值感知**排序取最新 | `root`/`namePrefix`/`relativeLauncher` |
| `app-paths` | Windows `App Paths` 注册表（HKCU 先于 HKLM） | `exe`/`args` |
| `install-record` | Windows 卸载记录反查可执行（`InstallLocation`+相对启动器，或 `DisplayIcon` 去 `,<index>`） | `displayNamePrefix`/`relativeLauncher?` |
| `github-desktop` | 版本化目录 + 包内 CLI 组合启动（`ELECTRON_RUN_AS_NODE`） | `root` |
| `desktop` | Linux XDG 启动项，`TryExec` 优先，否则 `Exec` 首 token | `desktopId`/`args` |

- 返回语义：`OR:647 resolveOpenInAppApps` → `Map<id, ResolvedLaunch>`，**按 catalog 顺序只含验证通过的项**，SSH 直接空 Map，注册表一 pass 只读一次；单条 `OR:612 resolveLaunch` 按 locator 链「首个命中即赢」，全败 `null`。
- `ResolvedLaunch`（`OR:34`）= `{launch, fallbackLaunch?, icon?}`；`launch` 两态 `argv`（含 `env`/`windowsHide`）| `shell-open`（`OC:26`）。
- 图标源字段形状：`OR:29` 实际是**两态** `{kind:'app-bundle',path} | {kind:'executable',path}`；「第三态」= Linux 上该字段**缺席**，由 `platformSpec.desktopId`（`OC:88-97`）决定图标来源。产物 `OI:23` 是 `{bytes, contentType:'image/png'|'image/svg+xml'}`。

## 5 改造面（文件 × 改什么 × 性质）

| 文件 | 改什么 | 性质 |
|---|---|---|
| `src/shared/editor-catalog.ts` | `EditorSpec` 增分平台定位声明（Windows 来源 / Linux desktopId / macOS `open -a` 启动形态 / 图标源）、组标识；`macApp` 增用户级候选 | 数据 + 类型 |
| `src/behaviors/core/locator.ts`（新） | 平台无关「定位 → 已验证启动目标 + 图标源」；darwin 分支从 `E:193/214` 迁入 | 行为 |
| `src/behaviors/core/windows-registry.ts`（新） | `reg.exe` 解析（App Paths / Uninstall），带回 `(dump) => Map` 纯函数 | 行为（纯解析可单测） |
| `src/behaviors/core/desktop-entries.ts`（新） | `.desktop` 解析与 XDG 目录查找 | 行为（纯解析可单测） |
| `src/behaviors/core/editors.ts` | `EditorInternals` 扩 `readFile`/`run`/`home`；`resolveTarget`/`spawnCommandOf` 改调 locator；`detect` 载荷加图标源字段 | 行为（破坏性：所有 harness 需补项，且可选项保持向后兼容） |
| `src/behaviors/core/icons.ts` | 平台分支：darwin 现路径；win32 PowerShell；linux desktop `Icon=` + 主题目录；返回改带 contentType | 行为 |
| `src/shared/protocol.ts` | `BuiltinEditorStatus` 增图标源/启动标识（或改 `resolved` 语义并加新字段）；`IconStore` 契约扩 contentType | 类型（契约） |
| `src/routes/editors.ts` / `open-editor.ts` | 仅注释与值域口径随契约改 | 注释 |
| `src/routes/icons.ts` | `content-type` 随 store 返回值（png/svg）；store 注入点从「路由内自建」改为组合根注入 | 行为 |
| `src/routes/index.ts`、`src/index.ts` | 组合根把 `IconStore` 与 locator 依赖显式装配（`src/index.ts:79-88`） | 行为（装配） |
| `src/client/components/menu/visible-editors.ts` | 终端条件剔除 → 同组去重（组内只留名册最靠前一行） | 行为 |
| `src/client/components/menu/builtin-editors.ts` | 位置替代纯函数整体退役，改为「组内去重」纯函数（或删除该文件） | 行为（删除面） |
| `src/client/components/menu/icon.tsx` / `icon-paths.ts` | 无需改（已有 png/svg 均可用 `<img>`；线稿 35 项齐全） | 不变 |
| `docs/limits/open-in-editor.md` | 需求 8.1–8.4 四条改写（`:34-35` 图标平台、`:37` vscode 必败、`:39` Qoder 位置替代、`:40` 终端族） | 文档（纯数据） |
| 包 `README.md` + 根 `README.md` + 6 文件 8 值版本 | 需求 8.5/8.6 | 文档（纯数据） |
| **测试（改）** | `tests/shared/editor-catalog.spec.ts`（`:62` 35 项、`:67` Qoder 末位、`:87` 官方顺序逐项、`:118` `replacedByQoder` 唯一、`:151-209` 终端族/安装源）；`tests/behaviors/editors-core.spec.ts`（`:37` harness、`:117` R1 顺序）；`tests/behaviors/icons.spec.ts`（`:39` harness、`:221` 真机 darwin）；`tests/client/components/menu/visible-editors.spec.ts`（`:38` 整族成行）；`tests/client/components/menu/builtin-editors.spec.ts`（`:69-84` 四组位置替代） | 测试 |
| **测试（新）** | `tests/behaviors/locator.spec.ts`、`tests/behaviors/windows-registry.spec.ts`、`tests/behaviors/desktop-entries.spec.ts`、`tests/client/components/menu/grouping.spec.ts`（或并入 visible-editors） | 测试 |

测试组织沿用四分组（`tests/{shared,behaviors,routes,client}`，镜像条款 `R-1-CM-TEST-1`）；夹具形态沿用 `makeHarness`：`tests/behaviors/editors-core.spec.ts:37-65` 注入 `platform`/`exists`/`developerDirectory`/`resolveExecutable`/`launch`/`launchedThroughSsh`（**不碰真实 FS 与进程**），`tests/behaviors/icons.spec.ts:39-102` 注入 `platform`/`run`/`fs`（`IconFs` 四方法）；真机用例用 `describe.runIf(process.platform === 'darwin')`（`icons.spec.ts:221`）——Windows/Linux 新平台应同法加 `runIf`，否则 CI 恒跳过。

## 6 风险

1. **注入点结构性缺失**：定位层现在拿不到「读文件」与「跑带输出的子进程」（只有 `exists` 与 `resolveExecutable`）。Windows 注册表与 Linux `.desktop` 都必须新增注入，意味着 `EditorInternals` 变宽、`makeEditorRuntime` 的所有调用点（`src/index.ts:79` 与多个 spec harness）都要复核。
2. **Windows 注册表本地化**：`OR:287` 注释点明「`reg.exe` 会本地化默认值标签，每个 locale 都用括号包住」——故解析必须按 `REG_SZ|REG_EXPAND_SZ` 列匹配并把 `^\(.*\)$` 归一为 `(Default)`（`OR:283-288`），不能匹配字面 `(Default)`；另需注意键路径用 `\` 分隔不可用 `path.basename`（`OR:311`）、输出 CRLF、以及 `reg.exe` 代码页（非 UTF-8 时中文 DisplayName 会乱码，只能用于 `startsWith` 前缀匹配，官方即如此）。
3. **Linux `Exec` 引号/占位符**：官方只取 `Exec` 首 token（`OR:436-442`：`^"([^"]+)"` 优先，否则 `^\S+`），**不处理 `%f/%F/%u` 占位符、也不处理 `env VAR=x cmd` 前缀**——这两类 desktop 文件会被误判为「首 token 是 env」。新实现若要覆盖，需在纯解析层显式处理并加用例；`TryExec` 优先于 `Exec`（`OR:425`），XDG 优先级 `XDG_DATA_HOME` → `XDG_DATA_DIRS`（`OR:395`）。
4. **macOS 用户级目录**：`E:193` 直接 `existsSync(path)`，而名册 `macApp` 全是 `/Applications/...` 绝对路径且无 `~` 展开——需求 3.2 必须先补「home 展开 + `~/Applications` 候选」，并明确系统级优先（需求 3.3：`find` 顺序即优先级，`C:65` 的候选序天然满足）。
5. **名册顺序调整牵动面大**：把 `vscode` 前置到 `cursor` 之前（现序 `C:86-87`：cursor 第 4、vscode 第 5）会直接撞 `tests/shared/editor-catalog.spec.ts:87`「前 34 项与官方名册顺序逐项相同」、`:67`「qoder 恒末位 / 取代 vscode / 锚点 cursor」，以及 `C:5-6` 文件头「官方 id 与次序一字不动」的承诺；同时 `tests/client/components/menu/builtin-editors.spec.ts:69-84` 四组位置替代断言整组作废。官方 `OC:204-215` 里 cursor 确实在 vscode 之前，故「调序」= 主动改写名册不变量。
6. **需求 7 去重与旧断言**：`tests/client/components/menu/visible-editors.spec.ts:38`「整族已装时 8 项全部成行」与需求 7.5「只留名册最靠前一行」直接冲突；`V:59` 的 `terminalHit` 条件剔除是需求 7.5 的子集，需整体改写为组内去重。
7. **macOS 启动修复的形态**：`limits:37` 已记录 VS Code 包内主程序实际叫 `Code`/`Code - Insiders`，而名册写 `Contents/MacOS/Electron`（`C:159/167`）。修法二选一（`open -a <bundle>` 或改 `macExecutable`），但 `E:146 usesOpenWrapper` 只认 `args[0]==='-a'`，且 Qoder 的 `macExecutable` 是 `Contents/Resources/app/bin/qoder`（`C:389`，脚本而非 GUI 二进制）——统一走 `open -a` 后 Qoder 能否带起窗口需实测，否则会从「点开必败」变成「Qoder 点开必败」。
8. **图标契约扩容**：`IconStore.load` 返回裸 `Buffer|null`（`I:52`），Linux SVG 需要 contentType；路由头固定 `image/png`（`routes/icons.ts:31`）与缓存头（`private, max-age=86400`）也要复核。另外图标缓存是「进程内按 id 一次，null 也缓存」（`I:225`），多平台分支后同一 store 不能跨平台错用（测试每例新建 store，现状安全）。
9. **需求 4 容错与 `detect` 并发**：现 `detect` 用 `Promise.all`（`E:241`）逐 id 探测且每条内部 catch；新增平台读取（注册表 dump、desktop 目录遍历）要保证「单途径失败只丢该项」而不是让 `Promise.all` 整体 reject——`OR` 的写法是每个 locator 内部 catch 后返回 `null`（如 `OR:529-534`）。路由侧 `routes/editors.ts:52` 只会把整体异常降级为空表，无法区分单途径失败。

## 待父控制器裁决的问题

1. **编辑器组成员是否含 `cursor`**：若含，需求 7.2「保留 VS Code 行」只能靠调序，而调序破坏官方顺序不变量（§6-5）；若不含（组 = `vscode` / `vscodeinsiders` / `qoder`），则名册顺序**完全不用动**，改造面大幅缩小。任务书中「vscode 前置到 cursor 之前」是既定决策还是待议，需明确。
2. **名册形状**：维持「单表 + 平台分支代码」，还是改为官方式「每项声明分平台 locator 链」（`OC:88-103`）？后者更数据化、与官方对照容易，但会把 `EditorSpec` 从 6 字段扩到嵌套结构，且 `tests/shared/editor-catalog.spec.ts` 的多条不变量需重写。
3. **Windows 注册表读取方式**：本仓禁新增第三方依赖（`R:58`），只能走 `reg.exe query`，是否接受「依赖系统命令 + 代码页导致中文 DisplayName 可能乱码」这一已知缺口（需写进 limits）。
4. **Linux 图标是否支持 SVG**：支持则 `IconStore` 契约与路由 contentType 必须扩（需求 6.1 只说「显示该编辑器图标」，未限定格式）；不支持则 Firefox/部分 GNOME 应用会回落线稿，需在 limits 登记为已知缺口。
5. **`docs/limits` 的「未在真实设备验证」登记口径**：需求 8.1 要求登记，但本环境无 Windows/Linux 真机——是写「未验证」并保留条目，还是排期为人工核验项（`R:779` 的「未覆盖与人工核验」节风格）？
