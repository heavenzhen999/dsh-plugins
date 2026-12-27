STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log, task-back/impl-3.3-red.log

## 变更摘要

- `src/client/index.ts`：`currentSessionIdOf` 只按 `retainedBy.mainView > 0` 取首行，删除快照 `current` 字段与旧分支；`openSession` 只经 `ctx.uiWorkspace.openSession`；`SessionsServiceLite` 去 `create`；`WorktreeClientContext` 增必需 `uiWorkspace`，分叉贡献构造改传 `ctx.uiWorkspace`。
- `src/client/components/menu/fork-entry-actions.ts`：删 `sessions.create` 依赖、`uiWorkspace?` 可选形态、`reuseOrCreateBlank` 及其回退分支；`uiWorkspace` 必填且恒走 `openWorkspace`；`forkSession` 恒经传入 `openSession`；成功/失败提示回调、文案键、manifest 名校正与 store 三态写入不变。
- `src/client/components/menu/fork-entry-contribution.ts`：`uiWorkspace` 改为必填直传；`contextMenus.notify` 适配器、resolve 与开关注册语义不变。
- `tests/client/client-index.spec.ts`：A3 改为「快照残留 `current` 字段也不影响结果」；新增缝 6（`ctx.get` 解析不到 `uiWorkspace` 仍经 `ctx.uiWorkspace` 导航、旧打开方法零调用）；缝 4 补旧打开方法零调用断言；移除 `git-worktree-ui-workspace` 降级用例与标记。
- `tests/client/components/menu/fork-entry-actions.spec.ts`：删退化路线 describe 与 `sessions.create`/空白会话复用用例，夹具改必填 `uiWorkspace`，新增旧创建/打开方法零触达用例；`tests/client/components/menu/fork-entry-contribution.spec.ts` 夹具去 `create` 与旧 `current` 字段；`tests/client/behaviors/session-lookup.spec.ts` 上下文补必需 `uiWorkspace`。

## 证据明细

- RED：`pnpm -C packages/dsh-git-worktree typecheck` RC=2（43 条 TS 错误：旧契约仍要求 sessions 的创建方法、上下文不接受 `uiWorkspace`）；`pnpm -C packages/dsh-git-worktree exec vitest run tests/client/client-index.spec.ts --maxWorkers=1` RC=1，4 failed / 76 passed（A3 期望 `s1` 实得 `s2`；缝 4/缝 6 `uiWorkspace.openSession` 0 次调用；缝 5 `openWorkspace` 0 次调用）。全文 `task-back/impl-3.3-red.log`。
- 最终：`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm -C packages/dsh-git-worktree test -- --maxWorkers=1` RC=0（45 个测试文件 / 912 用例全通过）；残余检索 `list.current`、`ISessions.open`、`sessions.create`、`reuseOrCreateBlank`、`git-worktree-ui-workspace` 在 `src` 与 `tests` 零命中（grep RC=1）。全文 `task-back/impl-3.3.log`。
- 前置降级标记 `git-worktree-context-menus`、`git-worktree-open-in-editor-menu` 保留；`git-worktree-ui-workspace` 标记已移除。`docs/standards/2-common-能力降级.md` 的登记行与文档收口属任务 4.1，本任务未改。
