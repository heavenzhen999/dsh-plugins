---
STATUS: DONE
TASK: 7.2
RC: 0
EVIDENCE: task-back/impl-7.2.md
---

## 变更摘要

1. 包 README 就地改写三处能力描述：已装判定（三平台定位链、链内首命中），启动（应用包 → 系统解析 / 可执行与启动项 → 直接执行），图标（macOS `plutil`+`sips`、Windows PowerShell、Linux `Icon=` + XDG 主题）。
2. 名册条改写为 34 项 + 组内去重 + 命令行组只列具体终端行（泛化「终端」行已退役）；清掉「35 项」「位置替代」「终端行条件剔除 / 泛化行回退」旧口径。
3. Qoder 条与「使用」第 2 条改写为同组只出名册最靠前一行；清掉「落位于 VSCode 的位置」「顶替 VSCode 行」「落在 Cursor 之后」「列首位」「恒末位」。
4. 根 README 包表本包行（按 `[packages/dsh-open-in-editor]` 定位，第 9 行）描述同步为本包口径，其余行与表头未动。
5. 版本 6 文件 8 值同值升 `v0.12.0`（minor）：先改 `src/version.ts` 实测 3 条断言转红，再补齐其余 7 值回绿。
6. 未改代码逻辑、tasks.md / design.md、limits 正文（仅第 3 行版本头）；未创建提交。

## 证据明细

### 一、TDD 红 → 绿（版本渲染用例确实被咬住）

| 阶段 | 动作 | 结果 |
|---|---|---|
| 红 | 只改 `src/version.ts:13` → `'0.12.0'` | `RC=1`，`Tests 3 failed \| 631 passed (634)`：`tests/version.spec.ts` 2 条（常量与 package.json.version 一致 / 版本字面量回归）+ `tests/client/components/settings/settings-card.spec.tsx` 卡头 1 条（`:298`/`:300` 两断言同属该 test） |
| 绿 | 补齐其余 7 值与 README | `RC=0`，`Test Files 31 passed (31)`、`Tests 634 passed (634)` |

### 二、8 个 lockstep 点位逐条确认（改后 `grep -rn '0.12.0'` 全量实测）

| # | 文件:行 | 改后值 | 形态 |
|---|---|---|---|
| 1 | `packages/dsh-open-in-editor/package.json:3` | `"version": "0.12.0",` | 包版本 |
| 2 | `packages/dsh-open-in-editor/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.12.0')` | 运行期常量 |
| 3 | `packages/dsh-open-in-editor/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.12.0')` | 与 package.json 对拍的断言 |
| 4 | `packages/dsh-open-in-editor/README.md:3` | `> 当前版本：**v0.12.0**` | 包 README 版本头 |
| 5 | `packages/dsh-open-in-editor/README.md:122` | `# dsh-open-in-editor v0.12.0 配置片段（$DSH_HOME/settings.yaml）` | 配置片段首行注释 |
| 6 | `docs/limits/open-in-editor.md:3` | `> 对应当前版本：**v0.12.0**` | limits 版本头（门禁 limits 段校验与包版本同值） |
| 7 | `packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx:298` | `getByText('v0.12.0')` | 卡头渲染断言 |
| 8 | `packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx:300` | `toContain('（OpenInEditor）v0.12.0')` | 卡头文本断言 |

合计 **6 文件 / 8 值**，`grep -rn '0\.11\.0'` 在上述 6 文件 + `README.md` 全部 **零命中**。

**点位漂移更正**：票面预扫写的 `packages/dsh-open-in-editor/src/client/plugin-meta.ts` 在本 worktree 不存在（该文件为历史形态）；版本常量的实际落点是 `src/version.ts:13`，已按 `grep` 实测结果执行，位置与票面预扫的其余 7 点一致。

### 三、版本习惯判据（minor vs patch）

`git log --oneline -- packages/dsh-open-in-editor/package.json` 近期形态：`v0.9.0`（工作区行菜单注入恢复等）→ `v0.10.0`（内置编辑器与 Qoder 行）→ `v0.11.0`（文档口径 + 版本 lockstep）——**功能新增一律 minor 升**，未见 patch 升功能的先例。本 feature 新增三平台发现与图标、退役位置替代与泛化终端行、CLI 面变更 → 按判据取 **minor（0.12.0）**，与指派值一致。

