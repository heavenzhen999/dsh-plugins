# 设计文档 · 20261121-open-in-app-cross-platform

## 概览

**Purpose**：本功能让 `dsh-open-in-editor` 的「装了没 / 怎么启动 / 显示什么图标」三件事在三平台上同构——macOS 按应用包、Windows 按系统安装痕迹、Linux 按桌面启动项定位；同时把「同组编辑器只留一行」的规则从终端族特例升格为通用组规则，并修掉 macOS 上 VS Code 两行点开必败的已登记缺口。

**Users**：使用 DSH Web 的 macOS / Windows / Linux 用户（会话头「打开方式」菜单、工作区行菜单），以及经 `openInEditorMenu` 服务复用同一菜单的 `dsh-git-worktree` 用户。

**Impact**：把名册从「一条扁平记录 + 命令名候选」改为「按平台声明的定位器链」，定位/启动/图标三件事从既有编辑器中抽出成独立层；图标取用从「macOS 专用」扩到三平台（含 SVG）；`20261113` 的位置替代合并整体退役。

### Goals

- 三平台都只列出「确实装了、且点得开」的编辑器行（需求 1–3）。
- 单条发现途径失败不拖垮菜单（需求 4）。
- macOS 上任一行（含此前必败的 VS Code 两行）点击可启动（需求 5.2）。
- 三平台都显示应用自身图标，取不到回兜底（需求 6）。
- 同组编辑器行按名册顺序只留一个（需求 7）。

### Non-Goals

- 不实现官方 `github-desktop` 定位器（GitHub Desktop 按 `app` / `file` 处理，差异登记 limits）。
- 不实现官方 `fallbackLaunch`、不引入「启动失败自动换第二通道」。
- 不依赖官方 `open-in-app` 的任何界面部件或数据来源（沿用 `20261113` 自持菜单）。
- 不做 Windows / Linux 的真机验证（夹具验收 + limits 登记）。
- 不做图标自定义、不打包品牌图标资源。

## Boundary Commitments

### This Spec Owns

- 名册的形状：分平台定位器链、`group` 分组标记、`vscode` 前置到 `cursor` 之前的顺序调整。
- 定位层：定位器执行的唯一实现（`resolveLocator`），以及「已验证启动目标 + 图标来源」这个内部结果类型。
- 注册表与 `.desktop` 的纯解析实现。
- 图标来源的三平台取用与媒体类型（含 SVG）。
- 客户端可见行结算里的「同组去重」判据（唯一实现点）。
- `docs/limits/open-in-editor.md`、包 README、版本 lockstep 的口径。

### Out of Boundary

- 菜单 / 设置卡 / 跨插件服务面的结构与交互（沿用 `20261113` 成果，本规格不改）。
- 9 码错误集合、SSH 拒绝、观察窗时长的语义（沿用，不改）。
- 官方插件的宿主条目与客户端部件（保留但不调用）。
- `docs/standards/**` 条款与门禁判据。
- Windows / Linux 的图标自定义、编辑器管理界面。

### Allowed Dependencies

- 上游本仓组件：`shared/protocol.ts`（线协议）、`behaviors/core/exec.ts`（detached 启动 + 观察窗）、`client/i18n`（文案字典）、`@deepseek-ai/schemastery`（配置 schema）。
- 系统能力：`xcode-select`、`plutil`、`sips`、`reg.exe`、PowerShell（`System.Drawing.Icon`）、XDG 目录约定。
- 禁止：任何第三方 npm 依赖；任何 `@deepseek-ai/dsh-host-open-in-app` / `dsh-client-ui-open-in-app` 的运行期导入。

### Revalidation Triggers

- 名册形状变化（`EditorSpec` 字段集）→ 所有 harness 与 `editor-catalog.spec.ts` 需复核。
- `BuiltinEditorStatus.resolved` 的**语义**变化（字节形状不变）→ client 的 `typeof string` 形状校验无需改，但展示口径（`resolved` 在 macOS 是 bundle 路径、其余是可执行路径）需复核。
- 图标契约 `IconStore.load` 返回值变化（`{bytes, contentType}`）→ 图标路由与 client 图标组件需复核。
- 可见行结算判据变化（组内去重）→ 两处菜单与服务面同形断言需复核。
- 任一定位器新增字段 → `docs/limits` 的平台覆盖口径需复核。

## Overrides（与 `20261113-open-in-editor-decouple` 的覆盖关系）

| 被覆盖条目 | 原口径 | 本规格口径 |
|---|---|---|
| 需求 1 第 1 条 | 名册顺序沿用解耦前 | 例外：`vscode` 前置到 `cursor` 之前，除这两项外其余 32 项不变 |
| 需求 1 第 8、9 条 | 具体终端各自成行、泛化「终端」行让位 | 升格为同组去重：命令行组只留名册最靠前的一行 |
| 需求 7 第 5、6 条（本规格内覆盖） | 未装具体终端时出现泛化「终端」行 | 泛化「终端」行退役：菜单只列具体终端行，未装任何具体终端时该组不出行 |
| 需求 4 第 5 条 | 默认项按位置替代后的可见列表计算 | 前提失效：位置替代退役，默认项按去重后的可见列表计算 |
| 需求 2 第 1 条（缺陷） | 点击应启动该编辑器（`vscode` 两行实际必败） | 本规格修掉：macOS 启动统一 `open -a <bundle>` |
| 需求 1 第 3 条 / 2 第 3 条的缓存细则 | client 探测「成功（含空表）才缓存」 | 改为「**非空结果才缓存**」：host 全败与真空集在线上不可区分，空表若被缓存则需求 4.2 的「下次重新尝试识别」永不发生 |

## 架构

### Existing Architecture Analysis

- 现状（`20261113` 收口）：`shared/editor-catalog.ts` 是纯数据名册；`behaviors/core/editors.ts` 里 `appSourceOf` / `resolveTarget` / `spawnCommandOf` 三件套同时负责「定位」「已装判定」「启动形态」；`behaviors/core/icons.ts` 靠 `detect().resolved` 去后缀反推 bundle。
- 必须保持的集成点：`routes/*` 三条路由、`shared/protocol.ts` 的线字段、client `editors-api` 的请求路径与形状校验、`exec.ts` 的启动与观察窗语义、9 码错误分类。
- 处理的技术债：`resolved` 一名二职（既当启动命令又当图标 bundle 载体）——本规格拆开。

