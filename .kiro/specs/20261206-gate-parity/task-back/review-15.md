---
VERDICT: CHANGES_REQUESTED
TASK: 10（复评 · 处置 review-14 的 1 阻断 + 1 Suggestion）
RC: 1
EVIDENCE: task-back/review-15.md（命令读数、自建实例矩阵、逐条核验全在本文；读数来自副本 /tmp/rv35 @ 19b226d7）
---

## 变更摘要

7 文件与 `FILES_CHANGED` 逐项一致；共享 `statementEnd()`（`scripts/check-repo.mjs:1123`）一行未动，hunk 全落在 `1509–1583`；`tasks.md`、`packages/**`、条款标题零改动。折行五例实测 0→1，且消息类与单行同判；同行矩阵 19 例、反向对照 5 例、四段门禁与既有探针零回归；Suggestion 要求的「按首字符分派」文字与实际分派逐条对得上（含 `(` 起首的 `([]).slice(0)` 归「判定无法执行」）。

**阻断未收净**：当**整行注释**是锚点与续行之间的唯一间隔时，折行面静默 0 条。`config.configProviders ?? []` ⏎ `/* 注释 */` ⏎ `?.concat(extra)` 实测 0 条；删掉那行注释、其余代码一字不改，实测 1 条。`[0]` / `||` 起首同样 0。这与本轮新增的判据文字直接冲突：`design.md:613` 写「空行即语句边界、**纯注释行跳过**」，`fix-13.md` 写「注释行跳过、不算边界」。根因是 `codeLines()` 在 `fallbackStatementEnd()` 之前已把整行注释抹成空串，`fallbackStatementEnd()` 的循环把空串当语句边界 `break`，而 `COMMENT_LINE`（`:1517`）因此对整行注释不可达（死常量）。

第二处（Suggestion）：四份文档新写的「空行即语句边界」对 `.` 起首续行不成立——空行后接 `.concat(x)` 实测仍 1 条（共享 `statementEnd()` 的 `nextCodeLine()` 跳过空行）。

## 证据明细

### 命令表（副本 `/tmp/rv35`，`git archive 19b226d7`；`FIX=%s`）

| 命令 | RC | 读数 |
| --- | --- | --- |
| `git show 19b226d7 --name-only --format=''` | 0 | 7 文件，与 `FILES_CHANGED` 逐项相同（`check-repo.mjs` / `1-host` / `门禁规范` / `requirements` / `design` / `a18-anchor` / `fix-13.md`） |
| `git diff 133628b9..19b226d7 --name-only -- scripts/lib` | 0 | 空（`cfg-ast.mjs` 等共享面未动） |
| `git diff 133628b9..19b226d7 \| grep -cE '^[-+]## R-'` | 0 | 0（条款标题零改动） |
| `git diff … --name-only -- '**/tasks.md'` / `-- packages` | 0 | 各 0 |
| `git diff -U0 … -- scripts/check-repo.mjs` | 0 | 4 个 hunk：`@@ -1508,0 +1509,38 @@`（新增 helper 与两个常量）、`+1551`、`+1565`（注释）、`-1543 +1583`（唯一调用点）；`statementEnd()` 所在 `1123` 未被触及 |
| `node scripts/check-repo.mjs config` / `docs` / `faces` / `barrel` | 0 / 0 / 0 / 0 | 各「扫描 1 段 / 9 包」 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 登记 / 31 启用 |
| `oxfmt --check scripts` | 0 | 21 files 全合规 |
| 探针 `a18-anchor` | 0 | 失败 0 / 共 35 |
| 探针 `a15-doc-path` / `a10-compose` / `a5-cross-fn` / `a5-cache-gap` | 0 | 0/19、0/6、0/14、零命中 4/4 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一基线 `R-1-CM-RT-14`（`packages/dsh-figma-mcp/src/shared/config.ts`）；CFG-5 条目 0 条，真实仓三处裸 `?? []` 仍零命中 |

### 自建实例矩阵（临时最小仓 + 真 `config` 段，57 例）

fixture：`packages/dsh-fixture`，schema 含 `dirName: z.string().default(DEFAULT_DIR_NAME)`、`mode: z.string().default('auto')`、`configProviders: z.array(z.string())`（无默认 → 中性空值族支）。每例一个源文件，逐例收集 `R-1-HS-CFG-5`，并按「再写回退字面量（V）」「判定无法执行（U）」「零命中」记类。同矩阵对 `133628b9` 的 `check-repo.mjs` 再跑一遍作基线对照。

**折行五例（本轮阻断面）0→1，消息类与单行同判**

| 例 | 代码 | base | 19b226d7 | 期望 |
| --- | --- | --- | --- | --- |
| F1 | `?? []` ⏎ `?.concat(items)` | 0 | 1 V | 1 V |
| F2 | `?? { }` ⏎ `?.merge(extra)` | 0 | 1 V | 1 V |
| F3 | `?? []` ⏎ `[0]` | 0 | 1 V | 1 V |
| F4 | `?? []` ⏎ `(x)` | 0 | 1 V | 1 V |
| F5 | `?? []` ⏎ `\|\| []` | 0 | 1 V | 1 V |

