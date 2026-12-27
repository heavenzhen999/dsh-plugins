---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.md
---

## 变更摘要

1. 撤掉「图标提取只在 macOS 实现」整条（含「本期不实现这两端的提取」展开），改为登记「Windows / Linux 的发现与图标未在真实设备上验证」，落在「已知功能缺口」节（与 design.md:726 的真机边界同口径）。
2. 图标来源条就地改写为三平台口径：macOS 应用包 `plutil` + `sips` 转 128px PNG；Windows 可执行文件 PowerShell `[System.Drawing.Icon]::ExtractAssociatedIcon`；Linux 桌面启动项 `Icon=`（绝对路径直读 / XDG 图标主题目录，PNG / SVG 原样返回）。
3. 撤掉「`vscode` / `vscodeinsiders` 行点开必败」整条（含实测证据引用）——macOS 启动已改为系统 `open -a <bundle>`，该缺口不再存在。
4. Qoder 条改写为「编辑器组内只留名册最靠前一行」（`vscode` 前置 `cursor`、`qoder` 恒末位），不出现旧词「位置替代」，名册不再承载「谁顶替谁」的位置语义。
5. 终端族条改写为「命令行组组内只留名册最靠前一行；泛化『终端』行已退役」，删除「各自成行 / 不整族剔除 / 泛化行让位」旧口径。
6. 名册基数「35 项」→「34 项」；探测缓存条改为 6.2 现状（非空才写、空表与失败都不写）并补 6.3 遗留（同一挂载内无二次探测入口）。
7. 版本头第 3 行 `v0.11.0` 未动；README / 代码 / tasks / design 未动；未创建提交。

## 证据明细

### 四条旧口径零命中（改后）

`grep -n '只在 macOS 实现\|点开必败\|位置替代\|各自按名册顺序成行\|泛化「终端」行让位\|35 项' docs/limits/open-in-editor.md` → **无输出，GREP_RC=1（零命中）**。

RED 基线（`git show HEAD:docs/limits/open-in-editor.md`）命中 5 行：34（含「35 项」）、35（只在 macOS 实现）、37（点开必败）、39（位置替代）、40（各自按名册顺序成行 / 泛化行让位）。

### check:repo 的 limits 段（改前 / 改后）

| 时点 | RC | 结论 |
|---|---|---|
| 改前 | 0 | `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| 改后 | 0 | 同上 |

说明：`check-repo.mjs` 的 limits 段只判三节齐在 + 版本子串同值 + 无计划期坐标（`check-repo.mjs:1072`、`:919-922`、`:1141`），不判条目文字，故 RED 由上面的 grep 基线承担，不是 check:repo 变红。改后三节齐在（`^## ` 计数 = 3），版本头 `v0.11.0` 仍在第 3 行且与 `package.json` 同值（版本同值归 7.2）。

### 逐条验收核实（Requirements 8.1–8.4 + 票面）

| 判据 | 结果 | 落点 |
|---|---|---|
| 8.1 / A1「图标提取只在 macOS 实现」零命中 | ✅ | grep 零命中（RED 时在 35 行） |
| 8.1 / A2 新增「Windows / Linux 的发现与图标未在真实设备上验证」 | ✅ | 文件 35 行，入「已知功能缺口」节 |
| 8.2 / A3「点开必败」零命中 | ✅ | grep 零命中（RED 时在 37 行） |
| 8.3 / A4 位置替代条改写为组内只留名册最靠前一行、无旧词 | ✅ | 文件 38 行 |
| 8.4 / A5 终端族条改写为组内去重 + 泛化行退役 | ✅ | 文件 39 行 |
| A6 名册 35 项 → 34 项 | ✅ | 文件 34 行 |
| A7 探测缓存条按 6.2/6.3 现状改写 | ✅ | 文件 37 行 |
| A8 图标条目按三平台实现写 | ✅ | 文件 34 行 |
| A9 格式门禁 `fmt:check` RC=0 | ✅ | `All matched files use the correct format.`（569 files） |

### 代码路径清单（改口径的语义真源）

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts:47-48` — `EditorGroup = 'editor' | 'terminal'`（组内去重唯一真源）
- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts:97-134` — 名册 34 项顺序（`vscode` 前置 `cursor`、`qoder` 末位）
- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts:605-617` — Qoder 三平台定位链（darwin `Qoder IDE.app` / win32 App Paths→固定路径→cli / linux desktop→cli）
- `packages/dsh-open-in-editor/src/client/components/menu/visible-editors.ts:9-10,52-67` — 组内去重只留名册最靠前一行；泛化「终端」行已退役
- `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts:57-73` — 探测缓存「非空才写、空表不写」
- `packages/dsh-open-in-editor/src/behaviors/core/icons.ts:4-19,340-374` — 三平台取图与失败/成功同缓存
- `packages/dsh-open-in-editor/src/behaviors/core/locator.ts:1-19` — 三平台链首命中即赢、macOS 启动 `open -a <bundle>`

### 全量门禁（只关切 limits 段）

`pnpm check:all` → **RC=1**，分段：`check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build` / `fmt:check` 全 ok，唯一红为 **lint** 段 2 条 `no-unused-vars`（`packages/dsh-open-in-editor/src/index.ts:26` 的 `resolveInternals`、`packages/dsh-open-in-editor/src/behaviors/core/icons.ts:29` 的 `IconSource`）。本票未改任何代码（`git status --porcelain` 仅 `M docs/limits/open-in-editor.md` + 新增 `brief-7.1.md` / `impl-7.1.md` / `impl-7.1.log`），该红为既存遗留，与本票无关。

### 原始输出

`task-back/impl-7.1.log`（46 行：RED 基线、改后零命中、check:repo 改前/改后、fmt、三节与版本头、check:all 分段与 lint 红点、git status）。
