---
VERDICT: APPROVED
TASK: 3.2
ROUND: 1
---

## 核查摘要

独立核实（不采信自述），全部命令在 `~/.../.dsh/worktree/worktree/auto-44ad1e42`（分支 master，HEAD `dd3438b0`）实测。

### 机械检查

- **边界**：`git status --porcelain` 仅两项未跟踪——`packages/dsh-open-in-editor/tests/behaviors/locator.spec.ts`、`task-back/impl-3.2.md`；`git diff --exit-code -- packages/dsh-open-in-editor/src` RC=0（`locator.ts` 相对 HEAD 零改动），名册、`design.md`、`requirements.md`、`tasks.md`、3.1 的 `tests/behaviors/editor-locator.spec.ts` 均未动（该文件仍 27 例全绿）。**WITHIN**。
- **单文件**：`CI=true npx vitest run tests/behaviors/locator.spec.ts --maxWorkers=1` → RC=0，`Tests 27 passed (27)`。
- **包级 test**：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`Test Files 14 failed | 18 passed (32)`、`Tests 67 failed | 563 passed (630)`。基线 67 failed / 536 passed → 新增 27 例全绿、**零新增红点**。失败文件全为承接票文件（editors-core / icons / locales / app-labels / editors-api / menu 四项 / routes 三项 / protocol），`locator.spec.ts` 不在其中。
- **typecheck**：RC=2，26 条 `error TS`，与基线同、本票文件零错误。
- **fmt:check**：RC=0，571 文件全通过。
- **TBD/TODO/FIXME/HACK/XXX**：CLEAN。**硬编码密钥/凭据**：CLEAN。**`node:` 导入**：无（仅注释提及）。
- **RED 证据**：本票为纯测试票，RED = 变异实验。实现者提供 `task-back/impl-3.2.log`，且本人独立复现了 4 组变异（见下），**VERIFIED**。

### 用例分布（程序化统计，非采信报告）

darwin 7 / win32 8 / linux 7 / 跨平台不变量 5 = 27，满足「三平台各至少四条路径」。每条均经 `createEditorLocator(internals).resolve(id)` 端到端走通（断言 `LocateResult` 全形状 + 注入面调用日志），无「只有一条断言的空壳」：darwin 每条另钉 `exists` 精确序列，win32/linux 多条另钉 `readDir` / `resolveExecutable` / `run` 的零调用或精确条数。

### 六类覆盖的可证伪性（本人构造变异体实测，跑完即还原）

实现体 `/tmp/loc32.orig.ts` 备份 → 定点变异 → 跑单文件 → 还原；还原后 `git status` 仅剩两项未跟踪，复跑 27/27 RC=0。

| 票面类别 | 变异 | 实测红点 |
|---|---|---|
| 应用根顺序（系统级先于用户级） | `appCandidates` 默认双根倒置 | `2 failed \| 25 passed`：「两根同名并存…」+「只在用户级应用根装…」——**两条都红**，证明顺序断言非恒真 |
| 覆盖根顺序 | `roots` 前置并合默认根 | `3 failed`：「覆盖根（finder）：显式 roots 即全部根，默认应用根不参与」红 |
| 开发者目录非 `.app` 不出行 | 删掉 `!directory.endsWith('.app')` 守卫 | 「开发者目录指向命令行工具 → 不出 Xcode 行」红（靠 `exists === []` 抓住，非靠 `tried`） |
| 链首命中即赢 | `chain` 反序迭代 | 「四来源齐备 → 链首即赢」+「启动项与命令行并存 → 启动项赢」红（`10 failed` 批次内） |
| 单链抛错仍出其余项 | 去掉 `resolve` 的逐条 `try/catch` | 「注册表读取抛错 → 后继 file 候选照常命中」红 |
| 未安装平台不误判 | `chainOf` 未知平台回退 `spec.darwin` | 「注入非三平台（freebsd）→ 失败且零探测」红 |

