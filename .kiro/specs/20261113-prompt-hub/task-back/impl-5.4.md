---
STATUS: READY_FOR_REVIEW
TASK: 5.4
RC: 0
EVIDENCE: .kiro/specs/20261113-prompt-hub/task-back/impl-5.4.log
---

# 5.4 设置卡三行实时写入

## 变更摘要

- 新增 `src/client/components/settings/prompt-hub-settings-card.tsx`：共享 `SettingsCardShell` + 三行共享 `SettingRow`；模型行同行两段共享 `Select`（provider / model），两条开关行各一个官方 `Switch`。
- 新增 `prompt-hub-settings-card.module.css`：只有三行竖排容器；行线、行内反馈、控件视觉全由共享件与官方件自持。
- 新增 `tests/client/components/settings/prompt-hub-settings-card.spec.tsx`：13 条用例（三行渲染 6 条 + 实时写入 7 条）。
- `package.json` / `pnpm-lock.yaml`：补 `@deepseek-ai/dsh-client-ui-primitives@^0.1.7-rc.1` 到 devDependencies，只为官方 `Switch` 的类型解析（测试运行期仍走本包 `tests/stubs/ui-primitives.ts` 替身）。
- 写入面：四个单段标量一律 `commit('<field>', next)`，卡内无 `commitPath` 需求（无嵌套字段）；卡体只拿壳下发的 `value` / `commit` / `statusOf` / `disabled`，不触 scope 写方法。
- 默认态只经 `initialDraft={CONFIG_DEFAULTS}`，卡内零默认值字面量；文案零自造，全部取 `KEY`。
- 未建 `settings/register.ts`（9.1 装配票的注册点）。

## 证据明细

### 验证命令（`impl-5.4.log`，时间晚于末次源改动 04:45:30，log 落盘 04:45:42）

- `$ pnpm -C packages/dsh-prompt-hub test` → `Test Files 12 passed (12)` / `Tests 470 passed (470)` / `RC=0`
- `$ pnpm exec oxfmt --check packages scripts` → `All matched files use the correct format.` / `RC=0`
- `$ pnpm exec tsc -b packages/dsh-prompt-hub` → 无输出 / `RC=0`
- `$ node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` → `Found 0 warnings and 0 errors.` / `RC=0`
- `$ rg -n "[\u4e00-\u9fa5]" packages/dsh-prompt-hub/src/client --glob "!**/i18n/**"` → **零命中** / `RC=1`（零命中时 rg 的退出码 1 属正常）

### RED（断言级）

先落 13 条用例，再落只 `return null` 的最小占位组件（避免 RED 停在模块解析），实跑：

```
 FAIL  tests/client/components/settings/prompt-hub-settings-card.spec.tsx > 设置卡三行渲染 > 渲染三行：模型行 + 两个按钮开关行，首末行标记由共享行自持
AssertionError: expected null not to be null
 ...
 Tests  13 failed (13)
```

RC=1；13 条全部失败在断言（`expected null not to be null`：卡壳头节点缺席），不是「Failed to resolve import」。GREEN 后同一文件 `13 passed`。

### 变异自检（各自还原，哈希前后一致）

① 去掉「同值不写」判断（判据在共享壳 `runOps` 的同值过滤，本卡按仓内五张卡的同一约定不写第二条）：

```
$ mutate shell: drop the same-value filter
RC=1
 FAIL ... > 实时写入 > 同值不发写：重选当前 provider 不产生写
AssertionError: expected [ { field: 'provider', …(1) } ] to deeply equal []
 FAIL ... > 同值不发写之后，改到另一个值仍然发一次写
AssertionError: expected [ { field: 'provider', …(1) } ] to deeply equal []
 Tests  2 failed | 11 passed (13)
before=da49c15…fc81d
after=da49c15…fc81d
RESTORED_OK-1
```

② 把一行文案改成错键（「提示词」开关行的 `SettingRow` label 换成模型行的键）：

```
$ mutate card: prompt-button row reuses the model row key
RC=1
 FAIL ... > 设置卡三行渲染 > 渲染三行：模型行 + 两个按钮开关行，首末行标记由共享行自持
AssertionError: expected 'settings.rowModel' to contain 'settings.rowPromptButton'
 Tests  1 failed | 12 passed (13)
before=77f03b4…035a7
after=77f03b4…035a7
RESTORED_OK-2
```

两次变异后 `git status` 只有本票新增文件与依赖声明两处改动，共享壳无净变更。

### 三行各自用的键（全部来自 `src/client/i18n/index.ts`）

- 模型行：行 label `KEY.settingsRowModel`；provider 段 `Select` 的 `label`=`KEY.settingsProviderLabel`，model 段 `Select` 的 `label`=`KEY.settingsModelLabel`；**两段的 placeholder 都是 `KEY.settingsModelUnset`**（未选提示）。
- 「提示词」开关行：`SettingRow` label 与 `Switch` 的 `label` 同取 `KEY.settingsRowPromptButton`。
- 「润色」开关行：同形取 `KEY.settingsRowPolishButton`。
- 行内反馈文案不属于本包字典：`saved` / `error` 取共享通用层 `SHELL_KEY.updated` / `SHELL_KEY.updateFailed`。

### 同值不写的判断方式

- 卡内不比较、不短路：`onChange` 直接交 `commit(field, next)`。
- 判据在共享壳 `SettingsCardShell.runOps`：`isDifferentLeaf(scope.getSnapshot().value, path, value)` 过滤后 `dispatched.length === 0` 即直接 return，不发 `scope.set`（`commit` 的文档注释同此口径）。
- 对应用例是「重选当前 provider」：真实共享 `Select` 展开后点中当前项 → `onChange` 仍回调同值 → 壳短路，`setCalls` 为空；随后改到另一个值仍只发一次写（同一条用例的后半段）。

### 选项数组来源说明

- 卡只接受 `providers?: readonly PromptHubProviderOption[]`（`{ id, displayName, models: [{ id, displayName }] }`），provider 段选项 = 数组保序映射，model 段选项 = 当前 `value.provider` 对应条目的 `models`；卡内不发请求、不缓存、不自建 provider 命名表。
- design 指明 provider 显示名的真源是宿主 `listConfigurableProviders().displayName`：本票只做「传入的选项数组 → 两段 Select」这一层，宿主取数留给装配票；未传 / 空数组时两段选择显示 `settings.modelUnset` 占位（有用例断言）。
