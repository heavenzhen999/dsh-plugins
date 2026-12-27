---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- `src/behaviors/config.ts`：实例 schema 的 `sourceProviderId` 由「五家 union」改为 `z.string().min(1)`；`kind` 仍为 `CONFIG_PROVIDER_KINDS` 五套 union；注释同步（不再断言两者相等）。
- `src/routes/shared/instance-ops.ts`：创建校验改为「通道非空字符串 + 方案属五套」，删除 `panelChannelOf` / `isCompatiblePair` / `isPanelProvider` 及 `incompatible-kind` / `unknown-provider` 两条拒绝路径；`defaultLabelFor` 参数放宽为 `ChannelId`，基名命中品牌名表即用、自建通道回落原名。
- 测试：`tests/behaviors/config.spec.ts`（任意通道可解析并可再读出、空串被拒、同通道多实例）、`tests/routes/instances.spec.ts`（非五家通道创建 200 且落盘、空串 400 invalid-field）、`tests/routes/instances-integration.spec.ts`（opencode-go-2 × 2 创建 → 落盘 → /state 再读；错误信封改用 unknown-kind）、`tests/routes/shared/instance-label.spec.ts`（D1–D5：草稿校验与默认名回落）。

## 证据明细

- RED（测试先行，实现前）：`task-back/impl-1.2.red.log` — Test Files 4 failed | 68 passed (72)，Tests 9 failed | 1828 passed (1837)。
- GREEN/最终：`task-back/impl-1.2.log`
  - `pnpm -C packages/dsh-cost-panel test` → RC=0，Test Files 72 passed (72)，Tests 1837 passed (1837)，失败 0 条。
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=2，10 条 `error TS`，全部落在本任务边界外（`balance-scheduler.ts` ×3、`harness-providers.ts` ×1、`index.ts` ×1、`routes/route.ts` ×3、`routes/state.ts` ×1、`tests/routes/route-integration.spec.ts` ×1），属 1.1 遗留、由 2.x–5.x 承接。
  - `pnpm fmt` + `pnpm fmt:check` → RC=0，647 文件格式合规。
