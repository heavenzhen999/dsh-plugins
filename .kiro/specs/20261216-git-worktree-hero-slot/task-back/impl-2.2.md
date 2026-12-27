---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log（RED 日志：task-back/impl-2.2-red.log）
---

## 变更摘要
- 新增 `packages/dsh-git-worktree/src/client/components/panels/hero-arming-slot.tsx`：按 design 契约导出 `HeroArmingSlotInjected` / `HeroArmingSlotProps` / `HeroArmingSlot`，以槽标准 `sessionId`、`t` 调注入面 `panelPropsOf(sessionId, t)`，用返回的 `WorktreePanelProps` 渲染既有 `WorktreePanel`（零 DOM 查询、零 observer、零 `createRoot`）。
- 新增同名 `hero-arming-slot.module.css`：`.root` 保留原注入块 flex 布局（`display:flex`、`align-items:center`、`flex:none`、`min-width:0`、`margin-left:6px`），`.divider` 承载竖线描边（`border-left:1px solid var(--dsw-alias-border-l1, …)`、`height:20px`），竖线无行内静态样式。
- 新增 `packages/dsh-git-worktree/tests/client/components/panels/hero-arming-slot.spec.tsx`（6 条）：`sessionId`/`t` 原样透传并渲染返回 props；换 `sessionId` 渲染按传入会话取 props；竖线为槽根首个子元素的 `span`、`aria-hidden`、无内容且不可聚焦、与面板同级、不进面板 DOM；样式契约断模块样式源码；渲染期 `document.querySelector`/`querySelectorAll` 零调用、`MutationObserver` 零构造、body 仅增测试容器、无旧 marker；卸载后不留槽根节点。
- 未修改 `WorktreePanel` 控件与文案、未改 `src/client/index.ts`（组合根接线归 3.2）、未改 `tasks.md`、未暂存、未提交。

## 证据明细
- RED（实现前，仅新测试文件）：`cd packages/dsh-git-worktree && pnpm exec vitest run tests/client/components/panels/hero-arming-slot.spec.tsx --maxWorkers=1` → RC=1，1 个测试文件失败 / 0 条用例执行（`Failed to resolve import "../../../src/client/components/panels/hero-arming-slot.tsx"`），全文 `task-back/impl-2.2-red.log`。
- GREEN：`pnpm -C packages/dsh-git-worktree typecheck` → RC=0；包内全量 `pnpm exec vitest run --maxWorkers=1`（等价包 `test` 脚本，并发压到 1）→ RC=0，45 个测试文件 / 907 条用例全通过（含新增 6 条），失败条数 0，全文 `task-back/impl-2.2.log`（首段 `TYPECHECK_RC=0`、末段 `TEST_RC=0`）。
- 附加自查：`oxfmt --check` 与 `oxlint --config .oxlintrc.json --deny-warnings` 对三个新增文件 RC=0（非任务验收命令，仅防后续门禁返工）。
