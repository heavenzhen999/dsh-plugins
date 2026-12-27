STATUS: DONE / FIX: 4 / RC: 0

# 波次 2 判据按复检整改（CFG-2 / CFG-3 / CFG-6）· fix-4

## 0 落点、方法与边界

- 基准：HEAD `f22e8385`（fix-3 的判据提交 `96d890c7` + 清点 `f22e8385`）；工作区 = 本 worktree `auto-cc3168e4`，唯一提交者。
- 方法：**每一例都改真实仓库文件 → 跑该条判据 → 抄当次输出 → `git checkout --` 还原**。§2 的 35 例由同一脚本一次跑完、逐例还原；跑完后 `git status` 无注入残留。
- 提交：`b0318ea4`（5 文件），pre-commit 全量门禁正常通过（未用 `--no-verify`）；未推送远端。
- 边界：`packages/**` 零改动；CFG-5 的组合入口（三包 `config ?? ConfigSchema(defaultConfig)`）按硬约束**保持现状不判**，只在 §12.2 留因果；`docs/standards/1-host-配置与设置.md` 的条款正文与判定方式行零改动。
- **与任务单的一处更正**：任务单说「判据代码在 `scripts/lib/clauses.mjs`（361 行）」。实测该文件是条款 / 三张登记表的**解析器**（`readClauses` / `readOwnership` / `readRuleRegistry` / `readIgnorePatterns` / `readSilenceLedger` / `readDegradeRegistry`），不含任何 CFG 判定；`R-1-HS-CFG-2/3/6` 的判定在 `scripts/check-repo.mjs` 的 `config` 段（入口 `checkHostConfigFace()`，`:989`）。本回执行号均指后者。

## 1 逐项改动

### P0-1 · CFG-2 写入口只收键名、认父节点 volatile 子树

- **改前**：`settingsWriteFields()` 把 `commit(` / `commitPath(` 语句里的**所有**引号字面量收成字段名，并把 `commit({ … })` 的**值**里的标识符 / 字面量也收成字段名；`checkVolatileMarks()` 随后逐字段要求自己的 `.volatile()`。两处后果：`commitPath(['defaultPosition', 'corner'], next)` 把嵌套键 `corner` 当成顶层字段，报「设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单」——而 `defaultPosition` 整节点已 `.volatile()`（`behaviors/config.ts` 的 `defaultPositionSchema` 链尾），宿主按 `isVolatilePath` 放行深路径写入，消息与实现相反；`commit({ rawConfig: draft, enabled: true })` 把值 `draft` / `true` / `false` 收成字段名，schema 里的合法非表单字段 `draft` 因此被判「缺 volatile」。
- **改后**：写入口只取**键名**。`commit('<字段>')` 取该字面量；`commitPath([…])` 只取数组**首段**（`['defaultPosition','corner']` → `defaultPosition`，`['a','b','c']` → `a`），非字面量首段（路径常量）不解析；`commit({ … })` 只取对象字面量的**键**（具名键 `k: v` 与简写键 `k`），值表达式一律不收。volatile 与否改按目标字段自身判（`fieldHasVolatile()` 的口径未动：本字段链尾，或链首引用的同文件 schema 常量链尾有 `.volatile()`）。
- **代码**：`SETTINGS_WRITE_CALL`（改成带捕获组的 `commitPath|commit`）`:361`；`bracketSegments()` `:864`、`quotedFieldName()` `:912`、`objectKeyName()` `:918`；`settingsWriteFields()` `:942`；`fieldHasVolatile()` `:647`、`checkVolatileMarks()` `:671`。
- **实测**：§2 的 N1 / N2（均 RC=0）；原①违规、翻命中 2.1 / 2.3②③ 仍逐例命中（RC=1，字段名正确）。

### P0-2 · CFG-3 按寿命判，不按缩进判

