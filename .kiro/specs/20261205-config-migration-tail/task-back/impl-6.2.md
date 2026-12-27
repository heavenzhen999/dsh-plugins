---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/logs/impl-6.2-test.log, task-back/logs/impl-6.2-typecheck.log, task-back/logs/impl-6.2-summary.log, task-back/logs/impl-6.2-grep.log
---

## 变更摘要

- `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`：补 `SettingsFormModel` 替身（连同其
  五枚辅助类型），实现照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` 的同名类逐字搬运。
  这是 4.2 留红的第一层根因：共享按包槽注册器在**注册期**就 `new SettingsFormModel(...)`，替身缺
  该导出时任何走 `apply` 的用例都在 `apply` 内抛 `TypeError: SettingsFormModel is not a constructor`。
- `packages/dsh-prompt-hub/tests/client/index.spec.ts`：槽条目收 `key` 位（`id` 转可选、按位条件收键），
  设置卡断言改为「按包配置槽 + 注册项恰三键（槽名 / key = 包名 / locale = 命名空间）+ 无 `order`」；
  `缺配置服务` 用例整条翻面；旧聚合子槽的 5 处断言全部换成白名单等式或按包槽等式；头注释就地改写。
- `tests/client/components/settings/prompt-hub-settings-card.spec.tsx`：**本票未再改**——票面要求的卡面断言
  （单行开关 / 复位 / 草稿语义 / 无卡头·无保存键·无覆盖徽章 / 文案可取）已由 3.2 重写到位，本轮
  只复核其仍绿，避免重复改写产生两套期望（3.2 的实现与用例已在 review-3.2 放行）。
- `tests/client/i18n/locales.spec.ts`：**本票未改**——该用例没有硬编码键清单，L1/L5 双向比对
  `zh` / `en` / `KEY` 键集、L2 真翻译、L6 分区、L7 错误码咬合全部按键集循环，3.2 新增的
  `settings.resetDefault` / `settings.invalidValue` 自动纳入并已绿（见下「命令读数」）；改动它只会
  引入第二份键清单。

## 逐条断言改动

### 1. 卡面（票面第 1 条，复核既有）

`tests/client/components/settings/prompt-hub-settings-card.spec.tsx`（3.2 产物，本轮复跑绿）逐条对应：

| 票面要求 | 守护断言 |
| --- | --- |
| 单行开关 | `[data-settings-field-row]` = 1、`[role=switch]` = 1、`[data-settings-reset]` = 1 |
| 复位 | 点复位交 `actions.reset(FIELD)`；草稿等于默认值时 `disabled`、偏离时可点；文案逐字 `zh[KEY.settingsResetDefault]` =「恢复默认」 |
| 草稿语义 | 拨开关交 `[[FIELD, false]]` 且 `typeof === 'boolean'`、`calls.save === 0`、`aria-checked` 随草稿变（不写盘、不调 save） |
| 无卡头 / 无保存键 / 无覆盖徽章 | 先证行数 = 1，再断言无 `button[aria-expanded]`、无 `[aria-haspopup]`、文本不含「保存 / 已覆盖 / 已更新」 |
| 文案可取 | 标签 / 说明 / 复位全取自 `zh[KEY.*]`，改字典即红；`aria-label` 同样取字典 |

### 2. 注册（票面第 2 条）

`tests/client/index.spec.ts`：

- **槽条目替身收键位**：`SlotEntry` 增 `key?: string`、`id` 转 `id?: string`；`slots.register` 只把
  真实带上的位展开进条目（`...(typeof meta.id === 'string' ? { id } : {})` 等）。原实现的
  `id: String(meta.id)` 会把「没有 id」记成字符串 `'undefined'`，让「注册项恰三键」的等式断言失真。
  次数记账同步改为 `槽名/id ?? key`，`registeredCard` / `disposedCard` 按
  `${PLUGINS_BUNDLE_CONFIG_SLOT}/${PLUGIN_PACKAGE_NAME}` 计。
- **默认态用例**：`toMatchObject({ id: CARD_ID, order: PLUGINS_SETTINGS_CARD_ORDER[CARD_ID], locale: NS })`
  → `expect(cards[0]).toEqual({ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: PACKAGE_NAME, locale: 'heavenzhen999-dsh-prompt-hub' })`
  且 `order` 未定义。包名 / 命名空间写字面量（需求 1.4 的载体是逐字相同，引用同一常量断言等于
  自证），并补一条 `expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_NAME)` 钉常量与字面量一致。
- **`缺配置服务` 用例整条翻面**：原断言 `items.some(name === 旧子槽) === false`（旧子槽已不存在 →
  恒真）改为「缺 `configForms` **仍**落一条按包配置槽条目」：`configEntriesOf(harness).map(key)`
  等于 `[PLUGIN_PACKAGE_NAME]` 且 `registeredCard() === 1`；用例名同步改为「设置卡仍注册到按包配置槽
  （页面按字段默认值成页）」，注释说明旧口径「设置卡跳过」已不成立。
- 「开关关掉：卡仍在」、`卸载组合根`、`可选面不阻断`、`重新激活` 四处的旧子槽断言，一并换成按包
  配置槽的 key 等式 / 空集等式。
- 头注释就地改写：「两个输入框左侧按钮 / 两个开关」已不成立（本包只剩「提示词」按钮一个开关），
  改为单按钮 + 两个槽（按钮槽、按包配置槽）的口径。

### 3. 旧聚合子槽断言 → 白名单等式（票面第 3 条）

原 `describe('并存校验：配置项只在一处渲染（未迁包）')` 整段重写为
`describe('并存校验：配置项只在一处渲染')`：

- 删除 `CONFIG_SLOTS` 集合（含旧子槽常量与 `'plugins.row.config'` 字面量）与三条旧判据
  （「聚合子槽恰一条」「配置类槽合计一条」「按包配置槽零注册」）。
- 新判据 1（白名单等式，最强形态）：`expect(harness.items.map(e => e.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONVERSATION_INPUT_LEFT_SLOT])`
  ——默认态装配后只许有「按包配置槽」与「输入框左侧槽」两条，旧聚合面一条也进不来；负向
  `not.toContain` 对永不出现的名字恒真，等式才有鉴别力。
- 新判据 2：按包配置槽条目 `toEqual({ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: PACKAGE_NAME, locale: 'heavenzhen999-dsh-prompt-hub' })`，
  并显式断言 `order` / `id` 均为 `undefined`（迁移后不传排序字段与卡片标识）。

## 命令读数（本票实测，非转述）

| 命令 | 读数 |
| --- | --- |
| 改前 `pnpm -C packages/dsh-prompt-hub test` | `RC=1`，`Test Files 1 failed, 20 passed (21)`、`Tests 13 failed, 540 passed (553)`；13 条全在 `tests/client/index.spec.ts`，根因单条 `TypeError: SettingsFormModel is not a constructor`（`../dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:93`）。原始输出：`task-back/logs/impl-6.2-red.log` |
| 改后 `pnpm -C packages/dsh-prompt-hub test` | **`RC=0`**，`Test Files 21 passed (21)`、`Tests 553 passed (553)`。`task-back/logs/impl-6.2-test.log` |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **`RC=0`**（`tsc --noEmit` 无输出，无新增/残留类型错误）。`task-back/logs/impl-6.2-typecheck.log` |
| 禁词 grep（`packages/dsh-prompt-hub/tests`，8 个符号/字面量） | **0 命中**（`grep` 退出码 1）。`task-back/logs/impl-6.2-grep.log` |
| 槽名字面量 grep（tests 内 `'plugins.*'` / `'settings.*'` / `'conversation.*'` / `'sidebar.*'`） | **0 命中**：测试一律 import 共享常量，满足 `R-1-CL-SLOT-1`。同日志 |
| `oxfmt --check`（两改动文件） | `RC=0`，All matched files use the correct format |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（两改动文件） | `RC=0`，无输出 |

合并读数的原始输出：`task-back/logs/impl-6.2-summary.log`（含 `TEST_PIPE_RC=0` / `TYPECHECK_RC=0` /
`OXFMT_RC=0` / `OXLINT_RC=0`）。

## 边界与疑点

**边界**：本票只改 `packages/dsh-prompt-hub/tests/` 下两个文件——
`tests/client/index.spec.ts`、`tests/stubs/ui-primitives.ts`；未改 `src`（`git status` 里本包的 src
改动是 3.2 / 4.2 的既有未提交改动）、未改 `tests/client/components/settings/prompt-hub-settings-card.spec.tsx`
（3.2 产物）、未改 `locales.spec.ts`、未改 `tasks.md`；未 `git add`、未 `git commit`。

1. **替身仍缺 `SettingsForm`**：本包替身现在只补了注册期唯一值依赖 `SettingsFormModel`。共享
   `PluginConfigPage` 的**整页就绪分支**还值 import 了 `SettingsForm`，`index.spec.ts` 不渲染它
   （只走到注册期），故当前绿；若后续有人在本包写「渲染按包配置页」的用例，需要再补
   `SettingsForm` / `SettingsFieldState` 等价替身，否则会在渲染期拿到 `undefined` 组件。本票按
   「最小替身面」处理，不为未出现的用例预付替身。
2. **3.2 的 `data-prompt-hub-settings-card` 定位属性**（review-3.2 的 FYI）：src 已冻结，本票未动；
   该属性没有样式类、没有属性消费者，仅在卡面用例里用作外层定位，保留不影响判据。
3. **本包无 `locales.spec.ts` 改动**的判据：用例的键集来自 `Object.values(KEY)` / `Object.keys(zh|en)`，
   不是硬编码清单；3.2 新增两键后 L1（双向差集空）、L5（KEY 取值与 zh 键集全等）、L2（en 非中文、
   非 CJK）、L4（非空）全部覆盖并通过。`KEY` 侧另有 `satisfies Record<PromptHubKey, string>` 在
   `tsc` 阶段咬合，`typecheck RC=0` 即证明 zh / en 无缺键、无多键。
4. **包内 `lib/` 构建产物仍含旧符号**（如 `lib/client.js` 里的旧注册块）：那是被 `.gitignore` 排除的
   历史构建输出，不属于 `tests/**` 判面、也不参与 `pnpm check:repo` 的 `packages/*/src/client/**`
   静态面；重跑 `pnpm -C packages/dsh-prompt-hub build` 即刷新，本票不处理。
5. 白名单等式只在**默认态**（按钮开、无上游占位）成立；`与上游并存` 用例另造 `upstream` 条目，
   不在该等式上，两处口径不冲突。
