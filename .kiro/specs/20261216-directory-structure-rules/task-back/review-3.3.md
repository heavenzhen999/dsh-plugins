---
STATUS: DONE
TASK: 3.3
VERDICT: APPROVED
EVIDENCE: task-back/review-3.3.md
---

## 变更摘要

- 复核对象：`scripts/check-repo.mjs` 的 docs 段与 spec 段 3.3 增量（同文件另含 3.1/3.2 未提交改动，未计入本任务问题）。
- `DOC-10`（`checkDocsRoot`，在 `checkDocs` 开头调用）：从 `listTrackableFiles(join(REPO_ROOT, 'docs'))` 按仓库相对路径的一级条目归并，只允许文件 `规范维护.md`、`门禁规范.md` 与目录 `standards/`、`limits/`、`todo/`、`projects/`、`plans/`；陌生文件/目录各报一条 `R-1-CM-DOC-10`，允许名当错类型同样报出，允许目录内部不遍历判定，空目录不产生路径。
- `RT-16`（`checkKiroLayout` + `checkSpec` 命名判定）：`.kiro/` 根只允许 `settings/`、`specs/`、`steering/` 三个目录，陌生文件/目录各报一条 `R-1-CM-RT-16`；spec 目录名按 `^\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*$` 判定；`feature_name` 不一致改为 `R-1-CM-RT-16` 且消息文本保持原样；既有 `phase`、审批、产物/生成标志等元断言仍走 `add(undefined, ...)`，判据与无条款编号行为未变。
- 边界：仅改 `scripts/check-repo.mjs`（外加未跟踪的 `task-back/impl-3.3.md` / `.log`），未改条款/索引/维护文档、`tasks.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`，未提前实现 3.4，未提交。
- 结论：与 requirements 4.1 / 4.4 / 4.5 / 6.1 及 design `DOC-10` / `RT-16` 行、F2、Error Handling 一致，无阻塞发现。

## 证据明细

- `git diff -- scripts/check-repo.mjs` 实读（409 行；docs/spec 增量见脚本 4392–4440、5669–5784 行）。
- 自查命令：`node --check scripts/check-repo.mjs` RC=0；`node scripts/check-repo.mjs docs spec` RC=1（仅既有迁移 spec 缺 `spec.json` 的无条款编号元断言，无 `DOC-10` / `RT-16` 命中，输出 `/tmp/review-33-docs-spec.log`）；`git diff --check` RC=0；改动区无新增占位标记与密钥。
- RED/GREEN 证据实读：`task-back/impl-3.3.log` 第 1–79 行（RED `probes=13 failures=9`，GREEN `probes=13 failures=0`，覆盖 docs 陌生文件/目录/错类型、`.kiro` 陌生文件/目录、无日期/非法字符/双连字符 spec 目录、`feature_name` 不一致归 `RT-16`、三类既有元断言保持无条款编号，及恢复后零违规）。
- 现有工作区 `docs/` 根为 `limits/ plans/ projects/ standards/ todo/ 规范维护.md 门禁规范.md`，`.kiro/` 根为 `settings/ specs/ steering/`，均合规。
- 其余实现者命令输出（oxlint、oxfmt、`pnpm check:standards`、整仓 `check-repo` 284 处与基线一致）见 `task-back/impl-3.3.log` 第 81–392 行。
