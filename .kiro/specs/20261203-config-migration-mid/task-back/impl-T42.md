---
STATUS: READY_FOR_REVIEW
TASK: 4.2
TASK_BRIEF: dsh-open-in-editor 注册点前移与接线
BOUNDARY: open-in-editor 注册点（`src/client/components/settings/register.ts` 新增 + `src/client/index.ts` 接线）
RC: typecheck RC=2（3 条红，全在 `tests/**`，→ 5.2）/ test RC=1（51 条红，全在 `tests/**`，→ 5.2）/ oxlint RC=0 / oxfmt RC=0
EVIDENCE: task-back/logs/typecheck-oie-42.log, task-back/logs/test-oie-42.log, task-back/logs/lint-oie-42.log, task-back/logs/fmt-oie-42.log, task-back/logs/verify-oie-42.log, task-back/logs/check-repo-oie-42.log, task-back/logs/grep-slot-oie-42.log
---

## FILES_CHANGED

| 文件 | 变更 |
| --- | --- |
| `packages/dsh-open-in-editor/src/client/components/settings/register.ts` | 新增（注册点：包名常量 + `registerSettingsCard`） |
| `packages/dsh-open-in-editor/src/client/index.ts` | 改（注册前移到早退之前、删旧注册面/座位映射/常量 re-export、转出包名常量） |

未改：卡文件 `open-in-editor-settings-card.tsx`（3.3 产物，工作区里那处 `M` 在本票开工前已存在）、字段表、i18n 字典、`tests/**`、`contracts/slot-contract.ts`、shared 包。
边界自检：`git status --short packages/dsh-open-in-editor` =
`M src/client/index.ts`（本票）+ `M src/client/components/settings/open-in-editor-settings-card.tsx`（3.3 既有，非本票）+ `?? src/client/components/settings/register.ts`（本票）。
`packages/dsh-git-worktree/**` 的三处 `M` 属并行票 4.3，本票未触碰。

## 改动要点

### 注册实现（改经 `registerBundleConfigPage`）

新增 `packages/dsh-open-in-editor/src/client/components/settings/register.ts`，照 `dsh-cost-panel` 迁移后的同形注册点：

```ts
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-open-in-editor'

export function registerSettingsCard(ctx: ClientContext): () => void {
  return registerBundleConfigPage(ctx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: OPEN_IN_EDITOR_FIELDS,
    card: OpenInEditorSettingsCard,
  })
}
```

- **注册项最终形状（由 shared 注册器落库，实测）**：`{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: '@heavenzhen999/dsh-open-in-editor', locale: 'heavenzhen999-dsh-open-in-editor' }`——键集恰 `name` / `key` / `locale` 三个。
- **删掉的键**：旧调用面的 `id: 'open-in-editor'`、`order: PLUGINS_SETTINGS_CARD_ORDER['open-in-editor']`、`tab: PluginsSettingsTab`、`scope`、`localeNs`（命名空间改由 `namespace` 传入 shared，注册项里的 `locale` 由 shared 统一合成）。
- **座位拼装一次**：shared 包装组件把宿主注入面派生成共享卡面 `{ state, actions, t }`；本包卡恰好只消费这一面、**没有卡自有注入面**（无 `api`/`getApi()` 一类惰性取数面），故不设适配层、不做任何键名映射，`card` 直接传卡组件本身。旧座位 `SettingsCardSeatProps` / `isTranslate` / `createElement(OpenInEditorSettingsCard, { openInEditorSettings: scope, t })` 整段删除。
- **包名常量位置**：`src/client/components/settings/register.ts` 导出，`src/client/index.ts` 转出（`export { PLUGIN_PACKAGE_NAME }`）；常量值逐字等于 `packages/dsh-open-in-editor/package.json` 的 `name`（临时核验用 `readFileSync(new URL('../../package.json'))` 做过逐字断言）。
- **命名空间不变**：`namespace: NS` = `heavenzhen999-dsh-open-in-editor`（profile 条目 id），旧配置可读。

### 注册位置（前移到早退之前）

`apply` 的装配顺序改为：1 字典 → 2 取 configForms → 3 顶层 get 一次 → 4 服务 provide → 4b 解析依赖安装 → **5 设置卡注册** → **6 早退**（`if (scope === undefined) return`）→ 7 头部自建菜单 → 8 工作区行菜单注入。

- 第 5 步形态：`ctx.effect(() => registerSettingsCard(ctx), 'dsh-open-in-editor: settings card')`，disposer 归 fiber 聚合；注册**不再受「取不到 scope」门控**。
- 早退之后只剩菜单注入段（头部自建菜单 + 工作区行菜单），两段代码与改造前逐字一致（仅步骤序号 6→7、7b→8），行为不变。
- 早退前已完成的三段（provide / session-path deps / 设置卡注册）不受早退影响；缺 `configForms` 时服务出口、解析依赖与配置页注册都仍在，菜单注入零执行。

