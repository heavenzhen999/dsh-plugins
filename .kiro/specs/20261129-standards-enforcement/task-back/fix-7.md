STATUS: DONE
FIX: 7
RC: 0

# 成员访问写入口进判定面，补登三族静默跳过 · fix-7

## 0 落点、方法与边界

- 基准：HEAD `9b9e296c`（fix-6）；工作区 = 本 worktree `auto-cc3168e4`，唯一提交者。
- 方法：**每一例都在真实仓库文件上注入 → 跑判据 → 抄当次输出 → 还原原文**。注入脚本在 `/tmp`（不入仓），锚点断言「恰好命中 1 次」才动手；每例 `finally` 逐字节还原，并用 `git status --porcelain -- <文件>` 断言零残留（全部打印 `restore-clean=yes`）。
- 边界：`packages/**` 零改动（临时注入全部还原，收尾 `git status --porcelain packages/` 为空）；CFG-5 的死结（三个包 `config ?? ConfigSchema(defaultConfig)`）按硬约束保持不判、代码零改动；CFG-4 / NAME-5 的判定代码零改动（只登记）；`.githooks/**` 零改动。
- 改前读数用同一套探针在 `git checkout -- scripts/lib/cfg-ast.mjs` 后复跑，跑完从 `/tmp` 备份恢复（§1 表的「改前」列）。

## 1 ① 成员访问写入口进判定面（P0）

### 1.1 改法（改前 → 改后 → 代码位置）

- **改前**：`scripts/lib/cfg-ast.mjs` 的 `settingsWriteTargets()` 只把 `ts.isIdentifier(callee) && aliases.has(callee.text)` 的调用送进 `resolveWriteCall`。`props.commit(...)` / `props.commitPath(...)` / `obj.commit(...)` / `a.b.commitPath(...)` 的被调者是 `PropertyAccessExpression`，`ts.isIdentifier` 为假——**整条调用既不产路径、也不产 `unresolved` 条目**，是彻底的静默跳过。与此同时 `collectWriteAliases().aliasEntryOf` 又认 `const write = props.commit`（`PropertyAccessExpression` 且 `.name` 是 `commit`/`commitPath`），于是同一条写入口：赋给标识符再调判得中，直接调判不中。
- **改后**：新增 `writeEntryOf(callee, aliases)`，被调者分两种形态统一取写入口名：
  1. 标识符形态 → `aliases.get(text)`（基名与同文件别名，沿用 fix-6 的别名表）；
  2. 成员访问形态 → 取**末段属性名**，落在 `WRITE_ENTRIES`（`commit` / `commitPath`）即认，不看接收者（`props` / `obj` / `a.b` 同判）。
  取到写入口名后与标识符形态走**同一个** `resolveWriteCall`：解析得出路径 → `resolveWritePath` 按 schema 树判叶子与沿途 `.volatile()`；解析不出 → `{ unresolved: true, line }`，段层报「写入路径无法静态解析」失败条目。
- **同族风险**：本地同名函数（`function commit(...)` / `const commit = ...`）仍由 `collectLocalWriteDefinitions` 从**标识符形态**的别名表剔除，对它的调用不误判；成员访问形态不查 `localNames`——`props.commit` 与本地 `function commit` 不是同一个名字空间。该处理的实现口径与代价（本地同名函数在时，真实写入口的标识符形态会整片跳过）已登记进 `docs/todo/20261026-规范落地差距.md` §12.2（§3 第 6 条）。
- **代码位置**：`scripts/lib/cfg-ast.mjs` 的模块头注释（第 24–27 行）、`settingsWriteTargets` 的 JSDoc（第 414–438 行）、`settingsWriteTargets` 函数体（第 439–462 行，改用 `writeEntryOf`）、新增 `writeEntryOf` 及其 JSDoc（第 464–489 行）。

### 1.2 成对实测（全部行）

注入对象：设置卡（写入口形态）与 `behaviors/config.ts`（`.volatile()`）。判据命令 `node scripts/check-repo.mjs config`。每条「合法方向」与「同形态违规方向」只差被判定属性；违规方向在改前/改后都跑同一注入。

