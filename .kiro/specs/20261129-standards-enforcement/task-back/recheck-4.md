STATUS: BLOCKED
RECHECK: 4
RC: 0

# 波次 2 判据整改·定向复检回执（recheck-4）

> 基准：HEAD `b0318ea4`（fix-4 判据提交）；工作区 = 本 worktree `auto-cc3168e4`。
> 方法：**每一例都改真实仓库文件 → 跑判据 → 抄当次输出 → `git checkout -- <文件>` 还原**（脚本驱动，逐例断言「锚点恰好出现 1 次」才动手，跑完必还原）。全部结论来自本人自跑。
> 旧判据对照：`b0318ea4^:scripts/check-repo.mjs`（= fix-3）与 `96d890c7^:scripts/check-repo.mjs`（= 整改前）落到 `/tmp/recheck4/` 下跑同一注入（cwd 仍在仓根，`REPO_ROOT = cwd`，行为等价）。
> 基线：`node scripts/check-repo.mjs config` RC=0、`node scripts/check-git.mjs` RC=0。收尾 `git diff` 为空、`git status` 只余三份未跟踪回执。
> 不采信 `fix-4.md` 的任何结论：§1 的 6 例是按要求重做，§3 的 33 例全部自造注入。

## 0 结论

| 项 | 结论 | 一句话 |
| --- | --- | --- |
| ① N1–N6 六例 | **通过（6/6 与期望一致）** | 修的三例（N1/N2/N3）用 fix-3 判据复跑确实为 1→0，补的两例（N4/N5）0→1，收窄的 N6 两侧都为 0 |
| ② 原五例 + 三处翻命中 + CFG-3 三附例 | **通过（全部逐例复现）** | 5 对合法/违规、7 种 `prepare`、翻命中 2.1/2.2/2.3① ② ③、附-解构/行尾注释/对象字段，RC 与消息字段名全对 |
| ③ 新误报 / 新漏判 | **不通过（阻塞）** | 新增 **2 个误报**（`ctx.effect` 当次读被判红、同名遮蔽被判红）；同一改动下 **`setInterval`/`setTimeout` 长期复用反而不判**——方向正好相反；另 3 处漏判面（函数体内解构捕获、注册语句折行 > 12 行、嵌套/分行模板）未登记 |
| ④ 文档与登记 | **不通过** | 「清零 / 为 0」类表述本轮已清干净（上一轮 P1 项确已改）；但 `docs/门禁规范.md:23` 与 `inventory.md:149` 把 `ctx.effect` 写成「常驻注册」——被本回实测证伪；CFG-3 缺口列表窄于实测，§12.2 三处未登记 |

**最终判断：仍需整改。** 判据在 CFG-3 上把「调用当次就执行一次的注册」当成长寿命、把真正的长寿命（定时器）漏在外面，两个方向同时错，与上一轮 N3/N4 同类。

---

## 1 N1–N6 六例实测（逐字）

命令统一 `node scripts/check-repo.mjs config`；RC=0 的例输出为通过行，RC=1 的例输出为违规行 + 汇总行。

| # | 注入（真实文件临时改动） | 期望 | 实际 RC | 实际消息原文（逐字，含 `<文件>:<行>` 前缀） | fix-3 判据同注入 |
| --- | --- | --- | --- | --- | --- |
| N1 | 设置卡：`commitPath(CORNER_PATH, next)` → `commitPath(['defaultPosition', 'corner'], next)` | 0 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` | 1（`…config.ts: R-1-HS-CFG-2: 设置卡写入字段 corner 缺 \`.volatile()\`，宿主不把它投影进表单`） |
| N2 | open-design schema 加 `draft: z.string().default('')`，卡内现存 `commit({ rawConfig: draft, enabled: true })` | 0 | **0** | 同上通过行 | 1（`…config.ts: R-1-HS-CFG-2: 设置卡写入字段 draft 缺 \`.volatile()\`，宿主不把它投影进表单`） |
| N3 | cost-panel 模块层：`const probeGet = (cfg: Config): ConfigValues => readConfigValues(cfg)` | 0 | **0** | 同上通过行 | 1（`…index.ts:152: R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）`） |
| N4 | cost-panel `apply` 体内：`const values = readConfigValues(cfg)` + `ctx.on('probe', () => { void values.refreshMs })` | 1 | **1** | `packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` / `check:repo失败（1 处）` | 0 |
| N5 | cost-panel `apply` 体内：`` ctx.logger.info(`key=${cfg.providers.deepseek.apiKey}`) `` | 1 | **1** | `packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` / `check:repo失败（1 处）` | 0 |
| N6 | `birthday: formField(z.string().default(''))` + `const formField = (s) => s.volatile()` | 0 | **0** | 同上通过行 | 0（无人管；整改前 `96d890c7^` 判据同注入 = 1，即 recheck-3 记的「当时是误报」属实） |

