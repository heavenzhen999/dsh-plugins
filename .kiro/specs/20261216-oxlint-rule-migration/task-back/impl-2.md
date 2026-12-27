STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.log

## 变更摘要

- 核对既有未提交实现：`oxlint-plugin-helpers.mjs`（63 导出）与 `oxlint-plugin-text-helpers.mjs`（8 导出）只导出纯函数/常量，唯一外部依赖为 `./plan-coordinate.mjs` 的 `hasPlanCoordinate` 复用导出。
- 静态审计确认两个助手无文件/网络/环境 IO 导入与调用（`process.cwd()` 仅按设计用于 `REPO_ROOT`）；`toRepoPath`、`parseImportRecords`、`codeLines`、`stripCommentsKeepingLines` 输入输出稳定。
- 规则侧经助手/既有纯模块引用可追踪：`viewShapeHits`（`view-scan`）、`routeShapeHits`/`hasRuntimeStyleInjection`/`resolveImporterTarget`（`src-scan`）、`parseFile` 等（`cfg-ast`）、`hasPlanCoordinate`（`plan-coordinate`）。
- `view-scan.mjs` 与 `plan-coordinate.mjs` 的注释已同步到新规则文件路径与规则名；对比 HEAD 基线导出形态与样例输入行为一致，且无旧入口/旧规则名残留。
- 核对后既有两个助手与两处注释修改均符合设计，无需补差异；本任务未改动源码、未暂存、未提交、未改 `tasks.md`。

## 证据明细

- 验证命令与退出码：助手纯度与导出审计 `RC=0`；复用来源基线导出/行为比对 `RC=0`；旧注释引用扫描 `grep_rc=1`（无命中）；`node scripts/check-repo.mjs` `RC=0`（22 段 / 9 包）；`node scripts/check-standards.mjs` `RC=0`（19 族 / 145 条款 / 55 规则登记 / 55 启用）；`pnpm check:all` `RC=0`（9 项全过，0 失败）。
- 临时基线探针文件已清理，工作区无本任务残留；原始输出见 `task-back/impl-2.log`。
