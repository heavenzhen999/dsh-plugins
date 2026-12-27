---
STATUS: DONE
TASK: 3.1
VERDICT: APPROVED
EVIDENCE: task-back/review-3.1.md
---

## 变更摘要

- 真实 diff 仅改 `scripts/check-repo.mjs` 的 packages 段：新增 `checkPackageDirs()`（`R-2-CM-PKG-9`）与 `checkPackageRoots(pkg)`（`R-2-CM-PKG-2`）及对应常量，替换原 `checkPackages()` 内旧必备文件/共享库断言；`PKG-1/4/5/8`、`PKG-3` 与 `inject` 消费面函数未改，无 3.2/3.3 提前实现，未产生提交（HEAD 仍为 `8fef027c`）。
- 对照设计 `PKG-2` / `PKG-9` 与 F2 逐项核验：`packages/` 顶层文件、无 `package.json` 目录各报 `R-2-CM-PKG-9`；包目录名与 `@heavenzhen999/` 去前缀后包名逐字比对，共享库固定 `dsh-plugin-shared`；包根按可入库路径归并一级条目，判公共必备四文件与 `src/`、`tests/`、插件专属三文件与 `locale/zh.json`+`locale/en.json`，放行可选 `assets/`、`SKILL.md`、`scripts/`，报包级 `.gitignore`、陌生条目及已跟踪 `lib/`/`node_modules/` 生成目录条目；共享库保留必备与例外差异；所有违规均经 `add(clause, path, message)` 输出条款编号与仓库相对路径。
- 独立夹具核验（`/tmp/probe-review-3.1.sh`，系统临时 git 夹具，独立于实现者探针）：合法插件含可选条目与合法共享库基线零违规；包名不符、非包目录、共享库改名、缺 `locale/en.json`、包级 `.gitignore`、陌生条目、缺 `tests/`、已跟踪 `lib/`、共享库插件专属文件、顶层散落文件、缺 `src/`、共享库缺 `tests/`、`SKILL.md` 误为目录等均命中预期条款与路径；被忽略未跟踪 `lib/` 不进入判定面；恢复后零违规。
- 机械核验：`node --check scripts/check-repo.mjs` RC=0；oxlint RC=0；oxfmt `--check` RC=0；`pnpm check:standards` RC=0；`node scripts/check-repo.mjs packages` RC=1 共 15 处（8 处既有 `PKG-1` + 7 处新增包级 `.gitignore` 的 `PKG-2`，无 `PKG-9` 存量命中）；整仓 `check-repo` RC=1 共 284 处（存量 277 + 新增 7），与实现者报告一致；diff 无占位标记或凭据新增，`git diff --check` RC=0。
- RED/GREEN 证据：`task-back/impl-3.1.log` 记录 RED `probes=20 failures=12`（4 条 `PKG-9` 与 8 条新 `PKG-2` 探针未命中）及 GREEN `failures=0`，探针描述与本任务验收面逐项对应；工作区无夹具残留。

## 证据明细

- 真实 diff：`git diff -- scripts/check-repo.mjs`（新增 `checkPackageDirs` 与 `checkPackageRoots`，仅 packages 段）；`git status --porcelain` 仅 `scripts/check-repo.mjs` 为任务代码改动（`.kiro/steering/roadmap.md` 与未跟踪 spec 目录为既有规格/控制面状态）；`git log --oneline -1` = `8fef027c`。
- 规格核对：`requirements.md` 2.1、2.2、2.3、2.5、2.7、2.8、6.1；`design.md` L155–160（实施切片与提交原子性）、L166（F2）、L238（`PKG-2`）、L241（`PKG-9`）、L299–330（RepositoryChecks）、L348–354（Error Handling）、L356–373（Testing Strategy）；`tasks.md` L45–50 与 L52–78（3.2/3.3/3.4 边界）。
- 独立命令输出落盘：`/tmp/r31-pkg.log`（packages 段 15 处）、`/tmp/r31-full.log`（整仓 284 处及条款计数）、`/tmp/r31-probe-summary.log`（17 组夹具探针摘要）；实现者原始证据：`task-back/impl-3.1.md`、`task-back/impl-3.1.log`（RED L1–24、GREEN L26–50、仓库验证 L51–370）。
- 非阻塞说明：共享库对 `locale` 目录做反向报错，与需求 2.2 将 locale 归入插件专属必备条目的口径一致，属例外差异的自然延伸；共享库目录改名时会因既有 `isShared` 以目录名为锚定连带报出 `PKG-2`/`PKG-1`，属既有口径而非本任务缺陷。