**反向对照（各 0，base 同读数）**：折行后 `const other = 1` / `doThing()` / 空行分隔后 `?.concat(x)` / `// note` 后 `const other = 1` / `// note` 后 `foo(bar)`。

**同行矩阵不回归（19 例，base 与 HEAD 逐例同读数）**：`[]?.concat(x)` 1V、`[] + ['a']` 1V、`[].concat(x)` 1V、裸 `[]` 0、`{ }` 0、`[{ id: 'x' }]` 1V、`dirName ?? []` 1U、`dirName \|\| 'worktree'` 1V、`dirName \|\| DEFAULT_DIR_NAME` 0、`configProviders ?? FALLBACK` 1U、`?? f([])` 1U、`?? ([]).slice(0)` 1U、`?? ([])` 0、`?? [] as never[]` 0、`?? [] satisfies readonly string[]` 0、`?? [] done` 1V、`dirName ?? [].concat(x)` 1U、`dirName ?? { }` 1U、`readConfigValues(config).configProviders ?? 'x'` 1V。

**新设计边界（逐例期望/实得）**

| 例 | 形态 | 期望 | 实得 | 结论 |
| --- | --- | --- | --- | --- |
| N1 | `?? []` ⏎ `?.concat(` ⏎ `x)`（多折行） | 1 V | 1 V | OK |
| N2 | `?? { }` ⏎ `?.merge(x)` | 1 V | 1 V | OK |
| N3 | `?? []` ⏎ `as never[]`（断言折行） | 0 | 0 | OK（`as` 起首不是 ASI 续接，放行正确） |
| N4 | `?? []` ⏎ `satisfies X` | 0 | 0 | OK（同上） |
| N5 | `?? []` ⏎ `[0]` ⏎ `.length` | 1 V | 1 V | OK |
| N6 | `?? []` ⏎ `+ ['a']` | 1 V | 1 V | OK |
| N7 | `?? []` ⏎ `? x : y` | 1 V | 1 V | OK |
| N8 | `?? ([]` ⏎ `)` | 0 | 0 | OK（括号配平后仍是空形状） |
| N9 | `?? []` ⏎ `/*c*/` ⏎ `?.concat(x)` | 1 V | **0** | **阻断** |
| N10 | `?? []` ⏎ `/* 多行` ⏎ `* 续` ⏎ `*/` ⏎ `?.concat(x)` | 1 V | **0** | **阻断** |
| X5 | `?? []` ⏎ `// c` ⏎ `[0]` | 1 V | **0** | **阻断** |
| X6 | `?? []` ⏎ `// c` ⏎ `\|\| []` | 1 V | **0** | **阻断** |
| X3 | `?? []` ⏎ `/*c*/ ?.concat(x)`（注释与续行同一行） | 1 V | 1 V | OK |
| X1 | `?? []` ⏎ 空行 ⏎ `.concat(x)` | 0（文档口径「空行即边界」） | **1 V** | 文档不符 |
| X2 | `?? []` ⏎ `// c` ⏎ `.concat(x)` | 0（同上） | **1 V** | 文档不符 |
| X8 | `dirName ?? [{ id: 'x' }]` | 1 U | 1 U | OK（容器不属字面量面，文档已写明） |
| X9 | `?? []` ⏎ `[{ id: 'x' }]` | 1 V | 1 V | OK |
| X10 | `?? []` ⏎ 空行 ⏎ `// c` ⏎ `?.concat(x)` | 0（空行为边界） | 0 | OK |

**隔离复现（阻断的证据形态，非参数化 fixture）**：`apply` 函数体里写

```ts
const instances = config.configProviders ?? []
/* 兼容旧快照，先并上追加项 */
  ?.concat(extra)
```

→ `config` 段 0 条 CFG-5；仅删掉中间那行注释、其余一字不改 → 1 条「字段 configProviders 在 schema 外再写回退字面量」。

**base→HEAD 净变化（共 13 例 0→1）**：F1–F5、N1、N2、N5、N6、N7、`&&` 起首（E3）、`?? second` 起首（E4）、注释与续行同行（X3）；其余 44 例读数逐例不变（含 19 例同行矩阵、5 例反向对照、既有基线 `??` 收行、同行分号后语句）。

### 逐条核验

