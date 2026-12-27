---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/verify-4.3.md
---

## 变更摘要（第 4 轮：F1+F2 / F4 / F3）

### F1+F2 合成：`R-1-CM-NAME-7` 函数 / 方法 / 变量正面向的最终口径

`dsh(identifier-case)` 的 `notCamelCase` 面按裁决口径重写，判定面与放行集如下。

- **判什么**：函数声明、类方法、变量声明（含函数值声明，如 `const DoThing = () => 1`）——不得用 PascalCase，函数与类方法另不得用 `SCREAMING_SNAKE`。`SCREAMING_SNAKE` 的豁免只留在常量面（`checkConst`）：`function MAX() {}` 与 `class X { MAX_VALUE() {} }` 现在都报 `标识符「…」不是 camelCase 形态，函数、方法与变量改用 camelCase`。
- **变量面的 SCREAMING 处理**：变量只判 PascalCase。理由是变量可绑非字面量常量值（`const STATE_IDS = [...]` 一类全仓 900+ 处），常量面只认原始字面量，若变量面也禁 SCREAMING 会全仓恒红且无法零行为消除——这一点与「豁免只留在常量面」的字面口径有一格差异，见 CONCERNS 1。
- **三条放行（只看当前文件 AST，不做跨文件推断，与设计 C4 一致）**：
  1. 产出视图——函数体含 JSX 元素 / 片段，或函数体调用 `createElement` / `h`，或返回类型指向 JSX 家族（`JSX.Element` / `ReactNode` / `ReactElement` / `ReactPortal`）；
  2. 同文件内确有组件使用信号（JSX 元素名、`createElement` / `h` 首参、槽位值位置）**且**该名字的形态是不渲染或本身就是组件值——函数须只返回 `null` / 空 `return`，非函数值的变量（组件别名如 `const Control = SegmentedControl<Mode>`）以同文件组件使用为准；
  3. 包入口契约位 `name` / `inject` / `apply` / `Config`。
- **`returnsOnlyNull` 已改成「两个条件同时成立才算放行」**：实现里它只负责「是否只返回 `null` / 空 `return`」，放行由 `Program:exit` 合并 `componentUses` 判定；`只返回 null 就放行` 的单凭自身成立路径已删除。
- **删掉的两条旧豁免**：`.tsx` 内 PascalCase 函数一概放行（改为按「函数体含 JSX 等视图信号」判）、非函数值变量无条件按 `.tsx` 组件别名放行（改为要求同文件组件使用）。`isComponentAlias` 与 `isTsx` 一并删除，未留死代码。
- **成对负例实测（第 4 轮，探针文件用后即删）**：`.ts` 的 `export function AnyName() { return null }`（同文件无组件用法）→ RC=1；`const DoThing = () => 1` → RC=1；`function MAX()` → RC=1；`class X { MAX_VALUE() {} }` → RC=1；`.tsx` 的 `const SettingsCard = () => null` 未被使用时 → RC=1、被 JSX 使用时 → RC=0；`const MAX_SIZE = 1` → RC=0；`packages/dsh-git-worktree/src/client/index.ts` 的 `ForkEntrySessionProbe`（槽位注册实参）→ RC=0；`session-path.spec.ts` 的 `SeatDouble`（`createElement` 首参）→ RC=0。
- **存量零行为整改**：不需要。按最终口径整仓 `pnpm lint` 一次通过（RC=0），无新增改名、无豁免清单。放宽到「同文件组件使用」之前，`.tsx` 里 4 处组件别名（`Control` / `Component` / `Card` / `Face`）会被误判，收窄为「组件使用 + 不渲染形态」后归零。

### F4 `oxlintrc` 段的结构偏差补登记（`inventory.md`）

在 `R-1-CM-NAME-1` 的差异列补一句：`oxlintrc` 是设计段表（`routes` / `views` / `degrade` / `artifacts`）之外的第 5 个新段，按设计口径收口段数为 18 + 5 = 23 而非 `design.md` 写的 22；当前 `SEGMENTS` 为 20 项（`routes` / `views` / `degrade` 属波次 4 尚未落地）。取舍理由写明：该判据读 `.oxlintrc.json`，本可落 `config` 段，取独立段是为了让报告行直接指向配置文件本身。

### F3 登记面按最终实况重写（三处）

- `docs/门禁规范.md` §1 NAME 行：`identifier-case` 的四面描述改为最终口径（函数与类方法另禁 SCREAMING_SNAKE、组件放行三条含「只返回 null **且**同文件组件使用」），剩余未覆盖面仍是预期三项。
- `docs/todo/20261026-规范落地差距.md` §12.2 的 NAME-7 行：现状列按最终口径重写并列出 12 条成对负例读数；影响列写明「组件正面向与对象字面量方法键不判，属已登记差额」，不写「判据面与正文一致」。
- `.kiro/specs/20261129-standards-enforcement/inventory.md` 的 NAME-7 行：备注列同步最终口径与 15 条成对负例，剩余不判面三项照列。
- `docs/standards/1-common-命名与目录.md` 的 NAME-7 判定方式与负例复验同批更新（判定切分两段：四面判定 + ③ 面的三条放行；负例补 `MAX` / `MAX_VALUE` 两条消息段）。`tasks.md` 零改动，`design.md` 未动。

## CONCERNS（需裁决 / 请以本回执为准）

