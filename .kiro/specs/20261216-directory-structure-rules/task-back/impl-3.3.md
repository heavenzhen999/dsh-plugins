---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.md
---

## 变更摘要

- 仅改 `scripts/check-repo.mjs`；未新增独立 helper 文件、持久化测试文件或段/步骤，未提交 commit，未触碰 `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其它 spec 产物；3.1/3.2 与切片 A 判据保持未改动。
- `docs` 段（新增同文件 `checkDocsRoot`，在 `checkDocs` 开头调用）：
  - `R-1-CM-DOC-10`：从 `listTrackableFiles()` 的 `docs/` 可入库路径投影根一级条目，只允许文件 `规范维护.md`、`门禁规范.md` 与目录 `standards/`、`limits/`、`todo/`、`projects/`、`plans/`；其他文件或目录各报一条，路径为仓库相对路径（如 `docs/stray.md`、`docs/stray`），允许目录内部形态不受限；空目录不产生路径、不进入判定面。
- `spec` 段（新增同文件 `checkKiroLayout`，在 `checkSpec` 开头调用；扩展 `checkSpec` 命名判定）：
  - `R-1-CM-RT-16`：`.kiro/` 根可入库一级条目只允许 `settings/`、`specs/`、`steering/` 三个目录，其他文件或目录各报一条（如 `.kiro/stray`）。
  - `R-1-CM-RT-16`：`.kiro/specs/` 下 spec 目录名须匹配 `^\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*$`；`spec.json.feature_name` 与目录名不一致的既有元断言消息改为归属 `R-1-CM-RT-16`（消息文本保持原样）。
  - 既有 `phase` 登记、审批、产物缺失/生成标志一致性与 `brief.md` 首标题等元断言保持原判据、原消息与无条款编号行为。
- 所有新增违规均经 `add(clause, path, message)` 输出，带对应条款编号与仓库相对路径。

## 证据明细

- 规格对照：
  - `requirements.md` 4.1、4.4、4.5、6.1（并复核 7.1–7.3 范围边界）。
  - `design.md` `RepositoryChecks` 的 `DOC-10` / `RT-16` 行、`System Flows` F2 / F3、`Testing Strategy`、`Error Handling`、`File Structure Plan` 的 `实施切片与提交原子性` / `不变文件与边界理由`。
- 改动文件：`scripts/check-repo.mjs`（`docs` 段与 `spec` 段及既有调用点；同文件新增 `checkDocsRoot`、`checkKiroLayout` helper）。
- 临时 git 夹具正反探针（`node /tmp/probe-3.3.mjs`，系统临时目录创建最小 git 夹具，用后删除；原始输出见 `task-back/impl-3.3.log`）：
  - RED（实现前）：`RC=1`，`SUMMARY probes=13 failures=9`；新判据缺失或归属错误：`docs/stray.md`/`docs/stray`/`docs/standards`（同名文件）无 `DOC-10`、`.kiro/stray` 文件与目录无 `RT-16`、无日期/非法字符/空段 spec 目录无 `RT-16`、`feature_name` 不一致条目落在无条款编号 `-` 而非 `RT-16`；合法正例与三条既有元断言探针通过。
  - GREEN（实现后）：`RC=0`，`SUMMARY probes=13 failures=0`。覆盖：
    - 正例：合法 docs 五目录两文档（含允许目录内部嵌套）与 `.kiro` 三目录、合法日期 spec 目录且 `feature_name` 一致、合法 spec 元数据，零违规且 RC=0。
    - 负例：`docs/` 根陌生文件与陌生目录各 1 条 `R-1-CM-DOC-10`（路径 `docs/stray.md` / `docs/stray`）、允许名当文件时 1 条 `R-1-CM-DOC-10`；`.kiro/` 根陌生文件与陌生目录各 1 条 `R-1-CM-RT-16`（路径 `.kiro/stray`）；无日期、含非法字符、双连字符 spec 目录各 1 条 `R-1-CM-RT-16`；`feature_name` 不一致 1 条 `R-1-CM-RT-16` 且路径为 `spec.json`，消息含「不一致」。
    - 既有元断言不回归：未知 `phase`、产物缺失与生成标志不一致、审批未批准三类探针均保持无条款编号（输出条款列 `-`）与原有消息。
    - 每条负例后恢复违规，复核基线回到零违规（RC=0、0 条）。
- 仓库验证命令与 RC（原始输出见 `task-back/impl-3.3.log`）：
  - `node --check scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxfmt --check scripts/check-repo.mjs` → RC=0（All matched files use the correct format）。
  - `pnpm check:standards` → RC=0（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）。
  - `node scripts/check-repo.mjs docs spec` → RC=1，仅 1 处既有元断言（`.kiro/specs/20261216-directory-structure-migration/spec.json` 缺 `spec.json`，条款列 `-`），无 `DOC-10` / `RT-16` 命中。
  - `node scripts/check-repo.mjs`（整仓）→ RC=1，284 处，与改动前基线一致（`R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7、元断言 1）；本任务未新增存量红，真实仓库 `docs/` 根与 `.kiro/` 根/spec 命名均无新增违规。
  - `git diff --check` → RC=0。
- 自查：改动脚本新增内容无 `TODO` / `TBD` / `FIXME`；未改动 `tasks.md` 与条款文档；未提前实现 3.4；未创建 commit；临时夹具与 `/tmp/probe-3.3.mjs` 未留在仓库；工作区任务面改动仅 `scripts/check-repo.mjs`（`.kiro/steering/roadmap.md` 与未跟踪 spec 目录为派发前既有）。
- 完整原始输出落盘于 `task-back/impl-3.3.log`（392 行，`*.log` 已 gitignore）。
