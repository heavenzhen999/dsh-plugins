---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- ① `locator.ts`（`compareSegmentNewestFirst:140` / `compareNewestFirst:157` / `case 'scan':301-312`）实现 design.md:383「版本化目录按数值感知排序取最新」：名字切成交替文本段 / 数字段，数字段去前导零后按「长度 + 字符」比数值（不经 `Number`、不用 `localeCompare`，无精度上限与 locale 漂移）；含数字段的名字恒优先于纯文本名字（同前缀但无版本后缀的目录不参与取最新）；公共段相同时长者更新，完全平局返回 0 由稳定排序保留 `readDir` 原序；排序后逐候选查 `exists`，首个存在者命中。
- ① 补 4 例（spec:424/442/454/467）：两版本并存（旧在前）取最新；`2024.10` vs `2024.9`（字典序会判反）；同前缀无版本后缀目录与版本目录的启动器都存在时不误取前者；最新版本半装落次新，且 `exists` 调用顺序证明是「排序后逐个查存在性」而非「只看最新一个」。
- ② `editors.ts:103`、`:185` 就地改为五项（`readFile` / `run` / `home` / `readDir` / `env`），未追加新段落。
- ③ `iconOf`（`locator.ts:228`）收口到 design.md:450 原文判据：按命中路径**是否以 `.app` 结尾**判定，不再按 `hit.kind`。理由：design 的判据是路径属性而非定位器类型，按后缀判定把「名册里 bundle 候选恰好都带 `.app`」这个偶然前提从代码里删掉，`finder` 走覆盖根时自动成立；`launchOf` 仍按 kind，因为 design 对启动形态的表述本身就落在 `app` / `xcode` 定位器上（「darwin 上 `app` / `xcode` 命中时恒为 `open -a`」）。
- ④ 核对结论：**一致，不改**。design.md:445 的「候选/路径」含标识项（`idea64.exe`、`desktopId`、`root`、`displayNamePrefix`）：这些是「该条定位器在候选层面的身份」，与 `editors.ts` 既有 `detail.tried`（「本次查过的目标」）同口径；4.1 生成 `detail.tried` 时直接透传即可，无需过滤。
- ⑤ RED 换成语义级：4 例先对**改动前实现（`readDir` 原序）**运行，全部以取值断言失败（2024.2→2023.1、2024.10→2024.9、idea-2024.2→idea-notes、半装时 `exists` 只查 1 项），不是「模块缺失」弱形态。

## 证据明细

原始输出落 `task-back/impl-3.1.log`（RED / GREEN / 包级 test 失败清单 / typecheck / fmt 各段）。

### RED（语义级，对改动前实现运行）

- 命令：`CI=true npx vitest run tests/behaviors/editor-locator.spec.ts --maxWorkers=1`（`packages/dsh-open-in-editor`）→ **RC=1**，`Test Files 1 failed (1)` / `Tests 4 failed | 23 passed (27)`。
- 四条失败的实收值：
  1. 多版本并存 → 实收 `C:/…/IntelliJ IDEA 2023.1/bin/idea64.exe`（期望 2024.2）；
  2. 数值感知 → 实收 `/opt/idea-2024.9/bin/idea.sh`（期望 2024.10）；
  3. 非版本后缀目录 → 实收 `/opt/idea-notes/bin/idea.sh`（期望 idea-2024.2）；
  4. 半装回落 → 实收 `exists` 只含 `/opt/idea-2023.1/bin/idea.sh`（期望先查 2024.2 再落到 2023.1，即原序先命中旧版、未按排序逐候选检查）。
- 结论：4/4 为断言级失败，证明「改回原序 / 字典序」必红，属 ⑤ 要求的语义级 RED。

### GREEN

- 同命令 → **RC=0**，`Test Files 1 passed (1)` / `Tests 27 passed (27)`（23 + 本轮 4）。

### 门禁（包级 / 类型 / 格式）

- `CI=true npx vitest run --maxWorkers=1` → **RC=1**（中间态基线），`Test Files 14 failed | 17 passed (31)`，`Tests 67 failed | 536 passed (603)`。
  - 对照上一轮 67 failed / 532 passed：失败条数 67 不变、失败文件集仍是同一批 14 个文件、通过数 +4 恰为本轮新增 4 例 → 无新红点、无消失红点。
  - 推导依据（比计数更强）：`grep -rn "core/locator" src tests` 只命中 `locator.ts` 自身与 `editor-locator.spec.ts`（其余测试不引用该模块，其行为变化无法改变别处的红点）；本轮 `git diff -U0 editors.ts` 的改动只有两行注释，零代码变更；上一轮注入面（`readDir` / `env`）已由 review-3.1 判定零新增红点。
- `pnpm typecheck`（包目录）→ **RC=2**，`error TS` 26 条，与基线 26 条同分布：`src/behaviors/core/editors.ts` 12、`src/behaviors/core/icons.ts` 2、`src/client/components/menu/app-labels.ts` 1、`src/client/components/menu/visible-editors.ts` 1、`tests/behaviors/editors-core.spec.ts` 4、`tests/behaviors/icons.spec.ts` 1、`tests/client/components/menu/open-in-app-menu.spec.tsx` 1、`tests/client/components/menu/visible-editors.spec.ts` 1、`tests/client/components/menu/workspace-menu.spec.tsx` 1、`tests/routes/index.spec.ts` 2（错误码 TS2305×5 / TS2339×20 / TS7006×1）；`locator.ts` 与 `editor-locator.spec.ts` 零错误。
- `pnpm fmt:check`（仓根，printWidth=120）→ **RC=0**，570 文件全部合规。

