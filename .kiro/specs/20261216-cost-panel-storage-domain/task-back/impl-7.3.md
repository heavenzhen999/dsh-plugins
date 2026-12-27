---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/verify-full.md
---

## 变更摘要

- 任务性质：证据簿记与复核。不重跑全量套件（复用落盘日志）、不改源码与生产文档、不创建提交。
- 复核结论：7.1 / 7.2 / 7.3 与 17 份任务级评审共用同一份特性级全量证据 `task-back/verify-full.log`（本 feature 仅此一次 7.x 全量运行），没有各跑一次；证据新鲜（HEAD `08545675`，证据 04:47 晚于最后一次代码改动，工作树对 `packages/`、`docs/` 无未提交改动）。
- 形态整改（按任务 7.3「首行 RC 与失败清单、末行退出码」，未重跑）：`verify-full.md` 首行改为 `RC=0｜失败清单=0 条`、标题下移一行（总行数不变，`:24`/`:25`/`:28-33` 引用不失效），末尾新增「复核（任务 7.3）」节，末行仍为 `退出码：0`。
- 计数复核（按落盘日志聚合，与证据文本一致）：9 项门禁全 ok、失败 0 条；9 包 291 测试文件 / 5652 例；本包 88 文件 / 2004 例；日志 1045 行；需求覆盖 24/24（`requirements.md:21-64` 实测 24 条）；17 份 `review-*.md` 全 `STATUS: APPROVED`。
- 计数/口径修正（只改证据文本，不重跑）：`verify-completion.md` 按其自身六节次把「五个要件中四个」修正为「六个要件中五个」，`GAPS` 的「其余四要件」修正为「其余五要件」；`validate-full.md` 冒烟前置补注（包内 `dsh.engines.dsh` = `>=0.2.2-rc.2 <0.3.0`，冒烟提示语 `>=0.1.5-rc.1` 取自 `scripts/plugin-local-shared.mjs:38` 旧字面量）；`verify-full.md` RC 行移至首行后，`impl-7.2.md` 与 `verify-completion.md` 中 `verify-full.md:3` 引用改为 `:1`。
- 落盘：`tasks.md` 末尾新增「## 验证证据」小节；既有任务行与勾选状态未动（7 / 7.1 / 7.2 / 7.3 仍为未勾选，勾选由评审后置处理）。
- 边界：仅改 `.kiro/specs/20261216-cost-panel-storage-domain/` 下 `tasks.md` 与 `task-back/` 证据文档；未改源码/生产文档、未创建提交、未触碰主工作区；未加载 memory-closeout、未写记忆。

## 证据明细

- 全量门禁：`task-back/verify-full.md`（首行 RC、末行退出码）、`task-back/verify-full.log`（1045 行，末行 `check:all 通过（9 项）`；聚合 `Test Files` 合计 291、`Tests` 合计 5652）；本包 `verify-full.log:615-616`（88 / 2004）。
- 运行时冒烟：`task-back/verify-full-smoke.log`（5 行，RC=1，`未找到 dsh CLI（ENOENT）`）；`verify-full.md:28-33` 记该维度 `MANUAL_REQUIRED`，不伪造通过。
- 验证报告：`task-back/validate-full.md:8`（DECISION `MANUAL_VERIFY_REQUIRED`）、`:19-20`（24/24、无未满足需求 ID）、`:29`（已补版本口径）。
- 完成断言：`task-back/verify-completion.md:2`（STATUS `MANUAL_VERIFY_REQUIRED`）、`:10`（六要件五项通过）、`:27`（GAPS 五要件齐备）、`:32`/`:76`（引用已改为 `verify-full.md:1`）。
- 唯一性证据：`task-back/` 共 19 份日志，仅 `verify-full.log` 为特性级全量；`impl-6.1.log:1047`、`impl-6.2.log:177` 的 `check:all 通过（9 项）` 属各自任务验收、不由 7.x 触发；17 份 `review-*.md` 无一份引用 `verify-full`（评审读各自任务证据，未复跑特性级套件）。
- 写回与门禁：`tasks.md` 末尾「## 验证证据」列上述路径与结论；写回后 `node scripts/check-repo.mjs` RC=0（`check:repo通过（扫描 25 段 / 9 包…）`，日志 `/tmp/checkrepo-7.3.log`）。
- 复跑口径：全量门禁 `pnpm check:all` 期望退出码 0（工作树对源码零改动时）；冒烟 `pnpm smoke` 需先补齐 PATH 上的 `dsh` CLI。
