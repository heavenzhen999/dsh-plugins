# impl-30 · 任务 7 第 3 轮整改（契约面收口）

review-27 判 **REJECTED**，但明确「判据行为本身这轮是干净的」——阻塞点全在契约面：`design.md:272`
的旧口径残留、以及本轮新写的「三类读不出」数错了（实际四类，漏星号）。本轮只改句子与一处豁免条件。

## 已改

1. **I-4 收口**：`design.md:272` 的覆盖矩阵行「关键依赖」改指 `facadeValueExports()`（TS 语法树），
   并指向本节的偏差注记；`:74` 的语法树通道说明补一句「`faces` 段的 `facadeValueExports()` 亦用
   `ts.createSourceFile`，内联在段层、不入 `cfg-ast.mjs`」，`docs/门禁规范.md:36` 同步。四处引用
   （`:34` / `:142` / `:254` / `:272`）至此全部与实现一致。
2. **「三类」→「四类」**：条款判定方式与 `docs/门禁规范.md` §1 的 `R-1-CM-NAME-` 行补第四类
   「`export * from …` / `export * as ns from …` 的星号再导出」，并明写**来源为 `./version.ts` 时
   同样不免**（需求 9.2 的白名单无法静态核对优先于版本常量放行）。
3. **`as default` 不因版本来源豁免**：`versionSymbols` 跳过名为 `default` 的再导出——
   `export { PLUGIN_VERSION as default } from './version.ts'` 现在报「白名单外的值符号 default」，
   与「`default` 位一律判红」一致。
4. **`default` 位的类型导出**：条款补一句 `export default interface` 与 `export type` 同口径、不计。
5. **`tasks.md` 字段名**：`patterns` / `syntax` → `patterns` / `syntaxError`（与实现返回字段一致）。
6. **复验读数并到承载条款的 `**负例复验**` 行**（设计档要求「复验记录只写一处」）：补 default 四种
   形态、default interface、`export import`、`export =`、语法错误、星号、version 放行与夹带共九类读数。

## 读数

- `task-back/probes/name5-multi.mjs`：**23 条 0 失败**（新增 P21 星号恒红、P22 `as default`），
  基线 md5 `48bd2dd0eb3f30f2952eeff9af2b7414` 未变。
- `node scripts/check-repo.mjs faces` RC=0；`check-repo` RC=1 只剩基线 `R-1-CM-RT-14`；
  `check-standards` RC=0；`fmt:check` RC=0；`lint` RC=0。

## 口径裁决（写进契约，不再留作未决）

| 未决项 | 裁决 | 落点 |
|---|---|---|
| `export * from './version.ts'` 是否放行 | **不放行**：星号形态白名单无法静态核对，需求 9.2 优先 | 条款判定方式「四类读不出」 |
| `export declare const` 是否算值导出 | **算**（fail-loud）：写的是值导出语句，环境声明出现在包入口属异常形态 | 条款判定方式「`declare` 修饰不改变计数」 |
| `export default interface` | **不计**（纯类型，与 `export type` 同口径） | 条款判定方式末句 |
| 值符号条目是否补行号 | **本轮不补**（条款未要求；模式 / `export =` / 语法错误 / 星号四类已带行号），登记为后续可选 | 本文件 |
| `task-back/probes/*.mjs` 入库 | **保留入库**：可复跑是 spec 的验收要件，`design.md` 那句「task-back 只存 .log」指命令原始输出，探针源码不属此列 | 本文件 |
