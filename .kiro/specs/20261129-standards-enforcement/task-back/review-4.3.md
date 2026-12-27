---
STATUS: REJECTED
TASK: 4.3
MODEL: opencode-go-2 / deepseek-v4.1-flash / high
REVIEWED_AT: 2026-12-01
---

## Review Verdict
- VERDICT: REJECTED
- TASK: 4.3
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -r --workspace-concurrency=1 test` RC=0，271 files / 5589 tests；本票有代码改动，故重跑）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Static checks: PASS（`check-repo` 20 段 / `lint` / `typecheck` / `check:standards` / `fmt:check` 全 RC=0；`未复核`=0）
  - Boundary: WITHIN（`tasks.md` 0 行、`docs/门禁规范.md` numstat 1/1 仅 NAME 行、`scripts/lib/src-scan.mjs` 0 行；无探针残留）
  - Boundary audit: 结构偏差 1 处（新增 `oxlintrc` 段未在设计 22 段口径处登记）
  - RED phase: N/A（规则面任务）
- FINDINGS:
  1. **Critical · `returnsOnlyNull` 是可绕过后门（C）**：`.ts` 内 `export function NullBody() { return null }` 与 `export function NullAnnotation(): null { return null }` 实测 `dsh(identifier-case)` **零条目**，同文件 `export function DoThing(): void {}` 报「用 PascalCase 声明函数…」（RC=1）。即「加一句 `return null`」即可让任意 PascalCase 函数逃过 NAME-7 ③ 面；判据没有任何「该名字确被当组件使用」的外部信号。条款第 100 行把该形态写成放行口径，但绕开成本为零。
  2. **Important · 函数值声明整面未判 + `SCREAMING_SNAKE` 豁免越界（C）**：`.ts` 内 `export const ArrowPascal = () => 1` 零条目——`checkVariableName` 的 `isFunctionValue` 直接 return，注释称「组件与函数由函数面判」，但 `FunctionDeclaration` visitor 看不到箭头 / 函数表达式，该承接面不存在；`class SomeClass { MAX_VALUE() {} }` 亦零条目（`checkNotPascal` 对 `SCREAMING_SNAKE` 一律放行，方法名不是常量名）。
  3. **Important · 三处登记面未判写成已判（D）**：`docs/门禁规范.md` NAME 行、`todo §12.2`、`inventory.md:88` 均把「函数 / 类方法 / 变量禁 PascalCase」写成已判，剩余面只列「组件正面向 + 对象字面量方法键」；F2 的两处子面（函数值声明、SCREAMING 方法名）未登记——与第 3 轮 F2 同类。三项已列事实本身成立：NAME-5 多声明符（`valueExportNames` 正则 `src-scan.mjs:197-201` 只捕首个声明符）、组件正面向（`.tsx` 内 camelCase 函数零条目）、对象字面量方法键（visitor 只有 `MethodDefinition`）。
  4. **Important · A 的新增段是未登记的结构偏差**：`design.md:384` 定「`SEGMENTS` 18→22」、`:183` 点名的四个新段是 `routes`/`views`/`degrade`/`artifacts`；实况 4.1 已加 `artifacts`（`inventory.md:100` 记 19 项），本票再加 `oxlintrc` → 收口为 **23 段**，比设计多 1。`inventory.md:82` 只写「新增 `oxlintrc` 段…20 段全绿」，未写这是设计段表之外的第 5 个新段、未写与 22 段的差额来源；`tasks.md` 零改动故无差异登记。落点判断：该判据读 `.oxlintrc.json` 这一配置文件，既有 `config` 段就是配置文件段（tsconfig / tsdown / vitest），**本可落在既有段**；坚持独立段则必须登记差额。
- REMEDIATION:
  1. （F1）把 `returnsOnlyNull` 改成不可绕形态：放行需**外部组件使用信号**（该名字在仓内作为 JSX 元素名 / `createElement` 首参 / 组件槽位值出现），仅「本函数 `return null`」不得放行；或按 `规范维护.md` §2.4 收窄正文删去该形态。成对负例：`.ts` 内 `function AnyName() { return null }` → RC=1；`ForkEntrySessionProbe`（`packages/dsh-git-worktree/src/client/index.ts:431` 槽位引用）与 `SeatDouble`（`session-path.spec.ts:302` `createElement` 首参）→ RC=0。若两者按新形态仍红，须按 §2.4 报裁决，不得再加白名单。
  2. （F2）`isFunctionValue` 不再整面豁免：函数值声明同样进 ③ 面（组件放行与 F1 同一信号）；`SCREAMING_SNAKE` 豁免只留常量面（`checkConst`），从 `checkFunctionName` / `checkNotPascal` 移除。成对负例：`.ts` 内 `const DoThing = () => 1` → RC=1、`function MAX() {}` → RC=1、`class X { MAX_VALUE() {} }` → RC=1；`const MAX_SIZE = 1` → RC=0、`.tsx` 内 `const SettingsCard = () => null` → RC=0。判不动则按 §2.4 报裁决并如实登记。
  3. （F4）在 `inventory.md` 的差异处补一行：`oxlintrc` 段是设计段表（`routes`/`views`/`degrade`/`artifacts`）之外的第 5 个新段，收口段数为 23 而非设计 22，写明差额来源与「本可落 `config` 段」的取舍；`tasks.md` 保持零改动、不改 `design.md`。
  4. （F3）三处登记面同步到实况：要么按 2 修好后再写「函数 / 类方法 / 变量禁 PascalCase」，要么把函数值声明与 SCREAMING 方法名两处子面列入「剩余未覆盖面」。
  5. 复跑：`node scripts/check-repo.mjs`（20 段）、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check:standards`、`pnpm fmt:check` 全 RC=0；`grep -c 未复核`=0；`git status` 无探针文件。
