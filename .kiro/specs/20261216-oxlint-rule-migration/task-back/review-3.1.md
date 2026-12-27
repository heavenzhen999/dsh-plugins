---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（impl-3.1.log 记录 `pnpm check:all` 9/9 RC=0；独立探针：拆分后插件与 HEAD 单体基线对同一负例集输出逐条一致，各 37 条命中、diff 0）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Static checks: PASS（21 条规则共 31 个消息模板，全部以「（R-…）」结尾且括注编号与文件名/条款编号逐字一致；无 fs/网络/子进程/写盘）
  - Boundary: WITHIN（3.1 未改源码，仅新增 task-back/impl-3.1.{md,log}；21 个规则文件与检查脚本 mtime 均早于本任务）
  - Boundary audit: CLEAN（规则仅导入 `../lib/oxlint-plugin-helpers.mjs`，助手无 IO；无跨规则依赖）
  - RED phase: N/A（非行为性核对任务，既有拆分实现已存在）
- FINDINGS:
  1. `scripts/oxlint-plugin-dsh/R-*.mjs` 中 21 条既有规则文件齐全，文件名 stem 与 `index.mjs` 注册键逐字一致（21/21）；默认导出均为 `{ meta, create }`。
  2. 独立负例探针覆盖 21 条规则（含 `R-1-CM-NAME-7` 下划线前缀与大小写两面及多消息面），拆分后与 HEAD 单体基线的命中文件/行/列/消息文本/归一化规则名逐条等集；21 条全部有命中，无空判、无错归类、无漏报多报。
  3. 规则只做当前文件 AST/文本判定，导入仅 `../lib/oxlint-plugin-helpers.mjs`，无 fs/网络/子进程/写盘；共享助手与 `view-scan` 无 IO。
  4. `R-1-CM-NAME-7.mjs` 在同一文件合并两个面并合并访问器：`_privateZ` 报下划线前缀消息，`my_function_z` 报下划线连接词消息，两条消息互不覆盖。
  5. 工作区其余未提交改动（`.oxlintrc.json`、`check-repo`/`check-standards`、`index.mjs`、`docs/**`）mtime 均早于 3.1 执行时段，属既有迁移实现与后续任务范围；本任务无越界源码改动，无临时探针残留。
- REMEDIATION: N/A
- SUMMARY: 21 条既有规则的拆分、命名/消息/条款编号一致、单文件无 IO 与 NAME-7 双面经独立基线与探针复核全部成立，且未越界改源码。
