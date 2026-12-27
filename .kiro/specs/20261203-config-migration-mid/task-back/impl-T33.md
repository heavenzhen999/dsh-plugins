---
STATUS: READY_FOR_REVIEW
TASK: 3.3
TASK_BRIEF: dsh-open-in-editor 卡：三字段与联动禁用
BOUNDARY: OpenInEditorSettingsCard
RC: typecheck 2（3 条红：注册点 1 → 4.2，旧卡测试 2 → 5.2）/ test 1（13 条红：旧卡测试 12 + L1d 1，均 → 5.2）/ oxlint 0 / oxfmt 0
EVIDENCE: task-back/logs/typecheck-oie-33-rework.log, task-back/logs/test-oie-33-rework.log, task-back/logs/verify-oie-33-rework.log, task-back/logs/lint-oie-33-rework.log, task-back/logs/fmt-oie-33-rework.log
---

## 变更摘要

只改一个文件：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx`（150 行；
本轮删净过渡层，净减 44 行）。

- **props 面只有一个**：`OpenInEditorSettingsCard({ state, actions, t }: ConfigCardProps)`。不参数化泛型、
  不带重载、不早退，也无任何 `as` / `@ts-expect-error` / 可选字段兜底（全文实测 ` as ` 0 命中）。
  与 3.4 收口后的卡同形：只认共享卡面 `{ state, actions, t }`。
- **三行字段**：`OPEN_IN_EDITOR_FIELDS`（2.2 已提交）按声明序经本地类型谓词
  `spec is BooleanFieldSpec`（`kind === 'boolean' && field !== undefined`）过滤成三个布尔规格，
  逐行映成 `SettingsFieldRow`，传 `spec` / `value={state.value[spec.field]}` / `text`（`state.field(field).text`）/
  `invalid` / `disabled`（`!state.writable || state.saving`，或联动命中）/ `labels` / `t` / `onEdit` / `onReset`。
  标签、控件与右侧常驻「恢复默认」全由共享字段行给出。
- **草稿面**：`onEdit` 把字段行布尔形态交回的 `'true' | 'false'` 还原成布尔再交 `actions.edit(field, boolean)`；
  `onReset` 只交 `actions.reset(field)`。两条路径都不调 `actions.save`、不写盘；卡内不存第二份草稿。
- **联动禁用**：`menuOnOf(state)` 按**第二项草稿文本**判（`'false'` 即关；草稿为空串时回落
  `state.value[MENU_SPEC.field]`，运行时非布尔则回落字段表 `defaultValue`）。为假时第三行规格在渲染期临时挂
  `disabledReasonKey: KEY.showWorkspaceEditorRowsDisabledReason` 且 `disabled` 为真；原因文案是 `{field}`
  模板，卡侧 `fmt(t(原因键), { field: t(KEY.showWorkspaceMenuLabel) })` 插值成整句，经
  `reasonTranslateOf` 这层只拦截该键的取词面交给字段行（其余键原样透传）。
- **不渲染**：无卡头、版本行、保存行、覆盖徽章与空徽章容器（`SettingsFieldRow` 的 `overridden` 恒假，
  徽章分支关闭）；卡根为 Fragment，不自绘容器几何。

## 整改对照（对应退回判决六条）

1. **删净过渡层**：`LegacySeatProps`、旧签名重载、`return null` 早退分支，以及模块注释里为它辩护的整段
   （含「只参与类型检查」「须随 4.2 + 5.2 删除」「TypeScript 对重载取最后一条」）全部删除，文件内
   `LegacySeatProps` / `return null` / `仅参与类型检查` / `须随` 四类字样 0 命中。
2. **不用 `as` 换绿**：见下节「`state.value` 取值口径」。中间态红点逐条点名承接票（见「红点清单」）。
3. **`state.value` 取值口径**：按 design 索引写法取 —— `state.value[spec.field]`（design.md:253 原样形态）。
   不加 `?? {}`：**非空由宿主保证**（`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:312`
   的 `value: snapshot.value ?? {}`，卡拿到的 `state.value` 恒为对象）。
   **键在位不被保证**：`projectConfigScope` 的 `flattenLayer(snapshot.value, …)` 在层缺席时返回 `undefined`
   （同文件 255–263），宿主再兜成 `{}` → 运行期可能缺键。故 `menuOnOf` 里
   `const saved = state.value[MENU_SPEC.field]; return typeof saved === 'boolean' ? saved : MENU_SPEC.defaultValue`
   保留：`saved` 的类型是 `unknown`（`ConfigCardProps` 不参数化泛型 → `value: Record<string, unknown>`），
   这一层是**针对 unknown 的运行时收窄 + 对缺席层的回落**，不是为让 tsc 变绿补的无意义兜底。
4. **三件可观察完成项复核**：见「可观察完成核验」，删壳后重跑 6/6，无走样。
5. **复跑四条命令**：RC 与红点归属见「证据明细」「红点清单」；`check:all` 未跑（4.2 前必红，明示）。
6. **边界**：`git status --short packages/dsh-open-in-editor` 只一行
   `M src/client/components/settings/open-in-editor-settings-card.tsx`；临时核验 spec 跑完即删（未入库）。

## 契约核对（先读实现再动手）

- `ConfigCardProps`（`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:80`）：
  `{ state: ConfigCardState<T>; actions: ConfigCardActions; t: ConfigPageTranslate }`，`T` 缺省
  `Record<string, unknown>`；`state.field(field)` 给 `{ text, overridden, invalid }`；`state.status` 为
  `'loading' | 'ready' | 'unavailable'`；`actions` = `edit(field, value)` / `reset(field)` / `save()` / `test?()`。
- 宿主包装组件的取值投影：`value: snapshot.value ?? {}`（同文件 312）—— 非空由宿主保证，键在位不保证
  （见「整改对照」第 3 条）。
- `SettingsFieldRow`（`.../settings-field-row.tsx`）：形参 `spec` / `value` / `text` / `invalid` / `disabled` /
  `labels` / `t` / `onEdit` / `onReset` 齐；不可用态 = `disabled || spec.disabledReasonKey !== undefined`，
  原因经 `reasonTextOf` 走 `t(disabledReasonKey)`（不带插值参数，故卡侧先插值再包一层取词）；
  布尔形态行内渲染宿主 `Switch` + 一个 `[data-settings-field-label]`，复位按钮（`SettingsResetButton`）带
  `[data-settings-reset]`；复位启用态 = `isDraftAtDefault(spec, text) || disabled`（卡不另写判据）。
- M1 先例（`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx`）：字段行传参面、
  `labels` 六键、`editable = state.writable && !state.saving`、编辑/复位只走 `actions.*` —— 本卡同形。
- `fmt`：`packages/dsh-plugin-shared/src/host/i18n/text.ts`（本包 `i18n/index.ts` 亦再导出，卡内直接取 shared 真源，
  与 `dsh-figma-mcp` 卡同款）。字典键 `KEY.showWorkspaceEditorRowsDisabledReason`（zh/en 两侧均为 `{field}` 模板）
  与 `KEY.settingsResetDefault` / `KEY.settingsInvalidValue` 均已在 2.2 落库，本票不改字典。
- 字段表 `OPEN_IN_EDITOR_FIELDS`：三项 `boolean`，`defaultValue` 同源 `CONFIG_DEFAULTS`（全 `true`），
  键序 = 屏序（菜单条目 → 工作区菜单 → 编辑器行）。

## 可观察完成核验

用一次性临时 spec（`tests/client/components/settings/zz-tmp-t33-verify.spec.tsx`，跑完即删、未入库；因本包 vitest 桩
只导出 `Switch`，该 spec 内 `vi.mock('@deepseek-ai/dsh-client-ui-primitives')` 就地补齐 `Button` /
`SettingsValueField` / `SettingsSecretField` 并按桩同形实现 `Switch`）渲染新卡，`6 passed (6)`：

1. 三个 `[data-settings-field-label]`，文案逐位等于字典 `showMenuItems` / `showWorkspaceMenu` /
   `showWorkspaceEditorRows` 三条标签；`[data-settings-reset]` 数 = 3、`[role="switch"]` 数 = 3；
   三项草稿均等于默认值 `true` 时三枚复位按钮全 `disabled`；页面文本不含「已覆盖」「已更新」，
   `[class*="badge"]` 0 命中（无空徽章容器）。
2. 第二项草稿 `'false'` → 第三个 `[role="switch"]` 原生 `disabled`；原因整句
   （`fmt(zh[原因键], { field: zh[工作区菜单标签] })`）出现在页面文本里；`fireEvent.click` 该开关后
   `actions.edit` 0 次。
3. 第二项草稿回到 `'true'` → 第三项 `disabled === false`、`aria-checked === 'false'`（草稿文本未被清空），
   原因整句从页面消失。
4. 点第一行「恢复默认」→ `actions.reset('showMenuItems')` 恰 1 次，`actions.edit` 0 次、`actions.save` 0 次。
5. 第二项草稿为空串 + 已保存值为 `false` → 第三项仍禁用（缺草稿回落已保存取值）。
6. `[data-settings-field-row]` 恰 3 行，每行恰 1 个 `[data-settings-field-label]` + 1 枚 `[data-settings-reset]`；
   页面文本无 `settings.<key>` 形态的键名上屏。

## 证据明细

- **类型** `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=2**，`error TS` 3 条，逐条承接见「红点清单」。
  日志 `typecheck-oie-33-rework.log`。
