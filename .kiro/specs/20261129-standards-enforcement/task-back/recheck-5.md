STATUS: BLOCKED
RECHECK: 5
RC: 0

# recheck-5 · `20261129-standards-enforcement` 第 6 次定向复检

复检对象：`fix-6.md`（HEAD `9b9e296c`，`fix(standards-enforcement): CFG 判定解析 const 写入路径，未解析不再静默放行`）。
立场：只采信本目录下的实测输出，不采信回执结论。全部注入在本 worktree 的真实仓库文件上做，跑完 `git checkout -- <文件>`；每个探针的还原由脚本断言，输出 `restore-clean`（见 §0）。
结论：**六个检查块中第 ② 块未过**——存在一个 CFG-2 写入形态整条调用仍被静默跳过（`props.commit(...)` / `props.commitPath(...)`，撤 `.volatile()` 后 RC=0）。其余五块按本复检口径通过；但第 ⑤ 块查出两条纪律未写进 `docs/门禁规范.md`，第 ⑥ 块查出同类「判不出就放行」在 CFG-4 / CFG-5 / FACE 族仍存在（CFG-4 / CFG-5 属已登记缺口，FACE 与 CFG-5 的新子型未登记）。`pnpm check:all` 本身 RC=0——这正是本轮的元问题：绿灯不等于判据看过。

## 0 环境、基准与注入纪律

- worktree：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4`；HEAD `9b9e296c`；`node v24.22.2` / `pnpm 11.28.5`；`node_modules` 已就位。
- 判定命令：`node scripts/check-repo.mjs config`（退出码即 RC；`faces` 抽查用 `node scripts/check-repo.mjs faces`）、`node scripts/check-git.mjs`。
- 注入方式：脚本对真实文件做「锚点恰好命中 1 次」的整串替换 → 跑判据 → 逐字节还原；`finally` 里再断言 `git status --porcelain --untracked-files=no -- <文件>` 为空。全部探针均打印 `restore-clean`。
- 基准（未注入，仓库现状）：RC=0，`check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`。

## 1 主控三探针（独立复跑）

| # | 注入 | 期望 | 实际 RC | 实际输出（逐字） |
| --- | --- | --- | --- | --- |
| 1-基线 | 无 | 0 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| 2-const 路径 + 撤 volatile | `defaultPositionSchema` 链尾 `.default(CONFIG_DEFAULTS.defaultPosition)\n.volatile()\n` 去掉第二行；卡片保持 `commitPath(CORNER_PATH, next)` | 1，消息指 `corner` | **1** | `R-1-HS-CFG-2: 设置卡写入字段 corner 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| 3-运行时构造路径 | 同上撤 volatile + 卡片 `commitPath([String(anchor.corner)], next)` | 1，消息为「无法静态解析」 | **1** | `R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` / `check:repo失败（1 处）` |

三条与主控期望一致。第 3 条我用 `String(anchor.corner)`（卡片里真实存在的运行时值）而不是不存在的 `cornerKey`，语义等价：路径由运行时值构造，`evaluateExpression` 走到 `CallExpression` 的非迭代分支后判不出。位置落在写入调用行（214），不是别处。

## 2 「静默跳过」猎捕（本次重点）

方法：每个合法方向都配一个同形态违规方向（撤掉目标字段的 `.volatile()`），只有违规方向确实 RC=1 且消息字段名正确，才认合法方向的 RC=0 是「判对了」。

### 2.1 成对矩阵

