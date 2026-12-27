---
STATUS: READY_FOR_REVIEW
TASK: 20.2 凭据失效与候选跟随的集成用例
RC: 0
EVIDENCE: /tmp/impl-20.2-test.log（61 文件 / 1383 例全绿）、/tmp/impl-20.2-tc.log（0 个 error TS）、/tmp/impl-20.2-fmt.log（RC=0）、/tmp/impl-20.2-mut1.log / -mut2.log / -mut3.log（三处变异 RED，均已还原）
---

# 任务 20.2 · 凭据失效与候选跟随的集成用例

## 变更摘要

- 只新增一个文件：`packages/dsh-cost-panel/tests/routes/state-credential-follow.spec.tsx`（348 行 / 2 例，`// @vitest-environment jsdom`）；`src/**`、`tasks.md`、既有用例零改动，无提交。
- 与 16.2 的 I1/I2 的分工：那两张票由调用方注入读数；本票把**真取数链路**接进来——`createScheduler().refreshNow()` 一轮，凭据失效时 `registry.fetchBalance` 因 key 为空返回 `no-credentials`（零网络），`/state` 的 `getInstanceQuota` 读调度器缓存。
- E1（host 三轮）：opencode-go 凭据可用 → 失效 → 恢复；openrouter 始终无凭据、从未成功，用它给出「不带窗口的 no-credentials」读数。
  - 「不判损坏」落在响应字段：失效轮与恢复轮 `instances[].broken === false`（L270–271、L289）；
  - 「离开候选表」：失效轮 `providerCandidates === []`、`providerUnavailable` 两条 `no-credentials`（L251–257）；
  - 「回到候选表」：恢复轮 `providerCandidates.map(providerId) === ['opencode-go']`（L287）；
  - 「仍发取数请求」：失效轮 `countOf('opencode-go')` 由 1 → 2（L261），读数转 `status: 'no-credentials'` 并保留上次成功窗口（L272–275）；
  - 「一次组装只触发一次发现」：`oneShotDiscovery` 二次取用即抛错 → `/state` 500 → 用例翻面；三轮各断言 `calls === 1`（L240、L262、L285）。
- E2（client，同一份回包）：`instanceReadingOf` 是生产 `quotaOf` 的唯一实现；额度条与详情对 inst-b 都写「未配置凭据」，inst-a 保留的旧窗口一律落破折号（不出 `80%`、不出 `0`）。

## 判别力自证

三处变异各自只改 `src/routes/state.ts` 一处，跑单文件后**全部变红**，随后 `git checkout -- packages/dsh-cost-panel/src/routes/state.ts` 还原；还原后 `git status --porcelain packages/dsh-cost-panel/src | wc -l` = 0。

1. **凭据失效判损坏**：`buildInstanceState(..., !isInstanceDiscovered(...) || credentialStates.get(instance.sourceProviderId)?.configured !== true)`。
   红：E1 `expected true to be false`（`instances[].broken` 断言，L270）；E2 详情段读成损坏说明「关联的 provider 已从 DSH 移除…」而不是「未配置凭据」。
2. **候选表不跟随**：`buildProviderCandidates` 的 `.filter((providerId) => credentials.get(providerId)?.configured === true)` 改成 `.filter(() => true)`。
   红：E1 `expected [ 'opencode-go', 'openrouter' ] to deeply equal [ 'opencode-go' ]`（L241 候选表断言）。
3. **二次发现**：在 `const active = deps.getActive()` 之后插入 `const secondDiscovery = deps.getActive()`。
   红：E1/E2 双双红（`oneShotDiscovery` 第二次取用抛错 → `/state` 兜底 500 → `getState` 抛「/state 返回 500」），证明「同源 / 每组装一次发现」的探针不是空转。

## 证据明细

- 门禁：`pnpm -C packages/dsh-cost-panel test` RC=0（61 文件 / 1383 例，基线 60/1381 + 本票 1 文件 2 例）；`pnpm -r typecheck` RC=0、`grep -c 'error TS'` = 0；`pnpm fmt:check` RC=0；`git status --porcelain -uall | grep -c '^ M packages/dsh-cost-panel/src'` = 0。
- 覆盖映射（tasks.md 第 426–432 行三条）：
  - 凭据失效 → 离开候选表 / 进说明行 / 不判损坏 / 仍取数并转无数据态：E1 L251–275；
  - 凭据恢复 → 回候选表、读数恢复 `ok` + `fetchedAt === T0`：E1 L284–293；
  - 一次组装一次发现、三处同源：`oneShotDiscovery` + E1 L240/L262/L285 + `activeHarnessRoutes` 断言（L278）；
  - 额度条与详情写原因（`no-credentials` 档）：E2 L299–347。
- 工作区：仅新增 `tests/routes/state-credential-follow.spec.tsx` 与本票据的 `task-back/impl-20.2.md` / `impl-20.2-progress.md`；前置遗留的未跟踪 `task-back/handoff-pause.md` 未触碰。