**6/6 与期望一致。** 另附两点：

- 六例的注入都不是空转：N1/N2/N3 用 fix-3 判据跑出 1（证明注入确实改到了判定面），N4/N5 用 fix-3 跑出 0（证明是本轮新增的判定力）。
- 行号与 `fix-4.md` 记的 `:155` 不同（本回是 `:163`），原因是注入插在 `const getConfig = …` 之后、而 fix-4 插在别处；**消息文本逐字相同**，不影响判定。

---

## 2 回归（原五例 / 三处翻命中 / CFG-3 三附例）

### 2.1 原五对（合法 → 0 / 违规 → 1）

| # | 注入 | 期望 | 实际 RC | 消息原文（违规例） |
| --- | --- | --- | --- | --- |
| ①-合法 | `probeInternalSwitch: z.boolean().default(false),` | 0 | 0 | —（通过行） |
| ①-违规 | `birthday` 去 `.volatile()` | 1 | 1 | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`，宿主不把它投影进表单` |
| ②-合法 | `ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` | 0 | 0 | — |
| ②-违规 | `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | 1 | 1 | `…index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |
| ③-合法 | `apply` 体内 `const values = readConfigValues(cfg)` | 0 | 0 | — |
| ③-违规A | 模块层 `const probeSnapshot = readConfigValues({} as Config)` | 1 | 1 | `…index.ts:152: R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` |
| ③-违规B | `apply` 体内 `ctx.probeValues = readConfigValues(cfg)` | 1 | 1 | `…index.ts:163: R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` |
| ④-合法 | `const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs 作兜底` | 0 | 0 | — |
| ④-违规A | `const probeDefault = defaultConfig.refreshMs` | 1 | 1 | `…index.ts:163: R-1-HS-CFG-5: \`defaultConfig\` 被当作默认值直接取用（未流入 schema 解析）` |
| ④-违规B | `const probeSpread = { ...defaultConfig }` | 1 | 1 | 同 A |
| ④-违规C | `const probeMs = readConfigValues(cfg).refreshMs ?? 60000` | 1 | 1 | `…index.ts:163: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量` |
| ④-违规D | 同 C 折行（`.refreshMs ?? 60000` 落续行） | 1 | 1 | 同 C |
| ⑤-原样 / 引号 / `-C` / `key=value` / `--local` / `./` | 六种 `prepare` 等价写法，命令 `node scripts/check-git.mjs` | 0 | **六个全 0** | —（六次都是 `check:git通过（最近提交「fix(standards-enforcement): 波次 2 判据按复检整改（CFG-2/3/6）」）`） |
| ⑤-违规 | `prepare` = `echo no-hooks` | 1 | 1 | `package.json: R-1-CM-GIT-2: \`prepare\` 脚本未装载钩子（缺 \`git config core.hooksPath .githooks\`）` |

### 2.2 三处翻命中

| # | 注入 | 实际 RC | 消息原文 |
| --- | --- | --- | --- |
| 2.1 | `soundEnabled` 去 volatile，行尾补 `// 这里本该有 .volatile()` | 1 | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 soundEnabled 缺 \`.volatile()\`，宿主不把它投影进表单`（未被注释骗过、字段名正确） |
| 2.2 | `apiKey` 拆成 `z` / `.string()` / `.role('secret')` 三行 + `apply` 体内真凭据出境 | 1 | `…index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口`（拆行未静默失效） |
| 2.3① | `defaultWidth` 改六行链、`.volatile()` 在续行（合法） | 0 | —（通过行） |
| 2.3② | 同①，另去相邻字段 `birthday` 的 `.volatile()` | 1 | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\``（未张冠李戴） |
| 2.3③ | 镜像：`defaultWidth` 去 volatile、`birthday` 保留 | 1 | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 defaultWidth 缺 \`.volatile()\`` |

