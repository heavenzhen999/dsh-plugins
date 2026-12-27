---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- 根 `README.md`：删包表里 `dsh-whale-on-desk` 整行；「适用对象」句「7 个画设置卡的插件包」→「6 个」，枚举删除该项（现存 6 项：cost-panel、figma-mcp、git-worktree、open-in-editor、session-notification、ui-plus）。
- `packages/dsh-plugin-shared/README.md`：25 行表格行（两张常量表）+ 1 行散文枚举的消费方位置删该名；`:138` 散文枚举「7 个消费包为…」→「6 个」并删该名；全文该名零命中（原 26 处）。
- 计数未用 `packages/` 目录数（现 9）取数，按该节自身枚举口径取 6；目录数与枚举口径不同集合，未照抄。
- 只改上述两个文件；未动其它包源码注释（2.4 承接）、`docs/**`、`tasks.md`，未 `git add`/`commit`。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.3
- TASK_BRIEF: 根 README 包表删该行、「画设置卡的插件包」计数 7→6 并删枚举项；共享包 README 消费方单元格删该名；两文件该名零命中。
- FILES_CHANGED: README.md, packages/dsh-plugin-shared/README.md
- REQUIREMENTS_CHECKED: 3.1, 3.3
- DESIGN_CHECKED: File Structure Plan > Modified Files 第 3、4 行；Requirements Traceability 的 3.1、3.3 行；Components and Interfaces > 「删除与文本面」Responsibilities（C3 计数真源）
- RED_PHASE_OUTPUT: 不适用（纯文档删改，无新增行为）
- TESTS_RUN: 任务卡验证命令 → ROOT_W=0、SHARED_W=0、COUNT=1、RC=0；`pnpm check:repo` 仅 1 处报错且属 2.4 承接面（见 CONCERNS），README/limits 查表面无违规；表格列数复核：共享包 README 所有 `|` 行均为 3 列。
- CONCERNS: `pnpm check:repo` 现红，原文前 4 行：「$ node scripts/check-repo.mjs」「packages/dsh-figma-mcp/src/client/index.ts:9: R-1-CM-DOC-6: 注释引用了不存在的路径：packages/dsh-whale-on-desk/src/client/index.ts」「check:repo失败（1 处）」「[ELIFECYCLE] Command failed with exit code 1.」——该文件（及同类跨包注释）由 2.4 承接，本次不越界修改；另 design.md Modified Files 写的「6 行常量表」与实况 25 行表格行不符，按任务卡口径以「该包名零命中」为准。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 不适用
