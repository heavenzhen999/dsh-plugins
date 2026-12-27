STATUS: DONE
FIX: 6
RC: 0

# CFG 判定解析 const 写入路径，未解析不再静默放行 · fix-6

## 0 落点、方法与边界

- 基准：HEAD `18715307`（fix-5）；工作区 = 本 worktree `auto-cc3168e4`，唯一提交者。
- 方法：**每一例都在真实仓库文件上注入 → 跑 `node scripts/check-repo.mjs config` → 抄当次输出 → 还原原文**。59 例由同一套脚本（临时探针文件在 `/tmp`，不入仓）逐例执行，锚点断言「恰好命中 1 次」才动手；每例跑完用 `git status --porcelain -- <文件>` 断言零残留。§3、§4 的「实际消息原文」列是当次输出的逐字记录。
- 边界：`packages/**` 零改动（临时注入与临时模块全部还原 / 删除，收尾 `git status --porcelain packages/` 为空）；CFG-5 的组合入口按硬约束保持不判；CFG-4 / -5 的判定代码零改动；`.githooks/**` 零改动。
- 主控复现的前置：先按主控给出的两行令牌删掉 `defaultPositionSchema` 链尾的 `.volatile()`，再分别用「内联数组」与「模块级 const 路径」两种卡片写法跑判据；随后才动 `scripts/`。

## 1 主控复现的两个探针（改前 → 改后）

注入：`behaviors/config.ts` 的
`  .default(CONFIG_DEFAULTS.defaultPosition)` + 下一行 `  .volatile()` → 去掉第二行（`defaultPositionSchema` 不再整节点 volatile）。

**改前（fix-6 代码未动时，卡片两种写法）**

探针 1 · 内联数组（`commitPath(['defaultPosition', 'corner'], next)`）：

```
R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
check:repo失败（1 处）
```

> 改前读数来自 fix-6 动手前的实测（同一注入，输出与 fix-5 的 P8 行一致）：RC=1，消息正确。

探针 2 · 模块级 const（`const CORNER_PATH = ['defaultPosition', 'corner'] as const` + `commitPath(CORNER_PATH, next)`）：

```
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））
```

> RC=0、零条目——**整条调用被跳过**，不是「认父节点 volatile 子树 ⇒ 合法」。这正是主控指出的洞。

**改后（fix-6 代码）**

探针 1 · 内联数组（同一注入）：

```
R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
check:repo失败（1 处）
```

探针 2 · 模块级 const（同一注入，卡片保持仓库现状）：

```
R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
check:repo失败（1 处）
```

> 改后两个探针都是 RC=1，且消息里的叶子字段是 `corner`（实际写入目标），不是路径首段 `defaultPosition`。

## 2 改法（改前 → 改后 → 代码位置）

### 2.1 ① 解析模块级常量作为写入路径 / 字段名（P0）

- **改前**：`settingsWriteTargets()` 只认字面量。`writePaths()` 遇到非 `ArrayLiteralExpression` 的路径常量、非字面量的路径段或 `commit(FIELD, …)` 的变量键直接返回空数组——**空数组 = 不收 = 整条调用静默跳过**。`CORNER_PATH`、字段名常量、相对导入常量、`.map(…)` 回调参数、写入口别名全都落到这一档；schema 撤 volatile 也 RC=0。
- **改后**：写入路径先做**静态解析**再进 `resolveWritePath`：
  1. 字面量：字符串、无插值模板、数组字面量、对象字面量的键（含 `[计算键]`）。
  2. 同文件常量：`const X = […]`、`… as const`、`const X: readonly string[] = […]`、`const FIELD = 'birthday'`、路径段常量；沿词法作用域解析（`locateBinding` / `holderOfBinding` / `declarationOf`），带递归上限。
  3. 相对路径 `import` 的具名常量：段层注入 `loadModule(fromFile, specifier)`（读盘 + 缓存），`import { X } from './x.ts'` 与「`import` 后再 `export`」的转出链都跟进（`evaluateImported` / `evaluateModuleExport` / `evaluateReExport`）。
  4. `.map(…)` / `.forEach(…)` 回调参数：按被遍历数组的元素逐个枚举（`parameterElements`），故 `ROWS.map(({ field }) => commit(field, …))` 给出四个键、`EVENT_KINDS.map((kind) => commitPath([kind, 'enabled'], …))` 给出三条深路径；`.map(…)` 的返回值按「一个数组、每元素一取值」组装（`evaluateIterationCall`）。
  5. 写入口别名：`const write = commit`、`const write = shell.commit`、`const { commit: write } = props`（`collectWriteAliases`）。
  6. 解析出的路径全部按 schema 树走到底，判叶子、报叶子名（fix-5 的 `resolveWritePath` 未改判法）。
