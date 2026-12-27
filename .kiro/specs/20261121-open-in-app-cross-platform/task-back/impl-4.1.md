---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

- ① `src/behaviors/core/editors.ts` 整体重写为「探测 = 委派定位器 / 启动 = 用定位结果 / 图标来源 = 定位结果的 icon」：`detect()` 回 `ResolvedEditor[]`（含 `launch` / `icon`），`launch()` 只取 `ResolvedEditor.launch`（macOS 应用包命中恒为 `open -a <bundle> …`，其余直接拉起可执行），`{path}` 按 `launch(id, cwd)` 的 cwd 展开（函数式替换，`$&` / `$$` 逐字保留）。
- ② 一轮 pass = 一个 `EditorLocator` 实例：`detect` 内建一次、逐项 `resolve`；`launch` / `iconSourceOf` 各建一轮（3.1 契约，单测以 win32 `run` 计数 3/6 钉住）。
- ③ 旧实现路径整体退役：`appSourceOf` / `resolveTarget` / `spawnCommandOf` / `usesOpenWrapper` / `bundleExecutableOf` / `AppSource` / `ResolvedTarget` / `displayNameOf` 与名册已退役字段（`macApp` / `macDeveloper` / `candidates` / `macExecutable`）引用在 `editors.ts` 零残留（`grep` 零命中）。
- ④ 新增 design.md:542 的第三成员 `iconSourceOf(editorId): Promise<IconSource | null>`（未装 / 名册外 → `null`），是 4.2 IconStore 的取图入口；不新增其它导出。
- ⑤ 就地重写 `tests/behaviors/editors-core.spec.ts`（旧夹具以已退役名册字段为规格，属本票「重写」范围）：20 例，覆盖内部形状、三平台启动形态、一轮 pass、9 码四类错误面、图标来源、注入面缺省。
- ⑥ 未改：名册、定位器、路由层、图标存储、`protocol.ts`、tasks.md / design.md。错误码集合不扩不缩（`custom-empty` 不产出）。

## 证据明细

原始输出落 `task-back/impl-4.1.log`（RED / GREEN / 包级 / typecheck / fmt 五段）。Task Brief：`task-back/brief-4.1.md`。

### RED → GREEN（单文件快验）

- RED（对改动前实现跑新断言）：`CI=true npx vitest run tests/behaviors/editors-core.spec.ts --maxWorkers=1` → **RC=1**，`Tests 15 failed | 5 passed (20)`。15 条失败即本票要转绿的全部新断言；代表性情为 `TypeError: candidates is not iterable`（旧实现读已退役名册字段）与形状断言不符（旧 `detect` 回线形状 `{id,name,resolved}`，无 `launch` / `icon`）。5 条通过者 = 未变的 `resolveInternals` 缺省组与 L1/L5（旧实现已满足的语义）。
- GREEN（同一命令，改动后）：**RC=0**，`Test Files 1 passed (1)` / `Tests 20 passed (20)`。

### 逐条验收标准核实（票面 + design）

| 判据 | 证据（用例） |
|---|---|
| 探测回内部结果（含启动形态与图标来源） | R2（darwin 应用包命中：`launch={command:'open',args:['-a',bundle,'{path}']}`、`icon={kind:'app-bundle',…}`）、R3（linux 可执行命中：`launch={command:<abs>,args:['{path}']}`、`icon={kind:'executable',…}`）整对象 `toEqual` |
| 线字段仍只有 id / 名称 / 启动目标 | 本票不改路由：`ResolvedEditor.resolved` 语义与 `protocol.ts:52-56` 一致（macOS = 应用包路径，其余 = 可执行绝对路径），R2/R3 各断言该值；映射为线字段是 5.1（tasks.md:94 原文「探测路由把内部结果映射为线字段」） |
| macOS 统一「系统按应用包打开」 | L2：`launched` 恰为 `[{command:'open', args:['-a',bundle,'/ws/a'], cwd:'/ws/a'}]`，`result.resolved = bundle`；R2 另证探测期零命令解析（`probes` 空），即不再有「包内可执行叫什么」这个第二真源 |
| 其余平台直接拉起可执行 | L3：`launched` 恰为 `[{command:'/usr/bin/code', args:['/ws/b'], cwd:'/ws/b'}]` |
| 参数模板按工作区路径展开 | L2/L3 已含展开；L4 断 `$&` / `$$` 逐字保留（不回流 `{path}`、不丢 `$`） |
| `detect()` 不抛错、单条失败只丢该条 | R4（桌面启动项存在却读不出 → 命中落到 `cli` 兜底，整表照常）、R5（解析全抛 → `[]`，`resolves` 不 reject） |
| 错误面 9 码不变（四类语义） | L1 未知 id → `entry-not-found`+`{name}`（零探测零启动）；L6 解析全败 → `command-not-found`+`tried`（按链序含两条应用根候选，且断言非空）；L5 SSH → `launch-failed`+`reason:'ssh-session'`；L7 观察窗非零退 → `launch-failed`+`{exitCode:3,stderr:'boom\n'}`；L8 spawn ENOENT → `command-not-found`+`tried:[command]`；L9 其它 spawn → `spawn-failed`+`reason` |
| SSH 判定先于解析 | L5 三维全零：`probes` / `existsChecks` 为空数组、`developerChecks()===0`、`launched` 空 |
| 3.1 契约：单次 `detect()` 共用一个 locator | R6：win32 上一轮 detect 的 `run` 恰 3 次（两条 App Paths 根 + 卸载记录根，与 34 行无关），第二轮再 3 次 = 新 pass 不复用 |
| `iconSourceOf`（design.md:542） | I1 已装回 `IconSource`（macOS 应用包 / 其余可执行两分支）；I2 未装与名册外均 `null` |