「未安装平台」的计数假注入确实存在且有效：`HarnessCalls` 逐项记录 `exists` / `resolveExecutable` / `run` / `readFile` / `readDir` / `developerDirectory` counts，`expectNoProbes` 六项全空/全零；该文件不 import `node:fs` / `node:child_process`，因此「零真实系统调用」是被计数的假注入守住的，不是靠没写断言。

## FINDINGS

1. **[FYI]「覆盖根顺序」的可证伪内核已钉住，但 `app.roots` 多元素排序结构上不可构造——登记位置有断点。**
   名册仅 `finder` 声明 `roots` 且单元素（`src/shared/editor-catalog.ts:172`：`roots: ['/System/Library/CoreServices']`），故「roots 数组内多根排序」在名册不改的前提下无法构造样例。我的判定：票面该类要求中***可证伪的那部分***（显式 `roots` 即全部根、默认根不参与）已被 darwin #4 覆盖并实测可红；***顺序语义那一部分***不可构造，不应写恒真断言——实现者正是这样处理的（未写，且如实收进 `task-back/impl-3.2.md` §7 CONCERNS 1），符合 tasks.md:184 记录的 1.2 教训。残余断点：`tasks.md ## Implementation Notes` 未加「3.2 遗留（8.1 登记）」行，而 8.1 是以 tasks.md 为读点的（3.1 在 :183 有类比行）。建议控制器在 8.1 派发时从 task-back 取用，或由控制器补一行；不阻塞本票。
2. **[FYI] linux scan 用例注释的反证点清单里有一项不产生可观察差异。**
   `tests/behaviors/locator.spec.ts:585` 称「前缀过滤写成包含判定时 `idea-plugin-cache` 也会被拼成候选」——事实是该名**已经**满足 `startsWith('idea-')`，`includes` 变异不会多拼出任何东西；且它拼出的候选不存在，结果不变，断言不会因此变红。该用例真正有效的反证点是数值序（`2024.10` 胜 `2024.1`），已在变异中确认。建议删掉该项以免读者误以为前缀过滤被守护。
3. **[FYI] 实现者报告簿记两处不一致**（不影响交付物）：`impl-3.2.md` 首段 `RC: 1` 与正文「单文件 27/27 RC=0」自相矛盾；§3 写「变异一：26 例中 2 红」，矩阵实为 27 例（我复现：27 例中 2 红）。
4. **[Suggestion] `expectNoProbes` 未计入 `home()`**。真实装配下 `home()` 是系统调用，未声明平台若回落到 `app` 定位器会先调 `home()`。护栏仍有效（回落后 `exists` 记录会先红，`freebsd` 变异实测确已红），故仅为完备性建议：可把 `home` 调用次数并入 `HarnessCalls`。
5. **[FYI] 实现缺陷扫描结论：本票没有「应当发现却漏掉」的缺陷。**
   3.1 评审留的两条 FYI——`scan`「长者更新」使 EAP 压正式版、前缀跨 SKU 命中——已在 `tasks.md:183` 以「3.1 遗留（8.1 登记）」登记，且不在 design.md:698 本票矩阵行内，故本票未覆盖不构成漏项。我另外核过一条候选：`desktop` 读启动项文本失败是否会漏成上层抛错——不会，`desktop-entries.ts:256-264` 内部已把读取失败归一为「无可执行」，不属本层抛错路径，因此无需在本票补例。

### 需求一致性抽核

1.1（win32 多来源发现）/1.2、2.2（多来源只一行，定位层由单 `ResolvedEditor` + 链首即赢守护，菜单级去重属 6.x）/1.3、2.4（识别不到不出行）/1.4（注册表残留路径不当作已装）/2.1、2.3（桌面项与命令行为两条独立路径）/3.1、3.2、3.3（三个应用根场景，含同名并存取系统级）/3.4（`xcode-select` 非 `.app` 与 `.app` 不存在两态）/4.1（长跑链内三处失败不吃后继 + 单途径失败只丢该条）——均有具体可观察断言，且上述变异实测可红。

## SUMMARY

边界干净、27 例全部端到端可证伪（四组变异自证，含父控点名的「根顺序倒置」），零新增红点；仅「`app.roots` 多元素排序不可构造」的登记位置与两处报告簿记需留意，均不阻塞。
