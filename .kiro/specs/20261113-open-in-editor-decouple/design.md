# 设计文档

## 概览

**Purpose**：本功能让 `dsh-open-in-editor` 在运行期与官方 `open-in-app` 彻底脱钩——名册、图标、启动三件事全部自持，其中图标取自本机已装的编辑器应用、随包只携带兜底线稿；同时把设置面收敛为单开关、修正图标空框与默认项不可见、终端族按已装情况分别成行、下线自定义命令区块，并把路径复制文案改为「复制目录」。

**Users**：使用 DSH Web 的会话内用户（会话头「打开方式」菜单）与工作区列表用户（工作区行「…」菜单）；以及经 `openInEditorMenu` 服务复用同一菜单的 `dsh-git-worktree` 用户。

**Impact**：把「官方 host 行仍被本包调用」这一最后一条运行期依赖切断；已安装判定从「可执行文件可解析」改为「编辑器应用已安装」；菜单行图标由随包线稿改为读取本机应用图标、取不到回落线稿；终端类由整族剔除改为条件剔除（装了具体终端就不再显示泛化「终端」行）；配置面由四键收敛为三键；自定义命令的配置面、client 入口与 host 运行时链路整体移除。

### Goals

- 两个菜单的编辑器集合、顺序、名称与解耦前逐项等价；某编辑器是否出现，以它的**应用**是否安装为准，不以命令行是否可用为准。
- 每行显示该编辑器的品牌图标（取自本机已装应用）；图标在官方客户端部件停用时仍完整，取不到时回落随包线稿。
- 点击任一编辑器行用工作区路径启动，全程不经过官方启动通道。
- 工作区菜单编辑器行由**一个**开关控制，默认开启，会话间保持。
- 默认项在两个菜单中都有可辨认的默认态，回落按替代后的可见列表计算。
- 自定义命令不留任何半截入口。
- 文档、limits 与版本 lockstep 的 6 文件 8 值口径一致（根 README 只改包表描述，不入 lockstep）。

### Non-Goals

- 不修改官方 `open-in-app` 的任何文件或行；`cordis.patch.yml` 的 host 行保留（只改注释，说明不再被调用）。
- 不新增 Qoder 之外的编辑器识别能力；不做编辑器管理界面。
- 不打包品牌图标资源、不提供图标自定义（图标只从本机已装应用读取）。
- 不为自定义命令保留兼容壳、迁移入口或只读展示。
- 不动 `@heavenzhen999/dsh-plugin-shared` 与 `scripts/lib/tsdown.base.ts`（roadmap：文件面互斥、不改共享基建）。
- 除 `open-in-editor-entries.ts` 及其钉值测试的一次性清理外，不改 `dsh-git-worktree` 的文件面。
- 图标提取本期只实现 macOS；Windows 与 Linux 回落随包线稿，登记为 limits 已知缺口。

## 边界承诺

### This Spec Owns

