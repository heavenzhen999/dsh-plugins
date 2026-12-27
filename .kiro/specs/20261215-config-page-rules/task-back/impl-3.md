---
STATUS: READY_FOR_REVIEW
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.md
---

## 变更摘要

- 仅改 `docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-17` 条款块，标题改为「测试与保存的取值来源」，保留任务 2 对 `-8` / `-12` / `-14` 的改动，不回退、不覆盖。
- 条款分编辑区型（测试用编辑区当前草稿值、不读已保存快照）与自动读取型（无用户可编辑连接参数，测试以当场重读的最新配置发起、不读已保存快照；保存前重读并以最新值写入；读取失败或安装信息不可识别当场报错、不沿用旧值；两支成功/失败均不写盘，「保存」是唯一写入口）。
- 派生约束补齐自动读取型可观察判据（改安装信息直接测试取新配置、保存重读写入最新值、两种失败当场报错不沿用旧值、测试前后配置不变与写入口计数 0）。
- 判定方式首句保持「人工判定。」，spec 段分编辑区型 ①–③ 与自动读取型 ④–⑦，并补静态判据；负例复验补自动读取型一支。
- 条款末段写 `R-2-CL-CFG-17′` 修订括注并保留原口径（测试只用编辑区当前草稿值；无编辑区插件请求体为空且不产生配置值）。

## 证据明细

- 标准门禁：`node scripts/check-standards.mjs` → RC=0（19 个族、145 条条款、31 条规则登记/启用），日志 `task-back/logs/impl-3-check-standards.log`。
- spec 门禁：`node scripts/check-repo.mjs spec` → RC=1，本 spec 零命中；唯一红点为无关既有项 `.kiro/specs/20261215-config-page-form-revision/ui-design.md: -: ui_design.required 为 true 时该契约必须存在`，日志 `task-back/logs/impl-3-check-repo-spec.log`。
- 文本核对：`git diff -- docs/standards/` 仅显示 `-8` / `-12` / `-14`（任务 2 已有）与 `-17`（本任务）改动；本任务对 `-17` 仅替换标题、条款、派生约束、判定方式、负例复验 5 段；`-17` 条款块含两种形态取值来源、测试不写盘与保存唯一写入口、修订括注；在 `-17` awk 块内核对通过，日志 `task-back/logs/impl-3-text-checks.log`。
- 范围核对：未改 tasks.md、其他条款、其他文件、`scripts/**`、`packages/**`；未创建 git 提交。