### 四、包 README 三处能力改写（原地替换整行，无补丁段）

**① 已装判定（`README.md:55`）**

- 改前：`已装判定按应用、不按命令`——只写 macOS 两种来源 + 「两者都未声明的项（仅 Windows / Linux 存在的行）退回按命令名解析」+ `finder` / `terminal` 的 `open` / `xdg-open` 包装行例外。
- 改后：`已装判定按平台各自的定位链、链内首命中即赢`——macOS 应用包（系统级先于用户级、`finder` 的 `/System/Library/CoreServices` 根、`xcode` 的 `xcode-select -p` 须 `.app` 结尾）；Windows 注册表 App Paths → 卸载记录安装目录 → 固定路径 → 命令名；Linux 桌面启动项 `Exec` → 固定目录扫描 → 命令名；单环失败只丢该环、整链落空即不出行；判定与启动同源（命中应用包由系统解析、命中可执行/启动项直接执行自身路径）。
- 事实来源：`src/shared/editor-catalog.ts:32-48`（`Locator` 八种 kind）+ `:156-166`（三链口径注释）+ `src/behaviors/core/locator.ts:1-24,241`（`open -a` 只在 darwin 命中应用包时使用）。旧口径里的「`terminal` 包装行」已随泛化行退役消失，未保留。

**② 启动（`README.md:55` 同条「判定与启动同源」+ `:6` 摘要）**

- 改前：启动描述散在「已装判定」条尾（wrapper 例外）与摘要的「启动实现由本包自持」一句。
- 改后：明确「命中应用包 → 系统解析（macOS `open -a <bundle>`）；命中可执行文件或桌面启动项 → 直接执行其自身路径；不再二次按命令名解析」；摘要句同步为「三平台定位、启动实现由本包自持」。
- 事实来源：`locator.ts:10-14`（三种命中形状对应的启动形态）。

**③ 图标（`README.md:56`）**

- 改前：`host 在运行期从该应用 bundle 的 .icns 转出 128px PNG`；失败条件列「非 macOS、bundle 无 .icns、提取失败」。
- 改后：分平台取图——macOS `Info.plist` 的 `CFBundleIconFile`（缺失取 `Contents/Resources/*.icns` 首个）+ `sips` 转 128px PNG；Windows 可执行文件 PowerShell `[System.Drawing.Icon]::ExtractAssociatedIcon` 转存 PNG；Linux 桌面启动项 `Icon=`（绝对路径直读 / XDG `icons/hicolor/<size>/apps/` 档位取首个命中，PNG / SVG 原样）；失败条件改为来源缺失、来源类型与取图链不匹配、名册外 id、包内无可用图形、提取超时或非零退出。
- 事实来源：`src/behaviors/core/icons.ts:1-24,40-47`、`docs/limits/open-in-editor.md:34`（7.1 定稿口径）。

### 五、旧落位口径与终端族旧口径清理

- **名册条（`README.md:54`）** 改前：`35 项（官方可命名 app 全集 34 项 + 本包追加的 Qoder，恒末位）…终端族名单、位置替代…终端行的条件剔除…已装集合与终端族有交集时移除泛化「终端」行，否则保留，泛化行是回退形态`。改后：`34 项（…泛化「终端」行已退役、余 33 项，vscode 前置 cursor，Qoder 居名册末位）`、`组标记与每平台定位链`、`组内去重只在可见行结算一处——同一组只留名册最靠前的一行，无组项彼此互不隐藏`、`命令行组只列具体终端行（8 项）——泛化「终端」行已退役，组内一条都没装时该组零行、不出现回退行`。
- **Qoder 条（`README.md:58`）** 改前：`出现时落位居于 VSCode 在名册中的位置并顶替 VSCode 行，VSCode 不在可见列表时落在 Cursor 之后，Cursor 也不在则列首位`。改后：`与 cursor / vscode / vscodeinsiders / windsurf 同属编辑器组，组内只出名册最靠前的一行（vscode 前置到 cursor 之前，qoder 居名册末位），名册只承载每项的定位规格与组标记，不承载「哪一行取代哪一行」的落位语义`。
- **使用第 2 条（`README.md:68`）** 改前：`Qoder 可用时占据 VSCode 的位置、VSCode 行隐藏`。改后：`同一组只出现名册最靠前的一行，如 VS Code 与 Qoder 都已装时只出 VS Code`。
- **摘要（`README.md:6`）**：`编辑器名册（35 项）` → `34 项`，图标描述改三平台。
- 事实来源：`src/shared/editor-catalog.ts:1-23`（位置替代已退役）、`src/client/components/menu/visible-editors.ts:9-10,42-67`。

