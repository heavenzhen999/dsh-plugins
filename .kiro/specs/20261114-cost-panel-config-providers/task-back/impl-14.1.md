---
STATUS: READY_FOR_REVIEW
TASK: 14.1
RC: 0
EVIDENCE: task-back/impl-14.1.md
---

## 变更摘要

- `src/routes/state.ts`：`buildProviderCandidates(active, credentials)` 在**存在集合**（`active.activePanels`，任务 13 的产出）之上按「该通道凭据可解析」求交；只读 handler 已 `await` 的同一次逐家凭据快照（与 `providers[].credential` 同一份），不重排、不追加、不回填、不新增解析或 IO。
- 该函数仍是「可选」集合的**唯一产出点**：全仓仅 `state.ts` 一处调用（已核对，无第二份可选集合）。
- `tests/routes/state-provider-candidates.spec.ts`：新增 F1–F5（五家齐列且顺序 = `PANEL_PROVIDERS` / 某家凭据缺失则不在候选但同一响应里快照仍在且照常取数 / 存在集合为空不崩 / 过滤不新增解析每家只读一次 / 全家凭据缺失候选空但五家快照齐在），并给 `getState` 助手加逐家凭据注入缝（缺省五家皆可解析，既有用例语义不变）。
- 三处真链路 client 用例的 deps 替身补上 `getCredentialState`（凭据面此前未注入，成为 P0 依赖后候选恒空）；未改任何 `src/client/**` 行为。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 14.1
- TASK_BRIEF: 候选表 = 存在集合 ∩ 该通道凭据可解析；过滤只读既有逐家凭据状态、不重复解析；保持 `PANEL_PROVIDERS` 固定顺序；同一响应里凭据不可解析的家不进候选但其 provider 快照仍在且照常取数。
- FILES_CHANGED:
  - `packages/dsh-cost-panel/src/routes/state.ts`（候选表判据 + handler 注入同一份凭据快照）
  - `packages/dsh-cost-panel/tests/routes/state-provider-candidates.spec.ts`（新增 F1–F5 与凭据缝）
  - `packages/dsh-cost-panel/tests/client/three-face-consistency.spec.tsx`（deps 替补 `getCredentialState`）
  - `packages/dsh-cost-panel/tests/client/recovery-three-face.spec.tsx`（同上，凭据态跟随 `discovered`）
  - `packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx`（同上）
- REQUIREMENTS_CHECKED: 1.3, 1.6
- DESIGN_CHECKED: design「provider 发现与候选面（behaviors/harness-providers.ts + routes/state.ts）」——known / selectable 两层分离、`selectable ⊆ known` 且保序、过滤只读逐家凭据状态且不重复解析、`providerCandidates` 与 `broken` 派生共用同一次发现；`ProviderUnavailableView` / `providerUnavailable` 属 14.2、损坏态判定属 14.3，本票未触碰。
- RED_PHASE_OUTPUT: `npx vitest run tests/routes/state-provider-candidates.spec.ts` → RC=1，`Tests 2 failed | 11 passed (13)`；失败关键行：`F2 … AssertionError: expected [ 'deepseek', 'opencode-go', …(3) ] to deeply equal [ 'deepseek', 'opencode-go', …(2) ]`、`F5 … AssertionError: expected [ …(5) ] to deeply equal []`（实现前过滤不存在，凭据缺失的家照样进候选）。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 57 passed (57)` / `Tests 1370 passed (1370)`；`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`pnpm exec oxfmt <5 文件>` → RC=0，`pnpm run fmt:check` → RC=0（614 文件全合规）。
- CONCERNS:
  1. **跨票契约缺口（14.2 / 14.3 必须接上）**：`src/client/behaviors/instance-kind.ts` 的 `isInstanceBroken` 仍以 `providerCandidates` 为损坏判据，且把「候选数组为空」判为「全部损坏」。本票把候选表收窄到「凭据可解析」后，**某通道凭据不可解析时，挂在该通道上的在用实例会被 client 判为已损坏**——与需求 4.6「凭据不可解析只影响可选性、不改变 provider 仍存在」相反。本票按边界未改该判定，须由 14.2（`providerUnavailable`）与 14.3（损坏态改用 known 集合）一并落地，否则真机会出现「已配置实例被误标损坏」。
  2. 三处 `tests/client/**` 的 deps fixtures 原本未注入凭据面（此前非 P0 依赖）。本票只在测试替身里补齐，未改 `src/client/**`；若 14.2/14.3 重定义候选/损坏面，这三处替身的语义需跟着更新。
  3. `buildProviderCandidates` 签名由 1 参变 2 参（破坏性）：全仓仅 `state.ts` 一处调用，已核对无第二产出点；无其他调用方需要迁移。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-14.1.log`（RED 原文、GREEN、全包测试、类型检查、格式门）

## 证据明细

1. **RED（实现前）** — `npx vitest run tests/routes/state-provider-candidates.spec.ts` → `RC=1`，`Tests 2 failed | 11 passed (13)`；F2/F5 失败于「凭据缺失的家仍出现在候选表」。
2. **GREEN（实现后，同一文件）** — `npx vitest run tests/routes/state-provider-candidates.spec.ts` → `RC=0`，`Tests 13 passed (13)`。
3. **全包（中间态）** — `pnpm -C packages/dsh-cost-panel test` → `RC=1`，13 处真链路 client 用例翻红（`tests/client/three-face-consistency.spec.tsx` / `recovery-three-face.spec.tsx` / `settings/add-instance-chain.spec.tsx`）：这些 fixtures 未注入凭据面，候选恒空 → 实例被判损坏。补齐替身后消失（`src/client/**` 零改动）。
4. **全包（终态）** — `pnpm -C packages/dsh-cost-panel test` → `RC=0`，`Test Files 57 passed (57)` / `Tests 1370 passed (1370)`。
5. **类型检查** — `pnpm -C packages/dsh-cost-panel typecheck` → `RC=0`（无输出）。
6. **格式门** — `pnpm exec oxfmt`（5 个改动文件）→ `RC=0`；`pnpm run fmt:check` → `RC=0`（`All matched files use the correct format.`，614 文件）。
7. 行为要点核对：候选 = `active.activePanels.filter(凭据 configured === true)`（子序列、保序）；凭据面读 `credentialStates`（handler 已 `await` 的同一次逐家解析，`/state` 内只解析一次）；某家凭据不可解析 → 不进候选，但 `providers[]` 仍按 `PANEL_PROVIDERS` 五家下发、`balance` 照常取本轮快照（F2 断言 `missing.balance` 与本轮快照逐字相同）。
