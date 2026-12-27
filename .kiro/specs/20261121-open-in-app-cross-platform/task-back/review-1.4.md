---
VERDICT: APPROVED
TASK: 1.4
ROUND: 1
---

# 评审 1.4 · Linux 定位器声明

评审依据：`kiro-review` + `kiro-heaven-custom` + `session-hygiene`。证据全部自取：`git diff`（本票未提交改动）、两文件源码、`design.md` 303–395 / 448 / 489–520 / 690–725、`requirements.md` 全 107 行、`tasks.md` 1.1–1.4 与 Implementation Notes、`review-1.3.md`，四次门禁实跑 + 一次**置换实验**（含 md5 还原核对）+ 一次独立结构解析脚本。实现者报告只当线索。

## 核查摘要

| 项 | 结果 |
|---|---|
| Tests（本票验收） | PASS —— `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` RC=0，`46 passed (46)`（1.3 基线 39 + 本票 7，7 条全绿） |
| Tests（包级） | FAIL 但**零新增红点** —— RC=1，`67 failed / 465 passed (532)`；失败用例标题集与 1.2 基线 `impl-1.2.test.log`（67 failed / 451 passed / 518）`diff` **为空**；465−451=14 恰为 1.3 的 7 + 本票 7，均全绿 |
| Static checks | typecheck RC=2，`error TS` = **26**（与 `impl-1.1.typecheck.log` 同数）；逐条核：21 条 `macExecutable` / `macApp`（承接 4.1 / 5.1）、5 条 `TERMINAL_ROW_ID`（承接 6.x），**零条落在名册 linux 代码**。`pnpm fmt:check` RC=0（564 文件） |
| TBD/TODO grep | CLEAN —— 0 命中（TBD/TODO/FIXME/HACK/XXX） |
| Secrets grep | CLEAN —— 0 命中 |
| 改动面 | `src/shared/editor-catalog.ts` 113+/2−、`tests/shared/editor-catalog.spec.ts` 120+/2−；两处 `-` 行均为**注释**改写（测试文件纯追加 7 例）；`args:` 改动行 = **0** |
| Boundary | WITHIN —— 只动 `EditorCatalog` 与其单测；另有无跟踪回执 `task-back/impl-1.4.md` |
| Boundary audit | CLEAN —— 未越界到 `editor-locator` / `desktop-entries` / 路由 / 客户端；未动 `id` / `group` / `args` / `darwin` / `win32`；无新增跨边界依赖 |
| RED phase | VERIFIED —— 5 红（零平台键）+ 置换 2 红，均留痕 |

**逐项独立核实（不采信自述）**

1. **声明集与结构**：自写解析脚本枚举 `linux: [` 块 → **28 行**声明（26 行多环 + `filemanager` / `kitty` 单环），未声明的 6 行为 `finder` / `xcode` / `iterm`（macOS 专属）＋ `explorer` / `windowsterminal` / `gitbash`（Windows 专属），与 `requirements.md:12` 的跨平台口径无冲突。
2. **kind 无混入（design.md:375–392 逐条核）**：linux 链内出现的 kind 只有 `desktop`(26) / `cli`(28) / `scan`(1)，**零** `app` / `xcode` / `app-paths` / `install-record` / `file`；代表行 `desktop`→`ghostty`（:385）、`scan`→`intellij`（:383「win32 / linux」）、`cli`→`kitty`（:387）与 design 一致；`filemanager` = `[{kind:'cli', name:'xdg-open'}]` 与 design.md:387、:448 **逐字一致**。
3. **链序断言真能失败（本轮实测）**：把 `ghostty` 的 `linux` 两项置换 → **RC=1，`2 failed | 44 passed`**，红项 = 「链序：桌面启动项在前、命令名兜底」+「design.md 点名的 Linux 代表行真用上对应 kind」；从备份还原后 md5 **逐字节相同**、复跑 RC=0 / 46 passed。断言实现为「rank 单调不减 + 链末恒 `cli` + `ghostty` 逐项 `toEqual` + 多环链行数 >20（实测 27）」，非恒真；1.2 教训未复发。
4. **args 白名单未改弱**：本票 `args:` 改动行 = 0；1.2 落地的白名单用例（`启动参数模板只含参数、不含命令名（34 行逐元素的形态白名单）`）在 diff 中**零删改**；7 例新增全绿 → 白名单未扩张、未削弱。
5. **CONCERN ① 判定（关键点，见 FINDINGS 1）**：28 行口径**不违 spec**——`design.md:395` 的不变量只约束「声明了的平台键其链非空」（28 行全满足），`design.md:391` 同义；`requirements.md:33–36` 全为行为观测（2.1 启动项出现 / 2.3 纯 CLI 出现 / 2.4 都没有则不显示），而 `design.md:514–518` 明定「链全败 → 该项不出行」，故 4 行「声明了但恒落空」与 2.4 的容错语义**一致**，与需求不冲突。
6. **CONCERN ② 判定**：`desktopId` / `scan` 字面值不可真机验证属**已批边界**——`research.md:69` 的 Override 已登记「Windows/Linux 无法真机验证 → 夹具 + limits 登记」，`requirements.md:102`（8.1）要求 limits 载明未验证；本票 `_Boundary:_ EditorCatalog` 不含 limits，故本票不认其为缺件。

