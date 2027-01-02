---
STATUS: READY_FOR_REVIEW
TASK: 7.2
RC: 0
---

## 变更摘要

- `packages/dsh-plugin-shared/README.md` / `README.en.md`：槽名常量表计数 12→13，列表加入 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`；导出使用方表新增该常量 → `dsh-prompt-hub`；消费文件明细加入 prompt-hub 的 `clip-selection-action.ts`、`register.ts`、对应测试及 shared 契约测试。
- `docs/projects/internal-contracts/plugin-shared.md`：槽名常量计数 12→13；`dsh-prompt-hub` 消费清单加入 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`。
- 复评整改：同步共享包现行限制文档 `docs/limits/plugin-shared.md` 的官方槽名计数为十三条、补入 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`、更正零消费方清单（仅 `CONVERSATION_CHAT_NODE_SLOT` / `CONVERSATION_VIEW_SLOT`）与钉值条数为十三条。

## 验证

- `pnpm check:pkg`：RC=0（25 项通过，`R-PKG-SHARED-USAGE` 覆盖新常量）。
- `pnpm check:all`：RC=0，15/15 项通过。
- 共享包全部现行文档（中英文 README、内部契约、`docs/limits/plugin-shared.md`）核验计数一致为 13，无过期「十二条」/「12 条」计数与旧消费方结论。
