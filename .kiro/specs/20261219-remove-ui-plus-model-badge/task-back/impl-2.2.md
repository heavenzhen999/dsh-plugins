---
STATUS: READY_FOR_REVIEW
TASK: 2.2 设置字段表、设置卡与字典单字段收口
RC: 0
EVIDENCE: task-back/impl-2.2.log (GREEN: 5 files / 53 tests passed, RC=0), task-back/red-2.2.log (RED: 5 files / 13 failed, 40 passed, RC=1)
---

## 变更摘要

- `ui-plus-fields.ts`：删 `MODEL_BADGE_OPTIONS` 与 `modelBadge` 行，字段表只剩 `enabled` 一项（`boolean`）。
- `ui-plus-settings-card.tsx`：渲染行收为单布尔行（`BooleanRowSpec`），删下拉分支与 `ModelBadgeMode` 依赖；保留 `draftSpecOf` 假态说明切换、恢复默认与 `setUiPlusStylesEnabled` 同步 effect，注释改单字段口径。
- `i18n/index.ts`：删 5 个 `modelBadge*` 键与 `badgeCopyDone` / `badgeCopyFailed` 的键和 zh / en 文案，键集余 7 项。
- 五个测试文件改写为单字段口径：字段表恰一项、卡面恰一行且无 `select`、zh/en 键集一致且不含已删键，保留默认 / 恢复默认 / 假态说明 / 样式同步断言。

## 证据明细

- RED（先测试后实现）：`task-back/red-2.2.log` — `RC=1`，`Test Files 5 failed (5)`、`Tests 13 failed | 40 passed (53)`；失败项集中在「字段表恰一项」「unique boolean 形态」「卡面一行 / 无 select」「KEY 与字典不含已删键」四类断言，证明断言先于实现存在。
- GREEN（验证命令）：`pnpm -C packages/dsh-ui-plus exec vitest run tests/client/settings tests/client/i18n --maxWorkers=1` → `RC=0`，`Test Files 5 passed (5)`、`Tests 53 passed (53)`（日志：`task-back/impl-2.2.log`）。
- 设置卡单行可观察证据：`tests/client/settings/ui-plus-settings-card.spec.tsx` 断言 `[data-settings-field-row]` 长度 1、`[data-settings-field-label]` 恰 `['启用侧栏样式修正']`、`select` 数量 0；`register-render.spec.ts` / `register.spec.ts` 在整页注册层级重复同一断言。
- 语言包可观察证据：`tests/client/i18n/locales.spec.ts` 断言 `KEY` 与 zh/en 两侧均不含 7 个已删键、zh 文案不含「模型徽章」、en 文案不匹配 `/model badge/i`，且 zh / en 键集一致、与 `KEY` 三向等集。
- 保留下来的既有语义断言：默认值（`CONFIG_DEFAULTS.enabled`）、恢复默认按钮常驻与禁用态、`draft === 'false'` 切 `enabledOffHint`、`<html>` 激活类只跟已保存取值。
- 边界核验：`git status` 仅 8 个在票面边界内的文件被修改（3 src + 5 tests），未触碰 `src/client/index.ts`、`src/client/badge/` 与其它文件。
- 中间态：`src/client/index.ts` 仍引用 `ModelBadgeMode` / `CONFIG_DEFAULTS.modelBadge`（类型检查必红），由任务 2.3 承接；本票验证命令不覆盖 `tests/smoke.spec.ts` 与包级 typecheck。
