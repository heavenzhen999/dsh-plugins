---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`：新增导出 `OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'`；`iconEntries()` 末尾追加该 key 的注册项，组件复用 `slotComponentOf('', 'regular')`（`EditorMenuIcon` 空 id/regular 兜底线稿），不新增图片资产；既有编辑器普通/默认变体与复制目录 key 未变，disposer 仍回收全部注册。
- `packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts`：同步预期 key 集合加入父动作 key，新增渲染兜底线稿用例（无 `img`、单个 `svg`、`viewBox=0 0 16 16`、路径数与 `iconOf('')` 一致），保留编辑器普通/默认变体、复制目录 key 不变与 disposer 回收断言。
- 按 RED → GREEN 执行；未改 `tasks.md`，未创建提交，未越出允许改动范围。

## 证据明细

- RED 命令：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`
  - 结果：RC=1；`Test Files 1 failed | 33 passed (34)`，`Tests 3 failed | 615 passed (618)`；失败断言为缺少 `OPEN_WITH_MENU_ICON_KEY`（实际收到 `undefined`，key 集合/渲染/disposer 三处失败）。
- GREEN 命令：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`
  - 结果：RC=0；`Test Files 34 passed (34)`，`Tests 618 passed (618)`。
- GREEN 命令：`pnpm -C packages/dsh-open-in-editor typecheck`
  - 结果：RC=0；`tsc --noEmit` 无错误。
- 完整命令输出：`task-back/impl-1.3.log`（含 RED 与 GREEN 段）。