### 解除注册引用（`slot-contract.ts` 保留）

- `index.ts` 删除 `export { SETTINGS_PLUGIN_ITEM_SLOT } from './contracts/slot-contract.ts'`（旧注册面唯一消费者消失后无人消费的常量 re-export）。
- `contracts/slot-contract.ts` **原样保留**：它是官方 keyed 槽 `settings.plugin.item` 的类型座位（五包逐字镜像，`R-1-CL-SLOT-6` 比对面），不在删除面；只解除注册引用与上述 re-export。
- `index.ts` 里关于该座位的注释就地改写为「保留的官方槽类型座位、注册点不再引用」，不再声称注册点靠它窄化；旧聚合子槽的表述随注册段整段删除。

## REQUIREMENTS

- **1.1 / 1.2**（配置渲染在包详情页、且只出现一次）：注册落宿主按包槽 `plugins.bundle.config`，槽 key = 包名；旧聚合子槽注册调用已删，包内不再有第二条渲染路径。
- **2.1 / 2.2**（只经整包槽、注册键取包名；不携带卡片标识/排序/Tab 归属）：注册项实测键集只有 `name`/`key`/`locale`；`id`/`order`/`tab` 全部删除，包内不再持卡序常量。
- **2.3**（源码/文档/契约不出现 `heaven.` 前缀配置子槽名，聚合面契约除外）：本包 `src/**` 该字面量 0 命中（见下节证据）。
- **2.4**（旧注入面只在注册点映射一次、不把两种面同时交给卡）：座位映射整段删除；卡只认共享卡面 `{ state, actions, t }`，注册点不做第二套注入面。
- **3.2**（迁移前已保存取值仍可读）：`namespace` 保持 `NS` 原值，取数仍走同一 profile 条目 id。

## DESIGN

- `design.md:258-271`「注册点」：注册项只含 `{ 包名, namespace: NS, fields, card }`；`packageName` 逐字等于 `package.json` name、常量由注册点导出；调用方在 `ctx.effect` 内持有 disposer；设置卡注册不受缺 `configForms` 门控，`dsh-open-in-editor` 的头部菜单注入仍以 `scope` 为前提、那道早退保留并前移到注册之后。——逐条照此实现。
- `design.md:128-132`（Directory Structure：`index.ts # 改：注册移到早退之前，删 id/order/tab 与座位映射`）：本票即该条目；注册实现落在同目录新增的 `register.ts`（照 cost-panel 先例，注册助手不放在 `index.ts`）。
- `design.md:145-151`（Modified Files）：shared 不改；本票只改注册点与 `index.ts`。
- `design.md:301`（Error Handling · 命名空间不可用）：缺 `configForms` 时注册器仍注册、页面走共享默认值分支——由 shared 承接，本票只保证注册调用不被早退挡住。
- 先例 `packages/dsh-cost-panel/src/client/components/settings/register.ts` 与 `packages/dsh-cost-panel/src/client/index.ts`（同样「注册助手 + effect 持有 disposer + 缺 configForms 仍注册」）。

## 可观察完成核验

用一次性临时 spec（`tests/client/zz-tmp-t42-verify.spec.ts`，跑完即删、未入库；因本包 ui-primitives 替身尚无 `SettingsFormModel`，spec 内就地补了一个只满足注册期调用的替身）实测 **3 passed (3)**，日志 `verify-oie-42.log`：

1. **有 `configForms`**：按包槽恰一条 inject、factory 后恰一条 register；注册项键集排序后 = `['key','locale','name']`；`key` 逐字等于包名、`locale` 逐字等于 `NS`；组件为函数。同一次 apply 里头部菜单 inject 仍在，其 register spec 仍为 `{ name: conversation.session.header.utilities, id: OPEN_MENU_SLOT_ID, order: OPEN_MENU_SLOT_ORDER, locale: NS }`，工作区行菜单装配被调用一次——**菜单注入与改造前一致**。
2. **缺 `configForms`**：按包槽仍恰一条 inject + 一条 register（`key` = 包名、`locale` = `NS`）；头部菜单 inject 0 次、工作区行菜单装配 0 次——**配置页仍注册，早退只挡菜单注入**。
3. **包名常量**：`PLUGIN_PACKAGE_NAME` 逐字等于 `package.json` 的 `name`；`index.ts` 动态导出面里 `SETTINGS_PLUGIN_ITEM_SLOT` 已不存在。

