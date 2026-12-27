---
VERDICT: CHANGES_REQUESTED
TASK: 9, 10
RC: 1
EVIDENCE: task-back/review-10.md
---

## 变更摘要

- 任务 9 的评审阻断项**真修掉**：`docs/standards/1-host-配置与设置.md:60` 的三支与实况逐句同宽——展开支不限位置、报无后缀，`ConfigSchema({ ...defaultConfig })` 归展开支，组合入口限 `apply` 内、带后缀，`apply` 外不报，跨行不判；自建 5 例 + 补 1 例全中。
- A′ 主体落地、指定的 10 例全中：中性空值族 6 形态零命中、带内容容器各 1 条、命名常量与表达式各 1 条、有默认字段同源/异源各 1 条；`readConfigValues(…)` 链与锚点面同口径（3 例）。
- **Blocker 1 条**：豁免面不是「恰好中性空值」而是**容器前缀匹配**——`?? [].concat(X)` / `?? [ ].concat(X)` / `?? {}.merge(x)` 实测**零条目静默放行**，与 A′「豁免面钉死在中性空值上」及代码自身注释「带任何非空白内容都不算」相反。
- 另 5 条 Suggestion（条款类边界与「可折行」措辞、透明包装方向不一致、有默认支容器消息类别、§2.4 修订括注、design/tasks 三分法同步）、3 条 FYI。
- 三分法裁决：**口径收敛的合理结果**，不是删过头（理由与实例见 §三），但条款 class 措辞与 spec 产物需同批收口。

目录：一、机械读数 `:20` ｜ 二、自建实例表 `:37` ｜ 三、三分法裁决 `:80` ｜ 四、逐条处置核验 `:90` ｜ 五、Blocker / Suggestion / FYI `:103` ｜ 六、工作树状态 `:117`

## 证据明细

