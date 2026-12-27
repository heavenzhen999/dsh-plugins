---
VERDICT: APPROVED
STATUS: DONE
TASK: 4.4
RC: 0
EVIDENCE: task-back/review-4.4.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.4
- MECHANICAL_RESULTS:
  - Tests: PASS（`npx vitest run --maxWorkers=1` → RC=0；`Test Files 30 passed (30)` / `Tests 857 passed (857)`；`tests/` 下 `.spec.ts(x)` 共 30 个，故为全量而非子集；日志 /tmp/rv-test-4.4.log）
  - Typecheck: PASS（`pnpm typecheck` → RC=0，`tsc --noEmit` 无 error TS；日志 /tmp/rv-tc-4.4.log）
  - TBD/TODO grep: CLEAN（`pricing-table.ts` / `pricing-table.spec.ts` 均 0 命中，含 FIXME/HACK/XXX）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（`npx oxlint --config ../../.oxlintrc.json` → 0 warnings / 0 errors，2 files，108 rules）
  - Boundary: WITHIN（仅 `src/behaviors/pricing-table.ts` + `tests/behaviors/pricing-table.spec.ts`，diff 即 4.4 全部内容；registry / credentials / 适配器 / settings / shared/types 未被本任务触碰；`package.json`、lockfile diff 为空）
  - Boundary audit: CLEAN（`PricedProviderId` 与 `PRICING_URL` 均模块私有未导出，无跨边界消费点；无隐藏耦合、无集成化漂移）
  - RED phase: VERIFIED（impl 报告 TS2739「missing … "command-code", "open-design"」并附旧断言失败；基线可独立复算：HEAD 版 `Record<PanelProviderId, string>` × 当前五键 `PANEL_PROVIDERS` 必然 TS2739，收窄后 RC 2→0）
- FINDINGS:
  1. FYI — design 160 与实现逐条吻合：内部类型 `PricedProviderId`、`PRICING_URL` 键收窄、`PROVIDER_PRESETS` 零新增条目（`pricing-table.ts:46-61`；预设表三条未动）。`Extract` 口径正确：三类键仍是合法 `PanelProviderId`，多/少一键即由 `Record` 完整性拦下。
  2. FYI — 需求 7.2（不新增第三方运行时依赖）成立：`package.json` 与 `pnpm-lock.yaml` 相对 HEAD 无改动。
  3. FYI — 运行时漏洞核验通过：全仓 `PRICING_URL` 仅出现于 `pricing-table.ts` 且全部为字面量键访问（`.deepseek` / `['opencode-go']` / `.openrouter`），无「五键索引」残留在别处；`PROVIDER_PRESETS` 的外部消费点 `src/routes/state.ts:122` 走 `find(...)` + `preset?.offPeak` 兜底 `'flat'`，收窄不产生未遮蔽索引或未定义解引用。
  4. FYI — 验收断言已钉住：`pricing-table.spec.ts:19-23` 恰三家且顺序固定、`:25-31` 两家新通道缺位（`PANEL_PROVIDERS` 差集 = `['command-code','open-design']`）、`:33-44` 逐家 `pricingUrl` 匹配 `^https://.+`（非空）且无首尾空白。移除实现即红，具备回归钉性质。
  5. Suggestion（非阻塞）— `pricing-table.spec.ts:21` 以字面量写死三家 id，与 `PricedProviderId` 的字面量联合重复；日后改键需两处同步，可考虑由共享常量/类型导出派生，但不属本任务验收面。
  6. FYI — 新增「新通道无价表条目」用例在实现前即绿（实现者自述），作为回归钉可接受；本任务的真实 RED 由 typecheck 的 TS2739 承载，证据类别与任务性质（类型收窄）匹配，不构成 RED 缺失。
- REMEDIATION: N/A（APPROVED）
- SUMMARY: `PRICING_URL` 键集已按 design 收窄为有三家 token 价表的子集且实现内部类型化，`PROVIDER_PRESETS` 未虚构新通道条目，typecheck、全量 857 测试与 oxlint 均真 RC=0，边界与依赖零越界。

## 变更摘要
- 独立复核任务 4.4：仅两文件改动，键收窄与 spec 改写均落在 `_Boundary: 定价表键类型_` 内。
- 三个机械门为我方亲跑（非采信实现者报告）：typecheck RC=0、全量 857 测试 RC=0（30/30 文件，等于 `tests/` 全量）、oxlint 0/0。
- 收窄无运行时漏洞：`PRICING_URL` 无外部消费点，外部预设查找已用可选链兜底；需求 7.2 的无新增依赖约束成立。
- 结论 APPROVED，附 1 条非阻塞 Suggestion（测试字面量与类型子集重复）。

## 证据明细
- 命令与日志：`/tmp/rv-tc-4.4.log`（TC_RC=0）、`/tmp/rv-test-4.4.log`（TEST_RC=0，857 passed）、`/tmp/red-4.4.log` 与 `/tmp/tc-4.4-baseline.log`（实现者 RED 证据，结构性可复算）。
- 代码面：`packages/dsh-cost-panel/src/behaviors/pricing-table.ts:46-61`；`packages/dsh-cost-panel/tests/behaviors/pricing-table.spec.ts:18-44`。
- 基线交叉核对：`git show HEAD:.../pricing-table.ts` 第 47 行仍为 `Record<PanelProviderId, string>`，当前 `src/shared/types.ts:20` 的 `PanelProviderId` 已含五键。
