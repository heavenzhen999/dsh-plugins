---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/logs/impl-3.2.log, task-back/logs/impl-3.2-typecheck.log
---

## 审查结论

卡面改写符合票面与共享契约，放行。

- **props 面**：`PromptHubSettingsCard({ state, actions, t }: ConfigCardProps)`，不再解构 `{ t, scope }`、不再包 `SettingsCardShell`；`register.ts`（4.2 承接）未触碰。
- **单行字段**：`ROWS = PROMPT_HUB_FIELDS.filter(带 field)` 逐位映射成 `SettingsFieldRow`，卡内不另抄字段清单；`spec` / `value`（已保存）/ `text`（草稿）/ `invalid` 四项按契约各就各位，没把草稿塞进 `value`。
- **草稿动作**：布尔行 `onEdit` 把 `'true' | 'false'` 还原成布尔再交 `actions.edit`（链路核对：卡交布尔 → `cardActionsOf` 的 `draftTextOf` 转回文本 → 宿主模型，`String(false)` 得 `'false'`，无失真）；复位只交 `actions.reset`；卡内无 `actions.save`。
- **禁用判据**：`!state.writable || state.saving`，控件与复位一并禁用（用例两条分别钉住）。
- **文案**：标签 / 说明走字段表 `labelKey` / `hintKey`（2.2 已核），复位与非法值走新加 `KEY.settingsResetDefault` / `settingsInvalidValue`，`KEY` / `zh` / `en` 三处齐全；行内文案由 `booleanOnlyFieldRowLabels` 给空串，未为不可达分支新造词条。
- **不渲染**：卡头、版本行、保存键、覆盖徽章均无节点；用例先证明"卡确实渲染了"（行数 = 1）再断言"没有卡头"，避免了空渲染假阳性。
- **样式表**：`prompt-hub-settings-card.module.css` 删除——复核确认其内容只剩旧壳布局 `.list`，无卡内自有声明需承接。

## 复跑读数（本审查实测，非转述）

- `pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1` → `RC=0`，`Test Files 21 passed (21)` / `Tests 553 passed (553)`。
- `pnpm -C packages/dsh-prompt-hub typecheck` → `RC=2`，**唯一一条** `src/client/components/settings/register.ts(70,5) TS2769`：旧座位仍在 `h(PromptHubSettingsCard, { t, scope })`。

## 发现

1. **typecheck 红属票内既定中间态，不阻断**：该错误由本票的 props 面改造引起，但落点在 4.2 的边界（4.2 票面明写「删座位包装」，`Depends: 3.2`）。中间任务把包级 typecheck 留红、由承接票消红，符合本 spec 的分票口径（`docs/规范维护.md` 第 6.4 节）。**4.2 验收条件**：改完这条必须消失。
2. **边界外改动（替身补 `Button`）接受**：`tests/stubs/ui-primitives.ts` 补 `Button` 属必要前置——共享字段行的复位按钮经宿主 `Button` 渲染，替身缺该导出会让整行 `Element type is invalid`。补法（`button[type=button]` + 原生属性直通、`variant` / `size` 不落 DOM）与 `dsh-git-worktree` / `dsh-plugin-shared` 既有替身同形，文件头镜像清单已同步。**同波 3.1 采用了另一套换法（用例内 `vi.mock`），已在 3.1 复查中要求改回替身面**，两包最终一致。
3. FYI（不阻断）：`data-prompt-hub-settings-card` 外层 div 无样式类、无属性消费者，纯定位标记；保留无妨，若后续无 DOM 查询需求可在 6.2 一并去掉。

## SUMMARY

字段表驱动、草稿语义、复位接线、禁用判据、无旧壳残留、文案三处齐全，边界未溢出（唯一越界项已判为必要且与既有做法同形）；typecheck 红有明确承接票。放行，翻勾 3.2。