- SUMMARY: B（15 处别名撤 export 且真消费）与 C 的存量改名（`Ctor`→`ctor`、零行为变化）已成立，但 C 新增的 `returnsOnlyNull` 靠一句 `return null` 即可绕过、函数值声明整面未判却登记成已判，且 A 的第 20 段未在设计 22 段处登记——三项须整改后重审。

## 1 机械检查（本人实跑，2026-12-01）

| 命令 | 读数 |
| --- | --- |
| `pnpm -r --workspace-concurrency=1 test` | **RC=0**，271 files / 5589 tests，`failed` 零命中（日志里唯一的 `FAIL` 是用例标题） |
| `node scripts/check-repo.mjs` | RC=0（`扫描 20 段`） |
| `pnpm lint` | RC=0 |
| `pnpm typecheck` | RC=0 |
| `pnpm check:standards` | RC=0（143 条条款、21 条规则登记 / 21 条启用） |
| `pnpm fmt:check` | RC=0（741 files） |
| `grep -c '未复核' docs/standards/1-common-命名与目录.md` | 0 |
| `git diff --numstat docs/门禁规范.md` | `1 1`（只 NAME 行） |
| `git diff --stat tasks.md` / `src-scan.mjs` | 空 |

## 2 独立复算（自建探针，用完已删，`git status` 无残留）

| # | 注入（`packages/dsh-ui-plus/src/client/probe-case-a.ts`） | 读数 |
| --- | --- | --- |
| P1 | `function Bad_Name(): void {}` | 报「用下划线连接词命名」 |
| P2 | `function DoThing(): void {}` | 报「用 PascalCase 声明函数、方法或变量」 |
| P3 | `export let BadVar = 'z'` | 报同上 |
| P4 | `function goodName(): void {}` | 零条目（正例放行） |
| P5 | `export const ArrowPascal = () => 1` | **零条目**（函数值声明整面未判，见 F2） |
| P6 | `export function NullAnnotation(): null { return null }` | **零条目**（后门，见 F1） |
| P7 | `export function NullBody() { return null }` | **零条目**（后门，见 F1） |
| P8 | `class SomeClass { MAX_VALUE(): void {} }` | **零条目**（SCREAMING 豁免越界，见 F2） |
| P9 | `probe-case-b.tsx`：`function SettingsCard(): null` / `DoThing` / `lowerCamel` | 全部零条目（组件三形态与正面向口径如登记） |

A 的成对负例（自跑）：`.oxlintrc.json` 临时加 `**/tmp/**` → `check:repo` RC=1（1 处，报 `R-1-CM-NAME-1`）；`git checkout` 撤销 → RC=0。判据本身成立。

## 3 逐项核实

- **B 已撤干净**：15 个名字逐名 `export`=0、`import`=0（`rg` 逐名计数）；四处 spec 文件的别名去 `export` 后由 `const TYPE_CONTRACTS: [<别名>…] = [true…]` 元组标注消费，值在新增 `it('全部成立')` 里 `expect(...every(Boolean)).toBe(true)`；无 `void X` / `as any` / `@ts-expect-error`（定向 grep 零命中）。`Assert<T extends true> = T` 使任一断言为假即在别名处 tsc 报错——真实消费，非假消费。
- **C 的存量整改零行为变化**：`sounds.ts` / `audio.ts` 的 diff 只有 `Ctor`→`ctor` 四处标识符替换，无逻辑变更；两处槽组件（`ForkEntrySessionProbe`、`SeatDouble`）未被改动，仅被新判据放行；`pnpm test` RC=0。
- **D 三项事实**：NAME-5 多声明符真（`valueExportNames` 的 `export (const|let|var|…) NAME` 正则只取首个）；组件正面向真（`.tsx` 内 camelCase 函数零条目）；对象字面量方法键真（visitor 只有 `MethodDefinition`，对象方法不在判定面）。问题不在三项，而在 F2 的两处子面未列。
- **越界**：`tasks.md` 零改动、`docs/门禁规范.md` 仅 NAME 行、`scripts/lib/src-scan.mjs` 零改动；`scripts/check-standards.mjs` 只有上一轮的 `INDEX_FILE` 改名。

## 4 证据路径

- 本文与 `task-back/impl-4.3.md`、`task-back/verify-4.3.md`
- 本人实跑输出：`/tmp/r43r4-{repo,lint,tc,cs,fmt,test}.log`、`/tmp/r43r4-summary.txt`
- 探针文件 `probe-case-a.ts` / `probe-case-b.tsx` 已删除（未入库）