| # | 形态 | 合法方向 RC（改前→改后） | 同形态违规方向 RC（改前→改后） | 配对关系与违规注入 |
| --- | --- | --- | --- | --- |
| A1/A2 | `props.commit('birthday', …)` 标量 | 0 → 0 | **0 → 1** | A2 = A1 + 撤 `birthday` 的 `.volatile()` |
| B1/B2 | `props.commitPath(CORNER_PATH, next)` 深路径 | 0 → 0 | **0 → 1** | B2 = B1 + 撤 `defaultPosition` 整节点 `.volatile()` |
| C1/C2 | `obj.commit('birthday', …)`（任意接收者） | 0 → 0 | **0 → 1** | C2 = C1 + 撤 `birthday` 的 `.volatile()` |
| D1/D2 | `a.b.commitPath(CORNER_PATH, next)`（链式） | 0 → 0 | **0 → 1** | D2 = D1 + 撤 `defaultPosition` 整节点 `.volatile()` |
| E1 | 本地同名函数 `function commit(…)` + 对它的调用 `commit('birthday', …)`，撤 `birthday` 的 `.volatile()`（负例，期望不报） | — | **0 → 0** | 与 E2 配对：证明剔除只作用于本地函数调用 |
| E2 | 同一本地同名函数在 + `props.commit('birthday', …)`，撤 `birthday` 的 `.volatile()`（配对正例） | — | **0 → 1** | 证明成员访问形态不受本地同名函数剔除影响 |
| F1 | `props.commitPath([String(anchor.corner)], next)` 运行时路径（判不了） | — | **0 → 1** | 与 B1 配对：同一成员访问形态，可解析 → 0 / 判不了 → 1 |
| G1 | fix-6 回归：`commitPath(CORNER_PATH, next)` + 撤 `defaultPosition` 的 `.volatile()` | — | 1 → 1 | 标识符形态不受本轮改动影响 |
| G2 | fix-6 回归：`commitPath([String(anchor.corner)], next)` | — | 1 → 1 | 标识符形态的「无法静态解析」不受影响 |

**逐字输出（改后；合法方向统一为 `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`）**：

```text
A2  R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

B2  R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

C2  R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

D2  R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

E2  R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

F1  R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）
    check:repo失败（1 处）

G1  R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单
    check:repo失败（1 处）

G2  R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）
    check:repo失败（1 处）
```

**结论**：改前 A2 / B2 / C2 / D2 / E2 / F1 六个违规方向全是 RC=0（成员访问面整条不进判定），G1 / G2 已是 1（标识符面正常）——这正是「别名判、直接调不判」的不对称。改后 13 例全部与期望一致（`TOTAL=13 MISMATCH=0`），每个合法例都有同形态违规例配对，且 E1 的 0 由 E2 的 1 证明是「剔除了本地函数调用」而不是「整片没看」。

## 2 ② 两条纪律的最终措辞（逐字）

落在 `docs/门禁规范.md`：

**纪律 1 · 负例必须成对**（第 70 行，§2「负例要求」段，就地改写原单方向要求）：

> **负例要求**：每条判据落地时必须做过**成对**复核——同一份真实仓库文件上，先跑「合法形态」（该形态在仓库里成立，或注入一处合法写法）确认退出码 0，再跑「同形态违规」（只改被判定属性，如撤掉目标字段的 `.volatile()`）确认退出码 1；两例的注入对象都是真实仓库里的临时改动，不另建样例、副本或夹具，复核后逐字节还原。只给单方向、尤其是只给退出码 0 的，不构成复验通过：退出码 0 无法区分「判对了这个形态」与「这个形态根本没进入判定」。复核结论写进对应条款的「负例复验」，行形态与状态词按 `规范维护.md` §1.4-4，本档不复述。**判据类型决定这一行的长短**：机械判据只写单行实证，不留注入配方与核对步骤；人工判据保留可重放的核对步骤。复核发现断言没覆盖条款写明的判据时，本表状态改「部分落地」并把缺口登到 `docs/todo/`，不得按已落地计。

**纪律 2 · 判不了按失败计**（第 68 行，§2「退出码语义」段之后，新增为通用规则）：

> **判不了按失败计**：判据无法从源码静态解析出判定对象时（路径、字段名、schema 节点、导出形态、配置键等），必须产出一条失败条目，消息写明「判定无法执行」并给出可解析的改法，不得静默放行。「不猜」只约束结论——不按首段猜字段、不把查不到的键当作违规——不等于把判不了的形态当作合规。唯一例外是条款正文已把该形态排除出判定面，且缺口在 `docs/todo/` 与归属表的状态列登记。