- **代码**：`scripts/lib/cfg-ast.mjs` 的 `settingsWriteTargets`:430、`collectLocalWriteDefinitions`:456、`collectWriteAliases`:480、`resolveWriteCall`:523、`objectWritePaths`:563、`evaluateExpression`:620、`evaluateArray`:634、`evaluateObject`:650、`evaluateIdentifier`:701、`evaluatePropertyAccess`:723、`evaluateElementAccess`:737、`evaluateIterationCall`:755、`bindParameter`:799、`locateBinding`:826、`holderOfBinding`:866、`declarationOf`:888、`applyBindingSteps`:901、`parameterElements`:922、`evaluateImported`:940、`evaluateModuleExport`:954、`evaluateReExport`:984；段层加载器 `scripts/check-repo.mjs:779`。

### 2.2 ② 「无法静态解析」一律产出失败条目（P0）

- **改前**：`resolveWritePath` 对「非字面量段」给 `unresolved`，调用方 `if (resolved.status !== 'missing') continue`——**判不了 = 不报**。模块头第 19 行却自述「产出『判不了』的失败条目」，实现与自述矛盾。
- **改后**：把「实参解析不出路径」从 `resolveWritePath` 里拿出来，前移到 `settingsWriteTargets()`：解析不出（含无实参、空路径、对象实参里有解析不出的展开段、运行时构造的数组 / 字段）返回 `{ unresolved: true, line }`；段层按失败条目报出：
  `写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）`。
  与「不猜」的边界划清：schema 里查不到的键仍不报（`resolveWritePath` 的 `unresolved`，宿主派生字段无判据对象）；但「路径本身解析不出」不再当作合规。
- **代码**：`scripts/lib/cfg-ast.mjs` 的 `settingsWriteTargets`:430（产出 `unresolved` 条目）、`resolveWriteCall`:523；段层 `scripts/check-repo.mjs:366`（消息常量）、`:813`（按失败条目 `add(CFG_VOLATILE, path, CFG_UNRESOLVED_PATH, target.line)`）。

### 2.3 ③ 顺带修掉同类的两处静默跳过

- **CFG-3 的别名链**：改前 `isCaptured()` 对「与绑定同处一个函数体」的引用一律 `continue`，于是 `const b = a` 这层别名之后的常驻捕获判不到（实测 RC=0）。改后对该引用问一句「它初始化的是哪个绑定」，沿别名链递归做捕获分析（`visited` 防循环，三级别名同判）。
  **代码**：`scripts/lib/cfg-ast.mjs` 的 `isCaptured`:1243、`aliasDeclarationOf`:1264。
- **写入口别名**：改前 `settingsWriteTargets()` 只认字面量 callee 名 `commit` / `commitPath`，`const write = commit` 之后的调用整条跳过；改后 `collectWriteAliases`:480 把同文件别名（含对象解构重命名）并进写入口集合。

## 3 ③ 的逐个探针结果

