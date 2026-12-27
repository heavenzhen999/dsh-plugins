# impl-31 · 任务 7 第 4 轮：APPROVED + 评审后的文档口径修正

review-28 判 **APPROVED**：「判据行为与契约（条款 + 门禁规范）已等强，四类 fail-closed 出口逐一可验、
无静默面、无越界改动，上轮阻塞点均关闭」。同时留 7 条 Minor，本轮在批准后一并修掉 6 条（纯文档 /
注释，零行为改动；第 7 条按评审建议留作未决）：

1. `check-repo.mjs` 的 `facadeValueExports()` JSDoc「三类读不出」→「四类」（补星号再导出）。
2. 同处「取导出名（`as` 之后的**本地名**）」→「`as` 之后的名字」（术语反了：`as` 之前才是本地名）。
3. 条款 `R-1-CM-NAME-5` 判定方式里「`export default interface` 不计」重复了一次，删句末那句。
4. 条款 `**负例复验**` 行的「21 条 0 失败」→「23 条」，并补 `export * as ns`、`as default` 两类读数。
5. `design.md` 覆盖矩阵行与偏差注记的「判不了」清单补星号（与条款的四类对齐）。
6. `docs/todo/20261206-S1范围重算.md` §2 汇总的「仍在 9 条判据面」补 2026-12-07 注记（该段是 12-06
   快照，A17 已关闭）。

## 未决（评审建议登记，不属本任务面）

1. `export import type X = require(…)` 是纯类型形态，现按值导出计数点名 `X`；条款未区分 `type` 修饰。
   两种读法都自洽，留待作者裁决。
2. `export *` 只报一条且无行号（`star` 是布尔），多句星号也只一条，与「一行为一处违规」的口径有张力；
   属需求 9.2 的既有行为，不在本任务面。

## 读数（修正后复跑）

- `task-back/probes/name5-multi.mjs`：23 条 0 失败，基线 md5 `48bd2dd0eb3f30f2952eeff9af2b7414` 未变。
- `check-repo faces` RC=0；`check-repo` RC=1 只剩基线 `R-1-CM-RT-14`；`check-standards` RC=0；
  `fmt:check` RC=0；`lint` RC=0。