- **改前**：唯一的寿命代理是「缩进 = 0」——模块层 `const x = …readConfigValues(` 报，函数体内一律放行；不区分「存下快照」与「存下取快照的函数」；也不看绑定被谁捕获。两个方向都错：模块层惰性 getter `const probeGet = (cfg) => readConfigValues(cfg)`（每次调用重新快照）被报成「结果绑定为整份快照」（N3），而 `apply` 体内 `const values = readConfigValues(cfg)` 被 `ctx.on(...)` 常驻闭包复用（条款点名的禁止面）反而不报（N4）。
- **改后**：判**快照变量的寿命与读取点**。① 绑定语句右值是函数（`=>` / `function`）时，存下的是「取快照的函数」，不判；② 模块层 / 构造期绑定（缩进 0 的 `const|let|var x = …`）与模块层解构照旧报；③ 对象字段赋值（`this.x = …` / `ctx.values = …`）照旧报；④ 函数体内绑定进块内搜索：`bindingScopeEnd()` 把窗口限定到缩进变浅为止，块内出现常驻注册（`ctx.on` / `.once` / `.effect` / `.addEventListener` / `.subscribe`）且该注册语句（`statementEnd()` 折叠多行）引用同一绑定名时报「快照被常驻监听闭包复用」。别名 / 跨函数传递明确不判（§3）。
- **代码**：`SNAPSHOT_BINDING` `:710`、`SNAPSHOT_DESTRUCTURE` `:714`、`SNAPSHOT_GETTER` `:717`、`PERSISTENT_CAPTURE` `:720`；`bindingScopeEnd()` `:733`；`cachedSnapshotMessage()` `:761`（调用点在 `checkHostConfigFace()` 的逐行循环）。
- **实测**：§2 的 N3（RC=0）、原③合法（0）、原③违规A / B（1）、N4（1）、附-解构 / 注释 / 对象字段（1）；收窄面 附-别名捕获（0）。

### P0-3 · CFG-6 保留模板插值

- **改前**：`withoutStrings()` 用单层引号状态，进引号后一路吃到配对引号，模板串 `${…}` 被当字符串正文整段剥掉 → `` ctx.logger.info(`key=${cfg.providers.deepseek.apiKey}`) `` 里的真凭据从判定面消失（N5）。
- **改后**：帧栈实现——`code` / `string`（字面量：只保留引号、剥正文）/ `template`（模板正文：剥字面量段落）/ `interpolation`（`${…}` 内当代码处理、按花括号深度回弹，嵌套引号与嵌套模板各按一帧处理）。插值里的标识符照常进「凭据字段 + 出海口标记」判定；`bracketDelta()` 仍按 `withoutStrings()` 数括号，插值的 `{` / `}` 成对、净值不变。
- **代码**：`withoutStrings()` `:439-492`；`bracketDelta()` 在同一函数之上复用（`:494` 起）。
- **实测**：§2 的 N5（RC=1）、原②合法（0，日志正文里的 `apiKey` 仍不算取用）、原②违规（1）、翻命中 2.2（1）。

### P1-4 · 状态词与登记按实测改写

- **`docs/门禁规范.md`**：`:23`（HS-CFG 行）删掉「误报面已清零」这个总结论，改为逐项列举——「已消除的误报面：布尔面、client 引用反向代理、写入口的值表达式与路径内嵌套键、模块层惰性 getter，逐例整改前后 RC 见 §12.1；…仍无判据对象」；载体格按新判据重写（CFG-2 路径首段 / 对象键、CFG-3 常驻注册捕获、CFG-6 模板插值计入）。`:20`（GIT 行）同改成「已消除的误报面：六种等价写法实测 RC=0，`echo no-hooks` 仍 RC=1；仍有：GIT-1 的 `scope` 枚举成员无判据」。
- **`docs/todo/20261026-规范落地差距.md` §12**：导语「误判方向…已清零」改为「逐例给出整改前后的 RC（§12.1 的回归列），漏判方向仍存在（§12.2）」；§12.1 标题「整改后为 0」改为「两轮整改的逐例读数」；§12.1 表追加 N1 / N2 / N3 三行（每行带同一注入的 fix-4 前 → 后 RC）；CFG-3 / CFG-6 两行的口径与回归列按新判据重写；紧接的「顺带修掉」段由三处扩为六处，补 N4（常驻闭包：0 → 1）、N5（模板插值：0 → 1）、N6（辅助函数包装：0 → 仍 0，判不动）。
- **§12.2** 新增两行：`R-1-HS-CFG-2` 的包装字段（N6）、`R-1-HS-CFG-3` 的常驻闭包捕获面（fix-4 收窄后的残留：只判同一函数体内的直接捕获）；改写 `R-1-HS-CFG-2` 漏标面为「字面量键名」口径；`R-1-HS-CFG-6` 行写明模板插值已计入、间接出境仍漏。
- **`tasks.md`**：按任务单要求先核对，实测**无**「误报面已清零 / 已清零 / 为 0」这类表述（`grep -n '清零'` 只命中任务 6.5 的「清点表归零」与 2.4 的「单表丢失不是面归零」两处旁义），故未改；同义的不实表述实际在 `inventory.md:81` 与 §12，已按 P2-5 与本节改写。

