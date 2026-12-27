# 评审：任务 3.4（文件白名单注入复验）

- 评审结论：APPROVED
- 任务号：3.4
- 边界：`Integration Verification（只临时修改根文件/包清单并还原，不改实现文件；证据落盘到 task-back/negative-matrix.md）`
- 依赖：2.5
- 需求：8.1, 8.2, 8.3, 8.4
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 工作区状态：`git status --porcelain` 仅 `M .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 与 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.4.md`；无实现、README、`package.json`、根探测文件或目录残留；`tasks.md` 未改动。
- 证据 diff 形态：`git diff --numstat` 仅 `103 0 negative-matrix.md`（纯追加于文件末尾），3.1–3.3 原内容未被改写；新增 `## 3.4 文件白名单` 节。
- Tests: PASS（独立复跑基线 `node scripts/check-repo.mjs root` / `package-json` 均 `RC=0` 零条目；全部注入与还原见下节）。
- TBD/TODO grep: CLEAN（`impl-3.4.md` 与 `negative-matrix.md` 命中 0）。
- Secrets grep: CLEAN（命中 0）。
- Static checks: PASS（`pnpm lint` `RC=0`；`pnpm fmt:check` `RC=0`，`All matched files use the correct format.`）。
- Boundary: WITHIN（仅改证据文档并新增回执/评审文件；未改实现文件、包清单、README）。
- Boundary audit: CLEAN（`scripts/check-repo.mjs:383` 包 `files` 允许集含 `README.en.md`，`:1948-1951` `ROOT_ALLOWED_FILES` 含 `README.en.md`，消息与任务要求一致；本次验证未触碰源码）。
- RED phase: N/A（集成验证任务，按临时注入矩阵取证）。

## 独立注入复验（全部当场还原）

- 基线：`root` / `package-json` 各 `RC=0`，`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 根 `README.en.md`：创建后 `root` `RC=0`、零条目；删除后 `RC=0`。
- 根未允许文件与一级目录：同时注入 `rt11-probe-file.txt` 与 `rt11-probe-dir/a.txt` → `RC=1`，逐字命中 `rt11-probe-dir/: R-1-CM-RT-11: 仓库根出现白名单之外的目录` 与 `rt11-probe-file.txt: R-1-CM-RT-11: 仓库根出现白名单之外的条目`、`check:repo失败（2 处）`；仅保留目录 → `RC=1`、1 条目录消息 + `check:repo失败（1 处）`；全部删除后 `RC=0`。
- 包 `files` 含 `README.en.md`：备份原字节后向 `packages/dsh-cost-panel/package.json` 的 `files` 插入 `README.en.md` → `package-json` `RC=0`、零条目。
- 包 `files` 同时含 `README.en.md` 与 `src`：逐字命中 `packages/dsh-cost-panel/package.json: R-1-CM-RT-10: \`files\` 出现不允许的条目 src`、`check:repo失败（1 处）`、`RC=1`。
- 还原：`cmp` 与备份逐字节一致（`IDENTICAL`）；sha256 为 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`（与注入前一致）；还原后 `node scripts/check-repo.mjs root package-json` `RC=0`、零条目（`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`）；根无 `README.en.md` / `rt11-probe*` 残留。
- 证据逐字核对：`negative-matrix.md` 的 A/B/C/D 各节注入配方、复现命令、退出码、实测输出与还原结果与本次独立实测逐字一致。

## 3.5 可回填性与备注

- 可直接回填：`R-1-CM-RT-11` 现行两条消息「仓库根出现白名单之外的条目 / 目录」及 `R-1-CM-RT-10` 现行消息「`files` 出现不允许的条目 <条目>」，另有放行侧零条目结果。
- 非阻塞备注：`impl-3.4-inject.log` 的 `--- FINAL git status ---` 段为空、`impl-3.4-lint.log` 只记录命令未含 RC；但证据正文所需事实（退出码、逐字输出、还原与哈希）已独立复验无缺，不影响本任务验收。
