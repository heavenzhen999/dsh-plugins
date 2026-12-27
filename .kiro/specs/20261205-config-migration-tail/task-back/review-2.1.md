---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/logs/impl-2.1.log
---

## 变更摘要

- 边界：改动仅 `src/client/components/settings/ui-plus-fields.ts`（新）、`src/client/i18n/index.ts`、`tests/client/components/settings/ui-plus-fields.spec.ts`（新），全在 `UIPLUS_FIELDS, ui-plus i18n` 面内；`register.ts`、卡面、shared 未触碰。
- 字段表：两项顺序 `modelBadge`（select 三值）→ `enabled`（boolean）；默认值逐项引用 `CONFIG_DEFAULTS` 且用例断言 `defaultValuesOfFieldTable()` 与该常量整体相等（第二份字面量不存在）。
- 三值：`MODEL_BADGE_OPTIONS` 以 `as const satisfies readonly { value: ModelBadgeMode; labelKey: UiPlusKey }[]` 编译期锁死；用例逐位比对 `['always','mainOnly','never']` 与三个既有选项键。
- 取词键：源码代码面（去注释）无中文，全部 `labelKey` / `hintKey` / `options[].labelKey` 在 zh / en 两侧 `Object.hasOwn` 命中；复位键与非法值键的键名、文案（`恢复默认` / `Restore default`、`取值不合法`）与 `dsh-cost-panel` 既有口径逐字一致。
- RED→GREEN：RED 为 `Cannot find module .../ui-plus-fields.ts`（`impl-2.1-red.log:54`），GREEN 为 14 files / 209 tests passed；typecheck 无输出（clean）。
- 票面「各补两键」与 design:162「常 / 假两态」不一致：本票落四键，常态说明键由需求 1.2「各自带说明」要求，非越界扩张。

## 证据明细

- FINDINGS
  1. Suggestion（已裁定接受，不改）：文件名为 `ui-plus-fields.ts`，design.md:268 写的是 `settings/fields.ts`。仓内两种命名并存（`figma-mcp-fields.ts` / `worktree-fields.ts` / `open-in-editor-fields.ts` 为前缀式，`fields.ts` 见 prompt-hub 与 open-design-mcp），本包 settings 目录模块较多，前缀式可辨；本裁定记录于此，后续票按实际路径取，design 该行属笔误口径、不据以建第二份文件。
  2. FYI：说明位文案「开启后修正侧栏展开态的几何与槽排布…」为本票自拟；需求 1.6 只要求两侧可查，无逐字约束。
  3. Suggestion：3.1 票接线时须按 design:290 的规则用**草稿文本**择 `enabledHint` / `enabledOffHint`，不得回读已保存取值。
- SUMMARY：字段表、默认值单一真源、三值联合类型锁定与四枚字典键均闭合，边界未溢出，放行。