- 编辑器名册的内容与顺序（35 项 = 官方 34 + Qoder）、locale 键映射、终端呈现规则（泛化「终端」行让位于具体终端行）、Qoder 位置替代锚点。
- 编辑器图标的来源口径（取自本机已装应用）、提取与缓存、渲染形态与缺失兜底。
- 三条本包路由的值域与语义：`GET /api/dsh-open-in-editor/editors`（已装探测）、`GET /api/dsh-open-in-editor/icon/<id>`（图标）、`POST /api/dsh-open-in-editor/open-editor`（启动）。
- 配置面三键的键集、默认值与语义（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`）。
- 两个菜单的渲染链、默认态标记与回落规则。
- 自定义命令面下线的移除清单（配置键、host 路由、host 核心、client 命令族、菜单行、设置卡区、文案键）。
- `docs/limits/open-in-editor.md`、包 README、根 README 包表描述与版本 lockstep **6 文件 8 值**的口径。
- `dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts` 及其钉值测试的一次性清理：该镜像模块只服务于已下线的自定义命令面且无生产消费点，与本 spec 删除 run 路由同批提交。

### Out of Boundary

- 官方 `open-in-app` 的名册语义、图标路由实现与 locale 字典内容（只作口径对照，不再运行期读取或抄录）。
- `openInEditorMenu` 服务面的形状（组件契约冻结，本 spec 不改）。
- `dsh-git-worktree` 的工作区管理弹窗与其余文件面：本 spec 只清理 `client/menu/open-in-editor-entries.ts` 这一处悬空镜像及其钉值测试，不触碰该包其它源码、文档与测试。
- 图标之外的视觉规格（Figma 标准、色值、间距）。
- 自定义命令数据的迁移或降级读取。
- Windows 与 Linux 的图标提取实现（本期只做 macOS，其余平台一律回落兜底线稿）。

### Allowed Dependencies

- 本包 `src/shared/**`（host 与 client 共用类型与常量，零 IO）。
- 平台 peer/dev 依赖：`@deepseek-ai/dsh-host-webserver`、`@deepseek-ai/dsh-subprocess`、`@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/cordis`。
- 共享包 `@heavenzhen999/dsh-plugin-shared`（`writeJson` / `readJsonBody` / `isLoopbackRequest` / `scrubbedParentEnv` / locale 壳）——**只消费，不修改**。
- 不新增第三方依赖（`R-1-CM-RT-9`：平台包只进 peer/dev）。图标提取只用 Node 内置模块（`node:fs/promises` / `node:os` / `node:path`）与系统命令 `plutil`、`sips`、`xcode-select`（macOS 自带；经 `node:child_process` 调用，与既有 `launchDetached` 同一运用方式）。

### Revalidation Triggers

- 配置键集变化 → 设置卡、schema、`dsh-git-worktree` 的镜像命名空间与单测需重新核对。
- `/api/dsh-open-in-editor/open-editor` 的 `editorId` 值域或错误码语义变化 → 下游 `open-in-editor-entries.ts` 镜像与 `service-face` 组测试需重新核对。
- 菜单服务面（`openInEditorMenu`）的形状或 props 变化 → `dsh-git-worktree` 弹窗消费点需重新核对。
- 自定义命令面下线 → 本 spec 已承接 `dsh-git-worktree/client/menu/open-in-editor-entries.ts` 与其钉值测试的清理；`worktree-manager-modal.tsx` 中 `customCommandNames` 的注记仍为悬空描述，须由 git-worktree 侧后续清理。
- 兜底线稿表（`src/client/components/menu/icon-paths.ts`）或图标端点路径变化 → `check:repo` 的 `faces` 段与 `docs` 段重新校验。
- 新增 `GET /api/dsh-open-in-editor/icon/<id>` → 路由族前缀不变、无跨包消费方；若日后公布为稳定契约，须补 revalidation 条目。
- 图标提取的平台覆盖变化（日后补 Windows / Linux 实装）→ limits 的「已知功能缺口」与 client 兜底口径需同步改写。
- 版本号变化 → lockstep 的 6 文件 8 值须同值（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 `README.md` 两处 / `tests/client/components/settings/settings-card.spec.tsx` 两行 / `docs/limits/open-in-editor.md`）；改版本后须 `grep -rn` 实测复核，`tests/shared/protocol.spec.ts` 测试标题里的历史版本描述不参与。

### Overrides（与 `20261110-qoder-builtin` 的覆盖关系）

上游 spec `20261110-qoder-builtin` 的以下声明在本 spec 生效后被覆盖，二者冲突时以本 spec 为准：

| 上游条款 | 上游原文位置 | 上游口径 | 本 spec 口径 |
| --- | --- | --- | --- |
| Non-Goal：不修改官方名册、字典与图标 | `design.md` 第 20 行 | 官方名册与图标保持为运行时依赖 | 名册与图标改由本包自持，官方只作一次性抄录来源；不改官方文件，但不再运行期读取 |
| Non-Goal：不打包 Qoder 品牌图标 | `design.md` 第 22 行 | Qoder 图标留空位，靠 `onError` 隐藏 | 名册 35 项图标在运行时从已装应用的 `.icns` 读出，取不到回落随包线稿（人已拍板） |
| Out of Boundary：官方名册内容与顺序、官方图标路由、官方 locale 字典 | `design.md` 第 37 行 | 不在该 spec 范围内，保持依赖 | 本 spec 承接：名册内容与顺序迁入本包真源，图标路由不再调用 |
| Out of Boundary：自定义命令的配置面与语义 | `design.md` 第 38 行 | 保持原样 | 整体下线（设置卡、菜单行、host 运行时链路） |
| Out of Boundary：图标品牌资源、设置卡新增配置项 | `design.md` 第 41 行 | 不打包图标、不新增设置项 | 不打包品牌图标，改为运行时读已装应用的图标；设置项**收敛**（四键 → 三键 + 单 Switch），不新增设置项这一方向仍成立 |
| 需求 2 / 5 / 6 的设置面与图标面表述 | `requirements.md` 需求 2、5 | 以「官方名册提供候选与图标」为前提 | 前提被替换为「本包名册提供候选与图标」，Qoder 行结构与失败反馈的语义不变 |

上游 spec 中**不被覆盖**的部分继续有效：Qoder 的识别与位置替代规则、打开失败反馈语义、远程会话拒绝、复制路径行的行为、跨插件菜单一致。

## 架构

### Existing Architecture Analysis

- 现状是「三面 + 两半区」结构：`src/{shared,behaviors,routes,commands}` 为 Node 面，`src/client/{menu,workspace-menu,settings,i18n,contracts,behaviors}` 为浏览器面，`src/shared` 是两半区共用的类型与常量面（禁 IO）。
- 必须保持的集成点：`openInEditorMenu` cordis 服务（跨插件组件面，冻结）、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 注入槽、设置卡聚合 Tab 槽、`OPEN_IN_EDITOR_API` 路由族的前缀。
- 被绕过的技术债：`apps-api.ts` 把官方三条路由写成字面量、`i18n` 注释声明逐字镜像官方 `locales.ts`、图标 URL 恒指向官方路由——三者都是「依赖但不断言」的耦合，本次一并清除。
- 既有可复用资产：`launchDetached`（擦洗 env + detached + 观察窗）、`EditorLaunchError` 的错误分类、`mergeBuiltinEditors` 的位置替代纯函数、`readShowMenuItems` 的 fail-open 读面。

### Architecture Pattern & Boundary Map

选定模式：**端口-适配器收窄为「单一半区真源 + 三条自持路由」**。名册与图标是数据面：名册在 `shared`，图标由 host 从本机已装应用读取、client 只消费 URL；探测、图标与启动是 host 面的三条路由。两侧通过 `src/shared/editor-catalog.ts` 与 `protocol.ts` 共享 id 名单与线类型，不共享行为。

```mermaid
graph LR
  subgraph shared["src/shared（两半区共用常量与类型）"]
    CAT[editor-catalog.ts<br/>35 项 id / 顺序 / 应用安装源 / 启动规格]
    PROTO[protocol.ts<br/>OPEN_IN_EDITOR_API / EditorId / 线类型]
    CFG[config.ts<br/>ConfigValues 三键 + CONFIG_DEFAULTS]
  end
  subgraph host["Node 半区"]
    RT[behaviors/core/editors.ts<br/>按应用安装判定 + 启动]
    STORE[behaviors/core/icons.ts<br/>读应用图标 + 进程内缓存]
    ER[routes/editors.ts]
    IR[routes/icons.ts]
    OR[routes/open-editor.ts]
    SC[behaviors/config.ts<br/>schema]
  end
  subgraph client["浏览器半区"]
    ROSTER[client/menu/app-labels.ts<br/>名册 + locale 键]
    VIS[client/menu/visible-editors.ts<br/>可见行结算：终端条件剔除 + 替代合并]
    ICON[client/menu/icon.tsx<br/>img 优先 + 线稿兜底]
    PATHS[client/menu/icon-paths.ts<br/>兜底线稿表]
    API[client/menu/editors-api.ts<br/>探测 + 图标 URL + 打开]
    MENU[client/menu/open-in-app-menu.tsx]
    ROWS[client/workspace-menu/rows.tsx]
    CARD[client/settings/open-in-editor-settings-card.tsx]
  end
  CAT --> RT
  CAT --> STORE
  CAT --> ROSTER
  ROSTER --> VIS
  VIS --> MENU
  VIS --> ROWS
  PROTO --> API
  PROTO --> RT
  PROTO --> IR
  CFG --> SC
  CFG --> CARD
  RT --> IR
  STORE --> IR
  ROSTER --> MENU
  ROSTER --> ROWS
  PATHS --> ICON
  ICON --> MENU
  ICON --> ROWS
  API --> MENU
  API --> ROWS
  MENU --> ER
  MENU --> OR
  ROWS --> OR
```

**Architecture Integration**：

- 领域边界：`shared` 只放常量与类型；host 只做「已安装判定 / 图标提取 / 校验 / 启动」；client 只做「名册 / 图标取用 / 渲染 / 读配置」。三者的交界是两个线类型与一份 id 名单。图标提取不进入 client，也不进入 `shared`。
- 保留的既有模式：模块级记忆化探测（成功才缓存 / 失败可重试）、`EditorRuntime.launch` 的 SSH 与解析失败分类、`mergeBuiltinEditors` 的幂等合并、`readShowMenuItems` 的 fail-open 读面。
- 新组件理由：`editor-catalog.ts` 消除 host 与 client 各持一份 id 名单的镜像漂移，并承载每项的「应用安装源 + bundle 内可执行」；`editors-api.ts` 取代 `apps-api.ts` 把三条官方路由换成本包三条路由；`behaviors/core/icons.ts` 与 `routes/icons.ts` 把「读本机应用图标」收成 host 侧单一入口（icon 提取不在 client、也不在 shared）；`menu/icon.tsx` 优先渲染 host 图标、失败回落 `menu/icon-paths.ts` 的线稿（平铺在 `menu/` 下：`menu/editors/` 自仓库根起 7 段，违反 `R-1-CM-NAME-3` 的 ≤6 段上限）。
- Steering 符合度：新增目录落在 `CLIENT_TABLE_DIRS` 的 `menu` 面内（`R-2-CM-PKG-3`）；不新增依赖（`R-1-CM-RT-9`）；limits 固定三节（`R-2-CM-PKG-6`）；动作面一动作一文件，删除的文件连同其索引一并移除（`R-2-CM-PKG-7`）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 前端 / CLI | React（平台种子模块，peer） | 菜单、设置卡、工作区行渲染 | 图标以 `<img>` 取本包图标路由，失败回落内联 `<svg>` 线稿；不引入图片资源管线 |
| 后端 / 服务 | TypeScript + `@deepseek-ai/dsh-host-webserver` | `/editors`、`/icon/<id>` 与 `/open-editor` 三条路由 | 复用既有 `writeJson` / `readJsonBody` / `isLoopbackRequest`；图标路由返回二进制 PNG |
| 数据 / 存储 | 无（`ctx.config` 持久化，客户端 `localStorage` 记默认项） | 配置三键与默认项记忆 | 不加存储层 |
| 消息 / 事件 | cordis service `openInEditorMenu` | 跨插件组件面 | 形状冻结，不改 |
| 基础设施 / 运行时 | `@deepseek-ai/dsh-subprocess` + `node:child_process` | 擦洗 env + detached 启动 + 观察窗；图标提取时 `plutil` / `sips` / `xcode-select` 一次性子进程 | 启动路径复用 `launchDetached` 零改动；图标子进程与 `launchDetached` 同一种调用方式，带超时且失败一律回 null |

## 文件结构计划

### Directory Structure

```
src/
├── shared/
│   ├── editor-catalog.ts        # 新：35 项 id 名单、顺序、终端族、Qoder 替代锚点、应用安装源（macApp / macDeveloper）、bundle 内可执行、启动规格（可执行名候选 + argv 模板）；纯常量零 IO
│   ├── config.ts                # 改：Config 四键 → 三键；CONFIG_DEFAULTS 同步
│   └── protocol.ts              # 改：EditorId 值域扩全量；加图标路由常量；删 run 路由常量与自定义命令线类型；保留 9 码
├── behaviors/
│   ├── config.ts                # 改：schema 键集与默认值（与 CONFIG_DEFAULTS 咬合）
│   └── core/
│       ├── editors.ts           # 改：已安装判定改按应用安装源（macApp / macDeveloper）；启动按名册
│       ├── icons.ts             # 新：读 .app 的 Info.plist → .icns → PNG；进程内按 id 缓存；失败一律回 null
│       ├── exec.ts              # 不动（仅被 editors.ts 使用）
│       └── command.ts           # 删（自定义命令解析与执行）
├── routes/
│   ├── index.ts                 # 改：路由表去掉 run、加入 icons
│   ├── run.ts                   # 删
│   ├── editors.ts               # 改：返回全量已装项（按应用安装判定）
│   ├── icons.ts                 # 新：GET /api/dsh-open-in-editor/icon/<id> 前缀路由，回 PNG 或 404
│   └── open-editor.ts           # 改：editorId 值域注释与「未知 id → entry-not-found」语义
├── commands/                    # 整目录删（index.ts / open.ts / open-list.ts / shared/）
├── index.ts                     # 改：去掉 registerCommands 与 commands inject；装配 IconStore
└── client/
    ├── menu/
    │   ├── app-labels.ts        # 改：名册真源改为「再导出 catalog + 派生 app.<id> 键名」
    │   ├── icon-paths.ts        # 改：口径改「兜底线稿表」，35 项几何保留
    │   ├── icon.tsx             # 改：<img> 优先取图标路由，onError 回落 icon-paths 线稿
    │   ├── editors-api.ts       # 新：探测 + 图标 URL + 打开（只调本包三条路由，模块级记忆化）
    │   ├── apps-api.ts          # 删（官方三路由数据面）
    │   ├── run-api.ts           # 删（自定义命令 client 调用面）
    │   ├── builtin-editors.ts   # 改：合并层输入改本包探测结果；保留位置替代纯函数
    │   ├── open-in-app-menu.tsx # 改：去官方探测与 cmd 行、图标走 EditorIcon、默认态提示
    │   └── register.ts          # 改：工作区菜单读面由「清单」改「布尔」
    ├── workspace-menu/
    │   ├── rows.tsx             # 改：按名册直出、图标走 EditorIcon、默认态标记、去 cmd 分支
    │   └── mount.ts             # 改：注入门 = showWorkspaceMenu && showWorkspaceEditorRows
    ├── settings/
    │   └── open-in-editor-settings-card.tsx  # 改：删勾选组与自定义命令表，留单 ToggleRow
    ├── i18n/
    │   └── index.ts             # 改：删 14 个 customCommands 键 + 8 个勾选组键；copyPath 文案
    ├── contracts/
    │   └── css-modules.d.ts     # 不动（图标不用资源导入，无需新垫片）
    └── index.ts                 # 改：去掉自定义命令相关装配
```

### Modified Files

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts` — 每项补 macOS 应用安装源：`macApp`（bundle 绝对路径候选）或 `macDeveloper`（走 `xcode-select -p`），以及 bundle 内可执行相对路径 `macExecutable`；未声明 `macApp` / `macDeveloper` 的项在 macOS 上按可执行解析（与既有口径一致）。
- `packages/dsh-open-in-editor/src/behaviors/core/icons.ts`（新）— 图标提取与缓存：`plutil` 读 `Info.plist` 的 `CFBundleIconFile`（缺则扫 `Resources/*.icns`）→ `sips` 转 128px PNG → 读回；每 id 一个 promise 缓存，失败也缓存 null。
- `packages/dsh-open-in-editor/src/routes/icons.ts`（新）— `GET /api/dsh-open-in-editor/icon/<id>`：loopback → 方法 → 名册与已装校验 → 图标缓存 → 200 `image/png` 或 404。
- `packages/dsh-open-in-editor/src/shared/config.ts` — 键集收敛为 `showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`，默认值 `true` / `true` / `true`。
- `packages/dsh-open-in-editor/src/shared/protocol.ts` — `BuiltinEditorId` 改为名册 id 值域（更名 `EditorId`，保留旧名作别名以免孤立引用）；新增图标路由常量 `OPEN_IN_EDITOR_API.icons`；删除 `run` 路由常量、`CustomCommandEntry` / `RunRequest` / `RunResult`；9 码不动（图标路由的 404 不带错误信封，不扩码集）。
- `packages/dsh-open-in-editor/src/behaviors/config.ts` — schema 三键，`.default(CONFIG_DEFAULTS.x).volatile()`。
- `packages/dsh-open-in-editor/src/behaviors/core/editors.ts` — 已安装判定改按 `editor-catalog` 的应用安装源（`macApp` 路径存在 / `macDeveloper` 的 `xcode-select -p` 目录以 `.app` 结尾）；`launch` 保持签名与错误分类；探测返回项携带 `resolved`（可执行绝对路径），供图标提取反查 bundle。
- `packages/dsh-open-in-editor/src/routes/index.ts` — 路由表移除 `run`、加入 `icons`。
- `packages/dsh-open-in-editor/src/routes/editors.ts` — 载荷为全量已解析项。
- `packages/dsh-open-in-editor/src/routes/open-editor.ts` — 值域注释、未知 id 走 `entry-not-found`。
- `packages/dsh-open-in-editor/src/index.ts` — 去掉 `registerCommands` 调用与 `commands` inject。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts` — `WorkspaceMenuSettingsView` 与 `readWorkspaceMenuConfig` 改读布尔，返回 `{ enabled, editorRows }`。
- `packages/dsh-open-in-editor/src/client/components/menu/icon.tsx` — 改为 `<img src={iconUrl(id)}>` 优先渲染，`onError` 时回落 `icon-paths` 线稿；尺寸与 `aria-hidden` 口径不变，仍无「加载失败即隐藏」。
- `packages/dsh-open-in-editor/src/client/components/menu/icon-paths.ts` — 口径改为「兜底线稿表」，35 项几何与 `FALLBACK_ICON` 原样保留。
- `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts` — 新增 `iconUrl(editorId)`，拼本包图标路由；探测与打开不变。
- `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx` — 官方探测改本包探测、去自定义命令行、图标走 `EditorIcon`、默认态标题与 `selectedId` 保持。
- `packages/dsh-open-in-editor/src/client/components/menu/builtin-editors.ts` — 合并层输入改本包探测结果，`mergeBuiltinEditors` 行为不变。
- `packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.tsx` — 行装配按名册、图标本地、默认态标记、去 `cmd:` 分支。
- `packages/dsh-open-in-editor/src/client/components/workspace-menu/mount.ts` — 注入门改双布尔。
- `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx` — 删 `wsItemsInline` 勾选区与 `commandsSection`，改单 `ToggleRow`。
- `packages/dsh-open-in-editor/src/client/i18n/index.ts` — 删 14 个 `customCommands*` 键与 8 个勾选组键；`menu.item.copyPath` 中文改「复制目录」、英文改「Copy directory」。
- `packages/dsh-open-in-editor/src/client/index.ts` — 去掉自定义命令相关装配与注记。
- `packages/dsh-open-in-editor/README.md` — 版本串、能力描述、菜单与设置卡段落、配置表、斜杠命令表。
- `README.md`（根） — 包表中 `dsh-open-in-editor` 那一行的描述（按包名定位，不依赖行号：同批其它 spec 会往包表插行）。
- `docs/limits/open-in-editor.md` — 三节改写（依赖的非公开契约 / 已知功能缺口 / 共存与冲突结论）。
- `packages/dsh-open-in-editor/package.json`、`src/version.ts`、`tests/version.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx` — 版本串 lockstep 的 6 文件 8 值：包清单、版本常量、版本断言、包 README 两处、设置卡测试的两行版本渲染断言（改版本必红）、limits 版本头。
- 跨包（承接清理，与删除 run 路由同批提交）：
  - `packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts` — 删除：只服务于已下线的自定义命令面（命名空间镜像、run 路由常量、条目归一、run 调用），全仓无生产消费点。
  - `packages/dsh-git-worktree/tests/client/components/menu/open-in-editor-entries.spec.ts` — 删除：402 行钉值测试断言已删除的 run 路由与归一语义。

### 删除的文件（连同引用一并移除）

- `src/routes/run.ts`、`src/behaviors/core/command.ts`
- `src/commands/index.ts`、`src/commands/open.ts`、`src/commands/open-list.ts`、`src/commands/shared/command-face.ts`、`src/commands/shared/open-input.ts`
- `src/client/components/menu/apps-api.ts`、`src/client/components/menu/run-api.ts`
- 对应测试：`tests/routes/run.spec.ts`、`tests/behaviors/command-core.spec.ts`、`tests/commands/*`、`tests/client/components/menu/apps-api.spec.ts`
- 跨包（`dsh-git-worktree`）：`src/client/components/menu/open-in-editor-entries.ts`、`tests/client/components/menu/open-in-editor-entries.spec.ts`

## 系统流程

### 会话头菜单：探测 → 渲染 → 打开

```mermaid
sequenceDiagram
  participant U as 用户
  participant M as OpenInAppMenu
  participant A as EditorsApi
  participant E as /editors
  participant O as /open-editor
  U->>M: 打开菜单
  M->>A: listInstalledEditors()
  A->>E: GET（模块级缓存，成功才缓存）
  E-->>A: { editors: [{ id, name, resolved }] }（失败 → []）
  A-->>M: 已装 id 列表
  M->>M: 名册顺序 × 已装 → 终端条件剔除 → 位置替代合并 → visible
  M->>M: currentApp = 记忆 ∈ visible ? 记忆 : visible[0]
  M-->>U: 渲染各行（图标走本地图标表，缺失回兜底）+ 默认态
  U->>M: 点击某行
  M->>A: openEditor(id, path)
  A->>O: POST { editorId, cwd }
  alt 2xx
    O-->>A: { result: { ok, editorId, resolved, cwd } }
    A-->>M: 成功 → 关菜单 + 写记忆
  else 非 2xx
    O-->>A: { error: { code, detail } }
    A-->>M: 抛错 → 行内错误文案 + 保持打开 + 不写记忆
  end
```

流程层决策：探测失败一律 fail-open 成空表且**不写缓存**（后续可重试）；菜单在探测中不渲染空态；默认项在替代后的可见列表上计算，故「记忆里的 vscode 被 Qoder 顶掉」自动回落到首位，无需二次判断。终端条件剔除去在可见行结算里（`visibleEditorIds`）：已装集合与终端族有交集时移除泛化「终端」行，否则保留——泛化行是回退形态，不是常驻项。

### 图标取用：img 优先 → 线稿兜底

```mermaid
sequenceDiagram
  participant U as 用户
  participant I as EditorIcon
  participant R as icon route
  participant S as IconStore
  U->>I: 菜单渲染第 n 行
  I->>R: GET icon id（img src）
  R->>S: load id
  alt 已缓存
    S-->>R: PNG 字节 或 null
  else 首次
    S->>S: plutil 读 Info.plist → sips 转 128px PNG
    S-->>R: PNG 字节 或 null
  end
  alt 有 PNG
    R-->>I: 200 image/png
    I-->>U: 显示该应用图标
  else 不可得
    R-->>I: 404
    I->>I: onError → 回落 icon-paths 线稿
    I-->>U: 显示兜底线稿
  end
```

流程层决策：图标请求由浏览器按 `<img src>` 发起，与菜单模块的探测缓存互不影响；host 侧每 id 只提取一次（成功与失败都缓存），因此反复开菜单不会重复起子进程；404 是正常路径而非异常，前端静默降级。

### 工作区菜单注入门：双布尔

```mermaid
flowchart TD
  A[工作区行菜单打开] --> B{showWorkspaceMenu?}
  B -- 否 --> Z[不注入任何行]
  B -- 是 --> C{showWorkspaceEditorRows?}
  C -- 否 --> Y[不注入编辑器行]
  C -- 是 --> D[按名册全量注入编辑器行<br/>含 Qoder 行]
  D --> E[末尾追加复制目录行]
```

流程层决策：两个布尔彼此独立（需求 3.7）；取消清单后不再有「只注入部分编辑器行」的中间态，注入行数由名册 × 已装 × 替代关系唯一决定。

## 需求可追溯性

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | 两个菜单的编辑器集合与顺序同解耦前 | AppRoster / EditorRuntime / OpenInAppMenu | `listInstalledEditors` / 名册顺序 | 会话头菜单流程 |
| 1.2 | 只有命令行可用时不显示该行 | EditorRuntime | `detect()` 的 `macApp` / `macDeveloper` 判定 | — |
| 1.3 | 官方客户端部件停用时两个菜单仍完整 | AppRoster / EditorIcon / 三条自持路由 | `EditorsApi`（仅本包路由） | 会话头菜单流程 |
| 1.4 | 每行显示应用自身的品牌图标 | IconRoute / IconStore / EditorIcon | `GET /icon/<id>` / `iconUrl(id)` | 图标取用流程 |
| 1.5 | 图标取不到时回落兜底线稿 | EditorIcon | `iconOf(id)` → `FALLBACK_ICON` | 图标取用流程 |
| 1.6 | Qoder 行图标可见、不空框 | IconRoute / IconStore / EditorIcon / AppRoster | `iconUrl('qoder')` | 图标取用流程 |
| 1.7 | 语言切换时显示名立即切换 | AppRoster / i18n | `appLabelKeyOf(id)` + `t()` | — |
| 1.8 | 装了具体终端就为该终端单独成行且不留泛化「终端」行 | AppRoster / visibleEditorIds | `visibleEditorIds` 的终端条件剔除 | 会话头菜单流程 |
| 1.9 | 一个具体终端都没装时显示泛化「终端」行 | AppRoster / visibleEditorIds | 同上（保留分支） | 会话头菜单流程 |
| 2.1 | 点击任一行用对应工作区路径启动 | OpenInAppMenu / WorkspaceMenuRows / EditorsApi | `openEditor(editorId, path)` | 会话头菜单流程 |
| 2.2 | 官方启动通道不可用时仍能启动 | OpenEditorRoute / EditorRuntime | `POST /api/dsh-open-in-editor/open-editor` | 会话头菜单流程 |
| 2.3 | 失败保持菜单打开、本地化提示、不写记忆 | OpenInAppMenu / EditorsApi | `EditorsApi` 抛错 → 行内错误 | 会话头菜单流程 |
| 2.4 | 远程会话拒绝本地启动 | EditorRuntime | `launch` → `launch-failed` + `reason: 'ssh-session'` | — |
| 2.5 | 启动中忽略重复点击 | OpenInAppMenu / WorkspaceMenuRows | 行内 `inFlight` 门 | — |
| 3.1 | 设置卡只留一个开关、无逐项勾选 | SettingsCard | 单 `ToggleRow` | 注入门流程 |
| 3.2 | 默认开启 | ConfigSchema / CONFIG_DEFAULTS | `showWorkspaceEditorRows: true` | 注入门流程 |
| 3.3 | 开 → 注入编辑器行（含 Qoder） | WorkspaceMenuMount / WorkspaceMenuRows | `readWorkspaceEditorRows()` | 注入门流程 |
| 3.4 | 关 → 不注入编辑器行 | WorkspaceMenuMount | 同上 | 注入门流程 |
| 3.5 | 改后无需重启即生效 | register.ts 订阅面 | `useSyncExternalStore` 快照 | 注入门流程 |
| 3.6 | 状态会话间保持 | ConfigSchema | `ctx.config` 持久化 | — |
| 3.7 | 与会话头菜单开关彼此独立 | SettingsCard / OpenInAppMenuSeat | `showMenuItems` 与 `showWorkspaceEditorRows` 互不读取 | — |
| 4.1 | 默认编辑器所在行有可见默认态 | OpenInAppMenu / WorkspaceMenuRows | `Menu.selectedId` + 行内默认标记 | 会话头菜单流程 |
| 4.2 | 记忆仍在可见列表则指向记忆 | OpenInAppMenu | `currentApp = find(记忆) ?? visible[0]` | 会话头菜单流程 |
| 4.3 | 记忆不可见则回落首个 | OpenInAppMenu / WorkspaceMenuRows | 同上 | 会话头菜单流程 |
| 4.4 | 无记忆则首个为默认 | OpenInAppMenu | 同上 | 会话头菜单流程 |
| 4.5 | 替代后默认项按可见列表算 | mergeBuiltinEditors / WorkspaceMenuRows | 合并先于默认计算 | 会话头菜单流程 |
| 5.1 | 设置卡无自定义命令区块 | SettingsCard | 删 `commandsSection` | — |
| 5.2 | 两个菜单无自定义命令行 | OpenInAppMenu / WorkspaceMenuRows | 删 `cmd:` 分支 | — |
| 5.3 | 旧自定义命令入口不再执行、按未知命令处理 | routes/index.ts / commands 目录删除 | 路由表无 `run`、命令不再注册；`error.custom-empty` 保留为历史值 | — |
| 5.4 | 残留配置被忽略且不报错 | ConfigSchema | 未知键 fail-open | — |
| 6.1 | 中文文案为「复制目录」 | i18n | `menu.item.copyPath` zh | — |
| 6.2 | 英文等义表述 | i18n | `menu.item.copyPath` en | — |
| 6.3 | 复制行为与文案改动前一致 | OpenInAppMenu / WorkspaceMenuRows | `copyPath(resolvedPath)` | — |
| 7.1 | git-worktree 弹窗菜单同形 | service.ts / OpenInAppMenu | `openInEditorMenu.OpenInAppMenu` | 会话头菜单流程 |
| 7.2 | 开关关闭时弹窗同样无编辑器行 | WorkspaceMenuMount / service 消费面 | 同一注入门 | 注入门流程 |
| 8.1 | 包 README 与根 README 包表行口径同步 | 包 README / 根 README 包表行 | — | — |
| 8.2 | limits 按新边界改写三节 | `docs/limits/open-in-editor.md` | — | — |
| 8.3 | 版本 lockstep 6 文件 8 值同值 | package.json / src/version.ts / tests/version.spec.ts / 包 README ×2 / tests/client/components/settings/settings-card.spec.tsx ×2 / limits | — | — |

## 组件与接口

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| EditorCatalog | shared | 35 项名册与启动规格的唯一真源 | 1.1, 1.4, 2.1, 4.5 | 无 | 常量 + 类型 |
| ConfigSchema | host | 三键配置的形状声明与默认值 | 3.2, 3.6, 5.4 | EditorCatalog（P1） | State |
| EditorRuntime | host | 按 id 解析可执行文件并启动 | 2.2, 2.4 | EditorCatalog（P0）、`launchDetached`（P0） | Service |
| EditorsRoute | host | 只读返回已装编辑器 | 1.1, 1.2 | EditorRuntime（P0） | API |
| OpenEditorRoute | host | 校验并启动指定编辑器 | 2.1, 2.2, 2.3, 2.4 | EditorRuntime（P0） | API |
| AppRoster | client | 名册顺序 + locale 键 + 终端条件剔除 + 替代锚点 | 1.1, 1.5, 1.8, 1.9, 4.5 | EditorCatalog（P0） | State |
| IconStore | host | 读本机应用图标并缓存为 PNG | 1.4, 1.5, 1.6 | EditorCatalog / 探测结果（P0） | Service |
| IconRoute | host | 返回某编辑器的图标 PNG 或 404 | 1.4, 1.5, 1.6 | IconStore（P0） | API |
| EditorIcon | client | 优先 `<img>`，失败回落线稿 | 1.4, 1.5, 1.6 | IconRoute（P0）、icon-paths（P1） | — |
| EditorsApi | client | 探测、图标 URL 与打开（仅本包路由） | 1.3, 2.1, 2.3 | protocol（P0） | Service |
| OpenInAppMenu | client | 会话头菜单渲染与默认态 | 1.1, 2.1, 2.3, 2.5, 4.1–4.4, 6.3, 7.1 | AppRoster / EditorIcon / EditorsApi（P0） | State |
| WorkspaceMenuRows | client | 工作区行装配、图标、默认态 | 1.1, 2.1, 2.5, 4.1, 4.5, 6.3 | AppRoster / EditorIcon（P0） | — |
| WorkspaceMenuMount | client | 双布尔注入门 | 3.3, 3.4, 3.5, 7.2 | register.ts 读面（P0） | Event |
| SettingsCard | client | 单开关设置面 | 3.1, 3.2, 3.7, 5.1 | ConfigSchema（P0） | State |

### shared 域

#### EditorCatalog

| 字段 | 细节 |
|-------|--------|
| Intent | 让 host 的解析表与 client 的名册共用同一份 id 名单、顺序与替代锚点 |
| Requirements | 1.1, 1.4, 2.1, 4.5 |

**Responsibilities & Constraints**
- 持有 35 项 id 的**冻结顺序**（前 34 项 = 官方顺序，第 35 项 = `qoder`）、终端族名单、`TERMINAL_ROW_ID`、`QODER_ID`、被替代者 `vscode`、替代落位锚点 `cursor`。
- 终端族名单与 `TERMINAL_ROW_ID` 只声明「谁是泛化行、哪些属具体终端」；「何时剔除泛化行」的判据不在这里，归 client 的可见行结算（`visibleEditorIds`）。
- 提供每项的启动规格（可执行名候选序列、argv 模板）。零 IO、零 schema 库依赖。
- 不持有任何 locale 文案（文案仍在 client `i18n`），不持有图标图形（在 client `icon-paths`）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
/** 名册单项的启动规格（host 侧使用；client 只读 id 与替代标记）。 */
interface EditorSpec {
  readonly id: string
  /** 可执行名或绝对路径候选，按序探测；命中首个即用。 */
  readonly candidates: readonly string[]
  /** argv 模板，元素可含 `{path}` 占位（启动期替换为工作区绝对路径）。 */
  readonly args: readonly string[]
  /** macOS 应用安装源：bundle 绝对路径候选，任一存在即视为已装。 */
  readonly macApp?: readonly string[]
  /** macOS 启动用：bundle 内可执行相对路径（如 `Contents/MacOS/Electron`）。 */
  readonly macExecutable?: string
  /** macOS 应用安装源：跟随系统开发者目录（仅 `xcode`）。 */
  readonly macDeveloper?: true
  /** 是否被 Qoder 位置替代（仅 `vscode`）。 */
  readonly replacedByQoder?: true
}