### P2-5 · 清掉 inventory 里 CFG-2 的旧代理表述

- **改前**：`inventory.md` 的 CFG-2 行前半句写「清点未在 `config` 段找到本条判据（3.2 已补：布尔字段 / 设置卡 `commit()` 键漏标 + volatile 字段不被设置面消费，…）」——「布尔字段」与「volatile 字段不被设置面消费」两个代理已在 `96d890c7` 删除，与紧随的 fix-3 说明在同一格里新旧并存。
- **改后**：删掉该句，只写当前判据的真实形态（三个写入口取字面量键名）与真实缺口（进程级常量误标、变量键 / 路径常量写入、自动派生表单字段、辅助函数包装），并登记 fix-4 修的 N1 / N2。
- **同批**：GIT-2 行「误判清零」改为「六种等价写法实测 RC=0、`echo no-hooks` RC=1」；CFG-3 / CFG-6 行补 fix-4 的口径与残留面。

### P2-6 · 负例复验按新输出重抄

- 判据改完后逐条重跑注入，把条款末尾「负例复验」的消息段与当次输出**逐字**比对（比对结果见 §4）：CFG-2、CFG-5、CFG-6、GIT-2 四行与实测**逐字相同**，未改；CFG-3 行追加第 3 段「`readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）」——本波新增判据的唯一新消息（§2 的 N4 行），日期保持 `2026-11-30`。
- CFG-1 / CFG-4 的判据本波未触碰，未重跑；`docs/standards/1-host-配置与设置.md` 的条款正文、判定方式行零改动。

## 2 实测矩阵

命令：`node scripts/check-repo.mjs config`（「实际 RC」列即该命令退出码）；GIT-2 各行用 `node scripts/check-git.mjs`。「实际消息原文」列是当次输出行**逐字**（含 `<文件>:<行>` 前缀）；RC=0 的例输出为空。注入都是对真实仓库文件的临时改动，跑完 `git checkout -- <文件>`。

| # | 注入的写法（真实仓库文件临时改动） | 期望 | 实际 RC | 实际消息原文（当次输出逐字） |
| --- | --- | --- | --- | --- |
| 基线 | 仓库现状，未注入任何改动 | RC=0（现有合法写法零命中） | 0 | `` (无输出) `` |
| N1 | 设置卡：`commitPath(CORNER_PATH, next)` → `commitPath(['defaultPosition', 'corner'], next)`（卡头注释逐字写明的合法形态） | RC=0（写入目标 = 路径首段 `defaultPosition`，整节点已 `.volatile()`） | 0 | `` (无输出) `` |
| N2 | open-design schema 增 `draft: z.string().default('')`，设置卡现存 `commit({ rawConfig: draft, enabled: true })` | RC=0（对象字面量只收键 `rawConfig` / `enabled`，值 `draft` / `true` 不是字段名） | 0 | `` (无输出) `` |
| N3 | cost-panel 模块层：`const probeGet = (cfg: Config): ConfigValues => readConfigValues(cfg)` | RC=0（存下的是「取快照的函数」，不是快照） | 0 | `` (无输出) `` |
| N4 | cost-panel `apply` 体内：`const values = readConfigValues(cfg)` + `ctx.on('probe', () => { void values.refreshMs })` | RC=1（函数体内快照被常驻监听闭包复用，条款点名禁止面） | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取） `` |
| N5 | cost-panel `apply` 体内：`` ctx.logger.info(`key=${cfg.providers.deepseek.apiKey}`) `` | RC=1（模板插值里的真凭据） | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口 `` |
| N6 | `birthday: formField(z.string().default(''))` + `const formField = (schema) => schema.volatile()` | RC=0（**判不动**：整条字段不进 schema 字段表，登记 §12.2） | 0 | `` (无输出) `` |
| 原①合法 | `probeInternalSwitch: z.boolean().default(false)`（进程级内部开关） | RC=0 | 0 | `` (无输出) `` |
| 原①违规 | `birthday` 去 `.volatile()`（设置卡 `commit('birthday', …)` 写入） | RC=1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单 `` |
| 原②合法 | cost-panel `apply` 体内 `ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` | RC=0 | 0 | `` (无输出) `` |
| 原②违规 | 同位置 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口 `` |
| 原③合法 | cost-panel `apply` 体内 `const values = readConfigValues(cfg)`（仅本次使用） | RC=0 | 0 | `` (无输出) `` |
| 原③违规A | 模块层 `const probeSnapshot = readConfigValues({} as Config)` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:121: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） `` |
| 原③违规B | `apply` 体内 `ctx.probeValues = readConfigValues(cfg)`（赋给对象字段） | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） `` |
| 原④合法 | `apply` 体内 `const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs 作兜底` | RC=0 | 0 | `` (无输出) `` |
| 原④违规A | `const probeDefault = defaultConfig.refreshMs` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析） `` |
| 原④违规B | `const probeSpread = { ...defaultConfig }` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析） `` |
| 原④违规C | `const probeMs = readConfigValues(cfg).refreshMs ?? 60000`（单行回退） | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量 `` |
| 原④违规D | 同 C 折行：`const probeMulti = readConfigValues(cfg)` + 下一行 `.refreshMs ?? 60000` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量 `` |
| 原⑤合法-原样 | `prepare` = `git config core.hooksPath .githooks \|\| true` | RC=0 | 0 | `` (无输出) `` |
| 原⑤合法-引号 | `prepare` = `git config core.hooksPath ".githooks" \|\| true` | RC=0 | 0 | `` (无输出) `` |
| 原⑤合法-C | `prepare` = `git -C . config core.hooksPath .githooks` | RC=0 | 0 | `` (无输出) `` |
| 原⑤合法-keyvalue | `prepare` = `git config core.hooksPath=.githooks` | RC=0 | 0 | `` (无输出) `` |
| 原⑤合法-local | `prepare` = `git config --local core.hooksPath .githooks` | RC=0 | 0 | `` (无输出) `` |
| 原⑤合法-dot | `prepare` = `git config core.hooksPath ./.githooks` | RC=0 | 0 | `` (无输出) `` |
| 原⑤违规 | `prepare` = `echo no-hooks` | RC=1 | 1 | `` package.json: R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`） `` |
| 翻命中2.1 | `soundEnabled` 去 `.volatile()`，行尾补 `// 这里本该有 .volatile()` | RC=1（不被注释骗过，字段名正确） | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 soundEnabled 缺 `.volatile()`，宿主不把它投影进表单 `` |
| 翻命中2.2 | cost-panel 的 `apiKey` 拆成 `z` / `.string()` / `.role('secret')` 三行 + `apply` 体加真凭据出境 | RC=1（拆行不静默失效） | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口 `` |
| 翻命中2.3① | `defaultWidth` 改六行链、`.volatile()` 在续行（合法） | RC=0 | 0 | `` (无输出) `` |
| 翻命中2.3② | 同上，另去掉相邻字段 `birthday` 的 `.volatile()` | RC=1（消息指向 `birthday`） | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单 `` |
| 翻命中2.3③ | 镜像：`defaultWidth` 去 `.volatile()`、`birthday` 保留 | RC=1（消息指向 `defaultWidth`） | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 defaultWidth 缺 `.volatile()`，宿主不把它投影进表单 `` |
| 附-解构 | 模块层 `const { refreshMs: probeMs } = readConfigValues(cfg)` | RC=1（负例复验第 2 段） | 1 | `` packages/dsh-cost-panel/src/index.ts:121: R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取） `` |
| 附-行尾注释 | 模块层 `const probeWithComment = readConfigValues(cfg) // 现取一次` | RC=1（注释已剥） | 1 | `` packages/dsh-cost-panel/src/index.ts:121: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） `` |
| 附-对象字段 | `apply` 体内 `probeHolder.values = readConfigValues(cfg)` | RC=1 | 1 | `` packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） `` |
| 附-别名捕获 | `apply` 体内 `const values = readConfigValues(cfg)` + `const readRefresh = (): number => values.refreshMs` + `ctx.on('probe', readRefresh)` | RC=0（**收窄面**：别名后再注册判不到，登记 §12.2） | 0 | `` (无输出) `` |