### Architecture Pattern & Boundary Map

```mermaid
graph LR
  subgraph shared["shared 域（纯数据）"]
    CAT[editor-catalog.ts<br/>定位器链 + group]
    PROTO[protocol.ts<br/>线字段与错误码]
  end
  subgraph host["host 半区（behaviors/core）"]
    LOC[locator.ts<br/>定位器执行 → ResolvedEditor]
    WIN[windows-registry.ts<br/>reg dump 解析]
    DESK[desktop-entries.ts<br/>.desktop 解析 + XDG]
    RT[editors.ts<br/>EditorRuntime：detect / launch]
    ICON[icons.ts<br/>IconStore：三平台提取]
    EXEC[exec.ts<br/>detached + 观察窗]
  end
  subgraph routes["routes 面"]
    RE[editors.ts]
    RO[open-editor.ts]
    RI[icons.ts]
  end
  subgraph client["浏览器半区"]
    VIS[visible-editors.ts<br/>组内去重唯一判据]
    API[editors-api.ts]
    MENUS[两处菜单 + 服务面]
  end
  CAT --> LOC
  WIN --> LOC
  DESK --> LOC
  LOC --> RT
  RT --> RE
  RT --> RO
  RT --> ICON
  ICON --> RI
  EXEC --> RT
  PROTO --> RE
  PROTO --> RO
  PROTO --> API
  VIS --> MENUS
  API --> MENUS
```

**Architecture Integration**

- 选定模式：**定位器链 + 单一解析层**（数据声明在 `shared`，执行集中在 `behaviors/core/locator.ts`）。理由：三平台的差异全在「怎么找」，找之后（已装判定、启动形态、图标来源）完全同构，因此差异只应存在于数据与一个 `switch` 里。
- 领域边界：`shared` 只放数据与类型（零 IO）；`behaviors/core/locator.ts` 只回答「这条编辑器在本平台解析成什么」；`editors.ts` 只做装配与启动编排；`icons.ts` 只回答「这个来源的图标字节是什么」；client 只做呈现与去重。
- 保留的既有模式：`EditorInternals` 注入式依赖（测试不碰真实 FS 与进程）、`exec.ts` 的观察窗语义、9 码错误分类、client 的模块级记忆化（**非空结果才缓存；空表不缓存**——需求 4.2 的重试前提）。
- 新组件的理由：`locator.ts` 让三平台共用一条执行路径（否则 `if (platform)` 会在 `editors.ts` 里继续长）；`windows-registry.ts` 与 `desktop-entries.ts` 是纯解析，独立成文件才可单测。
- Steering 符合度：新文件全落 `src/behaviors/core/<name>.ts`（6 段，`R-1-CM-NAME-3`）；不新建 `src/` 一级目录（`R-1-CM-NAME-6`）；不建 `behaviors/index.ts`（避开 `faces` 段）；无第三方依赖。
- 实现顺序（并行边界）：① 契约与数据（`shared/editor-catalog.ts` 的定位器链与值对象、`protocol.ts` 注释、`route-deps.ts`）→ ② `windows-registry.ts` 与 `desktop-entries.ts`（纯解析，**可并行**）→ ③ `locator.ts` → ④ `editors.ts` 与 `icons.ts`（**可并行**）→ ⑤ `routes/*` 与装配 → ⑥ client 去重与缓存语义 → ⑦ 文档与版本。每层以包级 `pnpm -C packages/dsh-open-in-editor test` 回绿为收口。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|---|---|---|---|
| 运行时 | Node（宿主） | `reg.exe` / `plutil` / `sips` / PowerShell 子进程 | 全部经既有 `run` 注入面 |
| 语言 | TypeScript（严格、禁 `any`） | 定位器判别联合与契约类型 | 复用既有类型写法 |
| 测试 | vitest（四分组） | 解析纯函数 + 路由集成 + 夹具化平台 | 真机用例用 `describe.runIf` |
| 依赖 | 无新增 | — | 约束见 `Allowed Dependencies` |

## File Structure Plan

### Directory Structure

```
packages/dsh-open-in-editor/
├── src/
│   ├── shared/
│   │   ├── editor-catalog.ts      # 改：定位器链 + group + 顺序（vscode 前置）
│   │   └── protocol.ts            # 改：仅注释（resolved 的按平台语义）；不含图标类型
│   ├── behaviors/core/
│   │   ├── locator.ts             # 新：定位器执行（平台无关）→ ResolvedEditor
│   │   ├── windows-registry.ts    # 新：reg.exe dump 解析 + 一次 pass 读取
│   │   ├── desktop-entries.ts     # 新：.desktop 解析 + XDG 目录查找 + Icon= 解析
│   │   ├── editors.ts             # 改：装配 locator，detect/launch 重写
│   │   ├── icons.ts               # 改：三平台图标提取 + {bytes, contentType}
│   │   └── exec.ts                # 不变：启动与观察窗
│   ├── routes/
│   │   ├── editors.ts             # 改：内部结果 → 线字段映射
│   │   ├── open-editor.ts         # 改：注释与值域口径
│   │   ├── icons.ts               # 改：content-type 随 store 返回值
│   │   ├── shared/route-deps.ts   # 改：RouteDeps 增 iconStore（组合根注入点）
│   │   └── index.ts               # 改：组合根注入 locator 依赖
│   ├── client/menu/
│   │   ├── visible-editors.ts     # 改：终端条件剔除 → 组内去重（唯一判据）
│   │   ├── editors-api.ts         # 改：空表不写缓存（需求 4.2 的重试前提）
│   │   ├── app-labels.ts          # 改：再导出清单去掉已退役的 `TERMINAL_ROW_ID`（泛化行整体退役）
│   │   └── builtin-editors.ts     # 删：位置替代合并整体退役
│   └── index.ts                   # 改：组合根装配
└── tests/
    ├── shared/editor-catalog.spec.ts    # 改：定位器形状 + 顺序例外
    ├── behaviors/
    │   ├── locator.spec.ts              # 新：三平台解析矩阵
    │   ├── windows-registry.spec.ts     # 新：dump 解析（含非英文默认值标签）
    │   ├── desktop-entries.spec.ts      # 新：.desktop 解析（引号 / 占位符 / env 前缀）
    │   ├── editors-core.spec.ts         # 改：harness 扩注入项
    │   └── icons.spec.ts                # 改：三平台分支 + contentType
    ├── routes/editors.spec.ts                   # 改：三平台载荷矩阵
    ├── routes/open-editor.spec.ts               # 改：open -a / argv / SSH / tried
    ├── routes/icons.spec.ts                     # 改：png 与 svg 两种媒体类型
    ├── routes/index.spec.ts                     # 改：装配 iconStore 后仍构造三路由
    └── client/menu/
        ├── visible-editors.spec.ts      # 改：组内去重
        ├── open-in-app-menu.spec.tsx    # 改：去重后期望
        ├── workspace-menu.spec.tsx      # 改：去重后期望
        ├── service-face.spec.tsx        # 改：三处同形期望
        ├── editors-api.spec.ts          # 改：空表不缓存 → 下次重新请求（需求 4.2）
        └── builtin-editors.spec.ts      # 删：随 builtin-editors.ts 一并作废
```

