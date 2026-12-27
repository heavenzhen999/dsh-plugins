# 9.3 证据落盘与复核

- 复核时间：2026-12-16T10:40 +0800
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- HEAD：`8c2b98f3 docs(standards): 20261215-config-page-rules 清理旧状态口径交叉引用`（规则提交，1 个文件：`docs/standards/2-client-配置页形态.md`）；前序提交 `12097de2`（首轮 spec 产物与证据）、`5b6c5972`（初始规则提交，3 个标准文档）。

## 结论

**通过复核。** 9.1 与 9.2 共用同一份全量套件证据（`task-back/validate-full.md` + `task-back/logs/impl-9.1-check-all.log`/`.rc`），没有各跑一次；证据首末行与结论一致；`tasks.md` 末尾证据路径与文件实际路径一致；待提交清单只含本 spec 的 spec 产物与 `task-back/**/*.md`，日志不提交。

## 一、证据文件首末行与结论

- `task-back/validate-full.md`
  - 首行：`RC=1 ｜ FAILURES=1（check:repo，外部既有项：20261215-config-page-form-revision/ui-design.md 未生成）｜ gates=8/9 ｜ 退出码 1（task=9.1 run=2026-12-16T10:35+08:00）`
  - 结论 `MANUAL_VERIFY_REQUIRED`；未满足需求 ID：无（31/31 满足）
  - 末行：`退出码：1`
- `task-back/complete-assertion.md`
  - 首行：`RC=1 ｜ FAILURES=1（check:repo，外部既有项：20261215-config-page-form-revision/ui-design.md 未生成）｜ 用例=FEATURE_GO ｜ 结论=MANUAL_VERIFY_REQUIRED（task=9.2 run=2026-12-16T10:38+08:00）`
  - 结论 `MANUAL_VERIFY_REQUIRED`（缺件仅为外部 `ui-design.md` 未生成；本 spec 31/31 满足）
  - 末行：`退出码：1`
- 全量日志 `task-back/logs/impl-9.1-check-all.log`：第 12 行外部缺件、第 13 行 `check:repo失败（1 处）`、`check:standards通过（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）`、尾部 8 项 `ok` + `FAIL check:repo` + `check:all 失败（1/9 项）`；退出码文件 `impl-9.1-check-all.rc` = `1`。

## 二、同证据复用（不重复跑全量）

- 9.1：`impl-9.1.md` 记「跑一次 `pnpm check:all`」并指向 `task-back/logs/impl-9.1-check-all.log`（本次证据产生的唯一一次全量运行）。
- 9.2：`impl-9.2.md` 明确复用 9.1 的落盘证据，不重跑全量套件。
- 任务 8 的评审（`review-8.md`）使用的门禁为 `check-standards` / `check-gate` / `check-repo spec`，不产生第二份全量日志。

## 三、`tasks.md` 末尾证据路径一致性

`tasks.md` 末尾写回：`task-back/validate-full.md`、`task-back/complete-assertion.md`、`task-back/evidence-recheck.md`、任务回执 `task-back/impl-*.md`、`task-back/review-*.md`。对应文件均存在。

## 四、待提交清单（本次 spec 面提交，不装规则修改）

- 规格产物（6 个）：`brief.md`、`requirements.md`、`research.md`、`design.md`、`tasks.md`（提交时勾选 9.1–9.3）、`spec.json`。
- 任务回执与证据：`task-back/*.md`（含本轮 `impl-8.md`、`review-8.md`、`impl-9.1.md`、`impl-9.2.md`、`impl-9.3.md`、`evidence-recheck.md`、更新后的 `validate-full.md`、`complete-assertion.md`）。
- 不提交：`task-back/*.log`（`.gitignore` 忽略 `*.log`）与 `task-back/logs/**`（`.git/info/exclude` 忽略 `logs/`）。

## 五、边界

- 已跟踪已改文件：`.kiro/specs/20261215-config-page-rules/` 下 6 个规格产物与 `task-back/**/*.md`（不含已忽略日志）；工作区另有与本次无关的未跟踪目录 `.kiro/specs/20261215-config-page-form-revision/`。
- 规则提交 `8c2b98f3` 只含 `docs/standards/2-client-配置页形态.md`；`scripts/**`、`packages/**`、`docs/limits/**`、稿面文件与无关 spec 零改动。
