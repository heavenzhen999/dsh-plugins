---
STATUS: DONE
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.log
---

## 变更摘要

`/state` 在既有组装流程里补下发 `quickAddSuggestions`：复用同一次发现快照、同一份候选表与当前实例列表，不触发第二次发现。

- `packages/dsh-cost-panel/src/host/routes/state.ts`：在 `buildCandidates` 之后调用 2.3 的 `buildQuickAddSuggestions({ candidates, channels, instances })`，结果写进同一个 `StateView` 载荷；`channels` 与 `instances` 就是本 handler 已取到的那两处变量（`active.activeChannels`、`deps.getConfig().configProviders`），没有新增发现或配置读取。
- 建议项只含 `providerId` / `label` / `kind`，凭据与地址没有可承载字段；无匹配、地址非法、通道不可作候选（凭据不可用）、该通道已有实例，一律由匹配模块省略。
- 未改 `StateView` 必填面（键仍是 `StateResponse` 的可选键，client 归一后必填落在 `CostPanelState`），未改 2.3 匹配逻辑，未动客户端组件 / 弹窗 / 设置卡。
- `packages/dsh-cost-panel/tests/host/routes/state-provider-candidates.spec.ts`：追加 Q0–Q7 八条断言——类型面、官方通道按身份命中且逐项对齐候选 / 发现快照、三键闭集（不带凭据与地址）、自定义通道精确命中官方端点、已有实例省略、无匹配与非法地址省略、空发现键恒在、一次组装只取一次发现；`getState` 辅助加第三参 `instances`（默认 `[]`），既有 S/P/T 用例不变。

## 证据明细

| 项 | 结果 |
| --- | --- |
| RED（实现前跑本 spec） | RC=1，7 failed / 11 passed（18），失败均为「建议字段缺失」：`expected [] to deeply equal [ 'deepseek-account', 'deepseek-official' ]` 一类 |
| GREEN（实现后同一 spec） | RC=0，18 tests |
| GREEN（终态复跑） | RC=0，18 tests |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，90 files / 2135 tests |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0（`tsc --noEmit` 无诊断） |
| `oxfmt --check`（2 个改动文件） | RC=0 |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同上 2 文件） | RC=0（无输出） |

改动文件面：

- 修改 `packages/dsh-cost-panel/src/host/routes/state.ts`（import `buildQuickAddSuggestions`、一处组装、一处载荷字段）
- 修改 `packages/dsh-cost-panel/tests/host/routes/state-provider-candidates.spec.ts`（Q0–Q7 与 `getState` 第三参）

观察点：

- 发现次数：Q7 用 `getActive` 的 `vi.fn` 计数断言一次组装恰好一次；建议与 `state.providerCandidates` 读同一份快照。
- 同快照一致：Q1 断言建议的 `providerId` 同时落在 `providerCandidates` 与 `activeChannels` 内，且 `label` 等于候选表那份值（不另算一遍）。
- 不泄凭据 / 地址：Q2 用三键闭集断言（键集合恰为 `kind` / `label` / `providerId`），另断展示名不含 `://`。
- 省略判据：Q3 自定义通道 `https://api.deepseek.com/` → `kind: deepseek`；Q5 覆盖非官方端点、`not-a-url`、凭据不可用三条省略路径。
- 缺键兼容：host 侧恒下发（Q6 断言空发现时键存在且为 `[]`）；旧 host 缺键归客户端 `normalizeStateView`，已由 2.1 的 `api.spec` 守护，本任务不改该面。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.5
- TASK_BRIEF: 在状态读取路由中复用同一次发现快照、候选取数与当前实例列表产出并下发快速添加建议字段，不触发第二次发现、不输出凭据或地址；补路由测试覆盖建议与快照一致、发现只调用一次、省略判据；包级测试与类型检查 RC=0
- FILES_CHANGED: packages/dsh-cost-panel/src/host/routes/state.ts, packages/dsh-cost-panel/tests/host/routes/state-provider-candidates.spec.ts
- REQUIREMENTS_CHECKED: 2.1, 2.7, 5.1
- DESIGN_CHECKED: System Flows / 快速添加识别与创建流程、File Structure Plan（Modified Files 中 `/state` 一行）、Requirements Traceability 2.1 / 2.7 行
- RED_PHASE_OUTPUT: vitest run tests/host/routes/state-provider-candidates.spec.ts → RC=1，7 failed / 11 passed（18）；失败原因全部是建议字段缺失（`expected [] to deeply equal [ 'deepseek-account', 'deepseek-official' ]`、`expected undefined to deeply equal []` 等），全文见 task-back/impl-2.5.log
- TESTS_RUN: 同一 spec RC=0（18 tests，终态复跑）；`pnpm -C packages/dsh-cost-panel test` RC=0（90 files / 2135 tests）；`pnpm -C packages/dsh-cost-panel typecheck` RC=0；oxfmt / oxlint（2 文件）RC=0
- CONCERNS: ① 本 spec 的 Q0 是类型面断言，实现前即通过（类型面由 2.1 先落），因此 RED 阶段只覆盖行为面 7 条——这是预期，不是漏测；② 建议项直接复用 `providerCandidates` 那一份 `label`，未另算展示名，故此任务不新增 `CHANNEL_LABELS` 读取；③ `quickAddSuggestions` 在响应里位于 `providerCandidates` 之后，键序对消费端无约束。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 无
- MISSING: 无
- EVIDENCE: 实现 src/host/routes/state.ts（组装与载荷字段）、测试 tests/host/routes/state-provider-candidates.spec.ts（Q0–Q7）、命令日志 task-back/impl-2.5.log
```

派发信息：显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
