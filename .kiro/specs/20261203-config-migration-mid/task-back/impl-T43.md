# impl-T43 · 任务 4.3 dsh-git-worktree 注册点改写与接线

STATUS: DONE（本票边界内实现完成；包级 `typecheck` / `test` 仍红，红点全部归属测试票 5.3，逐条见下）

TASK: `.kiro/specs/20261203-config-migration-mid/tasks.md` → `- [ ] 4.3 (P) dsh-git-worktree 注册点改写与接线`

## FILES_CHANGED

- `packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts`
- `packages/dsh-git-worktree/src/client/index.ts`

（`git status` 里同包 `src/client/components/settings/worktree-settings-card.tsx` 是 3.4 的既有改动，不是本票；`packages/dsh-open-in-editor/**` 是并行票 4.2。）

## 改动要点

### 注册移到何处

- 注册目标：`registerBundleConfigPage`（shared `@heavenzhen999/dsh-plugin-shared/client`）→ 宿主按包配置槽 `plugins.bundle.config`。不再引用 `registerPluginsSettingsCard` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_CARD_ORDER`。
- 注册点签名：`registerSettingsCard(ctx: ConfigSlotContext): () => void`——去掉旧 `scope` 形参，**不再返回 `undefined`**，去掉了 `scope === undefined` 早退分支。上下文面直接取 shared 的 `ConfigSlotContext`（结构视图，`slots` + 可选 `configForms`），不 import 平台值。
- 卡座位：`card` 直接是卡本体 `WorktreeSettingsCard`（`props: ConfigCardProps`）。旧 `CardSeat` 适配层、`CardSeatProps`（`{ t?, scope? }`）、`scope` 透传与 `as SettingsScopeFace<...>` 收窄全部删除——座位拼装只剩 shared 包装组件做的那一次（`{ view, t }` → `{ state, actions, t }`）。

### 删了哪些键

- 注册项不再传：`id`（`'git-worktree'`）、`order`（`PLUGINS_SETTINGS_CARD_ORDER['git-worktree']`）、`tab`（`PluginsSettingsTab`）、`scope`（inject 透传）、`key`（旧子槽非 keyed）。
- 最终注册项恰为四项：`{ packageName, namespace, fields, card }`，shared 落成 `{ name: 'plugins.bundle.config', key: 包名, locale: NS }`。
- 旧文件里随之无人引用的结构面/常量一并删除：`SettingsScopeLike`、`SlotsServiceLike`、`SettingsCardContextLike`、`CardSeatProps`；`ConfigFormsLike` 保留为由 shared 派生的类型别名（行为侧顶层取值与测试仍从本模块导入该名字）。

### 包名常量位置

- `packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts` 导出 `PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-git-worktree'`（逐字等于 `package.json` 的 `name`）。
- `index.ts` `import { PLUGIN_PACKAGE_NAME, ... }` 并 `export { PLUGIN_PACKAGE_NAME }` 转出（与 `dsh-cost-panel` 同形）。

### `index.ts` 无条件注册的写法

```ts
  // 设置卡：注册进宿主按包配置槽 `plugins.bundle.config`（槽 key = 包名，取数 NS = profile
  // 条目 id，映射在 shared 注册器内出现一次）。**无条件注册**：缺 configForms（宿主裁剪
  // ui-settings）时注册器仍落一条，页面走 shared 的默认值回退分支，不再因缺服务跳过。
  // disposer 在 `ctx.effect` 内持有（fiber 卸载即摘注册项）。
  ctx.effect(() => registerSettingsCard(ctx), `${NS}: settings card`)

  // 行为侧门控读面：顶层取值**一次**——注册器在内部按 NS 自取，这里取出的 scope 供下方
  // 四段门控 effect 的 `readWorktreeSwitches` 与 `subscribe` 复用……
  const configForms = ctx.configForms
  const scope = configForms?.get(NS)
```

- 同时删掉 `registerSettingsCard(ctx, scope) ?? NOOP` 的兜底；`NOOP` 仍被 dictionaries effect 使用，保留。
- 行为侧四个门控 effect 继续用顶层 `scope`（未改），不改其门控语义。

