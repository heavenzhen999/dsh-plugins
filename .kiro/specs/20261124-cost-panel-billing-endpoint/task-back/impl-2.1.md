---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- 新增 `packages/dsh-cost-panel/src/behaviors/balance/billing-base.ts`：纯函数 `billingBaseOf(scheme, channelBaseUrl, readAmrProfile)` + 常量 `COMMAND_CODE_BILLING_BASE`、`OPENROUTER_DEFAULT_BASE`，签名与 doc 注释照 design.md「Service Interface」逐字落地。
- 规则穷举：`deepseek` / `opencode-go` 原样用通道地址；`command-code` 用固定计费根；`open-design` 取 AMR 档案 `apiUrl`；`openrouter` 有地址用地址、缺失回落官方默认；`default` 末支 `const exhaustive: never` 保证新增方案编译期报错。
- 读取器惰性：只有 `open-design` 分支调用 `readAmrProfile()`，其余方案零调用（有断言）。
- 不变量：入口与返回值均归一（trim + 去尾斜杠），空白串按缺失处理，缺失一律返回 `null`，不抛错、不读 env、不触网络、不缓存。
- 未触碰 `registry.ts`、适配器、既有测试与 spec 文档；本函数暂未被调用属预期（接线为后续任务 3.1）。

## 证据明细

**RED（先写测试，实现文件尚不存在）**：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/behaviors/balance/billing-base.spec.ts` → RC=1，`Test Files 1 failed (1) / Tests no tests`，失败信息 `Error: Cannot find module '../../../src/behaviors/balance/billing-base.ts'`（全文见 log 第一节）。

**GREEN**：同一命令 → RC=0，`Test Files 1 passed (1) / Tests 14 passed (14)`。
**typecheck**：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit` 无输出）。

**逐条验收对照**

| 验收点（任务原文 / design Testing Strategy） | 覆盖用例 |
| --- | --- |
| 穷举分派五条规则 | `逐方案分派` 4 个 it 覆盖 5 方案；`command-code` 同时断言「忽略通道地址」（传 null 仍取固定根） |
| 只有 Open Design 读本地档案，其余零调用 | `非 Open Design 方案对 AMR 读取器零调用`（4 方案 × 2 次调用后 `calls() === 0`）；`open-design 无 AMR 档案` 断言 `calls() === 1` |
| 缺失分支返回「无端点」、不抛错、不带尾斜杠、不返回空白串 | `缺失分支返回 null` 3 个 it（含 `not.toThrow()`）；`不变量` 中尾斜杠归一、空白通道/空白 `apiUrl` 归 null |
| 不跨厂商回落（需求 4.3） | `不跨厂商回落` it：`open-design` 无档案返回 null（不借默认地址），`command-code` 无通道地址仍用自家常量 |
| 常量值（design 给定字面量） | `billingBaseOf 常量` 两个 it 逐字断言 |
