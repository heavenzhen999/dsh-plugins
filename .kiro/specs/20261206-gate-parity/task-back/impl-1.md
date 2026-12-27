---
STATUS: DONE
TASK: 1
RC: 0
EVIDENCE: task-back/impl-1.log
---

## 变更摘要

- 三处 `LocaleNamespaceMap` 接口键由同值字符串字面量改为计算属性名，各 1 行、共 3 文件 3 行。
- `packages/dsh-cost-panel/src/client/index.ts:45` → `[NS]: CostPanelKey`（`NS` 已在该文件 :34 import）。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts:202` → `[NS]: FigmaMcpKey`（`NS` 同文件 :29 定义，值 = `ENTRY_ID`）。
- `packages/dsh-open-in-editor/src/client/index.ts:51` → `[NS]: OpenInEditorKey`（`NS` 已在该文件 :31 import）。
- 未新增依赖、未改注释、未动 `tasks.md`、未创建 commit。
- 语义校验：探针赋错值仍报 TS2322，`keyof LocaleNamespaceMap` 仍是字面量；探针已删除，`git status --porcelain` 只剩上述 3 个 M 文件。
- 每包 `src/**` 内该命名空间的非注释字符串字面量只剩常量初值 1 处（其余命中均在注释里）。

## 证据明细

- typecheck：RC=0 ×3（dsh-cost-panel / dsh-figma-mcp / dsh-open-in-editor），失败 0 包。
- test（`-- --maxWorkers=1`）：RC=0 ×3；dsh-cost-panel 83 文件 / 2069 用例、dsh-figma-mcp 20 文件 / 487 用例、dsh-open-in-editor 32 文件 / 645 用例，失败 0。
- `pnpm check:repo config`：RC=0，本段红点 0。
- `git diff --stat`：3 files changed, 3 insertions(+), 3 deletions(-)。
- 探针段 RC=2 为预期命中（TS2322），非失败；探针文件已删除。
- 日志：`task-back/impl-1.log`（全部命令原始输出）。