## 红点逐条归属

中间态红点全部落在 `tests/**`，**全部由 5.2 承接**（tasks.md 5.2 的验收即「本包 test 与 typecheck RC=0」）。本票未越界改测试、未用 `as` / `@ts-expect-error` / 放宽类型换绿。

### typecheck（RC=2，3 条 → 5.2）

1. `tests/client/client-index.spec.ts(13,17) TS2305`：旧测试从 `src/client/index.ts` import `SETTINGS_PLUGIN_ITEM_SLOT`；该常量 re-export 按票删除。— 承接 5.2（注册断言反转时删该 import）。
2. `tests/client/components/settings/settings-card.spec.tsx(113,36) TS2322`：旧测试传 `openInEditorSettings`（旧注入面）。— 承接 5.2。
3. `tests/client/components/settings/settings-card.spec.tsx(311,60) TS2322`：同上。— 承接 5.2。

### test（RC=1，51 条 → 5.2）

根因 A（36 条）：本包 `tests/stubs/ui-primitives.ts` 未导出 `SettingsFormModel`。注册前移到早退之前后，任何带 `configForms` 的 `apply(ctx)` 都会在注册期 `new SettingsFormModel(...)`（shared 注册器同一路径，`dsh-cost-panel` 的替身已有该类），旧替身下抛 `TypeError: SettingsFormModel is not a constructor`。**5.2 需在本包 ui-primitives 替身补 `SettingsFormModel`（照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts` 同款：构造/`bind`/`actions`/`shell`/`dispose`），这 36 条即恢复**。

- `tests/client/client-index.spec.ts`（17 条）：S1「卡注册进子槽 = id/order/locale + seat 固定 inject 面」、S1b、S1c、S1d、S2-S5 四条（`conversation.session.header.utilities register spec…`、`设置变更 → 菜单槽位 dispose…`、`S3b…`、`fiber teardown → 聚合 disposer 回收…`）、S8a–S8i（9 条工作区行菜单注入装配用例）。
- `tests/client/components/menu/service-face.spec.tsx`（16 条）：J4 四条、行集合四条、跨插件一致性四条、两处菜单与服务面同形两条、工作区编辑器行开关关闭两条。
- `tests/client/components/menu/service.spec.ts`（3 条）：`正向：服务齐备…`、`负向：inject 缺 workspaces…`（替身先抛、未走到守卫断言）、`正向：五服务齐备…fiber dispose…`。

根因 B（2 条）：旧断言「无 `configForms` → 不注册任何槽位」与新需求相反（缺服务仍注册）。

- `tests/client/client-index.spec.ts`：`S6b: 无 configForms 也先 provide（对端缺席不影响服务出口）`（断言 `injectCalls` 长度 0，现为 1，即按包槽那条）。
- `tests/client/client-index.spec.ts`：`· fail-open > 无 configForms → 不注册任何槽位、不抛错、服务出口仍在`（同上）。

根因 C（12 条）：旧卡测试按旧注入面 `openInEditorSettings` 渲染，卡 #3.3 起只消费共享卡面 → `state` undefined。**这 12 条即 `impl-T33.md` 红点清单第 1–12 条，本票未新增**，5.2 按卡面桩改写（题材：三开关/单键写入/联动禁用/同值不发写/渲染来源/实时写入/失败态/disabled 透传/卡头文案/`data-last`/scope 缺席）：

- `tests/client/components/settings/settings-card.spec.tsx`：`卡内只有三个开关、默认全开…`、`三行各自单键写入…`、`从属关系：工作区菜单开关关闭…`、`注入编辑器行开关关闭后自身仍可切换…`、`同值不发写…`、`渲染值来源唯一…`、`拨动 showMenuItems 开关 → 立即写回 + 行内「已更新」…`、`Host 拒绝 → 行内「更新失败」…`、`disabled 透传…`、`卡头文案与三行文案全走 t…`、`卡体末行的共享 SettingRow 带显式 data-last`、`scope 缺席（宿主裁剪 ui-settings）→ 不渲染（fail-open）`。

根因 D（1 条）：字典闭集锁，2.2 新增三键未进白名单（tasks.md 5.2 已明文点名承接）。

- `tests/client/i18n/locales.spec.ts`：`L1d: 键集终态 == 既有表 + 设置卡键 + 01 新增（3 键 + 34 项 app.*），无旧键残留`。

合计 36 + 2 + 12 + 1 = 51。

## 旧子槽名 grep 证据

旧子槽名原文：`heaven.plugins.settings.item`（聚合 Tab 的 list 子槽，本包旧注册目标）。

```
$ grep -rn 'heaven.plugins.settings.item' packages/dsh-open-in-editor/src
（无输出；RC=1 = 0 命中，含注释）

