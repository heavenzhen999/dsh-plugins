---
STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.log
---

## 变更摘要

- `slot-names.ts`：新增 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = 'conversation.chat.selection-actions' as const`；模块头「12 条」→「13 条」。既有 12 条常量声明零删改。
- `client/index.ts`：槽名再导出块新增该常量（按名字母序插入），导出面注释「12 条」→「13 条」。
- `slot-names.spec.ts`：新增取值钉值用例；唯一性用例集与「只导出 N 条」清单由 12 扩到 13（标题与 `.toBe(N)` 同步）。
- `client-entry.spec.ts`：新增「经 client 入口导出引用选区动作槽名」用例；「client 入口只导出当前 N 条槽名常量」清单扩到 13。
- 未触碰 README / `docs/projects/internal-contracts/plugin-shared.md`（属任务 7.2 文档面），未改 `tasks.md`，未建提交。
- 测试与类型检查均绿：331 用例 / 22 文件全通过，`tsc --noEmit` RC=0。

## 证据明细

- RED（先写测试、实现缺位）：`pnpm -C packages/dsh-plugin-shared test` → RC=1，`Test Files 2 failed | 20 passed`，`Tests 4 failed | 327 passed`；失败项为 `slot-names.spec.ts > CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = conversation.chat.selection-actions`、`slot-names.spec.ts > 槽名模块只导出这 13 条常量`、`client-entry.spec.ts > 经 client 入口导出引用选区动作槽名`、`client-entry.spec.ts > client 入口只导出当前 13 条槽名常量`。
- GREEN（实现后同命令）：RC=0，`Test Files 22 passed (22)`，`Tests 331 passed (331)`。
- 类型检查：`pnpm -C packages/dsh-plugin-shared typecheck`（`tsc --noEmit`）RC=0。
- 完整命令输出：`task-back/impl-2.log`（23 行，含 RED 尾部、GREEN 尾部、typecheck 尾部与 `TEST_RC=0 TYPECHECK_RC=0`）。
- 断言规模核对：`slot-names.spec.ts` 取值钉值用例共 13 条（既有 12 + 新增 1）；唯一性用例断言 `Set` 大小 13；两处导出清单各 13 项，含 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`。
- 既有常量零删改：`git diff -U0 -- packages/dsh-plugin-shared` 的删除行仅计数字面量（`12 条`、`.toBe(12)`、两处 `it` 标题里的 12），无任一槽名常量声明被删或改值。
- 改动文件（4）：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`packages/dsh-plugin-shared/src/client/index.ts`、`packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`。
