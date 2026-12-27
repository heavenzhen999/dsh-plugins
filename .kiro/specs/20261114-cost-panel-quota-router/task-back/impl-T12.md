---
STATUS: DONE
TASK: T12
RC: 0
EVIDENCE: task-back/impl-T12.log
---

## 变更摘要

- `src/behaviors/quota.ts`：把 `evaluateOpencodeGoQuota` 的窗口判据整体改名为 `evaluateWindowQuota`（provider 无关通用判定），入参形态 `(view, thresholds?, now?)` 与返回形状不变。
- 旧具名入口 `evaluateOpencodeGoQuota` 保留为薄委托（`return evaluateWindowQuota(...)`），行为逐字段不变，**未下线**（下线属 3.4）。
- 模块头注释改为「三窗口额度判定 / provider 无关」，并说明旧具名入口是薄委托。
- `tests/behaviors/quota.spec.ts`：既有 35 条用例**一条未删未改**（仅 import 追加 `evaluateWindowQuota`），新增 `describe('evaluateWindowQuota · 通用三窗口判定')` 四条：任一窗口达标、全部窗口为零、无窗口数据，各一独立断言；第四条钉住新旧入口逐字段等价。
- 无新增依赖、无新文件、无 mock。fmt/lint/typecheck/test 全绿。

## 证据明细

**代码路径**（`packages/dsh-cost-panel/src/behaviors/quota.ts`）

- `evaluateWindowQuota(view, thresholds?, now?)`：通用判据本体（视图缺失→`no-data`；`status !== 'ok'` 或 `fetchedAt === 0`→`fetch-failed`；逐窗 `availablePercent = 100 - usedPercent`，`availablePercent >= min` 才算 `ok`；三窗全缺→`no-data`；否则取 `WINDOW_ORDER` 第一个不 ok 的窗口定 `reason`）。
- `evaluateOpencodeGoQuota(view, thresholds?, now?)`：旧具名入口，现为一行委托，签名与 JSDoc 保留（回归底片在 3.4 前继续生效）。

**测试路径**（`packages/dsh-cost-panel/tests/behaviors/quota.spec.ts`）

- 既有 `evaluateOpencodeGoQuota · 表驱动`（18 例）、`· 边界（严格小于）`（3 例）、`· 回显与省略语义`（7 例）全部保留并通过。
- 新增 `evaluateWindowQuota · 通用三窗口判定`：
  - `情形一：任一窗口达标` — rolling 剩余 15 < 20 → `available:false` / `reason:'rolling-exhausted'`，三窗键全在，weekly/monthly `ok:true`。
  - `情形二：全部窗口为零` — 三窗 `usedPercent:100` → 三窗均 `ok:false`，rolling 结果对象逐字段断言。
  - `情形三：无窗口数据` — `percentByWindow: {}` → `reason:'no-data'`、`windows` 为空对象、无 `fetchedAt` 键、`sourceStatus:'ok'`。
  - `与旧具名入口同结论` — 7 组入参（视图缺失 / fetch 失败 / 从未成功 / 单窗达标 / 全通过 / 无窗口数据 / 边界等于）逐一 `toEqual` 新旧结果。

**验证**（原始输出见 `task-back/impl-T12.log`，另 `task-back/baseline.log` 为抽取前基线）

| 命令 | 结果 |
| ---- | ---- |
| 基线 `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` | RC=0，62 文件 / 1412 用例全绿（保护网先行） |
| RED：同命令仅跑 `tests/behaviors/quota.spec.ts` | RC=1，4 failed / 35 passed（新用例因 `evaluateWindowQuota` 未导出而失败） |
| GREEN `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` | RC=0，62 文件 / 1416 用例全绿（+4） |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| `npx oxfmt --check <两文件>` / `npx oxlint --deny-warnings <两文件>` | 均 RC=0 |