## FINDINGS

1. **Suggestion** — CONCERN ① 的口径可接受，但**源码注释与数据自相矛盾**，须择一收口。`editor-catalog.ts` 名册头注释首句「链只在**有发行版**的平台上声明」（1.3 写下的通则）在 28 行口径下已不成立：`tower` / `fork` / `sourcetree` 官方仅 macOS+Windows，`github`（GitHub Desktop）Linux「not officially supported」，仅社区分叉 `shiftkey/desktop` 提供安装包——这 4 行**无官方 Linux 发行版**却声明了 `linux` 链。两条出路等价可用：(a) 缩到 24 行（同步改 `NON_LINUX_IDS` / `EXPECTED_LINUX_IDS` / `toHaveLength(28)`，把 4 行加进「不声明」集并注明理由）；(b) 保留 28 行，把注释首句改写为实采口径「平台专属行不声明链，其余行三平台全声明」，并在 8.1 的 limits 里记「部分行无 Linux 发行版，链恒落空」。依据：`design.md:391`、`:394–395`、`:514–518`；`requirements.md:33–36`。1.3 的排除集全部是**平台专属行**，从未覆盖「两平台有发行版、目标平台没有」这一区，故两票不算口径互斥，但现状让注释成了假陈述。
2. **FYI** — `github` 的 linux 链取 `desktop` + `cli`，与 `design.md:21` 括注「GitHub Desktop 按 `app` / `file` 处理」不一致（该括注只谈到 darwin 与 win32，未覆盖 linux）。`desktopId: 'github-desktop.desktop'` 在社区分叉下**非纯死值**，故不算 design 违约；建议 8.1 登记时点名此行的 linux 分支属社区构建口径。
3. **Suggestion** — `androidstudio` 的 linux `cli` 名为 `studio.sh`（win32 同名行为 `studio`）。Linux 侧 JetBrains 文档的 PATH 口径是 `studio`（把 `bin` 加进 PATH 后跑 `studio`），`studio.sh` 只在 `bin` 目录本身进 PATH 时命中；两平台命名不齐，且属未真机验证字面值 —— 并入 8.1 的 limits 登记或 2.x 真机票修正即可，不阻本票。
4. **FYI** — 口径决定被写进了测试常量（`NON_LINUX_IDS`、`toHaveLength(28)`）：口径一改必然触红（这是好的守卫），但也意味着 FINDINGS 1 的选择必须与测试常量同步落，不得只改源码。
5. **FYI** — RED 证据形态正确：RED 5 红中「Linux 专属行不声明 linux 链」与「`desktopId` 形态」两例在零数据时天然通过，故 5 < 7 属预期，非用例缺失。

## REMEDIATION

无需整改（VERDICT: APPROVED）。FINDINGS 1 与 3 建议在本 feature 的 spec 文本收口票（7.x / 8.x）一并处理：FINDINGS 1 二选一后同步注释与测试常量；FINDINGS 3 并入 8.1 的 limits 未验证登记。

## SUMMARY

28 行 linux 链与 design kind 表代表行逐条一致、链内零平台专用 kind、链序断言经置换实验确认可失败（还原 md5 同一），包级 67 红与 26 条 TS 错误分别与 1.2 / 1.1 基线逐条相同、新增 7 例全绿；CONCERN ① 的 28 行口径不违 `design.md:395` 与需求 2.x（链全败 → 不出行），仅须收口源码注释的「有发行版」通则表述——本票 APPROVED。
