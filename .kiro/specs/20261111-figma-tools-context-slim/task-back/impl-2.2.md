---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要
- 6 个动作文件的工具说明去重：PREREQUISITE 由 6 处降为 1 处（仅 figma_status），5 句说明压缩为「用途 + 关键约束」
- 6 工具说明 716 → 246 字符；5 工具说明 226 字符；6 工具声明 7,618 → 7,148
- 剔除 approval_reset 后 5 工具声明 7,075 字符（距 7,000 差 75，落到任务 2.3 从参数侧收口）
- `tool-registry.spec.ts` 新增前置语出现次数与 5 句互异断言
- 全量 437 用例通过；typecheck RC=0

## 证据明细
- RED：前置语出现 6 次、5 句说明 623 字符（expected 6 to be ≤1；expected 623 to be ≤240）
- GREEN：`pnpm -C packages/dsh-figma-mcp test` RC=0（18 文件 / 437 用例）；`typecheck` RC=0
- 断言位置：tool-registry.spec.ts:641（describe）/642（出现 ≤1）/654（5 句 ≤240 且互不相同）
- 评审：APPROVED（review-2.2.md）；Suggestion 转任务 2.3：holders 断言改为 `=== 1` 且 holder 为 figma_status，240 阈值注明自设