### Modified Files

| 文件 | 改什么 / 为什么 |
|---|---|
| `src/shared/editor-catalog.ts` | `EditorSpec` 改为「`group` + `args` + 分平台定位器链」；34 项逐项声明定位器；`vscode` 与 `cursor` 交换位次 |
| `src/behaviors/core/editors.ts` | 删 `appSourceOf` / `resolveTarget` / `spawnCommandOf` 三件套；`detect` 走 locator 并返回内部 `ResolvedEditor[]`；`launchEditor` 用解析出的 `LaunchSpec` |
| `src/behaviors/core/icons.ts` | `bundleOf` 反查退役，改按 `iconSource` 分支；darwin / win32 / linux 三条提取路径；返回值带 contentType |
| `src/routes/editors.ts` | 内部结果映射为线字段（`resolved` 的含义随平台而定） |
| `src/routes/icons.ts` | 响应头随 contentType；store 从组合根注入 |
| `src/client/components/menu/visible-editors.ts` | `visibleEditorIds` 由「终端条件剔除」改为「组内去重」；`TERMINAL_ROW_ID` 概念并入 `group` |
| `src/client/components/menu/builtin-editors.ts` | 删除（位置替代合并） |
| `src/index.ts`、`src/routes/index.ts` | 装配 `IconStore` 与 locator 依赖 |
| `src/routes/shared/route-deps.ts` | `RouteDeps` 声明式依赖面增 `iconStore`（图标 store 从「路由内自建」改为组合根注入的必经点） |
| `docs/limits/open-in-editor.md` | 需求 8.1–8.4 四条 |
| `packages/dsh-open-in-editor/README.md`、根 `README.md` 包表行、6 文件 8 值 | 需求 8.5 / 8.6 |

## System Flows

### 探测：一次 detect 的定位链

```mermaid
flowchart TD
  A[detect] --> B[建一次 pass 上下文<br/>注册表 / XDG 目录索引 惰性]
  B --> C{名册逐项<br/>Promise.all}
  C --> D[取本平台定位器链]
  D --> E{链中逐个 resolveLocator}
  E -- 命中 --> F[ResolvedEditor<br/>launch + iconSource + resolved]
  E -- 该条抛错/失败 --> G[记 ok:false，继续下一条]
  E -- 链全败 --> H[该项不出行]
  F --> I[汇成列表]
  G --> I
  H --> I
```

流程层决策：每条定位器内部 catch → 该项不出行（需求 4.1），不让单条失败经 `Promise.all` 放大成整体失败；所有条目都失败时自然得到空集（需求 4.2），且**不写缓存**——缓存语义留在 client 的 `editors-api`（**非空结果才缓存；空表不缓存**，否则 4.2 的「下次重新尝试识别」永不发生）。

### 启动：从行到进程

```mermaid
sequenceDiagram
  participant U as 用户
  participant M as 菜单行
  participant R as POST /open-editor
  participant T as EditorRuntime
  participant L as locator
  participant X as exec.launchDetached
  U->>M: 点击某行
  M->>R: {editorId, cwd}
  R->>T: launch(editorId, cwd)
  T->>T: 名册校验 → SSH 拒绝
  T->>L: resolve(该 id)
  L-->>T: LaunchSpec
  T->>X: command + args（{path} 已展开）
  X-->>T: 观察窗结果
  T-->>R: OpenEditorResult 或 EditorLaunchError
  R-->>M: 200 / 4xx·502（9 码之一）
```

