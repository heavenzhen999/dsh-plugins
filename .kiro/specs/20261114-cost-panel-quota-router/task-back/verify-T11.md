---
STATUS: DONE
SCOPE: T11
RC: 0
EVIDENCE: task-back/impl-T11.log
---

## 变更摘要
- 任务 1.1 通过。结论值对象定稿为四字段（`tier` / `entriesEmpty` / `recommended?` / `skipped`），无 `evaluatedAt`。
- 路由配置 schema 落 `src/behaviors/config.ts`（`R-1-HS-CFG-1`），值面与默认值在 `src/shared/config.ts`；三条归一（非法 window、未知实例剔除、未知限制模式回落）移出本票，归 2.2。
- typecheck 本环节自跑 RC=0；全量套件 RC=0（62 files / 1412 passed）由独立评审者在本任务最后一次代码改动之后自跑，代码此后未改动，按「同一验证命令只跑一次全量」复用，未重跑。
- 评审结论 APPROVED（独立评审者）。驳回 1 轮，六项整改全部落实并经复核。
- spec 纠偏（本环节）：`design.md` 的 schema 落点由 `shared/config.ts` 改为 `behaviors/config.ts` 并在 `### Modified Files` 补该行；`tasks.md` 的 1.1 `_Boundary` 补 `behaviors/config`。

## 证据明细
- typecheck：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- 全量套件：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，62 files / 1412 passed。
- RED：`impl-T11.log` 起于 16:53:35，报 `evaluatedAt` 缺失 ×2、`ExactKeys` 编译期失败 ×4、单文件 6 failed | 18 passed；17:00:07 段转绿，先红后绿成立。
- 键集守护：类型级互斥断言；独立突变（给 `RouteVerdict` 补 `evaluatedAt?: string`）→ tsc RC=2，还原后 RC=0。
- 归一出界核查：`readRouteConfig` / `routeEntryOf` / `routeWindowOf` / `isUsableEntry` 在 `src/**` 零残留，仅留只读 `limitModeOf`（缺键即阈值档）。
- 默认值：`Config({}).route` = `{ entries: [], limitModeByInstance: {} }`，`limitModeOf` 读缺键得 `threshold`，均有断言。
- 遗留（非阻断，交后续票）：`design.md` 的「非法 window 回落 both」与 schema 直接拒绝的口径差异归 2.2 明确；`model` 非空约束归 2.2；默认值字面量三处重复可收敛（有意副本，保持不共享引用）。
