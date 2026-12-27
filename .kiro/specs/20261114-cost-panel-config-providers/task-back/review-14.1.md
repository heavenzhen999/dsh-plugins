---
VERDICT: APPROVED
TASK: 14.1
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 14.1
- MECHANICAL_RESULTS:
  - Tests: PASS — 评审者独立复跑 `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 57 passed (57)` / `Tests 1370 passed (1370)`；本票 spec 文件 `npx vitest run tests/routes/state-provider-candidates.spec.ts` → RC=0，`Tests 13 passed (13)`。与实现者自报一致（`task-back/impl-14.1.log` 同为 57/1370）。
  - 证据新鲜度: PASS — 落盘日志 mtime 20:46:08，晚于末次源码/测试改动（`state.ts` 20:44:17、`state-provider-candidates.spec.ts` 20:45:41、`tests/client` 20:45:25），即证据产生于当前代码状态之后。
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit`，无输出）。
  - TBD/TODO grep: CLEAN — 5 个改动文件 0 命中。
  - Secrets grep: CLEAN — 无 20+ 位密钥模式命中；`masked: 'sk-***0000'` 是掩码哨兵字面量，非真实凭据。
  - Static checks: PASS（typecheck）；抽查无 type-only import 当值用、无未解析全局、无新增运行时敏感依赖。
  - Boundary: 基本 WITHIN —— `git diff --stat` = `src/routes/state.ts`(+41/−25 约) 与 `tests/routes/state-provider-candidates.spec.ts`(+150)，**另有 3 个 `tests/client/**` 文件的 deps 替身改动**（见 F6）；`shared/protocol.ts`、`shared/types.ts`、`src/client/**`、`src/behaviors/**`、`tasks.md` 零改动。
  - Boundary audit: CLEAN —— 未下发 `providerUnavailable`（`grep -rn providerUnavailable src/routes/` 0 命中，属 14.2）、未改损坏态判定（`instance-kind.ts` 与 `src/client/**` 零改动，属 14.3）、未改契约文件。
  - RED phase: VERIFIED — 见 F8。
- FINDINGS:

  1. **唯一产出点确成立（FYI，通过）**。全包 `buildProviderCandidates` 只有一处定义（`src/routes/state.ts:73`）与一处调用（`:316`）；`grep -rn providerCandidates src/` 在 `src/client/**` 侧**全部是读**（`settings-card` / `add-provider-dialog` / `sidebar-strip` / `instance-dialog` / `config-provider-card` 只消费 `/state` 下发的数组），且 `grep -rn activePanels src/client/` 0 命中——client 侧不存在第二份「可选集合」求算。`behaviors/harness-providers.ts` 只产出 known（`activePanels`），不产出 selectable。设计要求的「known / selectable 两层分离、selectable ⊆ known」在结构上成立。

  2. **无新增解析与 IO（FYI，通过）**。`git diff` 在 `state.ts` 里只有：注释改写、`buildProviderCandidates` 签名加第二参、函数体加一次 `.filter()`、调用点传 `credentialStates`。**没有**新增 `await`、没有新增文件读、没有新增 `deps.getCredentialState` 调用点：逐家凭据解析那段 `const credentialStates = ...; await Promise.all(PANEL_PROVIDERS.map(...))` 在任务 13 版本里已存在（diff 中为未改动的上下文行），本票只在其上过滤。过滤面与 `providers[].credential` 是**同一个** `credentialStates` Map（`:316` 与 `:318` 同源），满足 design「只读逐家凭据状态（与 `providers[].credential` 同一份）、不重复解析」的硬约束。F4 用例把这条钉成可测：`getCredentialState` 调用次数恒等于 `PANEL_PROVIDERS.length`（5）、每家恰好一次、无重复 id。

  3. **顺序严格保持（FYI，通过）**。实现 `.filter(...).map(...)`，filter 保持原序、无 `sort`/无重排/无追加/无回填；F1 断言 `idsOf(providerCandidates) === [...PANEL_PROVIDERS]`（PANEL 顺序非字典序，错序必红），F2 断言剩余四家为字面量 `[...configured]`，保序被独立钉住。

  4. **需求 1.6 的核心断言真的被验（FYI，通过）**。F2 同时断言两侧：候选侧 `idsOf(...).toEqual([...configured])` + `not.toContain('command-code')`；快照侧 `state.providers.map(id) === [...PANEL_PROVIDERS]`（五家齐在）、`missing.credential.configured === false`、`missing.usable === false`、`missing.balance` 与传入的 `balance('command-code')` 深相等（即该家本轮照常取数、读数照常下发）。F5 补「全家凭据不可解析 → 候选空但五家快照齐在」。这正好覆盖 14.1（收窄候选）与 14.3（快照/损坏态不动）的分工，不是只断言「不在候选」的半截验证。另核实取数闸门：`balance-scheduler.ts:660` 的 `discovery()` 用 `activePanels`（known）而非候选，故本票收窄候选**不影响**该家继续取数，与票面「照常取数」自洽。

  5. **契约形态（FYI，通过）**。`buildProviderCandidates(active)` → `(active: HarnessActiveProviders, credentials: ReadonlyMap<PanelProviderId, CredentialStateSource>)`：入参从「只有 active 列表」变成「同一份 active + handler 已 `await` 的凭据快照」，**没有**引入第二份「存在集合」来源（仍只有 `deps.getActive()` 一次，diff 未动）。签名破坏性但调用站点唯一（`:316`），`grep -rn buildProviderCandidates src tests` 无其他调用方需迁移。`CredentialStateSource` 为既有的 `routes/shared/route-face.ts:19` 类型，未新增类型。

  6. **改动溢出到票面文件清单外（Suggestion，已披露，不阻塞）**。除 `routes/state.ts` 与 `tests/routes/state-provider-candidates.spec.ts` 外，还有 3 个 `tests/client/**` 文件被改：`three-face-consistency.spec.tsx`(+8)、`recovery-three-face.spec.tsx`(+9)、`settings/add-instance-chain.spec.tsx`(+8)。逐行核对：**只有** `deps` 替身新增 `getCredentialState`，**没有**删改任何 `expect`，也没有触碰 `src/client/**`。判为可接受的理由：(a) `getCredentialState` 在这三个替身里此前缺席，而候选表现在依赖它，属 P0 依赖缺口——真实宿主（`src/index.ts:450`）恒解析逐家凭据，缺它的替身本来就不写实；(b) 替代方案（留着 13 处红）违反「带红不提交」；(c) 不构成对 14.3 的预判——`instance-kind.ts` 的判定逻辑零改动（最后变更 `70d3633`，早于本票）。仍建议：控制器把这三个文件登记为本票的已披露改写面，且 14.2/14.3 重定义候选/损坏面时必须回头改这三处替身（实现者 CONCERN 2 已提示）。

  7. **实现者 CONCERN 1 核实为「真存在、非本票引入」（FYI，须由 14.3 收口）**。现状确如自报：`src/client/behaviors/instance-kind.ts:40-46` 的 `isInstanceBroken` 以 `providerCandidates` 为损坏判据，且 `candidates === undefined` 判不损坏、**空数组判全部损坏**，否则「不在候选内即损坏」。该文件最后变更为 `70d3633`（v0.8.0），本票与任务 13 均未触碰，故非本票新引入的回归。但必须记明：本票把候选收窄到「凭据可解析」后，该判据从**潜伏**变成**可触发**——某通道凭据不可解析时，挂在其上的在用实例会在真机被误标「已损坏」，与需求 4.6 相反。这是既定的过渡状态，按范围裁决由 14.3 收口；**本票代码不得单独发版**，14.3 落地前 14.1 的可观察收益只在 `/state` 载荷层面成立。核实本票未为绕开它去改 14.3 的文件（无 `src/client/**` / 无 `instance-kind.ts` / 无协议文件改动）。

  8. **RED 证据真实（FYI，通过）**。`impl-14.1.log` 记录实现前 `npx vitest run tests/routes/state-provider-candidates.spec.ts` → `Tests 2 failed | 11 passed (13)`，失败项正是 F2（`expected [ 'deepseek', 'opencode-go', …(3) ] to deeply equal [ …(2) ]`，即旧实现回五家 vs 期望四家）与 F5（`expected [ …(5) ] to deeply equal []`）。可由旧实现反推确认：旧 `buildProviderCandidates` 只做 `activePanels.map`，F1（五家齐列）/F3（空发现）会通过、F4（凭据读次数，解析段任务 13 已有）会通过，只有 F2/F5 必然失败——与实测 `2 failed | 11 passed` 逐项吻合，RED 非事后补写。随后 GREEN 13/13，再出现 13 处 `tests/client/**` 中间态翻红并随替身补齐消失（日志 L97-111 → L116-117 可对照），全过程留存。

  9. **期望公式与实现同构（Suggestion）**。F2/F1 的 `expectedSelectable` 用 `activePanels.filter(set.has)` 现算期望，与实现表达式同构，单看有同义反复风险；缓解在于 F1/F2 另有字面量顺序断言 `[...PANEL_PROVIDERS]` / `[...configured]`，且 F5 用空集反证不会回填。建议后续如需再加固，可在 F2 里额外钉一条「DISCOVERED.two 中仅一家可解析 → 候选恰为该家」的独立字面量用例。

  10. **陈旧注释（Suggestion）**。`tests/client/components/settings/add-instance-chain.spec.tsx:170` 仍写「真实 `buildProviderCandidates(active)`」，签名已变两参；纯注释、不影响行为，下次触碰该文件时顺手改。

- REMEDIATION: 无（APPROVED）。两条非阻塞动作：(a) 控制器把 3 个 `tests/client/**` 替身改动登记为本票已披露的文件面，并转达 14.2/14.3（重定义候选/损坏面时同步这三处替身）；(b) 记明 14.1 不得单独发版——`isInstanceBroken` 的候选判据必须由 14.3 改用 known 集合后才可出真机结论。
- SUMMARY: 候选表在任务 13 的 known 集合上按「凭据可解析」求交，只读 handler 已 `await` 的同一份凭据快照、保序、单一产出点，F2 同时钉住「该家不进候选」与「同一响应里五家快照齐在且照常取数」，RED 可反推确证、全包 1370 用例与 typecheck 独立复跑 RC=0，无 14.2/14.3 越界；仅 3 处 `tests/client` deps 替身为已披露的必要溢出。
