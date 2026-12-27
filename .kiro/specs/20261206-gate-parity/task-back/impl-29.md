# impl-29 · 任务 7 第 2 轮整改（`export default` 回归 + 三处静默面 + 计划档偏差注记）

review-26 判 **REJECTED**。实质：上一轮把逐字符切分器换成语法树后，`export default function|class`
走进了「函数 / 类」分支取**局部名**而不是导出名 `default`——`export default function apply() {}` 因此
落进白名单、静默放过，且相对换实现前是**回归**（旧正则读的是 `default`）。另有三处静默面与两处
文档口径。

## 已改

1. **C-1 `export default` 记 `default`**：函数 / 类分支先判 `DefaultKeyword` → 记 `default`，不再取局部名；
   匿名 default 同样记 `default`（不再进 `patterns`）；`export default interface` 无运行期值、不计；
   `export default <表达式>` 仍走 `ExportAssignment`。读数：`export default function apply() {}` →
   RC=1「白名单外的值符号 default」（探针 P12–P15）。
2. **I-1 `export =` 入契约**：条款「判定方式」写明这是第三类读不出形态（带改法：改为具名值导出），
   `docs/门禁规范.md` §1 与 todo §12.2 同步。
3. **I-2 `export import x = …` 取值名**：新增分支取 `statement.name.text`（探针 P16）。
4. **I-3 版本来源改按语法树**：删掉全文正则的 `versionExportSymbols()`，由 `facadeValueExports()`
   在同一棵树上取 `./version`、`./version.ts` 来源的值再导出。注释里写一行
   `export { X } from './version.ts'` 再也夹带不进来（探针 P19 报红 / P20 合法放行）。
5. **M-2 失败条目的诊断与改法**：语法错误条目带「第 N 行 <诊断>；先修好语法再跑门禁」，
   `export =` 条目带给改法。
6. **M-3** 去掉 `element.name ?? element.propertyName` 的死回退（`ExportSpecifier.name` 恒有值）。
7. **M-1** `docs/todo/20261206-S1范围重算.md` 的 A17 行：判定列改「已关闭（2026-12-07）」，
   依据列改指 `facadeValueExports()`。
8. **I-4 计划档偏差注记**：`design.md` 的三处引用与 `§valueExportNames() 的多声明符切分` 节首
   加「2026-12-07 偏差」注记（原实现要求作废、保留原文供追溯），`research.md` 的 A17 行同步。

## 读数

- `task-back/probes/name5-multi.mjs`：**21 条 0 失败**（P1–P20 + 还原；新增 default 函数 / default 类 /
  匿名 default / default interface / `export import` / `export =` / 语法错误带诊断 / 注释夹带 version /
  合法版本常量九例），基线 md5 `48bd2dd0eb3f30f2952eeff9af2b7414` 未变。
- `node scripts/check-repo.mjs faces`：RC=0；`barrel`：RC=0。
- `node scripts/check-repo.mjs`：RC=1，只剩基线 `R-1-CM-RT-14`。
- `node scripts/check-standards.mjs`：RC=0（19 族 / 143 条 / 31 登记 31 启用）。
- `pnpm fmt:check`：RC=0；`pnpm lint`：RC=0。

## 口径决定（写进契约、供复核）

- **`export declare const` 照样计入**：写的仍是值导出语句；环境声明在运行期不产值，但包入口用它
  声明值导出属异常形态，按 fail-loud 计数报红，比静默放过安全。
- **`export default interface` 不计**：纯类型导出，与 `export type { … }` 同一口径。
- **`export *` 恒判红**（含 `export * from './version.ts'`）：白名单无法静态核对，维持需求 9.2。
