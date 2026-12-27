---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm lint` RC=0、`node scripts/check-standards.mjs` RC=0、`node scripts/check-repo.mjs` RC=0；独立负例探针 RC=1、21/21 规则命中）
  - TBD/TODO grep: CLEAN（21 个规则文件无占位标记，仅规则消息文本含 `TODO` 字样）
  - Secrets grep: CLEAN
  - Static checks: PASS（21 个规则文件均默认导出 `{ meta, create }`，消息全部以全角 `（R-…）` 收尾且括注编号与文件名/条款编号一致；仅导入共享助手与 `src-scan` / `view-scan` / `cfg-ast` 纯判定导出，无 fs、网络、子进程或写盘）
  - Boundary: WITHIN（21 个规则文件及其余未提交迁移文件 mtime 均早于本任务执行时段；本任务仅新增 `task-back/impl-3.2.{md,log}`，未改范围外文件）
  - Boundary audit: CLEAN（规则单文件判定、不跨规则依赖；入口、配置、检查脚本与文档未由本任务改写）
  - RED phase: N/A（非行为性核对任务，既有迁移实现已存在）
- FINDINGS:
  1. 21 个规则文件命名、入口注册键、导出形态与消息括注逐条一致；逐条对照 HEAD 版 `scripts/check-repo.mjs`：判定面与排除面一致（shared 包排除、`slot-contract.ts` 豁免、`typeOnly` 豁免、路径/扩展名过滤），复用助手（`parseImportRecords`、`codeLines`、`withoutStrings`、`stripCommentsKeepingLines`、`topLevelLines`、`headerDoc`、`docBody`、`precedingDoc`）与 HEAD 实现一致，`parseFile` / `volatileShapeHits` / `snapshotHits` / `routeShapeHits` / `viewShapeHits` 均为纯判定。
  2. 独立构造的 21 条违例负例以只启用目标规则的临时配置逐条运行：21/21 以 `dsh(R-…)` 报出、消息含对应条款编号、RC=1；排除面样本（`@heavenzhen999/dsh-plugin-shared`、`import type`）未命中；临时探针与临时配置已清理无残留。
  3. 消息语义保留；两处措辞随载体变化作最小调整（ROUTE-7 掩码不可信消息「routes 段」→「路由」、VIEW-4 解析失败消息「views 段」→「组件形态」），语义不变且与更新后的条款文档一致，属非阻塞 FYI。
- REMEDIATION: N/A
- SUMMARY: 21 条完整迁移规则的命名/导出/消息括注、判定面与排除面、消息语义、单文件无 IO 边界经对照 HEAD 基线与独立负例探针全部核验成立，且未越界改动范围外文件。
