---
STATUS: APPROVED
TASK: T33
RC: typecheck 2（3 条红：4.2 一条 / 5.2 两条）/ test 1（13 条红：5.2 十三条）/ oxlint 0 / oxfmt 0
EVIDENCE: 本文件「证据明细」，原始输出见 task-back/logs/{typecheck,test,verify,lint,fmt}-oie-33-rework.log
---

## 变更摘要

- 退回复核六条（壳删净 / 隐藏兜底 / 三项可观察完成 / 机械项归属 / 边界 / 占位与密钥）全部闭合，判 APPROVED。
- 过渡签名四类字样（`LegacySeatProps`、`return null`、`仅参与类型检查`、`须随`）与旧 props 面符号（`SettingsCardShell` / `SettingsScopeFace` / `PropsLocale` / `openInEditorSettings` / `useCallback` / `PLUGIN_VERSION`）在卡内 **0 命中**；` as ` 0 命中、`@ts-expect-error` 0 命中。
- `menuOnOf` 的 `typeof saved === 'boolean'` **理由成立**（shared 层 `value: T | undefined` + `flattenLayer` 对非对象层原样返回 undefined + 宿主 `?? {}`），记 FYI 通过，不判隐藏兜底。
- 三项可观察完成由我自己写一次性 spec 复现（4/4 绿，跑完即删，`git status` 已复原），非采信实现者自报。
- 四条命令自跑，读数与回执逐条对齐：typecheck 3 条 / test 13 条，红点归属 4.2 一条、5.2 十二条，无漏报、无错归；较上轮多出的 2 条（同值不发写、scope 缺席不渲染）确系被 `return null` 空过，现如实暴露（上轮日志 11 条缺的正是这两条）。
- 边界：本包仅卡文件一处 `M`，无新提交，未改 `tests/**` / 注册点 / 字段表 / 字典 / shared。

## 证据明细

