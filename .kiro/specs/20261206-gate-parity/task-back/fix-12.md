---
STATUS: READY_FOR_REVIEW
TASK: 10, 12, 13（整改）
RC: 0
EVIDENCE: task-back/fix-12.log
FILES_CHANGED: scripts/check-repo.mjs, docs/standards/1-host-配置与设置.md, docs/门禁规范.md, .kiro/specs/20261206-gate-parity/requirements.md, .kiro/specs/20261206-gate-parity/design.md, .kiro/specs/20261206-gate-parity/task-back/probes/a18-anchor.mjs, .kiro/specs/20261206-gate-parity/task-back/probes/a15-doc-path.mjs, .kiro/specs/20261206-gate-parity/task-back/impl-13.md, .kiro/specs/20261206-gate-parity/task-back/impl-21.md, .kiro/specs/20261206-gate-parity/task-back/fix-12.md
---

## 变更摘要

- **A（review-12 阻断 1）**：容器形态判据由「前缀 + 否定前瞻」改为整形状 `/^(?:\[\s*\]|\{\s*\})$/`（`check-repo.mjs:1414`），`TYPE_ASSERTION` 由 `as` 扩到 `(?:as|satisfies)`（`:1469`）；`?? []?.concat(x)` / `?? [] + ['a']` 由 0 → 1，`?? [] || []` / `?? [] done` 同为 1，`[]` / `{ }` / `([])` / `[] as never[]` / `[] satisfies X` / `f(config.x ?? [])` / 真实仓三处裸 `?? []` 仍 0。
- **A4 文字**：CFG-5 判定方式（`1-host…:60`）、`门禁规范.md:23`、`requirements.md:155`（需求 10.4）、`design.md:615-617`+`:750` 四处同句改准——只有形状恰好 `[]` / `{}` 才放行；带内容字面量或以容器起首的表达式报「回退字面量」，调用表达式（`f([])`、`([]).slice(0)`）报「判定无法执行」；两处 Suggestion 的结论写进同句，代码分派未改。
- **B 探针**：`a18-anchor.mjs` 21 → 28 例（RED 4 FAIL → GREEN 0/28），`a15-doc-path.mjs` 17 → 19 例（反引号包裹 / `:12` 行号后缀，各 1 条，0/19）。`?? f([])` 任务书写 0，按条款判据定为 1（见 B-6）。
- **C（review-13 B-1）**：CFG-3 标题改行为句「读取当前值当次现取，或每次调用重新快照」（`1-host…:36`），编号不变；`门禁规范.md` §1 CFG-3 行不含旧标题字样，未改。
- **D（review-13 B-2）**：`impl-13.md` 加溯源行（`:8`）、`impl-21.md:12` 指针改指旧轮次原文，命名裁定与映射见末节。
- 读数：`config`/`docs`/`faces`/`barrel` RC=0，`check-standards` 19 族 / 143 条 / 31 登记，`oxfmt --check scripts` RC=0（21 文件），`pnpm lint` RC=0，全量 `check-repo` RC=1 只剩基线 `R-1-CM-RT-14`。

目录：A `:22-54` ｜ B `:55-72` ｜ C `:73-83` ｜ D `:84-109` ｜ 验收读数表 `:110-125` ｜ 边界核对 `:126-末尾`

## 证据明细

### A. A′ 总体形状（review-12 阻断 1）

**A1 判据改整形状**（`scripts/check-repo.mjs:1414`）：

```js
const NEUTRAL_EMPTY_CONTAINER = /^(?:\[\s*\]|\{\s*\})$/
```

原写法 `/^(?:\[\s*\]|\{\s*\})(?!\s*[.[(])/` 是「前缀 − 三种续接」，只挡 `.` / `[` / `(` 三个字符，`?.`、二元运算符、续写 token 一律漏过。改后 `shape`（已由 `normalizeFallbackShape()` 剥透明包装、`codeLines()` 剥行尾注释、`normalizeFallbackToken()` 去尾随 `;`/`,`）必须恰好等于 `[]` / `{}`，其后不接任何字符。注释同步（`:1406-1413`）。

