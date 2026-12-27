---
STATUS: READY_FOR_REVIEW
TASK: 特性级校验整改（kiro-impl validate 缺口 T-01 / T-03 / T-06 / T-07 / T-08 / T-10 / T-14 共 7 条）
RC: typecheck 0 / test 0（71 files, 1791 passed；基线 1789 + 新增 2 例）/ oxlint 0 / oxfmt --check 0（改动面）；T-01 两处变异自证均转红
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-fix-validate.log
---

## 变更摘要

- T-01（代码，最小实现）：`route-panel.tsx` 用既有 `useCostPanelState()` 订阅 store 快照当重读节拍并进读取依赖，轮询与 store 手动刷新写入即重读 `/route`；卡壳「立即刷新」直连 `POST /refresh` 不经 store，故成功后 bump 既有 `routeEpoch`。未新增定时器 / 事件总线 / store API。
- T-01（用例）：新增 R10（组件侧：`store.reload()` + `store.refreshNow()` 各带来一次 GET `/route`，行状态由「推荐」变「额度不可用」）与 F3（卡壳侧：刷新成功后 GET `/route` 由 2 → 3 次，行状态换新结论）。
- T-01（变异自证）：移除 store 依赖 → R10 红（1 failed / 14 passed）；移除 `routeEpoch` bump → F3 红（1 failed / 44 passed）；两处均已还原并复核。
- T-03：design「无事件总线」条就地登记 `onRound` 为唯一外溢触点（可选、缺省 no-op、异常吞掉），并在 Modified Files 补 `balance-scheduler.ts`。
- T-06：`route-config.ts` 三处注释统一为「返回值不区分未知实例与值非法，端点自判 409」，删除「回 200 而不是 400」一说（未留新旧两说）。
- T-07：design File Structure Plan 就地补齐 `balance-scheduler.ts`、`routes/index.ts`、`routes/shared/{route-face,config-write}.ts`、`route-panel.module.css` 与 6 个测试文件、`tests/tools/residual-scan(.spec).ts`。
- T-08：design 依赖图与组件表改为「卡壳承接写配置与取新结论，实例卡纯 props、不直连端点」。
- T-10：包 README 改「七条路由」，端点表补 `instances GET` 与 `route` 三条，exact/prefix 口径与「都是 GUI 面」同步。
- T-14：design 刷新绑定条登记 `refreshProvider` 单家刷新不经 `tick`、实例形态直接返回当前快照。未动 requirements.md / tasks.md / spec.json 与 T-02/T-04/T-05/T-09/T-13/T-16 口径；未提交。

## 证据明细

| 条目 | 落点（终态行号） | 做法 |
| ---- | ---------------- | ---- |
| T-01 组件 | `packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx:61,176,204` | 订阅 store 快照（只当节拍，不存路由数据）并进 effect 依赖；effect 依赖由 `[client]` → `[client, refreshTick]` |
| T-01 卡壳 | `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:156,211,218` | `routeEpoch` 声明上移至刷新状态旁并补文档；`refreshNow` 成功后 bump（与限制模式写共用同一节拍） |
| T-01 用例 | `packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx:698`、`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx:1030` | R10 / F3 各断言「GET /route 次数增加 + 行状态更新」 |
| T-03 | `design.md:65`、`design.md:188` | 无事件总线条就地扩写 onRound 口径；Modified Files 增一行 |
| T-06 | `packages/dsh-cost-panel/src/behaviors/route-config.ts:31,120,387` | 三处注释统一为「返回值无法区分未知实例与值非法 → 端点自判 409」 |
| T-07 | `design.md:124,128-133,141,159-175,188-190` | 目录树 / New Files / Modified Files 就地对齐实际布局 |
| T-08 | `design.md:87-88,311` | mermaid 里实例卡改经卡壳，组件表依赖列改「卡壳 `cost-panel-settings-card`」 |
| T-10 | `packages/dsh-cost-panel/README.md:144,150-159,161-162,169` | 七条路由 + 端点表 9 行（7 条路由）+ exact/prefix 与 GUI 面口径 |
| T-14 | `design.md:410` | 刷新绑定条补「单家刷新不经 tick、实例形态直接返回快照」 |
| 附带 | `design.md:463` | route-panel Implementation Notes 补「读面随刷新重读」（T-01 的文档同步，未改判定表/需求口径） |

**验收命令实测（终态代码）**

- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit` 无输出）
- `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 71 passed (71)` / `Tests 1791 passed (1791)`（基线 1789 + 本轮 2 例）
- `oxlint --deny-warnings packages/dsh-cost-panel` → RC=0；`oxfmt --check`（README + 两处改动源码/用例）→ RC=0

**变异自证（T-01）**

- A：`route-panel.tsx` 依赖回退为 `[client]` → `FAIL … R10 …`，`Tests 1 failed | 14 passed (15)`，RC=1；已还原。
- B：`cost-panel-settings-card.tsx` 删掉 `setRouteEpoch((previous) => previous + 1)` → `FAIL … F3 …`，`Tests 1 failed | 44 passed (45)`，RC=1；已还原。

**边界声明**：仅修上述 7 条（含 T-01 的文档同步一行）；未改 `requirements.md` / `tasks.md` / `spec.json`，未触碰 T-02/T-04/T-05/T-09/T-13/T-16 涉及口径，未执行任何 git 提交。
