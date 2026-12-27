# 4.3 证据落盘与复核记录

- spec：`20261216-readme-bilingual-rules`
- 任务：`4.3 证据落盘与复核`
- 日期：2026-12-17
- HEAD：`8dacc3a7`（4.1 全量证据捕获于 `4bc1ce1a`；其后仅 spec 证据提交）
- 边界：只规范 `task-back/validate-full.md` 首末行、追加 `tasks.md` 末尾 `## Implementation Notes`、新增 `task-back/evidence-recheck.md` 与 `task-back/impl-4.3.md`；不改实现代码、`docs/**`、README、`package.json`、`tasks.md` 复选框/任务正文/依赖行；不提交；不重跑全量 `pnpm check:all`。

## 1. 证据文件核对

### 1.1 `task-back/validate-full.md`

| 项 | 复核值 |
| --- | --- |
| 行数 | 147（原 146 行，仅在文末追加 1 行） |
| 首行 | `RC=0；失败清单：无`（由 `- RC: 0；失败清单：无` 规范为无前导 `- ` 的首行） |
| 倒数第 3–1 行 | `结论：GO` / `未满足需求 ID：无` / `退出码：0`（末行为退出码） |
| 需求矩阵 | 46 行、唯一需求 ID 46 个（1.1–8.5），与 `requirements.md` 验收标准 46 条一致 |
| 计数 | 规则面 5 文件；逐任务评审 11 份 + V1/V2 = 13 份均 APPROVED；门禁 9 项（`STEPS.length = 9`）；`5.4` 单列为下游迁移触发项、不阻断 GO |
| sha256 | `02a864a9226b4280c8245982e4ace6e0a841c6cdab88e8b36a1dffd27ab7bdcd`（格式补齐后；原文件 `2b3858bf...`） |

说明：4.1 的原始验证结论、46/46 矩阵、逐条实现/测试位、5.4 单列与跨任务一致性/设计对齐内容未改写；本次仅做首行规范化与末行补齐。

### 1.2 `task-back/validate-full-gate.log`（4.1 全量原始日志，`.gitignore` 忽略不入库）

| 项 | 复核值 |
| --- | --- |
| 行数 | 1151 |
| 首行 | `RC=0；失败清单：无` |
| 末行 | `exit_code=0`（原始输出末行为 `check:all 通过（9 项）`） |
| 捕获元信息 | 第 2 行标注捕获时间 `2026-12-17 12:35:40 CST`、HEAD `4bc1ce1a` |
| 全量调用次数 | `node scripts/check-all.mjs` 出现 1 次 |
| 通过项 | 9 个 `ok` 步骤（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），`check:all 通过（9 项）` 1 次 |
| sha256 | `8b8f4824fc6c6160931ffa1dd3a08eb7a2bb199e515a66282652e4bfd811ecfe`（4.3 复核期间未变） |

## 2. V1、V2 与逐任务评审的同一证据核对

口径：V1 = 4.1 全量套件与覆盖矩阵评审 `review-4.1.md`；V2 = 4.2 完成断言评审 `review-4.2.md`。