**A2 尾部断言扩到 `satisfies`**（`:1469`）：`/\s+(?:as|satisfies)\s+[\w$<>[\]{}|&,.\s]+$/`。不扩则 `[] satisfies readonly string[]` 会被整形状匹配误报成「回退字面量」。

**A3 实测收口**（探针 `a18-anchor.mjs` 28 例全 OK，`task-back/fix-12.log` §2；真实仓注入见 §4）：

| 形态（字段 `configProviders`，schema 无默认） | 改前 | 改后 | 期望 |
| --- | --- | --- | --- |
| `?? []` / `?? [ ]` / `?? { }` / `?? ([])` / `?? null!` | 0 | 0 | 0 |
| `?? [] as never[]` / `?? [] satisfies readonly string[]` | 0 | 0 | 0 |
| `?? [].concat(…)` / `?? [ ].concat(…)` / `?? {}.merge(…)` | 1 | 1 | 1「回退字面量」 |
| **`?? []?.concat(x)`** | **0** | **1** | 1「回退字面量」 |
| **`?? [] + ['a']`** | **0** | **1** | 1「回退字面量」 |
| **`?? [] \|\| []`** / **`?? [] done`** | **0** | **1** | 1「回退字面量」（以容器起首的表达式，本就该报） |
| `f(config.x ?? [])` / `f(config.x ?? ([]))` / 真实仓三处裸 `?? []` | 0 | 0 | 0 |

**A4 文字四处同步**（判据面写法一致，无新旧并存）：

1. `docs/standards/1-host-配置与设置.md:60`（CFG-5 判定方式）：豁免面改为「**只有形状恰好是 `[]` / `{}` 才放行**（容器内只有空白仍算空；成对外层括号、尾部 `!`、`as` / `satisfies` 断言按透明包装归一后判）；其余一律报出——能解析成带内容字面量或以容器起首的表达式（`[].concat(…)`、`[]?.concat(x)`、`[] + ['a']`、`[] done`）报「字段 … 在 schema 外再写回退字面量」，不能解析成字面量的表达式（命名常量，以及 `f([])`、`([]).slice(0)` 这类以容器起首的调用）报「字段 … 的回退值不是字面量，判定无法执行（解析不出回退值）」」，并以一句收 Suggestion 3：「有默认 token 的字段回落写成容器（`config.dirName ?? []`）同属『不是字面量』，报『…判定无法执行』——容器不属字面量面，与读不出默认 token 分支『带内容容器报回退字面量』是两类条目」。
2. `docs/门禁规范.md:23`（§1 `R-1-HS-CFG-` 行的 CFG-5 承载描述）：同句收成「只有形状恰好是 `[]` / `{}`、可含内部空白 / `as` / `satisfies` / 外层括号才放行，其余以容器起首的表达式按回退字面量报、调用表达式按判定无法执行报」。
3. `.kiro/specs/20261206-gate-parity/requirements.md:155`（需求 10.4）：同口径改写，保留原「A′ 修订」括注。
4. `.kiro/specs/20261206-gate-parity/design.md:615`（偏差注记追加整改二）、`:616-617`（两类条目）、`:750`（判定表 `literal` 行）。

两处 Suggestion 的结论（**只改文字、不改分派**）：S-1 `([]).slice(0)` 实测 1 条「判定无法执行」——它是调用、解析不出回退值，条款如实写成这一类；S-3 `config.dirName ?? []` 实测 1 条「判定无法执行」——有默认 token 的字段里容器不属字面量面，条款如实写成这一类，不再与「带内容容器报回退字面量」混称。

### B. 探针

**B-1 `a18-anchor.mjs` 21 → 28 例**：新增 22–28 号（`:342` 起）。RED（判据未改）4 例 FAIL、其余 24 例 OK；GREEN 0/28（`fix-12.log` §1、§2）。

