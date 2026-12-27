---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 逐条核对既有 21 个完整迁移规则文件与 HEAD 版 `scripts/check-repo.mjs` 原判据：判定面、排除面、消息语义与条款编号一致；未发现需修复差异，未改动源码、未暂存、未提交、未改 `tasks.md`。
- 静态审计：21 个规则文件仅导入共享助手与既有纯判定模块（`src-scan` / `view-scan` / `cfg-ast`），无 `node:fs`、读文件、写盘、网络或子进程调用。
- 21 条条款各一条违例负例，以只启用目标规则的临时配置逐条运行 oxlint：21/21 均以 `dsh(R-…)` 报出、消息含对应条款编号，退出码均为 1。
- 当前仓库源码运行 `pnpm lint` 退出码 0、无违例行；21 条迁移规则逐条命中数均为 0。
- `node scripts/check-repo.mjs`、`node scripts/check-standards.mjs` 退出码均为 0；`pnpm check:all` 9 项全过、退出码 0。
- 临时探针目录与临时配置已清理，工作区无探针残留；仅新增本回执与 `task-back/impl-3.2.log`。

## 证据明细

- 负例命中逐条记录、清理确认与静态审计结论：`task-back/impl-3.2.log` 的 `== static audit ==`、`== negative probes ==`、`== probe cleanup ==` 段。
- 当前仓库零命中：`task-back/impl-3.2.log` 的 `== repo zero-hit: pnpm lint ==` 段（`migrated_rules=21 total_hits=0`）。
- 门禁与自查：同文件 `== check:repo ==`、`== check:standards ==` 与 `== check:all ==` 段（均 `RC=0`）。