### 2.3 CFG-3 三个附例

| # | 注入 | 实际 RC | 消息原文 |
| --- | --- | --- | --- |
| 附-解构 | 模块层 `const { refreshMs: probeMs } = readConfigValues(cfg)` | 1 | `…index.ts:152: R-1-HS-CFG-3: \`readConfigValues()\` 的取值在模块层缓存（现值应逐次现取）` |
| 附-行尾注释 | 模块层 `const probeWithComment = readConfigValues(cfg) // 现取一次` | 1 | `…index.ts:152: R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` |
| 附-对象字段 | `apply` 体内 `probeHolder.values = readConfigValues(cfg)` | 1 | `…index.ts:163: R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` |

**§2 全绿：没有一项被本轮改回去。**

---

## 3 新误报 / 新漏判猎捕（本节是重点）

44 例注入（33 例基础探针 + 11 例第二批），每例同时跑 **新判据 / fix-3 判据 / 整改前判据**。下表「旧」列取 fix-3（`b0318ea4^`），用于认定「本轮引入」；「前」列取 `96d890c7^`，只作沿革参考。

### 3.1 新误报（合法写法被判红）

| # | 注入（合法写法） | 期望 | 实际 RC | 实际消息原文 | 旧 | 前 | 判定 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **P20** | `apply` 体内：`const values = readConfigValues(cfg)` + `ctx.effect(() => { void values.refreshMs; return NOOP })`——快照在 effect 回调里**当次读一次** | 0 | **1** | `packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` | 0 | 1 | **新误报** |
| **P22** | 外层当次读 + `ctx.on` 内层**重新现取同名**变量（遮蔽）：`const values = readConfigValues(cfg)` / `void values.refreshMs` / `ctx.on('tick', () => { const values = readConfigValues(cfg); void values.refreshMs })` | 0 | **1** | `…index.ts:163: R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` | 0 | 1 | **新误报** |

P20 的依据不是我的偏好，是宿主源码：`@deepseek-ai/cordis@4.0.4` 的 `fiber.ts:403-418` 注释与实现写明 **「`execute` runs immediately」**——`ctx.effect(cb)` 当场执行 `cb` 一次、收集它返回的 disposer，此后不再执行 `cb`。故「apply 期取快照、在 effect 回调里读一次」是**当次消费**，条款禁止的是「在其后长期复用」。判据把 `.effect(` 与 `ctx.on` 同等看待，等于把唯一「当场跑一次」的注册 API 判成寿命最长的那种。仓内 `ctx.effect` 正是装配入口惯用法（`packages/dsh-cost-panel/src/index.ts:395`、`src/client/index.ts:148/154/188`），故这不是纸面形态。

P22 的合法性：外层快照当次读、内层每次事件**重新现取**，两处都合规；判据只按「绑定名 + 注册语句里整词出现」判，`name.test(call)` 不看是否被 `const|let` 重声明，遮蔽即误判。

**同批确认「改进方向」成立（旧 1 → 新 0，这些是真修好了）**：`commitPath(['defaultPosition','corner','x'])`（P2，旧 1）、`commitPath(['__hostInternal','x'])`（P4，旧 1）、`commit({ defaultPosition: { corner: 'top-left' }, visible: true })`（P10，旧 1）、值里嵌套 schema 内非 volatile 字段（P11，旧 1）、`commitPath` 多行数组字面量（P46，旧 1）。

### 3.2 新漏判 / 未登记的漏判面（真违规判 0）