/** 名册全量（冻结）与按 id 检索。 */
const EDITOR_ORDER: readonly string[]
const EDITOR_SPECS: Readonly<Record<string, EditorSpec>>
const TERMINAL_FAMILY: readonly string[]
function editorOrderOf(): readonly string[]
function editorSpecOf(id: string): EditorSpec | undefined
```

- 前置条件：无。
- 后置条件：`editorOrderOf()` 返回冻结数组，长度 35。
- 不变量：`EDITOR_SPECS` 的键集与 `EDITOR_ORDER` 逐项相等；`qoder` 恒为末位。

### host 域

#### EditorRuntime

| 字段 | 细节 |
|-------|--------|
| Intent | 判定编辑器应用是否安装，并把 `editorId` 解析成可执行绝对路径后启动 |
| Requirements | 1.1, 1.2, 2.2, 2.4 |

**Responsibilities & Constraints**
- 已安装判定按 `EDITOR_SPECS` 的安装源：声明 `macApp` 的项在 macOS 上只看 bundle 路径是否存在；`macDeveloper`（仅 `xcode`）读 `xcode-select -p`，其输出目录必须以 `.app` 结尾且存在；两者都未声明的项退回可执行解析（覆盖仅 Windows / Linux 存在的行）。
- 判定与解析共用同一个源：命中 `macApp` 时启动路径直接取 `<bundle>/<macExecutable>`，不再二次按 PATH 解析，避免「判定看 app、启动走别的命令」。
- 保持既有 `launch` 签名与错误分类：SSH 会话 → `launch-failed` + `reason: 'ssh-session'`；解析全败 → `command-not-found` + `detail.tried`；观察窗内非零退出 → `launch-failed`。
- 探测接口 `detect()` 返回全部**已装**项（`{ id, name, resolved }`），未装项不出现；`resolved` 同时作为图标提取定位 bundle 的输入。

**Dependencies**
- 入向：`EditorCatalog` — 名册与启动规格（P0）；`command.ts` 的解析逻辑迁移至此（P1）。
- 出向：`launchDetached` — 进程启动与观察窗（P0）。
- 外部：`@deepseek-ai/dsh-subprocess` — 擦洗 env（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface EditorRuntime {
  /** 已装编辑器清单（按应用安装判定；未装项不出现；全空合法）。 */
  detect(): Promise<readonly BuiltinEditorStatus[]>
  /** 按 id 启动；失败抛 EditorLaunchError（code 取 9 码之一）。 */
  launch(editorId: string, cwd: string): Promise<OpenEditorResult>
}
```

