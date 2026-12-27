---
VERDICT: APPROVED
TASK: 7.1
ROUND: 2
---

## 核查摘要

- 复核面：`docs/limits/open-in-editor.md` 全文（47 行逐行读）+ 工作区 diff；未凭回执断言。
- 结构：`^## ` 恰 3 节（依赖的非公开契约 / 已知功能缺口 / 共存与冲突结论），第 3 行版本头仍 `v0.11.0`。四条旧口径自跑 grep 全零命中：`只在 macOS 实现` 0、`点开必败` 0、`位置替代` 0、`各自按名册顺序成行` 0、`泛化「终端」行让位` 0；另 `35 项`、`本期不实现`、`整族剔除` 亦 0。改写条目均为就地陈述句，无补丁式追加段、无新旧并存。
- 票面：第 3 行未动；README / tasks / design 未改（`git status --porcelain` 仅 doc + 两个 src 未用 import，见 FINDINGS 3）。
- 需求 8.1→35 行新登记且旧条已撤；8.2→零命中；8.3→38 行「同组只留名册最靠前一行、名册不再承载位置语义」；8.4→39 行「组内去重 + 泛化『终端』行退役」。逐条满足。

### 上轮 4 条 FINDINGS
1. （Important）核实**已修复**：`open-in-app-menu.tsx:340-351` deps=`[]`，`523` 行由 `open` 驱动 Popover、trigger 恒渲染 → 关开不重探；`workspace-menu/mount.ts:240-248` 探测在注入器装配期一次，每次菜单装配走的 `mountIntoOpenMenu`（155-174）不探测；`editors-api.ts:62-73` 非空才写缓存。新表述与代码相符（措辞瑕疵见 FINDINGS 1）。
2. （Suggestion）**已落实**：design.md:371 `editor` 组 = `cursor`/`vscode`/`vscodeinsiders`/`windsurf`/`qoder`，与括注逐项同值；catalog `group: 'editor'` 恰 5 项（185/200/215/230/605），`vscode` 确在 `cursor` 前、`qoder` 末位。
3. （Suggestion）**已落实且为真实分支**：`icons.ts:352-358` 每平台只接受自身 kind，其余回 `null` → 404 → 线稿；「应用包给到 Windows 链 / 桌面启动项给到 macOS 链」两条举例均可成立。
4. （Suggestion/FYI）35 行「（macOS 有真机用例）」仍成立（前 spec `task-back/installed-rows-verify.md` 为 macOS 真机实测），不造成误读，不阻塞。
- 抽验（上轮已核两条）：Qoder 三平台链与 `editor-catalog.ts:605-617` 一致（darwin `Qoder IDE.app`；win32 app-paths→固定路径→cli；linux `qoder.desktop`→cli）；终端 8 项同组、`visible-editors.ts:52-67` 组内去重、全未装即该组零行；名册 34 项（`grep -c` = 34，`icon-paths.ts` 34 键 + 兜底线稿）。

### 机械结果
| 命令 | RC | 关键输出 |
| --- | --- | --- |
| `pnpm check:repo` | 0 | 扫描 18 段 / 9 包，limits 段零违规 |
| `pnpm fmt:check` | 0 | 569 files |
| `pnpm lint` | 0 | oxlint --deny-warnings 无告警 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | tsc --noEmit |
| `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | 0 | 31 files / 634 tests passed |

- TBD/TODO/FIXME/HACK/XXX：CLEAN（改动三文件 0 命中）
- Secrets：CLEAN
- Boundary：doc 内 ✅；另有 2 个 src 未用 import 删除越界，见 FINDINGS 3（非行为、非阻塞）
- RED 证据：票面 RED = 旧口径 grep 基线（impl-7.1 记录 HEAD 命中 5 行），本次自跑改后零命中，成立

## FINDINGS

1. **[Suggestion]** 37 行「工作区行在菜单装配时」：实现是**注入器装配期一次**（`workspace-menu/mount.ts:240-248`，插件挂载时；每次菜单装配走的 `mountIntoOpenMenu` 不探测）。操作结论（关开不重探、需换挂载）正确，但「菜单装配时」易被读成「每次打开菜单装配」。建议写「工作区行在注入器装配（插件挂载）时一次」。非阻塞。
2. **[Suggestion]** 34 行 Linux 取图写作 `icons/<theme>/<size>/apps/`，实现只查固定 `hicolor`（`icons.ts:41` `ICON_THEME = 'hicolor'`；296-302 遍历尺寸与扩展名）。`<theme>` 会被读成跨主题解析，建议写实 `icons/hicolor/<size>/apps/`。非阻塞。
3. **[Suggestion]** 未申报的越界改动：`src/index.ts`、`src/behaviors/core/icons.ts` 各删一条未用 import（mtime 21:48，晚于 impl-7.1 的 21:47、早于 doc 的 21:52），正是使其转绿的 `no-unused-vars` 两条。超出 7.1 `_Boundary: docs/limits/open-in-editor.md`，无行为影响；建议在 7.1 提交说明记明归属或回退，避免作为未声明的工作区改动被后续任务顺手提交。
4. **[FYI]** 上轮 ④ 未改动的「（macOS 有真机用例）」经复核仍成立，不构成误读。

## SUMMARY

四条口径与三处整改均与代码逐字相符、五项门禁全绿（634/634），仅余三条非阻塞的措辞与归属建议；7.1 可接受为完成。
