# Task Brief · 7.2 README 与版本 lockstep

## 范围（Boundary: 包 README、根 README 本包那一行、版本 lockstep 点位）

1. `packages/dsh-open-in-editor/README.md`：就地改写「已装判定」「启动」「图标」三处描述；清掉名册条与 Qoder 条的旧落位口径、终端族旧口径（含「使用」段第 2 条的同一旧口径）。
2. 根 `README.md` 包表中 `[packages/dsh-open-in-editor]` 那一行（按包名定位，不依赖行号）：只改描述文字。
3. 版本号 6 文件 8 值同值升 `v0.12.0`（含 `docs/limits/open-in-editor.md:3` 版本头）。

不追加补丁段、不写「现已支持…」；不改代码逻辑、不改 tasks / design / limits 正文（除第 3 行版本头）、不提交。

## 版本点位（`grep` 实测，非历史行号）

| # | 文件:行 | 形态 |
|---|---|---|
| 1 | `packages/dsh-open-in-editor/package.json:3` | `"version": "0.11.0"` |
| 2 | `packages/dsh-open-in-editor/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.11.0')`（**票面预扫写的 `plugin-meta.ts` 已漂移**，实际在 `src/version.ts`） |
| 3 | `packages/dsh-open-in-editor/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.11.0')` |
| 4 | 包 `README.md:3` | `> 当前版本：**v0.11.0**` |
| 5 | 包 `README.md:122` | 配置片段首行注释 `# dsh-open-in-editor v0.11.0 配置片段…` |
| 6 | `docs/limits/open-in-editor.md:3` | `> 对应当前版本：**v0.11.0**` |
| 7 | `tests/client/components/settings/settings-card.spec.tsx:298` | `getByText('v0.11.0')` |
| 8 | `tests/client/components/settings/settings-card.spec.tsx:300` | `toContain('（OpenInEditor）v0.11.0')` |

`README.md:50`（测试矩阵）与 `vX.Y.Z 起` 类注释属沿革，不随版本同改（仓内既有口径，`grep` 无命中即未受影响）。

## 版本习惯判据（minor vs patch）

`git log -- packages/dsh-open-in-editor/package.json`：`v0.9.0` → `v0.10.0`（内置编辑器与 Qoder 行）→ `v0.11.0`（文档口径 + 版本 lockstep）——功能新增一律 minor 升。本 feature 新增三平台发现与图标、退役位置替代与泛化终端行、CLI 面变更 → **minor，`0.12.0`**。

## 验收判据

| # | 判据 | 落点 |
|---|---|---|
| A1 | 「已装判定」条按三平台定位链改写（macOS 应用包 / Xcode 开发者目录 / Windows 注册表 + 固定路径 + 命令名 / Linux 桌面启动项 + 固定目录 + 命令名） | 包 README 功能段 |
| A2 | 「启动」口径按实际能力写（macOS `open -a <bundle>`；可执行 / 桌面启动项自身可执行；`{path}` 启动期展开） | 包 README 功能段 |
| A3 | 「图标」条写三者来源（应用包 `plutil`+`sips`；Windows 可执行文件 PowerShell；Linux `Icon=` + XDG 主题，PNG / SVG 原样） | 包 README 功能段 |
| A4 | 名册条：34 项、组内去重、命令行组只列具体终端行、泛化「终端」行已退役 | 包 README 功能段 |
| A5 | Qoder 条：无「恒末位」「位置替代」「顶替 VSCode 行」「落位居于…」「落在 Cursor 之后」「列首位」旧口径 | `grep` |
| A6 | 根 README 本包行描述同步（去掉「自持 35 项…」旧口径） | `grep` |
| A7 | 8 值同值 `v0.12.0` / `0.12.0` | `grep -c` |
| A8 | 旧口径零命中；`pnpm -C packages/dsh-open-in-editor test` RC=0（含版本渲染用例） | 命令 |
| A9 | `typecheck` / `check:repo` / `fmt:check` RC=0 | 命令 |

## 语义真源（按代码写，不凭印象）

- 名册 34 项、`group`、`vscode` 前置 `cursor`、`qoder` 末位、位置替代已退役：`src/shared/editor-catalog.ts:1-23,47-48,91-134`
- 组内去重、命令行组只含具体终端行：`src/client/components/menu/visible-editors.ts:9-10,42-67`
- 三平台定位链与命中形状 → 启动 / 图标来源：`src/behaviors/core/locator.ts:1-24`
- 三平台取图：`src/behaviors/core/icons.ts:1-24`
- 探测缓存语义：`src/client/components/menu/editors-api.ts:1-17`
- 口径事实来源（7.1 已定稿）：`docs/limits/open-in-editor.md:34-39`

## 完成定义

A1–A9 全绿；同一事实不新旧并存；未越界改其他包行与 spec 正文。
