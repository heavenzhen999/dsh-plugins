---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.log
---

## 变更摘要

- 注册点从旧聚合 list 子槽 `heaven.plugins.settings.item` 切到 shared 按包槽注册器 `registerBundleConfigPage`，注册目标 = 宿主 `plugins.bundle.config`；同一提交内删掉旧注册路径（`registerPluginsSettingsCard` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_CARD_ORDER` 在包内零引用）。
- 注册项只剩 `{ name, key, locale }`：槽 key 逐字取包名 `@heavenzhen999/dsh-open-design-mcp`，`locale` 取本包 NS；不带 `order` / `priority`。
- 宿主注入面 `{ view, t }` → 卡旧 props `{ t, commit }` 的映射只发生在注册点的座位组件里（需求 2.4）；卡仍不接触宿主注入对象。
- `inject` 清单保留 `configForms`（`['locale','slots','configForms']`），入口挂载段改为 `ctx.effect(() => disposeCard)`。
- 中间态：包的 test / typecheck 本票内**全绿**；宿主表单与卡的两套动作行并存、字段规格表还是空表，属 2.6 承接的已知偏差（见下）。
- 测试：`register.spec.tsx` / `client-index.spec.ts` 改判按包槽；本包 vitest 替身补 `SettingsFormModel` 与 `SettingsForm`（注册器在注册期造模型、整页分支挂宿主表单）。
- README 一行同步（旧「席位表 / ORDER 表」描述改为按包槽）。

## 证据明细

### 改动文件

- `packages/dsh-open-design-mcp/src/client/components/settings/register.ts`（改：切槽、去 order、座位映射）
- `packages/dsh-open-design-mcp/src/client/index.ts`（改：挂载段与注释；`inject` 保留三项）
- `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（改：按包槽三条用例）
- `packages/dsh-open-design-mcp/tests/client/client-index.spec.ts`（改：槽名、槽 key、取数、旧注入面缺席）
- `packages/dsh-open-design-mcp/tests/stubs/ui-primitives.ts`（改：补 `SettingsFormModel` / `SettingsForm` 替身）
- `packages/dsh-open-design-mcp/README.md`（改：设置卡一行描述）

