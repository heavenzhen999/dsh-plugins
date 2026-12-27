---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/logs/impl-3.1.log
---

## 变更摘要

- 卡面改吃共享卡面：`UiPlusSettingsCard(props: ConfigCardProps)`，按 `UIPLUS_FIELDS` 逐行渲染 `SettingsFieldRow`（首行下拉三值、末行布尔开关），删座位包装 props 面（`scope`）与卡头 / 版本行（`SettingsCardShell` / `pluginDisplayName` / `PLUGIN_VERSION`）。
- 草稿动作：布尔行 `onEdit` 把 `'true' | 'false'` 还原成布尔、下拉行原样交字符串，复位交 `actions.reset`；`disabled = !state.writable || state.saving`。
- 启用说明位按**该行草稿文本**选键：`'false'` 换成 `KEY.enabledOffHint`，否则用字段表常态键；只换交给字段行的规格对象，不改共享字段行。
- 样式表去留：`ui-plus-settings-card.module.css` 的两条规则（`.list` / `.segmented`）只服务已删的旧卡壳（`<ul>` + `SettingRow` + `SegmentedControl`），整份删除，卡内零 `className`。
- 样式开关承接保留：`<html>` 激活类仍只跟已保存 `state.value.enabled` 走（`setUiPlusStylesEnabled` 幂等调用），保存后才生效。

## 证据明细

- RED（实现之前）：`pnpm -C packages/dsh-ui-plus exec vitest run tests/client/components/settings/ui-plus-settings-card.spec.tsx --maxWorkers=1` → `RC=1`，13/13 failed（旧卡只认 `{scope}`，新用例拿不到字段行）；日志 `task-back/logs/impl-3.1-red.log`。
- GREEN（最小集，票面命令）：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → `RC=0`，`Test Files 14 passed`、`Tests 205 passed`；日志 `task-back/logs/impl-3.1.log`。
- typecheck：`pnpm -C packages/dsh-ui-plus typecheck` → `RC=0`；日志 `task-back/logs/impl-3.1-typecheck.log`。
- 用例覆盖（`tests/client/components/settings/ui-plus-settings-card.spec.tsx`，13 条）：两行齐出且行数 = 字段表可编辑项数、下拉三选项取值/文案逐字取表、开关默认开；两行各一枚常驻「恢复默认」且默认值下禁用；说明位常态 / 假态按草稿切换（含「已保存为假、草稿为真仍用常态句」的反向断言）；布尔 `onEdit` 交布尔、下拉交字符串、复位不调 `edit`、`save` 恒 0 次；`!writable || saving` 两路禁用；卡内无卡头 / 版本位 / 保存键 / 「已覆盖」「已更新」类文案（按钮计数 = 行数 + 1）；样式只跟已保存取值。
- 替身面：本包 vitest 替身 `tests/stubs/ui-primitives.ts` 原先未镜像宿主 `Button`（共享字段行的复位按钮要用），本次按复审要求纳入文件面并在替身里补上（见「复核整改」）。

## 复核整改

- 按复审要求把 `Button` 上提到本包替身：`tests/stubs/ui-primitives.ts` 增加 `ButtonProps` / `Button`（形制照 `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts` 的同名替身：`button[type=button]` + 原生属性直通，`variant` / `size` 只做视觉档位、不落 DOM 属性，接口扩展 `ButtonHTMLAttributes<HTMLButtonElement>`），文件头「只镜像共享包 client 半区实际值 import 的面」清单补 `Button`。
- 删除 `ui-plus-settings-card.spec.tsx` 里的整段 `vi.mock('@deepseek-ai/dsh-client-ui-primitives', …)` 及其上方解释注释；用例断言口径不变（复位按钮仍按 `[data-settings-reset]` 找、禁用态与文案逐字断言原样）。
- 文件面说明：`tests/stubs/ui-primitives.ts` 不在原票文件面，本次按复审要求纳入；`src/client/components/settings/register.ts`、`src/client/index.ts`、`src/client/components/settings/ui-plus-fields.ts` 未触碰。
- 新读数：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → `RC=0`，`Test Files 14 passed`、`Tests 205 passed`（`task-back/logs/impl-3.1.log`）；`pnpm -C packages/dsh-ui-plus typecheck` → `RC=0`（`task-back/logs/impl-3.1-typecheck.log`）。