| # | CFG-2 写入形态 | 合法方向 | 同形态违规方向 | 字段名是否正确 |
| --- | --- | --- | --- | --- |
| 2.1-a | `commit('birthday', …)` 字面量 | RC=0（基线） | RC=1：`设置卡写入字段 birthday 缺 \`.volatile()\`…` | 是 |
| 2.1-b | 模块级 `const BIRTHDAY_FIELD = 'birthday'` + `commit(BIRTHDAY_FIELD, …)` | RC=0 | RC=1：`设置卡写入字段 birthday…` | 是 |
| 2.1-c | 解构出的 `commit`（仓库现状 `const { commit } = props`） | RC=0（基线） | RC=1：`设置卡写入字段 birthday…` | 是 |
| 2.1-d | 别名 `const write = commit` + `write('birthday', …)` | RC=0 | RC=1：`设置卡写入字段 birthday…` | 是 |
| 2.1-e | `commitPath(['defaultPosition','corner'], next)` 内联 | RC=0 | RC=1：`设置卡写入字段 corner…` | 是 |
| 2.1-f | `commitPath(CORNER_PATH, next)` 模块级 const | RC=0（基线） | RC=1：`设置卡写入字段 corner…` | 是 |
| 2.1-g | 相对导入常量（`probe-paths.ts` 的 `PROBE_CORNER_PATH`） | RC=0 | RC=1：`设置卡写入字段 corner…` | 是 |
| 2.1-h | `ROWS.map(({ field }) => commit(field, …))`（dsh-git-worktree） | RC=0（基线） | RC=1：`设置卡写入字段 showSessionBadge…` | 是 |
| 2.1-h′ | 同上，撤 4 号元素 `showWorkspaceMenuRow` 的 volatile（验证「按元素逐个枚举」不是只取首元素） | — | RC=1：`设置卡写入字段 showWorkspaceMenuRow…` | 是 |
| 2.1-i | `EVENT_KINDS.map((kind) => commitPath([kind,'enabled'], …))`（dsh-session-notification） | RC=0（基线） | RC=1：`设置卡写入字段 enabled…` | 是（叶子名，见下注） |
| 2.1-j | `commit({ birthday: value.birthday })` 简写键 | RC=0 | RC=1：`设置卡写入字段 birthday…` | 是 |
| 2.1-k | `commit({ [PROBE_KEY]: … })` 计算键 | RC=0 | RC=1：`设置卡写入字段 birthday…` | 是 |
| 2.1-l | `commit({ ...value, birthday: … })` 展开段解析不出 | — | RC=1：`R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` | 不适用（判不了→失败条目，非 0） |
| 2.1-m | **直接成员访问 `props.commit('birthday', …)`** | RC=0（基线） | **RC=0** ❌ | **漏** |
| 2.1-n | **直接成员访问 `props.commitPath(CORNER_PATH, next)`**（撤 `defaultPosition` 树 volatile） | RC=0（基线） | **RC=0** ❌ | **漏** |
| 2.1-o | 成员访问别名 `const write = props.commit` + `write('birthday', …)` | RC=0 | RC=1：`设置卡写入字段 birthday…` | 是（对照组：同一 `props.commit` 只在被赋给标识符后才判） |

注（2.1-i）：notification 的三个 `kind` 共用同一个 `enabled` 叶子，消息无法区分是哪一个 kind 判中；合法性由「未注入时 RC=0、注入后 RC=1」证明 `kind` 被解析成真实事件名（若解析成 `kind` 字面量，基线与注入都会落到 `resolveWritePath` 的 schema 查不到分支而 RC=0）。`ROWS`（2.1-h/h′）用四个不同字段名，`showWorkspaceMenuRow` 属于第 4 个元素，它的命中证明是逐元素枚举而不是只取首项。

### 2.2 P0：2.1-m / 2.1-n 的代码位置与成因

- `scripts/lib/cfg-ast.mjs:436-451`（`settingsWriteTargets` 的访问器）：只有 `ts.isIdentifier(entry) && aliases.has(entry.text)` 的调用才进 `resolveWriteCall`。`props.commit(...)` 的 callee 是 `PropertyAccessExpression`，`ts.isIdentifier` 为假——**整条调用既不产出路径，也不产出 `unresolved` 条目**，是彻底的静默跳过，不是「判不了」。
- `scripts/lib/cfg-ast.mjs:484-489`（`collectWriteAliases.aliasEntryOf`）：它反过来认得 `const write = shell.commit` / `const write = props.commit`（`PropertyAccessExpression` 且 `.name` 是 `commit`/`commitPath` 时映射到基名）。所以同一份代码里：**`const write = props.commit; write(...)` 判得中（2.1-o，RC=1），而 `props.commit(...)` 判不中（2.1-m，RC=0）**。这不是口径取舍，是同一条写入口的两种等价写法走了两条路。
- 同文件 `:455-472` 的 `collectLocalWriteDefinitions` 还会把同文件里任何名为 `commit` / `commitPath` 的函数声明当成「本地定义」并从别名表剔除；若该文件另有真实写入口调用，也会整片跳过（未单独注入，属同族风险，列 P2）。

