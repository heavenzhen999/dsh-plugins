---
STATUS: READY_FOR_REVIEW
TASK: B3 — `flat` 档位下忽略时段声明，条目都参与路由
RC: typecheck=0 / test=0（71 文件 / 1806 例全绿）/ 变异自证成立
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-fix-b3.log
---

## 变更摘要

1. `src/behaviors/route.ts`：`windowMatches` 增 `tier === 'flat'` 即恒真（等价 `both`），`peak` / `offPeak` 两档逐字未动；模块头判定次序第 2 步与 `RouteEvaluationInput.tier` 注释就地改写为「`flat` 下时段声明不再排除条目」。
2. `tests/behaviors/route.spec.ts`：判定表「行 2b」由 3 行改为 `flat × 三种时段声明 × 两档` 共 6 行（期望全为可用）；新增显式用例「flat 下仅闲时 / 仅忙时条目仍参与路由，不被判 out-of-window」——两档各验一遍（首条推荐、次条 `lower-priority`、无 `out-of-window`），并以 `peak` 同输入作反面对照（仍按声明筛）。
3. `design.md`：判定表 `flat` 行改为「时段判定恒通过：忽略『仅闲时』/『仅忙时』声明，条目照常往下判」，不可用限制列「同左」；§「全局档位」段那句「`flat` 下时段受限条目按『不在适用时段』判」就地改写为「`flat` 下时段声明不再排除条目，全部条目都参与路由」。未追加补丁段。
4. 授权追加（lead 批 A，两处均在原文件面之外、已获准）：`tests/routes/route.spec.ts:891` 集成用例标题与 `:904` 断言按裁定改为 `recommended.entryId === 'route-1'` + `skipped: []`；`src/routes/route.ts` 的 `resolveRouteTier` JSDoc 旧口径句整体替换（不并列新说）。
5. 未动：`shared/route.ts`、`client/`、`tasks.md`、`spec.json`、`/state` 链路。

## 证据明细

**先红（实现未改）**：`pnpm exec vitest run tests/behaviors/route.spec.ts --maxWorkers=1` → RC=1，`Tests 5 failed | 57 passed (62)`——4 条 `flat × 仅闲时/仅忙时` 判定表行 + 1 条新增显式用例（`/tmp/fb3-red.log`）。

**转绿（实现改动后，同一命令）**：RC=0，`Tests 62 passed (62)`（`/tmp/fb3-green.log`）。

**变异自证**：删除 `windowMatches` 中的 `if (tier === 'flat') return true`（仅此一行）→ RC=1，`Tests 5 failed | 57 passed (62)`，失败项恰为新用例与 4 条 flat 行（`/tmp/fb3-mut.log`）；`cp` 还原后 `cmp -s` 与原文件字节一致（`RESTORED_IDENTICAL`），复跑 RC=0 `62 passed`（`/tmp/fb3-restore.log`）。

**门禁**：
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 71 passed (71)` / `Tests 1806 passed (1806)` = 基线 1802 + 本次新增 4（判定表净增 3 行 + 显式用例 1 条）。

**文件面**（`git status --porcelain`）：
- 本票改动 5 个：`.kiro/specs/20261114-cost-panel-quota-router/design.md`、`packages/dsh-cost-panel/src/behaviors/route.ts`、`packages/dsh-cost-panel/tests/behaviors/route.spec.ts`、`packages/dsh-cost-panel/src/routes/route.ts`、`packages/dsh-cost-panel/tests/routes/route.spec.ts`。
- 同工作区另有两处**非本票**改动（B2 遗留，改动内容为 `PriceTierName` → `ProviderPriceTierName` 与客户端三值白名单）：`src/client/behaviors/route-api.ts`、`tests/client/behaviors/route-api.spec.ts`——本票未触碰。

**残留口径（已闭环）**：`design.md:512` 旧行与 `src/routes/route.ts:204-205` 旧 JSDoc 均已就地改写，仓内不再有「`flat` 下时段受限条目恒 `out-of-window`」的现行表述；`design.md` 的 `/route` 判定流程 mermaid 节点 `C{条目时段声明匹配当前档位?}` 未改（`flat` 计入「匹配」后该条件仍成立，无第二说）。
