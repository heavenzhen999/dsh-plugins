# Task Brief · 3.2 装配、映射与旧入口行为测试同步

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 3.2 |
| 原文 | 装配、映射与旧入口行为测试同步：更新常量真源断言与注册装配断言，删除撤销工具用例；补未知 kind / 必填参数缺失的回归断言；补旧工具名返回错误的行为用例 |
| 需求 | 3.1、3.2、6.1、6.2、6.3 |
| 设计 | `design.md` Testing Strategy › 单元测试 3/4、集成测试 1；Requirements Traceability 行 3.1 / 3.2 / 6.1 / 6.2 / 6.3 |
| 承接 | `task-back/impl-3.1.md`、`task-back/review-3.1.md` 发现 3（`tool-map.spec.ts:160` 的 `typeof` 恒真式）与发现 4（会话端口注释举例，属 6.2 收口） |

## 三条回归断言的失败路径（TDD 判据）

| 断言 | 位置 | 明确失败路径 |
|---|---|---|
| 旧工具名不可调用、运行期不静默成功 | `tests/tools/shared/tool-map.spec.ts` 常量真源块 | `mapCall` 重新加回旧名的本地分支并返回 `ok: true`（静默成功）→ 断言失败 |
| 注册面查不到旧工具名 | `tests/tools/tool-registry.spec.ts` 注册面块 | `registerFigmaTools` 重新注册该名 → `ctx.tools.get()` 返回定义 → 断言失败 |
| 未知 kind 的码与文案不变 | 同上 spec 的回归块 | 错误码或文案被改写 → 逐字/前缀断言失败 |
| 必填参数缺失的报错不变 | 同上 | 校验放宽成 `ok: true`、或改抛未捕获异常 → 断言失败 |

## 完成定义

- 只改 `packages/dsh-figma-mcp/tests/**`；`src/**` 零改动（若发现真实回归则报 CONCERNS）。
- RED：先落断言，并用临时回退生产行为的方式记录真实失败（随后 `git checkout` 撤回，不留在树里）。
- GREEN：`pnpm -C packages/dsh-figma-mcp test` RC=0、`pnpm -C packages/dsh-figma-mcp typecheck` RC=0。
- 不改 `tasks.md`、不提交、不改参数 / kind / 工具面。