$ grep -rnE 'registerPluginsSettingsCard|PLUGINS_SETTINGS_CARD_ORDER|PluginsSettingsTab' packages/dsh-open-in-editor/src
（无输出；RC=1 = 0 命中，旧注册面引用已清）
```

`settings.plugin.item` 是**另一件事**：官方 keyed 槽的类型座位，按票面**保留**（不在删除面），故仍有命中且是本票允许面：

```
$ grep -rn 'settings.plugin.item' packages/dsh-open-in-editor/src
packages/dsh-open-in-editor/src/client/contracts/slot-contract.ts:2: * 官方 keyed 槽 `settings.plugin.item` 的**类型座位** —— 五包**逐字相同**的镜像文件。
packages/dsh-open-in-editor/src/client/contracts/slot-contract.ts:29:    'settings.plugin.item': {
packages/dsh-open-in-editor/src/client/index.ts:18:// 注：官方 keyed 槽 `settings.plugin.item` 的 SlotMap 类型座位仍由本包
```

- 座位文件本身未改（`git status` 无该文件），满足 `R-1-CL-SLOT-6` 镜像逐字要求。
- `check:repo` 的槽判据（`R-1-CL-SLOT-*`）在本包/全仓 **0 命中**（`check-repo-oie-42.log` 中 `grep -c "R-1-CL-SLOT"` = 0）。
- 证据日志：`task-back/logs/grep-slot-oie-42.log`。

## CONCERNS

- **红点承接**：51 条 test + 3 条 typecheck 全为 `tests/**` 旧断言/替身缺口，逐条点名 5.2；本票未留过渡壳（`registerSettingsCard` 单签名、无重载、无「旧调用面早退」分支，改动文件内 `as` 0 新增、`@ts-expect-error` 0 新增）。
- **5.2 的一项前置工作**：必须在 `packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts` 补 `SettingsFormModel`（36 条红的唯一根因，`dsh-cost-panel` 同款替身可直接照搬），否则注册期构造模型会在测试环境抛错、5.2 的 RC=0 无法达到。
- **`check:repo` 全仓 RC=1（14 处）**，均在本票边界外、与本票无关：2 处 `R-2-CM-SHARE-1`（figma / OIE 卡内 `labels` 常量集重复，卡文件 3.1/3.3 产物）、2 处 `R-1-CM-DOC-6`（`open-in-editor-fields.ts` 注释内相对路径，2.2 产物）、10 处 `R-2-CM-SHARE-4`（`packages/dsh-plugin-shared/README.md` 使用方清单登记漂移；其中现在会把 OIE 登记为 `registerBundleConfigPage` 的实际导入方——shared README 属边界外，需由后续/规则面票收口）。槽判据零红。
- **`dsh-open-in-editor/src/client/contracts/slot-contract.ts` 现处于「程序内但无引用」状态**：这是票面明确要求（保留官方槽类型座位、只解除注册引用）；`R-1-CL-SLOT-6` 仍以它为镜像基线与比对对象，删除须等官方包进 devDependencies，不属本批。
- **工作区行菜单/头部菜单的 `scope.subscribe` 未变**；设置卡注册前移不改它们的门控与重装语义（临时核验第 1 项已覆盖「有 configForms 时菜单注入照旧」）。

## EVIDENCE

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-open-in-editor typecheck` | **RC=2**；3 条 `error TS`（全 `tests/**`，见红点清单） | `task-back/logs/typecheck-oie-42.log` |
| `pnpm -C packages/dsh-open-in-editor test` | **RC=1**；`Test Files 5 failed \| 27 passed (32)` / `Tests 51 failed \| 600 passed (651)` | `task-back/logs/test-oie-42.log` |
| 一次性核验 spec（跑完即删） | **RC=0**；`Tests 3 passed (3)` | `task-back/logs/verify-oie-42.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-in-editor` | **RC=0** | `task-back/logs/lint-oie-42.log` |
| `npx oxfmt --check <两个改动文件>` | **RC=0**（`All matched files use the correct format`，2 files） | `task-back/logs/fmt-oie-42.log` |
| `pnpm check:repo` | **RC=1**；14 处（边界外，见 CONCERNS）；`R-1-CL-SLOT-*` 0 处 | `task-back/logs/check-repo-oie-42.log` |
| 旧子槽名 grep | `heaven.plugins.settings.item` 0 命中（含注释） | `task-back/logs/grep-slot-oie-42.log` |

未创建提交；`tasks.md` 未改（其工作区 `M` 为既有改动，非本票）。