- **测试** `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → **RC=1**，
  `Test Files 2 failed | 30 passed (32)` / `Tests 13 failed | 638 passed (651)`。日志 `test-oie-33-rework.log`。
- **临时核验** `npx vitest run tests/client/components/settings/zz-tmp-t33-verify.spec.tsx --maxWorkers=1` → **RC=0**，
  `Test Files 1 passed (1)` / `Tests 6 passed (6)`；跑完已删，`git status` 本包只剩卡文件一处改动。
  日志 `verify-oie-33-rework.log`。
- **静态** `npx oxlint --deny-warnings <卡文件>` → **RC=0**（`Found 0 warnings and 0 errors`，119 rules）；
  `npx oxfmt --check <卡文件>` → **RC=0**（`All matched files use the correct format`）。
  日志 `lint-oie-33-rework.log`、`fmt-oie-33-rework.log`。
- **未跑** `pnpm check:all` / `check:repo`：4.2（注册点）未落地前必红，明示不跑。
- 改动文件内 `TODO` / `TBD` / `FIXME` 0 命中；未改 `tests/**`、注册点、字段表、i18n 字典、shared、另两包与
  `tasks.md`；未创建提交。

## 红点清单（13 条，全部由 5.2 承接）

### typecheck（3 条）

1. `src/client/index.ts(247,83): error TS2769` —— 注册点座位按旧注入面 `{ t, openInEditorSettings }` 调卡，
   且旧座位下发的是 locale 座位的窄键取词函数（`LocaleKeysOf<"heavenzhen999-dsh-open-in-editor">`），
   比 `ConfigPageTranslate` 窄。**承接：4.2**（改注册点为共享卡面座位）。
2. `tests/client/components/settings/settings-card.spec.tsx(113,36): error TS2322` —— 旧测试传 `openInEditorSettings`。
   **承接：5.2**。
3. `tests/client/components/settings/settings-card.spec.tsx(311,60): error TS2322` —— 同上（`openInEditorSettings: undefined`）。
   **承接：5.2**。

### test（12 + 1 条）

`tests/client/components/settings/settings-card.spec.tsx`（12 条；本次读数里该文件 `12 tests | 12 failed`）：
直接原因同一个 —— 旧注入面下卡拿不到 `state`，第 101 行 `state.writable` 抛
`TypeError: Cannot read properties of undefined (reading 'writable')`。下面逐条给 5.2 改写时还会遇到的语义变化。

1. `卡内只有三个开关、默认全开，且无勾选项 / 无自定义命令表 / 无保存按钮` —— 旧 `SettingRow` + 折叠壳断言。
2. `三行各自单键写入：拨动即写回、字段名与单布尔值逐一对齐` —— 写入模型改为草稿 + 保存（需求 4.1–4.3）。
3. `从属关系：工作区菜单开关关闭 → 注入编辑器行开关禁用；重开 → 恢复可切换` —— 判据改按第二项**草稿**，
   断言形态随 5.2 改为 `state` / `actions` 桩。
4. `注入编辑器行开关关闭后自身仍可切换（从属只跟工作区菜单开关，不跟自身取值）` —— 同上。
5. `同值不发写：内容相同的新快照推入（布尔同值）仍零写入` —— 删壳前该断言被 `return null` 空过（卡不渲染 →
   零写入天然成立），是本次新增的 2 条红之一。改写后判据归宿主模型：卡只在 `onEdit` 交 `actions.edit`，
   「同值不发写」由宿主 model 判（需求 4.1–4.3）。
6. `渲染值来源唯一：改 scope 快照不重渲染、通知推送新 value 后重渲染` —— 卡不再持 scope、不订阅。
7. `拨动 showMenuItems 开关 → 立即写回 + 行内「已更新」` —— 实时写入与「已更新」文案已随迁移移除（需求 5.1、6.1）。
8. `Host 拒绝 → 行内「更新失败」（role=alert），留到该行下次改动` —— 卡内错误态已移除，失败文案归宿主
   `SettingsForm`（需求 4.4、6.2）。
9. `disabled 透传：Host 文档不可写时三个开关全部禁用且零写入` —— 禁用面改由 `state.writable` / `state.saving` 派生。
10. `卡头文案与三行文案全走 t（键名逐条透传）` —— 用例内含两条卡头版本断言（`（OpenInEditor）`、`v0.12.0`）
    与卡头标题/描述断言，随卡头移除一并失效（5.2 需删这两条版本断言）。
11. `卡体末行的共享 SettingRow 带显式 data-last` —— `SettingRow` 已换 `SettingsFieldRow`，无 `data-last`。
12. `scope 缺席（宿主裁剪 ui-settings）→ 不渲染（fail-open）` —— 删壳前靠 `return null` 空过，是本次新增的另 1 条红。
    卡已不持 scope、也不再自行判「缺 scope 不渲染」：该情形由宿主包装组件承接 —— 无模型分支按字段默认值成页
    （`plugin-config-page.tsx:340–370` 的 `DefaultValuesPage`，`value: { ...defaults, ...drafts }`），卡照常渲染三行。

`tests/client/i18n/locales.spec.ts`（1 条）：

13. `L1d: 键集终态 == 既有表 + 设置卡键 + 01 新增（3 键 + 34 项 app.*），无旧键残留` —— 2.2 新增的
    `settingsResetDefault` / `settingsInvalidValue` / `showWorkspaceEditorRows.disabledReason` 三键未进白名单
    （2.2 按路径归属不得动 `tests/**`），由 5.2 补白名单。

## CONCERNS

- **红点承接**：13 条红全为旧注入面/旧断言与字典闭集锁，逐条标明承接票（4.2 一条、5.2 十二条），
  本票未触碰 `tests/**` 与注册点，也未为让类型或测试变绿而越界、留死壳。
- **中间态行为**：注册点（4.2）落地前，宿主若仍按旧注入面渲染本卡，会拿到 `state === undefined` 并抛错
  （包级 `test` 那 12 条红即实测这条路径）—— 这是「卡只有单一 props 面」的必然中间态，由 4.2 收口；
  本票不再用运行期早退掩盖它。
- **一处行为差异（供评审确认）**：旧卡在「宿主裁剪 ui-settings」时自行 `return null` 给空白页；现在该判定不在卡内，
  而由宿主包装组件按字段默认值成页（`plugin-config-page.tsx:340–370`，差异随 D-01 登记）。上列第 12 条红点
  即此差异的旧断言，5.2 按实际行为改写。
