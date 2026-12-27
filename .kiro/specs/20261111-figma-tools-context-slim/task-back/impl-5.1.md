---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要
- `packages/dsh-figma-mcp/SKILL.md` 新增 §9「kind → 参数速查」（第 153–301 行，+156/−5）
- §9.2 读取 31 行、§9.3 编辑 74 行、§9.4 删除 8 行，共 113 个 kind 行；§9.1 三条硬约束
- 参数名取自 `@figwright/mcp@0.6.0` 各工具 zod schema（114 个工具全覆盖）；语义别名与 `READ_TARGETS.fields` 逐项一致
- 构建守卫（verify-skill-bundle）与 448 测试通过；正文无项目规格

## 证据明细
- 覆盖计数：READ 31 / EDIT 74 / DELETE 8，与 `tool-map.ts` 常量逐字相等
- 硬约束口径：id 带引号、`ops` 的 tool/params 同级且单批 ≤20、`detail` 三档仅 `kind=context` 生效且默认 full
- 门禁：`pnpm -C packages/dsh-figma-mcp build` RC=0；`test` RC=0（18 文件 / 448 用例）
- 评审：APPROVED（review-5.1.md）
