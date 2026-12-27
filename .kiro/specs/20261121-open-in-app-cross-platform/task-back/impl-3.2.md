---
STATUS: DONE
TASK: 3.2
RC: 1
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/tests/behaviors/locator.spec.ts`（27 例）：三平台解析矩阵，票面六类全覆盖。
- 路径分布：darwin 7 条（`app` 系统根 / 双根并存 / 仅用户根 / 覆盖根 / `xcode` 三态）、win32 8 条（App Paths 双根 / `file` / 残留路径 / `install-record` / `scan` / `cli` / 链首即赢）、linux 7 条（`desktop` / TryExec 回落 / 裸 Exec / `cli` / `scan` / 桌面项胜命令行 / 全落空），跨平台不变量 5 例。
- 全部走注入面（`platform` / `exists` / `resolveExecutable` / `run` / `readFile` / `readDir` / `developerDirectory` / `env`）；不 import `node:fs` / `node:child_process`，不真跑 Windows / Linux。
- 只加测试：`locator.ts`、名册、spec 文档、tasks.md 均未改，无 git 提交。
- 验证：单文件 27/27 绿（RC=0）、`fmt:check` RC=0、`typecheck` 26 条（与基线同、无新增）、整包 67 failed / 563 passed（基线 67/536，新增 27 例全绿、**无新红点**；整包 RC=1 即基线红，不属本票）。

## 证据明细

### 1. 交付物

| 文件 | 行数 | 内容 |
|---|---|---|
| `packages/dsh-open-in-editor/tests/behaviors/locator.spec.ts` | 714 | 矩阵 + 夹具 + 断言工具（`expectHit` 全形状比对、`expectNoProbes` 零调用门） |
| `.kiro/specs/…/task-back/impl-3.2.log` | — | 全部命令原始输出（单文件逐例 ✓、两次变异红点、整包统计、typecheck、fmt、git status） |

`tests/behaviors/editor-locator.spec.ts`（3.1 的 27 例）未动，`ls` 已确认两文件并存。

### 2. 矩阵清单与「何时会红」

**darwin（7 条路径）**

| # | 用例 | 关键断言 | 何时会红 |
|---|---|---|---|
| 1 | 系统级应用根命中 | `resolved` = bundle、`launch` = `open -a <bundle> {path}`、`icon` = `app-bundle`；`resolveExecutable` 零调用 | 命中包却按 argv 启动（`command` = bundle）时红 |
| 2 | 两根同名并存 → 系统级先于用户级 | `resolved` = `/Applications/…`；`exists` 恰为 `[系统根]` 一条 | 默认根顺序倒置 → `resolved` 变用户根；并入用户根 → `exists` 变两条（变异一实测红） |
| 3 | 只在用户级装 → 照常出行（3.2） | `resolved` = `~/Applications/Cursor.app`；`exists` = `[系统根, 用户根]` 按序 | 只查系统根 → `ok:false`；根序倒了 → `exists` 顺序反转 |
| 4 | 覆盖根（`finder`） | `resolved` = `/System/Library/CoreServices/Finder.app`；`exists` 恰一条 | 默认根被追加 → `resolved` 变 `/Applications/Finder.app` 且 `exists` 增两条（变异一实测红） |
| 5 | 开发者目录指向命令行工具 | `{ok:false, tried:[tools]}`；`exists` 零调用 | 先查存在性再判后缀 → `tried` 多一项且 `exists` 非空（变异二实测红） |
| 6 | 开发者目录指向 `.app` 但包不存在 | `{ok:false, tried:[declared]}`；`exists` = `[declared]` | 只看后缀不看存在性 → `ok:true`（列出点不开的行）时红 |
| 7 | 开发者目录指向存在的 `.app`（带尾斜杠） | `resolved` 无尾斜杠（剪后仍命中） | 不剪尾斜杠 → `resolved` 带 `/`、后缀判定失败 |

**win32（8 条路径）**

| # | 用例 | 关键断言 | 何时会红 |
|---|---|---|---|
| 1 | App Paths 机器根（默认值带引号） | `resolved` = 引号内路径；`icon` = `executable`；`resolveExecutable` 零调用 | 不去引号 → `resolved` 带 `"`；命中后仍解析命令 → 调用记录非空 |
| 2 | App Paths 用户根（HKCU） | `resolved` = `C:/Users/me/…/zed.exe` | 只查机器根 → 行不出 |
| 3 | App Paths 落空 → `file` 候选 | `resolved` = `C:/Program Files/Microsoft VS Code/Code.exe`；`resolveExecutable` 零调用 | `file` 命中后继续问命令行 → 调用记录含 `code` |
| 4 | App Paths 残留已卸载路径（1.4） | `resolved` = 反斜杠目标之外的正斜杠候选 | 注册表命中即返回（不校验存在性）→ `resolved` 变 stale 反斜杠路径 |
| 5 | `install-record` | `resolved` = `C:/Tools/Rider/bin/rider64.exe` | 不拼 `relativeLauncher` → `resolved` 停在目录 |
| 6 | `scan` 版本降序 | `resolved` = `…IntelliJ IDEA 2024.10/bin/idea64.exe` | 字典序比较 → 选 `2024.2`；排序缺失 → 取 `readDir` 首项 |
| 7 | `cli` | `resolved` = `C:/Windows/System32/wt.exe`；`launch.args` = `['-d','{path}']` | 用命令名而非解析结果作 `command` 时红 |
| 8 | 四来源齐备 → 链首即赢 | `resolved` = App Paths 目标；`readDir` / `resolveExecutable` 均零调用 | 先跑全链再择一 → 两条调用记录非空；链首顺序改了对 `resolved` 即变 |