流程层决策：macOS 上定位器的 `LaunchSpec` 恒为 `open -a <bundle> <展开后的参数>`——由系统解析包内主程序，名册不再持有「包内可执行叫什么」（这正是 `vscode` 必败的根因）；错误分类与 SSH 顺序完全沿用既有实现。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
|---|---|---|---|---|
| 1.1 | Windows 未进 PATH 也出现 | EditorCatalog / EditorLocator / EditorRuntime | `app-paths` / `install-record` / `scan` / `file` 定位器 | 探测流程 |
| 1.2 | 多来源只一行 | EditorLocator | 定位器链「首命中即赢」 | 探测流程 |
| 1.3 | 认不出不显示 | EditorLocator | `resolve` 返回 `ok:false` | 探测流程 |
| 1.4 | 卸载后刷新即消失 | EditorsApi（除「空表不缓存」外不变） | 每次 `detect()` 现探、无进程级缓存 | 探测流程 |
| 2.1 | Linux 桌面启动项出现 | EditorCatalog / EditorLocator | `desktop` 定位器 + `desktopId` | 探测流程 |
| 2.2 | desktop 与 CLI 并存只一行 | EditorLocator | 链序（`desktop` 先于 `cli`） | 探测流程 |
| 2.3 | 纯 CLI 在 PATH 也出现 | EditorLocator | `cli` 定位器 | 探测流程 |
| 2.4 | 都没有不显示 | EditorLocator | 链全败 → `ok:false` | 探测流程 |
| 3.1 | 系统级应用目录 | EditorCatalog / EditorLocator | `app` 定位器 + 应用根 | 探测流程 |
| 3.2 | 用户级应用目录 | EditorCatalog / EditorLocator | 应用根含 `~/Applications`（home 展开） | 探测流程 |
| 3.3 | 同名以系统级为准 | EditorLocator | 应用根顺序即优先级 | 探测流程 |
| 3.4 | Xcode 跟开发者目录 | EditorLocator | `xcode` 定位器（目录须以 `.app` 结尾） | 探测流程 |
| 4.1 | 单途失败不拖垮 | EditorLocator / EditorRuntime | 每条定位器内部 catch | 探测流程 |
| 4.2 | 全失败空集且下次重试 | EditorRuntime / EditorsApi | 空集合法；**非空结果才缓存、空表不缓存**（下次必重新探测） | 探测流程 |
| 5.1 | 点击用工作区路径启动 | EditorRuntime / OpenEditorRoute | `launch(id, cwd)` + `{path}` 展开 | 启动流程 |
| 5.2 | macOS 任一行可启动 | EditorRuntime / OpenEditorRoute | macOS `LaunchSpec = open -a <bundle>` | 启动流程 |
| 5.3 | 失败行内提示、不关菜单、不写记忆 | OpenInAppMenu（既有）/ EditorsApi | `EditorLaunchError` → 行内文案 | 启动流程 |
| 5.4 | SSH 拒绝 | EditorRuntime | `launch-failed` + `reason: 'ssh-session'`（先于解析） | 启动流程 |
| 5.5 | 重复点击忽略 | OpenInAppMenu / WorkspaceMenuRows（既有） | `inFlight` 门 | 启动流程 |
| 5.6 | 目标不可用 → 行内提示不弹框 | EditorRuntime / OpenEditorRoute | `command-not-found` + `detail.tried` | 启动流程 |
| 6.1 | 显示应用自身图标 | IconStore / IconRoute | `load(id) → {bytes, contentType}` | 图标取用 |
| 6.2 | 取不到回兜底 | IconStore / EditorIcon（既有） | `null` → 404 → 线稿 | 图标取用 |
| 7.1 | 组内只留名册最靠前 | VisibleEditors | `visibleEditorIds` 组内去重 | 可见行结算 |
| 7.2 | Qoder 与 VS Code → VS Code | EditorCatalog / VisibleEditors | `group: 'editor'` + 名册顺序 | 可见行结算 |
| 7.3 | Cursor 与 VS Code → VS Code | EditorCatalog / VisibleEditors | `vscode` 前置 + 组内去重 | 可见行结算 |
| 7.4 | 组内全未装不出现 | VisibleEditors | 组内无已装 → 空 | 可见行结算 |
| 7.5 | 装了具体终端 → 只留靠前者 | VisibleEditors | 组内去重同一判据 | 可见行结算 |
| 7.6 | 未装具体终端 → 不出任何终端行 | EditorCatalog / VisibleEditors | 命令行组无成员 → 空 | 可见行结算 |
| 7.7 | 无组行各自出现 | VisibleEditors | 无 `group` 者不参与去重 | 可见行结算 |
| 8.1 | limits 撤图标缺口 + 未真机验证登记 | 文档 | `docs/limits/open-in-editor.md` 已知功能缺口节 | — |
| 8.2 | limits 撤 vscode 必败 | 文档 | 同上 | — |
| 8.3 | limits 位置替代条改写 | 文档 | 同上 | — |
| 8.4 | limits 终端族条改写 | 文档 | 同上 | — |
| 8.5 | README 功能段改写 | 文档 | 包 `README.md` 功能段 | — |
| 8.6 | 版本 lockstep 6 文件 8 值 | 文档 / 元数据 | 沿用 `20261113` 需求 8 第 3 条点位 | — |

## Components and Interfaces

| 组件 | 域/面 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
|---|---|---|---|---|---|
| EditorCatalog | shared | 名册：定位器链 + 分组 + 顺序 | 1.1–1.3, 2.1, 3.1–3.2, 7.2–7.6 | 无（零 IO） | State |
| EditorLocator | host | 执行定位器链 → `ResolvedEditor` | 1.1–1.4, 2.1–2.4, 3.1–3.4, 4.1 | EditorCatalog（P0）、WindowsRegistry（P1）、DesktopEntries（P1） | Service |
| WindowsRegistry | host | `reg.exe` dump 解析与一次 pass 读取 | 1.1–1.3 | 注入 `run`（P0） | Service |
| DesktopEntries | host | `.desktop` 解析 + XDG 查找 | 2.1–2.3 | 注入 `readFile`/`exists`（P0） | Service |
| EditorRuntime | host | 探测与启动编排（错误分类、SSH） | 4.1–4.2, 5.1–5.6 | EditorLocator（P0）、exec（P0） | Service |
| IconStore | host | 三平台图标提取与缓存 | 6.1–6.2 | EditorRuntime（P0）、注入 `run`/`fs`（P0） | Service |
| EditorsRoute / OpenEditorRoute / IconRoute | routes | 线协议入口 | 1.4, 5.1–5.6, 6.1–6.2 | 上述 host 组件（P0） | API |
| VisibleEditors | client | 可见行结算（组内去重唯一判据） | 7.1–7.7 | EditorCatalog 再导出（P0） | State |

### shared 域

#### EditorCatalog

| 字段 | 细节 |
|---|---|
| Intent | 名册的纯数据真源：每项在三个平台各自怎么找、属哪个组、argv 模板 |
| Requirements | 1.1, 1.2, 1.3, 2.1, 3.1, 3.2, 7.2, 7.3, 7.4, 7.5, 7.6 |

**Responsibilities & Constraints**
- 持有 34 项 id 的冻结顺序（**本规格后**：`vscode` 第 4、`cursor` 第 5，其余依次不变、`qoder` 末位）、`group` 标记与终端族名单（泛化「终端」行已从名册删除：35 → 34 项，该 id 与常量不再存在）。
- 同时是本规格三个**值对象**的唯一定义处：`Locator`、`LaunchSpec`、`IconSource`——它们只是数据形状，host 只执行、不定义（依赖方向 shared → 无处，host → shared）。
- 每项声明 `args`（含 `{path}` 占位）与按平台的定位器链；平台键缺省即「该平台不声明」。
- 零 IO、零文案、零图形。不持有「包内可执行路径」这类外部事实（本规格退役 `macExecutable`）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
/** 定位器：每个平台一条链，链内首命中即赢。 */
type Locator =
  | {
      readonly kind: 'app'
      readonly fsNames: readonly string[]
      /** 覆盖默认应用根（系统级 → 用户级）。仅系统内置项用，缺省即默认两处。 */
      readonly roots?: readonly string[]
    }
  | { readonly kind: 'xcode' }
  | { readonly kind: 'cli'; readonly name: string }
  | { readonly kind: 'file'; readonly candidates: readonly string[] }
  | { readonly kind: 'scan'; readonly root: string; readonly namePrefix: string; readonly relativeLauncher: string }
  | { readonly kind: 'app-paths'; readonly exe: string }
  | { readonly kind: 'install-record'; readonly displayNamePrefix: string; readonly relativeLauncher?: string }
  | { readonly kind: 'desktop'; readonly desktopId: string }

