---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- 新增回归断言块 `参数回归断言 · 与 1.2 基线逐项比对`（`tool-registry.spec.ts:685-799`）：`BASELINE_PARAMETER_NAMES` 抄自 `impl-1.2.md` §参数名（5 工具 95 项、去重并集 86），按名字排序后逐项 `toEqual`；`BASELINE_KIND_COUNTS`（74/31/8）双比「与 tool-map 常量逐字相同」和「个数等于基线」。
- 7,000 硬界收口：新增用例断言「剔除 `figma_approval_reset` 后 5 工具声明合计 ≤ 7,000」，并注明 3.1 删除该入口后 6→5 自然一致。
- 文案收口 117 字符：`tool-runtime.ts:192` 的 `ID_HINT` 由 `带引号，形如 "82:1675"`（13 处引用）改为 `须为带引号的字符串`；语义不变（仍是「带引号字符串」这一条硬约束），示例值由 SKILL.md 承载；未删任何参数/枚举。
- 整改 2：前置语断言由 `holders.length <= 1` 收紧为 `expect(holders).toEqual(['figma_status'])`（恰 1 次且 holder 正确）。
- 整改 3：「5 句说明 ≤240」用例名与注释标注为自设门（spec 无此数）。
- 整改 5：既有断言一字未删（白名单 description/CJK、参数名/enum/required 全部原样保留）。
- 实测：5 工具（剔除 approval_reset）**7,075 → 6,958**（余量 42）；6 工具 **7,148 → 7,031**。
- 未改 `tasks.md`、未提交、未删工具。

## Task Brief

- **任务**：2.3 参数回归断言 —— 把「1.2 基线」从一次性记录变成可执行断言，并把 5 工具声明合计从弱界收到 7,000 硬界。
- **验收标准**
  1. 断言参数定义只保留三类硬约束（节点 id 带引号 / `batch.ops` 结构 / `detail` 三档）。
  2. 断言参数属性集合与 kind 取值集合与 1.2 基线一致——**逐项**比对名单，不只比计数。
  3. 可观察完成：断言与 `task-back/impl-1.2.md` 基线逐项比对通过。
- **完成定义**：`pnpm -C packages/dsh-figma-mcp test` RC=0、`typecheck` RC=0；新增断言全部落在 `tests/tools/tool-registry.spec.ts`；5 个工具（剔除 `figma_approval_reset`）声明合计 ≤ 7,000 字符；不改 `tasks.md`、不删工具、不改参数名/枚举、不提交。
- **需求映射**：`requirements.md` 1.2（只留三类硬约束）、6.1（kind 集合 74/31/8 不变）、6.4（参数名与结构不变）。
- **设计映射**：`design.md` Testing Strategy §单元测试 1（预算 ≤7,000）与 2（硬约束白名单）、Requirements Traceability（6.1/6.4 → 回归断言）；`ToolDeclaration` 不变量「参数属性集合等于改动前的 68 个」。
- **基线来源**：`task-back/impl-1.2.md` §参数名（68 / 11 / 12 / 4 / 0）与 §kind 计数（74 / 31 / 8）；清单复制为测试常量 `BASELINE_PARAMETER_NAMES` / `BASELINE_KIND_COUNTS`。

### 承接的评审整改（逐条）

| # | 整改项 | 落点 |
| --- | --- | --- |
| 1 | 参数集合按 1.2 基线名单逐项比对，不能只用计数 | 新增 `BASELINE_PARAMETER_NAMES`（5 工具 95 项）+ 排序后 `toEqual` 比对 |
| 2 | 前置语断言从 `<= 1` 收紧为 `=== 1` 且 holder 为 `figma_status` | `expect(holders).toEqual(['figma_status'])` |
| 3 | 「5 句 ≤240」注释注明是自设门（spec 无此数） | 该用例注释与用例名标注「自设门」 |
| 4 | 7,000 硬界收口 ≥75 字符，不得改语义/删参数枚举 | `tool-runtime.ts` 的 `ID_HINT` 文案缩短（13 处引用）+ 新增 ≤7,000 断言 |
| 5 | 保留既有断言 | 白名单 description/CJK、参数名/enum/required 用例一字未删 |

