---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 20.2
RC: 0
---

# 任务 20.2 · 凭据失效与候选跟随的集成用例 — 评审

评审对象：`packages/dsh-cost-panel/tests/routes/state-credential-follow.spec.tsx`（348 行 / 2 例，工作区未提交）。
依据：`tasks.md:426-432`、`requirements.md` 1.6 / 4.6 / 5.7、`design.md:175` 与 `design.md:253-307`。
实现者报告不计为证据，下列每条均由本次自行读取源码与自跑命令得出。

## 变更摘要

只新增一个测试文件，`src/**`、`tasks.md` 与既有用例零改动（`git status --porcelain -uall` 仅 1 条未跟踪测试文件 + 3 份 task-back 回执）。测试用真链路（`createScheduler().refreshNow()` → `registry.fetchBalance` 早返回 → `/state` 读调度器缓存）取代 16.2 的调用方注入读数，2 例覆盖票面三条覆盖项，全绿；三处「实现者声称会红」的变异由本次独立复现，全部转红且已还原。

## 评审结论

### 机械检查

| 检查 | 结果 |
|---|---|
| Tests | **PASS** — `pnpm -C packages/dsh-cost-panel test` RC=0；61 文件 / 1383 例全绿，日志第 58 行含 `✓ tests/routes/state-credential-follow.spec.tsx (2 tests)`；单文件复核 `npx vitest run <file>` RC=0（2 例 33ms） |
| Typecheck | **PASS** — `pnpm -r typecheck` RC=0，`grep -c 'error TS'` = 0 |
| Format | **PASS** — `pnpm fmt:check` RC=0 |
| TBD/TODO grep | **CLEAN** — 0 处 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` |
| Secrets grep | **CLEAN（1 处哨兵）** — 仅 203 行 `'sk-test'`，是 keyResolver 替身返回值，非真实凭据；91 行 `'sk-***0000'` 为掩码串 |
| Boundary | **WITHIN** — 新增文件仅落在 `tests/routes/`；`^ M packages/dsh-cost-panel/src` 计数 = **0** |
| Boundary audit | **CLEAN** — 未越界改生产码，未把下游逻辑推入上游；测试对生产模块只读 import |
| RED phase | **VERIFIED（评审者复现）** — 见下「判别力复现」；实现者回执只给了 `/tmp/*.log` 路径，不具持久性，故不采信其结论、改由本次自跑 |

### 票面三条覆盖项的逐条核对

1. **凭据失效（失效后离开候选表、进说明行、不判损坏、仍发取数、转无数据态）** — 覆盖完整：
   - 离开候选表 + 进说明行：`spec.tsx:264` `providerCandidates` 为 `[]`、`:265-268` `providerUnavailable` 含 `{providerId:'opencode-go', reason:'no-credentials'}`；
   - 不判损坏：`:270-271` `broken === false`；
   - 仍发取数：`:261` `countOf('opencode-go') === 2`（`makeFetchSpy` 在 `:104-106` 无条件计数，即便 `no-credentials` 也计数）；
   - 转无数据态：`:273-274` `quota.status === 'no-credentials'` 且 `reason === 'no-credentials'`。
2. **凭据恢复** — 覆盖完整：`:287` 候选表重新包含 `opencode-go`、`:288` 说明行只剩 `openrouter`、`:289-295` `broken === false` + `quota.status === 'ok'` + `fetchedAt === T0`。
3. **一次组装只触发一次发现、三处同源** — 覆盖完整：`oneShotDiscovery`（`:128-141`）在第二次取用时直接抛错，抛错被 `state.ts:362` 的兜底转 500，`getState`（`:178`）随即抛测试失败；每轮断言 `calls === 1`（`:240`、`:262`、`:285`）。计数口径未被污染：探针只接在 `deps.getActive` 上，每轮新建；调度器自己的发现（`:201`）走独立常量，不进计数。同源另有 `:280` `activeHarnessRoutes` 与响应字段对齐。

### 关键点逐项判定

**1. 两条关键断言确实落在响应字段上 — 通过。** `getState`（`:143-180`）构造伪 `req`/`res` 调**真** `makeRoutes(deps).routes[0].handler`，`JSON.parse(captured.body)` 后直接断言 `state.instances[].broken === false`（`:270`）与 `state.providerCandidates`（`:287`）。两者都不经过 mock 值或 UI 文本；`PROVIDER_LABELS.*`（`:266-267`）取自生产枚举，也不构成自造期望。

**2. 一次组装只取一次发现 — 通过。** 见上：探针是「第二次即抛」的硬失败，不是软计数；且探针按轮新建，`providerCandidates` / `providerUnavailable` / `broken` 三处若各自另起一次发现，必在第二次取用时就红。这一条与 `design.md:175`「不第二次发现，不做第二套判据」逐字对应。

**3. 额度条与详情的「写原因」— 通过。** E2 用同一份失效轮回包分别渲染 `InstanceStripCard` 与 `InstanceDialog`，两处共用生产函数 `instanceReadingOf`（`:306`，非测试内重写）：
- 额度条：`:314-315` `[data-strip-read="reason"]` 文本等于 `KEY.panelNoCredentials`（实测 `'未配置凭据'`），`:316-317` 明确断言不等于 `'0'` 且窗口位 `[data-strip-read="windows"]` 不存在；
- 带历史成功的实例：`:323-330` 三个窗口位一律破折号、显式断言不出现 `'80%'` —— 与 `balance-scheduler.ts:635-637`「失败但有历史成功值」的真实退回口径一致，断言的是「旧值不冒充读数」，不是凭空要求；
- 详情：`:337` `[data-dialog-note]` 写同一原因、`:338` 无读数位、`:339` 不含 `'0%'`、`:342-343` `data-dialog-broken="false"` + 点 `idle`。三条都落在「不写成 0、不写成百分比」上。

**4. 判别力 — 独立性复现通过（三处全会红，已还原）。** 本次对 `src/routes/state.ts` 逐条注入变异、单文件跑测、随即还原，还原后 `src` 零改动（见证据明细）。

**5. 非「自证式」— 通过，重点核查如下。** 348 行实测构成：夹具 ≈212 行（`:20-229`：类型/字典、`ACTIVE`、`makeInstance`/`makeConfig`、凭据投影、取数替身、发现探针、伪 req/res 收发、`makeHarness`/`round`/`instanceOf`），断言 ≈115 行（`:232-296`、`:300-347`），其余为文件头与 `afterEach`。
- **未重写任何生产判据**：候选过滤、`broken` 求交、`providerUnavailable` 差集、无数据态渲染全部由生产函数产出（`buildProviderCandidates` / `isInstanceDiscovered` / `buildProviderUnavailable` 在 handler 内，`instanceReadingOf` / 两个组件由测试直接 import），测试只构造输入。
- **唯一的逻辑替身是成功路径的取数桩**（`:107-117` 直接给 `ok` 读数），属网络替身而非判据替身，且被文件头（`:4-8`）与断言分工说明清楚；失败路径反而**转调真 registry**（`:119`），故 `no-credentials` 这一关键结论是真代码产出的，不是桩返回的。
- **能证伪**：把实现改坏就红（上一条已实测），而非「移除实现仍绿」。

**6. spec 一致性 — 通过。** `requirements.md:26`（1.6 下一次刷新跟随候选表）、`:63`（4.6 凭据不可解析不改变存在判定、不判损坏）、`:75`（5.7 无数据态写原因、不得显示为 0 或不可用）三条各有对应断言；`design.md:253-307` 的「两集合不互替」「三处共用同一次发现」「`providerUnavailable` 由候选集合补集派生」在测试中是被断言而非被复述；`design.md:175` 的「不第二次发现」由 `oneShotDiscovery` 钉住。

### 发现

1. **Suggestion（不影响接受）** — `spec.tsx:176` 用 `makeRoutes(deps).routes[0]` 取状态路由。`routes/index.ts:37` 的顺序注释与 `:45` 的数组确实把状态视图排在最前，但顺序一变就会静默测错对象；改为按 path 取（`routes.find((r) => r.path === PATH_STATE)`）更稳，且成本为零。
2. **Suggestion** — 文件头与 E1 注释称 `no-credentials` 早返回是「零网络」（`:6`、`:238`，「零网络」出现两处），但代码只钉了「调用次数 +1」与 registry 早返回，没有对 `globalThis.fetch` 计数。要把它变成可观察事实，加一行 fetch 计数断言即可；当前不构成缺陷（票面只要求「仍发取数请求」）。
3. **FYI** — 回执 `impl-20.2.md:5` 的 `EVIDENCE` 指向 `/tmp/*.log`（绝对路径 + 临时文件），既不符本仓「相对 `{spec}/`」的落盘约定，也会随重启消失；变异结论建议在 `## 证据明细` 里落「变异点 / RC / 失败断言」，而非只给日志路径。因本次已独立复现，不构成阻塞。
4. **FYI** — 变异复现中，`B`（凭据失效判损坏）同时打红 E1 与 E2，E2 的首条失败是详情说明从「未配置凭据」变成「关联的 provider 已从 DSH 移除…」，说明两例对 `broken` 语义都有覆盖，未重复但互补。任务 `[ ]` 勾选与提交留给控制器，本评审不代为置位。

## 证据明细

**判别力复现（`src/routes/state.ts` 逐条注入 → `npx vitest run tests/routes/state-credential-follow.spec.tsx --maxWorkers=1` → 还原）**

| 变异 | 注入点 | 结果 |
|---|---|---|
| A 候选表不过滤凭据 | `state.ts:83` `.filter(...configured === true)` → `.filter(() => true)` | **RED** RC=1，E1 红：`expected [ 'opencode-go', 'openrouter' ] to deeply equal [ 'opencode-go' ]`（`:241`/`:264` 的候选表断言） |
| B 凭据失效判损坏 | `state.ts:342` `!isInstanceDiscovered(...)` 追加 `|| credentialStates.get(...)?.configured !== true` | **RED** RC=1，E1+E2 全红：`expected true to be false`（`:270` `broken`）；E2 `expected '关联的 provider 已从 DSH 移除…' to be '未配置凭据'` |
| C `/state` 二次发现 | `state.ts:316` 后加 `void deps.getActive()` | **RED** RC=1，E1+E2 全红且均在 3ms/0ms 内即失败（探针第二次取用抛错 → 兜底 500 → `getState:178` 抛出） |
| 还原 | 每轮跑测后立即写回原文，脚本尾部 `RESTORED_OK True` | `git status --porcelain -uall` 仍只有 4 条未跟踪项，`^ M .../src` 计数 = 0 |

**自跑命令与落盘**

- `pnpm -C packages/dsh-cost-panel test` → `/tmp/review-20.2-test.log`，RC=0，`Test Files 61 passed`、`Tests 1383 passed`。
- `pnpm -r typecheck` → `/tmp/review-20.2-tc.log`，RC=0，`error TS` = 0。
- `pnpm fmt:check` → `/tmp/review-20.2-fmt.log`，RC=0。
- 单文件基线 `npx vitest run tests/routes/state-credential-follow.spec.tsx --maxWorkers=1` → `/tmp/review-20.2-single.log`，RC=0（2 passed）。