矩阵共 35 例。全部还原后独立复跑：`node scripts/check-repo.mjs config` RC=0、`node scripts/check-git.mjs` RC=0。

## 3 收窄说明（明确宣布判不动的面）

| 判不动的面 | 本轮实测证据 | 登记处 |
| --- | --- | --- |
| CFG-2 辅助函数包装的字段（N6）：`birthday: formField(z.string().default(''))` + `const formField = (s) => s.volatile()` | §2 的 N6 行 RC=0（fix-4 前 0、后仍 0；整条字段既不进 schema 字段表，也不在 `consts` 里——`formField` 初始化语句不含 `z.`） | `docs/todo/20261026-规范落地差距.md` §12.2「`R-1-HS-CFG-2` 的包装字段」 |
| CFG-3 跨函数 / 别名捕获：快照先赋给别名函数、再注册到 `ctx.on`，或经参数传给另一函数后注册 | §2 的「附-别名捕获」行 RC=0；同函数的直接捕获（N4）RC=1 | §12.2「`R-1-HS-CFG-3` 的常驻闭包捕获面（fix-4 收窄后残留）」 |

判不动的原因：这两面都要判「某个绑定流到哪」，静态正则在「包装函数 / 高阶工厂 / 内联箭头 / 参数传递」之间摇摆会同时制造误报与漏判（N6 在本轮之前正是「误报换漏判、两个方向都不对」）。按硬性纪律取**收窄**：把判定面压到可判的形态（CFG-2 只认 `z.` 直链与同文件 schema 常量；CFG-3 只认同一函数体内的直接捕获），差额逐条登记，不再换第三种猜法。