/** 编辑器分组：同组内只出现名册最靠前的一行（需求 7）。 */
type EditorGroup = 'editor' | 'terminal'

interface EditorSpec {
  readonly id: EditorId
  readonly group?: EditorGroup
  /** argv 模板，元素可含 {path} 占位。 */
  readonly args: readonly string[]
  readonly darwin?: readonly Locator[]
  readonly win32?: readonly Locator[]
  readonly linux?: readonly Locator[]
}

const EDITOR_ORDER: readonly EditorId[]
const EDITOR_SPECS: Readonly<Record<EditorId, EditorSpec>>
/** 图标来源：三平台统一的「去哪儿取图」描述（host 只消费，不定义）。 */
type IconSource =
  | { readonly kind: 'app-bundle'; readonly path: string }
  | { readonly kind: 'executable'; readonly path: string }
  | { readonly kind: 'desktop'; readonly desktopId: string }

/** 启动形态：恒为 argv。`command` 由定位器给出，`args` 只含参数（不含命令名）。 */
interface LaunchSpec {
  readonly command: string
  readonly args: readonly string[]
}

function editorSpecOf(id: string): EditorSpec | undefined
function groupOf(id: string): EditorGroup | undefined
```

**分组归属（需求 7 的唯一数据源）**

| group | ids |
|---|---|
| `editor` | `cursor`、`vscode`、`vscodeinsiders`、`windsurf`、`qoder` |
| `terminal` | `ghostty`、`warp`、`iterm`、`kitty`、`windowsterminal`、`gitbash`、`gnometerminal`、`konsole` |
| 无组 | 其余 21 项（`finder`、`explorer`、`filemanager`、`zed`、`sublimetext`、`xcode`、`androidstudio`、`intellij`、`pycharm`、`webstorm`、`phpstorm`、`goland`、`rider`、`rustrover`、`fork`、`sourcetree`、`github`、`tower`、`gitkraken`、`smartgit`、`sublimemerge`） |

**定位器 kind 与使用（每 kind 至少被一行的某平台链使用，无使用者的 kind 不保留）**

| kind | 代表性行（平台） | 说明 |
|---|---|---|
| `app` | `vscode`（darwin） | 应用根双处：系统级先于用户级（需求 3.3） |
| `xcode` | `xcode`（darwin） | `xcode-select -p`，目录须以 `.app` 结尾（需求 3.4） |
| `app-paths` | `vscode`（win32） | HKCU 先于 HKLM（需求 1.1） |
| `install-record` | `androidstudio`（win32） | `InstallLocation` + 相对启动器 / `DisplayIcon` 去索引（需求 1.1） |
| `scan` | `intellij`（win32 / linux） | 版本化目录按数值感知排序取最新（需求 1.1） |
| `file` | `sublimetext`（win32） | 首个存在的绝对路径候选（需求 1.1） |
| `desktop` | `ghostty`（linux） | `TryExec` 优先，否则 `Exec`（需求 2.1） |
| `app`（覆盖根） | `finder`（darwin，`roots: ['/System/Library/CoreServices']`） | 系统内置应用同样按 bundle 定位——`resolved` 仍是 bundle 路径、图标源仍是 `app-bundle`，Finder 因此保住真图标（需求 6.1） |
| `cli` | `kitty`（linux）；`explorer`（win32）；`filemanager`（linux） | PATH 解析；仅用于「无 bundle 可定位」的打开器型行（需求 2.3）。需要多候选名时在同一条链里串联多个 `cli` 定位器（首命中即赢） |

共 **8 种** kind（`app` 的方向含「默认应用根」与「覆盖根」两种用法，表中分两行给出代表行）。不保留 `fixed`（系统自带行改由 `cli` 表达，避免「定位器自带 launch」与 `EditorSpec.args` 的优先级二义）与官方 `github-desktop`。

逐项 105 条链的具体声明属数据工作（落在任务组），由两条单测守护：**每个被使用的 kind 都有对应解析用例**、**每项在其声明的平台上链非空**。

- 前置条件：无。
- 后置条件：`EDITOR_SPECS` 键集 ≡ `EDITOR_ORDER`；`qoder` 为末位。
- 不变量：声明了定位器链的平台键，其链非空；`group` 只出现在上表列出的 id 上；所有行的启动形态恒为 argv（不存在第二套启动形态）；`TERMINAL_FAMILY` 的 id 集合与 `group: 'terminal'` 的 id 集合由单测守相等（一份真源、两种读取；泛化「终端」行退役后两者都是 8 项具体终端）。

### host 域

#### EditorLocator

| 字段 | 细节 |
|---|---|
| Intent | 把「名册一项 × 本平台」解析成「已验证启动目标 + 图标来源」，三平台共用一条执行路径 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1 |

**Responsibilities & Constraints**
- 持有应用根（`/Applications`、`~/Applications`，home 由注入给出）、XDG 数据目录、一次 pass 的注册表视图与 desktop 索引；三者都**惰性**读取（没用到就不付子进程）。
- 每条定位器内部 catch 并返回 `ok:false`（附带 `tried`）：单条失败只丢该项（需求 4.1）。
- 不持文案、不启动进程（启动留给 `EditorRuntime`）。

**Dependencies**
- 入向：EditorCatalog — 读名册声明（P0）；WindowsRegistry — App Paths / 安装记录（P1）；DesktopEntries — `.desktop` 查找（P1）；注入 `exists` / `resolveExecutable` / `run` / `readFile` / `home` / `platform`（P0）。
- 出向：EditorRuntime — 提供 `resolveEditor(id)`（P0）；IconStore — 提供 `iconSource` 查询（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
// IconSource 与 LaunchSpec 的定义在 shared/editor-catalog.ts（见 EditorCatalog 契约），此处只引用。

/** 定位成功的编辑器（host 内部形状，不上线）。 */
interface ResolvedEditor {
  readonly id: string
  readonly name: string
  /** 展示用的启动目标（macOS 为 bundle 路径；其余为可执行路径）。 */
  readonly resolved: string
  readonly launch: LaunchSpec
  readonly icon: IconSource | null
}

/** 解析结果：失败时携带本次链上按链序已试过的目标，供 command-not-found 的 detail.tried。 */
type LocateResult =
  | { readonly ok: true; readonly editor: ResolvedEditor }
  | { readonly ok: false; readonly tried: readonly string[] }

interface EditorLocator {
  /** 名册外 id / 本平台未声明 → ok:false 且 tried 为空。 */
  resolve(editorId: string): Promise<LocateResult>
}
```