| # | 注入（真违规） | 期望 | 实际 RC | 实际消息 | 旧 | 前 | 说明 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **P42** | `apply` 体内：`const values = readConfigValues(cfg)` + `setInterval(() => { void values.refreshMs }, 60_000)` | 1 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` | 0 | 1 | **条款点名的形态，判不到** |
| **P43** | 同 P42 换 `setTimeout(() => { void values.refreshMs }, 1_000)` | 1 | **0** | 同上通过行 | 0 | 1 | 同上 |
| **P26** | `apply` 体内 `const { refreshMs } = readConfigValues(cfg)` + `ctx.on('probe', () => { void refreshMs })` | 1 | **0** | 同上通过行 | 0 | 0 | 函数体内**解构**形态不进任何分支 |
| **P44** | `ctx.on('probe', () => { …13 行…; void values.refreshMs })`——绑定名在注册语句第 15 行 | 1 | **0** | 同上通过行 | 0 | 1 | `statementEnd()` 的 `MAX_FOLD = 12` 折不到 |
| P49 | `commit(\`birthday\`, v)` 反引号键 + `birthday` 去 volatile | 1 | **0** | 同上通过行 | 0 | 0 | 键名只认 `'` / `"`，两版都不判（历次遗留，未登记） |

P42 是本节最重的一处：`packages/dsh-cost-panel/src/behaviors/balance-scheduler.ts:795-806` 的注释与实现就是这条纪律的正面样本（「运行期改频率在下一 tick 生效」→ 每个 tick `deps.getConfig().refreshMs` **现取**）。反过来说，把 `refreshMs` 换成 apply 期快照塞进 `setInterval` 正是条款要拦的「缓存并长期复用」，而判据一声不响——同一份代码里，`ctx.effect`（当场跑一次）被判红、`setInterval`（长期复用）被放行，**两个方向正好弄反**。

### 3.3 其余探针（RC 与预期一致，作为「没被这轮改坏」的证据）

