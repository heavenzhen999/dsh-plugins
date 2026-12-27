---
STATUS: DONE
TASK: 2.1+2.2
RC: 0
EVIDENCE: /tmp/r212-test.log
---

## 变更摘要
- `engine.ts`：完成音判定由逐行 `running` 边改为按根聚合的整树忙闲边；新增 `parentOf`（只增不删、随容量淘汰）、`roots`（每根忙态）、`rootOfLast`（根 id 漂移补前值）；环收敛到环内最小标识的代表根；`MAX_SESSIONS` 512 → 2048
- `engine.spec.ts`：新增 T1–T11（整树聚合、缺席保留、环、根漂移、多根并行）
- `design.md`：根判定补「成环整环收敛到同一代表根」与「根 id 漂移前值」，`parentOf` 容量口径统一
- 评审：agent-5 两轮（首轮 REJECTED：成环拆根误响 + 根漂移漏响；整改后 APPROVED，包级 224 用例全绿）