未碰 `packages/dsh-plugin-shared/src/**`、其他包、规则面（`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`scripts/**`）、`docs/todo/**`；未 commit。

### 需求核对

| 需求 | 落点 | 守护用例 |
| --- | --- | --- |
| 1.1 配置页落包详情页（描述之后） | `register.ts:51-56` 注册到 `plugins.bundle.config`（宿主在包详情页的描述与条目列表之间渲染该槽） | `register.spec.tsx`「注册进 plugins.bundle.config…」+ `client-index.spec.ts`「apply 把配置页挂进宿主按包配置槽…」 |
| 1.2 只在该包页面出现一次、聚合页不重复 | 旧子槽注册整体删除；源码零引用旧常量/旧注册函数 | `register.spec.tsx`「同一提交内卸旧…」（旧槽无条目、`slots.spec` 零读） |
| 2.1 经宿主按包槽注册、卡序由宿主决定 | 注册项 `{ name, key, locale }`，无 `order` / `priority` | 两条用例的 `Object.hasOwn(meta,'order'|'priority') === false` |
| 2.4 旧注入面在注册点映射（不把两种注入面同时交给卡） | `register.ts:50` 座位只取 `t`、补 `commit` | `register.spec.tsx`「宿主注入面 → 卡 props 的映射在注册点…」（真渲染 + 保存经 `commit` 写回） |
| 任务条「确认 `inject` 保留 `configForms`」 | `index.ts:40` | `client-index.spec.ts`「inject 恰为 locale / slots / configForms」 |

### 中间态红点

本包 `test` / `typecheck` 在本票收口时都是 RC=0（见读数），**没有测试级红点**。仍存在、但由后续票承接的偏差（非本票验收面）：

| 偏差 | 为何现在这样 | 承接票 |
| --- | --- | --- |
| 宿主 `SettingsForm` 的保存行与卡自绘的保存/启用/清除行同时出现；宿主的保存键因没有可编辑字段而恒禁用 | 按包槽注册器要求传字段规格表，而字段行化不属本票；`fields` 传空表，卡仍只认旧 props | 2.6（三段顺序、启用字段独立成行、保存只写原文） |
| 卡未消费 `state` / `actions` | 座位按需求 2.4 只做映射，卡 props 面的改造留给 2.6 | 2.6 |
| 包详情页的实机观感未核 | 本票只跑单包 test / typecheck（不被其他包的中间态污染）；实机/根门禁由控制器统一跑 | 控制器根级门禁 |

### RED 输出

先落测试、实现未动时：`pnpm -C packages/dsh-open-design-mcp test` RC=1，**2 个测试文件失败 / 5 条用例失败 / 219 条通过（224）**。失败原因都是「旧注册路径仍在」：

- `expected [ 'heaven.plugins.settings.item' ] to deeply equal [ 'plugins.bundle.config' ]`（槽名未切）
- `expected true to be false`（旧子槽仍有条目）
- `TypeError: Cannot read properties of undefined (reading 'component')`（按包槽无条目，渲染无从取件）
- `client-index.spec.ts` 两条：按包槽无条目 → `cardEntry` 抛「配置页未注册进宿主按包配置槽」

中间步骤红过一次 `SettingsFormModel is not a constructor`（本包 vitest 替身未覆盖注册器在注册期造模型的调用面），补替身后转绿；这不是功能缺口的红。

### 测试读数

- `pnpm -C packages/dsh-open-design-mcp test` → **RC=0，20 个测试文件 / 224 条用例全绿**
- `pnpm -C packages/dsh-open-design-mcp typecheck` → **RC=0**
- 改动的包内文件 `oxfmt --check` → RC=0（55 文件）；`oxlint --deny-warnings` → RC=0
- 未跑根级 `pnpm check:all` / `pnpm test` / `pnpm build`（worktree 内其他包正在被并行改动，根级结果会被污染；由控制器统一跑）
- 未跑 `pnpm -C packages/dsh-plugin-shared test`：本票没有改共享包源码

### CONCERNS

1. **`fields` 传空表**：`BundleConfigPageOptions.fields` 是必填，而字段行化归 2.6。空表下宿主表单模型没有字段（保存键恒禁用、不可用态回退页无字段），属设计内的中转态；2.6 需要把 `enabled`（`boolean`，默认 `false`）与 `rawConfig`（`multiline`，默认 `''`）补进 `FIELDS`，届时字段 `label` 走字典的取词方式也要一并定（`ConfigFieldSpec.label` 是字符串，注册期拿不到随语言切换的 `t`）。
2. **两处 `configForms.get(NS)`**：入口段取一次造写回通道，注册器再取一次造表单模型。宿主 `ConfigForms.get` 按 entryId 缓存同一个 form（`packages/client/ui-settings/src/client/config-form.ts`），两处拿到同一对象，不是两份真相；2.6 若把卡改走宿主表单保存，入口段的这次取数可随之删掉。
3. **本包 vitest 替身扩了两件**（`SettingsFormModel` / `SettingsForm`）：这是让注册器与整页分支能在本包单测里真跑的最小面；`SettingsValueField` / `Switch` / `StateDot` 等字段行符号仍未铺，留给 2.6。
4. **README 一行同步**属注册点自身事实的纠正（旧描述「席位表 / ORDER 表」已被本票作废），未牵动版本号与 `docs/limits/**`。

### 证据落点

- 注册点：`packages/dsh-open-design-mcp/src/client/components/settings/register.ts:30`（槽 key）、`:33`（字段表）、`:48-56`（座位映射与按包槽注册）
- 挂载：`packages/dsh-open-design-mcp/src/client/index.ts:40`（`inject` 三项）、`:94-98`（取 scope + 注册 + effect 持有 disposer）
- 旧路径为零：`grep -rn "registerPluginsSettingsCard\|PLUGINS_SETTINGS_CARD_ORDER" packages/dsh-open-design-mcp/src` → 0 命中；`order` 在 `src/client/**` 只剩 CSS 的 `border*` 子串
- 原始输出：`task-back/impl-2.5.log`（RED）、`task-back/impl-2.5-green.log`（GREEN）、`task-back/impl-2.5-typecheck.log`（typecheck）；`.log` 不入库
