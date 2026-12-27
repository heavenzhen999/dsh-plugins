---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 核对既有 21 个 `scripts/oxlint-plugin-dsh/R-*.mjs` 规则文件：文件数与清单一致，默认导出对象均被 `index.mjs` 以同名条款键注册，21/21 一致。
- 与 HEAD 单体基线逐规则比对 `meta.messages`：20 条一一对应，`R-1-CM-NAME-7` 合并两个旧规则后 5 条消息文本与基线完全一致，最终 21 条规则全部 `clause_ok`。
- 负例探针（23 个探针文件，覆盖 21 条规则及各多消息面）分别对基线插件与拆分后插件运行 oxlint：命中数 47 对 47，文件/行号/消息文本逐条等集，无漏报、无多报。
- `R-1-CM-NAME-7` 同一文件两面均命中且消息独立：`_private` 报下划线前缀消息，`my_function` 报标识符大小写消息，两条消息不同、互不覆盖。
- 静态审计：21 个规则文件仅导入 `../lib/oxlint-plugin-helpers.mjs`，无 `node:fs`/网络/子进程/`readFile`/`writeFile`/`fetch`/`process.`/`require` 调用；判定只读当前文件 AST 或文本。
- 结论：既有拆分实现与任务要求无差异，未改动源码、未暂存、未提交、未改 `tasks.md`；仅新增本回执与 `task-back/impl-3.1.log`，临时探针目录已清理。
- 验证：`node scripts/check-repo.mjs` `RC=0`、`node scripts/check-standards.mjs` `RC=0`、`pnpm check:all` 9 项全过 `RC=0`。

## 证据明细

- 规则文件与注册：`task-back/impl-3.1.log` 的 `== names ==` 段记录 21 个文件逐项 `index_key_match=true`，`files 21 failures 0`。
- 消息与条款编号：`== compare ==` 段记录 21 条 `clause_ok shape_ok`，基线消息 `missing [] extra []`；`NAME-7 baseline msgs 5 new msgs 5`。
- 负例对比：`== probes ==` 段记录全部探针 `OK ... baseline=N current=N` 且 `failures 0`、`probe dir removed: true`；`NAME-7 faces: underscore_ok casing_ok two_distinct_messages`。
- 命中明细：`== probe hit records ==` 段保留拆分后规则的实际输出（含 21 条规则命中记录与 `R-1-CM-NAME-7` 两条不同消息）。
- 门禁输出：`RC_REPO=0`、`RC_STANDARDS=0`、`RC_ALL=0`，`check:all 通过（9 项）`。
- 临时探针文件位于 `packages/t31-probe-pkg` 与 `task-back/.t31-tmp`，运行后已删除并确认无残留。
