STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log

## 变更摘要

- 验证类任务，无功能代码改动；工作区只多出两件本任务产物：`task-back/impl-5.1.log`（`*.log` 由 `.gitignore` 忽略）与本回执（未跟踪，待控制器提交）。
- 八项门禁一次串行跑完，全部 RC=0：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / build。
- 未运行 `pnpm test` / `pnpm -r test` / `pnpm check:all`，日志内零 vitest 命令 —— 全量测试证据仍由 6.1 唯一产出。
- 残留检索：`packages/dsh-git-worktree/src` 对 hero marker、`data-phase="hero"`、`data-composer-seat`、`mountHeroArming`、`data-dsh-git-worktree-*`、`createRoot`、`list.current`、`sessions.open`、`sessions.create`、`reuseOrCreateBlank`、`git-worktree-ui-workspace` 全部零命中。
- 测试内 4 处 `data-dsh-git-worktree-*` 是「断言不存在」负向期望（`client-index.spec.ts:917/948/1722/1729`），不是残留实现。
- 旧夹具 `tests/client/legacy-hero-arming.spec.tsx` 与目录 `src/client/components/legacy/` 均已删除；hero 用例改走槽注册 describe（`client-index.spec.ts:1733`）+ 组件渲染（`hero-arming-slot.spec.tsx`）。
- 范围外既有事实：另两包仍有 `createRoot`（dsh-prompt-hub `src/client/index.ts:3`、shared/ui-plus/prompt-hub/figma-mcp 测试替身）与 `data-composer-seat`（dsh-prompt-hub），属前置 spec3 面，本 spec 不涉。
- 未提交、未 `git add`、未改 `tasks.md`。

## 证据明细

- 命令与退出码（全文见 `task-back/impl-5.1.log`，339 行 / 29.9 KB，失败条数 0）：lint RC=0；fmt:check RC=0（775 文件）；check:repo RC=0（25 段 / 9 包）；check:standards RC=0（19 族 / 145 条 / 31 规则）；check:gate RC=0（9 步）；check:git RC=0；typecheck RC=0（9 包全 Done）；build RC=0。
- 静态核对五类覆盖：槽注册 meta 与开关重挂清理（`client-index.spec.ts:1757/1786/1813/1645`）；按槽 sessionId 武装/复用/解除（`:1773/1837`，arm 388/433 组，disarm 1890 组）；弹窗关闭态穿透/打开/重复打开（`manager-modal.spec.tsx:1251/1269` + `client-index.spec.ts:889`）；分叉成功失败提示（`fork-entry-actions.spec.ts:125/389/401`，提示经宿主 notify 适配为 showNotice/showError）；旧世代字段/方法零读取（`client-index.spec.ts:1335`、`fork-entry-actions.spec.ts:276`）。
- 边界复核：共享槽名常量 13 条含 `CONVERSATION_HERO_OPTIONS_SLOT`/`SHELL_OVERLAY_SLOT`（`slot-names.ts:41/44`）；degrade 标记仅保留 `git-worktree-open-in-editor-menu` 与 `git-worktree-context-menus`，`git-worktree-ui-workspace` 零命中。
