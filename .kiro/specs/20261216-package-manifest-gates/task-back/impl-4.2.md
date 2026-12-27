---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要

- 仅核对与起草，未创建提交、未改写 git 历史、未修改任何既有文件；仅新增本回执 `task-back/impl-4.2.md`。
- 规则面四文件确认：`scripts/check-repo.mjs`、`docs/standards/1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`。
- 校验：`node --check scripts/check-repo.mjs` RC=0；`node scripts/check-standards.mjs` RC=0；`node scripts/check-repo.mjs package-json root` RC=1，仅含预期旧包未迁移报错 119 处（RT-2 8、RT-8 16、RT-16 95，含根 LICENSE 1 处），无其他条款输出。
- 外部前置：`node scripts/check-repo.mjs spec` RC=1，唯一报错为 `.kiro/specs/20261216-plugin-publish-metadata/spec.json: -: 缺少 spec.json`（兄弟目录，未改动）。
- 范围：`packages/**`、`docs/todo/**` 相对 `df09e04d` 零差异；无已跟踪 `logs/` 或 `*.log`；无临时注入残留；`task-back/*.log` 被 `.gitignore` 忽略，不入提交。
- 未运行 `pnpm check:all`：按计划全量验证仅在任务 5.1 跑一次；本任务未执行任何修改性命令。
- CONCERNS：无（`check-repo spec` 外部前置不影响本规范提交范围）。

目录：清点结果 L22-L28；校验实测 L30-L36；提交说明草案 L38-L60；显式 add 清单 L62-L95。

## 证据明细

### 1. 清点结果（基点 df09e04d）

- `git diff --name-only df09e04d`：规则面 4 文件 + `.kiro/specs/20261216-package-manifest-gates/tasks.md` + task-back 已跟踪的 `impl-2.1..2.5/3.1/3.2/4.1.md` 与 `review-2.1..2.5/3.1/3.2/4.1.md` + `.kiro/steering/roadmap.md`；`packages/**`、`docs/todo/**` 零条。
- `git status --porcelain`：`M .kiro/steering/roadmap.md`；本 spec 未跟踪 `brief.md`、`design.md`、`requirements.md`、`research.md`、`spec.json`；边界外未跟踪 `.kiro/specs/20261216-plugin-publish-metadata/`、`docs/plans/20261216-open-source-package-audit/`。
- `git status --porcelain --ignored=matching`：`task-back/*.log` 全部为 `!!`（被忽略）；`git ls-files 'logs/*' '*.log'` 为 0。
- 规则面 diffstat：4 files changed, 269 insertions(+), 24 deletions(-)。`.kiro/steering/roadmap.md` 改动为阶段 11 与两条 spec 登记行（spec 创建时更新，按既有先例随规格产物入库）。
- 排除项：`.kiro/specs/20261216-plugin-publish-metadata/`、`docs/plans/20261216-open-source-package-audit/`、`logs/`、任何 `*.log`、`packages/**`、`docs/todo/**`、任何许可证/图标/截图资产或发布改动。

### 2. 校验命令实测

- `node --check scripts/check-repo.mjs` → RC=0（无输出）。
- `node scripts/check-standards.mjs` → RC=0，输出 `check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`。
- `node scripts/check-repo.mjs package-json root` → RC=1，共 119 处：`R-1-CM-RT-2` 8 处（8 个插件包 `exports` 多出 `./src/*`）；`R-1-CM-RT-8` 16 处（8 包废弃 `dsh.engines` 嵌套 + 8 包缺顶层 `engines.dsh`）；`R-1-CM-RT-16` 95 处（8 个非共享插件包 94 处发布字段/资产缺失 + 根 `LICENSE` 1 处）。按文件：`LICENSE` 1、`dsh-cost-panel` 12、`dsh-figma-mcp` 11、`dsh-git-worktree` 12、`dsh-open-design-mcp` 11、`dsh-open-in-editor` 12、`dsh-prompt-hub` 12、`dsh-session-notification` 12、`dsh-ui-plus` 12。输出仅含三类条款与汇总行，无其他条款/错误。
- `node scripts/check-repo.mjs spec` → RC=1，1 处：`.kiro/specs/20261216-plugin-publish-metadata/spec.json: -: 缺少 spec.json`（兄弟规格目录外部前置，未修改该目录）。
- 未运行 `pnpm check:all`（统一安排在任务 5.1 只跑一次）；未执行任何修改性命令。

### 3. 提交说明草案（最终单次规则提交）

subject：`feat(20261216-package-manifest-gates): package.json 门禁规则与发布结构扫描`（63 字符，符合 R-1-CM-GIT-1）

body：

```text
规则面一次合入（仅四个规则面文件与随附 spec/回执产物）：
- 改写 R-1-CM-RT-2/8/10/11 条款与判据，新增 R-1-CM-RT-16 发布结构扫描（package-json / root 段）
- 同步 R-1-CM-RT-16 规则索引与门禁归属说明

按 docs/规范维护.md §6.4 使用 git commit --no-verify 的理由：
本提交单独运行 pnpm check:all 时，pre-commit 全量门禁因旧包尚未迁移而失败，
属预期中间态，不使用包或资产改动让该提交变绿。预期失败与承接如下：
- R-1-CM-RT-2：旧包 exports 仍含 ./src/*（8 处）
- R-1-CM-RT-8：旧包使用废弃 dsh.engines 且缺顶层 engines.dsh（16 处）
- R-1-CM-RT-16：旧包缺发布字段/发布资产与根 LICENSE（95 处）
上述失败由功能面 20261216-plugin-publish-metadata 承接迁移，落地后重跑 pnpm check:all 9/9。

外部前置（不影响本规范提交范围）：兄弟规格目录
.kiro/specs/20261216-plugin-publish-metadata/ 缺 spec.json，
node scripts/check-repo.mjs spec 报「缺少 spec.json」，由该功能面自行补齐。
```

### 4. 显式 git add 清单（最终提交）

规则面四文件、随附规格产物与 task-back 回执（逐路径显式 add，禁用 `git add -A/.`；`*.log` 不 add、不 `-f`）：

```text
scripts/check-repo.mjs
docs/standards/1-common-工程基线.md
docs/standards/README.md
docs/门禁规范.md
.kiro/specs/20261216-package-manifest-gates/brief.md
.kiro/specs/20261216-package-manifest-gates/requirements.md
.kiro/specs/20261216-package-manifest-gates/design.md
.kiro/specs/20261216-package-manifest-gates/research.md
.kiro/specs/20261216-package-manifest-gates/spec.json
.kiro/specs/20261216-package-manifest-gates/tasks.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-2.1.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-2.2.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-2.3.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-2.4.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-2.5.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-3.1.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-3.2.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-4.1.md
.kiro/specs/20261216-package-manifest-gates/task-back/impl-4.2.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-2.1.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-2.2.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-2.3.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-2.4.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-2.5.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-3.1.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-3.2.md
.kiro/specs/20261216-package-manifest-gates/task-back/review-4.1.md
.kiro/steering/roadmap.md
```

- 若评审环节产生 `task-back/review-4.2.md`，最终提交时一并显式 add 该路径。
- 不在清单内：`task-back/*.log`、`.kiro/specs/20261216-plugin-publish-metadata/**`、`docs/plans/20261216-open-source-package-audit/**`、`logs/**`、`packages/**`、`docs/todo/**`。