- 前置条件：名册声明该平台键。
- 后置条件：`ok:true` 时 `resolved` 非空字符串；`launch.command` 为绝对路径或系统命令名；`launch.args` 只含参数、不含命令名（避免命令重复拼接）。
- 不变量：
  - 同一次 `detect()` pass 内，注册表只读一次、desktop 目录只枚举一次。
  - `tried` = 本次链上按链序实际尝试过的候选/路径（与既有 `detail.tried` 语义一致）。
  - **darwin 上 `app` / `xcode` 命中时 `launch` 恒为** `{command:'open', args:['-a', <bundle>, ...展开后的 spec.args]}`——由系统解析包内主程序，名册不持有「包内可执行叫什么」（需求 5.2 的修复点就在这条不变量）。
  - 系统内置应用行（`finder`）走 `app` 定位器（覆盖根见 kind 表），命中即 bundle：`resolved` = bundle 路径、`iconSource` = `{kind:'app-bundle'}`、`launch` = `{command:'open', args:['-a', <bundle>, ...spec.args]}`，`spec.args` 只写 `['{path}']`。
  - 无 bundle 的打开器型行（`explorer` / `filemanager`）走 `cli` 定位器解析命令（`explorer` / `xdg-open`），`launch = {command: 解析结果, args: 展开后的 spec.args}`。
  - **不存在第二套启动形态**：所有行都是 argv，`exec.ts` 的 `launchDetached(command, args, cwd)` 完全够用、不需改。
  - **图标来源判据**：定位结果为 bundle（以 `.app` 结尾）→ `app-bundle`；为可执行文件 → `executable`；`desktop` 定位器命中 → `desktop`（带 `desktopId`）。

#### WindowsRegistry

| 字段 | 细节 |
|---|---|
| Intent | `reg.exe query` 的纯解析与一次 pass 读取（App Paths + 卸载记录） |
| Requirements | 1.1, 1.2, 1.3 |

**Responsibilities & Constraints**
- 纯解析函数：输入 dump 文本，输出 `Map<小写 exe, 值>` 与 `Map<displayName 前缀, 记录>`；不碰进程。
- 读取一次 `reg.exe query <root> /s`，三条根（App Paths HKLM / HKCU、卸载记录）。注册表视图按 pass 记忆化。
- 解析必须与 locale 无关：按 `REG_SZ|REG_EXPAND_SZ` 列匹配，默认值标签归一为 `(Default)`。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
/** 内联形状（不用 Pick<EditorInternals>，避免 windows-registry ↔ editors 的类型级环）。 */
interface RegistryInternals {
  readonly run: (command: string, args: readonly string[]) => Promise<string>
  readonly platform: NodeJS.Platform
}
interface InstallRecord {
  readonly displayName: string
  readonly installLocation: string | null
  readonly displayIcon: string | null
}
function parseRegistryDump(dump: string): ReadonlyMap<string, ReadonlyMap<string, string>>
function createRegistryView(internals: RegistryInternals): WindowsRegistryView
interface WindowsRegistryView {
  /** 两条 App Paths 根各一张图，按「用户级在前、系统级在后」的优先级排列（不吃合并覆盖）。 */
  appPathViews(): Promise<readonly ReadonlyMap<string, string>[]>
  installRecords(): Promise<ReadonlyMap<string, InstallRecord>>
}
```

- 前置条件：`platform === 'win32'`（其余平台不实例化）。
- 后置条件：任一 `reg.exe` 失败 → 对应视图为空表，不抛错。
- 不变量：同一 pass 内每条根只查询一次。

#### DesktopEntries

| 字段 | 细节 |
|---|---|
| Intent | `.desktop` 的解析、XDG 目录查找与 `Icon=` 解析 |
| Requirements | 2.1, 2.2, 2.3 |

**Responsibilities & Constraints**
- `parseDesktopEntry(text)`：只取 `Exec` / `TryExec` / `Icon`；`Exec` 解析须处理引号、`%f/%F/%u/%U` 占位符、`env VAR=x cmd` 前缀。
- `xdgDataDirectories(env)`：`XDG_DATA_HOME` → `XDG_DATA_DIRS`（缺省 `/usr/local/share`、`/usr/share`）。
- `findDesktopEntry(desktopId, dirs, exists)`：按目录优先级首个命中即赢（需求 3.3 的同构语义用到 desktop 上）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface DesktopEntry {
  readonly exec: string | null
  readonly tryExec: string | null
  readonly icon: string | null
}
function parseDesktopEntry(text: string): DesktopEntry
function xdgDataDirectories(env: Readonly<Record<string, string | undefined>>): readonly string[]
async function findDesktopEntry(
  desktopId: string,
  dirs: readonly string[],
  exists: (path: string) => boolean,
): Promise<string | null>
```

- 前置条件：`platform === 'linux'`（其余平台不实例化）。
- 后置条件：不可解析时 `exec` / `tryExec` / `icon` 各自为 `null`。
- 不变量：解析纯函数无 IO。

#### EditorRuntime

| 字段 | 细节 |
|---|---|
| Intent | 探测与启动的编排：定位（委派 locator）、错误分类、SSH 拒绝、观察窗 |
| Requirements | 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6 |

