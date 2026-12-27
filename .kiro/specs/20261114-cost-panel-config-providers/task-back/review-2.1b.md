---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1b.log
---

## 结论摘要

- I10 已恢复判别力：用例为「合法非空 ref `DEEPSEEK_API_KEY` + 三条缝全返回 null + `config.providers.deepseek.apiKey` 埋哨兵 `sk-should-never-be-used-0123456789`」（`tests/behaviors/credentials-instance.spec.ts:228-249`），链真的走到「三级都没命中」出口，不再是空 ref 早返回那种恒真断言。
- 注入变异复现成功：在 `resolveInstanceCredential` 解析失败处经 `(deps as any).config?.()?.providers?.[sourceProviderId]?.apiKey` 回落，单文件跑 `MUT1_RC=1`，`AssertionError: expected 'explicit-key' to be 'none'`，恰为唯一转红项（1 failed | 14 passed）；两轮变异后 `src/behaviors/credentials.ts` 指纹回到基线 `643210cb`，`deps as any` 计数 0，`git diff --stat HEAD -- src` 无新增行。
- I15 编译钉子有效：给 `CredentialSourceDeps` 追加 `& { config?: () => Config }` 后 `MUT2_TC_RC=2`（`credentials-instance.spec.ts(345,11): error TS2322: Type 'true' is not assignable to type 'never'`）。
- 断言未削弱：I10 同时断 `source==='none'` / `configured===false` / `value===null` / `value!==哨兵` / `config` 零调用（`:243-248`），比「只是形状」更强；I1–I14 既有 14 条全在，总数 15。
- 还原态复跑：TC_RC=0 / TEST_RC=0（33 文件 914 用例）/ BUILD_RC=0，与控制器报数一致。
- Suggestion（非阻塞）：I15 只钉「类型别名不含 config」这一层；实测只把 `resolveInstanceCredential` 的 deps 形参扩面为 `& { config?: () => Config }` 时 typecheck 仍 `RC=0`。该注入路径由 I10 的运行时断言兜住（回落生效则 config 被调用且 value 变哨兵，必红），两条合起来才封住；I15 的用例名与注释（`:337`）自述范围即「给 `CredentialSourceDeps` 补 config」，未过度声称，故不构成驳回。

## 证据明细

- 验项 1（I10 判别力）：注入写回原样还原，还原证明见 `task-back/review-2.1b.log` §1、§3。
- 验项 2（I15 转红）：`task-back/review-2.1b.log` §2 与 §2b（边界补充）。
- 验项 3（未削弱断言）：断言行号 `credentials-instance.spec.ts:243-248`；用例总数 15 条（I1–I15）。
- 源码锚点：`src/behaviors/credentials.ts:429`（实例入口 runChain 调用）、`:324-327`（`CredentialSourceDeps` 别名）。
