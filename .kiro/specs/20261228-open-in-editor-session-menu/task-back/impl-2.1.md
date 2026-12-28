---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts`：导出 `SESSION_MENU_CONTRIBUTION_ID = 'dsh-open-in-editor.openWith'`、`SESSION_MENU_CONTRIBUTION_ORDER = 500`、`SessionListSnapshotLike`、`SessionListSourceLike`、`SessionMenuTranslate`、`SessionMenuContributionDeps`、`registerSessionMenuContribution`；为 `session` 与 `sessionHeader` 注册同一 id/order 的贡献；`observe` 按 locale → sessions 顺序返回已提供的观察源；`resolve` 先判 `disposed` 与 `signal.throwIfAborted()`，经 `resolveWorkspacePath({ sessionId })` 取目录（worktree 优先、否则会话 cwd），无路径返回 `[]`，再经 `listInstalledEditors(signal)` 探测并在 await 后复查 `disposed`/abort；有编辑器时返回唯一父动作 `openWith`（`menu.toggle`、`OPEN_WITH_MENU_ICON_KEY`、`sessionHeader` 带 `separatorBefore`、无 `run`），子项按已装顺序生成 `editor:<id>`（`app.*` 本地化名、默认态变体图标 key、非空 `icon` 附 `src`、`openEditor(editorId, directory)`）末尾附 `copy-path` 子项（`COPY_PATH_MENU_ICON_KEY`、`failureLabel`、`separatorBefore`）；无编辑器时仅返回顶层 `copy-path`（`sessionHeader` 带分隔），不返回空父动作；编辑器 `run` 以 `inFlight` 去重并捕获打开异常，经 `contextMenus.notify(openEditorFailureText(cause, t))` 通知且不抛出；复制动作在 `writeClipboard` 返回 `false` 时抛 `Error(t('copyPath.failed'))`；注销函数幂等并同时回收两个目标，注销后在飞解析返回 `[]`、旧动作不执行，注销后在飞失败不再通知。
- 新增 `packages/dsh-open-in-editor/tests/client/components/menu/session-menu-contribution.spec.ts`：24 个用例覆盖双目标注册契约与幂等注销、observe 观察源去空与 locale 重解析、目录缺失返回空且不探测、cwd 晚到刷新、worktree 优先、无编辑器/探测失败回退、动作树（父动作/顺序/标签/图标/默认变体/内联图标/分隔符/无 `run`）、打开成功默认项同步、打开失败本地化通知与默认项不变、英文错误、重复点击去重、复制成功与失败文案、abort（已中止/路径等待/探测等待）、重开仅最新结果、注销后动作失效与在飞解析返回 `[]`。
- 按 TDD 先写测试得到 RED，再实现转 GREEN；未改 `tasks.md`，未创建提交，未修改既有源码/测试/文档/配置，改动仅限允许的两个新增文件与本回执/日志。

## 证据明细

- RED 命令：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`
  - 结果：RC=1；`Test Files 1 failed | 34 passed (35)`，`Tests 618 passed (618)`；失败原因为 `tests/client/components/menu/session-menu-contribution.spec.ts` 无法解析尚不存在的 `src/client/components/menu/session-menu-contribution.ts`（Module not found）。
- GREEN 命令：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`
  - 首次运行 1 条用例因测试夹具 `hold` 模式下返回空编辑器表而断言错误（已修正为普通已装表重开场景，非实现变更），重跑结果：RC=0；`Test Files 35 passed (35)`，`Tests 642 passed (642)`（新增 24 条全部通过）。
- GREEN 命令：`pnpm -C packages/dsh-open-in-editor typecheck`
  - 结果：RC=0；`tsc --noEmit` 无错误。
- 附加静态检查（仅新增两文件）：`pnpm exec oxlint <两文件>` RC=0（0 warnings / 0 errors）；`pnpm exec oxfmt --check <两文件>` RC=0。
- 完整命令输出：`task-back/impl-2.1.log`（含 RED、首次 GREEN 失败诊断、修复后 GREEN、typecheck 与 lint/format 段）。
