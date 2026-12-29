---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

- R10（`route-panel.spec.tsx`）：在 `setCostPanelStore(store)` 与 `render` 之前插入 `await store.reload()`，把新建 store 预热到 `ready`；此后轮询 `reload()` 与手动 `refreshNow()` 各只写一次快照，`/route` 总调用回到 3 次。断言（首次 1 次、总 3 次、行状态翻转）一字未改。
- W8（`settings.spec.tsx`）：`@testing-library/react` 导入追加 `act`，把 0 / 1960 / 60 ms 三段 `vi.advanceTimersByTimeAsync` 包进 `await act(async () => { ... })`；1960 ms 仍显示「已更新」、2020 ms 后清除。2 秒边界断言未改。
- 仅动这两个测试文件，未改组件实现、未改 `tasks.md`、未触碰其它包与锁文件，未创建提交。
- 两处各加一行注释说明「为何预热」「为何用 act」，不含票号。

## 证据明细

**RED（改前，同一命令）**：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/client/components/settings/route-panel.spec.tsx tests/client/components/settings/settings.spec.tsx` → RC=1，`Tests 2 failed | 89 passed (91)`

- `route-panel.spec.tsx > R10 刷新信号到达后重读 /route > 定时轮询与手动刷新各写一次 store 快照 → 各重读一次，行状态随之更新` — `AssertionError: expected "vi.fn()" to be called 3 times, but got 4 times`
- `settings.spec.tsx > 需求 1.9 / 2.2 / 2.3 — 写面分流与实例级写入 > W8 保存成功「已更新」驻留 2 秒后自动回 idle` — `AssertionError: expected <span …(2)></span> to be null`

**GREEN**：同一命令 RC=0，`Tests 91 passed (91)`。

**验收命令**

| 命令 | RC | 结果 |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无诊断 |
| `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` | 0 | `Test Files 87 passed (87)`，`Tests 2003 passed (2003)`，无新增失败 |

命令全文输出（含 RED、GREEN 与两条验收命令）：`task-back/impl-5.1.log`。

执行环境：Node v24.22.3（`nvm use 24.22.3`）。

改动的文件：

- `packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx`（+3 行）
- `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`（导入一行 + W8 内三段包裹）