### 1. 壳是否删净（自跑 grep，不采信回执）
- `grep -nE 'LegacySeatProps|return null|仅参与类型检查|须随|过渡|兼容|重载|overload'` → **0 命中**（150 行文件）。
- `grep -nE 'SettingsCardShell|SettingsScopeFace|PropsLocale|useCallback|PLUGIN_VERSION|PLUGIN_NAME|CONFIG_DEFAULTS|openInEditorSettings'` → **0 命中**。
- `grep -n ' as '` → **0 命中**；`@ts-expect-error` 0 命中；`scope` 0 命中；`actions.save` 仅注释 1 处（`open-in-editor-settings-card.tsx:7`）。
- 单一签名：`open-in-editor-settings-card.tsx:100` `export function OpenInEditorSettingsCard({ state, actions, t }: ConfigCardProps): JSX.Element`——无泛型、无重载、无早退；typecheck 报错文案亦为 `ConfigCardProps<Record<string, unknown>>`（typecheck 日志第 7、9 行），与 3.4 卡的 `props: ConfigCardProps`（`worktree-settings-card.tsx:60`）同一面。
- 与 3.4 同形：字段行传参面九项逐项一致（`spec` / `value` / `text` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset`），`disabled` 判据同为 `!writable || saving`（3.4:64 与 3.3:101,134）。差异仅在根节点（3.4 用 `<div data-worktree-settings-card>`，3.3 用 Fragment）：`docs/standards` 无「卡根须带标记」条款，不构成偏离。

### 2. `menuOnOf` 运行时收窄的理由（独立核实源码）
- `menuOnOf`（`open-in-editor-settings-card.tsx:73-78`）：草稿空串时读 `state.value[MENU_SPEC.field]`，`typeof saved === 'boolean' ? saved : MENU_SPEC.defaultValue`（:76-77）。
- `state.value` 的元素类型：`ConfigCardProps<T = Record<string, unknown>>`（`plugin-config-page.tsx:80`）→ 索引得 `unknown`，**不做收窄无法返回 `boolean`**；控制器禁用的 `as` 又不允许 → 收窄本身是必需的。
- 键在位：`SettingsFormScopeSnapshot.value` 声明为 `value: T | undefined`（primitives `lib/types/settings-form/form-model.d.ts:17`，注释「undefined before the first acceptance」）；`projectConfigScope` 在 `allRoutes.size !== 0` 时无条件把 `value` 过 `flattenLayer`（`plugin-config-page.tsx:257-260`）；`flattenLayer` 对非对象层**原样返回**（`:195` `if (typeof layer !== 'object' || layer === null) return layer`）→ 层缺席即 `undefined`；宿主再 `?? {}`（`:312`）→ 运行期确实可能缺键。
- 本包三字段全为浅路径（`open-in-editor-fields.ts:29-47` 无 `path`），`deepRoutes` 为空，但投影条件看 `allRoutes`（=3），故仍走 flattenLayer → 结论同前。
- 附带精确化（供后续参考，不影响判定）：宿主 `SettingsForm` 在 `available === false` 时以一行提示替代 children（primitives `lib/index.js:6725`），而 `available` 取 `snapshot.status === "ready"`（`:6994`）——因此「键缺席」在渲染期未必可达；但该契约未写进共享类型，卡按 `T | undefined` 设防正当。→ **FYI，非隐藏兜底**。

### 3. 三项可观察完成（我自己的一次性 spec，4/4 绿）
- 临时 spec 路径 `tests/client/components/settings/zz-rvw-t33.spec.tsx`（`vi.mock` 补 `Button` / `SettingsValueField` / `SettingsSecretField`，`Switch` 同包内桩形），`npx vitest run … --maxWorkers=1` → **RC=0，4 passed**；已删，`git status` 复原为 5 项既有改动 + 3 个未跟踪回执。
- 读数：`[data-settings-field-label]` = 3、`[data-settings-reset]` = 3、`[role="switch"]` = 3；默认态三枚复位按钮全 `disabled`；页面文本不含「已覆盖」「已更新」，`[class*="badge"]` = 0。
- 第二项草稿 `'false'` → 第三个开关原生 `disabled === true`；原因整句 = `zh[disabledReason]` 以 `{field}` 逐处替换成 `zh[showWorkspaceMenu.label]` 后**整串命中**（证明字典只有模板、无第二份标签原文）；`fireEvent.click` 该开关 → `actions.edit` 0 次。
- 第二项草稿 `'true'` + 第三项草稿 `'false'` → 第三项 `disabled === false`、`aria-checked === "false"`（草稿未被清空）、原因整句消失。
- 点第一行「恢复默认」→ `actions.reset('showMenuItems')` 恰 1 次，`edit` / `save` 各 0 次。
- READ 面核对：布尔行走 `nativeFieldOf`（`settings-field-row.tsx`），只出 `[data-settings-field-label]` + 宿主 `Switch` + 说明位 + `SettingsResetButton`（`settings-reset-button.tsx` 的 `data-settings-reset`），overridden 徽章分支在布尔形态不可达。

### 4. 机械项（自跑读数与归属）
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=2**，`error TS` **3 条**：
  1. `src/client/index.ts(247,83) TS2769`：座位仍按旧注入面下发窄键 `t` → **4.2**（`tasks.md:108-116`，`_Boundary: open-in-editor 注册点_`，票未开）。
  2. `tests/client/components/settings/settings-card.spec.tsx(113,36) TS2322` → **5.2**（`tasks.md:143-152`，`_Boundary: open-in-editor tests_`）。
  3. 同上 `(311,60)` → **5.2**。
- `pnpm -C packages/dsh-open-in-editor test` → **RC=1**，`Test Files 2 failed | 30 passed (32)` / `Tests 13 failed | 638 passed (651)`；逐文件 `settings-card.spec.tsx (12 tests | 12 failed)` + `locales.spec.ts (16 tests | 1 failed)` —— 12 + 1 = 13，与回执逐条同名同数。
- `locales.spec.ts` L1d 归属 **5.2**：5.2 票面第 4 条逐字写了「承接 2.2 回退后留下的红点：…L1d 是键集闭集锁，字典新增…三键后须把这三键补进其白名单」。
- 票号归属无串票：5.1 = figma、5.2 = open-in-editor、5.3 = git-worktree；注册点 4.1/4.2/4.3 同理。本包红点无一落 5.1 / 5.3。
- 较上轮 11 条多出的 2 条：上轮 `logs/test-oie-33.log` 为 `11 failed | 640 passed`，失败名单缺「同值不发写…」与「scope 缺席…→ 不渲染」两条；本轮两者进红。这两条恰是旧注入面下 `return null` 让卡不渲染即可通过的断言（零写入天然成立、`container.innerHTML` 天然为空串），故「被 `return null` 空过、现在如实暴露」的表述**成立**。
- `npx oxlint --deny-warnings <卡文件>` → **RC=0**（0 warnings / 0 errors，119 rules）；`npx oxfmt --check <卡文件>` → **RC=0**。

### 5. 边界
- `git status --porcelain packages/dsh-open-in-editor` → 仅 `M src/client/components/settings/open-in-editor-settings-card.tsx` 一行。
- `tasks.md` 的 3.3 行仍为 `- [ ]`（`:79`），`git diff tasks.md` 中无 3.3 相关增删；`git log --oneline -1` 仍为 `75241d6d feat(open-in-editor): 配置页字段表与字典键`，**无新提交**。
- 未改 `tests/**`（临时核验件已删除并复原）、注册点、`open-in-editor-fields.ts`、i18n 字典、shared、另两包。
- 回执 `impl-T33.md` 属本票交付物，允许。

### 6. 占位与密钥
- 卡文件 `grep -E 'TODO|TBD|FIXME|HACK|XXX'` → **0**。
- 卡文件 key/token 模式（`sk-` / `ghp_` / `AKIA` / `PRIVATE KEY` / `password=` / `api_key=` / `Bearer <长串>`）→ **0**。
- 回执内 1 处 `TODO` 命中是「`TODO` / `TBD` / `FIXME` 0 命中」这句自述，不是占位标记。

### 7. RED 阶段
- **N/A**：本票 `_Boundary: OpenInEditorSettingsCard_`，卡测试改写归 5.2（`tasks.md:143-152`），本票不得写 `tests/**`；替代证据为上轮 11 条 → 本轮 13 条的红点差集（第 4 节）与我自写的一次性行为核验（第 3 节，4/4 绿）。

### 8. 契约与错误处理一致性
- `ConfigCardProps` 三键、`state.field()` 五键、`SettingsFieldRowProps` 九参、`SettingsResetButton` 的 `data-settings-reset`、`isDraftAtDefault` 判据均与 shared 实现逐项对上（`plugin-config-page.tsx:80-105`、`settings-field-row.tsx:62-91`、`settings-reset-button.tsx`）。
- design「Error Handling → 联动禁用」「命名空间不可用」两条与实现一致：不可用态由宿主 `DefaultValuesPage` 按默认值成页（`plugin-config-page.tsx:338-370`），卡不早退；行停用差异按 D-01 登记，卡不造第二套注入面。
- 错误路径不被吞：卡内无 try/catch，失败文案归宿主 `SettingsForm`（primitives `lib/index.js:6744`），符合需求 4.4 / 6.2。
