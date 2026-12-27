---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.log
---

## 变更摘要

- `scripts/check-repo.mjs`：`checkNamespaceLiterals()` 由行文本 `matchAll` 改为 `src/**` 语法树（`parseOnce()` 缓存与 CFG-2 / -3 / -6 共用一棵树）；「上报」与「计数」分两条通道——字面量命中一律全量上报并带 `carrier` 字段（`report({ kind: 'literal', line, value, carrier })`），只有 `carriers` 筛选额外要求 `carrier === true`；值比对面因此覆盖 `src/**` 全部同形字面量，与位置无关（函数体 / 默认导出 / 类属性里的错误值同判），不再被承载谓词收窄。
- 承载位口径：字面量沿括号 / `as` / 类型断言 / `satisfies` / 非空断言向上剥掉透明包装后，父节点是 `const` 变量声明的初值才算一处承载（`isCarrierLiteral()`，`const` 由 `declarationList.flags & ts.NodeFlags.Const` 判）；拼接、模板串、数组字面量、调用实参里的同值片段不计承载（落在模块级 `const` 语句上时由初值形态那一支报「判定无法执行」）——合规常量不再被片段带出「出现 2 次」误报；`let` / `var` 初值不计承载，它们的值字面量照旧参与值比对。
- 初值形态支收窄回 `const`（`declarationList.flags & ts.NodeFlags.Const`），`let` / `var` 不在命名空间常量的判据面内；模块级、标识符名两条保持，片段只在声明符自身上判（同一语句的兄弟声明符带片段时不把合规初值报成非字面量）。
- `docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-4`：**判定方式**行按三个面就地拆分——值比对面（`src/**` 全部同形字面量，位置不限）、计数面（只认独立取值位 / 承载位的 `const` 初值，片段与 `let` / `var` 不计）、判定无法执行面（模块级 `const` 初值非单一字符串字面量且声明符自身含片段）；**负例复验**行追加 2026-12-07 承载位读数与本轮三面拆分读数。
- `design.md` 判据面小节按实现改写：计数口径与承载位置口径两条合成一句「值比对覆盖 `src/**` 全部同形字面量；出现计数只认独立取值位（承载位）的 `const` 初值」；集成条摘掉已删的 `checkNamespaceExpression()`、写成一趟遍历互不短路。
- 未改 `CFG_NAMESPACE` 编号、既有两条消息、其它条款与其它段；未创建提交、未改 `tasks.md`；无 mock / 桩 / 占位。

## 证据明细

### 1. 实现落点

- `checkNamespaceLiterals(pkg, dir)`（`scripts/check-repo.mjs:1265`）：逐文件 `parseOnce()`，解析失败按 `addParseFailure(CFG_NAMESPACE, result)` 报出；全包收齐 `hits` 后统一出条目。
- `collectNamespaceHits(sourceFile, report)`（`:1317`）：一趟收两类命中——① 值形如命名空间值的 `StringLiteral`，**全量收**并带 `carrier: isCarrierLiteral(node)`（承载位判定 `:1370`，透明包装识别 `isTransparentWrapper()` `:1351`）；② 模块级 `const`、标识符名、初值非单一字符串字面量（`isSingleStringLiteral()` `:1391`）且该声明符自身含命名空间字面片段的声明（片段不外溢到兄弟声明符）。
- 上报与计数分通道：`checkNamespaceLiterals()` 的条目分支对 ① 全量生效（值比对面），`carriers` 筛选是 `hit.kind === 'literal' && hit.value === entryId && hit.carrier === true`，计数分支同样带 `hit.carrier === true` 守卫（非承载位的同值片段不吃计数条目）；`isCarrierLiteral()` 在「父节点是变量声明初值」之上再要求 `const`（`ts.isVariableDeclarationList(parent.parent) && flags & ts.NodeFlags.Const`），`let` / `var` 初值不计数。
- 条目分支互斥、不叠加：非字面量初值 → 「命名空间值不是字面量，判定无法执行（解析不出命名空间值）：改为单一字符串字面量，拼接 / 模板 / 数组 join 一律不接受」；缺条目 `id` → 「缺 cordis.patch.yml 的条目 id，命名空间无从比对」；值不等 → 「命名空间「…」与 patch 条目 id「…」不一致」；值相等且 `carriers.length > 1` → 每处一条「命名空间「…」在本包出现 N 次，不得多处承载：只保留单一常量，其余处改为引用它（R-1-HS-CFG-4）」。
- 计数面与初值形态判定都按节点形态定，不按行文本猜；两轮探针行号分别为第一轮 `:424`、第二轮 `:423`（各自当时的文末追加行），读数与还原结论一致。

