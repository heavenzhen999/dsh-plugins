---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- 逐条核对 4 个既有部分迁移规则文件与 HEAD 版 `scripts/check-repo.mjs` 原判据：判定面、消息语义、条款编号、剩余半边切分均一致，未发现需修复差异；未改动源码、未暂存、未提交、未改 `tasks.md`。
- `R-1-CM-TEST-2`：仅判 `packages/*/tests/*.{ts,tsx}` 含用例调用但非 `.spec.ts` / `.spec.tsx` 后缀；不判 `*.test.*` 命名与 `__tests__/` 目录（剩余半边）。
- `R-1-CM-DOC-6`：仅判注释内机器绝对路径、`UP` 裸引用、包根与包短名形态；所有仓根锚定路径不判存在性，包内裸文件名不判唯一性（剩余半边）。
- `R-1-CL-SLOT-7`：仅判非共享包 `src/**/*.tsx` 内去注释后的 `slots.inject` / `slots.register` 调用；不判 `styles/` 集中目录（剩余半边）。
- `R-1-CL-I18N-4`：复用 `hasRuntimeStyleInjection()`，仅判 `packages/*/src/**` 脚本文件中同一花括号块内 `createElement('style')` 与 `textContent` 共现；不判非 `.module.css` 与 `styles/` 目录（剩余半边）。
- 联合探针（4 条规则同时启用）：7 条负例命中均归到各自条款（DOC-6 四种消息形态齐全），正例文件零命中，无跨条款误归属；探针目录与临时配置已清理，工作区无残留。
- 静态审计：4 个规则文件只导入共享助手与既有纯判定模块，无 `node:fs`、子进程、读写文件、网络或 `process.` 调用。
- 验证：`node scripts/check-repo.mjs` RC=0、`node scripts/check-standards.mjs` RC=0、`pnpm check:all` 9 项全过 RC=0（含 `lint` 全仓零命中）。

## 证据明细

- 探针输出、断言逐项 PASS 与清理确认：`task-back/impl-3.3.log` 的 `== negative & positive probes (four rules enabled together) ==` 段（`probe_summary: total_hits=7 failures=0`，`probe_cleanup: probe_dir_removed=true config_removed=true`）。
- 静态审计与无残留：同文件 `== static audit ==` 段（`forbidden_io_tokens=none`、`probe_residue=none`）。
- 门禁与自查：同文件 `== check:repo ==`、`== check:standards ==` 与 `== check:all ==` 段（均 `RC=0`，`check:all 通过（9 项）`）。