- 前置条件：`cwd` 已由调用方校验为存在目录。
- 后置条件：成功返回 `resolved`；失败不留下子进程（`detached` + `unref`）。

#### EditorsRoute

| 字段 | 细节 |
|-------|--------|
| Intent | `GET /api/dsh-open-in-editor/editors` 的只读载荷 |
| Requirements | 1.1, 1.2 |

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| GET | `/api/dsh-open-in-editor/editors` | 无 | `{ editors: [{ id, name, resolved }] }` | 403 `loopback-denied` |

- 探测异常一律按空表返回（fail-open），不返回 5xx。
- 载荷从「至多 1 项」变为「至多 35 项」，client 侧消费口径不变（仍是「已装 id 集合」）。

#### OpenEditorRoute

| 字段 | 细节 |
|-------|--------|
| Intent | `POST /api/dsh-open-in-editor/open-editor` 的校验与启动 |
| Requirements | 2.1, 2.2, 2.3, 2.4 |

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| POST | `/api/dsh-open-in-editor/open-editor` | `{ editorId: string, cwd: string }` | `{ result: { ok, editorId, resolved, cwd } }` | 400 `body-invalid` / `missing-fields` / `dir-missing` / `entry-not-found` / `command-not-found`；403 `loopback-denied`；500 `spawn-failed`；502 `launch-failed` |

