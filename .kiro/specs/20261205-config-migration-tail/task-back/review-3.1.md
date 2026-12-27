---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/logs/impl-3.1.log, task-back/logs/impl-3.1-typecheck.log
---

## 审查结论

卡面改写符合票面与共享契约；一轮整改后放行。

- **props 面**：`UiPlusSettingsCard(props: ConfigCardProps)`，不再解构 `{ t, scope }`、不再包 `SettingsCardShell`；`register.ts`（4.1 承接）未触碰。
- **两行齐出**：`UIPLUS_FIELDS` 逐位映射成 `SettingsFieldRow`——首行下拉（三值，取值与顺序来自字段表）、末行开关；行数、标签、选项都不在卡里另抄一份。
- **草稿面**：控件渲染 `state.field(field).text`；布尔行 `onEdit` 交布尔、下拉行原样交字符串；复位只交 `actions.reset`；用例断言 `actions.save` 恒 0 次（卡不写盘）。
- **说明位按草稿选键**（本票最难一处，做对了）：`draftSpecOf` 只换交给字段行的 `spec.hintKey`，判据是**该行草稿文本** `=== 'false'`，不读已保存取值；用例专门钉了「已保存为假、草稿为真时仍是常态句」这条反向断言，防退回按快照选键。
- **禁用判据**：`!state.writable || state.saving`，控件与复位一并禁用。
- **不渲染**：卡头、版本行、保存键、覆盖徽章均无；`ui-plus-settings-card.module.css` 删除（复核确认只剩旧壳布局）。
- **样式开关承接**：`<html>` 激活类只跟**已保存**的 `state.value.enabled` 走（`savedEnabledOf` 缺键回 `CONFIG_DEFAULTS`，不写第二份字面量），草稿变化不改样式；两条用例（挂载即武装 / 已保存翻转后卸武装）把这条既有行为钉住了。

## 复跑读数（本审查实测）

- `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → `RC=0`，`Test Files 14 passed (14)` / `Tests 205 passed (205)`。
- `pnpm -C packages/dsh-ui-plus typecheck` → `RC=0`。

## 整改记录（一轮）

首轮实现用 `vi.mock` + `importOriginal` 在用例内就地补 `Button`，而同波 3.2 把 `Button` 加进包内替身——同一件事两种换法。已要求统一到替身面：`tests/stubs/ui-primitives.ts` 增 `ButtonProps` / `Button`（与 prompt-hub 替身逐字同形），删掉用例内的整段 `vi.mock` 与解释注释。复核确认两包替身现已一致，用例断言口径未变。

## 发现

1. **typecheck 绿但运行期仍有跨票中间态**：本包旧座位以 `{ scope }` 渲染卡（`card: UiPlusSettingsCard` 塞进 `register(meta, component: (props: never) => unknown)`），类型上因 `never` 形参而恒过；运行期 `state` 为 `undefined` 会抛。**4.1 改完注册点后必须消失**，验收时要点开实机或跑注册用例确认卡能挂起来，不能只看 typecheck。
2. FYI（不阻断）：`badge/badge.module.css:13` 的注释仍提到已删的 `ui-plus-settings-card.module.css`，属任务 6.1 测试/样式面，留给该票一并清理。
3. FYI（不阻断）：`data-ui-plus-settings-card` 外层 div 无样式类、无属性消费者，纯定位标记，保留无妨。

## SUMMARY

两行字段表驱动、说明位按草稿选键、草稿动作与禁用判据逐条有断言、旧壳与旧样式表清理干净、样式开关行为未丢；替身换法已与同波任务统一。放行，翻勾 3.1（父项 3 一并翻勾）。
