---
STATUS: READY_FOR_REVIEW
TASK: 特性级校验 r3 整改：B1（design 判定表补 disabled）+ B2（客户端 tier 白名单三值 + 用例）
RC: typecheck 0 / test 0（71 files, 1802 passed；基线 1801 + 新增 1）/ oxfmt --check 0；B2 先红（1 failed | 13 passed）后绿（14 passed）
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-fix-b1b2.log
---

## 变更摘要

- B1（文档）：`design.md:515` 判定表行的 status 集合补 `disabled`，该行仍判 `status-missing`；就地改写该行，未追加说明段、未动其他节。
- B2（实现）：`route-api.ts` 顶层 `tier` 白名单由两值同步为三值（补 `flat`），仅在 `tier` 缺席或不合法（旧 host）时才回落 `verdict.tier`。
- B2（用例）：`tests/client/behaviors/route-api.spec.ts` 新增一条，断言顶层 `tier: 'flat'` 且 `verdict.tier: 'peak'` 时 `getRoute()` 返回 `flat`（走既有 `GET /route` 解析路径）；先红后绿。
- 覆盖面 3 文件：`design.md` 一行、`route-api.ts` 一行条件（含注释）、其 spec 一条用例；未动 `/state`、`behaviors/route.ts`、`routes/route.ts`、tasks.md、spec.json。
- B3 未触碰，等用户裁定。改动未提交。

## 原句 → 新句

| 条目 | 文件:行 | 原句 | 新句 |
| ---- | ------- | ---- | ---- |
| B1 判定表 | `design.md:515` | `\| status ∈ {no-credentials, unsupported, error} \| status-missing \| status-missing \|` | `\| status ∈ {no-credentials, unsupported, error, disabled} \| status-missing \| status-missing \|` |
| B2 白名单 | `src/client/behaviors/route-api.ts:274-276` | ``// 档位以响应的顶层 `tier` 为准；它缺席（旧 host）时回落结论里的同名字段。``<br>``tier: value.tier === 'peak' \|\| value.tier === 'offPeak' ? value.tier : verdict.tier,`` | ``// 档位以响应的顶层 `tier` 为准（三值：`peak` / `offPeak` / `flat`）；它缺席或不合法（旧 host）时``<br>``// 回落结论里的同名字段。``<br>``tier: value.tier === 'peak' \|\| value.tier === 'offPeak' \|\| value.tier === 'flat' ? value.tier : verdict.tier,`` |
| B2 用例 | `tests/client/behaviors/route-api.spec.ts:84-91` | （无此用例） | `it('getRoute: 顶层 tier = flat（无法判定峰谷）原样透传，不回落结论档位', …)`：响应体 `{ ...READ_BODY, tier: 'flat', verdict: { ...VERDICT, tier: 'peak' } }` → `expect(getRoute()).resolves.toMatchObject({ tier: 'flat' })` |

## 证据明细

| 步骤 | 命令 / 落点 | 结果 |
| ---- | ----------- | ---- |
| B2 先红 | `vitest run tests/client/behaviors/route-api.spec.ts --maxWorkers=1` | `RC=1`，`Tests 1 failed \| 13 passed (14)`；`AssertionError: expected {…} to match object { tier: 'flat' }`（实际回落成 `'peak'`） |
| B2 转绿 | 同文件复跑（实现已改） | `RC=0`，`Test Files 1 passed`，`Tests 14 passed` |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0`（`tsc --noEmit` 无输出） |
| 全量测试 | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，`Test Files 71 passed (71)`，`Tests 1802 passed (1802)`；= 基线 1801 + 本票新增 1 例 |
| 格式 | `pnpm exec oxfmt --check <两个改动 ts 文件>` | `RC=0`（先 `oxfmt` 修正本人改动行的折行，再复检通过） |
| 日志 | `task-back/impl-fix-b1b2.log` | 先红全文 + 转绿 / typecheck / 全量 test / oxfmt 摘要 |