**linux（7 条路径）**

| # | 用例 | 关键断言 | 何时会红 |
|---|---|---|---|
| 1 | 启动项命中（TryExec 存在） | `resolved` = TryExec 路径；`icon` = `{kind:'desktop', desktopId}` | 图标按路径判成 `executable` → `icon` 不等 |
| 2 | TryExec 陈旧 → 落回 Exec 绝对路径 | `resolved` = `/opt/qoder/qoder`；`resolveExecutable` 零调用 | 以 TryExec 为准且不校验存在性 → `resolved` 变 `-stale` |
| 3 | Exec 是裸命令 → 命令解析 | `resolved` = `/usr/bin/cursor`；`resolveExecutable` = `['cursor']` | 不解析裸命令（把 `cursor` 原样当路径）→ `resolved` 不等 |
| 4 | `cli` | `resolved` = `/usr/bin/kitty`；`launch.args` = `['--directory','{path}']` | 参数模板串错（如漏占位符）即红 |
| 5 | `scan` `/opt` 多版本 | `resolved` = `/opt/idea-2024.10/bin/idea.sh` | 前缀写成包含判定 → 拼 `idea-plugin-cache` 候选；字典序 → 选 `2024.1` |
| 6 | 启动项与命令行并存 → 启动项赢 | `resolved` = `/usr/share/code/code`；`resolveExecutable` 零调用 | 先跑全链或链序倒置 → `resolved` 变 `/usr/bin/code` |
| 7 | 全链落空 | `{ok:false, tried:['com.mitchellh.ghostty.desktop','ghostty']}` | 链序反了 → `tried` 顺序反转 |

**跨平台不变量（5 例）**

| # | 用例 | 关键断言 | 何时会红 |
|---|---|---|---|
| 1 | 注入 `freebsd`（非三平台） | `vscode` / `xcode` 均 `{ok:false, tried:[]}`；六条探针**全零调用** | 任何一条链在未声明平台被「探一下看看」→ 调用记录非空 |
| 2 | 本平台未声明（`iterm` 在 win32） | `{ok:false, tried:[]}`；零调用 | 退回通用解析（拿 `executables` 里的假命令去解析）→ 记录非空 |
| 3 | 注册表读取抛错 → 后继 `file` 命中（4.1） | `resolved` = file 候选；`run` 恰 2 次（两条根各一次、都抛） | 不逐条 catch → `resolve` 直接 reject（断言都跑不到） |
| 4 | 注册表 + 目录列举双抛错 → 落到 `cli` | `resolved` = `C:/Tools/idea64.exe` | 任一抛错被向上放大 → 整链失败、`intellij` 不出行 |
| 5 | 同一 pass 两项：一项全败、一项命中 | 失败项 `tried` 精确；命中项成功；`run` = 3 且机器根恰 1 条 | 每项新建 locator → 机器根被查 2 次 |

### 3. 断言可失败性实证（变异实验）

测试一次全绿不等于钉住行为，故把实现复制成临时变异体跑同一份用例（**跑完即删，实现本体未改**，`git status` 仅剩新增 spec）：

- **变异一**（默认应用根顺序倒置 + `finder` 的 `roots` 并合默认根）：26 例中 **2 红**，正是 darwin #2 与 #4——证明「应用根顺序 / 覆盖根」两条断言不是恒真。
- **变异二**（在变异一之上再加：链序倒置 + 去掉 `xcode` 的 `.app` 后缀判据）：**12 红**（2 条根顺序、1 条 xcode、7 条链首/链序类、2 条 pass 类），其余 14 绿。

