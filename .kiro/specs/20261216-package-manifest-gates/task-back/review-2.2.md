---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.md
---

## 评审摘要

- 结论：APPROVED。任务 2.2 的改动仅涉及 `scripts/check-repo.mjs` 的 `checkDshEngines()`，与 design.md 的 Package Manifest Gate（Responsibilities & Constraints 的 `R-1-CM-RT-8`、Implementation Notes）及 Data Models → Top-level `engines.dsh` 口径一致。
- `R-1-CM-RT-8` 读取改为 `pkg.pkg.engines?.dsh`；缺失或非字符串/空串时报「顶层 `engines.dsh` 未声明取值（判定无法执行：写成 `>=X.Y.Z <X.Y.Z` 形态的区间）」，满足需求 3.2。
- 非共享包在 `pkg.pkg.dsh?.engines !== undefined` 时报废弃嵌套声明违规，覆盖 `dsh.engines` 与 `dsh.engines.dsh`（含 `null` 值），满足需求 3.3；位置落在 `checkDshEngines()` 的紧邻分支，符合 design 第 156 行「`checkPublishManifest()`（或紧邻分支）」。
- canonical 多数推导与比较逻辑（`counts` 计数、票数优先/字典序平票、`declared.length === 0` 提前返回）逐行未改，仅消息前缀由 `dsh.engines.dsh` 改为顶层 `engines.dsh`，满足需求 3.1、3.4。
- `pkg.isShared` 在循环首行 `continue`，共享库既不要求顶层 `engines.dsh` 也不参与多数计数、不报旧嵌套字段，满足需求 3.5。
- 边界：实际 `git diff` 中实现改动仅 `scripts/check-repo.mjs`（11 行改动）；`.kiro/steering/roadmap.md` 阶段 11 登记属规格流程产物，非本任务判据改动；`packages/**` 无持久改动、无注入残留。

## 证据明细

- 主验证命令：`node scripts/check-repo.mjs package-json` → RC=1，25 行；8 条 `R-1-CM-RT-2`（任务 2.1 遗留旧包 `./src/*`）+ 16 条 `R-1-CM-RT-8`（8 个旧包各「`dsh.engines` 为废弃的嵌套声明」+「顶层 `engines.dsh` 未声明取值」），末行「check:repo失败（24 处）」；`packages/dsh-plugin-shared` 无任何输出（预期中间态）。
- 自行临时注入（`/tmp/review-2-2-inject.mjs`，`try/finally` 写回原始字节，RC=0，9/9 PASS）：
  - 基线：共享库 RT-8 条数 0；全仓 RT-8 共 16 条。
  - legal-top-level（`dsh-open-in-editor` 删 `dsh.engines`、顶层写统一值）：该包 RT-8 条数 0。
  - bad-top-level-range（`dsh-open-in-editor` 顶层写 `>=0.1.7-rc.1`，另两包写统一值构成多数）：命中 1 条「顶层 `engines.dsh` 的取值 >=0.1.7-rc.1 与全仓统一的 >=0.2.2-rc.2 <0.3.0 不一致」；另两包 0 条。
  - only-old-nested：命中 2 条（顶层缺失 + 废弃嵌套）。
  - legacy-nested-retained（合法顶层 + 保留 `dsh.engines.dsh`）：仅命中 1 条废弃嵌套声明。
  - shared-old-nested / shared-top-level：共享库 RT-8 条数均为 0，共享库不参与多数计数。
  - 还原校验：4 个目标文件字节逐一比对一致（`byte-restore=OK`），`git status --porcelain -- packages` 为空；全仓 status 仅余既有改动与未跟踪规格/计划目录。
- 静态检查：`node --check scripts/check-repo.mjs` → RC=0；diff 新增行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 占位标记与密钥模式。
- RED 证据：`task-back/impl-2.2.md` 记录了改代码前 6 场景 4/6 失败（合法顶层仍报旧字段缺失、偏离范围未命中、只写旧字段与保留旧嵌套均无命中），与本次 diff 改动方向及注入结果一致。
- 未运行 `pnpm check:all`（中间态按约定不跑）。
