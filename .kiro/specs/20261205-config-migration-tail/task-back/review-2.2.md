---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/logs/impl-2.2.log
---

## 变更摘要

- 边界：`git status` 仅 `M packages/dsh-prompt-hub/src/client/i18n/index.ts` + 新建 `src/client/components/settings/fields.ts`、`tests/client/components/settings/fields.spec.ts`，全在票面声明的 `PROMPT_HUB_FIELDS, prompt-hub i18n` 面内；`register.ts`、卡面与 shared 未被触碰（留给 3.2）。
- 默认值单一来源：`defaultValue: CONFIG_DEFAULTS.promptButtonEnabled`，用例同时断言 `defaults` 等于 `CONFIG_DEFAULTS` 与字面量 `{ promptButtonEnabled: true }`，`Object.keys(CONFIG_DEFAULTS)` 只有该键 → 字段名逐字一致。
- 取词键：规格对象键集合被用例钉死为 `defaultValue/field/hintKey/kind/labelKey`，无成品文案；两键在 `KEY`、`zh`、`en` 三处齐全且非空（`KEY.settingsRowPromptButton` 复用既有标签、新增 `KEY.settingsHintPromptButton`）。
- RED→GREEN：`task-back/logs/impl-2.2-red.log` 为 `Cannot find module .../settings/fields.ts` 失败（1 failed / 20 passed），GREEN 为 21 files / 544 tests passed，typecheck RC=0。
- 与 design §PromptHubFields（单条布尔、字段表驱动）与需求 2.2 / 2.5 一致。

## 证据明细

- FINDINGS
  1. FYI：hint 文案为本票自拟；需求 2.5 只要求「能在 zh / en 两侧查到」，design 未规定 prompt-hub 的逐字文案（假态「工具未注册给模型」文案属 ui-plus 的需求 3），不阻断。
  2. Suggestion：`PROMPT_BUTTON_FIELD` 的 `hintKey` 注释写「本页没有假态分支」，与后续 3.2 票的卡面渲染无冲突，但复核 3.2 时须确认卡面确实只取这一条 hintKey。
- SUMMARY：字段表、字典键与用例三者闭合，默认值未写第二份字面量，边界未溢出，放行。
