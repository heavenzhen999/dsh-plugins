---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/logs/impl-6.1-acceptance.log
---

## 变更摘要

`dsh-ui-plus` 的 tests 同步到 3.1 / 4.1 之后的 src：注册面从「聚合 Tab + 自有子槽」改为宿主按包配置槽，替身面补上注册期必需的 `SettingsFormModel` / `SettingsForm`，并新增「保存载荷 = 宿主表单模型写入计划」与「启用字段 × 插件行开关两面互不写入」两组用例。**未改 src、未改 `tasks.md`、未 `git add` / `git commit`。**

改动文件（全在 `packages/dsh-ui-plus/tests/`）：

- `client/settings/register.spec.ts`（重写：注册项形态 + 保存载荷 + 两面互不写入）
- `client/settings/ui-plus-settings-card.spec.tsx`（补 1 条「复位按草稿判」的反向用例；其余为 3.1 既有断言）
- `client/i18n/locales.spec.ts`（新增 5 条：字段文案四键 + 复位文案 + 键集三向等集）
- `smoke.spec.ts`（字典期望、注册面白名单等式、缺 `configForms` 语义、not-ready scope 补 `subscribe`）
- `stubs/ui-primitives.ts`（新增 `SettingsFormModel` / `SettingsForm` 与配套类型；头注同步）
- `stubs/ui-primitives.spec.ts`（新增 1 条替身自检：草稿零写、save 才 `mutate`）

## 逐条断言改动

### 1) 卡面测试（票面第 1 条）

票面要求的七项在 3.1 已落地并有断言（两行齐出 / 下拉三选项取值与文案 / 开关形态 / 假态句按草稿换键 + 动作句 / `actions.save` 恒 0 次 / 复位默认禁用 / 无卡头·版本行·保存键·「已覆盖」类文案），本次只补一处缺口：

- **补：复位按草稿判的反向用例**（`ui-plus-settings-card.spec.tsx`）。
  - 新增「已保存取值偏离、草稿回到默认时两枚仍禁用」：`value = { modelBadge: 'never', enabled: false }`（两者都偏离默认），`draftOf` 却给默认文本（`always` / `true`），断言两枚 `[data-settings-reset]` 全禁用。
  - **为什么**：原有断言只覆盖「已保存默认 + 草稿偏离 → 可点」，这一半按值判与按草稿判都会绿；补上反向才能把「复位启用态取**草稿**（`isDraftAtDefault`）而不是已保存取值（`isAtDefault`）」钉死。若有人把判据退回按值判，这条立刻红。

### 2) 注册测试（票面第 2 条）

`register.spec.ts` 整体重写，旧聚合子槽断言**删除而不是改成否定式**：

- `registerUiPlusSettingsCard(ctx, { scope })` → `registerSettingsCard(ctx)`（4.1 改名后的真实入口，不再收 `scope`）。
- 旧四条（先到者注册 Tab / 后来者不注册 Tab / Tab 的 locale 与 label / 子槽恰一条）全部删除；它们守的是「聚合席位协商」，该机制已在 4.1 随 src 删除，留在测试里只能断言不存在的行为。
- 新断言（3 条）：
  1. **注册项恰三键**：`expect(meta).toEqual({ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: PACKAGE_NAME, locale: PACKAGE_NS })`——`toEqual` 对象相等同时覆盖「无 `order`」：多出 `order` / `id` / `tab` / `children` 任一项即红。另加 `Object.hasOwn(meta,'order') === false` 作显式读数。
  2. **注入白名单等式**：`expect(injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`——正面等式比 `not.toContain(旧槽)` 强，旧子槽零注入由「只有这一条」覆盖（本仓统一口径）。槽名**全部 import 共享常量**，测试内 0 个字面量（含注释与用例标题）。
  3. **包名 / 命名空间分持锚点**：`PLUGIN_PACKAGE_NAME === '@heavenzhen999/dsh-ui-plus'`、`NS === 'heavenzhen999-dsh-ui-plus'`、`locale === 'heavenzhen999-dsh-ui-plus'`（字面量，常量漂移会被测出）。
