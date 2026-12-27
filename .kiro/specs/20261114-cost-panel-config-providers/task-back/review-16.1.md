---
VERDICT: APPROVED
TASK: 16.1
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 16.1

### MECHANICAL_RESULTS
- Tests: PASS — 单文件复跑（本评审独立执行）`vitest run tests/behaviors/discovery-convergence.spec.ts --maxWorkers=1` → RC=0，`Test Files 1 passed | Tests 2 passed`；落盘证据 `impl-16.1.log` §3：`pnpm -C packages/dsh-cost-panel test --maxWorkers=1` RC=0（62 files / 1422 passed）、typecheck RC=0、lint RC=0、fmt:check RC=0。证据新鲜度成立：末次代码改动 `discovery-convergence.spec.ts` mtime 23:16:40 < 证据 23:17:29 < 本回复执；其后 `git status --porcelain` 无新增改动。
- TBD/TODO grep: CLEAN（新增测试文件 211 行内无 TBD/TODO/FIXME/HACK/XXX）
- Secrets grep: CLEAN（仅 `credentialRef: 'env:DSH_COST_PANEL_TEST_KEY'` 为 env 变量名，非凭据值）
- Static checks: PASS（typecheck / lint / fmt:check 均 RC=0，取自落盘证据；本评审另跑单文件确认可加载）
- Boundary: WITHIN — `_Boundary: index 装配面, routes/shared/route-face_`；实际改动只有新增测试文件 `packages/dsh-cost-panel/tests/behaviors/discovery-convergence.spec.ts`，src 零改动（`git status` 仅 `?? impl-16.1.md` 与 `?? discovery-convergence.spec.ts`，`git diff` 为空）
- Boundary audit: CLEAN — 无跨边界新耦合；测试走真实 `apply()` + stub ctx 的生产注入链，未引入测试专用实现分支
- RED phase: VERIFIED（以变异验证替代）— 首跑即绿属实且合理（本票实现零改动），判别力由两处变异证明：A 组装内第二次 `deps.getActive()` → R2 `expected 2 to be 1`；B 为调度器另建探针 → R1/R2 `expected 2 to be 1`。两处变异均已回退（工作区无残留）

### FINDINGS
1. **FYI — 「现状已收敛」独立核实成立（不是自报口径）**
   - 探针构造点：全包代码面只有 `src/index.ts:212` 一处（`rg createHarnessProviderProbe` 命中 `index.ts` 2 行 = 第 31 行 import + 第 212 行构造；`harness-providers.ts:557` 为定义）。测试文件内的命中均为计数替身与既有用例，不构成第二个装配点。
   - 组装内发现调用点：`src/routes/state.ts:356` 是 `src` 内唯一 `deps.getActive()` 调用（`rg getActive` 在 `src` 内除接口声明外只有 `index.ts:372`、`index.ts:442` 两处注入与 `refresh.ts:51` 一处独立路由）。
   - 三派生态同源：`state.ts` 单次 `const active = deps.getActive()` 后，候选表 `buildProviderCandidates(active, …)`（376）、不可选条目 `buildProviderUnavailable(active, …)`（377）、损坏态 `isInstanceDiscovered(instance, active)`（387）、兼容面 `activeHarnessRoutes`（404）全部读同一快照，注释与代码一致。
   - 结论：14.1/14.2/14.3 确已提前完成收敛，「实现零改动」与 `git diff` 一致，非掩盖。
2. **FYI — 「取用即刷新」未被改成纯读缓存（重点核实项）**
   - `probe.getActive()`（`harness-providers.ts:581`）确实返回闭包 `current`（纯读），但**注入面没有用它**：`index.ts:372`（调度器）与 `index.ts:442`（路由面）都是 `getActive: () => probe.refreshActive()`，而 `refreshActive()`（563–580）每次调用都重新 `collectHarnessRoutes(deps.settings?.())` / 读盘解析并覆写 `current`。
   - `probe.getActive()` 在 `src` 内无消费者（`rg` 仅命中定义行），不构成「首次发现后缓存」的实际生效路径。
3. **FYI — 无跨请求缓存**
   - 发现链路上唯一的可变状态是探针闭包内的 `current`，且每次 `refreshActive()` 都覆写，非 memo；`src` 内无模块级 memo / TTL / 懒初始化单例：`new Map` 命中只在 `state.ts:360`（单次组装内局部）、`balance-scheduler.ts` 的退避/快照账、`credential-state.ts:67`、`client/**`，均与发现无关；`balance-cache.ts` 落的是余额快照，不参与 provider 发现。R2 第二段（相邻两次 `/state` 各 1 次 → 2）从行为面再钉一遍。
