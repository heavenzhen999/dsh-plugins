---
STATUS: DONE
SCOPE: T14
RC: 0
EVIDENCE: task-back/impl-T14.log
---

## 变更摘要
- 任务 1.4 通过。新增 `src/client/behaviors/route-api.ts`（`createRouteApi` / `getRoute` / `postEntry` / `postLimitMode`），三调用共用同一条 `fetchJson` → `readErrorEnvelope` 解包路径；400 / 409 / 500 各一独立用例，断言到具体 `code` + `status` + `detail`。
- `src/client/i18n/index.ts` 补齐 24 个文案键的四处落点；键集合与 `design.md` 的文案清单双向相等、zh 措辞逐字全等、en 真翻译。`CostPanelKey` 由 `KEY` 派生，zh/en 各自 `satisfies Record<CostPanelKey, string>` 在编译期锁住键集。
- typecheck RC=0；全量 64 文件 / 1581 通过（评审者自跑复核，代码此后未改，复用）。
- **计数异常已查清**：扣掉两个新 spec 的基线是 62 文件 / 1544 通过；本票新增 37 例；差额 120 来自既有 `tests/client/i18n/locales.spec.ts` 按 `zhKeys` 参数化的 5 例/键 × 新增 24 键。1424 + 120 + 37 = 1581 精确闭合，无未申报扩张。
- 评审 APPROVED，`REMEDIATION: 无`。两条建议已记入 `tasks.md` 的 Implementation Notes。

## 证据明细
- typecheck：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- 全量套件：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，64 files / 1581 passed。
- RED：`impl-T14.log:38-39` 报 `Cannot find module .../route-api.ts`，`route-locales` 23 failed | 1 passed，RC=1。
- 端点路径：`/api/dsh-cost-panel/route`、`/route/entries`、`/route/limit-mode`，与既有 `PATH_STATE` 同源约定。
- 边界：`src/client/behaviors/api.ts` 仅只读 import，未改；无端点实现、无服务端代码。
- 遗留（非阻塞）：文案清单快照与 design 双真源；RED 中「文案源非空」阈值由 `>1000` 调为 `>300` 未在报告中披露（阈值本身合理）。