### 失败清单归属（基线 67 failed / 563 passed → 本票后 39 failed / 577 passed）

**本票转绿（28 条 = 基线 `tests/behaviors/editors-core.spec.ts` 全部失败项）**：R1–R3、D1–D4、L2–L4、L6–L8、P1–P3、M1–M7、X1–X4（旧名），现已由重写后的 20 例接管。逐文件计数核对：该文件 28 → **0**，其余文件计数与本票前逐项相等。

**仍红 39 条，逐项归属（均在本票边界外）**：

| 文件 | 条数 | 承接票 | 原因 |
|---|---|---|---|
| `tests/behaviors/icons.spec.ts` | 9 | **4.2** | 图标存储尚未按三平台重写（`macExecutable` 反查 bundle 的老路径） |
| `tests/client/components/menu/service-face.spec.tsx` / `app-labels.spec.ts` / `open-in-app-menu.spec.tsx` / `workspace-menu.spec.tsx` / `visible-editors.spec.ts` | 6 / 5 / 4 / 3 / 2 | **6.1、6.3** | 客户端组内去重与可见行结算未改（票面 tasks.md:112「三处菜单期望会再次变红，属预期中间态，到 6.3 恢复」） |
| `tests/client/i18n/locales.spec.ts` / `tests/shared/protocol.spec.ts` / `tests/client/components/menu/icon.spec.tsx` / `tests/client/components/menu/editors-api.spec.ts` | 2 / 1 / 1 / 1 | **6.1** | 名册 35 → 34 与泛化「终端」行退役的连带红点（tasks.md:113 显式点名承接） |
| `tests/routes/index.spec.ts` / `tests/routes/editors.spec.ts` / `tests/routes/open-editor.spec.ts` | 2 / 2 / 1 | **5.1、5.2** | 路由载荷映射与路由测试面尚未改（tasks.md:93-106） |

**有无新红点：测试面新增 1 条**（`tests/routes/index.spec.ts > 真实 ctx 下解析为 null（未装）→ 200 空表`）。成因已查清、属旧夹具而非实现回归：该用例 :202-205 断言 `ctxResolve` 的调用序列等于 `ALL_CANDIDATES`（由已退役的 `spec.candidates` 派生，现恒为 `[]`）；旧实现在 linux 上读 `spec.candidates` 当场抛 `TypeError`，于是一个候选都没发出，`0 === 0` 擦肩通过；本票的定位器真正逐条试候选 → 调用数非 0，旧断言必红。该文件本就属 5.2 的「解析全败的已试目标」用例面，且其 `candidates` 引用已计入 typecheck 红点，故不在本票内修。
**同时有 1 条在同文件转绿**：`· 真实运行时 × 打开路由 > 已知 editorId → 200 { result }，解析一次、spawn 一次`（旧实现同样因 `candidates` 抛错而失败）。

### typecheck（26 → 13 条）

- 清零：`src/behaviors/core/editors.ts` 12 → **0**；`tests/behaviors/editors-core.spec.ts` 4 → **0**。
- 新增 3 条，均属后续票的「内部形状变宽」连带：`src/routes/editors.ts:51` `readonly ResolvedEditor[]` 不可赋给 `readonly BuiltinEditorStatus[]`（**5.1** 的线字段投影）；`tests/behaviors/icons.spec.ts:95,224` detect 替身仍回线形状（**4.2**）。
- 其余 10 条与基线同分布、同文件（`TERMINAL_ROW_ID` ×5、`macExecutable` ×3、`candidates` ×2）。

### 代码路径清单

- 重写：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts`（`EditorRuntime` / `EditorInternals` / `resolveInternals` / `makeEditorRuntime` / `EditorLaunchError`）。
- 重写（夹具）：`packages/dsh-open-in-editor/tests/behaviors/editors-core.spec.ts`。
- 未触碰：`src/shared/editor-catalog.ts`、`src/shared/protocol.ts`、`src/behaviors/core/locator.ts`、`src/behaviors/core/{exec,icons,desktop-entries,windows-registry}.ts`、`src/routes/**`、`src/index.ts`。

### 门禁

- 包级：`pnpm -C packages/dsh-open-in-editor test` → RC=1（中间态基线，39 failed / 577 passed）。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=2（13 条，见上）。
- 格式：`pnpm fmt:check` → **RC=0**（`All matched files use the correct format.`）。