- 校验顺序不变：loopback → JSON body → 两字段非空 → 目录存在 → id 在表内且已解析 → 启动。
- `editorId` 值域扩到名册全量；官方 app id 与内置 id 是同一套 id，无需第二张映射表。

#### IconStore

| 字段 | 细节 |
|-------|--------|
| Intent | 从本机已装应用读出图标，产出 128px PNG 字节并缓存 |
| Requirements | 1.4, 1.5, 1.6 |

**Responsibilities & Constraints**
- 输入是应用 bundle 路径（来自 `EditorRuntime.detect()` 的探测结果），输出 `Buffer | null`。一切失败（bundle 无 `.icns`、`plutil` 或 `sips` 超时 / 非零退出、临时目录不可写）一律 `null`，不抛。
- 每 id 一个 promise 缓存，成功与失败都缓存；并发请求共享同一次提取。进程内生命周期至多提取一次。
- 不持有 HTTP 面、不做名册校验——名册与已装校验在 `IconRoute`。
- 平台范围：仅 macOS 实现；其余平台直接回 `null`，由前端回落线稿。

**Dependencies**
- 入向：`EditorRuntime` 探测结果 — 提供 bundle 路径（P0）；`EditorCatalog` — 图标源与 bundle 内可执行（P0）。
- 出向：`node:fs/promises` — 临时目录与图标字节读回（P0）；进程调用面 — 以「捕获 stdout」的方式跑 `plutil` / `sips`（P0，**不能**复用 `launchDetached`，它只做 detached 启动、不捕获输出）。
- 外部：`plutil`、`sips` — 读 `Info.plist` 与 `.icns` 转换（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface IconStore {
  /** 取某编辑器的图标 PNG；不可得回 null（不抛）。 */
  load(editorId: string): Promise<Buffer | null>
}
```

- 前置条件：`editorId` 属于名册；未装项由路由先行拦下。
- 后置条件：成功回 128px PNG 字节；失败回 `null` 且不留下临时文件与子进程。
- 不变量：同一 id 的提取在本进程生命周期内至多一次。

**Implementation Notes**
- 集成：`plutil -convert json -o - <bundle>/Contents/Info.plist` 取 `CFBundleIconFile`（值可省略 `.icns` 后缀）；缺失则扫 `Resources/*.icns` 取第一个。
- 校验：转换后按 PNG 魔数确认非空字节，避免把错误输出当图片返回。
- 子进程：与 `exec.ts` 的启动路径不同——这里需要同步拿到 stdout 与退出码，故用捕获输出的调用形态并设超时，不复用 `launchDetached`。
- 风险：`sips` 在极少数损坏的 `.icns` 上会非零退出——按 `null` 处理，不重试。

#### IconRoute

| 字段 | 细节 |
|-------|--------|
| Intent | `GET /api/dsh-open-in-editor/icon/<id>` 的图像响应 |
| Requirements | 1.4, 1.5, 1.6 |

**Contracts**：Service [ ] / API [x] / Event [ ] / Batch [ ] / State [ ]

| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| GET | `/api/dsh-open-in-editor/icon/<id>` | 路径参数 `id` | `image/png`（128×128） | 403 `loopback-denied`；405（`allow: GET`）；404（无信封） |

- 前缀路由；id 取路径去掉前缀后的末段。校验顺序：loopback → 方法 → 名册与已装校验 → `IconStore.load`。
- 404 覆盖三种来源：id 不在名册、名册内但本机未装、提取失败。**不带错误信封**——`<img>` 只认状态码，且不扩 9 码集合。
- 响应头：`content-type: image/png`、`content-length`、`cache-control: private, max-age=86400`（图标随应用安装变化，不设 `immutable`）。

### client 域

#### AppRoster

| 字段 | 细节 |
|-------|--------|
| Intent | 名册的 client 侧读面：顺序、locale 键、终端条件剔除、替代锚点 |
| Requirements | 1.1, 1.5, 1.8, 1.9, 4.5 |

**Responsibilities & Constraints**
- 从 `editor-catalog` 再导出 id 名单与终端族；派生 `app.<id>` locale 键（`appLabelKeyOf(id)`）。
- 唯一持有「终端条件剔除」判据的读面：`visibleEditorIds(installed)` 在名册顺序 × 已装之后、位置替代合并之前结算——已装集合与 `TERMINAL_FAMILY` 有交集则移除 `TERMINAL_ROW_ID`，否则保留（需求 1.8、1.9）。判据不得复制到渲染层或各菜单。
- 保持既有「可命名过滤」语义：名册外的 id 返回 `null`，调用方跳过。
- 不持有 zh/en 文案。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
const APP_LABEL_KEY: Readonly<Record<string, string>>
function appLabelKeyOf(appId: string): string | null
const TERMINAL_ROW_ID = 'terminal'
const TERMINAL_FAMILY: readonly string[]
```

#### EditorIcon

| 字段 | 细节 |
|-------|--------|
| Intent | 优先渲染 host 提供的应用图标，取不到时回落随包线稿 |
| Requirements | 1.4, 1.5, 1.6 |

**Responsibilities & Constraints**
- 先渲染 `<img src={iconUrl(id)} width={size} height={size} draggable={false} alt="">`；`onError` 置本地失败态后改渲染 `icon-paths` 的线稿 `svg`。**没有任何「失败即隐藏」的分支**：界面上始终是一个可见图标，不出现空框。
- 失败态按组件实例记忆（`id` 变化即重置），不写全局缓存——同一 id 在不同行分别失败互不影响。
- 线稿口径不变：统一 `viewBox="0 0 16 16"`，尺寸由调用方给（菜单 18、主按钮 15、工作区行 14），`aria-hidden="true"`；图标是纯装饰，可读名称由所在行文案承担。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
/** 线稿兜底的绘制规格：路径数据 + 是否走描边。 */
interface IconShape {
  readonly d: readonly string[]
  readonly mode: 'stroke' | 'fill'
}
/** 兜底线稿表（35 项 + 未知 id 兜底），不参与图标取用。 */
const EDITOR_ICONS: Readonly<Record<string, IconShape>>
const FALLBACK_ICON: IconShape
function iconOf(id: string): IconShape
/** 优先 img、失败回落线稿的统一渲染组件。 */
function EditorIcon(props: { id: string; size: number; className?: string }): JSX.Element
```

- 前置条件：无（`id` 为空串时直接走线稿兜底，不发请求）。
- 后置条件：恒渲染一个可见图标节点。
- 不变量：图标元素恒 `alt=""` 或 `aria-hidden`，不参与可访问名称计算。

#### EditorsApi

| 字段 | 细节 |
|-------|--------|
| Intent | 取代 `apps-api.ts`：只调本包三条路由（探测 / 图标 / 打开） |
| Requirements | 1.3, 1.4, 2.1, 2.3 |

**Responsibilities & Constraints**
- `listInstalledEditors(signal?)`：模块级记忆化，成功（含空表）才缓存，失败返回 `[]` 不缓存，`abort` 只作用于本次等待。
- `openEditor(editorId, path, signal?)`：`POST` 本包打开路由，非 2xx 抛带状态码与错误码的 `Error`。
- 不 import 任何 `@deepseek-ai/*`，不拼接任何 `/open-in-app/*` 路径。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
function listInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[]>
/** 图标地址：拼本包图标路由前缀，不调用官方任何路由。 */
function iconUrl(editorId: string): string
function openEditor(editorId: string, path: string, signal?: AbortSignal): Promise<void>
```

#### OpenInAppMenu

| 字段 | 细节 |
|-------|--------|
| Intent | 会话头「打开方式」菜单：探测、渲染、默认态、打开与复制 |
| Requirements | 1.1, 2.1, 2.3, 2.5, 4.1–4.4, 6.3, 7.1 |

**Responsibilities & Constraints**
- 候选来源改为 `listInstalledEditors()`；`visible` 取 `resolveVisibleEditors` 的共用结算（名册顺序 ∩ 已装 → 终端条件剔除 → 位置替代合并），本文件不自算。
- `currentApp = visible.find(记忆) ?? visible[0]`，默认态由 `Menu.selectedId` 表达（既有能力，不改形态）。
- 删除自定义命令行与其错误状态；保留复制目录行与 `showCopyPath` prop 语义（消费方不传即带该行）。
- 图标改走 `EditorIcon`；`failedIcons` 隐藏逻辑删除。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

#### WorkspaceMenuRows / WorkspaceMenuMount

| 字段 | 细节 |
|-------|--------|
| Intent | 工作区行菜单的注入与逐行渲染 |
| Requirements | 1.1, 2.1, 2.5, 3.3, 3.4, 3.5, 4.1, 4.5, 6.3, 7.2 |

**Responsibilities & Constraints**
- 注入门 = `showWorkspaceMenu && showWorkspaceEditorRows`；为真时按名册 × 已装 × 替代关系直出编辑器行，末尾恒追加复制目录行。
- 删除 `normalizeItems` / `parseItem` 的 `cmd:` 分支与配置清单形态；行装配不再读数组配置。
- 默认态：行装配时读一次记忆（与 `OpenInAppMenu` 同键），命中且在可见列表内则给该行加默认标记（行内可见的状态属性，不用纯色彩差异）。
- 启动走 `openEditor`，`inFlight` 门与失败行内错误语义保持。

**Contracts**：Service [ ] / API [ ] / Event [x]（订阅设置快照）/ Batch [ ] / State [x]

#### SettingsCard

| 字段 | 细节 |
|-------|--------|
| Intent | 三开关设置面（会话头菜单 / 工作区菜单 / 工作区编辑器行） |
| Requirements | 3.1, 3.2, 3.7, 5.1 |

**Responsibilities & Constraints**
- 删除 `wsItemsInline` 勾选区（应用 / 自定义命令 / 不可用三组）、`commandsSection` 与 `CustomCommandsTable`。
- 新增单 `ToggleRow`：`showWorkspaceEditorRows`，从属于 `showWorkspaceMenu` 行（后者关闭时禁用）。
- 三行各自独立写单键，`commit` 形态保持实时写入。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

## 数据模型

### 领域模型

- 聚合边界：名册（35 项）是唯一聚合，启动规格与应用安装源是其成员属性；文案与兜底线稿是按 id 的旁表，不参与聚合不变量；应用图标本身不是领域数据，而是运行期从本机应用提取的派生字节。
- 不变量：`EDITOR_SPECS` 键集 ≡ `EDITOR_ORDER` 逐项相等；`qoder` 恒末位；`vscode` 是唯一带 `replacedByQoder` 的项；终端族 8 项恒定。

### 逻辑数据模型

**结构定义**

```typescript
/** 配置值面三键（`ConfigValues`），默认值全为 true。 */
interface ConfigValues {
  /** 会话头「打开方式」菜单是否注册（与工作区行注入门互不影响）。 */
  showMenuItems: boolean
  /** 是否在工作区行「…」菜单注入本包条目。 */
  showWorkspaceMenu: boolean
  /** 工作区菜单是否注入编辑器行（含 Qoder 行）。 */
  showWorkspaceEditorRows: boolean
}

