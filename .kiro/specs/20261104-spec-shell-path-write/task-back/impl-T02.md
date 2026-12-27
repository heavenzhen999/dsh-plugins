---
STATUS: READY_FOR_REVIEW
TASK: T02
RC: 0
EVIDENCE: ../../../logs/impl-T02-test.log
---

## 变更摘要
1. `settings-card-shell.tsx` 新增模块级纯函数：`PATH_SEP`（NUL）、`pathKey`、`normalizeTarget`、`leafOf`、`isDifferentLeaf`、`uniqueKeys`、`PathWriterFace`、`pickWriter`。
2. `pickWriter` 四级：单段 `set` → `mutate` → `write` → `undefined`；`set` 缺席时直接返回 `undefined`、不回落（保住 `:277`）。
3. 新增唯一结算核 `runOps`（`useCallback([mark, scope])`）：空路径过滤 → 空批 return → 同值过滤 → `pathKey` 保序去重 → 逐键 `+1` + `saving` → 一次发写 → 单 `settleAll`。
4. 结算判据按 D7 收紧为 `accepted === true`；`false` / `undefined` / `void` / reject / 无通道一律 `error`，reject 就地消化。
5. `commit(field, value)` 签名与调用点一字不改，收窄为「1 条单段 `set` op → `runOps`」，最终仍以 `scope.set(field, next)` 全等参数发写。
6. `statusOf` 改为 `marks[pathKey(normalizeTarget(field))]`（单段结果与旧键逐字相同，行为零变化）。
7. 改写 `:41-47` 两处自述注释为真实约束（只有 `true` 成功；单段走 `set`，其余 `mutate` → `write` → `error`）。
8. **用例 mock 偏离票面（如实呈报）**：实测 RED 只有 2 条，故只补 2 处 `onSet: async () => true` —— `:236` 与 `:301`；票面点名的 `:313`（只断言 `set` 调用次数，不断言状态）与 `:325`（自带 `resolve(true)`，且同一对象字面量已有 `onSet`）**不需要且不可能**再补。design D7 的「转红 4 条」表同样不准。

## 证据明细
- RED：`logs/impl-T02-red.log`，RC=1，`Tests 2 failed | 130 passed (132)`，失败用例 = `行内反馈 > 成功：statusOf 变 saved，2 秒后自动回 idle`（`:236`）、`行内反馈 > 按字段隔离：只有被写的行变状态，另一行保持 idle`（`:301`）。
- GREEN：`logs/impl-T02-test.log`，RC=0，`Tests 132 passed (132)`，本 spec 文件 17/17 全绿。
- typecheck：`logs/impl-T02-typecheck.log`，RC=0。
- 键分隔符实测：`pathKey(['a.b']) !== pathKey(['a','b'])` = true；`pathKey(['x']) === 'x'` = true；3 段得 `providers\u0000alpha\u0000warnThreshold`。
- 最敏感三条：`:207`（`set` 1 次且收到 `('a', 2)`）、`:217`（同值 `set` 零调用）、`:277`（无 `set` → `error`）均通过。
- `git diff` 用例文件只含 2 处 `onSet` 新增（2 insertions / 2 deletions，无其它行）；改动文件仅 `settings-card-shell.tsx` 与本 spec 用例文件。
