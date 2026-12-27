---
STATUS: READY_FOR_REVIEW
TASK: 16.1
RC: 0
EVIDENCE: task-back/impl-16.1.md
---

## 变更摘要
- 收敛**现状核实**：探针实例 1 个（`src/index.ts:212`，全包唯一构造点）；`/state` 组装内发现调用点 1 处（`src/routes/state.ts:356` 的 `deps.getActive()`），候选表、`providerUnavailable`、`instances[].broken` 全部读这一份快照；`/refresh` 亦每请求 1 次（`src/routes/refresh.ts:51`）。
- 14.1 / 14.2 / 14.3 已把这三处派生收敛到同一次结果（14.3 回执 B4 已钉 `getActive` 计数 = 1）；本票**无实现改动**，只补缺失的那一小块：装配级钉值用例。
- 新增 `tests/behaviors/discovery-convergence.spec.ts`（2 条，真实 `apply()` + stub ctx，探针工厂包计数替身）：R1 全包只构造一个探针实例且调度器取数不另建来源；R2 一次状态组装恰好一次发现、相邻两次组装各一次（取用即刷新、无跨请求缓存）。
- 未回退 14.3 在 `index.ts` / `refresh.ts` 的改动（`git diff` 为空）。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 16.1
- TASK_BRIEF: 发现调用点收敛与钉值——全包一个探针实例；一次状态组装一次发现（候选表 / 不可选条目 / 损坏态共用）；既有注入保持「取用即刷新」；不引入跨请求缓存；可观察完成 = 单测断言一次组装一次发现 + 全包只构造一个探针实例。
- FILES_CHANGED:
  - `packages/dsh-cost-panel/tests/behaviors/discovery-convergence.spec.ts`（新增，2 个用例）
  - 实现文件零改动（`git status` 仅该新文件）
- REQUIREMENTS_CHECKED: 1.6, 7.4
- DESIGN_CHECKED: `design.md` §「provider 发现与候选面」171–224 行——188 行「每请求现取、不做跨请求缓存」、215 行「`refreshActive()` 注入为使用方的 `getActive`，即每次取用都重新发现，`getActive()` 不是纯读缓存」、217 行「selectable 与 `broken` 派生共用同一次 `refreshActive()` 结果」、222 行「三者共用同一次发现」；`research.md` 决策「发现每请求现取，不跨请求缓存」。
- RED_PHASE_OUTPUT: 新用例在**未改动实现**上首跑即绿（RC=0，`impl-16.1.log` §0）——现状已被 14.1/14.3 收敛，不存在可由新实现修绿的失败。改用两处**变异验证**证明用例有判别力（均已回退）：
  - A `state.ts` 组装内加第二处 `deps.getActive()` → R2 红：`AssertionError: expected 2 to be 1`；
  - B `index.ts` 为调度器另建一个 `createHarnessProviderProbe` → R1/R2 红：`expected 2 to be 1`。
- TESTS_RUN:
  - `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` → RC=0（Test Files 62 passed，Tests 1422 passed）
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=0
  - `pnpm run lint` → RC=0
  - `pnpm exec oxfmt <新文件>` + `pnpm run fmt:check` → RC=0
  - 单文件：`vitest run tests/behaviors/discovery-convergence.spec.ts` → RC=0（2 passed）
- CONCERNS:
  1. `src/index.ts:213` 有一次装配期预热 `probe.refreshActive()`（不属于任何状态组装；`probe.getActive()` 的纯读面当前无 src 消费者）。未动——删它属行为变更，不在本票可观察完成范围内；如需再省一次读盘，建议单独立票。
  2. R1 的调度器侧断言用「`built` 恒为 1 + `refreshed` 有增量」，不写精确增量：`/refresh` 内本就是两次发现（本轮 tick + 回包组装，14.3 的设计），写死次数会把无关重构变成假红。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-16.1.md`、`task-back/impl-16.1.log`

## 证据明细
`task-back/impl-16.1.log` 含：§0 现状绿（未改实现首跑）、§1 变异 A 的 RED、§2 变异 B 的 RED、§3 四条验证命令的原始输出（fmt:check / typecheck / lint / test，各带 RC）。

判别力设计（勿削弱）：
1. 计数替身包在 `createHarnessProviderProbe` 上而不是包在路由 `getActive` 上——因此「多建实例」与「组装内多调一次」两种违约都落在计数面上；
2. 走真实 `apply()`（stub ctx）而非手工拼 deps，注入链就是生产注入链（`getActive: () => probe.refreshActive()`），纯读缓存/预热缓存的改动会被 R2 的第二段抓到；
3. 实例卡灌成「空发现下损坏」形态 → 调度器走实例形态但零网络请求，用例不需要网络替身。
