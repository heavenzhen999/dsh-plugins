# Task Brief · 4.1 运行时按定位结果重写探测与启动

## 范围（Boundary: EditorRuntime）

改写 `src/behaviors/core/editors.ts`（探测与启动编排），并就地重写 `tests/behaviors/editors-core.spec.ts`
（旧夹具以已退役的名册字段 `candidates` / `macApp` / `macDeveloper` 为规格，属本票的「重写」范围）。
不改名册、不改正位器、不改路由层、不改图标存储。

## 验收标准（逐条可判）

| # | 判据（票面 + design 权威） | 落点 |
|---|---|---|
| A1 | `detect()` 返回宿主内部形状 `ResolvedEditor[]`：`{id, name, resolved, launch, icon}`（design.md:530、:658） | 单测：darwin 命中应用包 / 非 macOS 命中可执行两条的完整形状断言 |
| A2 | 线字段不变：对外仍只有 id / 名称 / 启动目标（`resolution` 归 5.1 的路由投影，本票不碰路由） | 本票只保证 `ResolvedEditor.resolved` 语义与 protocol.ts:52-56 一致（macOS = 应用包路径，其余 = 可执行路径） |
| A3 | macOS 命中应用包 → 启动形态「系统按应用包打开」：`open -a <bundle> <展开后的参数>`（design.md:532、:247） | 单测：`launched` 恰为 `{command:'open', args:['-a',bundle,'/ws']}`，且不按命令名解析（`probes` 空） |
| A4 | 非 macOS → 直接拉起可执行：`<解析结果> <展开后的参数>` | 单测：linux `launched` 恰为 `{command:<abs>, args:['/ws']}` |
| A5 | `{path}` 按工作区路径展开（`launch(id, cwd)` 的 cwd），且字面替换（`$&` / `$$` 不被当作替换模式） | 单测 P 组三例 |
| A6 | `detect()` 不抛错；单条定位失败只丢该条（需求 4.1/4.2） | 单测：单链读文件抛错仍出其余项；解析替身全抛 → 空表 |
| A7 | 错误面 9 码不扩：未知 id → `entry-not-found`+`name`；解析全败 → `command-not-found`+`tried`（非空）；SSH → `launch-failed`+`reason:'ssh-session'` 且**先于任何解析**；观察窗非零退出 → `launch-failed`+`exitCode`/`stderr`；spawn ENOENT → `command-not-found`+`tried`；其它 spawn → `spawn-failed`+`reason` | 单测 L 组六例 + SSH 用例断言 `probes` / `existsChecks` / 开发者目录查询次数三维全零 |
| A8 | 3.1 契约：**单次 `detect()` 共享同一个 `EditorLocator` 实例**（一轮 pass） | 单测：win32 上 `run` 恰付 3 次（两条 App Paths 根 + 卸载记录根）；第二次 detect 再付 3 次 |
| A9 | design.md:542 的第三成员 `iconSourceOf(editorId)`：已装回 `IconSource`，未装 / 名册外回 `null` | 单测一例（两分支） |

## 完成定义（DoD）

- 上述断言全绿；旧实现路径与命名（`appSourceOf` / `resolveTarget` / `spawnCommandOf` / `usesOpenWrapper` /
  `bundleExecutableOf` / `AppSource` / `ResolvedTarget`、名册旧字段 `macApp` / `macDeveloper` / `candidates` /
  `macExecutable` 的引用）在 `editors.ts` 零残留。
- 无 TBD / TODO / FIXME、无桩。
- 包级 test 的运行时相关失败转绿，其余红点逐条归属后续票；typecheck 的 `editors.ts` 12 条 + `editors-core.spec.ts`
  4 条清零，新增的路由/图标侧红点按任务边界归属 5.1 / 4.2 并在回执点名。
- `pnpm fmt:check` 通过（printWidth=120）。

## 设计约束

- 定位全权委派 `EditorLocator.resolve()`（3.1 交付）：链内首命中即赢、失败带 `tried`、内部 catch。
- 一轮 pass = 一个 locator 实例；`detect` 内一次构建、逐项 `resolve`；`launch` / `iconSourceOf` 各自一轮。
- 启动形态只取自 `ResolvedEditor.launch`（`LaunchSpec`），不在运行时按名册字段二次推导。
- 9 码集合不扩、不缩；`custom-empty` 不产出。
- 名册是唯一真源：不新增 id 名单、不新增「怎么启动」判定。

## 验证方式

- 单文件快验（包目录）：`CI=true npx vitest run tests/behaviors/editors-core.spec.ts --maxWorkers=1`
- 单包：`pnpm -C packages/dsh-open-in-editor test`（恒跑全包，`--maxWorkers=1` 压并发）
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck`
- 格式：`pnpm fmt:check`
- 输出形态：`<cmd> > /tmp/x.log 2>&1; echo RC=$?; tail -n 30 /tmp/x.log`