### 逐条验收标准核实（任务卡七条）

1. 平台无关执行器：`chainOf` 只按 `platform` 选链，kind 分派与平台无关；`launchOf` 是唯一的平台差异位（darwin + bundle）。
2. 首命中即赢：`win32：App Paths 命中即赢`（spec:202）断言 `resolveExecutable` 为空、`file` 候选未被查；本轮新增的 `scan：…首命中即赢`（spec:454）断言 `exists` 只查了最新版本一个候选。
3. 每条内部 catch + `tried`：`resolve` 的 for 循环内 `try/catch`，候选试前先写 `tried`，异常时保留已记项、空则 `labelOf` 兜底。
4. 命中三件套：`launchOf` / `iconOf` / `resolved: hit.path`；darwin bundle 与 argv 两形态各有断言（spec:145 / 583）。
5. 一次 pass 各读一次：`注册表两条 App Paths 根各只查一次`（spec:348）断言同实例第二次 `resolve` 的 `run` 计数不变；`linux 启动项命中后不再枚举目录 / 读注册表`（spec:360）断言 `run` / `readDir` 为空。
6. 任一链失败仍返回其余项：`宿主侧逐项探测`（spec:304）对 `EDITOR_ORDER` 全量 `resolve`，`cursor` 的 `cli` 抛错时 `okIds = ['explorer','vscode']`，抛错项自身 `ok:false`。
7. `command-not-found` 的 `tried` 非空：`darwin 未安装` / `linux 链全落空` / `某条定位器抛错` / `xcode 命令行工具目录` 四例均断言非空且按链序；空 `tried` 只出现在 design.md:436 的两种情形（名册外 id、本平台未声明），并有断言（spec:280）。

### 需求映射（1.1–1.4 / 2.1–2.4 / 3.1–3.4 / 4.1–4.2）

- 1.1：Windows 四条途径各有用例——`app-paths`（202）、`install-record`（381）、`scan`（424/442/454/467，本轮补齐「版本化目录取最新」的 design 语义）、`file`（202 的「不再问 file 候选」+ 289 的抛错后 file 命中）。
- 1.2：202（App Paths 与 file 并存时首命中即赢）、381（install-record 与 app-paths 并存）。
- 1.3：304（逐项 `ok:false`，未装项不出行）、322（全落空 → 空集）。
- 1.4：命中前一律 `exists` 校验（`app-paths` / `install-record` / `file` / `scan` / desktop 的 `TryExec`），卸载残留不命中；矩阵级断言归 3.2。
- 2.1：226 / 483（desktop 三态）。
- 2.2：226（启动项命中即赢，不再解析命令）。
- 2.3：272 / 508 / 523 / 583（`cli` 与 desktop 裸 `Exec` 的命令解析、argv 启动形态）。
- 2.4：272（启动项不存在、命令也不在 PATH → 不出行）。
- 3.1：145（系统级应用根）。
- 3.2：167（系统级未装落到用户级）。
- 3.3：145（`exists` 只查系统级一项即命中，用户级不再查询）+ `appCandidates` 根序（系统级先）。
- 3.4：539 / 560 / 571（`.app` 判据、命令行工具目录不出行、查不到目录时 `tried` 记查询说明项）。
- 4.1：289 / 304（单条失败只丢该项，其余照常）。
- 4.2：322（全部失败仍返回空集、不抛）。

### 设计对齐核对（本轮复核）

- `ResolvedEditor` / `LocateResult` / `EditorLocator` 与 design.md:421-439 逐字一致（未动）。
- `scan` 排序：design.md:383 的「数值感知排序取最新」由本层实现（本轮整改），不再外推给 8.1。
- 图标判据：`iconOf` 现与 design.md:450 的「以 `.app` 结尾」同形；`launchOf` 的 kind 判据与 DESIGN 的「`app` / `xcode` 命中恒为 `open -a`」同形，两者在名册下一致（`xcode` 有显式 `.app` 校验，`app` 的 `fsNames` 由名册保证带 `.app`）。

### 代码路径清单

- 修改：`packages/dsh-open-in-editor/src/behaviors/core/locator.ts`（+2 常量组、+2 比较函数、`scan` 分支排序、`iconOf` 判据与注释）
- 修改：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts`（仅两处注释：五项系统能力 / 缺省填空清单）
- 修改：`packages/dsh-open-in-editor/tests/behaviors/editor-locator.spec.ts`（23 → 27 例，新增 4 例在 `scan` 段）
- 证据：`task-back/impl-3.1.md`、`task-back/impl-3.1.log`

## CONCERNS

- 「一个 locator 实例 = 一轮探测 pass」仍由模块头注释声明：4.1 装配时须在单次 `detect()` 内共享同一实例、跨请求新建。
- 8.1 需登记文档滞后：design.md:412 的注入面清单仍写六项（`exists` / `resolveExecutable` / `run` / `readFile` / `home` / `platform`），实际为八项（+`developerDirectory` / `readDir` / `env`）；属文档滞后，不阻塞。
- `scan` 排序的「无版本后缀目录不参与取最新」是本层对 design.md:383 的补充判据（design 只写「版本化目录」如何排序，未写非版本化目录的位置）；本层取「版本化目录优先，非版本化目录仍参与存在性兜底」，与「同前缀但非版本后缀目录不误取」的验收口径一致。
