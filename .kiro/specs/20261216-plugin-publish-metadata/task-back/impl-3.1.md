---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: `node scripts/check-repo.mjs package-json root` RC=0 零违规（仅通过行）；`node scripts/check-repo.mjs todo` RC=0 零违规（仅通过行）；8 包 description / locale/en.json / locale/zh.json 与 design.md 文案表逐字一致、keywords 一致、无 Private/local-only、8 份 locale-meta.spec.ts 含新文案且无旧文案残留（脚本检查 0 问题）；`pnpm exec vitest run packages/*/tests/locale-meta.spec.ts --maxWorkers=1` RC=0（8 files / 40 tests 全过）；相对基点 988031f1 的 `git diff --name-only`（84 项）叠加未跟踪清单（6 项）共 90 项全部在 design 允许范围（根 LICENSE 1 + 根 docs/todo 2 + 8 包×8 文件 64 + spec 目录 22 + 开工前既有未跟踪计划报告 1），无越界项；本次仅新增本证据文件。
---

# 任务 3.1 实现回执

## 变更摘要

- 本任务为纯校验与记录，未修改任何源码、配置、文档或 `tasks.md`，未创建提交。
- 唯一新增文件为本证据文件 `.kiro/specs/20261216-plugin-publish-metadata/task-back/impl-3.1.md`。
- 核对了 8 包 `package.json.description`、`locale/en.json`、`locale/zh.json` 与 `design.md` Data Models → Package Manifest Contract 逐包文案表的一致性，以及 `tests/locale-meta.spec.ts` 断言同步情况。
- 以本 spec 开工前基点 `988031f1` 为基准，用 `git diff --name-only 988031f1`（含已提交与未暂存改动；`git diff --cached --name-only` 为空）叠加未跟踪清单做了改动范围核对。

## 证据明细

### 1. 定向 check-repo 门禁

| 命令 | RC | 输出行数 | 结果 |
| --- | --- | --- | --- |
| `node scripts/check-repo.mjs package-json root` | 0 | 1 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs todo` | 0 | 1 | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

- 两条命令均退出码 0、无任何违规行输出；`R-1-CM-RT-2/8/10/11/16` 与 `R-1-CM-DOC-9` 零违规。
- 日志：`/tmp/impl-3-1-check-package.log`、`/tmp/impl-3-1-check-todo.log`。

### 2. 文案三处对齐与测试断言同步

- 用脚本解析 `design.md` 逐包文案表（8 包 × 英文/中文/keywords），逐包对照：
  - `package.json.description` == 文案表英文句：8/8 一致；
  - `locale/en.json.meta.description` == 文案表英文句：8/8 一致；
  - `locale/zh.json.meta.description` == 文案表中文句：8/8 一致；
  - `package.json.keywords` == 文案表关键词数组：8/8 一致；
  - 三处文案均无 `Private`、`local-only` 表述；
  - 8 份 `tests/locale-meta.spec.ts` 均含新英文/中文文案，且不含基点 `988031f1` 的旧文案残留；
  - `package.json` 相对基点受保护字段（`name`、`version`、`type`、`main`、`types`、`scripts`、依赖字段、`private`）未变，`version` 保持 `0.16.0`、`private` 保持 `true`，`dsh.bundle` / `dsh.client` 未变，变更字段仅限于 design 允许的 `license`、`repository`、`homepage`、`keywords`、`publishConfig`、`engines`、`dsh`、`exports`、`files`、`icon`、`description`。
- 脚本输出 `COPY_PROBLEMS= []`。
- 定向运行 8 份 locale 测试：`pnpm exec vitest run packages/*/tests/locale-meta.spec.ts --maxWorkers=1` → RC=0，`Test Files 8 passed (8)`、`Tests 40 passed (40)`；日志：`/tmp/impl-3-1-vitest.log`。

### 3. 改动范围核对（相对基点 `988031f1`）

- 基点确认：`git merge-base --is-ancestor 988031f1 HEAD` 为真；`988031f1..HEAD` 共 8 个本 spec 任务提交（任务 1.1–2.5），当前分支 `worktree/auto-7583bc85`，本任务未创建任何提交、未执行任何版本/分支/发布动作。
- `git -c core.quotepath=false diff --name-only 988031f1` 共 84 项（含已提交与未暂存改动），未跟踪文件 6 项，合计 90 项分类如下：

| 类别 | 数量 | 说明 |
| --- | --- | --- |
| 根 `LICENSE` | 1 | design 允许 |
| `docs/todo/20261217-插件单图详情页延后.md`、`docs/todo/20261217-README合并待收口.md` | 2 | design 允许 |
| 8 包各 8 个文件（`package.json`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`、`locale/en.json`、`locale/zh.json`、`tests/locale-meta.spec.ts`） | 64 | design 允许 |
| `.kiro/specs/20261216-plugin-publish-metadata/**`（含 `tasks.md` 勾选记录与 `task-back/*.md` 证据） | 22 | 属 spec 目录，非越界；本任务未改 `tasks.md` |
| `docs/plans/20261216-open-source-package-audit/调查报告.md` | 1 | 开工前既有未跟踪项，非本 spec 产物，不计越界 |

- 越界项：0。明确检查禁止面均无命中：
  - `scripts/`：0 项；`docs/standards/`：0 项；`README.md`：0 项；
  - `packages/dsh-plugin-shared/`：0 项；`docs/limits/`：0 项；`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`：0 项；
  - 无版本号变更（8 包均 `0.16.0`）、无分支变更、无发布动作（`private: true` 保持）。
- 说明：任务卡提示中「spec 目录与 `docs/plans/...` 属开工前既有未跟踪项」——实测 spec 目录内已有本 spec 前序任务提交入库的 `tasks.md` 与 `task-back/*.md`（`git diff --name-only 988031f1` 中列出 17 项），未跟踪清单中为 `brief.md`、`design.md`、`requirements.md`、`research.md`、`spec.json` 5 项；两者均归入 spec 目录，不属于越界。`task-back/*.log` 等排障日志未生成/未纳入交付物。
