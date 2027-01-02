---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `docs/limits/open-in-editor.md:30` 宿主菜单项 id 子句：`workspace.rename` → `workspace.edit`，同处按 C3 补括注「该菜单项图标键仍为 `workspace.rename`」。
- 该条目的 `target`、`order: 400`、`resolve` 行为、`separatorBefore`、失败提示与失效后果描述均未改动。
- 仅第 30 行变更（`git diff --numstat` = 1 增 1 删）；第 12、77 行保持任务 1.2 改后原样。
- 未触碰其它文件、未改 tasks.md 与 spec 文档、未提交。

## 证据明细

RED（改前，`grep -nE 'workspace\.(edit|rename)' docs/limits/open-in-editor.md`）：

- `workspace.edit` 计数 = 0
- `workspace.rename` 计数 = 1，位于 `:30`，位置是宿主菜单项 id 本身（`位于宿主 \`workspace.rename\` 100 / ...`）

GREEN（改后，同一命令）：

- `workspace.edit` 计数 = 1，位于 `:30` 的 order 括注内，改后文本为：
  `order: 400`（位于宿主 `workspace.edit` 100 / `workspace.delete` 300 之后（该菜单项图标键仍为 `workspace.rename`））
- `workspace.rename` 计数 = 1，只出现在图标键括注中
- `git diff -- docs/limits/open-in-editor.md`：仅 `@@ -27,7 +27,7 @@` 一处 hunk，第 30 行单行改写
- `git diff --numstat`：`1	1	docs/limits/open-in-editor.md`
