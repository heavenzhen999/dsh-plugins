---
STATUS: APPROVED
TASK: T42
RC: test 1（51 红，逐条归 tests/** → 5.2）/ typecheck 2（3 条，全在 tests/** → 5.2）/ oxlint 0 / oxfmt 0 / check:repo 1（17 处，无一由本票引入）
EVIDENCE: 控制器转录评审回执正文；评审者自跑全部命令，原始输出未落在入库文件里，读数以本文件为准
---

## 变更摘要

`dsh-open-in-editor` 注册点前移与接线：`src/client/index.ts` 改为无条件在 `ctx.effect` 内注册、`src/client/components/settings/register.ts` 新增并改调 `registerBundleConfigPage`，注册项恰 `{ packageName, namespace, fields, card }` 四键；配置页注册移到「缺 `configForms` 即早退」之前，早退只保留其后的菜单注入段。判 **APPROVED**，无本票整改要求。

## 机械读数（评审者自跑，非采信实现者回执）

- **test: FAIL**（`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`，RC=1）：`Test Files 5 failed | 27 passed (32)`、`Tests 51 failed | 600 passed (651)`；51 条逐条归属见 FINDINGS 1–2，全部在 `tests/**` → 5.2。
- **typecheck: FAIL**（`tsc --noEmit`，RC=2）：恰 3 条，全在 `tests/**` —— `tests/client/client-index.spec.ts:13 TS2305`（旧测试仍 import 已删的 `SETTINGS_PLUGIN_ITEM_SLOT`）、`tests/client/components/settings/settings-card.spec.tsx:113` / `:311 TS2322`（旧测试仍传 `openInEditorSettings` 旧注入面）→ 5.2；`src/**` 0 错。
- **oxlint: PASS**（`npx oxlint --deny-warnings packages/dsh-open-in-editor`，RC=0）；**oxfmt: PASS**（两个改动文件，RC=0）。
- **check:repo: FAIL**（RC=1，当前 17 处；实现者回执时 14 处）：`R-2-CM-SHARE-1` ×2、`R-2-CM-SHARE-4` ×10、`R-1-CM-DOC-6` ×5；`R-1-CL-SLOT-*` 0 处。多出的 3 处是并行票 figma 卡的 `R-1-CM-DOC-6`。
- **TBD/TODO grep: CLEAN**（两个改动文件 0 命中）；**Secrets grep: CLEAN**。
- **Boundary: WITHIN**。OIE 工作区仅 `M src/client/index.ts`、`?? src/client/components/settings/register.ts`；`M open-in-editor-settings-card.tsx` 是 3.3 既有改动（mtime 早于本票，且已由 review-T33 批准）。未改字段表 / 字典 / `tests/**` / `slot-contract.ts` / shared；无 staged、无新提交（HEAD 仍 `75241d6d`）。
- **Boundary audit: CLEAN**。注册入口只有一个 `registerSettingsCard(ctx)`，无重载 / 别名 / 旧调用面早退分支；`index.ts` 内 6 处 `as` 全是既有行，diff 新增行 `as` / `@ts-expect-error` / `any` 均 0。
- **RED phase: N/A**（本票边界 `open-in-editor 注册点`，测试改写归 5.2）。替代证据：两条旧「无 configForms → 不注册任何槽位」断言现在拿到 `injectCalls.length === 1`，行为确已反转。

## 判定一：36 条红是既有替身缺口被改注册方式后暴露，不是本票引入不该有的宿主依赖（归 5.2）

- 共享注册器在注册期构造模型：`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:93` 有 `new SettingsFormModel(scope, hostFieldSpecsOf(options.fields))`；这是 `design.md:63`、`272-274` 明文规定的注册链路（`registerBundleConfigPage` → 注册期装配模型），不是本票另加的面。
- 本票生产代码没有直接值 import 平台包：`register.ts:33` 只 import `@heavenzhen999/dsh-plugin-shared/client`，`src/**` 内 `SettingsFormModel` 0 命中；`@deepseek-ai/dsh-client-ui-primitives` 本就是该包既有 devDependency，`package.json` 的 `dsh.client.inject` 早已列它 —— 依赖不是本票新增。
- 替身缺口在测试侧：`packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts` 未导出 `SettingsFormModel`；同款替身在 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 已有实现。`scripts/lib/vitest.base.ts` 的 alias 全局按 specifier 映射，shared 的 import 也会解析到本包替身 —— 旧路径不构造模型时该缺口不暴露，注册改到 shared 后必然暴露。
- 读数吻合：36 条 = `client-index.spec.ts` 17 + `menu/service-face.spec.tsx` 16 + `menu/service.spec.ts` 3；`SettingsFormModel is not a constructor` 相关错误/断言共 36 处，全在 `tests/**`。
- 反向排除：若真是「引入不该有的宿主依赖」，应能在 `src/**` 看到平台值 import 或 browser 纯度门报错；实际 `src/**` typecheck 0 错、oxlint 0 命中，且同包走的注册器与 cost-panel / figma / git-worktree 完全一致。

## 判定二：其余 15 条红与 3 条 typecheck 的归属（无错归、无漏报）

- `settings-card.spec.tsx` 12 条（`writable` undefined / 旧 `openInEditorSettings` 注入面）→ 3.3 已登记红点 → 5.2。
- `locales.spec.ts` 1 条（L1d 键集闭集锁，2.2 新增三键未进白名单）→ 5.2（`tasks.md:147` 明文点名）。
- 上述 36 + 12 + 1 + 2 条旧 fail-open 断言 = 51，与 `Test Files 5 failed` 五个文件逐一对应；无一条不属于 5.2。

## 判定三：注册项形状与「包名 / 命名空间 / 字段表 / 卡」的对应关系成立

- `register.ts:54-59` 传入 options 恰 4 键：`packageName` / `namespace` / `fields` / `card`。
- 共享注册器落库 meta 恰 3 键：`plugins-config-slot.ts:98-107` = `{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: options.packageName, locale: options.namespace }`，无 `id` / `order` / `tab` / `tabKey` / `scope` / `localeNs`（对两个改动文件按 `\b(id|order|tab|tabKey|scope|localeNs)\s*:` 检索 0 命中；`scope` 只作既有局部变量存在）。
- 宿主契约吻合：DSH checkout `packages/client/ui-plugin-manager/src/client/slot-contract.ts:159` 声明 `plugins.bundle.config: { kind:'keyed', scope:'root' }`；`packages/client/ui-slots/src/index.ts:906-938` 的 keyed meta 正是 `key` + `locale`；官方先例 `packages/experimental/client-ui-cot-translation/src/client/mount.ts:105-106` 同形注册 `{ name, key, locale }`。
- 包名常量：`register.ts:45` 逐字 `@heavenzhen999/dsh-open-in-editor`，与 `package.json:2` 一致；`src/**` 内该字符串仅此 1 处，`index.ts:43-46` 导入并转出。
- 命名空间不变：`NS = 'heavenzhen999-dsh-open-in-editor'`（`i18n/index.ts:265`），旧配置可读。

## 判定四：时序、早退与旧注册面

- `index.ts:174` 注册（`ctx.effect(() => registerSettingsCard(ctx), …)`）在 `index.ts:179` 的 `if (scope === undefined) return` 之前；早退之后仅 `:181-199`（头部菜单）与 `:201-264`（工作区行菜单）两段菜单注入，diff 显示这两段只有步骤序号注释变化，代码逐字未动 —— 「有 configForms 时菜单注入与改造前一致」在代码层面成立。
- 旧子槽名：`grep -rn 'heaven.plugins.settings.item' packages/dsh-open-in-editor/src` → 0（含注释）；包内剩余 4 处全在 `tests/**`（5.2 承接）。
- 旧注册面符号 `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_CARD_ORDER` / `PluginsSettingsTab` 在 `src/**` 0 命中；`SettingsCardSeatProps` / `isTranslate` / `createElement` / `PropsLocale` 也已清零。
- `settings.plugin.item` 只剩 `contracts/slot-contract.ts:2,29` 与 `index.ts:18` 一句说明注释；`slot-contract.ts` 仍 35 行完整座位、git 未修改，index 层对它的常量 re-export 已按票面解除 —— 符合「保留座位、只解除注册引用」。

## 发现与后续动作

1. **（Suggestion，非阻塞）** 实现者回执的 `check:repo` 读数已过时（14 → 17 处）。与本票有因果关系的唯一一行是 `packages/dsh-plugin-shared/README.md:106` 的 `registerBundleConfigPage` 使用方登记行；它属边界外，与 4.3 的同类三行一并由获授权票收口（见 7.1 修订），不判 Important。
2. **5.2 派发前置**：补 `packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts` 的 `SettingsFormModel`（照 `dsh-cost-panel/tests/stubs/ui-primitives.ts:749`），否则 5.2 会先撞同一批 36 条红。

## 结论

注册形状（恰 `{name,key,locale}` / 恰四入参）、前移时序、包名常量、`slot-contract.ts` 保留、旧子槽与旧注册面归零、无过渡壳，均在边界内且与 design 一致；51 条 test 红与 3 条 typecheck 红全部可逐条归到 `tests/**`。判 **APPROVED**。