| 新例 | 形态 | 期望 | RED | GREEN |
| --- | --- | --- | --- | --- |
| 22 | `?? []?.concat(x)` | 1「回退字面量」 | 0（FAIL） | 1 ✓ |
| 23 | `?? [] + ['a']` | 1「回退字面量」 | 0（FAIL） | 1 ✓ |
| 24 | `?? [] \|\| []` | 1「回退字面量」 | 0（FAIL） | 1 ✓ |
| 25 | `?? [] done` | 1「回退字面量」 | 0（FAIL） | 1 ✓ |
| 26 | `?? [] satisfies readonly string[]` | 0 | 0 ✓ | 0 ✓ |
| 27 | `?? [] as never[]` | 0 | 0 ✓ | 0 ✓ |
| 28 | `?? f([])` | 1「判定无法执行」 | 1 ✓ | 1 ✓ |

**B-6（判据说明，结论写回执）**：任务书给 `?? f([])` → 0，本轮回执定为 **1（「判定无法执行（解析不出回退值）」）**，判据两条：① 「以容器起首」按形状判——剥透明包装后首字符是 `[` / `{` 才算，`f([])` 首字符是标识符，不属该类；② 回退值是调用表达式，不在字面量面（与例 3 `?? FALLBACK`、例 13 同为「命名常量 / 表达式」一类），放 0 条等于静默放行非字面量回退，与「一律不静默通过」「豁免面钉死」冲突。该形态在改判据前后读数不变（均为 1），不是本轮引入。若评审要求回到 0，须同批改条款「命名常量、表达式报判定无法执行」一句，不能只改探针。

**B-2 `a15-doc-path.mjs` 17 → 19 例**（review-12 Suggestion 2 点名的两形态，`:151` / `:156`）：`` `dsh-fixture/src/index.ts` ``（反引号包裹）→ 1 条、`dsh-fixture/src/index.ts:12`（行号后缀）→ 1 条，消息均为「注释里的仓内路径须基于仓根写全路径：dsh-fixture/src/index.ts → packages/dsh-fixture/src/index.ts」；0/19（`fix-12.log` §3）。两例锁住 `PATH_TOKEN_CHAR` 的两种现实写法都不逃出判定面（行号后缀被 `COMMENT_PATH` 在扩展名处收口，反引号本就被排除在 token 字符类外）。

### C. CFG-3 标题（review-13 B-1）

`docs/standards/1-host-配置与设置.md:36`：

```diff
-## R-1-HS-CFG-3 · 现值经 `readConfigValues()` 现取
+## R-1-HS-CFG-3 · 读取当前值当次现取，或每次调用重新快照
```

编号、族代号、序号均不变；旧口径已在同条目正文括注（`:38`）保留，标题不留旧口径——形态与先例 `R-1-CM-DOC-6`（`a8f15386`：「注释引用的仓内路径必须真实存在」→「…：基于仓根写全路径且真实存在」）一致。`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行核对结论：全文只有「`R-1-HS-CFG-3` 的正向面（跨函数捕获…）」一处引用（`:23` 第 6 折），**不含旧标题字样**（`grep -n '现值经' docs/` 命中 1 处，即被改的标题行本身），故该行未改。

### D. 回执命名与断链（review-13 B-2）

**D-1 溯源行**（`task-back/impl-13.md:8`，正文首行、YAML 头之后）：

> 溯源：本文件原为旧轮次回执（任务 6 第 8 轮整改），本轮按任务号覆盖为任务 13 的回执；原文见 `git show 7a53d001:.kiro/specs/20261206-gate-parity/task-back/impl-13.md`。

旧文开头经 `git show 7a53d001:…/impl-13.md` 核对为「# impl-13 · 任务 6 第 8 轮整改（段内抹平换行 / 收尾约束 / 空白行分段 / HTML 注释 / 四处契约对齐）」，与 review-13 所述一致。

**D-2 指针**（`task-back/impl-21.md:12`）：`（impl-13.md）` → `（原 \`impl-13.md\`，旧轮次回执，原文见 \`git show 7a53d001\`）`。该行引用的内容（全角 `。；，！？` 与半角 `.;,!?`）确在旧文内，指针不再指向被覆盖的新内容。

**D-3 命名裁定（控制器裁定，本轮执行）**：本轮回执按**任务号**命名（`impl-<任务号>.md`），旧回执按**轮次号**、两者以 **git 历史**区分；**不回改历史文件**。任务 13 是两者第一次撞号，故只对撞号处补溯源，不批量改名。

