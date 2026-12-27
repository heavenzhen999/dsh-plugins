# 调研与设计综合 · 20261121-open-in-app-cross-platform

## 调研范围

- 本仓既有实现：`packages/dsh-open-in-editor/src/{shared,behaviors,routes,client}/**`（名册、定位、启动、图标、可见行结算），以及 `tests/**` 的四分组组织方式与注入夹具形态。
- 官方参照（只读形状，不抄实现）：`deepseek-harness/packages/host/open-in-app/src/{catalog,resolver,icons,internals,shared}.ts` 与 `packages/client/ui-open-in-app/src/client/**`。
- 详细勘察笔记：`task-back/discovery-design.md`（扩展点、注入面、落点约束、官方 locator 形状、改造面、九条风险）。
- 规范：`docs/standards/**` 中与 `src/` 落点、路径段数（≤6 段，`R-1-CM-NAME-3`）、一级面（`R-1-CM-NAME-6`，`check:repo` 的 halves 段）、测试镜像（`R-1-CM-TEST-1`）相关的条款。
- 咨询的技能：`session-hygiene`（派发与输出门）。设计类技能不适用（本规格无 UI 视觉改动，菜单渲染保持 `20261113` 成果）。

## 关键发现

1. **`resolved` 一名二职**：它既是「启动命令」又是「图标 bundle 的载体」（`icons.ts:157` 靠去掉 `/macExecutable` 后缀反推 bundle）。三平台化后两者必须拆开，否则 Windows 的 exe 路径承载不了 Linux 的 desktopId、也承载不了 Windows 的图标来源。
2. **定位层缺两类注入**：现在只有「文件是否存在」与「PATH 解析」，没有「读文件」与「跑带输出的子进程」。Windows 注册表（`reg.exe`）与 Linux `.desktop` 都需要它们，说明 `EditorInternals` 必须变宽，且所有 harness 要复核。
3. **官方 locator 共 10 种**（含 `fixed`），`IconSource` 实际是两态（`app-bundle` / `executable`）+ Linux 上字段缺席由 `desktopId` 补位；图标产物是 `{bytes, contentType}`，Linux 可能是 SVG。
4. **落点只有一条路**：`src/behaviors/core/<name>.ts` 已恰好 6 段，不能再建子目录；不建 `src/behaviors/index.ts` 就不会撞 `faces` 段。
5. **名册顺序调整有连锁**：把 `vscode` 前置到 `cursor` 之前会撞「前 34 项与官方顺序逐项相同」等四条既有断言，属主动改写不变量（需求已在相邻期望声明 Override）。

## 设计综合

### 1 泛化

需求 1（Windows 发现）、2（Linux 发现）、3（macOS 定位范围）、4（途径容错）、6（图标）是同一底层问题的不同变体：**每个编辑器在每个平台上 = 一条「定位器链 → 已验证启动目标 + 图标来源」**。因此设计一个定位器模型（`Locator` 判别联合 + `resolveLocator`），让三平台与容错都落在它上面，而不是给每个平台写一套分支：

- 容错（需求 4）自然成为「每条定位器内部 catch 后返回 `null`」——单条失败只丢该项，全失败即空集。
- 图标（需求 6）自然成为定位器输出的 `iconSource`，不再靠反推 `resolved` 后缀。
- macOS「判定与启动同源」保持不变：`app` 定位器命中即给出 bundle，启动形态 `open -a <bundle>`。

需求 7（同组去重）是 `20261113` 终端族剔除的泛化：把「泛化终端行让位于具体终端」升格为「同组内只保留名册最靠前的已装行」，组由名册声明（`group?: 'editor' | 'terminal'`），判据仍只在 `visibleEditorIds` 一处实现。

### 2 自建与采纳

