---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- **只改测试**：本轮仅动 `tests/behaviors/credentials-instance.spec.ts`；`src/**` 零 diff（sha256 与 `git diff --stat HEAD -- packages/dsh-cost-panel/src` 与整改前逐字相同，见 log）。
- 驳回点整改：原 I10 用**空 ref**，走 `:427` 早返回，`config` 结构上不可能被调用，断言恒真。改后的 I10 用**合法非空 ref**（`DEEPSEEK_API_KEY`）且缝对任何 ref 都返回 `undefined` —— 链真的走到「三级都没命中」出口，此时断言 `source==='none'`、`configured===false`、`value===null`、`value !== 哨兵串`、`config` 零调用五条，回落实现必然转红。
- 回落源做成可观测哨兵 `PROVIDER_FALLBACK_SENTINEL`，经 `as unknown as CredentialSourceDeps` 注入 `config`（模拟「有人把 config 渗进来」），并配 `resolve`/`config` 两个 spy。
- 另加编译期钉子 I15：`type ConfigKeptOutOfSourceDeps = 'config' extends keyof CredentialSourceDeps ? never : true`。依赖面一旦补上 `config`，该常量塌成 `never`、赋值 `true` 报 TS2322，`typecheck`/`build` 直接红。
- **变异验证 A（运行时，实做）**：在 `resolveInstanceCredential` 里注入「`source==='none'` 时回落 `config().providers[sourceProviderId].apiKey`」→ 单文件 `1 failed | 14 passed`，I10 报 `expected 'explicit-key' to be 'none'`，RC=1。还原后单文件 `15 passed`，RC=0。
- **变异验证 B（类型，实做）**：给 `CredentialSourceDeps` 的 `Pick` 补 `'config'` → `typecheck` RC=2，钉子 I15 报 `TS2322: Type 'true' is not assignable to type 'never'`。还原后 `typecheck` RC=0。
- 顺手采纳评审 Suggestion 5：把「四个缝」措辞修正为「三条缝」（实例级依赖面只有 credentials / settings / amrProfile）。
- 未改 tasks.md，未提交；既有 `credentials.spec.ts` / `credential-chain.spec.ts` 未改、原样全绿。

## 证据明细

- 验收（全 RC=0）：`TC_RC=0` / `TEST_RC=0`（33 文件 **914** 用例，较首轮 +1）/ `BUILD_RC=0` / `LINT_RC=0` / `FMT_RC=0`。
- 变异 A 日志行：`× I10 合法 ref 未命中 → no-credentials，且不回落 provider 级 apiKey（明示降级）` + `AssertionError: expected 'explicit-key' to be 'none'` + `Tests 1 failed | 14 passed (15)`，MUT_RC=1。
- 变异 B 日志行：`tests/behaviors/credentials-instance.spec.ts(345,11): error TS2322: Type 'true' is not assignable to type 'never'.`，MUT_TC_RC=2；另 3 处 TS2741 为依赖面新增必填属性的连带报错。
- src 零变更三证：`SRC_IDENTICAL`（sha256 `2bc918d6…453a` 整改前后相同）、`DIFFSTAT_IDENTICAL`、`NO_MUTATION_LEFT`（源码无 `MUTATION` 残留）。
- 日志：`task-back/impl-2.1.log`（首轮 RED/GREEN/验收 + 本轮整改的 A/B 两路变异与还原证据）。
