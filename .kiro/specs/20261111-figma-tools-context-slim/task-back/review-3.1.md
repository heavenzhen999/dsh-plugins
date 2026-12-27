---
VERDICT: APPROVED
TASK: 3.1
---

## 结论
APPROVED。独立复跑 `pnpm exec vitest run` RC=0（18 文件 / 436 用例）、`tsc --noEmit` RC=0；`git diff` 仅删除 `figma-approval-reset.ts` 与相关符号，5 个动作文件与四组参数零改动；`tasks.md` 未改、无提交。

## 发现
1. 注册面：`FACADE_TOOL_NAMES` / `TOOL_UNITS` / `buildFigmaToolDefinitions` 各恰 5；`WRITE`/`POLICY` 各 2 且不含旧名；disposer 6 项（5 工具 + 钩子）不含旧名。
2. 预算复现：`[2.3] 5 个工具声明合计 6958 字符`，硬界 7,000。
3. [Suggestion→3.2] `tool-map.spec.ts:160` 的 `expect(typeof mapCall('figma_approval_reset', {}))` 恒真（`typeof` 恒返回字符串），运行期零证明；旧名在运行期回 `undefined`。3.2 须在注册面/宿主层断言旧名调用返回错误。
4. [FYI] `src/behaviors/session-port.ts:16,57` 注释仍以旧名举例，不在 3.1 边界内、6.2 也未覆盖；并入 6.2 收口。
5. [边界] `tool-runtime.ts` 仅删该工具所需的死代码与注释，WITHIN。