### 2. RED → GREEN 与负例读数

| 轮次 | 负例 | 命令 | RC | 读数 |
|---|---|---|---|---|
| 一轮 | 基线（改动前） | `node scripts/check-repo.mjs config` | 0 | 0 条 |
| 一轮 | RED：`cost-panel/src/shared/config.ts` 文末追加同值 `NS_PROBE` | 同上 | 1 | 2 条（`:27` / `:424`），消息「在本包出现 2 次」 |
| 一轮 | `const NS_BAD = 'heavenzhen999-' + 'dsh-cost-panel'` | 同上 | 1 | 1 条「判定无法执行」 |
| 一轮 | `i18n/index.ts:27` 改成 `…-wrong` | 同上 | 1 | 1 条「不一致」，不叠加计数 |
| 一轮 | 注释同值 + `tests/ns-probe.test.ts` 同值 | 同上 | 0 | 0 条（排除面成立） |
| 二轮 | 同值片段：`const NS_CAT = 'heavenzhen999-dsh-cost-panel' + ''` | 同上 | 1 | 1 条「判定无法执行」（`:423`）；`:27` 不被报「出现 2 次」 |
| 二轮 | 模板串：`` const NS_TPL = `heavenzhen999-dsh-cost-panel` `` | 同上 | 1 | 1 条「判定无法执行」（`:423`） |
| 二轮 | 数组 `join`：`const NS_JOIN = ['heavenzhen999', 'dsh-cost-panel'].join('-')` | 同上 | 1 | 1 条「判定无法执行」（`:423`） |
| 二轮 | 透明包装：`const NS_WRAP = ('heavenzhen999-dsh-cost-panel' as const)` | 同上 | 1 | 2 条（`:27` / `:423`，包装内仍是承载位，两处承载） |
| 二轮 | `let` / `var` 拼接：`let NS_LET = …` / `var NS_VAR = …` | 同上 | 0 | 0 条（不在命名空间常量的判据面） |
| 二轮 | 还原全部探针 | 同上 | 0 | 0 条 |
| 二轮 | 原负例回验：同包再写一个同值常量 | 同上 | 1 | 2 条（`:27` / `:423`），与一轮读数同构 |
| 二轮补正 | 兄弟声明符：`const NS_OK = 'heavenzhen999-dsh-cost-panel', VERSION = 1` | 同上 | 1 | 2 条计数（`:27` / `:423`），**无**「判定无法执行」误报 |
| 二轮补正 | 兄弟声明符 + 真片段：`const NS_BAD2 = 'heavenzhen999-' + 'dsh-cost-panel', VERSION = 1` | 同上 | 1 | 1 条「判定无法执行」 |
| 三轮 | 错误值字面量落在函数体 / 默认导出 / 类属性 | 同上 | 1 | 3 条「不一致」（`:425` / `:427` / `:429`），与 HEAD 同读数 |
| 三轮 | `export let` / `export var` 的同值初值 | 同上 | 0 | 0 条（`let` / `var` 不计承载，与同包已有常量并存也不出「出现 2 次」） |
| 三轮 | `export let` 的错误值 | 同上 | 1 | 1 条「不一致」（值比对面覆盖 `let`） |
| 三轮 | 两处同值 `const` + 一处同值拼接片段 | 同上 | 1 | 2 条计数（只数承载位，`:27` / `:424`）+ 1 条「判定无法执行」（`:425`），片段不算第 3 处承载 |
| 三轮 | 还原全部探针 | 同上 | 0 | 0 条 |

