---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2b.log（本轮由控制器代做，见下「代做原因」）
---

## 结论摘要

- 代做原因：原复评子代理 `review-4-2b` 异常终止且未落任何产物；为避免再付一次全量重建，改由控制器直接验证上一轮驳回项（判据与上一轮票面一致）。
- `instanceRefreshing`（zh「刷新中」）三处齐备：`KEY`（index.ts:122）、zh（:221）、en（:316「Refreshing」），语义正确。
- `instanceCount`（zh「{count} 个实例」）三处齐备；新用例覆盖**插值后**结果：先断言模板含 `{count}`、再 `fill({count:4})` 断言渲染结果 ≠ 模板、最后断言「4 个实例」出现在设计台文案集里（`instances-locales.spec.ts:146-160`）。
- `en` 侧占位符与 zh 同名（`{count}`），有用例钉住（:151）。
- `instanceNoProviders` 保留成立：用例断言的是 `add-instance.html` notes 区「说明行写「<文案>」」这一**指定关系**，而非常碰巧出现（:163-167）。
- 变异验证（控制器自跑）：把 zh 的 `{count}` 去掉 → 单文件 RC=1，`1 failed | 32 passed`；还原后 `test` RC=0（1175 通过），`git diff --stat HEAD -- src` 仍为 1 文件 +99/−2，零残留。
- 门禁：TC/TEST(1175)/BUILD/LINT/FMT 全 RC=0。

## 证据明细

- 变异命令：`pnpm -C packages/dsh-cost-panel exec vitest run tests/client/i18n/instances-locales.spec.ts` → `Tests 1 failed | 32 passed (33)`，MUT_RC=1。
- 还原：`cp` 回原文件后全包 `Tests 1175 passed (1175)`，TEST_RC=0。
- 断言判别力判断：该用例不是恒真——若模板不含占位符或插值不发生，`not.toBe(template)` 与 `toContain('{count}')` 都会红；若渲染值与设计台不一致，`DESIGN_HAYSTACK.includes` 会红。