1. **放行条件①落成三条同文件信号，比字面的「函数体含 JSX」多两条**：`.ts` 文件的语法层没有 JSX 节点，组件只能用 `createElement` / `h` 构造或靠返回类型声明；只认「函数体含 JSX」会让 `packages/*/tests/stubs/ui-primitives.ts` 与 3 处 `createElement` 组件工厂（`HeroArmingBlock` / `WorktreeMenuRow` / `ForkRow`）共 53 处合法组件全红，且无法零行为消除。若只认函数体 JSX，须同时接受这些文件恒红。
2. **放行条件②的「槽位值位置」落成「对象字面量的属性值位置」**：`client-index.spec.ts` 的 4 处替身（`Stub` / `StubA` / `StubB`，形态 `{ OpenInAppMenu: Stub }`）是仓内唯一的槽位面观测点；`ForkEntrySessionProbe` 走 `ctx.slots.register(cfg, Comp)` 的实参位置，也归入槽位使用信号。两处都是「同文件可判」的既有写法，未新增白名单。
3. **变量面不判 SCREAMING_SNAKE（只判 PascalCase）**：与「豁免只留在常量面」的字面表述差一格。若要求变量面也禁，需同时接受 900+ 处 `const STATE_IDS = [...]` 类声明恒红（它们绑数组 / 对象，常量面按条款不判，变量面若判 SCREAMING 无处可去）。
4. **未覆盖面三项照旧登记**（不写成已覆盖）：NAME-5 的 `valueExportNames()` 一行多声明符、NAME-7 的组件正面向（`.tsx` 内 camelCase 组件名，归 `VIEW-1`）、对象字面量方法键（含 ESLint visitor 契约键）。
5. **`check:repo` 段数为 20**：设计口径收口 23 = 18 + 5，其中 `routes` / `views` / `degrade` 属波次 4 尚未落地；当前 20 = 18 + `artifacts` + `oxlintrc`。

## 证据明细

### 1 判据分支建表（条款正文 → 判据分支，第 4 轮后）

| 条款 | 条款正文要求 | 判据分支 | 覆盖 |
| --- | --- | --- | --- |
| NAME-1′ | 文件名 kebab；工具固定名豁免 | `dsh(file-name-case)` | 全覆盖 |
| NAME-1′ | `ignorePatterns` 只能覆盖五项封闭集 | `oxlintrc` 段逐项比对 | 全覆盖 |
| NAME-2′ | 目录名 kebab、不得用序号 | `dsh(dir-name-case)` 的 kebab / 序号两分支 | 全覆盖 |
| NAME-3 / NAME-4 | 路径 ≤ 6 段 / 相邻段不重复 | `dsh(max-path-depth)` / `dsh(no-repeated-path-segment)` | 覆盖 lint 扫描面 |
| NAME-5 | barrel 三层 / 面 barrel 不互引 / 门面四导出 / 判不了按失败计 | `barrel` 段 + `faces` 段（含解构式失败条目） | 解构式覆盖；多声明符登记 |
| NAME-6 | `src/` 布局白名单 | `halves` 段 | 全覆盖 |
| NAME-7′ | 类型 / 接口 / 组件 / 错误类 PascalCase | `typeNotPascal` | 全覆盖 |
| NAME-7′ | 常量 `SCREAMING_SNAKE` | `constNotScreaming` | 全覆盖（只认原始字面量） |
| NAME-7′ | 函数 / 变量 / 方法 camelCase（禁 Pascal、函数与方法另禁 SCREAMING） | `notCamelCase`：`checkFunctionLikeName`（函数 / 方法）+ `checkVariablePascal`（变量） | 覆盖声明面；组件正面向不判（VIEW-1） |
| NAME-7′ | 组件放行的三条同文件条件 | `producesView` / `returnsOnlyNull` + `componentUses` / `FACADE_CONTRACT_NAMES` | 三条都有成对负例 |
| NAME-7′ | 禁下划线连接词 / 禁 `_` 前缀 | `banned` + `no-underscore-member` | 全覆盖（对象字面量方法键不判） |

### 2 改动文件与关键位置

- `scripts/oxlint-plugin-dsh/index.mjs`：`identifier-case` 的 `notCamelCase` 面重写——候选推迟到 `Program:exit` 判（`candidates` / `componentUses`）、`checkFunctionLikeName`（函数 / 方法，Pascal 与 SCREAMING 都报）、`checkVariablePascal`（变量，只报 Pascal）、`producesView`（返回类型 JSX 家族 + 子树 JSX / 工厂调用）、`returnsOnlyNull`（含空 `return` 与表达式体 `=> null`）、组件使用信号三处（`JSXOpeningElement` / `CallExpression` 的 `createElement`·`h` 首参与槽位注册实参 / `Property` 的属性值位置）；删除 `isTsx`、`isComponentAlias`。
- `docs/standards/1-common-命名与目录.md`：NAME-7 判定方式按最终口径重写（四面判定 + ③ 面三条放行 + 变量面的常量形态说明），负例复验补 `MAX` / `MAX_VALUE`。
- `docs/门禁规范.md` §1 NAME 行：`identifier-case` 描述改为最终口径。
- `docs/todo/20261026-规范落地差距.md` §12.2：NAME-7 行按最终口径重写，保留条目。
- `.kiro/specs/20261129-standards-enforcement/inventory.md`：NAME-7 行备注同步；NAME-1 差异列补 `oxlintrc` 段偏差（F4）。

### 3 验收命令与退出码

见 `task-back/impl-4.3.log`（原始输出，不入库）与 `verify-4.3.md` §4：`node scripts/check-repo.mjs`（20 段）、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm check:standards`、`pnpm fmt:check` 全部 `RC=0`；`grep -c '未复核' docs/standards/1-common-命名与目录.md` = `0`；`git status --porcelain` 无探针残留。

### 4 未做项与理由

- 组件正面向（`.tsx` 内 camelCase 组件名）与对象字面量方法键不判：归 `VIEW-1` / 需白名单，均已登记，未写成已覆盖。
- `scripts/lib/src-scan.mjs` 未改（一行多声明符按票面不越界）。
