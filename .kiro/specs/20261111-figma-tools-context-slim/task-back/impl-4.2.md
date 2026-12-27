---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要
- `tests/behaviors/index.spec.ts` 新增 3 轮开启/关闭翻转用例（+45 行，仅测试）
- 集合相等（`toEqual(fiveSorted)`）、`Set.size === 5`、逐轮 4 份快照、关闭轮 `liveTools = []` 与 `toolsDisposed = offRounds*5`、累计 definitions 20 名（4×5）
- 448 用例通过；typecheck RC=0；oxlint RC=0

## 证据明细
- 用例位置：index.spec.ts:403-443；关键断言 :432（Set.size=5）、:439-443（definitions 4×5）
- RED：初版 expected 拼接顺序自误（1 failed），修正后转绿；生产代码未改，属非行为类增强
- 变异验证（评审）：把注册改成重复注册后该用例 FAIL（16 failed），恢复后 448 绿
- 评审：APPROVED（review-4.2.md）
