STATUS: DONE
FIX: 5
RC: 0

# CFG-2 / CFG-3 / CFG-6 判定改走 AST（作用域与寿命真判）· fix-5

## 0 落点、方法与边界

- 基准：HEAD `b0318ea4`；工作区 = 本 worktree `auto-cc3168e4`，唯一提交者。
- 方法：**每一例都改真实仓库文件 → 跑该条判据 → 抄当次输出 → 还原原文**。85 例由同一脚本一次跑完，逐例断言「锚点恰好命中 1 次」才动手；跑完逐例用 `git status --porcelain -- <文件>` 断言无残留。§3 的「实际消息原文」列是当次输出的逐字记录。
- 提交：`18715307`（8 文件），pre-commit 全量门禁正常通过（未用 `--no-verify`）；未推送远端。
- 边界：`packages/**` 零改动（临时注入全部还原）；CFG-5 的组合入口按硬约束保持不判；CFG-4 / -5 的判定代码零改动；`.githooks/**` 零改动。

## 1 新层设计

**模块**：`scripts/lib/cfg-ast.mjs`（1024 行）。依赖面只有 `typescript`——不 import 本仓其它模块、不反向依赖任何 `check-*.mjs`，也不拼消息、不读环境变量、不落盘（分层方向：`repo.mjs` ← `cfg-ast.mjs` ← `check-repo.mjs`）。

**解析**：`parseFile(file, text)` 用 `ts.createSourceFile(file, text, ts.ScriptTarget.ES2022, true, kind)` 解析（`target` 取仓库 `tsconfig.base.json` 的 ES2022；`kind` 按扩展名：`.tsx` → TSX、其余 TS；`setParentNodes=true`，判定全部沿父链上行）。**不建 Program、不做类型检查**，故跨文件符号不解析，同一文件内的变量初始化、函数返回与包装函数的实参代入可解析。

**对外接口**（6 个导出，全部返回结构化数据，消息由段层拼装）：

| 导出 | 产物 | 用途 |
| --- | --- | --- |
| `parseFile(file, text)` | `{ ok: true, sourceFile }` 或 `{ ok: false, file, line, message }` | 解析与失败结构化 |
| `buildSchemaModel(sourceFile)` | `Config` 的 schema 节点树（键树 + 每节点的 volatile 覆盖标记） | CFG-2 的路径下钻 |
| `resolveWritePath(model, path)` | `covered` / `missing(leaf)` / `unresolved` | CFG-2 的叶子字段与祖先覆盖判定 |
| `settingsWriteTargets(sourceFile)` | `[{ path, line }]` | CFG-2 的写入口全字面量路径 |
| `snapshotHits(sourceFile)` | `[{ file, line, clause, kind }]`，`kind` ∈ `module-binding` / `module-destructure` / `captured` | CFG-3 的寿命命中 |
| `secretEgressHits(sourceFile, secretNames)` | `[{ file, line, clause, kind, target }]` | CFG-6 的出海口命中 |

**解析失败策略**：不静默放行。段层为受影响条款各报一条 `AST 解析失败，判定无法执行：<诊断>`（`check-repo.mjs` 的 `addParseFailure`，`:734`）；同一文件在一次运行内只解析一次（`parseOnce` 缓存，`:751` 起）。实测见 §3 的「解析失败」行：语法错误注入后 CFG-3 与 CFG-6 各报 1 条、RC=1。

**依赖变更**：根 `package.json:26` 的 `devDependencies` 加 `"typescript": "5.7.2"`（workspace 里已有同版本，未引新版本）。`pnpm install` 后 `git show --numstat HEAD -- pnpm-lock.yaml` = `3 0`：仅 importer 段新增三行（`typescript:` / `specifier: 5.7.2` / `version: 5.7.2`，见 `pnpm-lock.yaml:26-28`），无其它行改动。

## 2 三处改法（改前 → 改后 → 代码位置）

### 2.1 CFG-3：从「按缩进猜寿命」改成「按作用域与闭包算寿命」

