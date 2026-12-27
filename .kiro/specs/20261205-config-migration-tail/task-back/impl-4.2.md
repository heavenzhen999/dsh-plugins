---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/logs/impl-4.2-typecheck.log, task-back/logs/impl-4.2-test.log, task-back/logs/impl-4.2-probe-model.log, task-back/logs/impl-4.2-probe-shape.log
---

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/settings/register.ts`（重写）：改调
  `registerBundleConfigPage(ctx, { packageName: PLUGIN_PACKAGE_NAME, namespace: NS, fields: PROMPT_HUB_FIELDS, card: PromptHubSettingsCard })`。
  删座位包装 `PromptHubSettingsCardSeat` / `CardSeatProps` / `PromptHubSettingsCardContext` 与卡片标识
  `SETTINGS_CARD_ID`（仓内 src / tests / docs 均无引用），删旧聚合入口与旧 Tab 的 import
  （`registerPluginsSettingsCard` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_CARD_ORDER` /
  `PluginsSettingsCtxFace` / `SettingsScopeFace`）。`scope === undefined` 早退删除：注册不再受缺
  `configForms` 门控，返回值从「可能 `undefined`」变为**恒为 disposer**。
- 包名与命名空间分持：新增并导出 `PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-prompt-hub'`（槽 key），
  命名空间仍取既有 `NS = 'heavenzhen999-dsh-prompt-hub'`（取数与字典 NS），两者不同名、不合并。
- `packages/dsh-prompt-hub/src/client/index.ts`：设置卡 effect 改调 `registerSettingsCard(ctx)`——
  不再传 scope、不再 `?? NOOP`；`resolveScope` 保留（插件行开关门控仍在用）；`inject` 白名单未动
  （`locale` / `slots` / `configForms`）；转出 `PLUGIN_PACKAGE_NAME`；头注释与接线注释就地改写
  （原文「shared plugins settings seat / seat 用 effect 持有聚合 Tab 字典」已不成立）。
- 平台类型不可达的处理：本包未依赖 `@deepseek-ai/dsh-client-runtime` / `dsh-client-ui-settings`
  （`packages/dsh-prompt-hub/package.json` 的 devDependencies 无二者，node_modules 内也无），
  照抄模板里那句 `import type { ClientContext }` 会直接 TS2307。故注册点参数用 shared 契约面
  `ConfigSlotContext`（`registerBundleConfigPage` 的同一结构真源），`apply` 侧一次断言
  `ctx as unknown as ConfigSlotContext`（原代码同一处也有一断言，未新增断言面）。与 ui-plus
  迁移票「本包无平台类型依赖 → 本地结构面」的取向一致。

## 证据明细

**typecheck（本票主验收）**：改前 `pnpm -C packages/dsh-prompt-hub typecheck` → `RC=2`，唯一一条
`src/client/components/settings/register.ts(70,5): error TS2769: No overload matches this call. … Type '((key: string) => string) | undefined' is not assignable to type 'ConfigPageTranslate'`；
改后同命令 → `RC=0`（该条即本票要消的那条，已消，未新增任何类型错误）。
原始输出：`task-back/logs/impl-4.2-typecheck.log`。

**test（既定中间态，如实报红）**：`pnpm -C packages/dsh-prompt-hub test` → `RC=1`，
`Test Files 1 failed | 20 passed (21)`、`Tests 13 failed | 540 passed (553)`。红**全部**在
`tests/client/index.spec.ts`，其它 20 个测试文件（含 `smoke.spec.ts` / `locales.spec.ts` /
`settings/*.spec.*`）全绿——没有任何越界迹象。原始输出：`task-back/logs/impl-4.2-test.log`。

13 条红的**根因是单条且非本票文件面**：`TypeError: SettingsFormModel is not a constructor`
（`../dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:93`，栈顶经
`src/client/components/settings/register.ts:51` ← `src/client/index.ts:445`）。本包 vitest 把
`@deepseek-ai/dsh-client-ui-primitives` 一律 alias 到 `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`，
而该替身目前**没有** `SettingsFormModel` 导出（只有 `Menu` / `Switch` / `Button` / `writeClipboard` 等）；
shared 注册器在注册期 `new SettingsFormModel(...)`，于是任何走到 `start(harness)` 的用例都在 `apply` 内抛。
已迁同形包（`dsh-cost-panel` / `dsh-open-in-editor`）的替身里都有这份同名类，本包属**测试面待补**，
按边界归 6.2（票面 `Boundary: prompt-hub tests`），本票不改测试、不加兼容垫片。

13 条用例名与首条失败断言（失败点均为上句同一抛错）：

1. `开关默认开：「提示词」槽位注册一次，设置卡同批就位`（`start()` 抛）
2. `关掉「提示词」：该槽位恰一次注销、零重复注册`（`start()` 抛）
3. `重新打开：恰一次新注册，条目回到槽位（无需刷新）`（`start()` 抛）
4. `同值写入不触发重挂（订阅广播不必照单全收）`（`start()` 抛）
5. `开关关掉：槽位归零，设置卡仍在，从卡里重开即挂回`（`start()` 抛）
6. `卸载组合根：按钮与设置卡全部注销，不留悬空注册`（`start()` 抛）
7. `未在 inject 里声明的可选面（sessions / conversation）不阻断装配` →
   `expect(() => { start(harness) }).not.toThrow()`（`index.spec.ts:374`）收到同一 `TypeError`