| # | 注入 | 期望 | 实际 RC | 说明 |
| --- | --- | --- | --- | --- |
| P3 | `commitPath(['defaultWidth', 'nope'], next)`（首段合法 volatile、第 2 段 schema 不存在） | 0 | 0 | 只取首段，第 2 段不参与 |
| P7 | `commitPath([\`birthday\`], next)`（模板字面量键） | 0 | 0 | 不报（`volatile` 字段） |
| P8 | 违规镜像：`defaultPosition` 去 volatile + 字面 2 段路径 | 1 | 1 | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 defaultPosition 缺 \`.volatile()\``——新口径没把真违规一起放掉 |
| P9 | `commit({ rawConfig: normalize(draft), enabled: isEnabled(state) })`（值是函数调用） | 0 | 0 | 值表达式不收 |
| P12 | `commit({ ...draft, enabled: true })` | 0 | 0 | 展开不收 |
| P13 | `commit({ ...draft })` | 0 | 0 | 无具名键 |
| P14 | `commit({ birthday })`（简写键） | 0 | 0 | 简写键收，字段已 volatile |
| P15 | 折行对象写法 `commit({\n rawConfig: draft,\n enabled: true,\n })` | 0 | 0 | 跨行折叠正常 |
| P17 | 现取后**返回**给调用方：`const readNow = (): ConfigValues => { const values = readConfigValues(cfg); return values }` | 0 | 0 | 每次调用重新快照 |
| P18 | 现取后**传给另一个函数**：`const values = readConfigValues(cfg)` + `registerHandlers(values)` | 0 | 0 | 与条款「本次调用内消费」相容 |
| P19 | 现取后只读一个字段当次用：`const ms: number = values.refreshMs` | 0 | 0 | 原③合法面的细化，仍 0 |
| P21 | `ctx.effect` 回调内**现取**（非外层捕获） | 0 | 0 | 对照组：同一 API 内现取不报 |
| P23 | 注册语句里出现同名字**符串**：`ctx.on('cost-panel:values', () => {})` | 0 | 0 | `withoutStrings()` 剥掉，未误报 |
| P24 | 别名捕获：`const readRefresh = (): number => values.refreshMs` + `ctx.on('probe', readRefresh)` | 0 | 0 | fix-4 声明的收窄面，与声明一致 |
| P27 | `ctx.once('probe', () => { void values.refreshMs })` | 1 | 1 | 真违规仍命中 |
| P28 | 现取当次读 + 无关 `store.subscribe(onStoreChange)` | 0 | 0 | 名单匹配未外溢 |
| P29 | `` ctx.logger.info(`refreshMs=${cfg.schedule.refreshMs}`) ``（非凭据字段插值） | 0 | 0 | 插值保留未带来误报 |
| P30 | `` ctx.logger.info(`k=${'x'}`) ``（插值里是字面量） | 0 | 0 | 字面量正文仍剥 |
| P31 | `` ctx.logger.info(`k=${`${cfg.providers.deepseek.apiKey}`}`) ``（嵌套模板插值） | 1 | 1 | `…index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |
| P32 | `` ctx.logger.info(`k=${String(cfg.providers.deepseek.apiKey)}`) `` | 1 | 1 | 同上消息 |
| P33 | `` ctx.logger.info(`apiKey 未配置 ${name}`) ``（正文提到字段名） | 0 | 0 | 第一轮误报面未复发 |
| P35 | `` ctx.logger.info(`k=${flag ? 'on' : 'off'} key=${cfg.providers.deepseek.apiKey}`) `` | 1 | 1 | 插值内字符串与凭据混排仍命中 |
| P36 | `const probeNote = 'it\'s { apiKey }'` + 打日志 | 0 | 0 | 转义引号 + 花括号未打乱剥串 |
| P37 | `` ctx.logger.info(`k=${'apiKey'}`) ``（插值里是凭据名字面量） | 0 | 0 | 不含取用 |
| P40 | 模块层 `const probeEnabled = readConfigValues(cfg).providers.filter((row) => row.enabled)` | 1 | 1 | 我怀疑「同语句含 `=>` 会被当 getter 放过」，实测**没放过**（`SNAPSHOT_GETTER` 要求 `=>` 在 `readConfigValues(` 之前），此假设不成立，记录在此以免下一轮误解 |
| P41 | 函数体内 `const values = readConfigValues(cfg).providers.filter((row) => row.enabled)` + `ctx.on` 捕获 | 1 | 1 | 同上 |
| P46 | `commitPath(\n ['defaultPosition','corner'],\n next,\n)`（多行数组） | 0 | 0 | |
| P47 | `commitPath(['birthday'], next)`（单段） | 0 | 0 | |
| P48 | 同 P47 且 `birthday` 去 volatile | 1 | 1 | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`` |

### 3.4 两处「名字指错对象」（P5）与分行形态（P34/P45/P50）

| # | 注入 | 实际 RC | 实际消息原文 | 判定 |
| --- | --- | --- | --- | --- |
| P5 | cost-panel 卡：`commit('refreshMs', …)` → `commitPath(['providers', 'deepseek', 'warnThreshold'], …)` | 1 | `packages/dsh-cost-panel/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 providers 缺 \`.volatile()\`，宿主不把它投影进表单` | 名字指向路径首段 `providers`，而写入目标是 `warnThreshold`（该字段本身标了 volatile）。旧判据同注入也报 `providers`（不是本轮引入）。因 `providers` 子树本非 volatile、宿主侧这条深路径写入不成立，**不记为误报**，只记「消息指向的不是写入目标」 |
| P34 | `ctx.logger.info(\n \`key=${cfg.providers.deepseek.apiKey}\`\n)` | 0 | 通过行 | 分行（sink 与插值不同行）→ 漏。§12.2 已写「字段标识符与出海口标记同行共现」，属**已声明的限制**，不算未登记；但 `docs/门禁规范.md:23` 没写「同行」 |
| P45 | 多行错误信封：`error: { detail:\n cfg.providers.deepseek.apiKey }` | 0 | 通过行 | 同上，同一「同行」限制 |
| P50 | `ctx.logger.info(\n 'probe',\n \`key=${cfg.providers.deepseek.apiKey}\`,\n)` | 0 | 通过行 | 同上；这是格式化工具最可能产出的换行形态 |

---

## 4 文档与登记核对（逐条）

| # | 位置 | 现状原文（摘） | 与实测是否相符 |
| --- | --- | --- | --- |
| 1 | `docs/门禁规范.md:23` | 「CFG-3 快照绑定落在模块层 / 构造期、对象字段、模块层解构，以及函数体内绑定被**常驻注册（`ctx.on(…)` / `ctx.effect(…)` / 事件订阅）捕获**的形态」 | **不相符**。`ctx.effect` 的执行体当场跑一次（cordis `fiber.ts:403-418`「execute runs immediately」），把当次消费判成长期复用（P20 实测 RC=1）；而真正长期复用的 `setInterval` / `setTimeout` 不在名单里，判 0（P42/P43）。**同一格两侧都错，且方向相反** |
| 2 | `docs/门禁规范.md:23` | 括注「…CFG-3 的正向面与跨函数 / 别名捕获…均无判据对象」 | **窄于实测**。漏掉三条本轮实测判 0 的形态：函数体内**解构**绑定被常驻捕获（P26）、`setInterval`/`setTimeout` 捕获（P42/P43）、注册语句折行超 12 行（P44） |
| 3 | `docs/门禁规范.md:23` | 括注「…CFG-6 的间接出境面（别名、结构化拼装）均无判据对象」 | 部分相符。别名 / 结构化拼装确实无判据；但同一句没写「要求字段标识符与出海口标记**同行**」，实测 P34/P45/P50 的换行形态全判 0。§12.2 写了「同行共现」，本格没写，两处口径不一致 |
| 4 | `docs/门禁规范.md:23` | 「已消除的误报面：布尔面、client 引用反向代理、写入口的值表达式与路径内嵌套键、模块层惰性 getter」 | **逐条成立**（①-合法 0、N1/N2 0、P10/P11 0、N3 0）。该格已不含「已清零」总结论（上一轮 P1 项确已改）。**但不完整**：本轮新增的两处误报（P20 `ctx.effect`、P22 遮蔽）无处登记 |
| 5 | `docs/门禁规范.md:20`（GIT 行） | 「已消除的误报面：GIT-2 的 `prepare`…六种等价写法（原样 / 引号 / `-C <dir>` / `key=value` / `--local` / `./` 前缀）实测 RC=0，`echo no-hooks` 仍 RC=1」 | **相符**。六种写法我逐条重跑全 RC=0，`echo no-hooks` RC=1，消息逐字见 §2.1。状态词「部分落地」与「GIT-1 的 `scope` 枚举成员无判据」未在本次面内，未测 |
| 6 | `docs/todo/20261026-规范落地差距.md:193/196` | 导语「**两个方向都记**…误判方向逐例给出整改前后的 RC（§12.1 的「回归」列），漏判方向仍存在（§12.2）」；§12.1 标题「两轮整改的逐例读数」 | **相符**。上一轮的「误判方向…已清零」「整改后为 0」两处确已删掉，本节已无「清零 / 为 0」类结论 |
| 7 | 同上 `:205-207` | §12.1 追加的 N1 / N2 / N3 三行，各带同一注入的 fix-4 前后 RC | **相符**。三行的「前 1 → 后 0」我用 fix-3 判据逐条复现（§1 表最后一列） |
| 8 | 同上 `:202` / `:209` | CFG-3 行记「函数体内绑定被 `ctx.on(…)` 捕获：fix-4 前 0 → 后 1」；「顺带修掉」段记 N4 0→1、N5 0→1、N6 0→0 | **相符**。N4/N5 实测 1、N6 实测 0；N4/N5 **没有**被错记成缺口 |
| 9 | 同上 `:217` | §12.2「`R-1-HS-CFG-2` 的包装字段（fix-4 · N6）…实测 RC=0（fix-4 前 0、后仍 0，两个方向都不对）」 | **相符**。N6 实测 0；补测整改前判据得 1（recheck-3 记的「当时是误报」属实），「两个方向都不对」的措辞站得住 |
| 10 | 同上 `:219` | §12.2「`R-1-HS-CFG-3` 的常驻闭包捕获面（fix-4 收窄后残留）…fix-4 已判「同一函数体内绑定 → 被 `ctx.on(…)` / `ctx.effect(…)` / 事件订阅**直接捕获**」」 | **部分不相符**。别名 / 跨函数（P24 实测 0）登记正确；但「同一函数体内绑定」这句过宽：**解构**绑定（P26=0）、**定时器**捕获（P42/P43=0）、**注册语句超 12 行**（P44=0）三种同为「同一函数体内直接捕获」的形态判 0，未登记；且把 `ctx.effect` 算作「直接捕获」被 P20 证伪 |
| 11 | 同上 `:223` | §12.2 CFG-6 行「判据只认「字段标识符与出海口标记**同行共现**」；模板串插值已计入…跨函数别名、结构化拼装仍不在判定内」 | **相符**。同行 + 插值计入，P29/P30/P31/P32/P33/P35/P37 逐条对上；P34/P45/P50 属「不同行」，该行已用「同行共现」覆盖，故只算 §4-3 的措辞不一致 |
| 12 | `inventory.md:148`（CFG-2 行） | 「当前判据只判「设置卡写入口能解析到的字面量键名」：…路径**首段**…对象字面量的**键**…；fix-3 删掉「布尔字段一律要 volatile」与「volatile 字段须被 `src/client/**` 引用」两条代理；fix-4 修 N1 / N2…」 | **相符**。上一轮点的**旧代理表述已清除**：不再有「3.2 已补：布尔字段 / 设置卡 `commit()` 键漏标 + volatile 字段不被设置面消费」，新旧口径不再并存在同一格 |
| 13 | `inventory.md:149`（CFG-3 行） | 「函数体内绑定只在被 `ctx.on(…)` / `ctx.effect(…)` / 事件订阅常驻闭包捕获时报…正向面与跨函数 / 别名捕获仍无判据对象」 | **与 §4-10 同源的错**：`ctx.effect` 描述不合实；解构 / 定时器 / 长语句三形态未列 |
| 14 | `docs/standards/1-host-配置与设置.md:30`（CFG-2 负例复验） | 「已复核——2026-11-30：R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单」 | **逐字一致**（§2.1 ①-违规 当次输出） |
| 15 | 同上 `:40`（CFG-3，三段） | 「…`readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）；…的取值在模块层缓存（现值应逐次现取）；…的快照被常驻监听闭包复用（现值应逐次现取）」 | **三段全逐字一致**（§2.1 ③-违规A、§2.3 附-解构、§1 N4） |
| 16 | 同上 `:60`（CFG-5，两段） | 「…字段 refreshMs 在 schema 外再写回退字面量；…`defaultConfig` 被当作默认值直接取用（未流入 schema 解析）」 | **逐字一致**（§2.1 ④-违规C / ④-违规A） |
| 17 | 同上 `:70`（CFG-6） | 「…凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口」 | **逐字一致**（§2.1 ②-违规，含 §3.3 P31/P32 同文案） |
| 18 | `docs/standards/1-common-GIT.md:28`（GIT-2，四段） | 「缺少该钩子；core.hooksPath 指向 /tmp/nowhere，应为 .githooks；core.hooksPath 未装载（应为 .githooks）；`prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`）」 | 第 4 段**逐字一致**（§2.1 ⑤-违规）；第 1 段**逐字一致**（临时移走 `.githooks/pre-commit` → `.githooks/pre-commit: R-1-CM-GIT-2: 缺少该钩子`，RC=1，还原后 `.githooks` 无残留）。第 2/3 段**未注入**：这两段要改 `core.hooksPath`，而 worktree 的 `git config --local` 写的是与主工作区共享的 `.git/config`，按任务约束不得动主工作区；`check-git.mjs` 本轮零改动（`git show --stat b0318ea4` 五个文件里没有它），故这两段不可能被本轮改坏 |
| 19 | `docs/门禁规范.md:64`「全部通过 → 退出码 0」 | 退出码语义说明 | 是语义定义、不是状态断言，不涉及「被实测推翻」 |
| 20 | `.kiro/specs/…/tasks.md:309`「在范围 17 行内 `部分落地` / `待落地` 命中为 0」 | 任务 6.2（仍未勾选 `[ ]`）的**验收条件** | 是待办任务的目标值，不是对当前状态的断言，不构成不实表述（当前归属表多数族仍是「部分落地」，与本轮 CFG/GIT 实测无关） |

**§4 归总**：文档里「清零 / 全部通过 / 为 0」类的**总结论**已经被清干净（这是上一轮 P1 的整改结果，核对通过）；真正不对的是**新写进去的判据描述**——`ctx.effect` 被写成常驻捕获（第 1/13 条），以及 CFG-3 缺口清单比实测窄三条（第 2/10 条）。

---

## 5 门禁与收尾

```
$ pnpm check:all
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
check:git通过（最近提交「fix(standards-enforcement): 波次 2 判据按复检整改（CFG-2/3/6）」）   RC=0

$ git diff --stat
（空）

$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-4.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-4.md
```

- worktree 内已有 `node_modules`，未重跑 `pnpm install`；未改任何代码 / 文档 / 判据，未提交，未推送。
- 全部注入都用脚本「改文件 → 跑 → `git checkout --` 还原」，并逐例断言锚点唯一命中；`.githooks/pre-commit` 的移位测试已还原（`git status .githooks` 为空）。
- 旧判据副本只在 `/tmp/recheck4/` 下，未落进仓。

---

## 6 仍需整改（按严重度）

**P0（判据，阻塞）**

1. **CFG-3 的 `ctx.effect` 语义错**（P20）：`ctx.effect(cb)` 的 `cb` 当场执行一次（cordis `fiber.ts:403-418`「execute runs immediately」），故「apply 期取快照 → 在 effect 回调里当次读」是当次消费、合法，现判 RC=1。修法：把 `.effect(` 从 `PERSISTENT_CAPTURE` 移除，或只在 effect 回调内的**嵌套闭包**（`setTimeout` / `return () => …` / 内层 `ctx.on`）引用该绑定时才报。
2. **CFG-3 的同名遮蔽误报**（P22）：`name.test(call)` 只按整词匹配，注册语句内 `const values = …` 重声明同名时误判外层绑定被捕获。修法：判捕获时排除注册语句里对同名的 `const|let|var` 重声明（或改按块作用域判）。

**P1（判据漏判，阻塞「判据面已覆盖」的口径）**

3. **CFG-3 的定时器长期复用判 0**（P42 `setInterval` / P43 `setTimeout`）：这是条款点名的「其后长期复用」，且仓内 `balance-scheduler.ts:795-806` 正是靠「每个 tick 现取」来守这条；现在判据对 `ctx.effect`（跑一次）判红、对定时器（长期复用）放行，两个方向对调。修法：把 `setInterval` / `setTimeout` / `queueMicrotask` 处理并入常驻注册名单（与 1 一起改，才不至于把 effect 的误报平移到定时器上）。
4. **CFG-3 的函数体内解构捕获判 0**（P26）：`const { refreshMs } = readConfigValues(cfg)` + `ctx.on` 复用判 0；模块层解构有专门消息、函数体内却连分支都没有。修法：把 `SNAPSHOT_DESTRUCTURE` 移出「缩进 = 0」分支，与 `SNAPSHOT_BINDING` 同口径判寿命。
5. **CFG-3 的长注册语句判 0**（P44）：`statementEnd()` 的 `MAX_FOLD = 12` 让第 15 行才出现的绑定名折不到；`ctx.on` 处理函数超过 12 行很常见。修法：常驻注册语句折叠改为「括号配平为止」或独立上限，不用 12 行硬截。

**P2（登记与措辞，阻塞「描述与实测一致」）**

6. `docs/门禁规范.md:23` 与 `inventory.md:149` 的 `ctx.effect` 描述按第 1 条改写；把 P26 / P42 / P43 / P44 四条补进 :23 括注与 §12.2 的 CFG-3 行。
7. `docs/门禁规范.md:23` 的 CFG-6 格补一句「字段标识符与出海口标记须**同行**」（§12.2 已有，两处对齐）；否则 `:23` 读起来像换行形态也在判面内。
8. `commit('refreshMs', …)` → `commitPath(['providers','deepseek','warnThreshold'], …)` 时报 `设置卡写入字段 providers 缺 …`（P5）：写入口取了路径首段，但消息把首段当成了写入目标。修法：消息改「写入路径 `<path>`，首段 `<X>` 未标 volatile」，或按全路径末段归属。
9. `commit(\`birthday\`, v)` 反引号键不判（P49，两版皆然）：若要覆盖，键名解析加模板字面量分支；否则在 §12.2 CFG-2 行明写「键名只认 `'` / `"`」。

**复检结论：五块中 ①② 通过，③④ 不通过，STATUS = BLOCKED。修完按四项再来。**