### 六、根 README 本包行（按包名定位，非行号）

`grep -n 'dsh-open-in-editor' README.md` 命中的包表行（当前第 9 行）：

- 改前：`| 自持 35 项编辑器名册与图标的打开菜单：会话头菜单 + 工作区行注入行 + 复制目录 |`
- 改后：`| 自持 34 项编辑器名册与三平台图标来源的打开菜单：会话头菜单 + 工作区行注入行 + 复制目录 |`

其余 8 包行、表头与表下说明未动（`git diff --stat` 显示 `README.md | 2 +-`，即单行一行一改）。

### 七、旧口径零命中（三文件）

```
grep -rn '35 项\|位置替代\|各自成行\|让位\|只在 macOS 实现\|点开必败' packages/dsh-open-in-editor/README.md README.md docs/limits/open-in-editor.md
→ (none)   # RC=1 无匹配
```

追加自查（需求 8.5 点名的 Qoder/名册旧口径词）：`grep -rn '恒末位\|顶替\|列首位\|落在 Cursor'` 在包 README 与根 README → `(none)`。
`grep -n '非 macOS\|bundle 现读\|按应用、不按命令\|位置替代'` 包 README → `(none)`（旧图标与旧判定措辞均无残留）。

### 八、验收标准逐条核实（Requirements 8.5 / 8.6）

| 判据 | 结论 | 证据 |
|---|---|---|
| 8.5-a「已装判定」按新能力改写 | 满足 | README:55 三平台定位链（见 §四-① ） |
| 8.5-b「启动」按新能力改写 | 满足 | README:55 同源句 + README:6 摘要（见 §四-②） |
| 8.5-c「图标」按新能力改写 | 满足 | README:56 三平台取图（见 §四-③） |
| 8.5-d 名册条终端族口径 =「命令行组只列具体终端行、泛化「终端」行已退役」 | 满足 | README:54 `命令行组只列具体终端行（8 项）——泛化「终端」行已退役` |
| 8.5-e Qoder 条清掉「恒末位 / 位置替代 / 顶替 VSCode 行 / 落位居于 VSCode 的位置 / 落在 Cursor 之后 / 列首位」 | 满足 | README:58 改写；`grep` 零命中（见 §七） |
| 8.6 版本 6 文件 8 值同值 | 满足 | §二 逐点表；`0.11.0` 零残留 |

### 九、门禁实测（原始输出见 `task-back/impl-7.2.log`）

| 命令 | RC | 关键行 |
|---|---|---|
| `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | **0** | `Test Files 31 passed (31)` / `Tests 634 passed (634)`（含 `settings-card.spec.tsx` 版本渲染用例） |
| `pnpm -C packages/dsh-open-in-editor typecheck` | **0** | `$ tsc --noEmit` 无输出 |
| `pnpm check:repo` | **0** | `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））`——limits 段版本头与包版本同值校验通过 |
| `pnpm fmt:check` | **0** | `All matched files use the correct format.`（569 files） |
| `pnpm check:all` | **0** | `check:all 通过（9 项）`——无本票相关红段 |

### 十、硬约束自查

- 就地改写：三处能力描述与两条旧口径均为**整行替换**，未追加「现已支持…」；同一事实无新旧并存（旧词 `grep` 六词 + 四词零命中）。
- 边界：改动仅 `README.md`（单行）、`docs/limits/open-in-editor.md`（第 3 行版本头）、包 README、包 `package.json`、`src/version.ts`、两个测试文件的版本断言；**未改代码逻辑**（`version.ts` 只改版本字面量）、未改 `tasks.md` / `design.md` / limits 正文、未动其他包。
- 未创建任何 git 提交（`git status` 仅工作区改动 + 本票新增 brief 与证据文件）。
