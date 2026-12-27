# impl-5.2 回执 · 删除失败提示行移位

- 任务：5.2（删除失败提示行移位）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-cost-panel`（配置卡与其删除链路测试）；未改共享层与其它包、未改 `tasks.md`、未建提交、未碰文档。

## 逐项核对表

| 任务要求 | 实现 / 断言 | 位置 | 结论 |
| --- | --- | --- | --- |
| 11.1 删除失败提示在实例列表之后、新增按钮之前，含原因码与「关闭」 | 提示行 JSX 从 `RoutePanel` 之后移入实例列表容器内、新增按钮 `data-instance-add` 之前；`D7` 断言两张实例卡之后、提示行之前无阻断且提示行先于新增按钮，新增按钮仍为列表末位；保留 `span` 原因码与「关闭」按钮 | `cost-panel-settings-card.tsx`、`delete-chain.spec.tsx` D7 | 已实现并覆盖 |
| 11.2 不自动移除、点「关闭」才消失 | 沿用 `deleteNote` 状态，不设 TTL；`D5` 仍断言推进 60s 计数保持 1、点「关闭」后归 0 | `cost-panel-settings-card.tsx`、`delete-chain.spec.tsx` D5 | 保持并覆盖 |
| 11.3 删除成功不显示 | `deleteNote` 置空逻辑未改；`D1` / `D2` / `D6` 仍断言删除成功后提示行计数 0 | `delete-chain.spec.tsx` | 保持并覆盖 |

## RED → GREEN

- RED：先在 `delete-chain.spec.tsx` 加 `D7`（DOM 顺序断言），首跑 **1 failed / 6 skipped**：`note.compareDocumentPosition(add)` 折叠失败（提示行仍在新增按钮之后）；日志：`task-back/red-5.2.log`。
- GREEN：将提示行移到实例条目之后、`addSlot` 之前后， `D7` 通过；全包 **83 files / 1861 tests passed**；日志：`task-back/focused-5.2.log`、`task-back/test-5.2.log`。

## 改动

| 文件 | 改动 |
| --- | --- |
| `src/client/components/settings/cost-panel-settings-card.tsx` | 删除失败提示行 JSX 移至 `addSlot` 新增按钮之前（实例条目之后），移除 `RoutePanel` 后的旧位置；`role="alert"`、关闭按钮、无 TTL 保持不变 |
| `tests/client/components/settings/delete-chain.spec.tsx` | 新增 `D7`：断言提示行位于实例卡之后、新增按钮之前，仍带 `role="alert"` 与关闭钮 |

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/client/components/settings/delete-chain.spec.tsx -t D7 --maxWorkers=1` | 0 | 1 file / 1 passed | `task-back/focused-5.2.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 83 files / 1861 tests passed | `task-back/test-5.2.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 通过 | `task-back/typecheck-5.2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | 通过 | `task-back/oxfmt-check-5.2.log` |
| `node scripts/check-repo.mjs` | 0 | check:repo通过（扫描 25 段 / 9 包） | `task-back/gate-5.2.log` |

## 需求与设计核对

- 需求 11.1–11.3：位置 / 不自动消失 / 删除成功不显示均由 D7 / D5 / D1·D2·D6 覆盖。
- 设计核对：`requirements.md` 需求 11；`design.md` 组件节「成本面板实例卡」与 File Structure Plan 的 `cost-panel` 行；`tasks.md` 5.2。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 5.2
- TASK_BRIEF: 将成本面板删除失败提示行移到实例列表之后、新增按钮之前，保留 alert/关闭/无 TTL
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx, packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx
- REQUIREMENTS_CHECKED: 11.1, 11.2, 11.3
- DESIGN_CHECKED: design.md 组件节「成本面板实例卡」/ File Structure Plan cost-panel 行
- RED_PHASE_OUTPUT: 新增 D7 首跑 1 failed / 6 skipped，`note.compareDocumentPosition(add)` 为 0（提示行在新增按钮之后）；日志 `task-back/red-5.2.log`
- TESTS_RUN: focused D7 RC=0；pnpm -C packages/dsh-cost-panel test 83 files/1861 passed；typecheck RC=0；oxfmt --check RC=0；check-repo RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-5.2.md, red-5.2.log, focused-5.2.log, test-5.2.log, typecheck-5.2.log, oxfmt-check-5.2.log, gate-5.2.log
