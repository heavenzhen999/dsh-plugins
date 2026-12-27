---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要
- 仅新增 `docs/standards/2-common-能力降级.md` 两条 `contextMenus` 登记数据行，未改条款正文与既有行数据内容。
- `open-in-editor-context-menus` → `packages/dsh-open-in-editor/src/client/index.ts:157`、`packages/dsh-open-in-editor/tests/client/client-index.spec.ts`（标记 L600）。
- `git-worktree-context-menus` → `packages/dsh-git-worktree/src/client/index.ts:157`、`packages/dsh-git-worktree/tests/client/client-index.spec.ts`（标记 L1683）。
- 两包该能力各仅一处读取口，行号已用 `rg -n` 复核；未改动源码、测试或 tasks.md。
- `npx oxfmt` 按列宽补齐整张登记表空白（既有行仅空白变化，数据内容不变），表头分隔行同步格式化。
- 共享包导出使用方清单与两包实际导入一致，`shared` 段判定无漂移。
- 验证：`degrade` / `shared` / `slots` / `imports` / `check-standards` / `oxfmt --check` / `oxlint` 均 RC=0。

## 证据明细
- RC=0，失败条数=0；RED 基线 `degrade` RC=1（2 处未登记）。
- 日志：`task-back/impl-6.1.log`
- model: deepseek-v4.1-flash；reasoning_effort: high
