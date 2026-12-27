---
STATUS: READY_FOR_REVIEW
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.md
---

## 变更摘要

- `R-2-CL-CFG-19`：改为「参数 → 验证」两段（原状态段取消），验证段由「连接测试」操作行构成，测试按钮与状态展示同属该操作行，描述行按「进行中句 > 最近一次测试结果 > 四档档位句」取句；保留说明块与操作行口径；补修订括注。
- `R-2-CL-CFG-20`：四档、分档判据与档位色保留，载体改为描述行状态点与状态句、去掉徽章；违规形态、判定方式、负例复验与立据核查同步；补修订括注。
- `R-2-CL-CFG-21`：保留编号与正文，在条目内末尾另起一行写 `**状态：已作废**（原因：…；替代：R-2-CL-CFG-19、R-2-CL-CFG-20）`，不贴标题行，其后有 `---` 与下一条款隔开。
- `R-2-CL-CFG-22`：判定面限定为描述行的四档连接状态档位句，明确排除测试进行中句与测试结果句；判定方式、负例复验与立据核查同步；补修订括注。
- 未改 `-8` / `-12` / `-14` / `-17` / `-24` 及其他条款、文件；未创建 git 提交。

## 证据明细

- 门禁：`node scripts/check-standards.mjs` RC=0（日志：`task-back/logs/impl-4-check-standards.log`）
- spec 检查：`node scripts/check-repo.mjs spec` RC=1，唯一命中为与本 spec 无关的既有红点 `.kiro/specs/20261215-config-page-form-revision/ui-design.md`（`ui_design.required 为 true 时该契约必须存在`）；本 spec 零命中（日志：`task-back/logs/impl-4-check-repo-spec.log`）
- 文本核对：`python3 /tmp/impl4_text_checks.py` RC=0，33/33 通过（日志：`task-back/logs/impl-4-text-checks.log`）：四个条款块小节完整、判定方式首句均为「人工判定。」、三条修订括注含原口径、`-21` 作废标注形态与位置合法、`-19`/`-20`/`-22` 无旧状态口径残留、diff 仅覆盖任务 2/3 的 `-8`/`-12`/`-14`/`-17` 与本任务的 `-19`/`-20`/`-21`/`-22`，`-24` 及 `HEAD` 逐字节一致
- 改动文件：`docs/standards/2-client-配置页形态.md`（工作区其他已跟踪文件无改动；未提交）