4. **FYI — 两条用例的判别力经独立推演成立（含变异之外的两类）**
   - 变异「组装内发现改成 2 次」→ `refreshed` 首段为 2，`expected 2 to be 1` 必红（R2:199）。
   - 变异「多建一个探针实例」→ `built` 为 2，R1:173 与 R2:206 必红。
   - 变异「注入改成纯读缓存 `() => probe.getActive()`」→ 首段 `refreshed` 为 0，`expected 0 to be 1` 必红（R2:199）——这一条自报未覆盖，本评审确认同样被钉住。
   - 变异「跨请求 memo（首次发现后复用）」→ 第二段为 1 而非 2，`expected 1 to be 2` 必红（R2:204）。
   - 计数替身包在 `createHarnessProviderProbe` 上而非包在路由 `getActive` 上，故「多实例」与「组装内多调一次」都落在同一计数面，设计方向正确。
5. **Suggestion — R1 对「调度器第二发现来源」的钉值偏弱**
   - R1 调度器侧只断言 `counter.refreshed > beforeRefresh`（`> 0` 增量），能钉住「调度器经同一探针取发现」，但**不能**钉住「绕开探针、直接在调度器里调 `collectHarnessRoutes()` / 另读一次 settings」这类第二发现来源——那类改动不会增加 `built` 也不经过计数替身。
   - 当前实现无此问题（`index.ts:372` 就是同一实例的 `refreshActive`），且票面「可观察完成」只要求两条断言，故不阻塞。若控制器希望把票面第三条 bullet 钉到文本级，可在 R1 里追加「`built` 在 `/refresh` 前后都恒为 1 且 `refreshed` 增量 ≥1」的现有形态之外的断言（或对 `harness-providers` 模块其余导出（如 `collectHarnessRoutes`）也加计数替身）。
6. **Suggestion — `index.ts:213` 装配期预热发现与「取用即刷新」叠加**
   - `probe.refreshActive()` 在装配期被调用一次，属任何状态组装之外，不违反票面约束（也不构成跨请求缓存，方向相反），但叠加注入的「每次取用都重新发现」后是一次纯多余的读盘/settings 读取；且 `probe.getActive()` 的纯读面当前无消费者，预热的价值只剩「首帧用手工拼的 current」。
   - 实现者已在 CONCERNS #1 登记未动（删它属行为变更，超出本票可观察完成范围）。同意不删，建议单独立票。
7. **Suggestion — R2 依赖「首 tick 的发现调用是同步的」，属隐性竞态依赖**
   - R2 在 `apply()` 返回后把 `counter.refreshed` 归零再断言首段为 1。成立的前提是 `scheduler.start()` → `void tick()` → `executeInstances()` 在**首个 `await` 之前**调用 `discovery()`（`balance-scheduler.ts:671` 在 `:680` 的 `await` 之前，已核实成立），因此首 tick 的发现落在归零之前。
   - 若将来 tick 把发现挪到 `await` 之后，`/state` 交换期间（其内部 `Promise.all` 会出让事件循环）可能与首 tick 交错，导致 R2 抖动而非稳定红/绿。非当前缺陷，建议在用例里补一句该前提的注释，或用 `vi.useFakeTimers()` 收掉首 tick 的不确定性。
8. **FYI — 需求覆盖与边界**
   - 需求 1.6 的「候选表跟随变化」行为断言属 16.2（`tasks.md:330`），本票只钉「每请求重新发现」的机制面，边界清楚，未抢做下游行为。
   - 需求 7.4（沿用定时/手动两条刷新触发）由 R1 的 `POST /refresh` 增量断言间接覆盖；额度面本身由既有调度器用例覆盖。
   - 票面「不因新增派生态而多建探针」由 `built === 1` 直接钉住；新派生态（候选表/不可选条目/损坏态）均在 `state.ts` 内部从同一 `active` 派生，未新增构造点。
9. **FYI — 交付状态**
   - 新测试文件与 `task-back/impl-16.1.md` 仍为 untracked，`tasks.md:321` 的 16.1 勾选框仍为 `[ ]`；按本仓纪律由控制器在裁决后随任务一并提交并勾选，非本票缺陷。

### 一句话结论
实现面独立核实已收敛（唯一探针实例、组装内唯一发现点、注入保持取用即刷新、无跨请求缓存），新增两条装配级用例对「多建实例 / 组装内二次发现 / 改纯读缓存 / 跨请求缓存」四类变异均必然翻红，「实现零改动」属实；剩余项均为非阻塞建议。

## REMEDIATION
（不适用，APPROVED）
