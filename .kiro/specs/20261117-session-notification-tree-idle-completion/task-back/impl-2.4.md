---
STATUS: DONE
TASK: 2.4
RC: 0
EVIDENCE: /tmp/r24-test.log
---

## 变更摘要
- `engine.spec.ts` 新增 P1–P3 挂起通道用例：主会话挂起即时响（整树仍忙）、running 摆动不多响、同帧主/子对照证明子代理挂起 0 次
- 既有覆盖盘点：E1/E3/T5/W4/E14/W5/E6/E7/E17/E20/E10 分别承担需求 1.5/1.4/1.1/1.3/1.2
- P2 按评审实测降级为「整树忙闲下 running 摆动不产生额外声」，明示去重判别点在 E6/E7/E17/E20
- 评审：agent-9 两轮（首轮 REJECTED：P2 无单点区分力、击穿清单含等价变异体；整改后 APPROVED，M1→P3 / M3→P1 实测成立）
