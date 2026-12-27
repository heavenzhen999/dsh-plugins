# Brief: 20261121-open-in-app-cross-platform

## Problem

`dsh-open-in-editor` 的名册目前只表达两件事：macOS 上「某个 `.app` 在不在 `/Applications` 下」，以及一条跨平台的命令名候选序列。三处后果：

- **Windows**：VS Code / Cursor 等安装器默认不把 `Code.exe` / `Cursor.exe` 写进 `PATH`，候选序列全落空，于是「装了也不出现在菜单里」。
- **Linux**：多数发行版用 `.desktop` 启动项而不是 CLI 名，候选序列同样落空。
- **macOS**：只认 `/Applications`，装在 `~/Applications` 的应用找不到。

另外图标只在 macOS 实现（`.icns` → `sips` → 128px PNG），Windows / Linux 一律回落线稿。真机抽验还暴露一处缺陷：`vscode` 行的包内可执行写成 `Contents/MacOS/Electron`（真实名 `Code`），点开必败——该缺口已在 `20261113` 收口时登记进 `docs/limits/open-in-editor.md`，交由本 spec 修复。

## Current State

`20261113-open-in-editor-decouple` 已收口（v0.11.0），代码基线：

- 名册 `src/shared/editor-catalog.ts`：35 项（官方 34 + `qoder` 末位），每项 `candidates`（可执行名或绝对路径）+ `args`（`{path}` 占位）+ `macApp`（硬编码 `/Applications/...`）/ `macDeveloper`（仅 `xcode`）+ `replacedByQoder`（仅 `vscode`）。
- host 侧 `src/behaviors/core/editors.ts`：`appSourceOf`（只看安装源）、`resolveTarget`（命中 bundle 取包内可执行，否则解析候选）、`spawnCommandOf`（`open -a` 包装行换命令）。
- 图标 `src/behaviors/core/icons.ts`：只从 macOS bundle 读 `Info.plist` / 资源目录的 `.icns`，`sips` 转 128px PNG，按 id 缓存。
- 保留的自有扩展：9 码错误面（`shared/protocol.ts`）、SSH 拒绝、观察窗早死检测、终端族条件剔除、自持菜单 / 设置卡 / 跨插件服务面。

## Desired Outcome

在 macOS / Windows / Linux 上，两个菜单都只出现「确实装了、且点得开」的编辑器行，并且每行显示该应用自身的图标；定位能力与官方 `open-in-app` 同构，本仓自有扩展一条不丢。

## Approach

- 名册从「一条扁平记录」改为**分平台定位器**：`app`（macOS，应用根 `/Applications` + `~/Applications`）、`xcode`、`cli`、`file`、`scan`（版本目录扫描）、`app-paths`（Windows 注册表 App Paths）、`install-record`（安装记录）、`desktop`（Linux `.desktop` 的 `Exec` / `TryExec`）、`shell-open`（系统默认打开器）。
- 抽出定位 / 解析层（host 侧 `src/behaviors/`），把「定位」「已装判定」「启动形态」三件事的职责分开；macOS 启动统一 `open -a <bundle> <path>`，由系统解析包内主程序，名册不再持有「包内可执行叫什么」——这同时修掉 `vscode` 的缺陷。
- 图标改为按定位结果给出的 **icon source** 三态：`app-bundle` / `executable`（从 exe 反推应用）/ `fixed`（系统自带项）。Windows / Linux 因此不再一律回线稿。
- 注册表转储、`.desktop` 文本、exe 图标字节都可以通过注入式 `run` / 文件夹具喂给单测，不需要真机。
- **不新增第三方依赖**：注册表用 `reg.exe query <root> /s` + 文本解析，Linux 读 `XDG_DATA_HOME` / `XDG_DATA_DIRS`，图标用 `plutil` / `sips` / exe 资源解析。

## Scope

- **In**：分平台定位器模型与定位 / 解析层；macOS 应用根扩到 `~/Applications`；Windows App Paths + 安装记录 + 安装目录扫描 + exe 文件候选；Linux `.desktop` 解析 + CLI 兜底；图标三源（含 Windows / Linux 提取）；**同组编辑器行的去重**——编辑器组与命令行组各只保留名册顺序最靠前的一行（推翻 `20261113` 的需求 4.5 位置替代与需求 1.8/1.9 的「具体终端各自成行」，`replacedByQoder` 字段退役，`builtin-editors.ts` 的替代合并改为组内去重，泛化「终端」行的让位融进同一规则）；`docs/limits` 撤掉「Windows / Linux 图标本期不实现」并新增「未在真实 Windows / Linux 上验证」的登记；包 README 定位段与版本 lockstep。
- **Out**：35 项之外新增编辑器识别；编辑器管理界面；图标自定义、不打包品牌图标资源；重写菜单 / 设置卡 / 服务面（沿用 `20261113` 成果）；扩张 9 码错误集合；改 SSH 与观察窗语义。

## Boundary Candidates

- **名册定位器模型**（`shared/`）：只声明「每平台怎么找」，零 IO。
- **定位 / 解析层**（host `behaviors/`）：执行定位器、给出已装集合与启动形态。
- **图标源**（host）：按 icon source 取图并缓存。
- **客户端接线**（client）：只改数据面与可见行结算的输入，不重写渲染。

## Out of Boundary

- 官方 `open-in-app` 的客户端部件与路由（本 spec 不调用、不复用；这是 `20261113` 已定的解耦前提）。
- `docs/standards/**` 条款与门禁判据（发现条款不合适走 `docs/规范维护.md` §2，不在执行期夹带）。

## Upstream / Downstream

- **Upstream**：`20261113-open-in-editor-decouple`（已收口 v0.11.0，提供底座与自有扩展）；`20261110-qoder-builtin`（Qoder 行来源，其位置替代规则由本 spec 退役，需在 design 的 Overrides 里显式声明）。
- **Downstream**：图标自定义、编辑器管理界面等未来工作。

## Existing Spec Touchpoints

- **Extends**：`20261113-open-in-editor-decouple`——推翻需求 4.5；改写「范围外：不新增 Qoder 之外的识别能力」；修掉已登记的需求 2.1 缺口。
- **Adjacent**：`20261110-qoder-builtin`（Qoder 行保留，替代规则退役）；`docs/limits/open-in-editor.md`（缺口条目改写）。

## Constraints

- 无新增第三方依赖；只用子进程与文件 IO。
- Windows / Linux 本机不可真机验证：验收＝单测夹具（注入注册表转储 / `.desktop` 文本 / exe 图标字节）+ `docs/limits` 登记「未真实机验证」。macOS 走真机。
- `pnpm check:all` 九段全绿；路径段数 ≤6（`R-1-CM-NAME-3`）；一份 spec 一个包；验收命令输出 ≤40 行 + 退出码。
- 提交 type 白名单与首行 ≤72 字符（`check:git` 实测约束）。