- 另补两条：**同 ctx 重复注册幂等**（同包只落一条、注销后可重注册——宿主 keyed 槽对同 key 二次注册直接抛错，去重必须在注册器里）、**缺 `configForms` 仍注册**（旧「取不到 scope 即不注册」已删，回退分支由共享包装按字段默认值成页）。
- 旧「源码不得出现槽名字面量」的扫描用例删除：它靠读 `register.ts` 文本 + `toContain('PLUGINS_SETTINGS_CARD_ORDER')` 守旧注册面，常量与文件名都已变；槽名字面量的守卫改由「测试全程 import 常量」与 `check:repo` 的 slots 段承担，不在测试里重造一份文本扫描。

### 3) `smoke.spec.ts` 与 `locales.spec.ts`（票面第 3 条）

`smoke.spec.ts`：

- 字典期望 `[NS, PLUGINS_SETTINGS_TAB_NS]` → **`[NS]`**：聚合 Tab 文案代注册已随席位一起退役（4.1 的 `dictionaries` 实测为 `[NS]`）。
- 旧子槽 `toContain('heaven.plugins.settings.item')` → **注入白名单等式** `toEqual([CONVERSATION_SESSION_HEADER_ACTIONS_SLOT, PLUGINS_BUNDLE_CONFIG_SLOT])`（徽章槽 + 按包配置槽，顺序 = `apply` 第 5 步 → 第 6 步；无字面量）。
- 注册项识别从 `meta.id === 'ui-plus'` 改为 `meta.name === PLUGINS_BUNDLE_CONFIG_SLOT`，并断言 `meta.key === PLUGIN_PACKAGE_NAME`、`meta.locale === NS`（keyed 槽按 `key` 占位，新注册项没有 `id`）。
- 「缺 `configForms` 时按 fail-open 处理：不抛错、不注册卡」→ **「不抛错、仍注册配置页」**：4.1 删了「取不到 scope 就不注册」，页面改走共享包装的字段默认值回退分支；断言反向改成正面（卡必须存在且 key / locale 正确）。
- not-ready scope 手写替面补 `subscribe`：注册期共享注册器会 `new SettingsFormModel`，它在构造时订阅 scope；缺 `subscribe` 会在注册阶段抛 `not a function`，那不是门控判错（4.1 回执已预告这条替面缺口）。

`locales.spec.ts`：

- 新增「字段文案四键」组（`enabledHint` / `enabledOffHint` / `settingsResetDefault` / `settingsInvalidValue`）：`KEY` 常量值面与字面量清单逐字对齐、zh / en 两侧都存在且文案逐字落盘。
- 新增假态说明的两条判据（需求 3.1–3.3 / `R-2-CL-CFG-11`）：zh 必须含「未注册给模型」+「打开」+「保存」；en 必须含 `not registered to the model` + `turn the enabled field on` + `save`——只写状态词的文案会红。
- 新增复位文案判据：zh 逐字「恢复默认」且不含「重置」类写法。
- 新增**键集三向等集**：`KEY` 值集合 = `zh` 键集 = `en` 键集（各自 sort 后 `toEqual`）。原有用例只做「每个 KEY 键在两侧存在」，字典里**多写**一条不会被发现；三向互等把「常量漏登记」与「字典多键」两个方向一起判红。

### 4) 保存载荷（票面第 4 条 / 需求 3.5）

`register.spec.ts` 新增「保存载荷」组，做法是替身 ctx 调真实 `registerSettingsCard`，把注册出来的整页真渲染，编辑后点宿主 `SettingsForm` 的底部保存键；**断言对象是宿主表单模型交给 scope 的写入计划 `mutate(ops)`**（`ops` 即保存入参，不读草稿、不读 DOM）：

