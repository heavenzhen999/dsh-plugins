---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: /tmp/r111-test.log
---

## 变更摘要
- `status-frame.ts`：取消来源过滤（帧成员 = 状态表全部行），`StatusRow` 增 `parentId`，新增 `SessionListRow` 与 `parentIdOf`（行缺失/undefined/空串统一归无父），`originOf` 三态不变
- `status-frame.spec.ts`：4 条旧断言按新语义改写 + 空父标识归一
- `client-inject.spec.ts`：G4/G5 两条连带守卫等价改写（未放宽断言强度）
- 评审：agent-3 `APPROVED`，自跑包级 test RC=0（213 用例全绿）、typecheck RC=0