- **改前**：文本行正则 + 缩进层级。`SNAPSHOT_BINDING` / `SNAPSHOT_DESTRUCTURE` / `SNAPSHOT_GETTER` 在整条语句上匹配，`bindingScopeEnd()` 以「缩进变浅」为块尾，`statementEnd()` 的 `MAX_FOLD = 12` 折叠窗口决定注册语句能看多长；`.effect(` 与 `ctx.on` 同列常驻注册；捕获按整词匹配，不解析同名遮蔽。两个方向同时错：`ctx.effect` 回调里的当次读取被判红（P20）、同名遮蔽被判红（P22）；`setInterval` / `setTimeout` 捕获（P42 / P43）、函数体内解构（P26）、跨 12 行注册（P44）与别名中转（P24）判不到。
- **改后**：语法树上的**寿命分析**。
  1. 读值调用沿表达式续行上溯到真正的落点（`locateCallSite`）：右值是函数时这次调用在函数体内、不算存下快照（模块层惰性 getter 合法，N3 / P3）；落在变量声明上是绑定，落在成员赋值上是对象字段，落在实参 / 返回上按当次消费处理（P17 / P18 / P19）。
  2. 绑定分档（`containerOf`）：模块层、构造期（类属性初始化器与构造器体）、函数体。前两档报；函数体档做捕获分析。模块层解构单列 `module-destructure` 消息。
  3. 捕获分析（`isCaptured`）：在绑定所在函数内用词法作用域解析找出**确实解析到该声明**的引用（`findReferences` + `resolvesTo` + `declarationsInScope`，同名遮蔽因此不再误判），只看比绑定所在函数更深的引用，再沿闭包链问「这个闭包被谁拿走」（`escapesToDeferred`）。逃逸分析（`createEscapeAnalyzer`）覆盖直接注册、变量别名、对象 / 数组容器、函数返回、调用结果与实参传递，故「两级高阶函数返回的闭包再注册」也能算到。
  4. 长寿命注册名单 = `on` / `once` / `addEventListener` / `subscribe` / `setInterval` / `setTimeout` / `setImmediate` / `requestAnimationFrame` / `queueMicrotask` / `then` / `catch` / `finally`，**不含 `effect`**：cordis 的 `ctx.effect(cb)` 当场执行回调一次并收集 disposer，回调内读快照属当次消费；但 effect 回调里再嵌 `setInterval` / 内层 `ctx.on` 时，引用所在的闭包链仍会命中。
- **代码**：`scripts/lib/cfg-ast.mjs` 的 `snapshotHits`:570、`classifySnapshotCall`:598、`locateCallSite`:636、`bindingTargets`:692、`isCaptured`:710、`escapesToDeferred`:730、`createEscapeAnalyzer`:746、`isDeferredRegistrarCall`:847、`resolvesTo`:912、`declarationsInScope`:940；段层 `scripts/check-repo.mjs:817`，消息表 `SNAPSHOT_MESSAGES`:718。

### 2.2 CFG-6：从「同行共现」改成「出海口调用的实参子树」

- **改前**：逐行剥字符串正文，再判「凭据字段标识符 + 出海口标记同行共现」。sink 与插值分行即判不到（P34 / P45 / P50）。
- **改后**：语法树上先认**出海口**——`logger.*` / `console.*` 成员调用、`JSON.stringify`、`writeFile*` / `appendFile*` / `createWriteStream` / `writeTextFile`，以及错误信封的 `detail` / `message` 属性——再在它们的实参 / 值子树里找凭据字段标识符。跨行、模板插值、三元分支、嵌套调用都在同一棵子树内；字符串与模板的**字面量正文**不是标识符节点，正文提到字段名仍不算取用（`'apiKey 未配置…'` 不报）。
- **代码**：`secretEgressHits`:491、`isSinkCall`:525、`referencesIdentifier`:536；段层 `check-repo.mjs:821`。

### 2.3 CFG-2：从「路径首段 + 正则键」改成「schema 树走到底判叶子」