原始红点清单见 log §2 / §3。

### 4. 逐条验收标准核实

| 票面判据 | 核实 |
|---|---|
| 应用根顺序（系统级先于用户级） | darwin #2（两份同名并存 → 选系统级，且 `exists` 只探系统根）；#3 反向确认用户根在候选内 |
| 覆盖根顺序 | darwin #4（显式 `roots` 即全部根，默认根零探测） |
| 开发者目录非应用时不出行 | darwin #5（命令行工具目录）、#6（`.app` 不存在） |
| 链首命中即赢 | win32 #8（四来源）、linux #6（桌面项 vs 命令行）、win32 #3（file vs cli） |
| 单链抛错仍出其余项 | 跨平台 #3、#4（同一链内两/三处失败，后继仍命中） |
| 三平台各 ≥4 条路径 | darwin 7 / win32 8 / linux 7 |
| 全部通过 | `27 passed (27)`，RC=0 |
| 未安装平台不误判 | 跨平台 #1（`freebsd` 零探测）、#2（未声明平台零探测） |

### 5. 需求映射

| 需求 | 守护用例 |
|---|---|
| 1.1 | win32 #1 #2 #5 #6 #7 |
| 1.2 | win32 #8（多来源只一行：`resolve` 单结果 + 链首即赢） |
| 1.3 | win32 #4、darwin #6、linux #7（识别不到即不出行，不列点不开的行） |
| 1.4 | win32 #4（注册表残留路径不存在 → 不当作已装） |
| 2.1 | linux #1 #6 |
| 2.2 | linux #6（启动项 + 命令行并存只出一行，命令解析零调用） |
| 2.3 | linux #4（只有命令行也算装了） |
| 2.4 | linux #7 |
| 3.1 | darwin #1 |
| 3.2 | darwin #3 |
| 3.3 | darwin #2 |
| 3.4 | darwin #5 #6 #7 |
| 4.1 | 跨平台 #3 #4、linux #2（单途径失败只丢该条） |

注：`1.2` / `2.2` 的「只一行」在定位层由「`resolve` 返回单个 `ResolvedEditor` + 链首即赢」保证；菜单列表级去重属 6.x 票，不在本层断言（已在 §7 登记）。

### 6. 验证命令实测

| 命令 | RC | 结果 |
|---|---|---|
| `CI=true npx vitest run tests/behaviors/locator.spec.ts --maxWorkers=1` | 0 | `Tests 27 passed (27)` |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | 26 条 `error TS`，与基线同、本票文件零错误 |
| `pnpm fmt:check` | 0 | 571 文件全通过（已按 printWidth=120 格式化） |
| `pnpm -C packages/dsh-open-in-editor test` | 1 | 67 failed / 563 passed（基线 67/536 → +27 全绿，无新红点）；失败文件全为 editors-core / icons / routes / menu / locales 等承接票（4.1–6.3）文件 |

### 7. CONCERNS

1. **`app.roots` 多元素排序不可达**：现名册只有 `finder` 声明 `roots`，且仅一个元素（`/System/Library/CoreServices`）。故矩阵用两个可证伪面钉住覆盖根语义——「显式 `roots` 即全部根、默认根不参与」（darwin #4）与「默认双根系统级在先」（darwin #2）；`roots` 数组内多根排序在名册不改的前提下无法构造样例。若后续要给某行声明多根，需补一条对应矩阵行。
2. **与 3.1 用例的重叠审计**：3.1 已钉 darwin 包命中形状、win32 单来源 App Paths 首命中、linux 启动项命中、`tried` 顺序。本文件改以「**两个来源同时可用时选谁**」为断言形态并换 id / 夹具，新增可证伪点：双根并存时系统优先、覆盖根排除默认根、`xcode` 后缀判据先于存在性、注册表抛错后仍有后继命中成功、非声明平台零探测、同 pass 跨项注册表根只查一次；未重复 3.1 已有断言。
3. **实现观察（非缺陷，登记备查）**：`run` 抛错时 App Paths 的两条根各付一次失败子进程（无短路），跨平台 #3 以 `run`=2 钉住；若将来改为短路复用，该断言会红并需同步确认语义。
4. **未发现实现缺陷**：矩阵全程按 `locator.ts` 现状钉住，未改实现，故无 `CONCERNS` 级实现问题上报。
