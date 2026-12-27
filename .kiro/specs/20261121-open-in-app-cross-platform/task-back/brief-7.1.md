# Task Brief · 7.1 limits 四条口径改写

## 范围（Boundary: `docs/limits/open-in-editor.md`）

就地改写本文件的 8 处条目（引言图标面 + 图标来源 + 旧 macOS-only 缺口 + 回落缓存 + 点开必败 + 探测缓存 + Qoder + 终端族）。
不追加补丁段、不写「已废弃 / 按新规格」；不改版本头（第 3 行 `v0.11.0` 归 7.2）、不改 README、不改代码、不改 tasks / design、不提交。

## 格式约束（先确认，不凭感觉）

| 约束 | 来源 | 本票处置 |
|---|---|---|
| 必须含 `## 依赖的非公开契约` / `## 已知功能缺口` / `## 共存与冲突结论` 三节 | `scripts/check-repo.mjs:1072` `LIMITS_SECTIONS` | 只改节内条目，节结构不动 |
| 文件必须含 `v<package.json version>` 子串 | `check-repo.mjs:919-922` | 版本头保持 `v0.11.0` 原样 |
| 不得含计划期坐标（`任务 07` / `波 A` / 裸 `§3` / `V3）` 等） | `scripts/lib/plan-coordinate.mjs` + `check-repo.mjs:1141` | 新增条目避开这些形态 |

## 验收判据（逐条可判）

| # | 判据（票面 + requirements 8.1–8.4 + design.md:726） | 落点 |
|---|---|---|
| A1 | 「图标提取只在 macOS 实现」条（含「本期不实现…」展开）零命中 | `grep '只在 macOS 实现'` |
| A2 | 新增「Windows / Linux 的发现与图标未在真实设备上验证」登记（入「已知功能缺口」节，与 design.md:726 的真机边界、既有「不修的理由」写法一致） | 文件新条目 |
| A3 | 「`vscode` / `vscodeinsiders` 行点开必败」整条（含实测证据引用）零命中 | `grep '点开必败'` |
| A4 | Qoder 条改写为「同组只留名册最靠前一行」，且不再出现旧词「位置替代」 | `grep '位置替代'` |
| A5 | 终端族条改写为组内去重 + 泛化「终端」行已退役 | `grep '各自按名册顺序成行'`、`grep '泛化「终端」行让位'` |
| A6 | 名册基数「35 项」→「34 项」 | `grep '35 项'` |
| A7 | 探测缓存条按 6.2 现状（非空才写、空表不写）与 6.3 遗留（同一挂载内无二次探测入口）改写 | 文件条目 |
| A8 | 图标条目按三平台实现写（`icons.ts` darwin `app-bundle`、win32 `executable`、linux `desktop`） | 文件条目 |
| A9 | `pnpm check:repo` RC=0（limits 段零违规）且三节齐在 | 命令输出 |

## 语义真源（改口径按代码写，不凭印象）

- 名册 34 项、`group: 'editor' | 'terminal'`、`vscode` 前置于 `cursor`、`qoder` 末位：`src/shared/editor-catalog.ts:47-48,97-134,605-617`
- 组内去重判据、泛化「终端」行退役：`src/client/components/menu/visible-editors.ts:9-10,52-67`
- 探测缓存「非空才写、空表不写」：`src/client/components/menu/editors-api.ts:57-73`
- 三平台取图链路：`src/behaviors/core/icons.ts:4-19,340-374`
- 三平台定位链路与 macOS `open -a` 启动：`src/behaviors/core/locator.ts:1-19`、`editor-catalog.ts:186-196`

## 完成定义

- A1–A9 全绿；文件内同一事实无新旧并存；表格与三节结构未破坏。