- HEAD 逐项对照（`git show HEAD:scripts/check-repo.mjs` 放同目录临时副本、同探针运行；跑完即删）：值比对面——函数体 / 默认导出 / 类属性 3 条、`let` 错误值 1 条，与本轮同数；判定无法执行面——拼接 1 条、模板串 + `join` 2 条，与本轮同数；计数面——同包再写同值 `const` 0 条（HEAD 无计数面）、`let` / `var` 同值 0 条，本轮 2 条 / 0 条。三面都不比 HEAD 更松，计数面只增不减。

- 现状各包同值字面量计数（AST，承载位）：8 个插件包各 1 处（`cost-panel:27`、`figma-mcp:34`、`git-worktree:25`、`open-design-mcp:38`、`open-in-editor:265`、`prompt-hub:20`、`session-notification:34`、`ui-plus:23`），与一轮一致。
- 排除面复核：注释不是 `StringLiteral` 节点；`tests/**` 不在 `srcFiles(pkg)` 面内；`declare module` 的接口键写成计算属性名 `[NS]: XxxKey` 时节点是标识符而非字面量，均不计。

### 3. 门禁复验

| 命令 | RC | 读数 |
|---|---|---|
| `node scripts/check-repo.mjs config` | 0 | 通过（9 包） |
| `pnpm check:standards` | 0 | 19 族 / 143 条条款 / 31 条规则登记与启用 |
| `pnpm fmt:check` | 0 | 719 文件格式正确 |
| `pnpm lint` | 0 | 无输出、零 warning |
| `node scripts/check-repo.mjs` | 1 | 仅基线 `R-1-CM-RT-14`（`dsh-figma-mcp/src/shared/config.ts`），非本任务引入 |

### 4. 文档回填（就地改写，无新旧并存）

- `docs/standards/1-host-配置与设置.md` `R-1-HS-CFG-4`：**判定方式**按三个面就地拆写——**值比对面**（`src/**` 全部同形字面量都参与比对，位置不限：常量初值、函数体、默认导出、类属性）、**计数面**（只认独立取值位 / 承载位的 `const` 初值；片段与 `let` / `var` 初值不计数）、**判定无法执行面**（模块级 `const` 初值不是单一字符串字面量且声明符自身含片段）；**负例复验**追加承载位读数（片段只出 1 条、`:27` 不被误报，模板串与 `join` 同）与本轮三面拆分读数（错误值三处各 1 条「不一致」、`let` / `var` 同值零命中、`let` 错误值 1 条）。
- `design.md` 判据面小节：计数口径与承载位置口径两条合成一句「值比对覆盖 `src/**` 全部同形字面量；出现计数只认独立取值位（承载位）的 `const` 初值」，并补「`let` / `var` 初值不计数、其值字面量照旧参与值比对」；集成条保留「同一趟 AST 遍历（`collectNamespaceHits()`）完成、原 `checkNamespaceExpression()` 已并入删除、消息文案与条目形态不变」。
- `docs/门禁规范.md` 本轮未改：一轮补的「走语法树字面量节点，判命名空间字面量 ⇄ 条目 `id` 与出现计数（AST 字面量，每包 ≤1）」与新三面口径不矛盾，承载位细节落在条款的判定方式行。

### 5. 边界与依赖

- 只改命名空间出现计数与初值形态支的判据面；未触碰 `CFG_NAMESPACE` 编号、既有两条消息、其它条款与其它段。
- 依赖任务 1（已完成并提交）：三处接口键改计算属性名的存量清理使现状计数为每包 1 处。
- `cfg-ast.mjs` 的 `unwrap()` 与 `isSingleStringLiteral()` 同构属可接受重复，该文件不在本任务边界内，未动。
- 未创建提交、未改 `tasks.md`、无 mock / 桩 / 占位。
