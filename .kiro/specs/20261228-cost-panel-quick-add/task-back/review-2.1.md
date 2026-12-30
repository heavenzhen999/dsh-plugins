---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## FINDINGS

1. **[Suggestion] `tests/client/behaviors/api.spec.ts`「且只带这三项」不守护任何东西。** 输入行由 `suggestionRow()` 构造，键集恒为三项；实现是 `.filter()` 不重建字段，即便 host 下发了额外键该断言仍绿。若要守护 `design.md:337`「只输出 `providerId` / `label` / `kind`」，须喂一条 `suggestionRow({ address: '…' })` 并断言额外键不出现；否则删掉该句，避免留「已覆盖」的假信号。非阻塞：客户端段落（`design.md:351`）只要求逐项校验，未要求重建字段，`providerCandidates` / `providerUnavailable` 亦为同一 `filter` 透传口径。

2. **[FYI] 设计偏差判定：可接受。** `design.md:145/365` 写 `domain.ts` 的 `StateView` 增必填字段；实现把必填落在 `CostPanelState.quickAddSuggestions`，`StateView` 仅继承 `StateResponse` 的可选键。理由成立且已被日志证伪过替代方案：收紧 `StateView` 会让 `src/host/routes/state.ts:220` 与 `tests/client/components/settings/route-panel.spec.tsx:697` 报 TS2741 / TS2322（`impl-2.1.log:394-395`），二者都在 `_Boundary: Shared Protocol, ApiClient, Store_` 之外。行为等价：`normalizeStateView` 出口恒定含该键且为数组，`CostPanelState` 上必填，下游（2.4 弹窗）读到的恒是数组；偏差已在 `impl-2.1.md` CONCERNS ① 与 `store.ts:183` 注释明写，非静默替换。

3. **[Suggestion] 让 `design.md:145` 与实现对齐的承接点留给 2.5。** 待 StateRoute 在 `state.ts` 真正下发该字段后，应收紧 `StateView` 为必填并删掉 `store.ts:184` 的 `?? []`；或由控制器就地修订 design 该行。本任务无权改 design，也不该为对齐设计去改 host 路由与路由测试。

4. **[FYI] `store.ts:184` 的 `?? []` 运行时不可达**（`normalizeStateView` 已保证数组），实为类型面兜底；注释已如实写明「只兜注入替身 / 旧 host 的类型面」，非缺陷。

5. **[FYI] 冻结只到数组层**：`freezeState` 冻结副本数组，行对象与下发载荷同一引用。与 `providerCandidates` / `providerUnavailable` 既有策略一致，非本任务新增缺陷，故不要求改。

6. **[FYI] 谓词取值口径**：`isChannelId` 为「任意非空字符串」，空格串可通过；与 `values.ts:30-33`「通道不限预置五家」的既有口径一致，符合任务判据「空/非串丢弃」，不判缺陷。`isPanelProviderId` 对应 `ConfigProviderKind = ReadingSchemeId`（`domain.ts:21-24,167`），谓词与类型闭集严格同源。

## REMEDIATION

无强制整改项。以下两处可在后续任务顺带处理，不阻塞本任务：

- 把第 1 条的键集断言改成真正可失败的形态（喂带额外键的行），或删除该断言与「只带这三项」的措辞。
- 2.5 落地 host 下发后收紧 `StateView` 并移除第 4 条的兜底，同步 `design.md:145/365`。

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test --maxWorkers=1` RC=0，87 files / 2012 tests）
  - TBD/TODO grep: CLEAN（5 个改动文件 0 匹配，含 TBD/TODO/FIXME/HACK/XXX）
  - Secrets grep: CLEAN（diff 内无密钥/凭据字面量）
  - Static checks: PASS（`typecheck` RC=0；`oxlint` 0 warnings / 0 errors，140 rules；`oxfmt --check` RC=0）
  - Boundary: WITHIN（`protocol.ts`、`behaviors/api.ts`、`behaviors/store.ts`、两份 spec；`domain.ts` 零改动。`tasks.md` 的 `_Blocked` 删除与 Implementation Notes 追加为控制器所为，与实现者回执一致，且 2.1 勾选状态未被改动）
  - Boundary audit: CLEAN（无 host 侧逻辑上推到 client，未把 2.3 的匹配规则或 2.5 的路由组装偷带进来；未新增轮询、未新增依赖）
  - RED phase: VERIFIED（`impl-2.1.log:1-268` RED 段 23:04:09，`Test Files 2 failed / Tests 9 failed | 47 passed`；`store.spec.ts` mtime 23:04:03 早于源改动 23:06:32，时序与「先红后绿」一致；其中既有用例 `getState 返回 StateView 原样` 因夹具先带新键而红，属新字段缺失导致，回执已披露）
- FINDINGS: 见上（2 条 Suggestion / 4 条 FYI，无 Critical / Important）
- REMEDIATION: 无强制项
- SUMMARY: 协议字段、归一谓词、状态搬运与测试均落在 `_Boundary` 内且与 design 的 Client/Contracts 各段一致，`StateView` 必填的偏差属边界内等价替代并已披露，判通过。
