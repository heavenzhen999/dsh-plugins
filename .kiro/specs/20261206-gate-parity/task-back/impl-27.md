# impl-27 · 任务 7（判据 A17：一句多声明符按顶层逗号切分）

## 判据落点

- `scripts/lib/src-scan.mjs` 的 `valueExportNames()`：第三个循环改为连关键字一起捕获，
  `const` / `let` / `var` 走新增的 `splitDeclarators(text, from)` 把第一个声明符之后的声明符
  按**顶层逗号**全量读名；`function` / `class` / `enum` 不受影响。
- `splitDeclarators()`：逐字符扫描，跳过 `()[]{}` 嵌套、引号字符串、模板串（含 `${}` 嵌套）、
  正则字面量与行 / 块注释；顶层 `;` 或顶层换行结束语句（换行前是逗号或运算符算续行，故
  `oxfmt` 折行的多声明符同读）；泛型实参的尖括号按「紧贴标识符、其后无空白」识别。
- 切不出（解构模式、未闭合的括号 / 字符串 / 模板 / 注释、声明符不以标识符开头）→
  `{ ok: false, reason }`，由 `valueExportNames()` 收进 `unresolvable`。
- `scripts/check-repo.mjs` 的 `checkFacadeWhitelist()`：解构 `unresolvable` 后按「判不了按失败计」
  报 `R-1-CM-NAME-5`「包入口的值导出名无法静态核对（判定无法执行）：…」，行号由新增的
  `lineOfOffset()` 从偏移换算。**不退回「只取首个」**。

## 负例配方与读数（`task-back/probes/name5-multi.mjs`，6 条 0 失败）

注入非共享包 `packages/dsh-ui-plus/src/index.ts` 末尾，跑 `node scripts/check-repo.mjs faces`：

| 写法 | 读数 |
|---|---|
| `export const probeFacadeA = 1, probeFacadeB = 2` | RC=1，两条「白名单外的值符号」（A、B 各一条） |
| `export const probeFacadeC = 1,` ⏎ `  probeFacadeD = 2`（oxfmt 折行） | RC=1，C、D 各一条 |
| `export const probeFacadeE = 1, { probeFacadeF } = { … }` | RC=1，「第 2 个声明符是解构模式，导出名读不出」 |
| `export const { probeFacadeG } = { … }`（既有判据，防回归） | RC=1，「包入口出现解构式导出」 |
| `export const probeFacadeH = new Map<string, number>()` | RC=1，只一条（泛型里逗号不误切，无 `number` 伪名） |
| 还原 | RC=0，基线 md5 `48bd2dd0eb3f30f2952eeff9af2b7414` 未变 |

现状（全仓包入口都是单声明符）`faces` 段零命中。

## 回填

- `R-1-CM-NAME-5` 的 `**判定方式**`：补「一句多声明符按顶层逗号全量读名」的读法（含跳过面、折行、
  泛型尖括号）与「切不出按判定无法执行报失败条目、不退回只取首个」。
- `R-1-CM-NAME-5` 的 `**负例复验**`：追加本例读数（2026-12-07）。
- `docs/门禁规范.md` §1 的 `R-1-CM-NAME-` 行：差额句去掉 `R-1-CM-NAME-5` 的一行多声明符，
  改记「已落地：一句多声明符按顶层逗号全量读名」。
- `docs/todo/20261026-规范落地差距.md` §12.2 该行追加闭合结论；§13.2 的未闭合清单把
  `R-1-CM-NAME-5` 的一行多声明符标为已闭合（指向 §12.2 结论）。

## 读数

- `node scripts/check-repo.mjs faces`：RC=0（扫描 9 包）。
- `node scripts/check-repo.mjs`：RC=1，只剩基线 `R-1-CM-RT-14`（`dsh-figma-mcp/src/shared/config.ts`，非本任务引入）。
- `node scripts/check-standards.mjs`：RC=0（19 族 / 143 条 / 31 登记 31 启用）。
- `pnpm fmt:check`：RC=0（719 文件）；`pnpm lint`：0 warning / 0 error。

## 边界与残余面

改动面：`scripts/lib/src-scan.mjs`、`scripts/check-repo.mjs`、`docs/standards/1-common-命名与目录.md`、
`docs/门禁规范.md`、`docs/todo/20261026-规范落地差距.md`、`tasks.md`、`task-back/**`；`packages/**` 零改动。

残余面（已写进实现注释，不静默）：无空白书写的比较式（`export const x = a<b`）会被当泛型实参开括号，
读数表现为**多报**一条名字；比较运算符前有空白时不进嵌套计数。真实影响面仅包入口的初始化式，
现状仓内无此形态。
