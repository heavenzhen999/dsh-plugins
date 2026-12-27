---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/logs/impl-3.2.log
---

## 变更摘要

- 卡改吃共享卡面 `ConfigCardProps`：按字段表 `PROMPT_HUB_FIELDS` 逐位渲染一行 `SettingsFieldRow`（布尔），`SettingsCardShell` 整壳移除，卡头 / 版本行 / 保存键随之消失。
- 开关 `onEdit` 把控件交回的 `'true' | 'false'` 还原成布尔再交 `actions.edit`；复位交 `actions.reset`；`disabled = !state.writable || state.saving`。
- 新增两枚取词键 `settings.resetDefault`（恢复默认）/ `settings.invalidValue`（取值不合法），`zh` / `en` 同步补齐；行内文案由 `booleanOnlyFieldRowLabels` 装配。
- 删自有样式表 `prompt-hub-settings-card.module.css`：只剩旧壳布局 `.list`，无卡内自有声明，无新增字段类。
- 用例重写为 7 项行为断言（单行 + 常驻复位、无卡头/保存键/徽章、字典取词、交布尔草稿、复位交 reset、两条禁用判据），先 RED 后 GREEN。
- 边界外必要改动 1 处：`tests/stubs/ui-primitives.ts` 补 `Button` 替身——共享字段行的复位按钮经它渲染，缺导出会让整行渲染报 `Element type is invalid`。
- 包测试 RC=0（21 文件 / 553 项全绿）；`typecheck` RC=2，唯一错误在 `src/client/components/settings/register.ts:70`（旧座位仍透传 `t` / `scope`），按票面归属由 4.2 承接，本票未越界。

## 证据明细

**RED（写测试、实现之前）**：`pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1` → `RC=1`，
`Tests 7 failed | 538 passed (545)`，失败全在 `tests/client/components/settings/prompt-hub-settings-card.spec.tsx`；
首条：`只渲染一行：一个开关行 + 一枚常驻「恢复默认」` → `AssertionError: expected [] to have a length of 1 but got +0`
（旧卡没有 `scope` 即整卡返回 `null`，故新用例全红）。原始输出：`task-back/logs/impl-3.2-red.log`。

**GREEN**：同命令 → `RC=0`，`Test Files 21 passed (21)`，`Tests 553 passed (553)`。原始输出：`task-back/logs/impl-3.2.log`。

**typecheck**：`pnpm -C packages/dsh-prompt-hub typecheck` → `RC=2`，唯一一条：
`src/client/components/settings/register.ts(70,5): error TS2769 … Type '((key: string) => string) | undefined' is not assignable to type 'ConfigPageTranslate'`
（4.2 票 `Depends: 3.2`，同一文件改走 `registerBundleConfigPage` 后自消）。原始输出：`task-back/logs/impl-3.2-typecheck.log`。

**改动文件面**：

- `packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.tsx`（重写：单行字段表驱动）
- `packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.module.css`（删除）
- `packages/dsh-prompt-hub/src/client/i18n/index.ts`（+2 键 × KEY/zh/en 三处）
- `packages/dsh-prompt-hub/tests/client/components/settings/prompt-hub-settings-card.spec.tsx`（重写，7 项）
- `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`（边界外：补 `Button` 替身）

**可观察完成核对**（均有用例守护）：一行开关（`[data-settings-field-row]` = 1、`[role=switch]` = 1）＋常驻
`[data-settings-reset]` 文案逐字 `zh[KEY.settingsResetDefault]` =「恢复默认」；无 `button[aria-expanded]` 卡头、
无 `[aria-haspopup]`、文本不含「保存 / 已覆盖 / 已更新」；标签与说明分别等于
`zh[KEY.settingsRowPromptButton]` / `zh[KEY.settingsHintPromptButton]`。

**未触碰**：`register.ts`、`src/client/index.ts`、`packages/dsh-plugin-shared/**`、其它包、`tasks.md`；无提交、无 `git add`。