其余未覆盖面（CFG-6 间接出境、CFG-2 变量键写入、CFG-4 单一常量、CFG-5 组合入口）本轮未动，原因仍按 §12.2 各行；CFG-5 的组合入口按硬约束保持现状不判。

## 4 门禁输出、git diff 与提交

```
$ pnpm check:all      # 提交前跑一次；提交后复跑读数相同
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

$ node scripts/check-git.mjs        # 提交前
check:git通过（最近提交「docs(standards-enforcement): 补登判据误判方向与整改提交」）   RC=0

$ node scripts/check-git.mjs        # 提交后
check:git通过（最近提交「fix(standards-enforcement): 波次 2 判据按复检整改（CFG-2/3/6）」）   RC=0

$ git show --stat --format='' HEAD
 .../20261129-standards-enforcement/inventory.md    |   8 +-
 docs/standards/1-host-配置与设置.md                |   2 +-
 docs/todo/20261026-规范落地差距.md               |  21 +-
 docs/门禁规范.md                                   |   4 +-
 scripts/check-repo.mjs                             | 231 ++++++++++++++++++---
 5 files changed, 224 insertions(+), 42 deletions(-)

$ git diff --stat      # 收尾：空
$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-4.md
```

- commit：`b0318ea4b4379270c7febc88904b6cb7e9c203b7` — `fix(standards-enforcement): 波次 2 判据按复检整改（CFG-2/3/6）`
- `git diff` 为空（工作树干净，仅三份未跟踪的 spec 回执）；`packages/**` 零改动；未推送。
- 负例复验比对（脚本逐段对照当次输出）：CFG-2 / CFG-3（3 段）/ CFG-5（2 段）/ CFG-6 / GIT-2 共 8 组消息段全部 `OK`（逐字相同），无旧版消息残留。