映射（以各文件自身的 TASK / 轮次标题与 git 历史为准）：

| 文件区间 | 编号口径 | 内容 |
| --- | --- | --- |
| `impl-1.md` … `impl-12.md` | 任务号（与轮次号恰好同值） | 任务 1–5、6（`impl-6`、`impl-7`）、8–12 的实现回执 |
| 旧 `impl-13.md`（`7a53d001`） | 轮次号 | 任务 6 第 8 轮整改 → 原文 `git show 7a53d001:…/impl-13.md` |
| 新 `impl-13.md`（`684a7288` 起，本轮补溯源） | 任务号 | 任务 13（条款口径 CFG-3 / DOC-6） |
| `impl-14.md` … `impl-24.md` | 轮次号 | 任务 6 第 9–19 轮整改 |
| `impl-25.md` / `impl-26.md` | 轮次号 | 任务 6 收尾 / 收口 |
| `impl-27.md` … `impl-31.md` | 轮次号 | 任务 7 初次与第 1–4 轮整改 |
| 本轮起新回执 | 任务号 | `fix-<任务号>.md`（本文件 `fix-12.md` 即 10 / 12 / 13 整改） |

后续引用旧轮次回执一律写 `git show <提交>:<路径>`，不写裸文件名——裸名会随同名覆盖失效（本轮 `impl-21.md` 的修法即此）。

### 验收读数表（`task-back/fix-12.log`，逐条实跑）

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` / `docs` / `faces` / `barrel` | 0 / 0 / 0 / 0 | 各「扫描 1 段 / 9 包」 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 登记、31 启用（标题改动后一致） |
| `npx oxfmt --check scripts` | 0 | 21 files |
| `pnpm lint` | 0 | 0 行输出（`--deny-warnings`） |
| 探针 `a18-anchor` | 0 | 0 / 28（RED 时 4 / 28 FAIL） |
| 探针 `a15-doc-path` | 0 | 0 / 19 |
| 探针 `a10-compose` / `a5-cross-fn` / `a5-cache-gap` | 0 / 0 / 0 | 0/6、0/14、4/4（零命中） |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一 1 处：`packages/dsh-figma-mcp/src/shared/config.ts` `R-1-CM-RT-14`（基线） |
| 端到端：三处裸 `?? []` 保持 | 0 | 零条目；`git status --porcelain packages/` 空 |
| 端到端：`route-domain.ts:246` 改 `?? []?.concat([])` | 1 | 1 条「字段 configProviders 在 schema 外再写回退字面量」；`git checkout --` 后 RC=0、`packages/` 空 |
| 端到端：同处改 `?? [] + []` | 1 | 1 条同消息；还原后 RC=0、`packages/` 空 |

### 边界核对

- **条款正文与编号未改**：`docs/standards/**` 只动 `1-host-配置与设置.md` 三行（`:36` 标题、`:60` 判定方式、`:62` 负例复验追加）；`check-standards` 143 条 / 31 登记不变，`git diff -- docs/standards | grep -c '^[-+]## R-'` = 2（同一行的一删一增，标题行），无新增 / 删除条款。
- **`tasks.md` 未改**：`git status --porcelain` 无 `tasks.md`；本轮只回填条款与判据，不动任务表。
- **`packages/**` 未改**：注入两例均 `git checkout --` 还原，`git status --porcelain packages/` 空输出；`config` 段 RC=0。
- **不入库材料**：`task-back/fix-12.log` 与 `review-*.md` 不在提交清单（`.log` 被 `.gitignore` 覆盖，`review-*.md` 属评审方产物）。
- **判据面与外层无扩散**：`checkDefaultConfigMisuse()` / `cfg-ast.mjs` / `docs`/`faces`/`barrel` 段零改动；`TYPE_ASSERTION` 只被 `normalizeFallbackShape()` 使用（全仓 2 处引用）。
- 判不了的项：无。唯一偏离任务书数值的是 B-6（`?? f([])` 0 → 1），判据与理由已写在上文，未改代码迎合数值。
