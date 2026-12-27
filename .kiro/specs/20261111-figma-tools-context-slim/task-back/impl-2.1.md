---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要
- `src/tools/shared/tool-runtime.ts`：四组参数删除描述性说明，仅保留三类硬约束（节点 id 带引号、`batch.ops` 结构、`detail` 三档）
- 参数名 / type / required / enum 逐项不变（95 项）；kind 计数 74 / 31 / 8 未动
- 声明合计 10,123 → 7,618 字符（−2,505）；参数 schema 6,827 字符
- `tests/tools/tool-registry.spec.ts`：新增白名单与 CJK 缺失断言、参数集合断言；1.3 基线断言改为 `< 10,123`
- 全量 435 用例通过；typecheck RC=0

## 证据明细
- RED：白名单断言失败，`违规点 160 个`（HEAD 80 项 ×2 检查），Tests 1 failed / 434 passed
- GREEN：`pnpm -C packages/dsh-figma-mcp test` RC=0，18 文件 / 435 用例；`typecheck` RC=0
- 测量：`measureToolDeclarations` 复算两次均为 7,618（基线 10,123）
- 白名单：id 类（nodeId / nodeIds / parentId / newParentId / instanceId / componentId / pageId / root）、`ops`、`detail` 之外的参数无 description 与中文
- 评审：APPROVED（review-2.1.md）
