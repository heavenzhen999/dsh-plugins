# impl-28 · 任务 7 第 1 轮整改（评审 REJECTED → 改用语法树）

review-25 判 **REJECTED**。四条实质问题都成立，且同根：`export const` 一句多声明符在**纯文本**上
无法与比较运算符、泛型实参、正则字面量区分——逐字符切分器无论怎么补，`ok: true` 时仍会静默吞掉
第二个声明符（评审实测 `export const inject = 1<2, probeSecret = 2>1` → `faces` RC=0）。

## 整改（弃用切分器，改按语法树）

- `scripts/lib/src-scan.mjs` 回到任务 7 之前，并删掉纯正则的 `valueExportNames()` 与它专用的
  `orderedNames()`（无其它使用者；模块头注的「导出名」一并去掉）。
- `scripts/check-repo.mjs` 新增 `facadeValueExports(text)`：`ts.createSourceFile` 后逐条导出语句读
  **绑定名**——`export const|let|var` 取声明列表里每个声明符、`export function|class|enum|namespace`
  取声明名、`export default` 记 `default`、`export { a, b as c }` 取 `as` 之后的导出名、`export type`
  与 specifier 的 `type` 前缀不计、`export *` / `export * as ns` 记 `star`。
- 读不出的绑定模式进 `patterns`、`export =` 整体导出进 `unreadable`、入口有语法错误记 `syntax`，
  三者都按「判不了按失败计」报 `R-1-CM-NAME-5`。原 `destructuredExportLines()`（按行正则）随 `patterns` 一并删除。
- 因 `ts` 已在 `check-repo.mjs` 导入，无新增依赖；`src-scan.mjs` 的分层（只正则、不引解析器）也未破坏。

## 评审四条逐条对照

| 评审发现 | 现读数 |
|---|---|
| C1 `1<2, probeSecret = 2>1` 静默吞名 | 两个名字各一条，RC=1（`name5-multi.mjs` P6） |
| C2 正则含 `)` 误红 / 泛型折行多报 | `'a'.replace(/[,)]/g, '')` → 1 条（P8）；`new Map<string, number>()` → 1 条（P5） |
| I1 换行结束语句与关键字表不一致 | 语法树按语句边界读，不再有换行启发式 |
| I2 `{}` 后除号静默吞名 | 两个名字各一条（P7） |
| I3 注释里 `*/` 被当正则起首 | 注释里的样例不再算导出：0 条（P9） |
| I4 残余描述与实测相反 | 残余面消除：不再有「多报一条名字」的自述，实现无歧义形态 |

## 回填口径同步

- `R-1-CM-NAME-5` 的 `**判定方式**` 改写为「值导出名按 TS 语法树的导出语句读」并列出各形态取法。
- `**负例复验**` 的 2026-12-07 条目改写（逗号后接解构与整句解构同报「解构式导出」）。
- `docs/门禁规范.md` §1 `R-1-CM-NAME-` 行、`docs/todo/20261026-规范落地差距.md` §12.2 结论、
  `docs/todo/20261206-S1范围重算.md` 的 A17 行、`tasks.md` 第 7 项的落点 / 标题 / Boundary / 覆盖矩阵
  一并改成语法树口径（原「按顶层逗号切分」的措辞在条款 / 门禁规范 / tasks / 两个 todo 里已撤掉；
  `design.md` 与 `research.md` 属计划档，按本仓惯例以偏差注记处理，2026-12-07 第 2 轮补齐）。

## 读数

- `task-back/probes/name5-multi.mjs`：12 条 0 失败（P1–P11 + 还原），基线 md5 `48bd2dd0eb3f30f2952eeff9af2b7414` 未变。
- `node scripts/check-repo.mjs faces`：RC=0（9 包）。
- `node scripts/check-repo.mjs`：RC=1，只剩基线 `R-1-CM-RT-14`。
- `node scripts/check-standards.mjs`：RC=0（19 族 / 143 条 / 31 登记 31 启用）。
- `pnpm fmt:check`：RC=0（719 文件，`pnpm fmt` 已格式化两个脚本）；`pnpm lint`：RC=0。

## 边界

改动面：`scripts/lib/src-scan.mjs`、`scripts/check-repo.mjs`、`docs/standards/1-common-命名与目录.md`、
`docs/门禁规范.md`、`docs/todo/20261026-规范落地差距.md`、`docs/todo/20261206-S1范围重算.md`、
`tasks.md`、`task-back/**`；`packages/**` 零改动（探针按字节还原）。
