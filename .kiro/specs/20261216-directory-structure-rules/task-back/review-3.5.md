---
STATUS: DONE
TASK: 3.5
VERDICT: APPROVED
EVIDENCE: task-back/review-3.5.md
---

## 变更摘要

- 核对真实提交 `99b46008`：仅 7 个切片 B 规则面文件（3 份条款文档、`README`、`门禁规范`、`规范维护`、`scripts/check-repo.mjs`），提交正文写明存量旧布局红由 `20261216-directory-structure-migration` 承接、`pnpm check:all` 必红原因与 `--no-verify` 依据；无 `packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件或 `.kiro/**` 混入。
- 逐条对照 `Requirement 2.1–2.8`、`4.1/4.3/4.4/4.5` 与 `Design ClauseBaseline / RepositoryChecks (PKG-2/9、RT-2/10/13/16、DOC-10)`：`checkPackageDirs`、`checkPackageRoots`、`checkPackageJson`（RT-2/10）、`checkPackageScripts`/`checkScripts`（RT-13）、`checkDocsRoot`（DOC-10）、`checkKiroLayout`/`checkSpec`（RT-16）的判定面、允许集与消息文本与条款正文、判定方式逐条一致；既有 `spec` 元断言保持原消息与无条款编号行为；`scripts/check-repo.mjs` 中 `R-2-CM-PKG-10` 命中 0 次，人工条款未伪装成门禁。
- 条款 `**负例复验**` 已回填 2026-12-17 切片 B 复核记录（PKG-2/9/10、RT-2/10/13/16、DOC-10），历史 2026-12-01/12-15 证据与原口径括注保留；无「待 3.5 回填」遗留；3.4 的条款、`README` §1/§3、`门禁规范` 承载行、`规范维护` §1.5/§4 人工巡检口径与判据自洽；非阻塞项 `PKG-5` 措辞已改为「包根允许集（`R-2-CM-PKG-2`）」。
- 独立核验通过；`task-back/impl-3.5.log` 记录 51 条正反探针 `failures=0`、验证命令 RC 与清理检查，`/tmp/probe-3.5-*` 与 `/tmp/impl35` 无残留。
- 非阻塞建议：`PKG-10` 条款所述临时夹具人工注入负例未单独落进 `impl-3.5.log`（日志仅含实仓三步正例与无门禁计数），不影响人工判定口径与门禁边界；后续可在人工条款复核日志中补记注入步骤。

## 证据明细

- 提交与工作区：
  - `git show --name-only 99b46008` → 7 个规则面文件，与切片 B 提交边界一致。
  - `git show --format=fuller --no-patch 99b46008` → 主题与正文含迁移承接、`--no-verify` 原因、边界声明。
  - `git status --porcelain` → 仅 `M .kiro/steering/roadmap.md`、`?? .kiro/specs/20261216-directory-structure-migration/`、`?? .kiro/specs/20261216-directory-structure-rules/`；无规则面未提交改动。
- 独立验证命令（worktree `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`）：
  - `node scripts/check-standards.mjs` → RC=0（19 族 / 149 条 / 31 规则登记、31 启用）。
  - `node --check scripts/check-repo.mjs` → RC=0；`git diff --check 99b46008^ 99b46008` → RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs` → RC=0；`pnpm exec oxfmt --check scripts/check-repo.mjs` → RC=0。
  - `node scripts/check-repo.mjs` → RC=1，284 处，与日志 before/after 计数分布一致：`R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7（包级 `.gitignore` 存量）、既有迁移 spec 缺 `spec.json` 1；新增 `PKG-9`/`RT-2`/`RT-10`/`RT-13`/`RT-16`/`DOC-10` 均 0 命中，无脚本异常。
  - `node scripts/check-repo.mjs docs` → RC=0；`node scripts/check-repo.mjs scripts` → RC=0；`node scripts/check-repo.mjs spec` → RC=1，仅迁移 spec 缺件一条，无 `R-1-CM-RT-16`。
- 日志抽查：
  - `task-back/impl-3.5.log` 第 625–778 行：51 条探针逐一 `PROBE PASS`，覆盖正例、`PKG-9`/`PKG-2`/`RT-2`/`RT-10`/`RT-13`/`DOC-10`/`RT-16`、既有 `spec` 元断言；`SUMMARY probes=51 failures=0`。第 780–822 行：`PKG-10` 实仓三步核对与 `check-repo` 中无判定面（0），临时夹具与仓库无残留。
  - 条款消息与日志逐条比对一致（如 `packages/dsh-demo/package.json: R-1-CM-RT-2: \`exports\` 缺 ./locale/*.json 键（非共享包必须声明）`、`docs/stray.md: R-1-CM-DOC-10: ...`、`packages/dsh-demo/scripts/verify-y.d.mts: R-1-CM-RT-13: 包内 scripts/ 的 .d.mts 必须与同名 .mjs 成对出现`）。
- 静态与边界抽查：
  - 改动新增行无 `TBD`/`FIXME`/`HACK`/`XXX`（`TODO` 命中仅为既有业务词「TODO 归属」）；无密钥/凭据模式。
  - `scripts/check-repo.mjs` 对 `PKG-10` 的 grep 计数 0；`PKG-5` 措辞已更新为「包根允许集（`R-2-CM-PKG-2`）」。
  - `docs/规范维护.md` §1.5 / §4 的 `docs/projects` 与 `docs/plans` 人工巡检步骤可直接执行，引用的 §2.8 / §6.1 节存在；`PKG-10` 保持人工判定无门禁。
- 评审产物：本文件。
