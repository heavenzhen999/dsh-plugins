---
STATUS: READY_FOR_REVIEW
TASK: 3.5
RC: 0
EVIDENCE: task-back/impl-3.5.md
---

## 变更摘要

- 仅在本任务边界内改动 7 个切片 B 规则面文件并一次提交（`99b46008`）：`docs/standards/2-common-插件包骨架.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/1-common-注释与文档.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/check-repo.mjs`；未触碰 `packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`.kiro/**`（仅写本 task-back 回执/日志，未暂存）、`tasks.md` 或切片 A 已定条款。
- 评审非阻塞项：`docs/standards/2-common-插件包骨架.md` 的 `R-2-CM-PKG-5` 中「必备文件集（`R-2-CM-PKG-2`）」就地改为「包根允许集（`R-2-CM-PKG-2`）」。
- 负例复验回填（本轮日期 2026-12-17，保留既有 2026-12-01 / 2026-12-15 历史证据与原口径括注）：`PKG-2` / `PKG-9` / `RT-2` / `RT-10` / `RT-13` / `RT-16` / `DOC-10` 的 `**负例复验**` 改为临时 git 夹具全量正反探针记录（含违规消息与路径摘要）；`PKG-10` 按人工判定重放三步骤如实回填（实仓核对判过 + 临时夹具人工注入判违规，不调用 `check-repo`，明确无自动门禁）。
- 3.4 自洽复核：`node scripts/check-standards.mjs` RC=0（19 族 / 149 条 / 31 条规则登记、31 条启用）；`README` §1 区间已到 `PKG-10` / `RT-16` / `DOC-10`、§3「按目录查」覆盖 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根；`门禁规范` 标明 `PKG-10` 人工无门禁，`规范维护` §1.5 / §4 将 `docs/projects` / `docs/plans` 写为维护层人工巡检；`scripts/check-repo.mjs` 中 `R-2-CM-PKG-10` 出现 0 次，未伪装成门禁。
- 提交边界：只显式 `git add` 上述 7 个路径，`git commit --no-verify`，主题 `feat(20261216-directory-structure-rules): 切片 B：新增包根、脚本、docs 与 .kiro 白名单规则`；正文写明存量旧布局红由 `20261216-directory-structure-migration` 承接、`pnpm check:all` 必红原因与不涉及 packages/docs/limits/版本/UI/spec 产物。提交后 `git status --porcelain` 仅剩既有 `.kiro/steering/roadmap.md` 改动与未跟踪 spec 目录。

## 证据明细

- 规格对照：`requirements.md` 6.3、6.6、7.1、7.2、7.3（并复核 `tasks.md` 3.5 验收面）；`design.md` `Testing Strategy`（含验证协议 1–4）、`RepositoryChecks` 的 `PKG-2/9`、`RT-2/10/13/16`、`DOC-10` 行、`ClauseBaseline`、`IndexAndMaintenanceDocs`、`File Structure Plan` 的 `实施切片与提交原子性` / `Modified Files` / `不变文件与边界理由`、`Error Handling`。
- 临时 git 夹具正反探针（`node /tmp/impl35/probe-3.5.mjs`，系统临时目录两个夹具：packages/package-json/scripts 与 docs/spec；用后即删）：`SUMMARY probes=51 failures=0`。
  - 正例：合法插件+共享库夹具在 `packages package-json scripts` 全段零违规；`assets/` + `SKILL.md` + 包内成对 `scripts/*.mjs`/`*.d.mts` 且已列入 `files` 时零违规；仓库 `scripts/` 根 `.mjs` + `lib/*.mjs` + 被包 `tsdown.config.ts` 导入的 `lib/tsdown.base.ts` + `oxlint-plugin-dsh/index.mjs` 零违规；合法 docs 五目录两文档与 `.kiro` 三目录+日期 spec 零违规。
  - `PKG-9`：目录名/包名不一致、`packages/` 下非包目录、`packages/` 顶层文件、共享库目录改名（实为 `packages/dsh-shared`）各单条命中且带路径与编号。
  - `PKG-2`：缺公共必备文件/缺 `tests/` 目录/缺 `locale/zh.json`/缺 `locale/en.json`、包级 `.gitignore`、包根陌生条目、可入库 `lib/`/`node_modules/` 生成目录、共享库插件专属文件/`locale/`/缺公共必备/跟踪 `lib/` 各命中预期消息。
  - `RT-2`：缺 locale 导出键（有、无 `locale/` 目录两种夹具）均单条报「非共享包必须声明」，目标值非 `./locale/*.json` 报目标不符；共享库例外基线零违规。
  - `RT-10`：`files` 漏 `locale`、已有 `assets/` 或 `SKILL.md` 漏列、`files` 含 `src`/`tests`/`scripts`/`tsconfig.json` 各命中预期消息。
  - `RT-13`：仓库一级未知子目录、根/包内非 kebab、根 `.ts`、`lib/` 未被包配置导入的 `.ts`、包内子目录、单独 `.d.mts`、包内非法后缀、包 `package.json.scripts` 的 `check:` 名与 `pnpm check:all` 命令各命中预期消息。
  - `DOC-10`：`docs/` 根陌生文件与目录、允许名当文件各命中；允许目录内部嵌套正例零违规。
  - `RT-16`：`.kiro/` 根陌生文件与目录、无日期/非法字符/连续连字符 spec 目录、`feature_name` 不一致各命中；未知 `phase`、产物缺失、审批未批准三类既有元断言保持无条款编号（条款列 `-`）与原消息。
  - 每条探针恢复后基线回零；所有违规消息带预期条款编号与仓库相对路径。
- `PKG-10` 人工判定（见日志 `[6]`）：实仓三步骤判过——`git ls-files packages/*/assets` 为 `dsh-session-notification` 6 个静态语音资源（`src/routes/voice.ts` 以 `../assets/voice/` 运行期读取）；`dsh-figma-mcp/SKILL.md` 为随包技能 `figma-draw`（frontmatter + 作业规程）；`git ls-files packages/*/scripts` 仅 `dsh-figma-mcp/scripts/verify-skill-bundle.mjs` + 同名 `.d.mts`（随包技能构建守卫）。临时 git 夹具人工注入 `assets/source.ts`、仅一般说明的 `SKILL.md`、调用 `pnpm check:all` 的包内脚本，按步骤分别判违规并点名文件，撤销后零违规；未调用 `check-repo`。
- 仓库验证命令与 RC（完整原始输出见 `task-back/impl-3.5.log`）：
  - `node scripts/check-standards.mjs` → RC=0（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）。
  - `git diff --check` → RC=0。
  - `node --check scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxfmt --check scripts/check-repo.mjs` → RC=0（All matched files use the correct format）。
  - `node scripts/check-repo.mjs` 整仓 → RC=1，284 处，与改动前完全一致：`R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7、`spec.json` 缺件 1；无新增违规，`R-1-CM-RT-2/10/13/16` 与 `R-1-CM-DOC-10` 零命中。
- 提交结果：`99b46008 feat(20261216-directory-structure-rules): 切片 B：新增包根、脚本、docs 与 .kiro 白名单规则`（7 files changed, 401 insertions(+), 60 deletions(-)）；`git status --porcelain` 仅剩 `M .kiro/steering/roadmap.md`、`?? .kiro/specs/20261216-directory-structure-migration/`、`?? .kiro/specs/20261216-directory-structure-rules/`，无规则面未提交改动。
- 清理与自查：系统临时夹具 `/tmp/probe-3.5-*` 无残留，仓库内无夹具或日志残留；改动文档无占位符残留；未新增规范/测试/helper 文件、未引入 feature flag；`tasks.md` 未改。