**就地改写的三处旧口径**（不追加「补充说明」段）：

- 第 56 行：消息规则补例外——「消息写「什么形态不符合」，不写「请改成什么」（改法是条款的职责）；「判定无法执行」这一类失败条目例外，消息须同时给出可解析的改法。」——与纪律 2 的「说明改法」同源，不新旧并存。
- 第 36 行：§1 末「语法树通道」段的局部口径改为指向通用规则——「解析失败与写入路径解析不出都按 §2 的「判不了按失败计」产出失败条目：前者消息为 `AST 解析失败，判定无法执行：<诊断>`；后者（实参既不是字面量，也不是同文件 / 相对导入的常量或映射回调参数）为 `写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）`。」
- 第 23 行：§1 归属表 CFG 行的局部口径改为「解析不出的形态按 §2 的失败条目处理」，并同批把成员访问形态写进 CFG-2 的判定面描述。
- 第 66 行的「退出码语义」保留原样：它约束的是「不得吞掉失败」，与「判不了要产失败条目」不是同一事实。

## 3 ③ 登记条目（只登记，不改判据）

### 3.1 CFG-4 · 命名空间拼接值静默

- **位置**：`docs/todo/20261026-规范落地差距.md` §12.2（第 227 行）、`inventory.md` 的 `R-1-HS-CFG-4` 行（第 150 行）、`tasks.md` 的 4.13（第 231 行）。
- **形态**：`export const NS = ['heavenzhen999', 'dsh-cost-panel-WRONG'].join('-')`（值已错）。
- **现状 RC**：**0**，`check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`；对照把 `cordis.patch.yml` 的 `- id:` 改成空串 → **1**，`packages/dsh-cost-panel/src/client/i18n/index.ts:25: R-1-HS-CFG-4: 缺 cordis.patch.yml 的条目 id，命名空间无从比对` + `…src/client/index.ts:44: …`（2 处）。
- **为什么判不了**：`checkNamespaceLiterals` 只按 `NAMESPACE_LITERAL` 正则命中字面量赋值；拼接表达式不命中，于是「值 ⇄ 条目 id」的比对整条不发生，也不产失败条目。
- **归属波次任务**：波次 3 的 **4.13**「宿主配置族静默面补登（CFG-4 / CFG-5，2 条）」。

### 3.2 CFG-5 · 回退值经命名常量静默

- **位置**：§12.2（第 228 行）、`inventory.md` 的 `R-1-HS-CFG-5` 行（第 151 行）、`tasks.md` 的 4.13（第 231 行）。
- **形态**：`const probeMs = readConfigValues(cfg).refreshMs ?? PROBE_FALLBACK`（`PROBE_FALLBACK = 60000` 模块级常量）。
- **现状 RC**：**0**，`check:repo通过（…）`；对照 `?? 60000` → **1**，`packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量`。
- **为什么判不了**：`checkSecondDefault` 的正则只认 `??` / `||` 后紧跟 `true/false/null/undefined/数字/引号`；回退值是标识符时不命中，也不产失败条目。
- **归属波次任务**：波次 3 的 **4.13**。

### 3.3 NAME-5 · 解构式导出静默

- **位置**：§12.2（第 229 行）、`inventory.md` 的 `R-1-CM-NAME-5` 行（第 86 行）、`tasks.md` 的 4.3（第 160 行）。
- **形态**：`export const { probeExtra } = { probeExtra: 1 }`（白名单外的值导出）。
- **现状 RC**：**0**（`node scripts/check-repo.mjs faces` 的 `check:repo通过（…）`）；对照 `export * from './shared/config.ts'` → **1**，`packages/dsh-cost-panel/src/index.ts: R-1-CM-NAME-5: 包入口出现星号再导出，白名单无法静态核对`。
- **为什么判不了**：导出名解析在 `scripts/lib/src-scan.mjs` 是纯正则，只认 `export const NAME` / `export function NAME` / `export *`；解构模式读不出导出名，白名单核对整条不发生。
- **归属波次任务**：波次 3 的 **4.3**（命名与目录族，已在该子项补一条明确 bullet）。

### 3.4 门面函数判红 · 策略性代价

