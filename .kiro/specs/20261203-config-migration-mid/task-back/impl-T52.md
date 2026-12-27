---
STATUS: DONE
TASK: T52
RC: test 0 / typecheck 0 / oxlint 0 / oxfmt 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T5.2-baseline-test.log、T5.2-baseline-typecheck.log、T5.2-test.log、T5.2-typecheck.log、T5.2-oxlint.log、T5.2-oxfmt.log
---

## 变更摘要

`dsh-open-in-editor` 测试改写（5.2），只动 `packages/dsh-open-in-editor/tests/**`：

1. **`tests/stubs/ui-primitives.ts`**：补 `SettingsFormModel`（类 + 其消费面的六个类型），逐字搬自
   `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 的同款实现；另补 `Button`
   （共享复位按钮 `SettingsResetButton` 的宿主文字按钮，字段行渲染必需）。头注同步登记这两处新入口。
2. **`tests/client/client-index.spec.ts`**：
   - 设置卡注册断言整组反转：按包槽恰一条、`key` = 包名、`locale` = 命名空间（字面量）、
     无 `id` / `order` / `tab`、注册项恰三键；注入面恰 `[plugins.bundle.config,
     conversation.session.header.utilities]`（不再碰聚合 Tab / 子槽）。
   - 缺 `configForms` 仍注册（新增一条覆盖）；两条旧「无 configForms → 不注册任何槽位」断言反转
     （S6b 与 `· fail-open`）。
   - 删随迁移失效的座位协商用例（S1/S1b/S1c/S1d）与其专属夹具（`itemSlotDeclared`、`bindNamespaces`）；
     `locale.bind` 改成「只有本包 NS 命中本包字典」，去掉只为旧断言服务的记录表。
   - 两处 effect 计数 5 → 6（设置卡注册成了第六个 effect）；`configForms.get(NS)` 的调用计数
     1 → 2（共享注册器取一次模型 scope，`index.ts` 顶层取一次菜单 scope；仍在安装期、设置翻转后不再 get）。
3. **`tests/client/components/menu/service.spec.ts`**：三条真 cordis 树的 inject 面断言从
   `[header, settings.plugins.tab, heaven.plugins.settings.item]` 改为
   `[plugins.bundle.config, conversation.session.header.utilities]`（精确全等，不写旧槽名字面量）。
4. **`tests/client/i18n/locales.spec.ts`**：L1d 白名单补三个键（`settingsResetDefault`、
   `settingsInvalidValue`、`settings.showWorkspaceEditorRows.disabledReason`）。
5. **`tests/client/components/settings/settings-card.spec.tsx`**：整文件按共享卡面 `{ state, actions, t }` 重写。
   弃用旧 `openInEditorSettings` 注入面与实时写入契约的十条旧断言（含两条卡头版本展示断言），
   保留为 8 条行为断言：三项字段数与行序、编辑只改草稿、复位只调 `actions.reset`、第三项联动禁用
   与恢复且草稿保留、第三项只跟菜单不跟自身取值、只读/保存中全禁用、标签/说明/复位文案按 `t` 取词、
   无覆盖徽章与空徽章容器。夹具 `CardHarness` 只镜像宿主模型的草稿语义（编辑入草稿、复位回默认、
   `state.value` 恒为已保存值），避免卡自己持有第二份草稿而让断言失真。

## 逐条归属闭合（51 红 + 3 typecheck → 改动条目）

| 基线红点 | 条数 | 归到哪条改动 |
| --- | --- | --- |
| `SettingsFormModel is not a constructor`（栈在 shared `plugins-config-slot.ts:93`） | 36（client-index 17 / service-face 16 / service.spec 3） | 改动 1（替身补类）；service.spec 的三条在类补上后从「构造失败」显形为「inject 面仍列旧槽」，由改动 3 收口 |
| `settings-card.spec.tsx` 12 条（`state` 为 undefined、旧 `openInEditorSettings` 注入面） | 12 | 改动 5（整文件重写，12 → 8 条新行为断言） |
| `locales.spec.ts` L1d 键集闭集锁 | 1 | 改动 4（白名单 +3 键） |
| 旧 fail-open 断言：「无 configForms → 不注册任何槽位」 | 2（S6b + `· fail-open`） | 改动 2（反转为「设置卡仍注册、菜单注入不执行」） |
| typecheck `client-index.spec.ts:13` 引已删 `SETTINGS_PLUGIN_ITEM_SLOT` | 1 | 改动 2（删除该 import） |
| typecheck `settings-card.spec.tsx:113` / `:311` 传旧注入面 | 2 | 改动 5（改传 `state` / `actions` / `t`） |

合计 36 + 12 + 1 + 2 = 51 条 test 红、3 条 typecheck 红，全部闭合；无一条靠放宽断言变绿。
阻断期读数与评审单一致：`Test Files 5 failed | 27 passed (32)`、`Tests 51 failed | 600 passed (651)`、
typecheck 恰 3 条（`T5.2-baseline-*.log`）。

## 票面五项可观察完成的读数

1. **注册断言反转四项**（改动 2）：`spec` 精确全等 `{ name: 'plugins.bundle.config',
   key: '@heavenzhen999/dsh-open-in-editor', locale: 'heavenzhen999-dsh-open-in-editor' }`（三键全等即证明
   无 `order` / `id` / `tab`，另有三条 `toBeUndefined()` 显式点名）；按包槽注入恰 1 条，注入面全量
   恰两条（按包槽 + 头部菜单）。**缺 `configForms` 时仍注册**：`apply(ctx)` 不抛，注入面 = 按包槽 1 条，
   `factory()` 后 `register` 恰 1 条且 key/locale 同上，安装期 effect 恰 4 个（早退只挡菜单两个 effect）。
2. **早退之后的菜单注入断言仍绿**：S2–S5（头部菜单 register spec / 注入面 / 设置变更 dispose+重注册 /
   S3b）与 S8a–S8i（工作区行装配、探针、locale 订阅）全部未改语义并通过；改动仅两处计数——
   effect 5 → 6、`configForms.get(NS)` 1 → 2（均在安装期，翻转后恒为 2，无 scan/渲染内重复 get）。
3. **卡测试**：标签数 = 复位按钮数 = 字段表项数 = 3、每行恰一枚复位；点开关只调
   `actions.edit('showMenuItems', false)`、点复位只调 `actions.reset('showMenuItems')`，两条路径
   `actions.save` 均 0 次；菜单草稿为假时第三项 `disabled` 且说明位逐字等于
   `fmt(zh[disabledReason], { field: zh[showWorkspaceMenu.label] })`，重开后第三项 `disabled=false`
   且 `aria-checked` 仍为 `'false'`（草稿保留），随后点击才发 `actions.edit('showWorkspaceEditorRows', true)`。
4. **版本展示断言已删、不悬空**：`tests/client/components/settings/**` 内 `v0.12.0` / `（OpenInEditor）` /
   `PLUGIN_VERSION` 命中 0（含随卡头一起失效的标题/页脚断言所在的整条用例）。
5. **旧子槽名 0 命中**：`grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-open-in-editor/tests` = 0
   （含测试名与注释）；顺带 `settings.plugin.item` = 0、`settings.plugins.tab` = 0；
   `skip` / `todo` = 0。

## 机械读数

- `pnpm -C packages/dsh-open-in-editor test` → **RC=0**，`Test Files 32 passed (32)`、
  `Tests 645 passed (645)`。基线 651 条 → 645 条，差 −6 全部是测试改写：`client-index` 22 → 20
  （删 4 条座位协商、加 2 条按包槽注册）、`settings-card` 12 → 8（旧写入契约与卡头断言整组删除）、
  `service.spec` 6 → 6、`locales.spec` 16 → 16。
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=0**（`tsc --noEmit` 无输出）。
- `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-in-editor` → **RC=0**。
- `npx oxfmt --check packages/dsh-open-in-editor/tests` → **RC=0**（`All matched files use the correct format.`）。
- `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-open-in-editor/tests` → 0 命中。
- `grep -rn 'v0\.12\.0' packages/dsh-open-in-editor/tests` → 0 命中。

## 边界（git status 实况）

本票自有改动只有 5 个文件，全部在 `packages/dsh-open-in-editor/tests/**`：

```
 M packages/dsh-open-in-editor/tests/client/client-index.spec.ts
 M packages/dsh-open-in-editor/tests/client/i18n/locales.spec.ts
 M packages/dsh-open-in-editor/tests/client/components/menu/service.spec.ts
 M packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx
 M packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts
```

`git status` 里另有非本票改动，均为开工前已存在（本票开工第一屏 `git status` 已含）：
`packages/dsh-open-in-editor/src/client/index.ts`、`src/client/components/settings/open-in-editor-settings-card.tsx`（3.3 / 4.2 已 APPROVED），
`?? src/client/components/settings/register.ts`（4.2），以及并行票的 figma / git-worktree 面与 `.kiro/**` 回执。
本票未改 `src/**`、未改 shared、未改另两包、未改包 `README.md` / `docs/limits/**` /
`packages/dsh-plugin-shared/README.md`、未改 `.kiro/**` 票面（只写本回执）。无 git commit / push。

## 未解项

1. **替身里 5 行 `as`（非断言面）**：搬自 cost-panel 同款 `SettingsFormModel` 的
   `value as Readonly<Record<string, unknown>>` 一类取值收窄，属票面点名的「照同款实现」逐字复制。
   四个 spec 文件的新增/改写行 0 个 `as`、0 个 `@ts-expect-error`、0 个 `any`
   （`client-index.spec.ts` 里原有的 `zh as Record<string, string>` 也顺手改成了 `{ ...zh }` 查表面）。
   若评审要求替身也零 `as`，需要另立口径（与 cost-panel 同步改），本票不擅自改动先例。
2. **`configForms.get(NS)` 计数 1 → 2**：不是新引入的反复取值——两次都在安装期（`index.ts` 顶层为菜单读一次、
   共享注册器为表单模型读一次），设置翻转后恒为 2。断言仍守「渲染/scan 内不得再 get」，未放宽成 ≥1。
3. **「空徽章容器」的判定面**：本卡三字段全是布尔、走共享字段行的原生开关分支，宿主覆盖徽章分支恒不渲染，
   因此机器的空容器判据只能是「行内 `[data-tone]`（宿主 `Tag`）与 `[data-host-field-badge]` 均 0 条，
   且 `[data-tone]:empty` 0 条」；它在本形态下是蕴含成立的强断言（一旦有人打开徽章分支即红），
   但无法用「有容器、无文案」的正向样本证明替身会渲染这种节点——该样本在本卡不可达。