/** client 读面返回（稳定引用，供 useSyncExternalStore）。 */
interface WorkspaceMenuConfig {
  enabled: boolean
  editorRows: boolean
}
```

**一致性与完整性**

- 键集真源：`CONFIG_DEFAULTS satisfies ConfigValues`，schema 每键 `.default(CONFIG_DEFAULTS.x).volatile()`。
- 未知键（含旧 `customCommands` / `workspaceMenuItems`）在 schema 侧按忽略处理，不报错、不阻断其余键生效（需求 5.4）。
- 默认项记忆键保持 `dsh.open-in-editor.openInApp.lastApp`（不改键名，避免用户记忆丢失）。

### 物理数据模型

无新增存储。配置经 `ctx.config` 持久化；默认项记忆在浏览器 `localStorage`；图标字节在 host 进程内存中按 id 缓存（不落盘、重启即失效）。client 不携带任何图标资源，图标一律经本包图标路由取用。

## 错误处理

### Error Strategy

- host 侧：校验失败按 9 码返回结构化信封；启动失败区分「解析不到可执行文件」（`command-not-found`，附 `tried`）与「启动了但早死」（`launch-failed`，附 `exitCode` / `stderr`）。
- client 侧：探测失败 fail-open 成空表（不阻塞菜单、不报错）；打开失败在行内以当前语言显示并保持菜单打开；图标路由 404 属正常降级路径，`<img>` 的 `onError` 直接回落线稿（不隐藏、不留空框、不打扰用户）。

### Error Categories and Responses

| 场景 | 码 / 表现 | 用户可见结果 |
| --- | --- | --- |
| 非本机请求 | 403 `loopback-denied` | 不适用（他人调用） |
| 请求体非法 / 字段缺失 / 目录不存在 | 400 `body-invalid` / `missing-fields` / `dir-missing` | 行内失败提示 |
| `editorId` 不在名册内 | 400 `entry-not-found` | 行内失败提示 |
| 名册内有但本机装不到 | 400 `command-not-found`（`detail.tried`） | 行内失败提示 |
| 解析或 spawn 抛错 | 500 `spawn-failed` | 行内失败提示 |
| 观察窗内非零退出 / SSH 会话 | 502 `launch-failed`（`exitCode` / `stderr` / `reason`） | 行内失败提示，远程会话提示不可用 |
| `custom-empty` | 保留为历史值，本 spec 后不再产生 | 不出现 |
| 图标不可得（bundle 无 icns / 提取失败 / 平台不支持） | 图标路由 404（无信封） | 该行显示兜底线稿 |

- 打开失败不写记忆、不关菜单（需求 2.3）。
- 探测失败不写缓存，下次打开重新探测。

### Monitoring

不加日志面。失败证据经既有行内错误文案暴露；`detail` 不进入用户可见文案（既有做法）。

## 测试策略

### 单元测试

- `tests/shared/editor-catalog.spec.ts`（新）：35 项顺序与 id 集、`qoder` 末位、`vscode` 唯一带替代标记、`EDITOR_SPECS` 键集 ≡ 顺序、`args` 含 `{path}` 占位；安装源形态：`macApp` 路径以 `.app` 结尾、`macExecutable` 为相对路径、`macDeveloper` 只出现在 `xcode`（需求 1.1、1.2、4.5）。
- `tests/client/components/menu/icon.spec.tsx`（新）：`<img>` 的 `src` 等于 `iconUrl(id)`、尺寸与 `alt` 透传；模拟 `onError` 后回落线稿 `svg`；**未知名同样回兜底而非空节点**；`aria-hidden` 口径（需求 1.4、1.5、1.6）。
- `tests/behaviors/icons.spec.ts`（新）：`plutil` JSON 含 / 不含 `CFBundleIconFile` 两条分支、`Resources/*.icns` 扫描兜底、`sips` 非零退出 → `null`、同一 id 两次 `load` 只提取一次（需求 1.4、1.5）。
- `tests/behaviors/config.spec.ts`（改）：三键默认值全 true、未知键被忽略、旧 `workspaceMenuItems` 残留不报错（需求 3.2、5.4）。
- `tests/client/components/menu/editors-api.spec.ts`（新，替代 `apps-api.spec.ts`）：探测与打开只向本包路由发请求、路径不含 `/open-in-app/`；`iconUrl(id)` 拼出本包图标前缀；成功才缓存、失败不缓存（需求 1.3、1.4、2.1）。
- `tests/client/components/menu/register.spec.ts`（改）：`readWorkspaceMenuConfig` 返回双布尔；`undefined` / 非 ready 一律 fail-open 为 true（需求 3.2、3.3、3.4）。

### 集成测试

- `tests/routes/editors.spec.ts`（改）：载荷含全量已装项、未装项缺席、探测异常 → 空表；「只装命令行未装 `.app`」的项不出现；`xcode-select -p` 指向 CLT 时 `xcode` 不出现（需求 1.1、1.2）。
- `tests/routes/icons.spec.ts`（新）：非 loopback → 403；非 GET → 405 且带 `allow`；未知 id / 名册内未装 → 404 且无错误信封；成功 → 200 + `content-type: image/png` + `cache-control`（需求 1.4、1.5、1.6）。
- `tests/routes/open-editor.spec.ts`（改）：未知 `editorId` → `entry-not-found`；名册内未装 → `command-not-found` + `tried`；SSH → `launch-failed` + `reason: 'ssh-session'`（需求 2.1、2.2、2.4）。
- `tests/routes/index.spec.ts`（改）：路由表**不含** `/api/dsh-open-in-editor/run`；表长与断言同步（需求 5.3）。
- `tests/client/components/menu/service-face.spec.tsx`（改）：经 `openInEditorMenu` 取得的菜单与两处同形（同一批编辑器行 + 默认态）（需求 7.1）。

### E2E / UI 测试

- `tests/client/components/menu/open-in-app-menu.spec.tsx`（改）：候选来自本包探测；无 `cmd:` 行；默认态落在记忆项上，记忆不可见时落首个（需求 2.1、4.1–4.4、5.2）；终端族成员逐个成行且此时不出现泛化「终端」行、一个具体终端都没装时出现该行（需求 1.8、1.9）。
- `tests/client/components/menu/workspace-menu.spec.tsx`（改）：开关开 → 注入编辑器行 + 末尾复制目录行；开关关 → 零编辑器行；行内默认态标记（需求 3.3、3.4、4.1、4.5、6.3）；行数与行序按终端条件剔除口径计（需求 1.8、1.9）。
- `tests/client/components/settings/settings-card.spec.tsx`（改）：卡内只渲染三个开关、无勾选项、无自定义命令表；`showWorkspaceMenu` 关闭时编辑器行开关禁用（需求 3.1、5.1）。
- `tests/client/i18n/locales.spec.ts`（改）：`zh` / `en` 键集相等且不含 `customCommands*` 键；`menu.item.copyPath` 中文为「复制目录」（需求 5.2、6.1、6.2）。

### 门禁

- `pnpm -C packages/dsh-open-in-editor test` — 全包测试（`--maxWorkers=1`）。
- `pnpm check:repo` — `faces`（`menu/` 落点合法）、`limits`（三节）、`locales`（键集）、`tests`（测试归属）、`docs`（README/limits 口径）。
- `pnpm -C packages/dsh-git-worktree test` — 跨包清理后跑一次该包测试，确认其余用例仍绿。
- `pnpm check:all` — 提交前全量门禁。

### 未覆盖与人工核验

- 真机点击启动 34 项编辑器需人工抽验（自动化只能到路由与 spawn 参数）。
- 真图标外观需人工抽验：取 VS Code / Xcode / Ghostty / Qoder / Finder 五个代表行，确认菜单里显示的是应用自身图标而非线稿。本机装了 Ghostty，故泛化「终端」行不出现（需求 1.8 的可见结果）。
- Windows / Linux 的图标提取本期不实现，一律回落线稿——登记为 `docs/limits/open-in-editor.md` 的已知缺口，并列入 Revalidation Triggers。