- **位置**：§12.2（第 226 行）。
- **形态**：`function writePathFacade(path: readonly string[]): void { commitPath(path, 1) }`（即使从未被调用）。
- **现状 RC**：**1**，`R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）`。
- **为什么判不了**：门面把路径作为函数参数转发，静态解析不跨函数数据流，按「判不了按失败计」报失败条目——这是该层策略的必然代价，不是判据 bug。
- **成本与替代写法**：任何「把路径转发给写入口」的门面都会让整个仓库判红；替代写法是不建转发门面，在调用点直接写路径字面量或模块级 `const` 数组（`commitPath(CORNER_PATH, next)`）；若确需封装，让门面只返回路径常量、由调用点调写入口。
- **归属**：不修，登记为成本；无独立波次任务（不是缺口，是判据策略的已知代价）。

### 3.5 成员访问面 · 本轮已判（实测结果）

- **位置**：§12.2（第 225 行）、`inventory.md` 的 `R-1-HS-CFG-2` 行（第 148 行）。
- **形态与实测**：`props.commit('birthday', …)` 合法 0 / 撤 volatile 1；`props.commitPath(CORNER_PATH, …)` 合法 0 / 撤树 volatile 1；`obj.commit` 与 `a.b.commitPath` 同形同读数；`props.commitPath(运行时数组)` → 1（`写入路径无法静态解析…`）。改前这些违规方向全是 0。
- **归属**：本轮已修，登记为「已判」；后续判据改造不得退回「只认标识符形态」。

### 3.6 同名本地函数剔除写入口 · 实现口径

- **位置**：§12.2（第 225 行同一行）、`inventory.md` 的 `R-1-HS-CFG-2` 行（第 148 行）。
- **口径**：`collectLocalWriteDefinitions` 把同文件任何名为 `commit` / `commitPath` 的函数声明与函数表达式记为本地定义，并从**标识符形态**的别名表剔除；不区分作用域（模块层、组件体内、嵌套函数体一视同仁），也不影响成员访问形态。
- **代价**：文件里另有同名本地函数时，真实写入口的标识符形态会整片跳过（实测 E1 = 0）；成员访问形态仍判（E2 = 1）。这是「不误判本地函数」的已知代价，登记在案；若要按作用域区分，另立判据改造。

## 4 回归：fix-6 探针重跑

| # | 注入 | 期望 | 改前 RC | 改后 RC | 当次输出（改后，逐字） |
| --- | --- | --- | --- | --- | --- |
| G1 | `defaultPositionSchema` 链尾撤 `.volatile()`，卡片保持 `commitPath(CORNER_PATH, next)` | 1 | 1 | **1** | `R-1-HS-CFG-2: 设置卡写入字段 corner 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| G2 | 同一注入 + 卡片改 `commitPath([String(anchor.corner)], next)` | 1，消息为「无法静态解析」 | 1 | **1** | `R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` / `check:repo失败（1 处）` |

两条探针的读数、位置与消息段与 fix-6 回执一致，本轮改动没有引入回归。条款 `docs/standards/1-host-配置与设置.md:30`（CFG-2）的「负例复验」行当次输出未变化（`R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`，宿主不把它投影进表单`，与 A2 同串），故未改条款文本。

## 5 收尾门禁与 git 状态

在 HEAD `9b9e296c` + 本轮改动上：

```text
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
check:git通过（最近提交「fix(standards-enforcement): 成员访问写入口进判定面，补登三族静默跳过」）
RC=0
```

- `git diff` 收尾：空（提交后复核）。
- `git status --porcelain`：只剩本目录既有的未跟踪回执（`fix-3.md`–`fix-6.md`、`recheck-3.md`–`recheck-5.md` 与本文件 `fix-7.md`），无 tracked 改动。
- 本轮改动面：`scripts/lib/cfg-ast.mjs`、`docs/门禁规范.md`、`docs/todo/20261026-规范落地差距.md`、`.kiro/specs/20261129-standards-enforcement/inventory.md`、`.kiro/specs/20261129-standards-enforcement/tasks.md`；`packages/**` 零改动。
- 提交：`341d8aa358efc5d224cff92f9107aa81b15687bf`，一个 commit，主题 `fix(standards-enforcement): 成员访问写入口进判定面，补登三族静默跳过`；pre-commit 钩子跑完整 `check:all`（9 项）通过，未用 `--no-verify`；未推送。

```text
COMMIT: 341d8aa358efc5d224cff92f9107aa81b15687bf
```