| # | 形态 | 期望 RC | 实际 RC | 实际消息原文（逐字） | 判不了 → 登记 |
| --- | --- | --- | --- | --- | --- |
| 1 | CFG-3 别名链被常驻闭包引用：`const a = readConfigValues(cfg); const b = a; ctx.on(…, () => b.refreshMs)` | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` | — |
| 2 | CFG-3 三级别名链（`a → b → c` 后 `ctx.on` 捕获 `c`） | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` | — |
| 3 | CFG-3 同别名链只在当次调用内消费（对照） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 4 | CFG-6 解构后直接出境：`const { apiKey } = cfg.providers.deepseek; ctx.logger.info(apiKey)` | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:156: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` | — |
| 5 | CFG-6 解构后拼进模板：`` ctx.logger.info(`k=${apiKey}`) `` | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:156: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` | — |
| 6 | CFG-6 解构但日志只写字面量（对照） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 7 | CFG-6 凭据先赋中间变量再出境：`const probeKey = cfg.providers.deepseek.apiKey; ctx.logger.info(probeKey)` | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | §12.2「`R-1-HS-CFG-6` 的间接出境面」 |
| 8 | CFG-6 中间变量拼模板：`` ctx.logger.info(`k=${probeKey}`) `` | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | 同上 |
| 9 | CFG-6 解构重命名后出境：`const { apiKey: probeKey } = …; ctx.logger.info(probeKey)` | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | 同上 |
| 10a | schema 是模块级 const（`defaultPosition: defaultPositionSchema`）+ 卡片内联路径：合法方向 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 10b | 同形态违规方向（schema 撤 volatile） | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` | — |
| 11a | schema 是内联链 + 卡片用 const 路径：合法方向 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 11b | 同形态违规方向（schema 内联链撤 volatile） | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` | — |
| 12a | 写入目标字段名来自解构（`const { commit } = props`）：合法方向 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 12b | 同形态违规方向（schema 撤 volatile） | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` | — |
| 13a | 写入入口经别名（`const write = commit`）：合法方向 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` | — |
| 13b | 同形态违规方向（birthday 撤 volatile） | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` | — |

> 第 7–9 行是**条款应报而当前判据仍漏**的形态，故「期望」按条款写 1、「实际」如实写 0，登记条见 §12.2；不按合规记账。

## 4 完整实测矩阵

命令：`node scripts/check-repo.mjs config`。基线（仓库现状、未注入）：RC=0，`check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`。每一例都标「方向」（合法方向 / 违规方向；判不了后改为失败条目的标「违规方向（判不了）」，仍漏判的标「违规方向（漏判）」并登记 §12.2）与「配对」（同形态的合法 / 违规对照编号）。**每个合法方向都有同形态的违规对照**：RC=0 只在同一形态的违规例确实 RC=1 时才接受，否则无法区分「判对了」和「跳过了」。

### CFG-2

| # | 注入写法 | 方向 | 配对 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- | --- | --- |
| P1-inline-legal | schema 模块级 const（volatile）+ 卡片内联数组 | 合法方向 | P1 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P1-inline-violation | 主控复现 1：schema 撤 volatile + 卡片内联数组 | 违规方向 | P1 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P2-const-legal | 仓库现状：schema const + 卡片 CORNER_PATH | 合法方向 | P2 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P2-const-violation | 主控复现 2：schema 撤 volatile + 卡片 CORNER_PATH（fix-6 前 0） | 违规方向 | P2 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P3-schema-inline-legal | schema 内联链（volatile）+ 卡片内联数组 | 合法方向 | P3 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P3-schema-inline-violation | schema 内联链撤 volatile + 卡片内联数组 | 违规方向 | P3 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P4-schema-inline-card-const-legal | schema 内联链（volatile）+ 卡片 CORNER_PATH | 合法方向 | P4 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P4-schema-inline-card-const-violation | schema 内联链撤 volatile + 卡片 CORNER_PATH | 违规方向 | P4 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P5-typed-legal | const 带 readonly string[] 类型注解 | 合法方向 | P5 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P5-typed-violation | 同上 + schema 撤 volatile | 违规方向 | P5 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P6-plain-legal | const 无 as const（普通数组） | 合法方向 | P6 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P6-plain-violation | 同上 + schema 撤 volatile | 违规方向 | P6 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P7-field-const-legal | commit(CONST_FIELD) 字段名来自模块级 const | 合法方向 | P7 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P7-field-const-violation | 同上 + birthday 撤 volatile | 违规方向 | P7 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P8-seg-const-legal | 路径段来自模块级 const | 合法方向 | P8 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P8-seg-const-violation | 同上 + schema 撤 volatile | 违规方向 | P8 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P9-import-legal | CORNER_PATH 来自相对导入 | 合法方向 | P9 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P9-import-violation | 同上 + schema 撤 volatile | 违规方向 | P9 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P10-reexport-legal | 导入后再导出（probe-paths → probe-base） | 合法方向 | P10 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P10-reexport-violation | 同上 + schema 撤 volatile | 违规方向 | P10 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P11-alias-legal | const write = commit 别名写入口 | 合法方向 | P11 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P11-alias-violation | 同上 + birthday 撤 volatile（fix-6 前静默 0） | 违规方向 | P11 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P11b-destructure-rename-legal | const { commit: write } = props 解构重命名 | 合法方向 | P11b | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P11b-destructure-rename-violation | 同上 + birthday 撤 volatile | 违规方向 | P11b | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P12-unresolved-param | commit(field) 字段来自函数参数，解析不出 | 违规方向（判不了） | P12 | 1 | 1 | `` R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）<br>check:repo失败（1 处） `` |
| P12b-unresolved-runtime-path | commitPath(运行时构造的数组) | 违规方向（判不了） | P12 | 1 | 1 | `` R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）<br>check:repo失败（1 处） `` |
| P12c-empty-path | commitPath([]) 空路径 | 违规方向（判不了） | P12 | 1 | 1 | `` R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）<br>check:repo失败（1 处） `` |
| P12d-no-arg | commit() 无实参 | 违规方向（判不了） | P12 | 1 | 1 | `` R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）<br>check:repo失败（1 处） `` |
| P13-object-legal | commit({ birthday, visible }) 对象键 | 合法方向 | P13 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P13-object-violation | 同上 + birthday 撤 volatile | 违规方向 | P13 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P14-computed-key-legal | commit({ [CONST]: v }) 计算键 | 合法方向 | P14 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P14-computed-key-violation | 同上 + birthday 撤 volatile | 违规方向 | P14 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P15-spread-unresolved | commit({ ...value, 键 }) 展开段解析不出 | 违规方向（判不了） | P13 | 1 | 1 | `` R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）<br>check:repo失败（1 处） `` |
| P16-worktree-map-legal | 仓库现状：git-worktree ROWS.map(import const) + commit(field) | 合法方向 | P16 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P16-worktree-map-violation | 同上 + showSessionBadge 撤 volatile（证明 map/import 解析真判而非跳过） | 违规方向 | P16 | 1 | 1 | `` packages/dsh-git-worktree/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 showSessionBadge 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P17-notification-map-legal | 仓库现状：notifications EVENT_KINDS.map + commitPath([kind,'enabled']) | 合法方向 | P17 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P17-notification-map-violation | 同上 + eventRow.enabled 撤 volatile | 违规方向 | P17 | 1 | 1 | `` packages/dsh-session-notification/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 enabled 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P18-deep-legal | 3 段深路径 providers.deepseek.warnThreshold | 合法方向 | P18 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P18-deep-violation | 同上 + warnThreshold 撤 volatile（消息应指叶子 warnThreshold） | 违规方向 | P18 | 1 | 1 | `` packages/dsh-cost-panel/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 warnThreshold 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P19-template-legal | 无插值模板字面量路径段 | 合法方向 | P19 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P19-template-violation | 同上 + birthday 撤 volatile | 违规方向 | P19 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |

### CFG-3 / CFG-6 / 负例复验

### CFG-3

| # | 注入写法 | 方向 | 配对 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- | --- | --- |
| C1-alias-chain-captured | readConfigValues 结果经 a → b 别名链，被 ctx.on 闭包引用 | 违规方向 | C1 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| C2-alias-chain-consumed | 同别名链只在本次调用内消费 | 合法方向 | C1 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| C3-three-hop-captured | 三级别名链 + ctx.on 捕获 | 违规方向 | C3 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| C4-three-hop-consumed | 三级别名链当次消费 | 合法方向 | C3 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| C5-module-alias-chain | 模块层别名链（a = readConfigValues, b = a） | 违规方向 | C5 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| C6-module-direct | 模块层直绑（对照） | 违规方向 | C5 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |

### CFG-6

| # | 注入写法 | 方向 | 配对 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- | --- | --- |
| D0-destructure-legal | 解构凭据但日志只写字面量 | 合法方向 | D1 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| D1-destructure-direct | 解构后直接打出凭据变量 | 违规方向 | D1 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:156: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| D2-destructure-template | 解构后拼进模板再出境 | 违规方向 | D2 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:156: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| D2b-destructure-legal | 解构凭据但模板里只插字面量 | 合法方向 | D2 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| D3-middle-variable | 凭据先赋中间变量再出境（实测 RC=0，登记 §12.2） | 违规方向（漏判） | D3 | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| D4-middle-variable-template | 中间变量拼模板（实测 RC=0，登记 §12.2） | 违规方向（漏判） | D3 | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| D5-destructure-rename | 解构重命名后出境（实测 RC=0，登记 §12.2） | 违规方向（漏判） | D3 | 1 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |

### 负例复验（条款 :30 / :40 / :70 的当次重跑）

| # | 注入写法 | 方向 | 配对 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- | --- | --- |
| N-CFG2-birthday | 条款 CFG-2 负例复验行 | 负例复验 | — | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| N-CFG3-module-binding | 条款 CFG-3 负例复验行 1 | 负例复验 | — | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| N-CFG3-module-destructure | 条款 CFG-3 负例复验行 2 | 负例复验 | — | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取）<br>check:repo失败（1 处） `` |
| N-CFG3-captured | 条款 CFG-3 负例复验行 3 | 负例复验 | — | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| N-CFG6-egress | 条款 CFG-6 负例复验行 | 负例复验 | — | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |

## 5 文档改动逐条

| # | 文件:行 | 改前 | 改后 |
| --- | --- | --- | --- |
| 1 | `scripts/lib/cfg-ast.mjs:18-23`（模块头「边界」） | 「跨文件符号不解析」；「解析失败不静默放行：`parseFile()` 返回 `{ ok: false, line, message }`」 | 跨文件只解析相对路径 import 的具名常量（注入加载器）；写入路径解析不出由 `settingsWriteTargets()` 标 `unresolved`、段层各报一条失败条目；点明「不猜」只约束结论 |
| 2 | `scripts/lib/cfg-ast.mjs:380-383`（`resolveWritePath` 文档） | `unresolved`：「路径里有 schema 里不存在的键或非字面量段——判不了，不报（不猜）」 | `unresolved`：schema 树里查不到键（宿主派生字段等）——不报；实参本身解析不出不进入本函数，由 `settingsWriteTargets()` 标 unresolved 并报失败条目 |
| 3 | `scripts/lib/cfg-ast.mjs:407-428`（`settingsWriteTargets` 文档） | 「只收全字面量路径；变量键、路径常量一律不收——解析不到具体字段就不判」 | 改为「静态可解析的路径」：字面量 / 同文件常量 / 相对导入常量 / 映射回调参数 / 写入口别名；解析不出返回 `{ unresolved: true, line }`，不静默跳过 |
| 4 | `docs/门禁规范.md:23`（`R-1-HS-CFG-` 行） | CFG-2 写「写入路径在 schema 树里走到底」；状态列缺口含「变量键与路径常量写入」；CFG-6 缺口写「跨函数别名与结构化拼装」 | CFG-2 补「先做静态解析（字面量 / 同文件常量 / 相对导入常量 / `.map` 回调参数 / 写入口别名），解析不出即报失败条目」；CFG-3 补「别名链」；状态列删「变量键与路径常量写入」（已改为失败条目），CFG-6 缺口改为「中间变量 / 解构重命名后再出境与结构化拼装」 |
| 5 | `docs/门禁规范.md:36`（语法树通道段） | 「只解析同一文件内的声明…跨文件符号不解析」「解析失败不静默放行：… `AST 解析失败`」 | 补「跨文件只解析相对路径 import 的具名常量（注入模块加载器，按需读取并缓存，不跟随裸包名）」；补写入路径解析不出的失败消息与「不猜 ≠ 当作合规」 |
| 6 | `docs/todo/20261026-规范落地差距.md:191` | §12 标题「… + fix-3 / fix-4 / fix-5 整改」 | 「… + fix-3 / fix-4 / fix-5 / fix-6 整改」 |
| 7 | 同上 `:194` | 「CFG-2 / -3 / -6 经 `cfg-ast.mjs` 的语法树判定」 | 补「CFG-2 的写入路径解析可经段层注入的模块加载器读相对路径 import 的具名常量」 |
| 8 | 同上 `:196` | 「三轮整改的逐例读数」 | 「四轮整改的逐例读数」 |
| 9 | 同上 `:208-209` | 无（§12.1 表止于 fix-5） | 新增两行：CFG-2 的写入路径解析（fix-6，含路径常量 / 字段常量 / 映射参数 / 导入常量，改前 0 → 改后 1）、CFG-3 的别名链（fix-6，0 → 1） |
| 10 | 同上 `:211` | 「顺带修掉十五处…」 + fix-3 / 4 / 5 明细 | 「顺带修掉二十五处…」；末尾补 fix-6 十处：路径常量 / 类型注解常量 / 字段名常量 / 路径段常量 / 相对导入 / 再导出 / `.map` 回调参数（worktree + notifications）/ 写入口别名 / CFG-3 别名链；另记「实参解析不出」由静默 0 改失败条目（4 形态 0 → 1） |
| 11 | 同上 `:218`（CFG-2 漏标面） | 判据只认字面量路径；缺口含「变量键写入、路径常量」「宿主自动派生表单字段」 | 判据认静态解析面（同文件常量 / 相对导入 / 映射回调参数 / 写入口别名）；运行时构造的路径改为失败条目（不再静默）；仍剩「自动派生表单字段」无判据对象 |
| 12 | 同上 `:220`（CFG-3 跨函数捕获面） | fix-5 已覆盖…；仍判不到两类 | 补「fix-6 补上同函数体内的别名链（0 → 1）」；仍判不到的两类不变 |
| 13 | 同上 `:224`（CFG-6 间接出境面） | fix-5 按实参子树判…；仍判不到「跨函数别名、结构化拼装」 | 补 fix-6 实测：解构后直接出境 / 解构 + 模板都判中（1）；仍判不到中间变量、解构重命名（均 0）与结构化拼装 |
| 14 | `.kiro/specs/20261129-standards-enforcement/inventory.md:148` | 「只判设置卡写入口能解析到的字面量路径」…缺口含「变量键 / 路径常量写入」 | 改为「能静态解析的路径」，补 fix-6 的解析面与失败条目；缺口只留进程级常量误标、宿主派生表单字段 |
| 15 | 同上 `:149` | fix-5 的捕获覆盖清单 | 补「fix-6 补同函数体内的别名链（0 → 1）」 |
| 16 | 同上 `:152` | fix-5 的实参子树判定 | 补 fix-6 实测：解构后直接出境 / 解构 + 模板判中，中间变量 / 解构重命名仍 0 |
| 17 | `docs/standards/1-host-配置与设置.md:30 / :40 / :70` | 三条「负例复验」行 | **零改动**：本轮重跑五次，消息逐字一致（§4 的「负例复验」组） |

## 6 门禁输出、git 状态与提交

```
$ pnpm check:all      # 提交后重跑；pre-commit 内又跑一次，读数相同
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 通过（9 项）                                      RC=0

