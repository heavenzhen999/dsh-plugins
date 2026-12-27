# 评审：任务 4.3（证据落盘与复核）

- 评审结论：APPROVED
- 任务号：4.3
- 边界：只规范 `task-back/validate-full.md` 首末行、`tasks.md` 末尾 `## Implementation Notes`、新增 `task-back/evidence-recheck.md` 与 `task-back/impl-4.3.md`；不改实现/文档/README/`package.json`/`tasks.md` 任务语义与复选框，不提交
- 任务（`tasks.md:114–117`）：首行 RC 与失败清单、末行退出码；V1/V2 与逐任务评审读同一份证据不各跑一次；路径写回 `spec.json` 或 `tasks.md` 末尾且可按路径复跑同退出码
- 协议：已加载 `session-hygiene`、`kiro-heaven-custom`、`kiro-review`；按 `reviewer-prompt.md` 执行

## 机械检查

- 工作区：`git status --porcelain` 共 7 项：`M task-back/validate-full.md`、`M tasks.md`、`?? complete-assertion.md`、`?? evidence-recheck.md`、`?? impl-4.2.md`、`?? impl-4.3.md`、`?? review-4.2.md`。4.2 证据（`complete-assertion.md`/`impl-4.2.md`/`review-4.2.md`）、4.2 勾选与 4.3 改动已分开核对；4.3 复选框仍为 `[ ]`（`tasks.md:114`）。
- `validate-full.md`：147 行（HEAD 版 146 行 + 文末追加 1 行）；首行 `RC=0；失败清单：无`，末行 `退出码：0`，倒数第 3–2 行 `结论：GO` / `未满足需求 ID：无`；`git diff --numstat` 为 2 增 1 删，仅首行规范化（去掉前导 `- `）与文末追加 1 行，46 行矩阵 / 46 唯一 ID 与 HEAD 版一致、未被改写；当前 sha256 `02a864a9…` 与 `evidence-recheck.md` 记录一致，HEAD 版 sha256 前 8 位 `2b3858bf…` 与记录一致；4.1 原始结论、§1–§6、5.4 单列未改。
- 全量日志 `validate-full-gate.log`（4.1 证据，忽略不入库）：1151 行，首行 `RC=0；失败清单：无`，第 2 行捕获时间 `2026-12-17 12:35:40 CST` / HEAD `4bc1ce1a`，末行 `exit_code=0`，9 个 `ok`、`check:all 通过（9 项）` 1 次、`node scripts/check-all.mjs` 出现 1 次；sha256 `8b8f4824…` 与记录一致，mtime 12:37:25 未变；与 `validate-full.md` 第 8–9、18–22、141 行记载一致。
- 新鲜度：当前 HEAD `8dacc3a7`；`git diff --name-only 4bc1ce1a..HEAD -- scripts docs` = 0；`4bc1ce1a..HEAD` 仅 4 个 spec 证据文件（`impl-4.1.md`、`review-4.1.md`、`validate-full.md`、`tasks.md`）；`git diff --name-only df09e04d -- . ':!.kiro/specs/**'` 恰 5 个规则面文件（注释与文档、工程基线、standards/README、门禁规范、check-repo.mjs）；4.1 后规则面零改动。
- 评审同一证据核对：`evidence-recheck.md` 口径 V1=`review-4.1.md`、V2=`review-4.2.md`；实测 `review-*.md` 13 份（`review-1`、`2.1`–`2.5`、`3.1`–`3.5`、`4.1`、`4.2`）结论均 `APPROVED`，与列出清单一致。V1 明文「全量日志实测（`validate-full-gate.log` 核对，未重跑全量）」（`review-4.1.md:13`），仅轻量快检（:18–20）；V2 明文「独立复跑轻量快检（未重跑全量）」「全量证据核对（读落盘，不重跑）」（`review-4.2.md:13,18`）；两者读同一份 `validate-full-gate.log` / `validate-full.md`，未各自重跑全量。逐任务评审 mtime 10:25–12:32 均早于 4.1 捕获 12:37；`review-2.1.md:16` 与 `review-3.2.md:14` 的 `pnpm check:all` RC=0 属 4.1 前任务阶段记录，`impl-3.2.md:27`「完整 `pnpm check:all` 未跑，由评审复跑」与正文相符，不冒充 4.1 证据，说明合理。
- `tasks.md`：diff 仅第 108 行 4.2 勾选 `[ ]`→`[x]` 与末尾新增 `## Implementation Notes` 三行（验证证据路径、完成断言、复核记录）；4.3 仍 `[ ]`；任务正文、依赖与其它复选框未改。Implementation Notes 写回 `.kiro/specs/20261216-readme-bilingual-rules/task-back/validate-full.md`（路径可从工作区解析）、`RC=0`、失败清单=无、末行 `退出码：0`、`complete-assertion.md`（`FEATURE_GO` / `VERIFIED`）、`evidence-recheck.md`；按记录的 `pnpm check:all` 可追到日志 `exit_code=0` / RC=0。
- 独立复跑轻量检查（未重跑全量）：`node scripts/check-repo.mjs` → RC=0，`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`；`node scripts/check-standards.mjs` → RC=0，`check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`；`STEPS.length` → `9`；与 `evidence-recheck.md:57` 逐字一致。
- 卫生与残留：4.3 改动/新增文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、无密钥；`git ls-files '*README.en.md'` 0、`find` 无 `rt11-probe*`；工作区无其它临时残留。

## 发现（非阻塞）

1. **FYI**：`complete-assertion.md:16` 与 `review-4.2.md:18` 仍引用 4.3 前的 `validate-full.md` 首行形态 `- RC: 0；失败清单：无`。这是 4.2 时点的真实记录；4.3 按票面规范首末行，已批准的 4.2 证据不回改，不构成缺陷。
2. **FYI**：`validate-full.md:22` 的「首行 / 末行」一行归属其上一行的 `validate-full-gate.log`，现 `validate-full.md` 自身首末行也满足票面，不影响判定与可复跑性。

## 结论

4.3 三条验收均满足：`validate-full.md` 首行为 `RC=0；失败清单：无`、末行为 `退出码：0`，`GO` / `未满足需求 ID：无` 保留，46/46 矩阵与 4.1 原始证据未被篡改；`evidence-recheck.md` 的 V1/V2 与逐任务评审共用同一份全量证据、无重复全量运行且 13 份评审清单属实；`tasks.md` 末尾 Implementation Notes 写回路径、RC、失败清单、末行退出码、完成断言与复核记录，任务语义与其它复选框未改、4.3 仍 `[ ]`；独立轻量复跑一致、无临时残留。予以 `APPROVED`。