### 座位内的 scope 透传

已删除：注册点不再接收/转交 scope；`grep -n "scope" register-settings-card.ts` 只剩注释里的接口说明（`ctx.configForms` 的 settings scope 名词与「不存在 scope 透传」的契约句），无代码形参。

### `contracts/slot-contract.ts`

未改动（票面：官方槽类型座位，不在删除面），包内也没有任何文件 import 它，注册引用已随旧注册器一并解除。

## REQUIREMENTS

- 1.1 / 1.2（配置落点与只出现一次）：注册改走按包槽，槽 key = 包名。
- 2.1（只经整包槽注册，注册键取包名）：`packageName: PLUGIN_PACKAGE_NAME`。
- 2.2（不带卡片标识 / 排序字段 / Tab 归属）：注册项只剩四项。
- 2.3（`src/**` 不再出现带 `heaven.` 前缀的配置子槽名）：实测 0 命中（见下）。
- 2.4（旧注入面映射只做一次）：宿主 `{ view, t }` → 卡 `{ state, actions, t }` 由 shared 一次派生，卡本体直接消费。
- 3.2（命名空间不变，旧配置可读）：`namespace: NS`（`heavenzhen999-dsh-git-worktree`，与迁移前同一 NS 常量）。

## DESIGN

- design.md「包内配置卡」：`WorktreeSettingsCard(props: ConfigCardProps)` 直接作 `card`，卡不解构宿主注入面。
- design.md「注册点」：注册项只含 `{ 包名, namespace: NS, fields, card }`；不传 `id` / `order` / `tab`；`packageName` 逐字等于 `package.json` 的 `name`，常量由注册点导出、`index.ts` 转出；调用方在 `ctx.effect` 内持有 disposer；设置卡注册不再受「缺 `configForms`」门控。
- design.md「File Structure Plan → Modified Files」中本包条目：`register-settings-card.ts` 改写：`registerBundleConfigPage`，去 `scope` 形参；`index.ts` 改：无条件调注册器。

## 红点逐条归属

### 1) `register-settings-card.ts:85` 的 `TS2769`：**已消**

- 改动前：`tsc --noEmit` 报 `src/client/components/settings/register-settings-card.ts(85,31): error TS2769: No overload matches this call. Type '((key: string) => string) | undefined' is not assignable to type 'ConfigPageTranslate'`（`CardSeat` 的 `t?` 可选与卡 `ConfigCardProps.t` 必填冲突）。
- 改动后：`src/**` 的 TS 错误数 = **0**（`grep -E "^src/.*error TS"` 计数 0）。座位拼装从「自行拼 `{ t, scope }`」改为「shared 一次派生」，该红点消失，没有外推。

### 2) 包级 `typecheck`：`RC=2`，45 个错误，全部在 `tests/**` → 承接 **5.3**（git-worktree 测试票）

- `tests/client/components/settings/settings-register.spec.tsx`：14 条
  - 5 × `TS2554: Expected 1 arguments, but got 2`（旧 `registerSettingsCard(ctx, scope)` 调用）：行 164、199、213、224、232 → 5.3 改写为单参调用与「按包槽一条、key=包名、locale=NS、无 order/id/tab」断言。
  - 9 × `TS2322 / TS2739`（旧卡面 `{ t, scope }` / 缺 `state`、`actions`）：行 253、274、284、293、301、317、329、340、348 → 其中 9 条在本次改动前就红（3.4 已把卡改为 `ConfigCardProps`），5.3 按卡测试面改写。
- `tests/client/client-index.spec.ts`：29 条
  - 4 × `TS2345`：`vi.fn<ConfigFormsLike['get']>` 的替身不再满足 `SettingsFormScope<T>`（缺 `mutate`、快照缺 `base/user/writable/revision`）：行 147、1457、1493、1526。
  - 25 × `TS2345`：同一替身类型经 `WorktreeClientContext['configForms']` 传播，使 ctx 字面量不能赋给 `WorktreeClientContext`：行 189、199、206、214、220、234、255、269、284、297、311、326、338、397、545、714、795、884、1387、1397、1410、1442、1466、1502、1535。
  - 归属 5.3：把 configForms 替身改为 shared `SettingsFormScope` 面（`getSnapshot` 带 `base/user/writable/revision`、`subscribe`、`mutate`）。这是本票八包名常量的注册器按 NS 自取 scope 的必然结果，不是类型放宽能消的。