| 组件 | 决策 | 理由 |
|---|---|---|
| 定位器种类与字段形状 | **采纳**官方形状（`app` / `xcode` / `cli` / `file` / `scan` / `app-paths` / `install-record` / `desktop` / `fixed`） | 与官方同构便于对照与后续维护；形状已被官方实战检验 |
| 注册表解析 | **采纳**官方的文本解析策略（按 `REG_SZ|REG_EXPAND_SZ` 列匹配、默认值标签归一为 `(Default)`、键路径按 `\` 切分） | 官方注释点明 `reg.exe` 会本地化默认值标签，按字面 `(Default)` 匹配在非英文 locale 会失效 |
| `.desktop` 解析 | **自建**（在采纳形状之上补两条官方未处理的情形：`Exec` 的 `%f/%F/%u` 占位符剥离、`env VAR=x cmd` 前缀） | 官方只取首 token，这两类 desktop 文件会被误判；本仓可补且补后仍是纯解析、可单测 |
| 图标提取 | **部分采纳**：macOS 沿用本仓 `plutil`+`sips`；Windows 采纳官方的 PowerShell `ExtractAssociatedIcon`；Linux **自建** `Icon=` 主题目录查找（含 SVG） | 无第三方依赖约束下这是唯一路径；SVG 支持见「决策记录」 |
| 官方 `github-desktop` 定位器 | **不采纳**（GitHub Desktop 按 `app`（darwin）/ `file`（其余）处理） | 其版本化目录 + `ELECTRON_RUN_AS_NODE` 组合启动属「同时启动 GUI 与 CLI」的特例，超出「打开工作区」的需求面；差异登记进 limits |
| 官方 `fallbackLaunch` 字段 | **不采纳** | 仅 `xcode` 用它做 `xed` 失败兜底；本仓 `xcode` 走 `open -a <bundle>`，不存在需要兜底的第二通道 |
| 官方客户端部件 | **不采纳**（沿用 `20261113` 自持菜单） | 需求范围外已明确：不依赖官方任何界面部件或数据来源 |

### 3 简化

- **压平一层**：不建 `core/locator/` 子目录（7 段违规），定位层落 `core/locator.ts` 单文件；注册表与 `.desktop` 的纯解析各自独立成文件（都是为了可单测，不是为抽象而抽象）。
- **不设可插拔定位器注册表**：定位器是判别联合 + 一个 `switch`，不需要工厂/注册机制——当前只有 9 种，且没有第三方扩展点。
- **图标不做格式归一**：不把 SVG 转 PNG，直接按原始 contentType 返回；`<img>` 两种都能渲染，转换只会引入无谓依赖。
- **去重纯函数不新建文件**：`builtin-editors.ts`（位置替代）整体删除，组内去重并入既有 `visible-editors.ts` 的唯一结算点，避免同一职责两处实现。
- **不做 Windows 注册表缓存跨请求**：一次 `detect()` 一个 `reg.exe` pass（官方 `RegistryViewOnce` 的等价物），不做进程级缓存——探测本来就是每请求现探。

## 决策记录（人工裁决）

| 决策 | 取值 | 依据 |
|---|---|---|
| 名册形状 | 官方式分平台**定位器链** | 用户 2026-11-21 裁决（vs 平铺字段 + 平台分支代码） |
| Linux 图标 | **支持 SVG**（`IconStore` 返回 `{bytes, contentType}`，路由头随之） | 用户 2026-11-21 裁决；需求 6.1 要求显示应用自身图标，Firefox 等应用图标确为 SVG |
| 编辑器组成员 | 含 `cursor`，且 `vscode` 前置到 `cursor` 之前 | 用户 2026-11-21 确认与裁决；破「官方顺序逐项相同」不变量，已在需求相邻期望声明 Override |
| Windows 注册表读取 | 只走 `reg.exe query`，不引第三方依赖 | 既有约束（无新增依赖）；代码页导致中文 `DisplayName` 可能乱码，登记进 limits |

## 风险与缓解

| 风险 | 缓解 |
|---|---|
| 注入面变宽导致既有 harness 全红 | `EditorInternals` 新字段做成可选并提供真实缺省；`makeEditorRuntime` 的调用点逐个复核（`src/index.ts` 与测试 harness） |
| 注册表 dump 失败被 `Promise.all` 放大成整体失败 | 每条定位器内部 catch → `null`；路由层维持「整体异常降级为空表」的既有 fail-open |
| `.desktop` 的 `Exec` 形态多样 | 纯解析层显式处理引号、占位符、`env` 前缀，并逐类给单测用例 |
| 名册顺序调整撞四条既有断言 | 在对应测试中就地改写期望，并在 design 的 Overrides 里记录 |
| Qoder 的旧 `macExecutable` 是脚本而非 GUI 二进制 | 统一走 `open -a <bundle>`，由系统解析包内主程序，脚本型字段整体退役 |
| Windows/Linux 无法真机验证 | 单测夹具（注册表转储文本 / `.desktop` 文本 / 图标字节）+ limits 登记「未在真实设备上验证」 |
