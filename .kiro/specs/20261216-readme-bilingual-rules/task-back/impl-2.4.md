---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要
- `scripts/check-repo.mjs` 的 `checkDocs()`：保持包中文 `README.md` 的 `checkDocRefs(zhPath, { bare: true })` 调用不变；包 `README.en.md` 存在时追加 `checkDocRefs(enPath, { bare: true })`；根 README 成对（`README.md` 与 `README.en.md` 均存在）时对两份文件追加 `checkDocRefs(..., { bare: false })`，根 README 不成对时不新增调用。
- `checkCoordinates()` 的 `targets` 追加每个包的 `README.en.md`（不存在时沿用 `fileExists` 门控跳过）；根 README 不进入坐标判定面。
- `checkDocRefs()` 实现本身不动；同一文件无重复调用、无同条款重复报错；中文包 README 与未成对根 README 的既有行为保留。
- 未改 `checkDeps()` / `R-2-CM-DEP-2`、机器解析函数、`root`/`package-json` 白名单、2.2/2.3 的成对与骨架判定；未改 `docs/**`、`tasks.md`、README 与其他文件；未提交。

## 证据明细
- RED_PHASE_OUTPUT: not-applicable（静态门禁脚本无单测框架；按任务要求不新增测试文件，以临时注入验证接入面）。
- 基线（修改前）`node scripts/check-repo.mjs docs coordinates`：RC=0，输出 `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 临时包英文注入（`packages/dsh-cost-panel/README.en.md`：含缺互链/骨架、坏链 `[broken](missing-doc.md)`、裸路径 `docs/limits/cost-panel.md`、缺工作目录的 `sh` 块、计划期坐标 `P-03`；完整输出 `task-back/impl-2.4-pkg-inject.log`）：RC=1，16 行；`R-1-CM-DOC-8` 三条均指向英文文件：
  - `packages/dsh-cost-panel/README.en.md:5: R-1-CM-DOC-8: 死链：missing-doc.md`
  - `packages/dsh-cost-panel/README.en.md:7: R-1-CM-DOC-8: 裸路径引用：docs/limits/cost-panel.md`
  - `packages/dsh-cost-panel/README.en.md:9: R-1-CM-DOC-8: sh 代码块首行未声明工作目录`
  - `packages/dsh-cost-panel/README.en.md:7: R-1-CM-DOC-2: 计划期坐标：详见 docs/limits/cost-panel.md 的说明，另见 P-03。`
  - 排序去重检查无重复行；同时命中的 `R-1-CM-DOC-10` / `R-1-CM-DOC-5` 来自既有 2.2/2.3 判定（临时注入形态触发）。
- 临时根 README 成对注入（`README.en.md` 含坏链 `[broken](missing-root-doc.md)` 与裸路径示例；完整输出 `task-back/impl-2.4-root-inject.log`）：RC=1，6 行；`README.en.md:5: R-1-CM-DOC-8: 死链：missing-root-doc.md`；根 `README.md` 现有两条历史 `sh` 块首行（第 54、97 行 `# 仓库根：装进隔离环境` / `# 仓库根（递归全量）`）按既有 `R-1-CM-DOC-8` 真实命中，属设计已知风险，未改根 README；根 README 未报裸路径引用、无 `R-1-CM-DOC-2`（未进入坐标判定面）。
- 还原：删除临时 `README.en.md` 后 `node scripts/check-repo.mjs docs coordinates` RC=0（`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`），`git status --short` 仅 `M scripts/check-repo.mjs`，无注入残留。
- `pnpm lint`：RC=0；日志 `task-back/impl-2.4-lint.log`。
- `pnpm fmt:check`：RC=0（`All matched files use the correct format.`）；日志 `task-back/impl-2.4-fmt.log`。
- 改动范围复核：`git diff -- scripts/check-repo.mjs` 为 3 处调用面调整（`checkDocs()` 2 处、`checkCoordinates()` 1 处），无其他源码/规范/README 改动。