$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））   RC=0

$ node scripts/check-git.mjs
check:git通过（最近提交「fix(standards-enforcement): CFG 判定解析 const 写入路径，未解析不再静默放行」）   RC=0

$ git diff --stat
（空）

$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-4.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-5.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-6.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-4.md

$ git -c core.quotePath=false show --stat --format='%H %s' HEAD
9b9e296c20d9f2dd73fddc3e0e53d9975029477d fix(standards-enforcement): CFG 判定解析 const 写入路径，未解析不再静默放行

 .../20261129-standards-enforcement/inventory.md    |   6 +-
 docs/todo/20261026-规范落地差距.md               |  16 +-
 docs/门禁规范.md                                   |   4 +-
 scripts/check-repo.mjs                             |  31 +-
 scripts/lib/cfg-ast.mjs                            | 667 +++++++++++++++++++--
 5 files changed, 652 insertions(+), 72 deletions(-)

```

- commit：`9b9e296c20d9f2dd73fddc3e0e53d9975029477d` — `fix(standards-enforcement): CFG 判定解析 const 写入路径，未解析不再静默放行`；pre-commit 未用 `--no-verify`；未推送。
- `git diff` 为空（工作树干净，仅六份未跟踪的 spec 回执：fix-3 / fix-4 / fix-5 / fix-6 / recheck-3 / recheck-4）；`packages/**` 零改动（`git status --porcelain packages/` 收尾为空）。
