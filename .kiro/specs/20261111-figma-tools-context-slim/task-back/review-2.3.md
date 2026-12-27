---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- 机械：`pnpm -C packages/dsh-figma-mcp test` RC=0（18 文件 / 440 用例）、`typecheck` RC=0；占位标记与密钥 grep 均 CLEAN。
- 真实改动仅 2 个文件：`tests/tools/tool-registry.spec.ts`（+3 用例、+基线常量）、`src/tools/shared/tool-runtime.ts`（ID_HINT 文案收口，tasks.md:121 已授权）。未改 tasks.md、未删工具、未改参数名/枚举、未提交。
- 参数名逐项：`expect([...actual].sort()).toEqual([...baseline].sort())`，非计数；常量与 `impl-1.2.md` 名单经脚本独立核对逐项一致（status 0 / files 4 / read 11 / edit 68 / delete 12 = 95，去重 86）。
- kind：`toEqual([...EDIT_KINDS/READ_KINDS/DELETE_KINDS])` + 计数锚 74/31/8，与 tool-map 常量逐字相同；tool-map 本任务未动。
- 前置语：`holders).toEqual(['figma_status'])`（= 恰 1 且承载者为 figma_status）；`PREREQUISITE` 生产侧仅 `figma-status.ts:20` 引用一次。
- 7,000 硬界：过滤 `figma_approval_reset` 后 `expect(five).toHaveLength(5)`，实测 6,958（余量 42）、6 工具 7,031，与状态报告一致，可复现（日志 `[2.3]` 行）。
- ID_HINT：`'带引号，形如 "82:1675"'` → `'须为带引号的字符串'`，仍被白名单断言 `toContain('引号')` 守住，语义（带引号）保留。

## 证据明细

- RED：`impl-2.3.md:43-51` 记录 RC=1、`expected 7075 to be less than or equal to 7000`，与本任务验收相关，VERIFIED。
- 非阻塞观察：
  1. `BASELINE_PARAMETER_NAMES` 未含 `figma_approval_reset`（基线记 0 项），加一行 `figma_approval_reset: []` 可为零成本补全；当前由任务 3.1/3.2 覆盖删除。
  2. kind 用同源常量（tool-map）+ 计数锚，同长度「删一补一」不会被抓；1.2 基线本身只落计数、未落 kind 名单。
  3. 「三类硬约束」断言由任务 2.1 提交引入，本任务未新增，但状态由既有 `1.2 / 6.4` 白名单 describe（spec:425-510）满足。
  4. ID_HINT 移除示例值 `"82:1675"`，防裸值效果建议在 7.1 人工复测中观察。
- 边界审计：改动在 `_Boundary:_`（测试面 + 授权的参数文案收口）内，无隐藏依赖。
