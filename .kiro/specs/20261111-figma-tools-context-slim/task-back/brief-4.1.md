# Task Brief · 4.1 工具注册跟随启用开关

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 4.1 |
| 原文 | 工具注册跟随启用开关：注册并入配置同步，真注册、假注销；假时不创建桥客户端；可观察完成：翻转后注册数在 0 与 5 之间切换 |
| 边界 | `_Boundary: EnableLifecycle_` |
| 需求 | requirements.md 4.1、4.2、4.3 |
| 设计 | design.md Architecture › Existing Architecture Analysis（工具由 `registerFigmaTools` 无条件注册 = 已知不一致）、System Flows（先注销再注册、`enabled=false` 不建桥/不注册工具/不注册技能）、Components and Interfaces › EnableLifecycle（`sync(enabled)` 与 `dispose`，后置条件：`dispose` 后再 `sync(true)` 得同一工具集） |
| 承接 | 当前 `src/index.ts:165` 在 `apply` 顶层无条件 `registerFigmaTools`，与桥/技能的 `enabled` 联动脱钩 |

## 落点

- `src/index.ts`：新增 `syncTools()`（`enabled` 真→注册 5 个；假→调用 disposer 注销并置空），由既有 `sync()` 调用——与 `mount.remount`、技能注册同一驱动（effect 首次 + `loader/volatile-update`）。
- effect disposer 收拢改 `toolDisposer?.()`；注销后置 `undefined`，重复翻转不重复注册。
- `registerFigmaTools` 本体零改动：冲突预检、全或无回滚、幂等 disposer 保持原样。

## 断言（RED 先落）

| 断言 | 位置 | 失败路径（RED） |
|---|---|---|
| `enabled=true` → 注册数 5 | `tests/behaviors/index.spec.ts` 新增 EnableLifecycle 块 | 现状通过（对照） |
| `enabled=false` → 注册数 0、无 `tools/pre-execute`、无桥客户端 | 同上 | 现状注册 5 个 → 失败 |
| 真→假翻转：5→0 | 同上 | 现状翻转为 0 个被注销 → 失败 |
| 假→真翻转：0→5 | 同上 | 现状恒 5（从未注销）→ 失败 |
| 反复翻转：末态恰 5，注销计数 2×5 | 同上 | 现状无注销 → 失败 |

## 完成定义

- 只改 `packages/dsh-figma-mcp/src/index.ts` 与 `tests/behaviors/index.spec.ts`（测试 harness 仅扩 `liveTools()` 访问器）。
- 既有 `未启用时不注册 provider` 用例里「5 个工具照常装配」的断言是 4.1 的直接对立面，随本任务改为 0（provider 侧断言不动）。
- 验证：`pnpm -C packages/dsh-figma-mcp test` RC=0、`typecheck` RC=0、`oxlint` RC=0。
- 不改 `tasks.md`、不提交、不改工具定义/参数/kind、不动 3.x 断言。