这两条不在 `fix-6.md` 的声称里，也不在 `docs/todo/…规范落地差距.md` §12.2 的登记里；而回执 §2.1 第 5 点把「写入口别名 `const write = shell.commit`」列为已支持，读者会据此认为成员访问面已覆盖——实际只覆盖了「赋值给标识符之后」的那一半。若 spec 所有者裁定「成员访问形式的写入口」不在 CFG-2 判定面，则本条降为 §12.2 登记项，② 块按任务列出的形态可通过；但即便如此，「同一条写入口的两种等价写法一半判一半不判」也应在条款或 §12.2 写清，不能靠读者从实现推。

## 3 新误报猎捕

修正「解析不出就报错」之后，以下四种合法或运行期构造的写法现在各报「无法静态解析」；按本层既有策略属预期（§1 语法树通道段与 §12.2 已声明），四例都确认消息可读、位置落在写入调用行：

| # | 注入 | RC | 位置与消息（逐字） |
| --- | --- | --- | --- |
| 3-a | 门面函数透传路径：`function writePathFacade(path: readonly string[]): void { commitPath(path, 1) }`（插在模块层） | 1 | `R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` |
| 3-b | `commitPath(next === 'x' ? ['defaultPosition','corner'] : ['defaultPosition','x'], next)` | 1 | `R-1-HS-CFG-2: 写入路径无法静态解析…` |
| 3-c | `onChange={async (next) => { commitPath(await Promise.resolve(CORNER_PATH), next) }}` | 1 | `R-1-HS-CFG-2: 写入路径无法静态解析…` |
| 3-d | `commit(someUnionValue, …)`（`someUnionValue = value.visible ? 'birthday' : 'visible'`） | 1 | `R-1-HS-CFG-2: 写入路径无法静态解析…` |

位置核对：3-a 报在门面内层 `commitPath(path, 1)` 那一行（102），不是门面声明行（101）；3-b/3-c/3-d 都报在对应 `commitPath`/`commit` 调用行。四条都没有把合法写法判成某个具体字段的「缺 `.volatile()`」——即没有产生新的字段级误报。

需要指出的是 3-a 的副作用：**任何「把路径转发给写入口」的门面函数都会让整个仓库判红**（即使从未被调用）。这是「解析不出即失败」的必然代价，属该层策略，不是本轮判据 bug；但它是 P2 级的可用性成本，回执未登记。

## 4 新漏判猎捕

### 4.1 回执自认的 CFG-6 缺口：属实

| # | 注入（`packages/dsh-cost-panel/src/index.ts`，`apply` 体内） | 期望（条款） | 实际 RC | 输出 |
| --- | --- | --- | --- | --- |
| 4-a | `const probeKey = cfg.providers.deepseek.apiKey; ctx.logger.info(probeKey)` | 1 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| 4-b | 同上 + `` ctx.logger.info(`k=${probeKey}`) `` | 1 | **0** | 同上 |
| 4-c | `const { apiKey: probeKey } = cfg.providers.deepseek; ctx.logger.info(probeKey)` | 1 | **0** | 同上 |

对照：`ctx.logger.info(\`k=${cfg.providers.deepseek.apiKey}\`)`（不经中间变量）RC=1，`…index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口`。说明不是 sink 识别失效，而是「值离开实参子树后不再追踪」。登记属实（`docs/todo/20261026-规范落地差距.md` §12.2「`R-1-HS-CFG-6` 的间接出境面」逐字列了中间变量、解构重命名、结构化拼装三条）。

### 4.2 回执没提的两个形态

