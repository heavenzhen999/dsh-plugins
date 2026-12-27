---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 删除 `src/tools/figma-approval-reset.ts`（整文件），`TOOL_UNITS` 由 6 条收为 5 条（`src/tools/index.ts`）。
- `FACADE_TOOL_NAMES` 收为 5 项（`src/tools/shared/tool-map.ts:16`），删除 `APPROVAL_RESET_TOOL_NAME` 常量与 `mapCall` 的 `case APPROVAL_RESET_TOOL_NAME` 分支；`FacadeToolName` 联合随之只剩 5 名。
- `src/tools/shared/tool-runtime.ts`：删除仅撤销入口使用的 `FIGMA_APPROVAL_RESET_PARAMETERS`、`APPROVAL_RESET_DONE_TEXT`、`APPROVAL_RESET_UNSUPPORTED_TEXT`、`resetPolicyResult`，以及 `runOnce` 的本地撤销分支（步骤注释 4/5 → 3/4）；`APPROVAL_RESET_TOOL_NAME` 导入移除。其余 5 个工具的参数常量、kind 枚举、描述一字未动。
- 测试同步：`tool-map.spec.ts`（常量真源收 5 + 旧名白名单外 + `@ts-expect-error` 类型面拒绝）、`tool-registry.spec.ts`（装配 5 次、disposer 逆序 6 项、撤销工具整个 describe 块替换为「注册面 · 撤销入口已删除」）、`behaviors/index.spec.ts`（组合根 5 个工具）。
- 实测：5 工具声明合计 **6,958 字符**（硬界 7,000，余量 42）；kind 74/31/8、参数 95/86 与 1.2 基线一致。
- 未改 `tasks.md`、未提交、未删其余工具、未改参数定义/kind。

## Task Brief

- **任务**：3.1 删除零副作用入口 —— 工具名集合收为 5 个，删除工具文件、装配条目、映射常量与分支。
- **范围（只动这些）**：`src/tools/figma-approval-reset.ts`（删）、`src/tools/index.ts`（`TOOL_UNITS`）、`src/tools/shared/tool-map.ts`（`FACADE_TOOL_NAMES` / `APPROVAL_RESET_TOOL_NAME` / `mapCall` 分支）、`src/tools/shared/tool-runtime.ts`（仅撤销工具使用的常量与本地分支）、以及断言 6 个工具/撤销工具的既有测试。
- **验收标准**
  1. 注册面恰 5 个 `figma_*` 入口（需求 3.1）。
  2. 旧工具名 `figma_approval_reset` 不在任何白名单（`FACADE_TOOL_NAMES` / `WRITE_FACADE_TOOLS` / `POLICY_TOOL_NAMES`），也不再是合法 `FacadeToolName`；`mapCall` 对其无法编译或走既有错误路径（需求 3.2）。
  3. 其余 5 个工具的行为、参数名、参数结构、kind 集合不变（需求 6.1）。
  4. 可观察完成：注册面恰 5 个入口，旧工具名不在任何白名单。
- **RED 预期**：断言 5 个入口的用例在源未改时全红——`buildFigmaToolDefinitions` 仍产 6 个、`FACADE_TOOL_NAMES` 仍 6 项、disposer 逆序仍含撤销名。

## 断言位置

- `tests/tools/shared/tool-map.spec.ts:146` — `FACADE_TOOL_NAMES` 恰 5 项、同序。
- `tests/tools/shared/tool-map.spec.ts:151` — 旧入口不在 FACADE / WRITE / POLICY 三处白名单。
- `tests/tools/shared/tool-map.spec.ts:158` — `mapCall('figma_approval_reset', {})` 由 `@ts-expect-error` 钉死为**不可编译**（类型面拒绝）。
- `tests/tools/tool-registry.spec.ts:282` — 「注册面 · 撤销入口已删除」：定义面恰 5 个且与 `FACADE_TOOL_NAMES` 同序、旧名不在定义面、三处白名单无旧名、注册恰 5 次且 disposer 释放列表无旧名。
- `tests/tools/tool-registry.spec.ts:253` — disposer 逆序列表（`tools/pre-execute` + 5 工具）且 `not.toContain('figma_approval_reset')`。
- `tests/tools/tool-registry.spec.ts:1284` — 会话级放行装配断言：disposer 项数 = 工具数 + 1 = 6。
- `tests/behaviors/index.spec.ts:236,240,244` — 组合根注销 5 次、注册 5 个工具、名字集合剔除旧名。

## 验证

| 命令 | RED | GREEN |
|---|---|---|
| `pnpm -C packages/dsh-figma-mcp test` | RC=1，3 files / 16 tests failed | **RC=0，18 files / 436 tests passed** |
| `pnpm -C packages/dsh-figma-mcp typecheck` | RC=2（TS2578 `Unused '@ts-expect-error'`、TS2741 `MIN_ARGS` 缺旧键） | **RC=0** |

## 附注

- `src/behaviors/session-port.ts:16,57` 的注释仍以 `figma_approval_reset` 举例说明 `forget()` 的调用方（`forget` 本身与 `tests/tools/tool-registry.spec.ts:1438` 的用例保留、未动）——纯注释，不在本任务文件面；如需收口请交给后续文档/会话授权的任务。
- `src/index.ts`、`src/behaviors/skill.ts`、`src/client/i18n/index.ts` 中「6 个工具」的注释/文案属需求 3.3、4.1、5.x 的文档与文案面，本任务未动。