1. **未编辑启用字段**：只把下拉改成 `never` → 保存计划恰 `[{ op: 'set', path: ['modelBadge'], value: 'never' }]`；先按契约断言 `paths` 不含 `'enabled'`（失败时点名需求 3.5），再全等；保存前后 `read().enabled` 与开关 `aria-checked` 都是 `true`。
2. **编辑过启用字段**：两向各一遍——已保存 `true` → 草稿 `false`，写入计划 `enabled` 值 `false`；已保存 `false` → 草稿 `true`，写入计划值 `true`。**为什么两向**：单向只能证明「不是写死 `true`」或「不是写死 `false`」；两向都过才证明入参逐字等于草稿。
3. 草稿阶段另断言 `ops.length === 0`：切字段不写盘（需求 1.3 / 3.4 在保存面的体现）。

### 5) 两面互不写入（票面第 5 条 / 需求 3.6）

同文件新增「两面互不写入」组。插件行开关由宿主渲染与持有（`R-2-CL-CFG-11` 明说不判其自身渲染，仓内也没有该面实现），用例以**独立替身**建模宿主持有的另一面，钉两个方向：

1. **切启用字段不改插件行**：点击开关（草稿手势）后插件行替身取值仍 `true`、写入计数 0、配置 scope `ops` 0；保存后本包命名空间的计划恰一条 `enabled=false`，插件行仍是 `true`、计数 0。
2. **切插件行不改字段**：先落一份草稿（开关切到 `false`）→ 把插件行替身从 `false` 翻到 `true`（**与草稿相反的取值**，控件若改读行值就会变 `true`）→ 本包 `ops` 仍 0、已保存 `enabled` 仍 `true`、开关 `aria-checked` 仍 `false`（草稿既没被写、也没被冲掉）；随后保存的计划仍只含本包字段、插件行计数仍 1、行值未被保存改写。

补充说明：这条钉的是「配置页的读写只落在自己的命名空间 scope」——两面的物理文件不同（行开关属 profile patch 的停用清单，配置属命名空间段），仓内没有把两者接到一起的代码；用例守住的是「将来谁把行开关接进配置页/写入口就会红」。实机「停用行后配置节是否渲染」属宿主行为（D-01 / C-03），本 spec 范围外。

### 6) 替身面（4.1 交接项）

`stubs/ui-primitives.ts` 新增：