- **改前**：正则收 `commit(` / `commitPath(` 的字面量键，`commitPath` 只取**路径首段**当写入目标，报 `commitPath(['providers','deepseek','warnThreshold'])` 时消息指向 `providers`（P5 指错字段）；反引号键 `` commit(`birthday`, v) `` 不收（P49）；包装字段整条不进字段表（N6 判不动）。
- **改后**：语法树收**全字面量路径**（`commit('<字段>')`、`commitPath([…])` 的完整数组、`commit({ 键: 值 })` 的键与简写键、无插值模板字面量键），变量键 / 路径常量不收（解析不到就不判，不按首段猜）。路径在 schema 树里逐段下钻（`resolveWritePath`）：沿途任一级整节点 `.volatile()` → 已覆盖；走到叶子且无人标 volatile → 命中，消息用**叶子名**；路径含 schema 里不存在的键 → 判不了、不报。schema 树支持同文件常量、返回 `z.object` 的辅助函数与**参数代入**（`formField(z.string().default(''))` 代入后是 `schema.volatile()` → 已覆盖；包装恒等则命中），辅助函数包装的两个方向都判对。
- **代码**：`resolveSchemaExpression`:273、`resolveSchemaCall`:304、`resolveSchemaIdentifier`:315、`buildObjectSchema`:338、`buildSchemaModel`:358、`resolveWritePath`:377、`settingsWriteTargets`:411、`writePaths`:448；段层 `check-repo.mjs:770`（CFG-2 循环）与 `:788`（写入路径判定）。

## 3 完整实测矩阵

命令：CFG-2 / CFG-3 / CFG-6 / CFG-5 各行用 `node scripts/check-repo.mjs config`；GIT-2 各行用 `node scripts/check-git.mjs`。「实际 RC」列是该命令的退出码；「实际消息原文」列是当次输出逐字（多处条目 + 摘要行用 `<br>` 连写），RC=0 时抄的是通过行。基线（仓库现状、未注入）：RC=0，`check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`。

### CFG-2

| # | 注入写法 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- |
| N1 | commitPath(CORNER_PATH, next) → commitPath(['defaultPosition','corner'], next) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| N2 | open-design schema 增 draft 字段（设置卡现存 commit({ rawConfig: draft, enabled: true })） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| N6 | birthday: formField(z.string().default('')) + const formField = (schema) => schema.volatile() | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| N6-novolatile | 同 N6，包装函数改成恒等（不加 .volatile()） | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P5 | cost 卡 commit('refreshMs', n) → commitPath(['providers','deepseek','warnThreshold'], n) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P5-message | cost 卡 → commitPath(['providers','deepseek','apiKey'], n)（叶子非 volatile，消息应指 apiKey 不是 providers） | 1 | 1 | `` packages/dsh-cost-panel/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 apiKey 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P49 | commit(`birthday`, v) + schema birthday 去 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P8 | commitPath(['defaultPosition','corner'], next) + defaultPositionSchema 去 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P2 | commitPath(['defaultPosition','corner','x'], next) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P4 | commitPath(['__hostInternal','x'], next) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P10 | commit({ defaultPosition: { corner: 'top-left' }, visible: true }) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P11 | commit({ defaultPosition: { x: 1, y: 2 } })（值里是 schema 内非 volatile 子键） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P46 | commitPath(\n ['defaultPosition','corner'],\n next,\n)（多行数组） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P47 | commitPath(['birthday'], next) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P48 | commitPath(['birthday'], next) + birthday 去 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P3 | commitPath(['defaultWidth','nope'], next)（第 2 段 schema 不存在） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P7 | commitPath([`birthday`], next) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| 原①合法 | probeInternalSwitch: z.boolean().default(false) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| 原①违规 | birthday 去 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| 2.1 | soundEnabled 去 .volatile() + 行尾补 // 这里本该有 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 soundEnabled 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| 2.3① | defaultWidth 改六行链、.volatile() 在续行（合法） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| 2.3② | 同① + birthday 去 .volatile() | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| 2.3③ | 镜像：defaultWidth 六行链去 .volatile()、birthday 保留 | 1 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 defaultWidth 缺 `.volatile()`，宿主不把它投影进表单<br>check:repo失败（1 处） `` |
| P9 | open-design commit({ rawConfig: normalize(draft), enabled: isEnabled(state) }) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P12 | commit({ ...draft, enabled: true }) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P13 | commit({ ...draft }) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P14 | commit({ birthday })（简写键） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P15 | commit({ rawConfig: draft, enabled: true }) 折行写法 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |

### CFG-3

| # | 注入写法 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- |
| N3 | cost 模块层 const probeGet = (cfg: Config): ConfigValues => readConfigValues(cfg) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| N4 | apply 体内 const probeValues = … + ctx.on 回调读 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| ③合法 | apply 体内 const values = readConfigValues(cfg) + 当次读一个字段 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| ③违规A | 模块层 const probeSnapshot = readConfigValues({} as Config) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:29: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| ③违规B | apply 体内 ctx.probeValues = readConfigValues(cfg) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 附-解构 | 模块层 const { refreshMs: probeMs } = readConfigValues(cfg) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:29: R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 附-行尾注释 | 模块层 const probeWithComment = readConfigValues(cfg) // 现取一次 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:29: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 附-对象字段 | apply 体内 probeHolder.values = readConfigValues(cfg) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P20 | apply: const values = … + ctx.effect 回调内当次读一次 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P21 | ctx.effect 回调内现取（非外层捕获） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P22 | 外层当次读 + ctx.on 内层重新现取同名（遮蔽） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P23 | apply: const values = … + ctx.on('cost-panel:values', () => {})（注册语句里的同名字符串） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P26 | apply: const { refreshMs } = readConfigValues(cfg) + ctx.on 回调读 refreshMs | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P42 | apply: const values = … + setInterval(() => { void values.refreshMs }, 60_000) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P43 | apply: 同上换 setTimeout(…, 1_000) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P44 | ctx.on 注册语句跨 15 行，绑定名在注册语句第 15 行 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P24 | 别名中转：const readRefresh = () => values.refreshMs 再 ctx.on('probe', readRefresh) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P27 | ctx.once 回调读快照 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P28 | 现取当次读 + 无关 store.subscribe(onStoreChange) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P40 | 模块层 const probeEnabled = readConfigValues(cfg).providers.filter((row) => row.enabled) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:29: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P41 | 函数体内同表达式 + ctx.on 捕获 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| P17 | 现取后返回给调用方：const readNow = () => { const values = …; return values } | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P18 | 现取后传给另一个函数：registerHandlers(values) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P19 | 现取后只读一个字段当次用：const ms: number = values.refreshMs | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| 新-for | for 循环里注册监听：绑定在循环外、ctx.on 在循环体内 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 新-class | 类方法里绑定快照并被 ctx.on 捕获 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:31: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 新-then | Promise.then 回调里读快照 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 新-两层高阶 | 注册函数经两层高阶函数才传给 ctx.on：makeHandler() 返回的闭包读快照 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 新-effect嵌套 | ctx.effect 里嵌套 setInterval 读快照 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取）<br>check:repo失败（1 处） `` |
| 解析失败 | apply 体内注入语法错误 const broken = ( | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:171: R-1-HS-CFG-3: AST 解析失败，判定无法执行：Identifier expected. 'const' is a reserved word that cannot be used here.<br>packages/dsh-cost-panel/src/index.ts:171: R-1-HS-CFG-6: AST 解析失败，判定无法执行：Identifier expected. 'const' is a reserved word that cannot be used here.<br>check:repo失败（2 处） `` |

### CFG-6

| # | 注入写法 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- |
| N5 | apply: ctx.logger.info(`key=${cfg.providers.deepseek.apiKey}`) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| ②合法 | ctx.logger.warn('apiKey 未配置，已降级为 auto 发现') | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| ②违规 | ctx.logger.info('probe', cfg.providers.deepseek.apiKey) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| 2.2 | apiKey 拆成 z / .string() / .role('secret') 三行 + apply 真凭据出境 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P31 | ctx.logger.info(`k=${`${cfg.providers.deepseek.apiKey}`}`)（嵌套模板插值） | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P32 | ctx.logger.info(`k=${String(cfg.providers.deepseek.apiKey)}`) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P33 | ctx.logger.info(`apiKey 未配置 ${name}`)（正文提到字段名） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P34 | 分行：ctx.logger.info(\n `key=${cfg.providers.deepseek.apiKey}`\n) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P35 | ctx.logger.info(`k=${flag ? 'on' : 'off'} key=${cfg.providers.deepseek.apiKey}`) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P36 | const probeNote = 'it\'s { apiKey }' + ctx.logger.info(probeNote) | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P37 | ctx.logger.info(`k=${'apiKey'}`)（插值里是名字面量） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P29 | ctx.logger.info(`refreshMs=${cfg.schedule.refreshMs}`)（非凭据字段插值） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P30 | ctx.logger.info(`k=${`x`}`)（插值里是字面量） | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| P45 | 多行错误信封：{ error: { detail:\n cfg.providers.deepseek.apiKey } } | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:165: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |
| P50 | 分行实参：ctx.logger.info(\n 'probe',\n `key=${…apiKey}`,\n) | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口<br>check:repo失败（1 处） `` |

### CFG-5

| # | 注入写法 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- |
| ④合法 | apply 体内 const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs 作兜底 | 0 | 0 | `` check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1）） `` |
| ④违规A | apply 体内 const probeDefault = defaultConfig.refreshMs | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析）<br>check:repo失败（1 处） `` |
| ④违规B | apply 体内 const probeSpread = { ...defaultConfig } | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析）<br>check:repo失败（1 处） `` |
| ④违规C | const probeMs = readConfigValues(cfg).refreshMs ?? 60000（单行回退） | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量<br>check:repo失败（1 处） `` |
| ④违规D | 同 C 折行：下一条语句写 .refreshMs ?? 60000 | 1 | 1 | `` packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量<br>check:repo失败（1 处） `` |

### GIT-2

| # | 注入写法 | 期望 RC | 实际 RC | 实际消息原文（逐字） |
| --- | --- | --- | --- | --- |
| ⑤原样 | prepare = git config core.hooksPath .githooks \|\| true | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤引号 | prepare = git config core.hooksPath ".githooks" \|\| true | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤-C | prepare = git -C . config core.hooksPath .githooks | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤key=value | prepare = git config core.hooksPath=.githooks | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤--local | prepare = git config --local core.hooksPath .githooks | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤./ | prepare = git config core.hooksPath ./.githooks | 0 | 0 | `` check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」） `` |
| ⑤违规 | prepare = echo no-hooks | 1 | 1 | `` package.json: R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`）<br>check:git失败（1 处） `` |

## 4 文档改动逐条

| # | 文件:行 | 改前 | 改后 |
| --- | --- | --- | --- |
| 1 | `docs/门禁规范.md:23` | CFG-2 判据写「`commitPath(['<字段>', …])` 的**路径首段**」；CFG-3 把 `ctx.effect(…)` 与 `ctx.on` 同列「常驻注册」；缺口清单含「辅助函数包装的字段」；误报面清单没有 `ctx.effect` / 同名遮蔽 | 按本轮实测重写：CFG-2 写「写入路径在 schema 树里走到底，按叶子字段与沿途 `.volatile()` 覆盖判」；CFG-3 写长寿命回调名单（含定时器 / Promise，**不含 `ctx.effect`**）、别名与高阶中转、任意行距；CFG-6 写「出海口调用的实参」；缺口清单删掉包装字段；误报面补 `ctx.effect` 当次读取与同名遮蔽 |
| 2 | `docs/门禁规范.md:36`（新增段） | 无（只有归属表） | 新增「`scripts/` 判定层的语法树通道」：模块 `scripts/lib/cfg-ast.mjs`、为什么用 AST（绑定与寿命）、边界（`createSourceFile`、不建 Program、只解析同文件）、解析失败如何报（`AST 解析失败，判定无法执行：<诊断>`） |
| 3 | `docs/todo/20261026-规范落地差距.md:191` | 标题「… + fix-3 / fix-4 整改」 | 「… + fix-3 / fix-4 / fix-5 整改」 |
| 4 | 同上 `:194` | 「整改的判据在 `check-repo.mjs` 的 `config` 段与 `check-git.mjs`」 | 补「（CFG-2 / -3 / -6 经 `scripts/lib/cfg-ast.mjs` 的语法树判定）」 |
| 5 | 同上 `:196` | 「两轮整改的逐例读数」 | 「三轮整改的逐例读数」 |
| 6 | 同上 `:202`（CFG-3 行） | 口径写「被常驻注册（`ctx.on(…)` / `ctx.effect(…)` / 事件订阅）捕获」 | 口径改写为寿命分析（模块层 / 构造期 / 函数体捕获 + 别名与高阶中转 + 定时器 / Promise + `ctx.effect` 当次执行）；回归列补 fix-5 的 P20 / P22 / P26 / P42 / P43 / P44 / P24 读数 |
| 7 | 同上 `:209` | 「顺带修掉六处…」+ fix-3 / fix-4 明细 | 「顺带修掉十五处…」；fix-4 的包装字段项改成「fix-5 起按实参代入解析」；补 fix-5 的九处漏判与两处误判朝向 |
| 8 | 同上 `:216`（CFG-2 漏标面） | 「路径首段」；缺口含「辅助函数包装的字段」 | 改成「完整字面量数组 + schema 树走到底（含包装函数实参代入）」；缺口删掉包装字段，保留变量键 / 路径常量 / 自动派生表单 |
| 9 | 同上 `:217`（旧「CFG-2 的包装字段」行） | 「判不动：包装形态字段缺标可逃逸」 | **删除**：AST 已按实参代入判包装函数（合法包装 0、包装恒等 1，§3 的 N6 / N6-novolatile） |
| 10 | 同上 `:217`（现「CFG-2 的反向面」行） | 以「本轮删除了原来的反向代理」叙述，未点明旧代理当时的判别式 | 改为「判据没有反向代理」并写明旧判别式是「字段名是否在 `src/client/**` 出现过」，与「进程级常量」无关 |
| 11 | 同上 `:218`（CFG-3 行） | 「fix-4 已判同一函数体内直接捕获；别名 / 跨函数传递报 0」 | 改为「fix-5 已覆盖解构 / 定时器 / 别名 / 两级高阶 / 任意行距」；仍判不动收窄为两条：快照经参数传给另一函数后注册、`ctx.effect` 返回的 disposer 闭包 |
| 12 | 同上 `:222`（CFG-6 行） | 「判据只认字段标识符与出海口标记同行共现」 | 改为「按出海口调用的实参子树判：分行 / 模板插值 / 三元 / 嵌套都判中（P34 / P45 / P50 由 0 翻 1）」；仍判不动收窄为跨函数别名与结构化拼装 |
| 13 | `.kiro/specs/20261129-standards-enforcement/inventory.md:148` | 「`commitPath(['<字段>', …])` 的**路径首段**」；缺口含辅助函数包装 | 改成「完整字面量数组（schema 树走到底，消息报叶子名）+ 无插值模板字面量键 + 包装函数实参代入」；缺口删掉包装字段 |
| 14 | 同上 `:149` | 「函数体内绑定只在被 `ctx.on(…)` / `ctx.effect(…)` / 事件订阅常驻闭包捕获时报」 | 改正「`ctx.effect` 回调当场执行一次、不算长寿命复用（P20 1 → 0）」，补齐同名遮蔽（P22 1 → 0）与定时器 / 解构 / 长语句 / 别名（P26 / P42 / P43 / P44 / P24 0 → 1） |
| 15 | 同上 `:152` | 「`role('secret')` 字段与日志 / 信封 / 落盘标记同行共现」 | 补 fix-5：按出海口调用的实参子树判，分行 / 多行信封 / 多行实参由 0 翻 1；间接出境面仍按 §12.2 |
| 16 | `docs/standards/1-host-配置与设置.md:70` | 负例复验日期 `2026-11-29` | `2026-11-30`（本回重跑，消息逐字一致） |

**负例复验的逐字核对**：CFG-2（`:30`）、CFG-3（`:40`，三段）、CFG-6（`:70`）三行与当次输出逐字相同，未改消息段——CFG-3 的三段分别取自 §3 的「③违规A」「附-解构」「N4」三行，CFG-2 取自「原①违规」，CFG-6 取自「N5」。抄法按 `docs/规范维护.md` §1.4-4：自封装脚本抄 `<条款编号>: <消息>`，不含位置列。

## 5 仍判不动的面

| # | 形态 | 为什么 AST 也判不了 | 登记处 |
| --- | --- | --- | --- |
| 1 | CFG-2 进程级常量误标 volatile（反向面） | 缺「进程级常量」的静态真源：AST 能看到字段声明与 volatile 链，但看不到「这个键不进表单」；需要 `cordis.patch.yml` 的 `config:` 键集与表单字段清单的差集 | `docs/todo/…§12.2` 的「`R-1-HS-CFG-2` 的反向面」 |
| 2 | CFG-2 变量键 / 路径常量写入（`commit(field, next)`、`commitPath(CORNER_PATH, …)`、`commitPath([kind, 'enabled'], …)`） | 路径段是变量，静态解析不到字面量字段；按首段或按名字猜会同时制造误报与漏判，故收窄为「解析不到就不判」 | 同上「`R-1-HS-CFG-2` 的漏标面」 |
| 3 | CFG-2 宿主自动派生表单里的字段漏标 | 没有「表单字段清单」的静态真源；合法 volatile 字段可以完全不出现于 client，client 出现字段名也不构成证据 | 同上「`R-1-HS-CFG-2` 的漏标面」 |
| 4 | CFG-3 快照作为实参传给另一函数、由该函数注册（`registerHandlers(values)`） | 需要跨函数数据流（值流到哪个参数、那个函数把它交给谁）；且条款把「作为实参传给另一个函数」算本次调用内消费，静态上无法区分「当次消费」与「被长期持有」 | 同上「`R-1-HS-CFG-3` 的跨函数捕获面」 |
| 5 | CFG-3 `ctx.effect` 回调返回的 disposer 闭包读快照 | 闭包何时执行由宿主卸载时机决定；当前按「effect 回调当次执行」处理，回调内直接读合法，返回的闭包不追 | 同上「`R-1-HS-CFG-3` 的跨函数捕获面」 |
| 6 | CFG-3 正向面（该用而未用 `readConfigValues()`） | 判据只判「结果被缓存为长寿命绑定」；仓内只有 cost-panel 经该入口读值，其它包无从比对 | 同上「`R-1-HS-CFG-3` 的正向面」 |
| 7 | CFG-6 跨函数别名（先赋局部变量再打日志）与结构化拼装（对象整体 `JSON.stringify`） | 需要跨语句 / 跨函数的数据流；结构化拼装后字段名已不在被序列化的表达式里 | 同上「`R-1-HS-CFG-6` 的间接出境面」 |

本轮未动、仍按原登记的：CFG-4 的单一常量面、CFG-5 的组合入口套用（`§12.2` 对应两行）。

## 6 门禁输出、git 状态与提交

```
$ pnpm check:all      # 提交前跑；pre-commit 内又跑一次，读数相同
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
check:git通过（最近提交「fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）」）   RC=0

$ git diff --stat
（空）

$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-4.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-4.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-5.md

$ git -c core.quotePath=false show --stat --format='%H %s' HEAD
187153075c579db07c42eea9ee5c9cce7b995f16 fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）

 .../20261129-standards-enforcement/inventory.md    |    6 +-
 docs/standards/1-host-配置与设置.md                |    2 +-
 docs/todo/20261026-规范落地差距.md               |   19 +-
 docs/门禁规范.md                                   |    4 +-
 package.json                                       |    1 +
 pnpm-lock.yaml                                     |    3 +
 scripts/check-repo.mjs                             |  377 ++-----
 scripts/lib/cfg-ast.mjs                            | 1024 ++++++++++++++++++++
 8 files changed, 1129 insertions(+), 307 deletions(-)

```

- commit：`187153075c579db07c42eea9ee5c9cce7b995f16` — `fix(standards-enforcement): CFG-2/3/6 判定改走 AST（作用域与寿命真判）`；pre-commit 未用 `--no-verify`；未推送。
- `git diff` 为空（工作树干净，仅五份未跟踪的 spec 回执：fix-3 / fix-4 / recheck-3 / recheck-4 / fix-5）；`packages/**` 零改动。
- lockfile 实际 diff：`pnpm-lock.yaml` 3 行新增（importer 段的 `typescript:` / `specifier` / `version`），无重写。
