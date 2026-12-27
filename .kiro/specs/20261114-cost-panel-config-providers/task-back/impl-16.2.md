---
STATUS: READY_FOR_REVIEW
TASK: 16.2
RC: 0
EVIDENCE: task-back/impl-16.2.md
---

## 变更摘要
- 整改（评审 F1/F2/F4/F5/F6）：I2 由两轮扩为三轮，补「照常取数」面与 `broken === true` 反例；I1 删除恒真断言；回执路径与 RC 自报更正。
- **I2 第二轮（凭据失效）**：候选表移除该家 + 不可选条目 `no-credentials` + `broken === false` + `quota` 与第一轮同值（`getState` 依赖注入 `getInstanceQuota` → `OK_QUOTA`），4.6 的「只影响可选性」两个可观察面齐了。
- **I2 第三轮（provider 消失）**：同一 `Config`、`active` 去掉 `opencode-go` → `broken === true` 且候选表/不可选条目同时为空（`broken` 硬编码 `false` 的变异在本文件内翻红）。
- **I1**：第一轮 `candidates=[deepseek]` / `unavailable=[]`，第二轮 `candidates=[deepseek,openrouter]` / `unavailable=[command-code: no-credentials]`；删掉恒真的 `not.toContain`，改由精确 `toEqual` 承担「第一轮不含新增通道」。
- 需求 4.6 断言落 **I2**（第二轮两面 + 第三轮反例）；需求 1.6 断言落 **I1**。零实现改动。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 16.2
- TASK_BRIEF: 跟随与同源的集成用例——配置新增通道后候选表与不可选条目同步；凭据失效后候选表移除该家而实例不判损坏且照常取数；三处结论来自同一次发现；需求 4.6 的断言由本票落地（承接 12.2 移交）。
- FILES_CHANGED:
  - `packages/dsh-cost-panel/tests/routes/state-followup-integration.spec.ts`（新增，2 个用例；I2 三轮，含 `getInstanceQuota` 注入与 `OK_QUOTA`）
  - 实现零改动：`git status --short` 仅该未跟踪文件；三次变异验证均已回退，`git diff` 为空
- REQUIREMENTS_CHECKED: 1.6, 4.6
- DESIGN_CHECKED: `design.md` 122–143（System Flows：127 候选面、135–136「与候选面同一次发现快照」「凭据不可解析不参与判定」）、171–224（217「selectable 与 `broken` 派生共用同一次 `refreshActive()` 结果」、222「三者共用同一次发现」、223「配置与凭据变化后下一次 `/state` 同时跟随」）、347（凭据不可解析：不进候选但仍在 known，**在用实例不受影响，只走既有取数失败展示**——「照常取数」面的依据）、349、358。
- RED_PHASE_OUTPUT: 无 RED 阶段（合规，如实记录）：14.1/14.2/14.3 已实现对应行为，整改后用例零实现改动首跑即绿（RC=0，2 passed，日志 §0）。判别力以三次**变异验证**证明（每次均只改实现源码、跑完立即回退，`git diff` 空）：
  - 变异 A 组装内插第二次 `deps.getActive()` → I1/I2 双红（`oneShotDiscovery` 抛错 → `/state` 500）；
  - 变异 B `broken` 硬编码 `false` → 仅 I2 红（第三轮期望 `true` 得 `false`）；
  - 变异 C 凭据不可解析即不下发 `quota`（模拟「取数一并被停」）→ 仅 I2 红（第二轮 quota 缺席）。
  三次变异结果见日志 §1。
- TESTS_RUN:
  - `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → RC=0（Test Files 63 passed，Tests 1424 passed）
  - `pnpm -C packages/dsh-cost-panel test`（票面原命令，整改后复跑）→ RC=0（63 / 1424）
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（oxfmt 后复验 RC=0）
  - `pnpm run lint` → RC=0（oxfmt 后复验 RC=0）
  - `pnpm exec oxfmt <新文件>` → RC=0；`pnpm run fmt:check` → RC=0（620 files）
  - 单文件整改后：`vitest run tests/routes/state-followup-integration.spec.ts --maxWorkers=1` → RC=0（2 passed）
- CONCERNS:
  1. **更正（评审 F6）**：本票首次冷启动全量跑（整改前）实际 **RC=1**——既有 16.1 钉值用例 R1 `Test timed out in 5000ms` 连带 R2 `expected 2 to be 1`；单跑该文件两次与整改后两次全量复跑均 RC=0，判定为冷启动 + 并发竞争的既有 flaky，与本票文件无关，未改 16.1 用例。故本回执 RC=0 指**整改后复跑**结论，不是「四条验证始终全 0」。
  2. 第三轮按真实语义不投递 `quota`（损坏实例不进入取数队列，故传 `undefined`），该轮只断言 `broken` 与两张表；「照常取数」面由第二轮承担（与第一轮配额同值比较）。
  3. I1 仍只覆盖 1.6 的「新增」面（票面如此要求），「移除/改名后不保留失效条目」未在本票覆盖（评审 F4 已标为票面外）。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-16.2.md`、`task-back/impl-16.2.log`

## 证据明细
- **路径更正（评审 F5）**：实际文件为 `packages/dsh-cost-panel/tests/routes/state-followup-integration.spec.ts`（与同族 `tests/routes/*.spec.ts` 一致；此前回执误写 `tests/behaviors/`）。
- 同源可观测设计（勿削弱）：`oneShotDiscovery` 把「每轮只许发现一次」变成硬约束（第二次取用抛错 → 500 → 用例红），每轮再断言 `calls === 1`；候选表 / `providerUnavailable` / `broken` 三处结论逐项对齐传入快照。
- 4.6 判别对：第二轮「凭据失效 → 候选取消但 `broken` 仍 false 且读数照常」与第三轮「provider 消失 → `broken` true 且两表空」互为正反，任一单侧退化（`broken` 硬编码、按凭据判定存在、凭据失效即停取数）都会在本文件内翻红（变异 A/B/C 已证）。
- 跨轮真实性：两轮（I2 三轮）复用同一 `Config` 对象与同一实例 id，只换 `active` / `configured` / `quota` 输入。