1. **提交面**：7 文件 ⇄ `FILES_CHANGED` 7 项逐字一致；`tasks.md` / `packages/**` / `scripts/lib/**` 零改动；条款标题改动计数 0；`statementEnd()` 未动（hunk 行号自证），只在 `checkSecondDefault()` 的 `:1583` 换成本地 fold。**成立。**
2. **折行五例**：各 0→1，且与单行同判（V）；`&&` / `??` / `?` / `+` 等运算符起首亦并入。**成立。**
3. **反向对照**：新语句（`const` / 调用）、空行分隔、注释后新语句均 0，与自述一致。**成立（但注释透明性见阻断）。**
4. **同行分派（Suggestion 面）**：`[].concat(…)` / `[]?.concat(…)` / `[] + ['a']` 实测均「再写回退字面量」；`([]).slice(0)` / `f([])` 实测「判定无法执行」；`dirName ?? []`（有默认 token 的字段落容器）实测「判定无法执行」。首字符 `(` 归「判定无法执行」与四份文档文字逐条对得上。**成立。**
5. **副作用**：`config` / `docs` / `faces` / `barrel` 四段 RC=0；全量只余基线；四处既有探针零回归；真实仓三处裸 `?? []` 仍 0；同行分号后语句（`?? []; foo()`）读数 base 与 HEAD 同为 1 条（见 FYI，非本轮引入）。

## 阻断

### Blocker（1 条）· 整行注释使折行面静默 0，与 design 与回执的判据文字相反

- **事实**：`?? []` ⏎ `/* 注释 */` ⏎ `?.concat(x)`（`[0]` / `||` 同）实测 0 条；同一段代码去掉注释行即 1 条。多行块注释（`/* … */`）同样 0。base 也是 0，但 base 没有任何折行面——本轮把「折行」补上了，却把「注释行不构成边界」这一半漏了，同时把这条判据写进了 `design.md:613`（本轮新增「纯注释行跳过」）与 `fix-13.md` 的「判据」段。
- **根因**：`checkSecondDefault()` 拿到的 `lines` 是 `codeLines(text)`（`:976`）的产物，整行注释在进 `fallbackStatementEnd()` 之前已被抹成空串；于是 `:1531` 的 `lines[cursor].trim() === '' → break` 把注释行当语句边界，而 `COMMENT_LINE`（`:1517`）永远等不到以 `//` / `/*` / `*` 起首的行——它是死常量。同一条 ASI 表达式因此在两种写法下读数不同：注释后接 `.concat` 会经共享 `statementEnd()` 的 `nextCodeLine()`（跳过空串）折进去（X2=1），接 `?.` / `[` / `||` 就断（N9/X5/X6=0）。
- **影响面**：仅限「读不出默认 token、靠中性空值族放行」的字段（如真实仓 `configProviders`）——这类字段上，第二处默认值被注释隔开就静默放行，正是 review-14 那条阻断要收的口子。有默认 token 的字段上裸 `[]` 本就报 U，折叠与否不改命中（X4）。
- **要求**：二选一，且文档与实现必须同宽——(a) 让 `fallbackStatementEnd()` 把整行注释当透明（需拿到未被 `codeLines()` 抹掉注释的行序列，或在 strip 阶段留下可区分的标记）；(b) 若认定注释行即边界，则删掉 `design.md:613` 的「纯注释行跳过」、改掉 `fix-13.md` 的判据段，并在 `1-host:60` / `门禁规范:23` / `requirements` 10.4 里把边界写成「空行与注释行」。(a) 与 design 原意一致，推荐 (a)。另需给探针补反向/正向各一例（注释行隔开的续接）——现 35 例无此覆盖，故该声称无守护。

## 非阻断

- **Suggestion · 「空行即语句边界」对 `.` 起首续行不成立**：`1-host:60`、`门禁规范:23`、`requirements` 10.4、`design.md:613` 本轮新写「空行即语句边界」，但空行后接 `.concat(x)` 实测 1 条（X1；注释后接 `.` 亦 1 条，X2），因共享 `statementEnd()` 的 `nextCodeLine()` 跳过空行。代码侧其实更贴近 ASI 语义（空行不终结表达式），错的是这句文档；建议把边界句改成按层描述（「空行不强制断句；以标识符 / 关键字起首的行为新语句；`.` 链跨空行仍属同一表达式」），或统一两层的空行策略。
- **Suggestion · `COMMENT_LINE` 是死常量**：`:1517` 的常量对整行注释不可达（见阻断根因），修阻断时一并收口——留着会让人以为注释行已被判定面覆盖。
- **FYI · 同行分号后语句并入形状**（既有基线，非本轮引入）：`const a = config.configProviders ?? []; foo()` 实测 1 条「再写回退字面量」，形状被整行 `join` 拉到 `[]; foo()`；同理尾注释 `?? [] // note` 实测 0（正确，因注释被 strip）。base 同读数，可留待后续轮次。
- **FYI · 探针反向对照只覆盖两类**：`a18-anchor` 34/35 只盖「新语句」与「空行分隔」，未盖回执声称的「注释行跳过」；建议随阻断修复补例。
- **FYI · 回执与实测不符的点名**：`fix-13.md` 的「空行即边界、注释行跳过」与「反向对照（折行后新语句、调用新语句、空行分隔）各 0」两句，前者两个分句都与实测不一致（注释行不是跳过而是边界；空行对 `.` 不构成边界）。
