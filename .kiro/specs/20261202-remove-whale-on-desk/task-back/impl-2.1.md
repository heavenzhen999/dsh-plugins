---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- 删除整目录 `packages/dsh-whale-on-desk/`（94 文件）；`packages/` 下现余 9 个 `dsh-*` 包，无残留空目录。
- 删除 4 个资产脚本，`ls scripts/whale-*.mjs | wc -l` = 0；删除限制档 `docs/limits/whale-on-desk.md`。
- `pnpm install`（非 `--lockfile-only`）重生成 `pnpm-lock.yaml`，INSTALL_RC=0；锁文件内 `whale-on-desk` 命中 0；`--frozen-lockfile` 复验 FROZEN_RC=0。
- 变更面 = 删除 99 文件 + `pnpm-lock.yaml`；未触碰座位表、README、`docs/standards/**`、`历史计划归档`、`.kiro/specs/**`（本 spec 回执除外）、`docs/todo/**`，未改 `tasks.md`，未 `git add`/`commit`。
- 残留 `M .kiro/steering/roadmap.md` 与 `?? .kiro/specs/20261202-remove-whale-on-desk/` 属开工前既有状态，非本任务改动。
- 已知中间态：`pnpm check:all` 预期因座位表仍引用已删包而红（`plugins-settings-seat.ts` 仍有 `'whale-on-desk': 50`），属 2.2 承接，未越界修。
- 删除用 `rm` 而非 `git rm`，改动仅在工作区未暂存，符合「不 git add」边界。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.1
- TASK_BRIEF: 删包整目录 + 4 个精灵图资产脚本 + 该包限制档，不留空目录；用 `pnpm install` 重生成锁文件并以 `--frozen-lockfile` 复验。
- FILES_CHANGED: `packages/dsh-whale-on-desk/**`（94 文件全删）、`scripts/whale-scan-sheet.mjs`、`scripts/whale-process-sprites.mjs`、`scripts/whale-measure-scales.mjs`、`scripts/whale-make-test-grid.mjs`、`docs/limits/whale-on-desk.md`、`pnpm-lock.yaml`
- REQUIREMENTS_CHECKED: `requirements.md` 需求 1（1.1, 1.2, 1.3, 1.4）
- DESIGN_CHECKED: `## File Structure Plan` 的 `### Directory Structure`（design.md:134-148）与 `### Modified Files` 的 `pnpm-lock.yaml` 行（design.md:164）、`## Requirements Traceability` 的 1.1–1.4 行（design.md:213-216）、`### Error Categories and Responses` 的「锁文件冲突」条（design.md:318）
- RED_PHASE_OUTPUT: 不适用——删除类任务无先写测试的红阶段；删前存在性证据：`packages/dsh-whale-on-desk` 目录在、4 脚本在、限制档在、`grep -c whale-on-desk pnpm-lock.yaml`=1。
- TESTS_RUN: 无单元测试可跑（该包测试随目录删除，共享包测试属 2.2）；验收命令见 `task-back/impl-2.1.log`，RC=0，读数 `PKG_GONE_OK` / `LIMIT_GONE_OK` / 脚本计数 0 / 锁文件命中 0 / `FROZEN_RC=0`。
- CONCERNS: ① 本任务后 `pnpm check:all` 预期为红，属 2.2 承接的已知中间态；② 提交时勿把 `.kiro/steering/roadmap.md` 与 spec 目录计入本任务文件面；③ 锁文件重生成的原始输出 `/tmp/whale-install.log` 已随会话丢失，关键读数（INSTALL_RC=0、Done in 5.9s、仅 ui-plus prepare 与 peer warning）已留在 `task-back/impl-2.1.log` 关联的回执正文。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 无
- EVIDENCE: `task-back/impl-2.1.log`（组合验收命令 RC=0）；路径核对 `packages/` 现存 9 个 `dsh-*` 目录且不含 `dsh-whale-on-desk`。