| 评审 | 结论 | 引用的全量/任务证据 | 是否重跑全量 |
| --- | --- | --- | --- |
| V1 `review-4.1.md` | APPROVED | `validate-full-gate.log`（1151 行、首末行、9 ok、捕获时间/HEAD）与 `validate-full.md` | 否；明文「全量日志实测（`validate-full-gate.log` 核对，未重跑全量）」；仅轻量快检（STEPS=9、`check-standards`、`check-repo` 六段） |
| V2 `review-4.2.md` | APPROVED | 同一份 `validate-full-gate.log` / `validate-full.md`（读落盘） | 否；明文「独立复跑轻量快检（未重跑全量）」「全量证据核对（读落盘，不重跑）」；仅轻量快检（`check-repo` 全段、`check-standards`、STEPS=9） |
| `review-1.md` | APPROVED | 任务 1 基线证据 `baseline-pre.md`、`check-all.log`、三项脚本 `.log`（4.1 前，mtime 10:25） | 否；仅读基线日志并复跑三项轻量脚本 |
| `review-2.1.md`–`review-2.5.md`（5 份） | 均 APPROVED | 各自任务证据（`impl-2.x*.log`、`negative-matrix.md` 等；mtime 10:43–11:18） | `review-2.1` 在任务阶段记录 `pnpm check:all` RC=0（4.1 前，非 4.1 证据复跑）；其余仅任务级快检/注入复验 |
| `review-3.1.md`–`review-3.5.md`（5 份） | 均 APPROVED | `negative-matrix.md`、`impl-3.x*.log`、`scope-check.md`（mtime 11:37–12:32） | `review-3.2` 在任务阶段由评审复跑 `pnpm check:all` RC=0（`impl-3.2.md:27` 记「完整 `pnpm check:all` 未跑，由评审复跑」，4.1 前）；其余仅任务级快检/只读核对 |

复核结论：

- 4.1 的唯一全量证据是 `validate-full-gate.log`（捕获时间 `2026-12-17 12:35:40 CST`、HEAD `4bc1ce1a`、`node scripts/check-all.mjs` 仅 1 次）；V1 与 V2 均只读该日志/`validate-full.md` 加轻量快检，**没有各自重跑一次全量套件**，两者引用的是同一份证据。
- 逐任务评审 `review-1.md`、`review-2.1.md`–`review-2.5.md`、`review-3.1.md`–`review-3.5.md`（11 份）全部早于 4.1 全量捕获（mtime 10:25–12:32 < 12:37），引用各自任务证据，未引用也无法引用 4.1 证据；其中 `review-2.1` / `review-3.2` 在各自任务阶段记录过 `check:all` RC=0，属 4.1 前的任务级校验，不构成对 4.1 证据的重复运行。
- 现有 13 份 `review-*.md`（`review-1`、`review-2.1`–`review-2.5`、`review-3.1`–`review-3.5`、`review-4.1`、`review-4.2`）结论均为 `APPROVED`；4.2 断言所称「12 份评审」为当时已有口径（`review-1`..`review-4.1`），追加 `review-4.2` 后共 13 份。

## 3. 新鲜度、路径复跑与计数

- 新鲜度：当前 HEAD `8dacc3a7`；`4bc1ce1a..HEAD` 仅 4 个 spec 证据文件（`impl-4.1.md`、`review-4.1.md`、`validate-full.md`、`tasks.md`），`git diff --name-only 4bc1ce1a..HEAD -- scripts docs` = 0 文件；`git diff --name-only df09e04d -- . ':!.kiro/specs/**'` 恰 5 个规则面文件；4.1 后实现代码/规则面零改动，证据新鲜，无需也不应重跑全量。
- 路径复跑/追查：`validate-full.md` §1 记录命令 `pnpm check:all`（结果 9/9、退出码 0、门禁 9 项）；按路径可追到原始日志 `validate-full-gate.log`（RC=0、`exit_code=0`）。任务 4.3 未重跑全量；轻量快检 `node scripts/check-repo.mjs` RC=0（`扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1）`）、`node scripts/check-standards.mjs` RC=0（`19 个族登记、146 条条款、31 条规则登记 / 31 条启用`）、`STEPS.length = 9`，与 `validate-full.md` 第 25 行及日志一致。
- 证据路径写回：`tasks.md` 末尾 `## Implementation Notes` 已写入本记录、`validate-full.md`（`RC=0`，失败清单=无，末行 `退出码：0`）与 `complete-assertion.md`（`FEATURE_GO` / `VERIFIED`）；未改动任何复选框、任务正文或依赖行。
- 计数汇总：需求 46/46；规则面 5 文件；负例矩阵复用 `task-back/negative-matrix.md`（3.1–3.5，不重跑）；逐任务评审 11 份 + V1/V2 共 13 份均 APPROVED；门禁 9/9（步骤数 9）。