**Responsibilities & Constraints**
- `detect()` → `ResolvedEditor[]`（内部形状，含 launch / icon）；`launch(editorId, cwd)` 用 `LaunchSpec` + `{path}` 展开。
- 错误分类保持 9 码：未知 id → `entry-not-found`；解析不到 → `command-not-found` + `detail.tried`；SSH → `launch-failed` + `reason: 'ssh-session'`（先于解析）；观察窗内非零退出 → `launch-failed` 带 exitCode/stderr。
- macOS 上 launch 恒为 `open -a <bundle> <展开后的参数>`（需求 5.2 的修复点）。
- `EditorInternals` 扩 `readFile` / `run` / `home`（均可选、有真实缺省）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface EditorRuntime {
  detect(): Promise<readonly ResolvedEditor[]>
  launch(editorId: string, cwd: string): Promise<OpenEditorResult>
  /** 供 IconStore 取图：未装/名册外返回 null。 */
  iconSourceOf(editorId: string): Promise<IconSource | null>
}
```

- 前置条件：无。
- 后置条件：`detect()` 不抛错（定位器内部 catch）；`launch()` 只抛 `EditorLaunchError`。
- 不变量：9 码集合不扩；SSH 判定先于任何解析。

#### IconStore

| 字段 | 细节 |
|---|---|
| Intent | 三平台图标提取：bundle icns / exe 资源 / desktop `Icon=`，返回字节与媒体类型 |
| Requirements | 6.1, 6.2 |

**Responsibilities & Constraints**
- darwin：`app-bundle` → `plutil` 取 `CFBundleIconFile`（缺失扫 `Resources/*.icns`）→ `sips -Z 128` → PNG。
- win32：`executable` → PowerShell `System.Drawing.Icon::ExtractAssociatedIcon` → PNG。
- linux：`desktop` → `Icon=` 值 + XDG 图标目录（`hicolor/<size>/apps` 等）→ **PNG 或 SVG 原样返回**，不做格式转换。
- 按 id 一次、成功与失败都缓存（进程内）；不可得一律 `null`，不抛错。
- 临时目录现建现删，产物只在内存。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```typescript
interface IconPayload {
  readonly bytes: Buffer
  readonly contentType: 'image/png' | 'image/svg+xml'
}
interface IconStore {
  /** 不可得返回 null（未装、无图标、提取失败、平台不支持）。 */
  load(editorId: string): Promise<IconPayload | null>
}
```

- 前置条件：无。
- 后置条件：返回值的 `bytes` 非空且媒体类型与实际字节一致。
- 不变量：同一 id 每进程至多提取一次。

### Implementation Notes（跨组件汇总；各组件块内不重复，模板要求的分块写法在此以汇总表替代）

| 组件 | 集成 | 校验 | 风险 |
|---|---|---|---|
| EditorCatalog | 纯数据，被 host 与 client 双侧读取 | 「每 kind 有使用者」「每平台链非空」「顺序例外」三条单测 | 105 条链逐项声明易漏项 → 由上述断言守住 |
| EditorLocator | 装配在 `EditorRuntime` 内，注册表 / XDG 视图按 pass 惰性 | 三平台解析矩阵（注入 `platform`/`exists`/`run`/`readFile`/`home`） | `EditorInternals` 变宽 → `src/index.ts` 与 5 处 harness 需复核；`explorer` 位于 `%SystemRoot%` 而非 `system32`，PATH 解析可能不命中 → 夹具用例覆盖，命中不了时在 limits 登记 |
| WindowsRegistry | 由 locator 首次用到时实例化 | dump 解析纯函数用例（含非英文默认值标签、CRLF、`DisplayIcon`） | `reg.exe` 代码页导致中文 `DisplayName` 可能乱码 → 只用前缀匹配，登记 limits |
| DesktopEntries | 同上 | `.desktop` 解析用例（引号 / `%f` / `env` 前缀 / XDG 优先级） | 非标准 desktop 文件会解析失败 → 按未装处理（需求 4.1） |
| EditorRuntime | 组合根与 locator、exec 装配 | 路由级：`open -a` 形态、SSH 先于解析、`tried` 内容 | macOS `open -a` 对 **Qoder**（旧字段是脚本）能否带起窗口未实测 → 列入人工核验 |
| IconStore | 组合根注入（经 `route-deps.ts`），按 id 一次缓存 | 三平台分支 + png/svg 两种媒体类型 | Windows PowerShell 提取依赖系统可用性 → 失败即 `null` 回兜底 |
| VisibleEditors | client 两处菜单 + 服务面共用 | 组内去重矩阵（编辑器组 / 命令行组 / 无组 / 全未装） | 与 `20261113` 有 4 条断言冲突，需就地改写 |

### routes 面

#### EditorsRoute / OpenEditorRoute / IconRoute

| 字段 | 细节 |
|---|---|
| Intent | 三条线协议入口，形状沿用既有，仅内部映射与响应头随契约变化 |
| Requirements | 1.4, 5.1, 5.2, 5.3, 5.4, 5.6, 6.1, 6.2 |

**API Contract**

| 方法 | 端点 | 请求 | 响应 | 错误 |
|---|---|---|---|---|
| GET | `/api/dsh-open-in-editor/editors` | — | `{editors: BuiltinEditorStatus[]}` | 403 loopback-denied |
| POST | `/api/dsh-open-in-editor/open-editor` | `{editorId, cwd}` | `{result: OpenEditorResult}` | 既有 9 码 |
| GET | `/api/dsh-open-in-editor/icon/<id>` | — | 图像字节 + `content-type`（png / svg） | 403（沿用既有 `loopback-denied` 信封）/ 405 / 404（无信封） |

- `BuiltinEditorStatus` 线字段不变（`{id, name, resolved}`）；`resolved` 语义按平台：macOS 为 bundle 路径、其余为可执行路径。
- 图标路由的 `content-type` 取自 `IconStore` 返回的 `contentType`；缓存头保持 `private, max-age=86400`（失败 `no-store`）。

### client 域

#### VisibleEditors

| 字段 | 细节 |
|---|---|
| Intent | 可见行结算的唯一判据：组内去重（替代原「终端条件剔除」） |
| Requirements | 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7 |

**Responsibilities & Constraints**
- 输入「已装 id 集合」，输出按名册顺序的可见 id 列表：每个 `group` 只保留名册最靠前的已装项；无 `group` 的项全部保留。
- 判据只此一处；`app-labels.ts` 只再导出名册与组信息，两处菜单只读结算。
- 位置替代（`replacedByQoder` / `builtin-editors.ts`）整体退役。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
// 签名保持现状（本规格只换判据，不改调用面）
function visibleEditorIds(installed: readonly BuiltinEditorStatus[]): readonly string[]
function resolveVisibleEditors(
  installed: readonly BuiltinEditorStatus[],
  remembered: string | null,
): ResolvedVisibleEditors
function defaultEditorId(visible: readonly string[], remembered: string | null): string | undefined
```

- 前置条件：无。
- 后置条件：输出 id 均来自名册，顺序为名册序。
- 不变量：同一 `group` 在输出里至多出现一次。

## Data Models

### Domain Model

