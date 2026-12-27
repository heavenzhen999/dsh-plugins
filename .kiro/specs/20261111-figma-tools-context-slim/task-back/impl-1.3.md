---
STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.log
BRIEF: task-back/brief-1.3.md
---

## 变更摘要

- 新增预算测量契约：`measureToolDeclarations(definitions): number`，口径 `name.length + description.length + JSON.stringify(parameters).length`（design.md `ToolDeclaration` 契约逐字一致）。
- 新增断言入口：对改动前 6 个工具声明的基线断言恰为 **10,123** 字符（任务 1.2 实测值）。
- 新增敏感性断言：逐个去掉某工具的说明文本，测得值恰下降该说明的字符数（自审项 7 常驻化）。
- 只改 `packages/dsh-figma-mcp/tests/tools/tool-registry.spec.ts`；未改 `src/**`、未新增产品代码文件、未改 `tasks.md`、未提交。

## Task Brief

见 `task-back/brief-1.3.md`（任务边界 / 验收标准 / 完成定义 / 设计约束 / 验证方式）。

## RED → GREEN 记录

| 阶段 | 命令 | RC | 关键输出 |
| --- | --- | --- | --- |
| RED | `pnpm -C packages/dsh-figma-mcp exec vitest run tests/tools/tool-registry.spec.ts -t '预算测量契约'` | 1 | `Error: measureToolDeclarations 尚未实现`；`Tests 2 failed / 59 skipped (61)` |
| GREEN（新增用例） | 同上 | 0 | `Tests 2 passed / 59 skipped (61)` |
| GREEN（全量） | `pnpm -C packages/dsh-figma-mcp test` | 0 | `Test Files 18 passed (18)`、`Tests 432 passed (432)`（1.1 基线 430 + 本任务 2） |
| 类型门 | `pnpm -C packages/dsh-figma-mcp exec tsc --noEmit -p tsconfig.json` | 0 | 无输出 |

## 代码位置（`tests/tools/tool-registry.spec.ts`）

| 位置 | 内容 |
| --- | --- |
| L421–447 | `export function measureToolDeclarations(...)`，三段相加 |
| L449–456 | `PRE_CHANGE_BASELINE_CHARS = 10_123`，注释写明「一次性记录值、非永久不变量，2.x 改 ≤7,000 并与基线比对」 |
| L458–465 | 用例 1：`expect(definitions).toHaveLength(6)`、`expect(measureToolDeclarations(definitions)).toBe(PRE_CHANGE_BASELINE_CHARS)` |
| L467–480 | 用例 2：逐工具清空 `description`，`baseline - stripped === target.description.length` |

## 自审

- **敏感性**：用例 2 已把「删除一个工具说明时断言会变化」做成常驻断言（对 6 个工具逐个验证），字节级变化与说明长度严格相等；不依赖一次性手工改动。
- **不在本任务改口径**：既有 `· 工具定义常驻成本预算（≤ 16,384 字节）`（L389–419）只测 `parameters` 序列化长度、上限 16,384，与本契约并存不冲突，未改动。
- **10,123 的时效**：该值含 `figma_approval_reset`（146）。任务 2.1 剥说明后断言会按 2.x/7.1 改写为「≤ 7,000 且与 10,123 比对」；任务 3.1 移除第六个工具时 `toHaveLength(6)` 随之更新。代码注释已声明该演变，未把 10,123 写成永久不变量。