### 一、机械读数（副本 `git archive 822a6849` → `/tmp/rv30`，`git init` 后独立执行）

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | 通过（1 段 / 9 包：插件 8 + 源码直出共享库 1），零条目 |
| `node scripts/check-repo.mjs faces` / `barrel` / `docs` | 0 / 0 / 0 | 同上，零条目 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一红点 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（基线，与 b3eb1700 同读数） |
| `node scripts/check-standards.mjs` | 0 | 19 个族登记、**143** 条条款、31 条规则登记 / 31 条启用（编号未增删） |
| `oxfmt --check scripts` | 0 | All matched files use the correct format（21 文件） |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts` | 0 | 0 warnings / 0 errors（633 文件） |
| `node …/probes/a18-anchor.mjs` | 0 | 失败 0 / 13 |
| `node …/probes/a10-compose.mjs` | 0 | 失败 0 / 6 |
| `node …/probes/a5-cross-fn.mjs` | 0 | 失败 0 / 14 |
| `node …/probes/a5-cache-gap.mjs` | 0 | 零命中 4 / 4 |

说明：副本无 `node_modules`，`oxfmt` / `oxlint` 用本 worktree 的二进制、配置与被判文件全部取自副本（`/tmp/rv30`）；`pnpm lint` 的等价命令即上表 oxlint 行。其余读数为副本内真跑。

### 二、自建实例表（每例一个临时最小仓，跑真 `config` 段，只收 fixture 的 `R-1-HS-CFG-5`）

**A′ 主体（27 例，命中 20 / 偏差 7）**

| 例（无 schema 默认，`configProviders`） | 期望 | 实得 |
| --- | --- | --- |
| `?? []` / `?? [ ]` / `?? {}` / `?? { }` / `?? undefined` / `?? null`（6 例） | 0 | 0（全中） |
| `?? [{ id: 'x' }]` / `?? { a: 1 }` | 各 1「在 schema 外再写回退字面量」 | 各 1，消息逐字符合 |
| `?? FALLBACK` / `?? (c ? [] : [])` | 各 1「判定无法执行（解析不出回退值）」 | 各 1，符合 |
| `readConfigValues(cfg).configProviders` 上 `?? []` / `?? FALLBACK` / `?? [{ id }]`（3 例） | 0 / 1 / 1 | 0 / 1 / 1（两链同口径成立） |
| 有默认字段 `|| DEFAULT_DIR_NAME`（同源） | 0 | 0 |
| 有默认字段 `|| 'worktree'` / `?? 'auto'` / 折行 `.trim() \|\| 'worktree'` | 各 1「回退字面量」 | 各 1，符合 |
| 有默认字段 `?? []`（中性空值但字段有默认） | 1（A′ 规则 1：不走豁免） | 1（消息为「不是字面量，判定无法执行」，见 Suggestion 4） |

**边界 11 例（偏差按实测记）**

| 例 | 期望 | 实得 | 处置 |
| --- | --- | --- | --- |
| `?? [] as never[]` | 0（透明包装，值仍是中性空值） | 0 | — |
| `?? ([])` / `?? (null)` | 0（同上） | **各 1 判定无法执行** | 误报，与上一行方向不一致（Suggestion 3） |
| `?? null!` | 0 | **1「在 schema 外再写回退字面量」** | 误报且类别不对（Suggestion 3 / FYI 3） |
| `??` 在行末、`[]` 写下一行 | 0（条款称「可折行」） | **1 判定无法执行** | 与条款承诺不符（Suggestion 2） |
| `?? [0]` | 1「回退字面量」 | 1，符合 | — |
| **`?? [].concat(['a'])`** | 1（表达式，非空形状） | **0** | **漏判（Blocker）** |
| **`?? [ ].concat(DEFAULTS)`** | 1 | **0** | **漏判（Blocker）** |
| **`?? {}.merge(x)`** | 1 | **0** | **漏判（Blocker）** |
| `?? FALLBACK_ARR`（常量 `= []`） | 1「判定无法执行」 | 1，符合 | — |
| helper 包裹默认（`withDefault(z.string(), '.dsh')`）+ `?? []` | 1（按 A′ 规则 1 该字段有默认） | **0** | class 边界见 Suggestion 1 |
| `.default()` 空实参 + `?? []` | 1（同上） | **0** | 同上；`?? 'x'` 对照为 1 条 |

**Blocker 的机理与最小修法**：`NEUTRAL_EMPTY_CONTAINER = /^(?:\[\s*\]|\{\s*\})/` 作用在 `rest`（token 起到语句末）上且**没有尾边界**，凡以空容器起首的表达式一律算「空形状」。修法一行：改为 `/^(?:\[\s*\]|\{\s*\})(?!\s*[.[(])/`（挡住成员访问、下标、调用），并在 `a18-anchor.mjs` 补 `?? [].concat(…)`、`?? { }.merge(…)` 两例（RED 期望 1 条）。修后 `[] as never[]` 仍放行、`[0]` 仍报。

**任务 9 / 10 条款五例（6/6 与条款同宽）**

| 例 | 期望（条款口径） | 实得 |
| --- | --- | --- |
| `apply` 内 `ConfigSchema({ ...defaultConfig })` | 1 条、**无**后缀 | 1 条「…（未流入 schema 解析）」无后缀 |
| 模块级 `const merged = { ...defaultConfig }` | 1 条、无后缀（展开不限位置） | 1 条，无后缀 |
| `apply` 外 `readSomething() ?? defaultConfig` | 0（组合入口 `apply` 外不报） | 0 |
| `apply` 内 `config ?? defaultConfig` | 1 条、**带**「：组合入口形态…」后缀 | 1 条，带后缀 |
| `apply` 内跨行 `ConfigSchema(\n defaultConfig,\n)` | 0（跨行不在判定面） | 0 |
| `apply` 内单行 `ConfigSchema(defaultConfig)` | 1 条带后缀 | 1 条，带后缀 |

### 三、三分法的裁决（`design.md:751` / `tasks.md:113` vs A′ 两分）

**裁决：口径收敛的合理结果，不是删过头。** 理由：

1. 「schema 默认读不到」这条消息在 A 时代就**不成立**：它的触发条件只是 `schemaDefaults` 表为空，而该表同时覆盖「字段根本无 `.default`」与「有但读不出」两类，消息把前者也说成「读不到默认」。实测依据：A 版对「无默认字段 + 字面量回落」（`config.dirName ?? 'x'`，dirName 无默认）报这条，属误称；A′ 把它改判「schema 外再写回退字面量」是纠正，不是丢判力。
2. 判定器对「有默认」的唯一认识就是「读到了默认 token」。A′ 两分以该认识为界，自洽；A′ 规则 1 的「有 `.default(...)`」在判据里等价于「schema 文本里能读出该字段默认 token」。
3. 代价必须写明：`.default(<读不出>)`（空实参、helper 包裹默认）归入宽松支，`?? []` 静默过（实测 2 例 0 条）。这是 class 边界与 A′ 措辞的宽度差，**改一句话即可**（Suggestion 1），不需要恢复三分法。

**最小修法（同批）**：① 条款把「**无 `.default(...)`** 的字段」改为「schema 文本里读不出默认 token 的字段（无 `.default(...)`，或 `.default(...)` 实参读不出）」；② `design.md:751` 判定表删掉「`literal` / `tokens` 空 → schema 默认读不到」行、补「无默认或读不出 + 中性空值族 → 放行」，`tasks.md:113` 的三类条目同步为两分（或加 `（A′ 2026-12-07 裁决修订）` 括注）。spec 产物与条款、判据三处不得新旧并存。

### 四、逐条处置核验

| 票面要求 | 判定 | 依据 |
| --- | --- | --- |
| 任务 9：条款行是否还残留「展开带组合入口后缀」「`apply` 外展开不报」 | 已清 | `:60` 现写「成员读取与对象展开不限位置…无后缀；`ConfigSchema({ ...defaultConfig })` 走的就是这一支」「`apply` 之外的组合入口不报」；6 例实测同宽 |
| A′：放行集是否恰好 `[]`/`{}`/`undefined`/`null` | **否，宽于裁决** | `[].concat` / `{ }.merge` 静默放行（Blocker） |
| A′：有默认字段分支是否逐字未动 | 是（语义） | 提交 diff：三条消息逐字相同、判定顺序相同；代码块整体移到无默认支之后，等价 |
| requirements 10.4 / 10.5 就地改写 + 原口径括注 + 矛盾留痕 | 是 | `-2/+2` 行原地替换；括注写明 A′ 修订、原口径、以及「原 10.4 与 10.5 在 `configProviders ?? []` 三处互相矛盾」 |
| `docs/门禁规范.md:23` / `:36` | 是 | `:23` 承载描述改为「有 schema 默认按同源放行，无默认只放行中性空值族…」+「三支（成员读取/对象展开不限位置，组合入口限 `apply` 内且带后缀）」；`:36` 补「`-5` 的 `apply` 区间已取自 `applyBodyLineRanges()`，其余逐行形态仍按行文本判」 |
| `docs/todo/…:229` 已闭合 + 残余、无新旧并存 | 是 | 旧「判据只判…保持当前口径」整行被替换；结论列「已闭合（A10）+ 残余：跨行书写入参不判」；`:272` 同步闭合括注 |
| 条款正文与编号、`tasks.md`、`packages/**` 零改动 | 是 | `git show --numstat`：7 文件，无 `packages/**`、无 `tasks.md`；条款数仍 143 |
| 回执「存量 10 处 `configProviders ?? []` 全放行」 | 数字不符（结论不变） | 文本 12 处；落入锚点面的只有 3 处（`route-domain.ts:246`、`state.ts:323`、`balance-scheduler.ts:755`），其余是 `getConfig().configProviders` 形态、注释与 schema 文件（见 FYI 1/2） |

### 五、Blocker / Suggestion / FYI

**Blocker 1（必须整改）**：中性空值豁免按容器前缀匹配，`?? [].concat(X)`、`?? [ ].concat(X)`、`?? {}.merge(x)` 静默放行。这与 A′「只放行中性空值族」「豁免面钉死在中性空值上，不随时间扩大」以及代码注释「带任何非空白内容都不算」相反，是把表达式回落当成空形状放过的漏判面。修法见 §二末（一行正则 + 两例探针）。

- **Suggestion 1**：条款 class 边界写窄——「无 `.default(...)` 的字段」应写成「读不出默认 token 的字段」，否则 `.default()` 空实参 / helper 包裹默认这类字段按条款属「有默认」，判据按「无默认」放行（实测 2 例 0 条）。
- **Suggestion 2**：条款称兜底「可折行」，实况只折「括号未闭合」与「下一行以 `.` 起首」两种续行；`??` 行末、值写下一行时报「判定无法执行」（实测 1 条）。要么把折叠条件写进条款，要么扩折叠面——现状是按条款字面落地会凭空判红。
- **Suggestion 3**：透明包装方向不一致：`?? [] as never[]` 放行，`?? ([])` / `?? (null)` / `?? null!` 报出（值都是中性空值）。统一为「放行断言与括号包装」或把「只认裸写法与空白容器形态」写进条款，二选一。
- **Suggestion 4**：有默认字段的容器回落被归入「不是字面量，判定无法执行」（`?? []`，实测 1 条），而条款又把 `[{ id: 'x' }]` 称「带内容的字面量」。判定结果都是报出，仅类别与改法文案不同，建议措辞对齐。
- **Suggestion 5**：`docs/规范维护.md` §2.4 要求语义变更后「原表述以括注保留在同一条目内」。CFG-5 判定方式在 A′ 下删掉了「schema 默认读不到」一支（语义收窄），条款层没有 `（R-1-HS-CFG-5′ 修订；原口径：…）` 括注——requirements 10.4/10.5 留了痕，条款本身没留。

- **FYI 1**：回执「10 处」与实测不符（文本 12 处、锚点面 3 处）。结论（config RC=0、三处中性空值放行）不受影响。
- **FYI 2**：`getConfig().configProviders` / `deps.getConfig().configProviders ?? …` 不在锚点面（接收者限字面名 `config` / `cfg`），本仓多数消费点正是该形态。属 A18 既定面边界、非本轮引入，但它使 A′ 的实务覆盖只有 3 处，建议登记以便后续立项。
- **FYI 3**：`LITERAL_FALLBACK` 是前缀匹配，`?? nullish` / `?? trueFlag` 之类命名常量会被归为「回退字面量」而非「判定无法执行」。结论同为报出，只有类别差。

### 六、评审期间的工作树状态

- 读数全部取自 `822a6849` 的干净副本（`/tmp/rv30`）。评审时工作树 `git status --porcelain` 仅 `?? .kiro/specs/20261206-gate-parity/task-back/review-9.md`（未跟踪，本评审只读）；并行任务当时尚未改动 `scripts/check-repo.mjs`。本评审只新增本文件，未改实现、文档或台账。
