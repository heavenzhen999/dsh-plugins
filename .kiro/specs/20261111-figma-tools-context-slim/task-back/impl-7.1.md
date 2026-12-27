---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.log
---

## 变更摘要

验证任务，**未改任何源码、测试、文档与 tasks.md**（`git status --porcelain` 为空）。

- 三道门禁全绿：test RC=0（18 文件 / **455 用例**全通过）、typecheck RC=0、build RC=0（含 `verify-skill-bundle` 通过）。
- 预算复测：5 个工具声明合计 **6,958 字符**，硬界 7,000，**余量 42**（达标）。
- 现行注册面即 5 个工具（`figma_approval_reset` 已在任务 3.1 删除），故「剔除 approval_reset 后的 5 工具口径」与「全量口径」为同一数值，不存在错位比较。
- 能力面回归：kind 74 / 31 / 8，参数名合计 95 项 / 去重并集 86，与 1.2 基线逐项一致。
- 临时测量 spec `tests/tools/budget-71-measure.spec.ts` 用完已删除，未留在工作区。
- 未跑 `pnpm check:all`（不在本任务命令清单内，且本任务不提交）；全仓门禁属任务 8.1 范畴。

## 证据明细

### 1. 全量测试 · `pnpm -C packages/dsh-figma-mcp test`

| 项 | 值 |
|---|---|
| RC | 0 |
| Test Files | 18 passed (18) |
| Tests | **455 passed (455)** |
| Duration | 1.04s（transform 2.10s / import 3.07s / tests 665ms） |

关键打印（均为现有用例自带的实测输出，非本任务新增断言）：

- `[2.3] 5 个工具声明合计 6958 字符（硬界 7000，余量 42）` — 需求 1.1 硬界断言 `toBeLessThanOrEqual(7000)` 通过
- `[2.3] figma_edit kind 取值 74 个 / figma_read 31 个 / figma_delete 8 个`（1.2 基线 74 / 31 / 8）
- `[2.3] 参数属性集合逐项比对通过：5 个工具合计 95 项、去重并集 86 个（1.2 基线 95 / 86）`
- `[2.1] 白名单外违规点 0 个`；`[2.1] 5 个工具声明合计 6958 字符（基线 10123，距 7,000 收口门 -42）`
- `[S7] 5 个 facade 工具 parameters 合计 6677 字节（上限 16384）`（旧口径弱界仍绿）

### 2. 类型检查 · `pnpm -C packages/dsh-figma-mcp typecheck`

`tsc --noEmit` 无输出，**RC=0**。

### 3. 构建 · `pnpm -C packages/dsh-figma-mcp build`

`tsc -p tsconfig.build.json && tsdown && node scripts/verify-skill-bundle.mjs`，**RC=0**；
末行 `[verify-skill-bundle] 通过：SKILL.md 已随包、files 覆盖、产物侧路径指回包根`。
（输出中的 `MODULE_TYPELESS_PACKAGE_JSON` / `external` 弃用告警为既有基础设施告警，与本特性无关。）

### 4. 预算复测（独立口径）

用临时 vitest spec（`measureToolDeclarations` 同式复算：`Σ(name.length + description.length + JSON.stringify(parameters).length)`），
RC=0、4 用例通过，测完删除。逐工具明细：

| 工具 | name | desc | params | 小计 |
|---|---:|---:|---:|---:|
| `figma_status` | 12 | 99 | 33 | 144 |
| `figma_files` | 11 | 18 | 191 | 220 |
| `figma_read` | 10 | 54 | 1,139 | 1,203 |
| `figma_edit` | 10 | 32 | 4,572 | 4,614 |
| `figma_delete` | 12 | 23 | 742 | 777 |
| **合计** | | | | **6,958** |

- 逐工具求和 6,958 == 整表测量 6,958（口径无空转）
- 硬界 7,000 − 6,958 = **余量 42**
- 注册面恰 5 个：`figma_status, figma_files, figma_read, figma_edit, figma_delete`，不含 `figma_approval_reset`
- kind：edit 74 / read 31 / delete 8，且与 `EDIT_KINDS` / `READ_KINDS` / `DELETE_KINDS` 逐字相等
- 参数名：status 0 / files 4 / read 11 / edit 68 / delete 12 = **95 项**，去重并集 **86**

### 5. `ID_HINT` 人工确认（任务 2.3 遗留项）

`src/tools/shared/tool-runtime.ts:188` `ID_HINT = '须为带引号的字符串'`（示例值 `"82:1675"` 已移除，仅保留注释内说明）。
- 该提示仍挂在全部 id 类白名单参数的 `description` 上，用例「参数说明 · 只保留三类硬约束」逐键断言 `toContain('引号')`，通过。
- 「裸 id 不通过」的拦截点不在本包运行期（无 id 格式正则），而在 provider 侧 JSON 解析：参数 `type: 'string'` 下裸值 `77:72` 使整段 tool input 非法 JSON，回合结束。该机制未变。
- 结论：效果仍在，但**提示里不再有示例值**，对模型的引导强度弱于改动前——属规格已接受的取舍，非缺陷。

### 6. 需求与设计核对

| 需求 | 验收点 | 证据 |
|---|---|---|
| 1.1 | 5 工具声明 ≤ 7,000 | 6,958 / 余量 42 |
| 6.1 | kind 74 / 31 / 8 | `[2.3]` 三行打印 + 集合逐字相等 |
| 6.2 | 未知 kind 仍以既有错误码与文案拒绝 | `tool-map.spec.ts` 195 用例全绿 |
| 6.3 | 必填缺失仍以既有文案拒绝 | 同上，未因说明外置放宽或加严 |
| 6.4 | 参数名与结构不变 | 95 / 86 逐项比对通过 |

design.md › Testing Strategy：单元测试 1（工具面预算）、2（三类硬约束白名单）、3（常量真源）、4（映射与 kind 计数）、5（装配与幂等）与集成测试 1–4 均在 455 用例中覆盖并全绿；
「手工验证 1 复测工具面字符数」即本文件第 4 节（6,958，改动前基线 10,123）。
