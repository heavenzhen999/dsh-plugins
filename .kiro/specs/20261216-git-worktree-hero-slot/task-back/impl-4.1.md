STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log

## 变更摘要

- `docs/limits/git-worktree.md`：导语与依赖表就地改写——常驻 body holder 行改为根级浮层槽 `shell.overlay`（`worktree-manager-modal` / order 100 / 关闭态不渲染不接管指针）；hero 行尾挂载与 marker 行改为 `conversation.hero.options` 槽（`worktree-arming-panel` / order 100 / 落位由宿主决定 / 无旧注入回退）；「当前会话」只按 `retainedBy.mainView > 0`、「打开会话」只走必需 `uiWorkspace.openSession`（双世代与回退路线删除）；删除 legacy 目录实现落点行；武装入口唯一性条目与「共存与冲突结论」改为槽条目零行序假设；「已知功能缺口」无旧注入/旧世代残余，未改。
- `packages/dsh-git-worktree/README.md`：首段接入描述、GUI 工作流 hero 段、管理弹窗段落、`legacy/` 条目全部改为槽位与根级浮层口径；`v0.14.0 → v0.14.1` 双世代升级说明改写为 `v0.17.0` 槽位接入说明；开关名称/默认值/语义与版本行未动。
- `packages/dsh-plugin-shared/README.md`：槽名常量表由「十一条/其余十条」改为「十三条/其余十二条」并列入两常量；导出使用方清单新增 `CONVERSATION_HERO_OPTIONS_SLOT`、`SHELL_OVERLAY_SLOT` 两行（消费包 `dsh-git-worktree` + 实际消费文件），保留 `CONVERSATION_INPUT_OVERLAY_SLOT` 等既有条目。
- `docs/limits/plugin-shared.md`：官方槽名行由十条改十二条、钉值十一条改十三条，补两常量与 hero 选项区/根级浮层的失效面；其余条目未动。
- `docs/standards/2-common-能力降级.md`：仅登记数据行——删除 `git-worktree-ui-workspace` 行；`git-worktree-open-in-editor-menu` 行号 460→331、`git-worktree-context-menus` 行号 157→158（按 `src/client/index.ts` 实际读取口）；条款正文未改。
- 未提交、未 `git add`、未改 `tasks.md`；工作区仅 5 个文档文件 ` M`。

## 证据明细

- `node scripts/check-repo.mjs`（全 25 段）RC=0；`degrade` 单段 RC=0（原 2 处 `R-2-CM-DEGRADE-2` 清零）；`docs limits shared` RC=0（原 2 处 `R-2-CM-SHARE-4` 清零）；`pnpm check:standards` RC=0。
- 旧标识残留检索（`marker` / `body root` / `document.body` / `mountHeroArming` / `data-phase` / `list.current` / `ISessions.open` / `双世代` / `legacy` / `data-dsh-git-worktree`）在 limits 两篇与两包 README 零命中（grep RC=1）；`git-worktree-ui-workspace` 在 `packages`、`docs` 零命中（grep RC=1）。
- degrade 标记保留核对：`client-index.spec.ts:1683`（`git-worktree-context-menus`）、`manager-modal.spec.tsx:487`（`git-worktree-open-in-editor-menu`）在位（grep RC=0）。
- `pnpm fmt:check` RC=1，唯一红点为既有文件 `packages/dsh-git-worktree/tests/client/behaviors/session-lookup.spec.ts:279`（`Pick<…>` 换行被 oxfmt 判为应压成一行，本任务未触碰；`pnpm exec oxfmt <该文件>` 可修）。本任务改动的 `packages/dsh-plugin-shared/README.md` 已过 oxfmt。
- 命令全文与 RC 见 `task-back/impl-4.1.log`（末尾含 `git status --short`）。