| # | 注入 | 期望（条款） | 实际 RC | 输出 |
| --- | --- | --- | --- | --- |
| 4-d | `const key = cfg.providers.deepseek.apiKey; ctx.logger.info('k=' + key)`（字符串拼接） | 1 | **0** | `check:repo通过（…）` |
| 4-e | `ctx.logger.info({ key: cfg.providers.deepseek.apiKey })`（对象上送） | 1 | **1** | `packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |

4-d 是 4-a 的同族实例（中间变量出境），仍属已登记的「中间变量」缺口，不算新缺口；4-e 被实参子树判据接住，对象字面量不构成逃逸面。结论：本条没有发现回执未披露的**新**漏判形态，但 4-a/4-b/4-c/4-d 的缺口确实存在，§12.2 的登记内容与实测一致。

## 5 纪律是否落进文档

**结论：两条纪律都没有作为通用规则写进 `docs/门禁规范.md`。**

- **成对负例**：`docs/门禁规范.md` §2「负例要求」（第 68 行）只要求「每个断言落地时必须做过一次『注入 → 失败 → 恢复 → 通过』的复核」。这是**单方向**（违规例 → 红），没有要求「合法例 → 绿」与「同形态违规例 → 红」成对，也没有写「只有单方向绿色不算通过」。
- **判不出即报失败**：该表述只出现在两处，且都是**局部**的：① §1 归属表 `R-1-HS-CFG-` 行与 §1 末「`scripts/` 判定层的语法树通道」段（第 36 行），明确限定为 CFG-2/-3/-6 的 AST 通道；② §2「退出码语义」（第 66 行）只约束「不得用 `process.exit()` 之外的方式吞掉失败」。**没有一条通用规则**要求「判据解不出目标形态时必须报失败条目」，所以 CFG-4 的拼接命名空间、CFG-5 的常量兜底、FACE 的解构导出都可以合法地静默通过（§6 实测）。

**应写的位置与建议措辞（不代改，交 spec 所有者落笔）**：

1. `docs/门禁规范.md` §2「负例要求」段末追加（与现有「复核结论写进对应条款的负例复验」同段）：
   > 「复核必须成对：每条判据至少跑一组『合法例（应 RC=0）→ 同形态违规例（应 RC=1）』，两例只差被判定属性；只有单方向绿色不算通过——RC=0 无法区分『判对了』与『没看』。」
2. `docs/门禁规范.md` §2 在「退出码语义」段之后新增一段：
   > 「**判不了的形态按失败计**：判据解不出目标形态时（被判定对象不是字面量、常量或可枚举的回调参数；来源缺失；结构读不出等），必须产出一条失败断言并在消息里写明『判定无法执行』，不得当作合规放行。例外只有一种：先在条款正文里把该形态排除出判定面，并在归属表的状态列登记缺口。」

**条款末尾「负例复验」行的逐字核对**（当次重跑，消息段与条款原文逐字一致）：

| 条款行 | 条款原文消息段 | 当次输出消息段 | 一致 |
| --- | --- | --- | --- |
| `docs/standards/1-host-配置与设置.md:30`（CFG-2） | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`，宿主不把它投影进表单` | 同左（注入撤 birthday volatile） | 是 |
| 同档 `:40`（CFG-3 行 1） | `R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` | 同左（模块层 `const probeValues = readConfigValues(cfg)`，`…index.ts:28`） | 是 |
| 同档 `:40`（CFG-3 行 2） | `R-1-HS-CFG-3: \`readConfigValues()\` 的取值在模块层缓存（现值应逐次现取）` | 同左（模块层 `const { refreshMs } = readConfigValues(cfg)`，`…index.ts:28`） | 是 |
| 同档 `:40`（CFG-3 行 3） | `R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` | 同左（`apply` 体内绑定 + `ctx.on('probe', () => { void probeValues.refreshMs })`，`…index.ts:155`） | 是 |
| 同档 `:70`（CFG-6） | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` | 同左（`ctx.logger.info(cfg.providers.deepseek.apiKey)`，`…index.ts:155`） | 是 |

## 6 通用化抽查（3 处：CFG-4 / CFG-5 / FACE 族）

问题统一为：**判定目标解不出来时，是报错还是静默通过？**

| 处 | 判定目标 | 解不出时的行为 | 代码位置 | 注入探针与结果 |
| --- | --- | --- | --- | --- |
| CFG-4 | `src/**` 里的命名空间字面量 ⇄ `cordis.patch.yml` 条目 id | **两半**：条目 id 取不到 → 报错；命名空间不是字面量 → **静默通过** | `scripts/check-repo.mjs:638-653`（`checkNamespaceLiterals`，逐 `NAMESPACE_LITERAL` 正则命中）；正则本体 `:360` | ① 把 `packages/dsh-cost-panel/src/client/i18n/index.ts` 的 `export const NS = 'heavenzhen999-dsh-cost-panel'` 改成 `['heavenzhen999','dsh-cost-panel-WRONG'].join('-')`（值已错）：RC=**0**，`check:repo通过（…）`——静默；② 把 `packages/dsh-cost-panel/cordis.patch.yml` 的 `- id:` 改成空串：RC=**1**，`…client/i18n/index.ts:25: R-1-HS-CFG-4: 缺 cordis.patch.yml 的条目 id，命名空间无从比对` + `…client/index.ts:44: …`（2 处）——报错 |
| CFG-5 | schema 外回退字面量 / `defaultConfig` 越界取用 | 回退值不是**字面量**时 **静默通过**（正则只认 `??` / `\|\|` 后紧跟 `true/false/null/undefined/数字/引号`） | `scripts/check-repo.mjs:669-681`（`checkSecondDefault`） | ① `apply` 体内 `const probeMs = readConfigValues(cfg).refreshMs ?? PROBE_FALLBACK`（`PROBE_FALLBACK = 60000` 模块级常量，属条款点名的「apply 兜底常量」）：RC=**0**——静默；② 对照 `… ?? 60000`（字面量）：RC=**1**，`packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量` |
| FACE（`R-1-CM-NAME-5` 门面白名单） | `packages/<pkg>/src/index.ts` 的值导出名 ⊆ `{name, inject, apply, Config}` | **两半**：星号再导出 → 报错；解构式导出等正则看不见的形态 → **静默通过** | `scripts/check-repo.mjs:1180-1199`（`checkFacadeWhitelist`）；导出名解析 `scripts/lib/src-scan.mjs:178-204`（纯正则） | ① 在 `packages/dsh-cost-panel/src/index.ts` 增 `export const { probeExtra } = { probeExtra: 1 }`：`node scripts/check-repo.mjs faces` RC=**0**——静默（白名单外的值导出 `probeExtra` 未被识别）；② 对照 `export * from './shared/config.ts'`：RC=**1**，`packages/dsh-cost-panel/src/index.ts: R-1-CM-NAME-5: 包入口出现星号再导出，白名单无法静态核对` |

归纳：三处都存在「判据只认一种可解析形态，别的形态直接不产生条目」的静默面；其中 CFG-4 的单一常量面、CFG-5 的组合入口面已在 §12.2 登记，而 CFG-5 的「回退值经命名常量」子型与 FACE 的解构式导出**未登记**（列 P2）。

## 7 收尾门禁与 git 状态

在 HEAD `9b9e296c`、工作树除本轮六份回执 + 本文件外无改动时：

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

check:all 通过（9 项）
RC=0

$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））
RC=0

$ node scripts/check-git.mjs
check:git通过（最近提交「fix(standards-enforcement): CFG 判定解析 const 写入路径，未解析不再静默放行」）
RC=0

$ git status --porcelain --untracked-files=no
（空）
```

未提交、未推送。

---

## 仍需整改

**P0（本次判不通过的原因）**

1. `scripts/lib/cfg-ast.mjs:436-451` 的 `settingsWriteTargets` 只收 `Identifier` callee，直接成员访问的写入口调用（`props.commit(...)` / `props.commitPath(...)` / 任一 `x.commit(...)`）整条不进判定面：撤 `.volatile()` 后仍 RC=0（§2.2 的两条注入）。这与 `collectWriteAliases:484-489` 已认「`const write = props.commit`」自相矛盾，也是回执「不静默跳过」承诺的未覆盖面。
   建议：callee 为 `PropertyAccessExpression` 且 `.name` 落在 `WRITE_ENTRIES`（或别名表）时同样进入 `resolveWriteCall`；解析不出按失败条目报，解析得出按现有 schema 树判。落地后补成对负例：`props.commit('birthday', …)` 合法 0 / 撤 volatile 1，`props.commitPath(CORNER_PATH, …)` 合法 0 / 撤树 volatile 1。

**P1**

2. `docs/门禁规范.md` §2 未写入两条纪律（成对负例、判不了即失败），位置与建议措辞见 §5。

**P2**

3. `docs/todo/20261026-规范落地差距.md` §12.2 补登两处未登记的静默面：① CFG-5 的回退值写成命名常量（`?? PROBE_FALLBACK`）不被判；② `R-1-CM-NAME-5` 门面白名单只认正则可见的导出形态，解构式导出静默通过。另可顺带登记 P0 的成员访问面与 §3-a 的「门面函数导致判红」成本。
4. `collectLocalWriteDefinitions:455-472` 把同文件任何名为 `commit`/`commitPath` 的函数声明当成写入口并整片剔除别名，存在「文件里另有一个同名本地函数 → 真实写入口全部静默跳过」的同族风险；本轮未单独注入，建议随 P0 一并处理。