## 证据明细

### RED（只加断言、未改源码）

```bash
pnpm -C packages/dsh-figma-mcp exec vitest run tests/tools/tool-registry.spec.ts
# RC=1 · Tests 1 failed | 68 passed (69)
# AssertionError: expected 7075 to be less than or equal to 7000
# [2.3] 参数属性集合逐项比对通过：5 个工具合计 95 项、去重并集 86 个（1.2 基线 95 / 86）  ← 回归锚点先绿
# [2.3] figma_edit 74 / figma_read 31 / figma_delete 8（1.2 基线 74 / 31 / 8）              ← 同上
```

失败点即需求 1.1 的硬界：`7075 > 7000`，差额 75 由参数侧白名单文案收口（整改 4）。

### GREEN（改 `ID_HINT` 后）

```bash
pnpm -C packages/dsh-figma-mcp exec vitest run tests/tools/tool-registry.spec.ts
# RC=0 · Tests 69 passed (69)
# [2.3] 5 个工具声明合计 6958 字符（硬界 7000，余量 42）；6 个工具合计 7031
# [2.2] 5 个工具（剔除审批入口）说明合计 226 字符（自设门上界 240）
# [2.1] 白名单外违规点 0 个；声明合计 7031 字符
```

### 门禁

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp test` | 0 | Test Files 18 passed，Tests 440 passed |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 0 | `tsc --noEmit` 无输出 |

原始输出：`task-back/impl-2.3.log`（按仓约定不纳入版本库）。

### 证据位置（代码）

| 项 | 位置 |
| --- | --- |
| 基线参数名单（95 项） | `tests/tools/tool-registry.spec.ts:685` |
| kind 基线计数（74/31/8） | `tests/tools/tool-registry.spec.ts:732` |
| 参数属性集合逐项比对 | `tests/tools/tool-registry.spec.ts:739-756` |
| kind 集合比对 | `tests/tools/tool-registry.spec.ts:758-780` |
| 5 工具 ≤ 7,000 硬界 | `tests/tools/tool-registry.spec.ts:782-799` |
| 前置语 `toEqual(['figma_status'])` | `tests/tools/tool-registry.spec.ts:653` |
| ≤240 自设门标注 | `tests/tools/tool-registry.spec.ts:656-670` |
| `ID_HINT` 收口 | `src/tools/shared/tool-runtime.ts:192` |

### 数字对照（口径：`name.length + description.length + JSON.stringify(parameters).length`）

| 口径 | 改动前 | 改动后 | 差值 |
| --- | --- | --- | --- |
| 5 工具（剔除 `figma_approval_reset`） | 7,075 | **6,958** | −117 |
| 6 工具（含 `figma_approval_reset`） | 7,148 | **7,031** | −117 |

- 需求 1.1 硬界 7,000：5 工具口径余量 **42** 字符；任务 3.1 删除 `figma_approval_reset`（146 字符）后 6 工具口径自然降到 6,958，两口径合一。
- 收口量 117 ≥ 整改要求的 75；改动点只有一处文案常量，13 处引用同步生效，参数名与枚举一字未动。

### 需求 / 设计核对

- `requirements.md` 1.2：参数定义只剩三类硬约束——既有用例 `参数说明 · 只保留三类硬约束（1.2、6.4）`（白名单外无 `description`、无 CJK）保留并继续通过；白名单说明仍含「引号」、`ops` 含 tool/params、`detail` 含三档。
- `requirements.md` 6.1：kind 集合 74/31/8 与 1.2 基线相等，且与 `EDIT_KINDS`/`READ_KINDS`/`DELETE_KINDS` 逐字相同。
- `requirements.md` 6.4：5 个工具的参数名集合与 1.2 名单逐项相等（无新增/删除/改名），`required` 与其余 enum 断言原样保留。
- `design.md` Testing Strategy §单元测试 1（预算 ≤7,000）、§单元测试 2（硬约束白名单）；`Requirements Traceability` 6.1/6.4 → 回归断言；`ToolDeclaration` 不变量「参数属性集合等于改动前的 68 个」由 `figma_edit` 68 项逐项比对承载。