- 聚合根：编辑器（`EditorSpec`）——一个 id 在三个平台各有定位器链，属至多一个组。
- 值对象：`Locator`、`LaunchSpec`、`IconSource`、`ResolvedEditor`、`IconPayload`。
- 不变量：名册顺序是唯一排序真源（组内去重、菜单行序、默认项回落都基于它）。

### Logical Data Model

**结构定义**

```
EditorSpec 1 ── * Locator     (per platform: darwin / win32 / linux)
EditorSpec 1 ── 0..1 EditorGroup
ResolvedEditor = EditorSpec.id + launch: LaunchSpec + icon: IconSource | null + resolved: string
```

**一致性与完整性**

- 线协议只承载 `{id, name, resolved}`；`launch` / `icon` / 组信息均为宿主内部或 client 侧再导出，不上线。
- 图标缓存与探测缓存分离：前者进程内按 id 一次（成功/失败都缓存），后者由 client 每请求现探、**非空结果才缓存（空表不缓存）**。

### Data Contracts & Integration

- `GET /editors` 与 `POST /open-editor` 的字节形状不变 → client 既有形状校验无需改（需求 1.4 的「刷新后消失」由「无进程级探测缓存」保证）。
- `GET /icon/<id>` 新增 `content-type: image/svg+xml` 的可能值 → 图标路由与测试需覆盖两种媒体类型。

## Error Handling

### Error Strategy

- 定位期错误：**吞掉并按未装处理**（需求 4.1 / 4.2），绝不让单条失败变成整体 5xx。
- 启动期错误：沿用 9 码与 `detail` 结构化参数（`tried` / `cwd` / `name` / `exitCode` / `stderr` / `reason`），不新增码。
- 图标期错误：一律 `null` → 404（无信封）→ client 回线稿。

### Error Categories and Responses

- 用户错误（4xx）：`loopback-denied` / `body-invalid` / `missing-fields` / `dir-missing` / `entry-not-found` / `command-not-found` —— 形状与文案沿用既有。
- 系统错误（5xx）：`spawn-failed`（spawn 抛异常）、`launch-failed`（观察窗内非零退出 / SSH 会话）。
- 历史值：`custom-empty` 仍在 9 码集合中保留（`protocol.ts` 注释为历史），本规格不产出、也不删除（不扩不缩码集合）。
- 业务约束：远程会话不本地拉起 GUI（`launch-failed` + `reason: 'ssh-session'`）。

### Monitoring

无新增日志面：定位失败静默（按未装），启动失败经行内文案暴露。不做 console 输出（既有口径）。

## Testing Strategy

### 单元测试

| 测试文件 | 验证什么 | 需求 |
|---|---|---|
| `tests/behaviors/windows-registry.spec.ts` | dump 解析：`REG_SZ` / `REG_EXPAND_SZ` 列匹配、默认值标签在非英文 locale 下仍归一并命中、CRLF、`DisplayIcon` 去 `,<index>`、`InstallLocation` + 相对启动器 | 1.1, 1.2, 1.3 |
| `tests/behaviors/desktop-entries.spec.ts` | `Exec` 引号、`%f` 占位符剥离、`env VAR=x cmd` 前缀、`TryExec` 优先、XDG 目录优先级 | 2.1, 2.2, 2.3 |
| `tests/behaviors/locator.spec.ts` | 三平台解析矩阵：应用根顺序（系统级先于用户级）、`app.roots` 的顺序即优先级（含 `finder` 的覆盖根）、`xcode-select` 非 `.app` 不出行、链首命中即赢（多来源只一行）、单链抛错仍出其余项 | 1.1–1.3, 2.1–2.4, 3.1–3.4, 4.1 |
| `tests/client/components/menu/visible-editors.spec.ts` | 组内去重：编辑器组（Qoder/VS Code、Cursor/VS Code）、命令行组（具体终端）、组内全未装、无组行不受影响 | 7.1–7.7 |
| `tests/shared/editor-catalog.spec.ts` | 定位器链非空、`group` 只在同组成员、顺序例外（`vscode` 前于 `cursor`）、`qoder` 末位、无 `macExecutable` 残留 | 1.1, 7.2, 7.3 |

### 集成测试

- `tests/routes/editors.spec.ts`：三平台载荷（用注入平台跑矩阵），线字段仍为 `{id, name, resolved}`（需求 1.1, 1.4）。
- `tests/routes/open-editor.spec.ts`：macOS `open -a <bundle>` 形态、非 macOS 可执行形态、SSH 先于解析、`command-not-found` 带 `tried`（需求 5.1–5.4, 5.6）。
- `tests/routes/icons.spec.ts`：三种 404（名册外 / 未装 / 提取失败）、200 的 png 与 svg 两种 `content-type`、403 / 405 语义不变（需求 6.1, 6.2）。

### E2E / UI 测试

- `tests/client/components/menu/open-in-app-menu.spec.tsx`：去重后的行集合与默认项；Qoder 与 VS Code 并存时只出 VS Code（需求 7.2）。
- `tests/client/components/menu/workspace-menu.spec.tsx`：注入门不变，行数与行序按组内去重（需求 7.1, 7.6）。
- `tests/client/components/menu/service-face.spec.tsx`：三处同形（行集合、默认态、图标）在去重后仍一致（需求 7.1）。

### 既有用例承接的验收项（不新增文件的映射）

| 验收项 | 由哪条既有/微改用例守护 |
|---|---|
| 1.4 卸载后刷新即消失（无进程级探测缓存） | `tests/client/components/menu/editors-api.spec.ts`（每次现探、缓存语义） |
| 4.2 全败空表 → 下次重新尝试 | `tests/client/components/menu/editors-api.spec.ts`（空表不写缓存 → 下次重新请求） |
| 5.3 失败不关菜单、不写记忆、行内提示 | `tests/client/error-message.spec.ts` + `open-in-app-menu.spec.tsx` 既有失败用例 |
| 5.5 进行中重复点击忽略 | `tests/client/components/menu/open-in-app-menu.spec.tsx` 的 `inFlight` 用例（既有） |

### 真机与夹具边界

- macOS 真机用例沿用 `describe.runIf(process.platform === 'darwin')`：真实探测、真实图标字节（需求 3.1, 6.1 的 darwin 分支）。
- Windows / Linux 全部走注入夹具（注册表 dump 文本、`.desktop` 文本、图标字节），并在 `docs/limits/open-in-editor.md` 登记「未在真实设备上验证」（需求 8.1）。
