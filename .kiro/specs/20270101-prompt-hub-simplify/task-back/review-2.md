---
STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.log
---

## 变更摘要

- VERDICT：APPROVED（独立复跑验证：`pnpm -C packages/dsh-plugin-shared test` → 22 文件 / 331 用例、RC=0；`typecheck` RC=0；四文件 oxlint RC=0）。
- 改动面 4 文件，与任务边界 `SlotNames_` 完全一致：`src/client/contracts/slot-names.ts`（新增常量 + 头注释 12→13）、`src/client/index.ts`（导出面新增常量 + 注释 12→13）、`tests/client/contracts/slot-names.spec.ts`、`tests/client/contracts/client-entry.spec.ts`。
- 取值、唯一性、导出三项断言齐备；既有 12 条常量声明与钉值用例零删改，`git diff -U0` 的删除行只有计数字面量与两处 `it` 标题里的 12。
- 未越界：未触碰 README / `docs/projects/internal-contracts/plugin-shared.md`（任务 7.2 承接）、未改 `tasks.md`、未建提交。
- 三条非阻塞发现（证据格式与提交流程，不影响实现正确性）见证据明细。

## 证据明细

### 1. 真实 diff 核对（`git diff`，工作区未暂存，无提交）

| 文件 | 改动 |
| --- | --- |
| `slot-names.ts` | 头注释「12 条常量」→「13 条」；第 28–29 行新增 `export const CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions' as const`，紧邻 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`；文件实际 `export const` 计数 = 13，仍零 import |
| `client/index.ts` | 导出面注释「12 条」→「13 条」；槽名再导出块在 `CONVERSATION_CHAT_NODE_SLOT` 与 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 之间按字母序插入新常量；`package.json` 的 `./client` 子路径指向该文件，公开导出生效 |
| `slot-names.spec.ts` | 新增取值钉值用例；「13 个槽名两两不同」集合补一项且 `.toBe(12)`→`.toBe(13)`；「槽名模块只导出这 13 条常量」清单补一项 |
| `client-entry.spec.ts` | 新增「经 client 入口导出引用选区动作槽名」用例；「client 入口只导出当前 13 条槽名常量」清单补一项（两侧均 `.sort()`） |

机械计数：两处清单各 13 项；`slot-names.spec.ts` 的 `_SLOT',` 命中 13（单文件上限，与常量数一致）。全仓已无 `12 条` / `toBe(12)` / `12 个槽名` 残留于 `packages/dsh-plugin-shared/{src,tests}`。

### 2. 规格一致性

- 任务 2 原文（`tasks.md:10-15`）三条要求逐条命中：常量与取值一致、文件头与导出面计数 12→13、client 入口公开导出；测试侧取值/唯一性/导出断言齐备且既有 12 条断言保持。
- 需求 7.1（登记于唯一槽名表并公开导出）、7.3（既有常量取值与导出不变）满足；需求 7.2 的文档计数由任务 7.2 承接，不在本边界内。
- design.md `File Structure Plan`（`:145-147`）与 `Components and Interfaces > SlotNames`（`:477-487`）规定的结构、命名、注释计数与测试面与本实现逐项一致，无静默替换。

### 3. 机械检查

- 回归安全：独立复跑 `pnpm -C packages/dsh-plugin-shared test` → `Test Files 22 passed (22)` / `Tests 331 passed (331)`，`TEST_RC=0`；`typecheck`（`tsc --noEmit`）`TYPECHECK_RC=0`（与 `impl-2.log` 的 GREEN 段一致，且日志 mtime 晚于全部源码改动，证据新鲜）。
- 占位标记：四文件 `TBD|TODO|FIXME|HACK|XXX` 零命中。
- 密钥：纯常量与断言，无凭据模式。
- 静态检查：`oxlint --config .oxlintrc.json --deny-warnings` 仅对这四文件 → `LINT_RC=0`。
- 边界：改动文件全部落在 `SlotNames_`；无新增依赖方向、无隐藏耦合（新增导出为纯增量，其它消费包不受影响）。
- RED 证据：`impl-2.log` 的 RED 段保留 `client-entry.spec.ts` 的 `expected undefined to be 'conversation.chat.selection-actions'`，实现缺位时钉值/清单断言必红，属有效 RED。

### 4. 非阻塞发现

1. **Suggestion｜证据格式**：`impl-2.log` 的 RED 段只有一个失败块，缺 `impl-2.md` 引用的汇总行（`Test Files 2 failed | 20 passed` / `Tests 4 failed | 327 passed`）；`impl-2.md` 又逐条写了 4 个失败用例名，超出 `task-back.md`「`## 证据明细` 只写 RC、失败条数与 `.log` 路径」的口径。结论不受影响（同一条 RED 事实成立），后续按口径收敛即可。
2. **FYI｜提交流程**：四个改动文件与未跟踪的 `impl-2.md` 均未提交。按 `task-back.md`「impl/review `.md` 与代码同次提交」，这是控制器步骤 e 的动作，不在实现者边界内。
3. **FYI｜文档面**：`packages/dsh-plugin-shared/README.md` / `README.en.md` 与 `docs/projects/internal-contracts/plugin-shared.md` 的 12→13 计数与使用方清单仍是旧值，按 `tasks.md:87-93` 由任务 7.2 收口，本任务不计缺陷。
