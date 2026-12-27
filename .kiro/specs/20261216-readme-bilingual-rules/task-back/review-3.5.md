# 评审：任务 3.5（回填条款负例复验并核对规则面范围）

- 评审结论：APPROVED
- 任务号：3.5
- 边界：`README Rule Definitions`
- 依赖：3.1, 3.2, 3.3, 3.4
- 需求：5.4, 7.4, 7.6, 8.5
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 工作区：`git status --porcelain` 仅 `M docs/standards/1-common-注释与文档.md`、`M docs/standards/1-common-工程基线.md` 与新增 `task-back/scope-check.md`、`task-back/impl-3.5.md`；无实现、README、`package.json`、`tasks.md` 改动；无 `README.en.md` / `rt11-probe*` 残留；`.log` 按约定被忽略。
- `git diff` 仅 6 行替换（两文件各 2 / 4 处），全部为 `**负例复验**` 行；条款语义、判定方式、索引、门禁登记、实现均未动。
- 规则面自基线 `df09e04d` 起（`git diff --name-only df09e04d -- . ':!.kiro/specs/**'`）恰 5 文件：`docs/standards/1-common-注释与文档.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs`；`scope-check.md` 结论属实。
- Tests: PASS — `node scripts/check-standards.mjs` `RC=0`（`check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`）；`node scripts/check-repo.mjs docs coordinates root package-json packages shared` `RC=0`（`check:repo通过（扫描 6 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- TBD/TODO grep: CLEAN；Secrets grep: CLEAN。
- Static checks: PASS — `pnpm lint` `RC=0`；`pnpm fmt:check` `RC=0`。
- Boundary: WITHIN；Boundary audit: CLEAN；RED phase: N/A（集成验证回填任务，按 3.1–3.4 落盘矩阵取证）。

## 六条条款回填核对（独立脚本）

- 位置与行数：`1-common-注释与文档.md` 第 28、63、97、133 行；`1-common-工程基线.md` 第 108、118 行；每条条款块内 `**负例复验**` 行计数恰为 1，首状态均为 `**负例复验**：已复核——2026-12-17：`，无第二个同名前缀行，无残留 `未复核`；`上轮回执` 历史段在原有 5 条中保留（`R-1-CM-DOC-10` 为 2.1 新增条款，原本无历史段）。
- 消息段逐字核对：按 `；` 切分共 29 段（DOC-2 1、DOC-5 11、DOC-8 5、DOC-10 7、RT-10 2、RT-11 3），逐段在 `task-back/negative-matrix.md` 中作子串检索，**29/29 逐字存在**，无编造；反引号跨度 30 个亦全部命中。

## 关键项判断

- 切换行只回填英文侧消息合理：`scripts/check-repo.mjs:4114` 的死链检查对原始行（含行内代码）匹配 `](...)`；中文侧消息含 `[English](README.en.md)`，在 `docs/standards/` 下解析为不存在的 `docs/standards/README.en.md`，写入即触发 `R-1-CM-DOC-8` 死链；英文侧消息的 `[简体中文](README.md)` 解析为既有 `docs/standards/README.md`，可安全回填。`R-1-CM-DOC-10` 已覆盖缺默认中文、切换行、标题层级、围栏代码块、英文版本 blockquote 缺失/格式/不一致全部维度，未遗漏关键消息；中文侧与根 README 侧完整消息保留在矩阵 3.1/3.3。
- `R-1-CM-RT-10`/`R-1-CM-RT-11` 均写明 `README.en.md` 放行（退出码 0、零条目）与实际未允许项命中消息（`files` 出现不允许的条目 src；仓库根出现白名单之外的目录/条目），与矩阵 3.4 逐字一致。
- `scope-check.md` 的 5.4 触发项四项齐全：根与 9 包成对/目标骨架/不命中单语兼容分支；根 README `sh` 首行工作目录符合 `DOC-8` 并记录既有历史文案风险（`# 仓库根：装进隔离环境`、`# 仓库根（递归全量）`，可在矩阵 3.1 R0 核对）；根/包 `README.en.md` 白名单不报错；明确本 spec 不执行迁移、不宣称 5.4，由下游 spec 验收。
- `impl-3.5.md` 的行号、命令结果、工作区状态与本次独立复跑一致。

## 发现（均为非阻塞）

1. **Suggestion（规范维护 §1.4-4 形态）**：回填消息保留了 `<文件>[:<行>]:` 前缀，与 `docs/规范维护.md` §1.4-4「消息段抄法不含行首前缀与位置列」的字面口径略有出入；但与实测输出逐字一致且仓库既有条款（如 `1-client-locales与样式.md` 的 `.../probe-inject.ts:7:`）已有同形先例，不影响本任务验收。
2. **FYI（消息段取舍）**：`R-1-CM-DOC-5` 取 11 条代表性消息，矩阵中的变体（如「首个二级标题前缺少一级标题」、英文 `Known limitations` 缺链接、共享库 `How to use` 映射、limits 链接目标错误）与 `R-1-CM-DOC-8` 的根历史 `sh` 命中未逐条入行；完整实测留在矩阵，属消息段摘要取舍，未发现编造或与矩阵矛盾。