8. `重新激活（HMR / 实时同步 / 重新启用）：字典随卸载回收，第二次装配不撞 already has locale`（第二次 `apply` 抛）
9. `非空草稿点「覆盖」先要确认，确认前不写草稿`（`start()` 抛）
10. `追加时草稿非空则以换行分隔（需求 3.1）`（`start()` 抛）
11. `首屏 refresh 与剪藏浮标 + 提示面都挂上，剪藏走同一条 create 通道`（`start()` 抛）
12. `上游 10/11 与本包 12 同槽排序为 10、11、12，三 id 唯一且各注册一次`（`start()` 抛）
13. `聚合子槽恰一条、配置类槽合计一条、按包配置槽零注册`（`start()` 抛）

**把这层替换身障碍临时排除后的残余红（探针，非本票测试）**：用
`task-back/probe-4.2/vitest.probe.config.ts`（只把 ui-primitives 替身换成
`task-back/probe-4.2/ui-primitives.probe.ts`：转出本包替身 + 补 `SettingsFormModel`，实现借自
`packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` 的同名类）复跑 → `RC=1`，
`Tests 5 failed | 548 passed (553)`，残余 5 条**正是旧子槽断言**，与票面预期一致：

| 用例 | 失败断言 |
| --- | --- |
| 开关默认开：…设置卡同批就位 | `expect(card).toMatchObject({ id: CARD_ID, order: PLUGINS_SETTINGS_CARD_ORDER[CARD_ID], locale: NS })`，`card` 为 `undefined`（`items` 里再没有 `heaven.plugins.settings.item` 条目） |
| 开关关掉：…从卡里重开即挂回 | `expect(items.filter(name === PLUGINS_SETTINGS_ITEM_SLOT).map(id)).toEqual([CARD_ID])` 收到 `[]` |
| 未在 inject 里声明的可选面… | `expect(items.some(name === PLUGINS_SETTINGS_ITEM_SLOT)).toBe(true)` 收到 `false`（`index.spec.ts:376`） |
| 重新激活（HMR…） | 同上断言（`index.spec.ts:396`） |
| 聚合子槽恰一条、配置类槽合计一条、按包配置槽零注册 | `expect(items.filter(name === PLUGINS_SETTINGS_ITEM_SLOT)).toEqual([{ name, id, order, locale }])` 收到 `[]`；其后的「配置类槽合计恰一条」「按包配置槽零注册」两条**新口径下应反向**（现在恰好一条在 `plugins.bundle.config`） |

原始输出：`task-back/logs/impl-4.2-probe-model.log`。探针文件只落在 `task-back/` 内，不参与包内默认
测试，也不被 `pnpm check:all` 的 lint / fmt（判面为 `packages`、`scripts`）覆盖。

**注册项形态（验收 4，运行时证实）**：`task-back/probe-4.2/register-shape.spec.ts` 直接驱动
`registerSettingsCard`（`configForms` 故意缺席）→ `RC=0`，断言全绿：
`Object.keys(meta).sort() = ['key','locale','name']`（**无 `order`**）、
`meta` 逐字 `{ name: 'plugins.bundle.config', key: '@heavenzhen999/dsh-prompt-hub', locale: 'heavenzhen999-dsh-prompt-hub' }`、
`PLUGIN_PACKAGE_NAME` 与 `NS` 两个常量分别为包名 / 命名空间（不同名）、缺 `configForms` 仍注册、
返回值 `typeof === 'function'` 且调用后注销计数 = 1。
原始输出：`task-back/logs/impl-4.2-probe-shape.log`。

**零命中复核**：
`grep -rn "registerPluginsSettingsCard|PLUGINS_SETTINGS_ITEM_SLOT|PLUGINS_SETTINGS_CARD_ORDER|heaven\.plugins" packages/dsh-prompt-hub/src`
→ 0 行（`RC=1`）。附核：同目录面再搜
`PromptHubSettingsCardSeat|CardSeatProps|PromptHubSettingsCardContext|registerPromptHubSettingsCard|SETTINGS_CARD_ID|PluginsSettingsTab`
→ 同样 0 行；仓内 `packages/**`、`docs/**`、根 `README.md` 对上述旧符号的引用只剩
`历史计划文档`（沿革文档，不在判面）。

**边界核对**：`git status --porcelain` 里本票只新增/改动两处源码——
`packages/dsh-prompt-hub/src/client/index.ts`、`packages/dsh-prompt-hub/src/client/components/settings/register.ts`
（其余 `prompt-hub` / `ui-plus` 改动是 3.1/3.2/4.1 的既有未提交改动；`tests/stubs/ui-primitives.ts`
的 diff 只有 3.2 那次 `Button` 补丁）。未改测试、未碰 `packages/dsh-plugin-shared/**`、
`packages/dsh-ui-plus/**`、`prompt-hub-settings-card.tsx`、`fields.ts`；未 `git add`、未 `git commit`。
两文件已过 `oxfmt --check` 与 `oxlint`。

## 未决疑点（转 6.2 / 评审）

1. **替身缺 `SettingsFormModel`**（`packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`）：不补它，
   本包任何走 `apply` 的用例都会在注册期抛 `is not a constructor`。修法照
   `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` 的同名类逐字搬运即可（open-in-editor 的
   替身即自称与其逐字同款）。本票按边界不动。
2. **一条绿得空洞的用例**：`缺配置服务：按默认态挂上按钮，设置卡跳过且不抛错` 现在照样绿，但断言
   只查「旧子槽里没有条目」——旧子槽已不再被使用，故恒真。6.2 应改成「缺 `configForms` **仍**注册到
   `plugins.bundle.config`（页面按字段默认值成页）」。
3. `task-back/probe-4.2/` 三份探针文件（配置 ×2 + 替身 + 用例）是本票的排查留证，评审后可整目录删除，
   不影响任何判据。