- `tests/client/legacy-menu.spec.tsx:386`：1 × `TS2322`，同一 configForms 替身缺口 → 5.3。
- `tests/client/behaviors/session-lookup.spec.ts:226`：1 × `TS2322`（`fakeConfigForms()` 返回值不满足 `SettingsFormScope`）→ 5.3。

### 3) 包级 `test`：`RC=1`，25 failed / 896 passed（921）

- **基线（本票改动前实测）**：10 failed（全部在 `settings-register.spec.tsx`，3.4 卡面迁移的既有红点）→ 5.3。
- **本票新增 15 failed**，全部归属 **5.3**，两类根因：
  - 11 条根因 = `TypeError: SettingsFormModel is not a constructor`。本包 `tests/stubs/ui-primitives.ts` 未像已迁移的 `dsh-cost-panel` / `dsh-session-notification` / `dsh-open-design-mcp` 替身那样导出 `SettingsFormModel`，shared 注册器在「命名空间可用」分支构造模型时抛错；其中 3 条（legacy-menu 常驻 holder 三例）表现为 `dispose is not a function`，是 effect 注册被抛错截断后的连带。
    - `tests/client/client-index.spec.ts`：1 条（`apply() 的 settings card effect 把卡挂到自有子槽（真实装配路径…）`）
    - `tests/client/legacy-menu.spec.tsx`：8 条（M 系列 3 + G 系列 5）
    - `tests/client/behaviors/session-lookup.spec.ts`：2 条（真 cordis 树跨 fiber：apply 抛错后 provide 被回滚 → 对端 `ctx.get` 取不到面）
    - 承接：5.3 在 `tests/stubs/ui-primitives.ts` 补 `SettingsFormModel` 替身（照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:746-` 与 `packages/dsh-session-notification/tests/stubs/ui-primitives.ts:329-` 的草稿语义实现）。
  - 4 条根因 = 旧注册断言反转，实测报错就是断言对象变了：
    - `先到者：…` / `后来者：…` / `并存校验：…`：`expected [ 'plugins.bundle.config' ] to deeply equal [ 'settings.plugins.tab', 'heaven.plugins.settings.item' ]` 一类。
    - `缺 scope…→ 返回 undefined`：`expected [Function anonymous] to be undefined`（本票的目标行为，接口不再返回 `undefined`）。
    - 承接：5.3 的「注册断言反转（按包槽恰一条、key = 包名、locale = NS、无 `order` / `id` / `tab`；缺 `configForms` 时仍注册）」。
- 本票**不新增**任何测试文件（临时取证文件已删除，`git status` 无残留）。

### 4) `pnpm check:repo`：`RC=1`，14 处，均非本票边界内可修

与本票相关的是 shared README 的使用方清单（`packages/dsh-plugin-shared/README.md`）三行：
- `registerBundleConfigPage` 实际导入新增 `dsh-git-worktree`；
- `registerPluginsSettingsCard` / `PluginsSettingsTab` 实际导入移出 `dsh-git-worktree`。
- 归属：shared 包文档（本票硬约束禁改 shared），且 spec 写明「不触碰 `packages/dsh-plugin-shared/**`」——与 7.1 要求 `check:repo` 为 `RC=0` 存在张力，需 7.1（全仓门禁票）或文档 owner 收口。
- 其余 11 处（figma / open-in-editor 的 `R-2-CM-SHARE-1`、`R-1-CM-DOC-6`、shared README 其它键）属其它包的既有/并行票（4.2 与 3.x），不在本票边界。

## 旧子槽名 grep 证据

旧名原文：`heaven.plugins.settings.item`（聚合 Tab 的自有 list 子槽）。

```console
$ grep -rn 'heaven.plugins.settings.item' packages/dsh-git-worktree/src
$ echo "RC=$?"
RC=1
```

- 命中数 = **0**（含注释；两份文件的模块头、契约注释、field 注释均已改写）。`RC=1` 即 grep 无匹配。

补充：官方槽类型座位里的 `settings.plugin.item` 仍保留，且只在 `contracts/slot-contract.ts`（票面明确不在删除面）：

```console
$ grep -rn 'settings.plugin.item' packages/dsh-git-worktree/src
packages/dsh-git-worktree/src/client/contracts/slot-contract.ts:2: * 官方 keyed 槽 `settings.plugin.item` 的**类型座位** —— 五包**逐字相同**的镜像文件。
packages/dsh-git-worktree/src/client/contracts/slot-contract.ts:29:    'settings.plugin.item': {
```

包级其余旧名命中（README.md:191）属 6.3（`git-worktree 版本 lockstep 与文档口径`，要求「包 README 与 docs/limits 旧子槽名归零」），不在本票 `src/**` 判据内。

## CONCERNS

1. `tests/stubs/ui-primitives.ts` 缺 `SettingsFormModel` 是本票后所有「命名空间可用」路径测试红的单一根因；5.3 只需补这一个替身类即可消掉 11 条（其余 4 条是断言反转）。
2. `check:repo` 的 shared README 使用方清单红点与本 spec「不触碰 shared」的边界声明冲突：`R-2-CM-SHARE-4` 按实际 import 生成判据，迁移必然触发；7.1 若要求 `RC=0`，需先由某票获得 shared 文档的改动授权。
3. 注册期现在会按 NS 自取一次 `configForms.get(NS)`（shared 注册器内部），加上行为侧顶层一次，同一 ctx 上 `get` 被调 2 次；`client-index.spec.ts` 的「顶层取值恰一次」旧断言（行 1443）会因此失败（归 5.3 改写）。语义上这是设计要求的「注册器自取 + 行为侧独立读面」，不是回归。

## EVIDENCE

- typecheck：`.kiro/specs/20261203-config-migration-mid/task-back/logs/T4.3-typecheck.log`（`RC=2`，45 errors，`src/**` 0 条）
- test：`.kiro/specs/20261203-config-migration-mid/task-back/logs/T4.3-test.log`（`RC=1`，25 failed / 896 passed；基线 10 failed 的对照读数现场另存 `/tmp/t43/baseline-test.log`，结论已写入上节）
- 注册面取证（临时 spec，跑完即删）：`.kiro/specs/20261203-config-migration-mid/task-back/logs/T4.3-verify-registration.log` —— `4 passed` / `RC=0`：
  - `PLUGIN_PACKAGE_NAME === pkg.name === '@heavenzhen999/dsh-git-worktree'`
  - `slots.inject` 恰一次，槽 = `plugins.bundle.config`
  - 注册 meta 逐字等于 `{ name: 'plugins.bundle.config', key: PLUGIN_PACKAGE_NAME, locale: NS }`，`id` / `order` / `tab` 均 `undefined`
  - `ctx.configForms` 缺席时仍 `inject` 一次并完成 `register`（不再早退）
  - 同 ctx 重复调用 → 仍恰一条（shared keyed 去重）
- lint：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-git-worktree/src` → `RC=0`
- fmt：`pnpm exec oxfmt --check packages/dsh-git-worktree/src` → `RC=0`（62 files，All matched files use the correct format）
- check:repo：`.kiro/specs/20261203-config-migration-mid/task-back/logs/T4.3-check-repo.log`（`RC=1`，14 处，归属见上）
- build（附加自检）：`pnpm -C packages/dsh-git-worktree build` → `RC=0`（`tsc -p tsconfig.build.json` + tsdown 双半区均过，说明 shared 类型 import 未触发 tsdown 纯度门）
- 旧子槽名：`grep -rn 'heaven.plugins.settings.item' packages/dsh-git-worktree/src` → 0 命中（`RC=1`）
- 边界自检：`git status --short packages/dsh-git-worktree` = 本票两文件 + 3.4 已改的卡文件；无临时文件残留，未新建提交。
