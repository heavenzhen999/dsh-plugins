# Brief: 20261026-spec-standard-types

## Problem

类型系统在三处被绕过：`as never`（179 处，多数在测试里构造宿主替身时用）、`any`（101 处）、默认导出（8 处）。`as never` 最危险——它让「改签名」不产生任何编译错误，替身与实现之间的契约断裂后测试仍然绿。另外还有 16 处未使用变量、8 处 `console.*`、2 处 `==`。

## Current State

- `dsh(no-as-never)` 179 处，集中在 `packages/*/tests/**`（替身构造）与少数跨包值边界。
- `dsh(no-any)` 101 处，分布在 host 侧适配层与测试。
- `dsh(no-default-export)` 8 处（含设置卡组件）。
- `eslint(no-unused-vars)` 16 处、`eslint(no-console)` 8 处（`src/**` 内）、`eslint(eqeqeq)` 2 处。

## Desired Outcome

- 上述五类计数全部归零，`pnpm lint` 无 `Error/` 输出。
- 替身与实现之间的类型契约恢复：删掉 `as never` 后如果编译报错，说明原先是断的，按错误修契约，而不是加回断言。
- `src/**` 内不再有 `console.*`，日志一律经 `ctx.logger`。

## Approach

分两种手法：**跨包值边界**（注册点把 props 传给平台组件）用具名 props 类型 + 显式适配函数收窄；**测试替身**用 `satisfies` 或结构化的最小接口（只声明被测代码真正用到的那几个成员）替代 `as never`。`any` 按出现位置分三类：`catch` 变量改 `unknown` 后收窄、外部数据入口用 zod/schemastery 校验、剩余用具体接口。默认导出改具名导出，同步改引用点。

## Scope

- **In**：`as never`、`any`、默认导出、未使用变量、`console.*`、`==` 六类。
- **Out**：不引入新的类型工具库；不改 `strict` 开关集；不重构被测代码的签名（若删断言后编译报错，改的是**替身**或**调用点**，不改被依赖模块的公开签名——确需改签名时单列出来让作者裁决）。

## Boundary Candidates

- 「改替身」还是「改实现签名」的分界（默认只改替身与调用点）。
- 跨包值边界的适配函数落点（`src/client/` 内还是 shared）。
- `console.*` 改 `ctx.logger` 时，拿不到 `ctx` 的位置（纯函数模块）如何处置。

## Out of Boundary

- 不追求「类型更严格」（如开启 `noUncheckedIndexedAccess`）——那是开关集变更，属条款变更。
- 不改测试断言的内容与数量，只改类型写法。
- 不动 `docs/standards/**` 的判据。

## Upstream / Downstream

- **Upstream**：`R-1-CM-TYPE-1/2/8/9`、`R-1-HS-LIFE-6`。
- **Downstream**：`spec-standard-shared-surface` 会往 shared 加常量与类型，类型写法统一后改起来才不打架。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`spec-standard-comments` 先完成（同文件先清注释再改类型，两次 diff 各自可读）。

## Constraints

- 每改完一个包跑该包的 `typecheck` 与 `test`；`test` 恒跑全包，计入时间预算。
- 删 `as never` 后出现编译错误的，必须在提交说明里记录「原契约断在哪」，不许用 `as unknown as X` 绕过。
- `console.*` 的替换只看 `src/**`（`tests/**` 与 `packages/*/scripts/` 的诊断输出不在本条判定面内）。
