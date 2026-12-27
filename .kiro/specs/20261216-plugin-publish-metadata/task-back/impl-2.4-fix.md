---
STATUS: READY_FOR_REVIEW
TASK: 2.4-fix
RC: 0
EVIDENCE: pnpm exec oxfmt <8 files> → RC=0；pnpm fmt:check → RC=0（766 files）；node scripts/check-repo.mjs package-json root → RC=0；git diff --stat 仅 8 个 packages/*/package.json（109 insertions / 109 deletions）；逐包语义核对仅 keywords 数组被格式化器按字典序重排，其余字段值与键集合不变
---

# 任务 2.4 整改回执（fmt:check 格式修复）

## 变更摘要

- 对任务 2.4 改动的 8 个 `package.json` 运行仓库既有格式化命令：
  `pnpm exec oxfmt packages/dsh-cost-panel/package.json packages/dsh-figma-mcp/package.json packages/dsh-git-worktree/package.json packages/dsh-open-design-mcp/package.json packages/dsh-open-in-editor/package.json packages/dsh-prompt-hub/package.json packages/dsh-session-notification/package.json packages/dsh-ui-plus/package.json`
- 仅做 `oxfmt` 格式化：按键序重排对象字段、`keywords` 数组元素按字典序排序；未改任何字段值、键存在性、文案、`files` 条目或其它语义内容。
- 未修改 `tasks.md`、未创建提交、未触碰 8 个 `package.json` 与 `task-back/impl-2.4-fix.md` 之外的文件。

## 证据明细

- 基线（整改前）：对 8 个文件运行 `pnpm exec oxfmt --check ...` → RC=1，输出 `Format issues found in above 8 files`。
- 格式化：运行 `pnpm exec oxfmt <8 files>` → RC=0，输出 `Finished in 1ms on 8 files using 12 threads.`。
- 语义核对（工作区 vs `HEAD:packages/<pkg>/package.json`）：8 包逐字段比较，仅 `keywords` 数组顺序由实现顺序变为字典序（元素集合完全一致），其余所有字段值、`files`、`exports`、`scripts`、依赖字段、`dsh`、`engines` 均相等；对象键顺序调整属 JSON 非语义变化，为 `oxfmt` 规范化结果。
- `pnpm fmt:check` → RC=0：`All matched files use the correct format. Finished in 44ms on 766 files using 12 threads.`（要求退出码 0）。
- `node scripts/check-repo.mjs package-json root` → RC=0：`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 范围核对：`git diff --stat` 仅列出 8 个 `packages/*/package.json`：8 files changed, 109 insertions(+), 109 deletions(-)；新增证据文件为本文件（未跟踪）。