- `SettingsFormModel<T>`：构造期订阅 scope；`shell` / `field` / `actions` / `bind` / `dispose`；草稿语义与官方一致——编辑只入草稿、`save` 才 `mutate`、空草稿与复位按 `clear` 记、任一草稿不可接受则整次保存不发写、复位草稿取**组合层**（`base`）格式化文本。
- `SettingsForm`：`available` 闸门、只读提示、底部唯一保存键（失败文案在其左侧，`!dirty || invalid || saving` 时禁用）。
- 配套类型镜像：`SettingsFormScope` 快照 / `SettingsFormPathOp` / `SettingsFieldSpec` / `SettingsFieldWrite` / `SettingsFormShell` / `SettingsFieldState` / `SettingsFormActions` / `SettingsFormLabels`。
- 未补 `SettingsValueField` / `SettingsSecretField`：本包两行是 `select` + `boolean`，共享字段行不会渲染宿主值字段/凭据控件；替身按「随票据增长、只镜像实际加载到的面」的口径收敛（4.1 只交接了 `SettingsFormModel`，`SettingsForm` 是 6.1 渲染整页所必需）。
- `stubs/ui-primitives.spec.ts` 新增 1 条自检：`edit` 后零 `mutate`、`save` 后计划恰 `[{ op:'set', path:['enabled'], value:false }]`、落定后不 dirty——替身语义漂移时先在这里红，不用等到 19 条 smoke 一起炸。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-ui-plus test`（改写前基线） | **RC=1**，`Test Files 2 failed / 12 passed (14)`、`Tests 24 failed / 181 passed (205)` | `logs/impl-6.1-baseline.log` |
| `pnpm -C packages/dsh-ui-plus test`（收口） | **RC=0**，`Test Files 14 passed (14)`、`Tests 213 passed (213)` | `logs/impl-6.1-test.log`、`logs/impl-6.1-acceptance.log` |
| `pnpm -C packages/dsh-ui-plus typecheck` | **RC=0**，无诊断 | `logs/impl-6.1-typecheck.log`、`logs/impl-6.1-acceptance.log` |
| 禁词 grep（票面 8 个词，`packages/dsh-ui-plus/tests`） | **0 命中**（`grep` RC=1，无输出） | `logs/impl-6.1-grep.log`、`logs/impl-6.1-acceptance.log` |
| 槽名字面量 grep（`plugins.bundle.config` / `plugins.row.config` / `settings.plugin.item` / `conversation.session.header`，`tests/**`） | **0 命中**（RC=1） | `logs/impl-6.1-acceptance.log` |
| `oxfmt --check` 6 个改动文件 | **RC=0**，`All matched files use the correct format.` | `logs/impl-6.1-acceptance.log` |
| `oxlint --config .oxlintrc.json --deny-warnings` 6 个改动文件 | **RC=0**，`0 warnings and 0 errors` | `logs/impl-6.1-acceptance.log` |

基线到收口的失衡归因：19 条是替身缺 `SettingsFormModel`（补齐后即绿）+ 5 条是旧注册面断言（重写后绿）；卡面 / 字段表 / 徽章等 12 个文件基线即绿，本次未改坏。

## 边界与疑点

1. **`check:repo` 仍 RC=1（22 处），全部在本票文件面之外**：`packages/dsh-plugin-shared/README.md` 的 `R-2-CM-SHARE-4` 使用方清单登记（13 个已删导出仍在册、`registerBundleConfigPage` / `SettingsFieldRow` / `booleanOnlyFieldRowLabels` 使用方清单缺新包）与 `R-2-CM-SHARE-1`（`dsh-git-worktree` 与 `dsh-prompt-hub` 两卡各有一段逐字相同逻辑）——分别是共享包 README 收口（10.x/11.2 面）与 prompt-hub 卡面（6.2/3.2 面）的承接项，本票只改 ui-plus tests，未新增违规。为免误读：这条不作为 6.1 的验收读数，只作「非本票回归」的排除证据。
2. **src 疑点（只登记，未动 src）**：`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts` 的去重实现里，`registered.set(options.packageName, dispose)` 存的是**内层 slots disposer**，而首调返回的是外层包装（删 map 条目 + `model.dispose()` + 内层 dispose）。因此同一 ctx 二次调用返回的不是首调那个外层包装，而是内层 disposer——若调用方调用了二次返回值，只会摘槽注册、不清 map 条目也不 dispose 模型；之后再注册会命中陈旧条目、直接返回同一个内层 disposer，页面不会重新注入。当前每包每 ctx 只注册一次，触发不了；本票用例不断言「两次返回同一函数」（只断注册项仍一条），避免把这个实现细节写进本包契约。建议另派（shared 面）修正存储值或让二次调用返回外层包装。
3. **需求 3.6 的可测边界**：插件行开关在仓内无实现（宿主画、宿主持有），两面互不写入只能在「配置页只读写自己命名空间」这一层判；用例的插件行替身是独立对象，不是宿主真实行开关。若审阅要求更接近实机的判法，只能等宿主暴露该面（D-01 / C-03，本 spec 范围外）。
4. **卡面测试与 3.1 的关系**：票面第 1 条列出的七项在 3.1 已全部落断言（3.1 的 RED 日志与 `review-3.1` 可查），本票没有重写该文件、只补「复位按草稿判」的反向一条，避免同一事实两套用例并存。
5. **未纳入本票的既有未跟踪文件**：`packages/dsh-ui-plus/tests/client/components/settings/ui-plus-fields.spec.ts` 是任务 2.1 的新增文件（`git status` 中为 `??`），本票未触碰。
