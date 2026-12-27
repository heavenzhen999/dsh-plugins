---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 1
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- 仅改 `scripts/check-repo.mjs` 的 `checkDshEngines()`：范围改读 `pkg.pkg.engines?.dsh`，缺失消息提示顶层 `engines.dsh`；非共享包出现 `dsh.engines`（含 `dsh.engines.dsh`）报 `R-1-CM-RT-8`；保留 canonical 多数推导比较，消息改指顶层 `engines.dsh`。
- 共享库仍 `pkg.isShared` 跳过：不要求 `engines.dsh`，缺省或旧嵌套字段均不报本任务错误。
- 主验证 `node scripts/check-repo.mjs package-json` RC=1（预期中间态）：24 处 = 8 条 `R-1-CM-RT-2`（任务 2.1 旧包 `./src/*`）+ 16 条 `R-1-CM-RT-8`（8 个旧包各 1 条缺顶层 + 1 条旧嵌套）；共享库 0 行；由 `20261216-plugin-publish-metadata` 承接，未改 `packages/**`。
- 注入验证 RC=0：6 个场景全 PASS；每次注入均以原始字节还原；`git status --porcelain -- packages` 为空，无注入残留。
- 未运行 `pnpm check:all`；未改 docs / tasks.md；未创建提交。

## 证据明细

命令原始输出落盘：`task-back/impl-2.2.log`（不提交）。

- RED（改代码前，`/tmp/verify-2-2.mjs` RC=1，4/6 失败）：`legal-top-level` 仍报旧 `dsh.engines.dsh` 缺失；`bad-top-level-range` 未命中不一致；`only-old-nested`、`legacy-nested-retained` 均无 `R-1-CM-RT-8`。
- GREEN（改代码后，同一注入脚本 RC=0，`failures=0`）：
  - `legal-top-level`（`dsh-open-in-editor` 删 `dsh.engines`、顶层 `engines.dsh >=0.2.2-rc.2 <0.3.0`）：该包 RT-8 条数 0。
  - `bad-top-level-range`（3 包声明顶层，其中 `dsh-open-in-editor` 写 `>=0.1.7-rc.1`，另两包写统一值作多数）：命中「packages/dsh-open-in-editor/package.json: R-1-CM-RT-8: 顶层 `engines.dsh` 的取值 >=0.1.7-rc.1 与全仓统一的 >=0.2.2-rc.2 <0.3.0 不一致」，另两包 0 条。
  - `only-old-nested`（删顶层、只写 `dsh.engines.dsh`）：命中「R-1-CM-RT-8: 顶层 `engines.dsh` 未声明取值（判定无法执行：写成 `>=X.Y.Z <X.Y.Z` 形态的区间）」与「R-1-CM-RT-8: `dsh.engines` 为废弃的嵌套声明，兼容范围只能写在顶层 `engines.dsh`」。
  - `legacy-nested-retained`（合法顶层 + 保留 `dsh.engines.dsh`）：命中「R-1-CM-RT-8: `dsh.engines` 为废弃的嵌套声明，兼容范围只能写在顶层 `engines.dsh`」1 条。
  - `shared-no-engines` 与 `shared-old-nested`：共享库 RT-8 条数均为 0。
- 还原：注入脚本 `try/finally` 写回原始字节；执行后 `git status --porcelain -- packages` 为空；全仓 `git status --porcelain` 仅原有改动、`scripts/check-repo.mjs` 与未跟踪规格/计划目录。
- 主验证输出 25 行：8 条 RT-2、16 条 RT-8、共享库 0 行，末行「check:repo失败（24 处）」。
